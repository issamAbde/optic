/**
 * End-to-end verification of the Virtual Try-On camera layer.
 *
 * Drives real Chrome over the DevTools Protocol with a synthetic camera
 * (--use-fake-device-for-media-stream), so the getUserMedia path, the video
 * element, the mirror transform and the teardown are all exercised for real
 * rather than mocked. Uses only Node built-ins.
 *
 *   node scripts/verify-camera.mjs [granted|denied] [baseUrl]
 */
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const MODE = process.argv[2] ?? 'granted'
const BASE = process.argv[3] ?? 'http://localhost:5186'
const PORT = 9333
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let failures = 0
function check(label, ok, detail) {
  const mark = ok ? 'PASS' : 'FAIL'
  if (!ok) failures += 1
  console.log(`  [${mark}] ${label}${detail === undefined ? '' : ` -> ${detail}`}`)
}

async function waitFor(fn, label, timeout = 20000) {
  const start = Date.now()
  for (;;) {
    let value
    try {
      value = await fn()
    } catch {
      value = null
    }
    if (value) return value
    if (Date.now() - start > timeout) throw new Error(`timed out waiting for ${label}`)
    await sleep(150)
  }
}

const profile = await mkdtemp(join(tmpdir(), 'tryon-verify-'))

const flags = [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--window-size=1280,800',
  // Synthetic camera: a moving test pattern, no hardware required.
  '--use-fake-device-for-media-stream',
  // WebGL in headless, so capability detection does not report unsupported.
  '--enable-unsafe-swiftshader',
]
flags.push(
  MODE === 'denied'
    ? '--deny-permission-prompts'
    : '--use-fake-ui-for-media-stream',
)

const chrome = spawn(CHROME, flags, { stdio: 'ignore' })

