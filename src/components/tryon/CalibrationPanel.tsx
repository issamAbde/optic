import { Copy, RotateCcw } from 'lucide-react'
import { useState } from 'react'

import {
  MODEL_ROTATION_RANGE,
  PRODUCT_FIT_RANGE,
  serializeCatalogFit,
} from '../../tryon/fit/productFit'
import type { ProductFit, Vec3 } from '../../tryon/types'

interface CalibrationPanelProps {
  productLabel?: string
  fit: ProductFit
  modelRotation: Vec3
  onFitChange: (fit: ProductFit) => void
  onModelRotationChange: (rotation: Vec3) => void
  onReset: () => void
}

function SliderRow({
  label,
  hint,
  value,
  min,
  max,
  step,
  onChange,
  fmt,
}: {
  label: string
  hint: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  fmt?: (v: number) => string
}) {
  return (
    <label className="flex items-center gap-2 text-[11px] text-slate-200" title={hint}>
      <span className="w-14 shrink-0 font-mono">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1 flex-1 accent-sky-400"
      />
      <span className="w-12 shrink-0 text-right font-mono">
        {fmt ? fmt(value) : value.toFixed(2)}
      </span>
    </label>
  )
}

/**
 * Interactive product-fit editor. Mounted only from DEV + `?calibrate=1`.
 * Copy output is a `virtualTryOn` snippet for `src/data/products.ts`.
 */
export function CalibrationPanel({
  productLabel,
  fit,
  modelRotation,
  onFitChange,
  onModelRotationChange,
  onReset,
}: CalibrationPanelProps) {
  const [copied, setCopied] = useState(false)

  const setScale = (scale: number) => onFitChange({ ...fit, scale })
  const setPos = (axis: keyof Vec3, value: number) =>
    onFitChange({ ...fit, position: { ...fit.position, [axis]: value } })
  const setRot = (axis: keyof Vec3, value: number) =>
    onFitChange({ ...fit, rotation: { ...fit.rotation, [axis]: value } })
  const setModel = (axis: keyof Vec3, value: number) =>
    onModelRotationChange({ ...modelRotation, [axis]: value })

  const copyJson = async () => {
    const json = serializeCatalogFit(fit, modelRotation)
    try {
      await navigator.clipboard.writeText(json)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1200)
    } catch {
      /* clipboard may be blocked in insecure contexts */
    }
  }

  const pos = PRODUCT_FIT_RANGE.position
  const rot = PRODUCT_FIT_RANGE.rotation
  const mdl = MODEL_ROTATION_RANGE

  return (
    <div className="absolute left-3 top-16 z-40 max-h-[min(100%,32rem)] w-72 overflow-y-auto rounded-xl border border-white/10 bg-slate-900/90 p-3 text-white shadow-2xl backdrop-blur lg:top-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-300">
            DEV calibration
          </p>
          {productLabel ? (
            <p className="truncate text-[10px] text-white/60">{productLabel}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => void copyJson()}
            className="flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[10px] hover:bg-white/20"
          >
            <Copy className="h-3 w-3" /> {copied ? 'Copied' : 'JSON'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[10px] hover:bg-white/20"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>
      </div>

      <p className="mb-2 text-[10px] leading-snug text-white/50">
        Face pose is tracked separately. These values are the product overlay —
        paste the JSON into <span className="font-mono">virtualTryOn</span>.
      </p>

      <div className="space-y-1.5">
        <p className="pt-1 text-[10px] uppercase tracking-wide text-slate-400">
          Fit on face
        </p>
        <SliderRow
          label="scale"
          hint="Uniform size. 1 = 140 mm reference at tracked IPD."
          value={fit.scale}
          min={PRODUCT_FIT_RANGE.scale.min}
          max={PRODUCT_FIT_RANGE.scale.max}
          step={PRODUCT_FIT_RANGE.scale.step}
          onChange={setScale}
        />
        <SliderRow
          label="pos x"
          hint="Left/right of the nose. +X is the wearer's right."
          value={fit.position.x}
          min={pos.min}
          max={pos.max}
          step={pos.step}
          onChange={(v) => setPos('x', v)}
        />
        <SliderRow
          label="pos y"
          hint="Up/down the bridge. +Y is up."
          value={fit.position.y}
          min={pos.min}
          max={pos.max}
          step={pos.step}
          onChange={(v) => setPos('y', v)}
        />
        <SliderRow
          label="pos z"
          hint="Toward/away from the face. +Z is toward the camera."
          value={fit.position.z}
          min={pos.min}
          max={pos.max}
          step={pos.step}
          onChange={(v) => setPos('z', v)}
        />
        <SliderRow
          label="rot x°"
          hint="Pitch. Positive tilts the rims down onto the cheeks."
          value={fit.rotation.x}
          min={rot.min}
          max={rot.max}
          step={rot.step}
          onChange={(v) => setRot('x', v)}
          fmt={(v) => `${v.toFixed(1)}°`}
        />
        <SliderRow
          label="rot y°"
          hint="Yaw. Turns one temple closer to the face."
          value={fit.rotation.y}
          min={rot.min}
          max={rot.max}
          step={rot.step}
          onChange={(v) => setRot('y', v)}
          fmt={(v) => `${v.toFixed(1)}°`}
        />
        <SliderRow
          label="rot z°"
          hint="Roll. Raises one temple relative to the other."
          value={fit.rotation.z}
          min={rot.min}
          max={rot.max}
          step={rot.step}
          onChange={(v) => setRot('z', v)}
          fmt={(v) => `${v.toFixed(1)}°`}
        />

        <p className="pt-2 text-[10px] uppercase tracking-wide text-slate-400">
          GLB orientation
        </p>
        <SliderRow
          label="mdl x°"
          hint="Authored-axis correction (pitch). Does not move the fit on the face."
          value={modelRotation.x}
          min={mdl.min}
          max={mdl.max}
          step={mdl.step}
          onChange={(v) => setModel('x', v)}
          fmt={(v) => `${v.toFixed(0)}°`}
        />
        <SliderRow
          label="mdl y°"
          hint="Authored-axis correction (yaw). Use 180 if the GLB faces backward."
          value={modelRotation.y}
          min={mdl.min}
          max={mdl.max}
          step={mdl.step}
          onChange={(v) => setModel('y', v)}
          fmt={(v) => `${v.toFixed(0)}°`}
        />
        <SliderRow
          label="mdl z°"
          hint="Authored-axis correction (roll)."
          value={modelRotation.z}
          min={mdl.min}
          max={mdl.max}
          step={mdl.step}
          onChange={(v) => setModel('z', v)}
          fmt={(v) => `${v.toFixed(0)}°`}
        />
      </div>
    </div>
  )
}
