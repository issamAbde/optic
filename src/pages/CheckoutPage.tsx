import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { cartItems } from '../data/products'

const steps = ['Livraison', 'Paiement', 'Confirmation'] as const

export function CheckoutPage() {
  const [step, setStep] = useState(0)
  const [delivery, setDelivery] = useState<'standard' | 'express'>('standard')

  const subtotal = cartItems.reduce((s, i) => s + i.product.price * i.qty, 0)
  const shipping = delivery === 'express' ? 25 : 0
  const total = subtotal + shipping

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-2xl font-extrabold tracking-tight">Checkout</h1>

      {/* Stepper */}
      <ol className="mb-10 flex items-center gap-2 sm:gap-4">
        {steps.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setStep(i)}
              className={[
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                i <= step ? 'bg-black text-white' : 'bg-neutral-200 text-neutral-500',
              ].join(' ')}
            >
              {i + 1}
            </button>
            <span
              className={[
                'hidden text-sm font-semibold sm:inline',
                i <= step ? 'text-black' : 'text-visiony-muted',
              ].join(' ')}
            >
              {label}
            </span>
            {i < steps.length - 1 ? (
              <div
                className={[
                  'ml-auto h-px flex-1',
                  i < step ? 'bg-black' : 'bg-visiony-border',
                ].join(' ')}
              />
            ) : null}
          </li>
        ))}
      </ol>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="rounded-md border border-visiony-border p-5 sm:p-6">
          {step === 0 ? (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold">Adresse de livraison</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Prénom" defaultValue="Hazem" />
                <Input label="Nom" defaultValue="Ben Ali" />
              </div>
              <Input label="Adresse" placeholder="12 rue de la République" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Ville" placeholder="Tunis" />
                <Input label="Code postal" placeholder="1000" />
              </div>
              <Input label="Téléphone" placeholder="+216 XX XXX XXX" />

              <h3 className="pt-4 text-sm font-bold">Mode de livraison</h3>
              <div className="space-y-2">
                <DeliveryOption
                  selected={delivery === 'standard'}
                  onSelect={() => setDelivery('standard')}
                  title="Standard (3–5 jours)"
                  price="Gratuite"
                />
                <DeliveryOption
                  selected={delivery === 'express'}
                  onSelect={() => setDelivery('express')}
                  title="Express (24–48h)"
                  price="25 DT"
                />
              </div>

              <Button size="lg" className="mt-4" onClick={() => setStep(1)}>
                Continuer vers le paiement
              </Button>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold">Paiement</h2>
              <Input label="Nom sur la carte" placeholder="Hazem Ben Ali" />
              <Input label="Numéro de carte" placeholder="•••• •••• •••• ••••" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Expiration" placeholder="MM/AA" />
                <Input label="CVC" placeholder="123" />
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button variant="outline" onClick={() => setStep(0)}>
                  Retour
                </Button>
                <Button size="lg" onClick={() => setStep(2)}>
                  Confirmer le paiement
                </Button>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                ✓
              </div>
              <h2 className="text-xl font-extrabold">Commande confirmée</h2>
              <p className="mt-2 text-sm text-visiony-gray">
                Merci ! Votre commande CMD-2955 est en préparation.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to="/order/CMD-2955">
                  <Button>Suivre ma commande</Button>
                </Link>
                <Link to="/shop">
                  <Button variant="outline">Retour boutique</Button>
                </Link>
              </div>
            </div>
          ) : null}
        </div>

        <aside className="h-fit rounded-md border border-visiony-border p-5 lg:sticky lg:top-24">
          <h2 className="mb-4 text-sm font-bold">Récapitulatif</h2>
          <ul className="mb-4 space-y-3">
            {cartItems.map((item) => (
              <li key={item.product.id} className="flex gap-3 text-sm">
                <img
                  src={item.product.image}
                  alt=""
                  className="h-14 w-14 rounded object-cover"
                />
                <div className="flex-1">
                  <p className="font-semibold">{item.product.name}</p>
                  <p className="text-xs text-visiony-gray">
                    ×{item.qty}
                  </p>
                </div>
                <p className="font-semibold">{item.product.price} DT</p>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-visiony-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-visiony-gray">Sous-total</dt>
              <dd className="font-semibold">{subtotal} DT</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-visiony-gray">Livraison</dt>
              <dd className="font-semibold">
                {shipping === 0 ? 'Gratuite' : `${shipping} DT`}
              </dd>
            </div>
            <div className="flex justify-between pt-2 text-base">
              <dt className="font-bold">Total</dt>
              <dd className="font-extrabold">{total} DT</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  )
}

function DeliveryOption({
  selected,
  onSelect,
  title,
  price,
}: {
  selected: boolean
  onSelect: () => void
  title: string
  price: string
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={[
        'flex w-full items-center justify-between rounded-md border px-4 py-3 text-left text-sm',
        selected ? 'border-black bg-neutral-50' : 'border-visiony-border',
      ].join(' ')}
    >
      <span className="font-semibold">{title}</span>
      <span className="text-visiony-gray">{price}</span>
    </button>
  )
}
