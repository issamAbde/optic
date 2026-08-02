import { Check, Package, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'

const timeline = [
  {
    label: 'Commande confirmée',
    date: '01 août 2026 · 10:24',
    done: true,
    icon: Check,
  },
  {
    label: 'En préparation',
    date: '01 août 2026 · 14:10',
    done: true,
    icon: Package,
  },
  {
    label: 'Expédiée',
    date: '02 août 2026 · 09:00',
    done: true,
    current: true,
    icon: Truck,
  },
  {
    label: 'Livrée',
    date: 'Estimation · 03–04 août',
    done: false,
    icon: Check,
  },
]

export function OrderTrackingPage() {
  const { id } = useParams()

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-visiony-gray">Suivi de commande</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
            {id ?? 'CMD-2912'}
          </h1>
        </div>
        <Badge tone="orange">En cours</Badge>
      </div>

      <div className="rounded-md border border-visiony-border p-6">
        <ol className="relative space-y-0">
          {timeline.map((step, i) => {
            const Icon = step.icon
            const isLast = i === timeline.length - 1
            return (
              <li key={step.label} className="relative flex gap-4 pb-8 last:pb-0">
                {!isLast ? (
                  <span
                    className={[
                      'absolute left-[15px] top-8 h-[calc(100%-16px)] w-px',
                      step.done ? 'bg-black' : 'bg-visiony-border',
                    ].join(' ')}
                  />
                ) : null}
                <span
                  className={[
                    'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2',
                    step.done
                      ? 'border-black bg-black text-white'
                      : 'border-visiony-border bg-white text-visiony-muted',
                    step.current ? 'ring-4 ring-neutral-200' : '',
                  ].join(' ')}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="pt-0.5">
                  <p
                    className={[
                      'text-sm font-bold',
                      step.done ? 'text-black' : 'text-visiony-muted',
                    ].join(' ')}
                  >
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-xs text-visiony-gray">{step.date}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/account">
          <Button variant="outline">Retour au compte</Button>
        </Link>
        <Link to="/shop">
          <Button>Continuer vos achats</Button>
        </Link>
      </div>
    </div>
  )
}
