import type { InputHTMLAttributes } from 'react'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
}

export function Input({ label, error, className = '', id, ...props }: InputProps) {
  const inputId = id ?? props.name

  return (
    <label className="flex flex-col gap-1.5 text-left">
      {label ? (
        <span className="text-sm font-medium text-neutral-700">{label}</span>
      ) : null}
      <input
        id={inputId}
        className={[
          'w-full rounded-md border border-visiony-border bg-white px-4 py-3 text-sm text-black outline-none transition-colors placeholder:text-visiony-muted focus:border-black',
          error ? 'border-visiony-red' : '',
          className,
        ].join(' ')}
        {...props}
      />
      {error ? <span className="text-xs text-visiony-red">{error}</span> : null}
    </label>
  )
}
