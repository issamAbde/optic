import {
  AlertTriangle,
  Camera,
  Loader2,
  Lock,
  MonitorX,
  ScanFace,
  ShieldCheck,
  X,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { useEffect } from 'react'

import type { Product } from '../../data/products'
import {
  isTryOnCompatible,
  tryOnEngineFactory,
  useTryOnSession,
  type TryOnErrorCode,
  type TryOnUnsupportedReason,
} from '../../tryon'
import { useDevPhaseOverride } from '../../tryon/react/useDevPhaseOverride'
import { useDevCalibration } from '../../tryon/react/useDevCalibration'
import { TryOnMessage } from './TryOnMessage'
import { TryOnPerfHud } from './TryOnPerfHud'
import { TryOnStage } from './TryOnStage'
import { TryOnStatus } from './TryOnStatus'
import { CalibrationPanel } from './CalibrationPanel'

interface VirtualTryOnProps {
  /** Frame being tried on. Drives the 3D asset and calibration. */
  product?: Product
  /** Selected catalog swatch; resolved against `product.colors`. */
  colorName?: string
  className?: string
}

type Copy = {
  icon: ComponentType<{ className?: string }>
  title: string
  description: string
}

/**
 * Hard blockers. Ordered by how actionable they are, and `detectCapabilities`
 * reports them in the same order, so the first reason is the one worth showing.
 */
const UNSUPPORTED_COPY: Record<TryOnUnsupportedReason, Copy> = {
  insecure_context: {
    icon: Lock,
    title: 'Connexion non sécurisée',
    description:
      "L'accès à la caméra exige une connexion HTTPS. Ouvrez le site en https:// ou depuis localhost.",
  },
  no_media_devices: {
    icon: Camera,
    title: 'Caméra non prise en charge',
    description:
      "Ce navigateur n'expose pas d'accès caméra. Essayez une version récente de Chrome, Safari, Edge ou Firefox.",
  },
  no_webgl: {
    icon: MonitorX,
    title: 'Rendu 3D indisponible',
    description:
      "Votre navigateur ne supporte pas WebGL, nécessaire à l'affichage de la monture.",
  },
}

const ERROR_COPY: Record<
  TryOnErrorCode,
  { title: string; description: string; retryable: boolean; tone: 'info' | 'error' }
> = {
  permission_denied: {
    title: 'Accès à la caméra refusé',
    description:
      "Ouvrez les réglages du site (icône caméra ou cadenas dans la barre d’adresse), autorisez la caméra, puis réessayez. Sur iPhone, vérifiez aussi Réglages → Safari → Caméra.",
    retryable: true,
    tone: 'error',
  },
  camera_unavailable: {
    title: 'Aucune caméra détectée',
    description:
      'Vérifiez qu’une caméra est bien connectée et disponible sur cet appareil.',
    retryable: true,
    tone: 'error',
  },
  camera_in_use: {
    title: 'Caméra déjà utilisée',
    description:
      'Une autre application ou un autre onglet utilise votre caméra. Fermez-la puis réessayez.',
    retryable: true,
    tone: 'error',
  },
  model_load_failed: {
    title: 'Chargement impossible',
    description:
      "Le moteur d'essayage n'a pas pu être chargé. Vérifiez votre connexion.",
    retryable: true,
    tone: 'error',
  },
  engine_unavailable: {
    title: 'Essayage indisponible',
    description:
      "Le moteur d'essayage n'a pas pu démarrer sur cet appareil. Réessayez ou utilisez un autre navigateur.",
    retryable: true,
    tone: 'error',
  },
  unknown: {
    title: 'Une erreur est survenue',
    description: "L'essayage n'a pas pu démarrer. Réessayez dans un instant.",
    retryable: true,
    tone: 'error',
  },
}

/**
 * Virtual Try-On shell.
 *
 * Fills its parent, so the caller sets the height: a fixed aspect ratio when
 * embedded on a product page, full viewport height on the dedicated page.
 */
export function VirtualTryOn({
  product,
  colorName,
  className,
}: VirtualTryOnProps) {
  const session = useTryOnSession({ createEngine: tryOnEngineFactory })
  const { setCalibration, stop } = session
  const devPhase = useDevPhaseOverride()
  const phase = devPhase ?? session.phase
  const compatible = !product || isTryOnCompatible(product)
  const calibration = useDevCalibration(
    compatible ? product : undefined,
    colorName,
  )

  useEffect(() => {
    if (!compatible) return
    setCalibration(calibration.live)
  }, [compatible, calibration.live, setCalibration])

  useEffect(() => {
    if (compatible) return
    if (phase === 'active' || phase === 'starting') stop()
  }, [compatible, phase, stop])

  return (
    <div
      className={['relative h-full w-full', className].filter(Boolean).join(' ')}
    >
      <TryOnStage
        videoRef={session.videoRef}
        overlayRef={session.overlayRef}
        sceneRef={session.sceneRef}
        live={phase === 'active'}
        mirrored={session.facing === 'user'}
      >
        {phase === 'checking' ? (
          <TryOnMessage
            icon={Loader2}
            spin
            title="Vérification de votre appareil…"
          />
        ) : null}

        {phase === 'unsupported'
          ? (() => {
              // Falls back to a representative reason when the phase is pinned
              // for review on a device that is in fact supported.
              const reason =
                session.capabilities?.reasons[0] ?? 'no_media_devices'
              const copy = UNSUPPORTED_COPY[reason]
              return (
                <TryOnMessage
                  icon={copy.icon}
                  title={copy.title}
                  description={copy.description}
                  tone="error"
                />
              )
            })()
          : null}

        {phase === 'idle' && !compatible ? (
          <TryOnMessage
            icon={MonitorX}
            title="Essayage indisponible"
            description={
              product
                ? `La ${product.brand} ${product.name} n’est pas encore disponible en essai virtuel. Choisissez une autre monture.`
                : 'Cette monture n’est pas disponible en essai virtuel.'
            }
            tone="info"
          />
        ) : null}

        {phase === 'idle' && compatible ? (
          <TryOnMessage
            icon={ScanFace}
            title="Essayez cette monture en direct"
            description={
              product
                ? `Activez votre caméra pour voir la ${product.brand} ${product.name} sur votre visage.`
                : 'Activez votre caméra pour essayer cette monture sur votre visage.'
            }
            steps={[
              'Touchez « Activer la caméra »',
              'Autorisez l’accès dans la fenêtre du navigateur',
              'Placez votre visage dans le cadre, à une distance de bras',
            ]}
            action={{ label: 'Activer la caméra', onClick: session.start }}
            footnote={
              session.permission === 'granted'
                ? 'Le flux vidéo reste sur votre appareil. Aucune image n’est envoyée ni enregistrée.'
                : 'Votre navigateur va demander l’autorisation. Le flux reste sur votre appareil et n’est jamais enregistré ni envoyé.'
            }
          />
        ) : null}

        {phase === 'starting' ? (
          <TryOnMessage
            icon={Loader2}
            spin
            title="Démarrage de l'essayage…"
            description="Autorisez la caméra si le navigateur le demande. Le tracking se charge ensuite, entièrement sur votre appareil."
          />
        ) : null}

        {phase === 'error'
          ? (() => {
              const code = session.error?.code ?? 'engine_unavailable'
              const copy = ERROR_COPY[code]
              return (
                <TryOnMessage
                  icon={copy.tone === 'error' ? AlertTriangle : ShieldCheck}
                  title={copy.title}
                  description={copy.description}
                  tone={copy.tone}
                  action={
                    copy.retryable
                      ? { label: 'Réessayer', onClick: session.start }
                      : undefined
                  }
                />
              )
            })()
          : null}

        {phase === 'active' ? (
          <>
            {/* Problems raised after the feed went live, e.g. a revoked
                permission or an unplugged camera. */}
            {session.assetStatus === 'loading' ? (
              <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-4 sm:top-20">
                <div
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-xs font-semibold text-white backdrop-blur"
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                  Chargement de la monture…
                </div>
              </div>
            ) : null}

            {session.assetStatus === 'error' ? (
              <div className="absolute inset-x-0 top-16 z-10 flex justify-center px-4 sm:top-20">
                <div
                  role="status"
                  aria-live="polite"
                  className="flex max-w-sm items-center gap-3 rounded-2xl bg-amber-500/90 px-4 py-3 text-left text-white shadow-lg backdrop-blur"
                >
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Modèle 3D introuvable</p>
                    <p className="text-xs text-white/90">
                      Une monture de substitution est affichée.
                    </p>
                  </div>
                  {product ? (
                    <button
                      type="button"
                      onClick={() => setCalibration(calibration.live)}
                      className="shrink-0 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold hover:bg-white/30"
                    >
                      Réessayer
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}

            {session.status &&
            session.status !== 'tracking' &&
            session.assetStatus !== 'loading' ? (
              <TryOnStatus status={session.status} />
            ) : null}

            {product ? (
              <div className="pointer-events-none absolute bottom-4 left-4 max-w-[60%] rounded-md bg-black/60 px-3 py-2 backdrop-blur sm:px-4 sm:py-3">
                <p className="truncate text-xs text-white/60">{product.brand}</p>
                <p className="truncate text-sm font-bold text-white">
                  {product.name} · {product.price} DT
                </p>
              </div>
            ) : null}

            <button
              type="button"
              onClick={session.stop}
              aria-label="Arrêter la caméra"
              className="absolute right-3 top-3 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-black/60 px-3 py-2 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-black/80 sm:right-4 sm:top-4 sm:px-4 sm:text-sm"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Arrêter la caméra</span>
              <span className="sm:hidden">Arrêter</span>
            </button>
          </>
        ) : null}

        {import.meta.env.DEV && calibration.enabled ? (
          <CalibrationPanel
            productLabel={
              product ? `${product.brand} ${product.name}` : undefined
            }
            fit={calibration.live.fit}
            modelRotation={calibration.live.modelRotation}
            onFitChange={calibration.setFit}
            onModelRotationChange={calibration.setModelRotation}
            onReset={calibration.reset}
          />
        ) : null}

        {import.meta.env.DEV ? <TryOnPerfHud /> : null}
      </TryOnStage>
    </div>
  )
}
