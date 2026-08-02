type BadgeProps = {
  children: React.ReactNode
  tone?: 'red' | 'green' | 'orange' | 'gray' | 'black'
  className?: string
}

const tones = {
  red: 'bg-visiony-red text-white',
  green: 'bg-emerald-100 text-emerald-700',
  orange: 'bg-amber-100 text-amber-700',
  gray: 'bg-neutral-100 text-neutral-600',
  black: 'bg-black text-white',
}

export function Badge({ children, tone = 'red', className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        tones[tone],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  )
}
