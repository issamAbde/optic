import { ChevronDown, ChevronUp, Minus, Plus } from 'lucide-react'

import type { ProductFit, ResolvedCalibration } from '../../tryon/types'

interface FitControlsProps {
  value: ResolvedCalibration
  onChange: (next: ResolvedCalibration) => void
}

const SCALE_STEP = 0.04
const Y_STEP = 0.02

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

function Btn({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode
  onClick: () => void
  label: string
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow transition hover:bg-white active:scale-95"
    >
      {children}
    </button>
  )
}

/**
 * Ajustement manuel du "fit" (façon Zenni) : taille et hauteur de la monture.
 * Réutilise la calibration live (aucun redémarrage caméra / modèle).
 */
export function FitControls({ value, onChange }: FitControlsProps) {
  const bumpFit = (patch: Partial<ProductFit>) =>
    onChange({
      ...value,
      fit: {
        ...value.fit,
        ...patch,
        position: patch.position
          ? { ...value.fit.position, ...patch.position }
          : value.fit.position,
      },
    })

  const setY = (dy: number) =>
    bumpFit({
      position: {
        ...value.fit.position,
        y: clamp(value.fit.position.y + dy, -0.6, 0.6),
      },
    })

  return (
    <div className="absolute right-3 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-3">
      <div className="flex flex-col items-center gap-1 rounded-full bg-black/35 p-1.5 backdrop-blur">
        <Btn label="Agrandir" onClick={() => bumpFit({ scale: clamp(value.fit.scale + SCALE_STEP, 0.5, 2.2) })}>
          <Plus className="h-4 w-4" />
        </Btn>
        <span className="text-[9px] font-semibold uppercase tracking-wide text-white/80">
          Taille
        </span>
        <Btn label="Réduire" onClick={() => bumpFit({ scale: clamp(value.fit.scale - SCALE_STEP, 0.5, 2.2) })}>
          <Minus className="h-4 w-4" />
        </Btn>
      </div>

      <div className="flex flex-col items-center gap-1 rounded-full bg-black/35 p-1.5 backdrop-blur">
        <Btn label="Monter" onClick={() => setY(Y_STEP)}>
          <ChevronUp className="h-4 w-4" />
        </Btn>
        <span className="text-[9px] font-semibold uppercase tracking-wide text-white/80">
          Hauteur
        </span>
        <Btn label="Descendre" onClick={() => setY(-Y_STEP)}>
          <ChevronDown className="h-4 w-4" />
        </Btn>
      </div>
    </div>
  )
}
