import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Product } from '../../data/products'
import { Badge } from '../ui/Badge'

type ProductCardProps = {
  product: Product
  showMatch?: boolean
}

export function ProductCard({ product, showMatch }: ProductCardProps) {
  return (
    <article className="group flex flex-col">
      <Link
        to={`/product/${product.id}`}
        className="relative mb-3 aspect-[4/3] overflow-hidden rounded-md border border-visiony-border bg-visiony-surface"
      >
        <img
          src={product.image}
          alt={`${product.brand} ${product.name}`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex gap-2">
          {product.isNew ? <Badge tone="black">New</Badge> : null}
          {product.onSale ? <Badge tone="red">Sale</Badge> : null}
        </div>
        <button
          type="button"
          aria-label="Ajouter aux favoris"
          className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-neutral-600 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:text-visiony-red"
          onClick={(e) => e.preventDefault()}
        >
          <Heart className="h-4 w-4" />
        </button>
        {showMatch && product.match ? (
          <div className="absolute bottom-3 left-3 right-3">
            <div className="rounded-md bg-white/95 px-3 py-2 text-xs font-semibold shadow-sm">
              <div className="mb-1 flex justify-between">
                <span>Compatibilité</span>
                <span>{product.match}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200">
                <div
                  className="h-full rounded-full bg-black"
                  style={{ width: `${product.match}%` }}
                />
              </div>
            </div>
          </div>
        ) : null}
      </Link>
      <div className="flex items-start justify-between gap-2">
        <div className="text-left">
          <p className="text-xs font-medium uppercase tracking-wide text-visiony-gray">
            {product.brand}
          </p>
          <Link
            to={`/product/${product.id}`}
            className="mt-0.5 block text-sm font-semibold text-black hover:underline"
          >
            {product.name}
          </Link>
        </div>
        <p className="shrink-0 text-sm font-bold">{product.price} DT</p>
      </div>
    </article>
  )
}
