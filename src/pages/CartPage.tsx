import { Minus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { cartItems as initialCart } from '../data/products'

export function CartPage() {
  const [items, setItems] = useState(
    initialCart.map((item) => ({ ...item })),
  )

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.qty,
    0,
  )
  const shipping = subtotal >= 200 ? 0 : 12
  const total = subtotal + shipping

  function updateQty(id: string, delta: number) {
    setItems((prev) =>
      prev
        .map((item) =>
          item.product.id === id
            ? { ...item, qty: Math.max(0, item.qty + delta) }
            : item,
        )
        .filter((item) => item.qty > 0),
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-2xl font-extrabold tracking-tight sm:text-3xl">
        Panier ({items.length} article{items.length > 1 ? 's' : ''})
      </h1>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="divide-y divide-visiony-border rounded-md border border-visiony-border">
          {items.map((item) => (
            <div
              key={item.product.id}
              className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
            >
              <img
                src={item.product.image}
                alt={item.product.name}
                className="h-28 w-28 shrink-0 rounded-md object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase text-visiony-gray">
                  {item.product.brand}
                </p>
                <p className="font-bold">{item.product.name}</p>
                <p className="mt-1 text-xs text-visiony-gray">
                  {item.color} · {item.size}
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="inline-flex items-center rounded-md border border-visiony-border">
                    <button
                      type="button"
                      className="p-2 hover:bg-neutral-50"
                      onClick={() => updateQty(item.product.id, -1)}
                      aria-label="Diminuer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-semibold">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      className="p-2 hover:bg-neutral-50"
                      onClick={() => updateQty(item.product.id, 1)}
                      aria-label="Augmenter"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="p-2 text-visiony-gray hover:text-visiony-red"
                    onClick={() => updateQty(item.product.id, -item.qty)}
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="text-right text-base font-bold sm:min-w-24">
                {item.product.price * item.qty} DT
              </p>
            </div>
          ))}

          {!items.length ? (
            <div className="px-5 py-16 text-center">
              <p className="text-sm text-visiony-gray">Votre panier est vide.</p>
              <Link to="/shop" className="mt-4 inline-block">
                <Button>Continuer vos achats</Button>
              </Link>
            </div>
          ) : null}
        </div>

        <aside className="h-fit rounded-md border border-visiony-border p-5">
          <h2 className="mb-4 text-sm font-bold">Récapitulatif</h2>
          <dl className="space-y-3 text-sm">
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
            <div className="flex justify-between border-t border-visiony-border pt-3 text-base">
              <dt className="font-bold">Total</dt>
              <dd className="font-extrabold">{total} DT</dd>
            </div>
          </dl>
          <Link to="/checkout" className="mt-5 block">
            <Button fullWidth size="lg" disabled={!items.length}>
              Passer la commande
            </Button>
          </Link>
          <Link
            to="/shop"
            className="mt-3 block text-center text-xs font-semibold text-visiony-gray hover:text-black"
          >
            Continuer vos achats
          </Link>
        </aside>
      </div>
    </div>
  )
}
