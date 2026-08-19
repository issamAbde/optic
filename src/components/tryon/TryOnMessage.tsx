import type { ComponentType } from 'react'

interface TryOnMessageProps {
  icon: ComponentType<{ className?: string }>
  title: string
  description?: string
  steps?: string[]
  tone?: 'info' | 'error'
  spin?: boolean
  action?: { label: string; onClick: () => void }
  footnote?: string
}

/**
 * Centred panel covering the stage for every non-live phase: checking, idle,
 * starting, unsupported and error. One component for all of them so the states
 * stay visually consistent and cannot drift apart.
 */
export function TryOnMessage({
  icon: Icon,
  title,
  description,
  steps,
  tone = 'info',
  spin = false,
  action,
  footnote,
}: TryOnMessageProps) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-neutral-950/80 px-6 py-6 backdrop-blur-sm landscape:py-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tryon-message-title"
    >
      <div className="flex max-w-sm flex-col items-center text-center">
        <span
          className={[
            'mb-4 flex h-12 w-12 items-center justify-center rounded-full',
            tone === 'error' ? 'bg-visiony-red/15' : 'bg-white/10',
          ].join(' ')}
        >
          <Icon
            className={[
              'h-6 w-6',
              tone === 'error' ? 'text-visiony-red' : 'text-white',
              spin ? 'animate-spin motion-reduce:animate-none' : '',
            ].join(' ')}
          />
        </span>

        <h2 id="tryon-message-title" className="text-base font-bold text-white sm:text-lg">
          {title}
        </h2>

        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            {description}
          </p>
        ) : null}

        {steps && steps.length > 0 ? (
          <ol className="mt-4 w-full space-y-2 text-left text-sm text-white/75">
            {steps.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-[11px] font-bold text-white">
                  {i + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        ) : null}

        {action ? (
          <button
            type="button"
            onClick={action.onClick}
            className="mt-5 inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-white px-6 py-3 text-sm font-semibold text-black transition-colors duration-200 hover:bg-neutral-200"
          >
            {action.label}
          </button>
        ) : null}

        {footnote ? (
          <p className="mt-4 text-xs text-white/50">{footnote}</p>
        ) : null}
      </div>
    </div>
  )
}
