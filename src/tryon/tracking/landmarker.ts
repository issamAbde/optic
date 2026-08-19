import {
  FaceLandmarker,
  FilesetResolver,
  type FaceLandmarkerResult,
} from '@mediapipe/tasks-vision'

import { TRYON_ASSETS } from '../config'
import { TryOnModelError } from '../camera/errors'

const NUM_FACES = 2

let filesetPromise: Promise<Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>> | null =
  null

function wasmUrl(): string {
  return new URL(TRYON_ASSETS.mediapipeWasm, window.location.origin).href
}

function modelUrl(): string {
  return new URL(TRYON_ASSETS.faceLandmarkerModel, window.location.origin).href
}

function resolveFileset() {
  filesetPromise ??= FilesetResolver.forVisionTasks(wasmUrl())
  return filesetPromise
}

async function createWithDelegate(
  delegate: 'GPU' | 'CPU',
  canvas?: HTMLCanvasElement,
): Promise<FaceLandmarker> {
  const fileset = await resolveFileset()
  return FaceLandmarker.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath: modelUrl(),
      delegate,
    },
    runningMode: 'VIDEO',
    numFaces: NUM_FACES,
    outputFaceBlendshapes: false,
    outputFacialTransformationMatrixes: true,
    minFaceDetectionConfidence: 0.5,
    minFacePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
    canvas,
  })
}

/**
 * Loads a Face Landmarker, trying the GPU delegate first. GPU needs its own
 * canvas so it does not steal the overlay's 2D context.
 *
 * The instance is not a process-wide singleton: each try-on engine owns one
 * and closes it on dispose, which frees the WASM heap. The FilesetResolver
 * WASM (~11 MB) is cached for the lifetime of the page — reloading a session
 * reuses it rather than fetching again.
 */
export async function createFaceLandmarker(): Promise<FaceLandmarker> {
  const gpuCanvas = document.createElement('canvas')
  gpuCanvas.width = 256
  gpuCanvas.height = 256

  try {
    return await createWithDelegate('GPU', gpuCanvas)
  } catch (gpuCause) {
    try {
      return await createWithDelegate('CPU')
    } catch (cpuCause) {
      throw new TryOnModelError(
        'The face tracking model failed to load.',
        { cause: cpuCause ?? gpuCause },
      )
    }
  }
}

export function detectVideo(
  landmarker: FaceLandmarker,
  video: HTMLVideoElement,
  timestampMs: number,
): FaceLandmarkerResult {
  return landmarker.detectForVideo(video, timestampMs)
}
