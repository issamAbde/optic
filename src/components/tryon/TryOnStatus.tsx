import { AlertTriangle, Loader2, MoveHorizontal, ScanFace, Users } from 'lucide-react'

import type { TryOnStatus as Status } from '../../tryon/types'

interface TryOnStatusProps {
  status: Status
}

const COPY: Record<
  Status,
  {
    title: string
    hint?: string
    tone: 'info' | 'warn' | 'error'
    layout: 'center' | 'banner'
  } | null
> = {
  initializing: {
    title: 'Initialisation…',
    hint: 'Chargement du moteur de tracking facial.',
    tone: 'info',
    layout: 'center',
  },
  camera_prompt: {
    title: 'Autorisez la caméra',
    hint: 'Touchez Autoriser dans la fenêtre du navigateur. Rien n’est enregistré.',
    tone: 'info',
    layout: 'center',
  },
  loading_model: {
    title: 'Chargement du tracking facial…',
    hint: 'Le modèle reste sur votre appareil.',
    tone: 'info',
    layout: 'center',
  },
  loading_glasses: {
    title: 'Chargement de la monture…',
    hint: 'Le modèle 3D de cette monture arrive.',
    tone: 'info',
    layout: 'banner',
  },
  glasses_error: {
    title: 'Modèle 3D introuvable',
    hint: 'Une monture de substitution est affichée.',
    tone: 'warn',
    layout: 'banner',
  },
  no_face: {
    title: 'Visage non détecté',
    hint: 'Placez votre visage face à la caméra, dans le cadre, à une distance de bras.',
    tone: 'info',
    layout: 'center',
  },
  tracking_lost: {
    title: 'Visage perdu',
    hint: 'Revenez face à la caméra — l’essayage reprend tout seul.',
    tone: 'warn',
    layout: 'banner',
  },
  too_close: {
    title: 'Reculez un peu',
    hint: 'Éloignez-vous jusqu’à voir votre tête entière dans le cadre.',
    tone: 'info',
    layout: 'banner',
  },
  too_far: {
    title: 'Approchez-vous',
    hint: 'Rapprochez-vous pour que votre visage remplisse le cadre.',
    tone: 'info',
    layout: 'banner',
  },
  multiple_faces: {
    title: 'Plusieurs visages détectés',
    hint: 'Veuillez être seul face à la caméra.',
    tone: 'warn',
    layout: 'banner',
  },
  camera_error: {
    title: 'Caméra indisponible',
    hint: 'Vérifiez les autorisations de votre navigateur, puis réessayez.',
    tone: 'error',
    layout: 'center',
  },
  webgl_error: {
    title: 'Rendu 3D indisponible',
    hint: 'Votre navigateur ne supporte pas WebGL.',
    tone: 'error',
    layout: 'center',
  },
  tracking: null,
}

export function TryOnStatus({ status }: TryOnStatusProps) {
  const copy = COPY[status]
  if (!copy) return null

  const Icon =
    copy.tone === 'error'
      ? AlertTriangle
      : status === 'multiple_faces'
        ? Users
        : status === 'too_close' || status === 'too_far'
          ? MoveHorizontal
          : status === 'initializing' ||
              status === 'loading_model' ||
              status === 'loading_glasses'
            ? Loader2
            : ScanFace

  const toneClass =
    copy.tone === 'error'
      ? 'bg-red-500/90'
      : copy.tone === 'warn'
        ? 'bg-amber-500/90'
        : 'bg-black/70'

  const spin =
    status === 'initializing' ||
    status === 'loading_model' ||
    status === 'loading_glasses'
      ? 'animate-spin motion-reduce:animate-none'
      : ''

  if (copy.layout === 'banner') {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-16 z-10 flex justify-center px-4 sm:top-20">
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={`pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl ${toneClass} px-4 py-3 text-left text-white shadow-lg backdrop-blur`}
        >
          <Icon className={`h-5 w-5 shrink-0 ${spin}`} />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{copy.title}</p>
            {copy.hint ? (
              <p className="text-xs text-white/85">{copy.hint}</p>
            ) : null}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center px-6 text-center">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={`pointer-events-auto flex max-w-sm flex-col items-center gap-2 rounded-2xl ${toneClass} px-6 py-5 text-white shadow-xl backdrop-blur`}
      >
        <Icon className={`h-7 w-7 ${spin}`} />
        <p className="text-base font-semibold">{copy.title}</p>
        {copy.hint && <p className="text-sm text-white/80">{copy.hint}</p>}
      </div>
    </div>
  )
}