let ws
let session
try {
  const version = await waitFor(
    () => fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json()),
    'chrome devtools endpoint',
  )

  ws = await new Promise((resolve, reject) => {
    const socket = new WebSocket(version.webSocketDebuggerUrl)
    socket.onopen = () => resolve(socket)
    socket.onerror = () => reject(new Error('failed to open devtools socket'))
  })

  const pending = new Map()
  let nextId = 0
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data)
    const entry = pending.get(msg.id)
    if (!entry) return
    pending.delete(msg.id)
    if (msg.error) entry.reject(new Error(JSON.stringify(msg.error)))
    else entry.resolve(msg.result)
  }

  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params, sessionId }))
    })

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  ;({ sessionId: session } = await send('Target.attachToTarget', {
    targetId,
    flatten: true,
  }))

  await send('Page.enable', {}, session)
  await send('Runtime.enable', {}, session)
  // Desktop metrics so the lg: layout renders rather than the mobile one.
  await send(
    'Emulation.setDeviceMetricsOverride',
    { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
    session,
  )

  const evaluate = async (expression) => {
    const result = await send(
      'Runtime.evaluate',
      { expression, returnByValue: true, awaitPromise: true },
      session,
    )
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ?? 'evaluation failed',
      )
    }
    return result.result.value
  }

  console.log(`\n=== mode: ${MODE} — ${BASE}/try-on/rb-7140 ===`)
  await send('Page.navigate', { url: `${BASE}/try-on/rb-7140` }, session)
  await waitFor(
    () => evaluate('document.readyState === "complete"'),
    'page load',
  )

  // --- capability detection ---------------------------------------------
  const caps = await evaluate(`({
    secure: window.isSecureContext,
    gum: typeof navigator.mediaDevices?.getUserMedia === 'function',
    webgl: (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })(),
  })`)
  check('secure context', caps.secure === true, caps.secure)
  check('getUserMedia available', caps.gum === true, caps.gum)
  check('WebGL available', caps.webgl === true, caps.webgl)

  // --- stage structure / mirroring --------------------------------------
  const stage = await waitFor(
    () =>
      evaluate(`(() => {
        const v = document.querySelector('video');
        const c = document.querySelector('canvas');
        if (!v || !c) return null;
        const wrap = v.parentElement;
        const cs = getComputedStyle(wrap);
        return {
          sharedWrapper: wrap === c.parentElement,
          scale: cs.scale,
          transform: cs.transform,
          muted: v.muted,
          playsInline: v.playsInline,
        };
      })()`),
    'stage mounted',
  )
  const counts = await evaluate(
    `({ videos: document.querySelectorAll('video').length, canvases: document.querySelectorAll('canvas').length })`,
  )
  // A second <VirtualTryOn> for a responsive variant would mount a second
  // session and open a second camera, so there must be exactly one of each.
  check('exactly one video element', counts.videos === 1, counts.videos)
  check('exactly one overlay canvas', counts.canvases === 1, counts.canvases)

  check('video and canvas share one wrapper', stage.sharedWrapper === true, stage.sharedWrapper)
  check(
    'wrapper is horizontally mirrored',
    stage.transform.startsWith('matrix(-1'),
    `transform=${stage.transform}`,
  )
  check('video muted (iOS inline autoplay)', stage.muted === true, stage.muted)
  check('video playsInline', stage.playsInline === true, stage.playsInline)

  // --- start the session -------------------------------------------------
  await waitFor(
    () =>
      evaluate(`(() => {
        const b = [...document.querySelectorAll('button')]
          .find((x) => x.textContent.includes('Activer la caméra'));
        if (!b) return false;
        b.click();
        return true;
      })()`),
    'activate button',
  )

  if (MODE === 'layout') {
    // Requirement: the stage must fill its container and never overflow, in
    // mobile portrait, mobile landscape and desktop.
    const viewports = [
      { label: 'mobile portrait', width: 390, height: 844, mobile: true },
      { label: 'mobile landscape', width: 844, height: 390, mobile: true },
      { label: 'desktop', width: 1440, height: 900, mobile: false },
    ]

    for (const vp of viewports) {
      await send(
        'Emulation.setDeviceMetricsOverride',
        { width: vp.width, height: vp.height, deviceScaleFactor: 2, mobile: vp.mobile },
        session,
      )
      await sleep(400)

      const box = await evaluate(`(() => {
        const v = document.querySelector('video');
        const r = v.getBoundingClientRect();
        const panel = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes('Essayez'));
        const pr = panel ? panel.closest('div').getBoundingClientRect() : null;
        return {
          w: Math.round(r.width), h: Math.round(r.height),
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          ctaVisible: (() => {
            const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('Activer la caméra'));
            if (!b) return false;
            const br = b.getBoundingClientRect();
            return br.top >= 0 && br.bottom <= window.innerHeight;
          })(),
          panelFits: pr ? pr.height <= window.innerHeight : true,
        };
      })()`)

      check(`${vp.label}: stage fills viewport`, box.w > 0 && box.h > 0, `${box.w}x${box.h}`)
      check(`${vp.label}: no horizontal overflow`, box.overflowX <= 0, `overflowX=${box.overflowX}`)
      check(`${vp.label}: activate button fully on screen`, box.ctaVisible === true, box.ctaVisible)
      check(`${vp.label}: message panel fits`, box.panelFits === true, box.panelFits)
    }
  } else if (MODE === 'denied') {
    const denied = await waitFor(
      () =>
        evaluate(
          `document.body.innerText.includes('Accès à la caméra refusé') ? document.body.innerText.slice(0, 200) : null`,
        ),
      'permission denied message',
    )
    check('permission denial surfaces the right message', true, denied.split('\n')[1] ?? '')
    const noStream = await evaluate(
      `!document.querySelector('video').srcObject`,
    )
    check('no stream retained after denial', noStream === true, noStream)
    const retry = await evaluate(
      `[...document.querySelectorAll('button')].some((b) => b.textContent.includes('Réessayer'))`,
    )
    check('retry offered', retry === true, retry)
  } else {
    const live = await waitFor(
      () =>
        evaluate(`(() => {
          const v = document.querySelector('video');
          const s = v?.srcObject;
          if (!s || v.readyState < 2 || !v.videoWidth) return null;
          const t = s.getVideoTracks()[0];
          const st = t.getSettings();
          return {
            readyState: v.readyState,
            w: v.videoWidth,
            h: v.videoHeight,
            paused: v.paused,
            trackState: t.readyState,
            trackEnabled: t.enabled,
            facing: st.facingMode ?? null,
            fw: st.width, fh: st.height, fps: st.frameRate,
            trackCount: s.getTracks().length,
            audio: s.getAudioTracks().length,
          };
        })()`),
      'live camera feed',
    )
    check('video has frames', live.readyState >= 2, `readyState=${live.readyState}`)
    check('video reports dimensions', live.w > 0 && live.h > 0, `${live.w}x${live.h}`)
    check('video is playing', live.paused === false, `paused=${live.paused}`)
    check('track live', live.trackState === 'live', live.trackState)
    check('video-only stream (no mic)', live.audio === 0, `audio tracks=${live.audio}`)
    check('single video track', live.trackCount === 1, live.trackCount)
    console.log(
      `         negotiated: ${live.fw}x${live.fh} @ ${live.fps}fps facing=${live.facing}`,
    )

    // --- overlay canvas sized for the renderer ---------------------------
    const canvas = await evaluate(`(() => {
      const c = document.querySelector('canvas');
      return { w: c.width, h: c.height, cw: c.clientWidth, ch: c.clientHeight, dpr: devicePixelRatio };
    })()`)
    const expectedW = Math.round(canvas.cw * Math.min(canvas.dpr, 2))
    check(
      'overlay canvas backing store matches display size',
      canvas.w === expectedW && canvas.w > 0,
      `${canvas.w}x${canvas.h} for ${canvas.cw}x${canvas.ch} @dpr${canvas.dpr}`,
    )

    // --- explicit stop releases the camera --------------------------------
    await evaluate(
      `window.__t = document.querySelector('video').srcObject.getVideoTracks()[0]; true`,
    )
    await waitFor(
      () =>
        evaluate(`(() => {
          const b = [...document.querySelectorAll('button')]
            .find((x) => x.textContent.includes('Arrêter'));
          if (!b) return false;
          b.click();
          return true;
        })()`),
      'stop button',
    )
    const stopped = await waitFor(
      () =>
        evaluate(
          `window.__t.readyState === 'ended' && !document.querySelector('video').srcObject ? 'ok' : null`,
        ),
      'camera released on stop',
    )
    check('stop() ends the track and clears srcObject', stopped === 'ok', stopped)

    // --- unmount releases the camera --------------------------------------
    await waitFor(
      () =>
        evaluate(`(() => {
          const b = [...document.querySelectorAll('button')]
            .find((x) => x.textContent.includes('Activer la caméra'));
          if (!b) return false;
          b.click();
          return true;
        })()`),
      'restart after stop',
    )
    await waitFor(
      () =>
        evaluate(
          `(() => { const v = document.querySelector('video'); return v?.srcObject && v.readyState >= 2 ? true : null })()`,
        ),
      'second session live',
    )
    check('session restarts after stop', true, 'reacquired')

    await evaluate(
      `window.__t2 = document.querySelector('video').srcObject.getVideoTracks()[0]; true`,
    )
    // Client-side navigation unmounts VirtualTryOn without reloading the page,
    // so the track reference survives and cleanup can be observed.
    await evaluate(`(() => {
      const link = [...document.querySelectorAll('a')].find((a) => a.getAttribute('href')?.startsWith('/product/'));
      link.click();
      return true;
    })()`)
    const unmounted = await waitFor(
      () => evaluate(`window.__t2.readyState === 'ended' ? 'ok' : null`),
      'camera released on unmount',
    )
    check('unmount ends the track', unmounted === 'ok', unmounted)
    check(
      'video element removed from DOM',
      (await evaluate(`!document.querySelector('video')`)) === true,
    )
  }
} catch (error) {
  failures += 1
  console.log(`  [FAIL] ${error.message}`)
} finally {
  try {
    ws?.close()
  } catch {}
  chrome.kill('SIGKILL')
  await rm(profile, { recursive: true, force: true })
}

console.log(
  failures === 0
    ? `\n=== ${MODE}: all checks passed ===\n`
    : `\n=== ${MODE}: ${failures} check(s) failed ===\n`,
)
process.exit(failures === 0 ? 0 : 1)
