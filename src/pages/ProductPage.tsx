import { Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ProductCard } from '../components/product/ProductCard'
import { Button } from '../components/ui/Button'
import { findProduct, products } from '../data/products'
import { isTryOnCompatible } from '../tryon/calibration'

export function ProductPage() {
  const { id } = useParams()
  const product = findProduct(id)
  const [params, setParams] = useSearchParams()
  const [activeImg, setActiveImg] = useState(0)
  const [tab, setTab] = useState<'description' | 'livraison' | 'garantie'>(
    'description',
  )

  useEffect(() => {
    setActiveImg(0)
    setTab('description')
  }, [product?.id])

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold tracking-tight">
          Monture introuvable
        </h1>
        <p className="mt-2 text-sm text-visiony-gray">
          Cette référence n’existe plus au catalogue.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block text-sm font-semibold underline"
        >
          Retour à la boutique
        </Link>
      </div>
    )
  }

  const gallery = product.images ?? [product.image]
  const color =
    product.colors.find((c) => c.name === params.get('color'))?.name ??
    product.colors[0]?.name
  const size =
    product.sizes.find((s) => s.label === params.get('size'))?.label ??
    product.sizes[1]?.label ??
    product.sizes[0]?.label
  const tryOnCompatible = isTryOnCompatible(product)
  const related = products.filter((p) => p.id !== product.id).slice(0, 4)

  function setSelection(key: 'color' | 'size', value: string) {
    const next = new URLSearchParams(params)
    next.set(key, value)
    setParams(next, { replace: true })
  }

  const tryOnSearch = new URLSearchParams()
  if (color) tryOnSearch.set('color', color)
  if (size) tryOnSearch.set('size', size)
  const tryOnQuery = tryOnSearch.toString()

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-6 text-xs text-visiony-gray">
        <Link to="/" className="hover:text-black">
          Accueil
        </Link>
        <span className="mx-2">›</span>
        <Link to="/shop" className="hover:text-black">
          Lunettes
        </Link>
        <span className="mx-2">›</span>
        <span className="text-black">
          {product.brand} {product.name}
        </span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-md border border-visiony-border bg-visiony-surface">
            <img
              src={gallery[activeImg]}
              alt={`${product.brand} ${product.name}`}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="mt-3 flex gap-3">
            {gallery.map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => setActiveImg(i)}
                className={[
                  'h-20 w-20 overflow-hidden rounded-md border-2',
                  activeImg === i ? 'border-black' : 'border-visiony-border',
                ].join(' ')}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="text-left">
          <p className="text-sm font-semibold uppercase tracking-wide text-visiony-gray">
            {product.brand}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
            {product.name}
          </h1>
          <div className="mt-3 flex items-center gap-3">
            <p className="text-2xl font-bold">{product.price} DT</p>
            <div className="flex items-center gap-1 text-sm text-visiony-gray">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-black">{product.rating}</span>
              <span>({product.reviews} avis)</span>
            </div>
          </div>

          <div className="mt-8">
            <p className="mb-2 text-sm font-bold">Couleur · {color}</p>
            <div className="flex gap-2">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  title={c.name}
                  onClick={() => setSelection('color', c.name)}
                  className={[
                    'h-9 w-9 rounded-full border-2',
                    color === c.name
                      ? 'border-black'
                      : 'border-transparent ring-1 ring-visiony-border',
                  ].join(' ')}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="mt-6">
            <p className="mb-2 text-sm font-bold">Taille</p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setSelection('size', s.label)}
                  className={[
                    'min-w-16 rounded-md border px-4 py-2 text-sm font-semibold',
                    size === s.label
                      ? 'border-black bg-black text-white'
                      : 'border-visiony-border hover:border-black',
                  ].join(' ')}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-visiony-gray">
              {product.sizes.find((s) => s.label === size)?.measure}
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {tryOnCompatible ? (
              <Link
                to={{
                  pathname: `/try-on/${product.id}`,
                  search: tryOnQuery ? `?${tryOnQuery}` : '',
                }}
                state={{
                  from: `/product/${product.id}${tryOnQuery ? `?${tryOnQuery}` : ''}`,
                }}
              >
                <Button fullWidth size="lg">
                  Essayer virtuellement
                </Button>
              </Link>
            ) : (
              <p className="rounded-md border border-visiony-border bg-visiony-surface px-4 py-3 text-sm text-visiony-gray">
                L’essayage virtuel n’est pas encore disponible pour cette monture.
              </p>
            )}
            <Link to="/cart">
              <Button fullWidth size="lg" variant="outline" className="mt-3">
                Ajouter au panier
              </Button>
            </Link>
          </div>

          <div className="mt-10 border-t border-visiony-border pt-6">
            <div className="mb-4 flex gap-6 text-sm font-semibold">
              {(
                [
                  ['description', 'Description'],
                  ['livraison', 'Livraison'],
                  ['garantie', 'Garantie'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={[
                    'pb-2 border-b-2',
                    tab === key
                      ? 'border-black text-black'
                      : 'border-transparent text-visiony-gray',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-sm leading-relaxed text-visiony-gray">
              {tab === 'description' &&
                `Monture ${product.brand} ${product.name}, forme ${product.shape}. Design intemporel, confort optimal pour un port quotidien.`}
              {tab === 'livraison' &&
                'Livraison gratuite dès 200 DT. Expédition sous 24–48h en Tunisie. Suivi en temps réel.'}
              {tab === 'garantie' &&
                'Garantie constructeur 1 an contre les défauts de fabrication. SAV Visiony inclus.'}
            </p>
          </div>
        </div>
      </div>

      <section className="mt-16">
        <h2 className="mb-6 text-xl font-extrabold">Vous aimerez aussi</h2>
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  )
}
