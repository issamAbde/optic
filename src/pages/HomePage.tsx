import {
  ArrowRight,
  Camera,
  Package,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProductCard } from '../components/product/ProductCard'
import { Button } from '../components/ui/Button'
import { brands, categories, products } from '../data/products'

const features = [
  { icon: Camera, label: 'Essai virtuel IA', desc: 'Essayez chez vous' },
  { icon: Truck, label: 'Livraison gratuite', desc: 'Dès 200 DT' },
  { icon: ShieldCheck, label: 'Garantie 1 an', desc: 'Sur toutes montures' },
  { icon: RefreshCw, label: 'Retours faciles', desc: 'Sous 30 jours' },
]

export function HomePage() {
  const nouveautes = products.filter((p) => p.isNew).slice(0, 4)
  const featured = nouveautes.length ? nouveautes : products.slice(0, 4)

  return (
    <div>
      {/* Hero */}
      <section className="relative min-h-[72vh] overflow-hidden bg-neutral-900 text-white">
        <img
          src="https://images.unsplash.com/photo-1577803645773-f96470509666?w=1600&q=80"
          alt="Femme portant des lunettes Visiony"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
        <div className="relative mx-auto flex min-h-[72vh] max-w-7xl flex-col justify-center px-4 py-20 sm:px-6 lg:px-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-white/80">
            Visiony
          </p>
          <h1 className="max-w-xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Voyez le monde à votre façon
          </h1>
          <p className="mt-4 max-w-md text-base text-white/85 sm:text-lg">
            Découvrez notre collection de lunettes et trouvez la monture qui
            révèle votre style.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop">
              <Button size="lg" className="bg-white text-black hover:bg-neutral-100 border-white">
                Découvrir la collection
              </Button>
            </Link>
            <Link to="/try-on">
              <Button
                size="lg"
                variant="outline"
                className="border-white text-white hover:bg-white hover:text-black"
              >
                Essayer virtuellement
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-b border-visiony-border">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {features.map(({ icon: Icon, label, desc }) => (
            <div key={label} className="flex items-start gap-3">
              <div className="rounded-md border border-visiony-border p-2.5">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold">{label}</p>
                <p className="text-xs text-visiony-gray">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Catégories populaires
            </h2>
            <p className="mt-1 text-sm text-visiony-gray">
              Explorez nos univers
            </p>
          </div>
          <Link
            to="/shop"
            className="hidden items-center gap-1 text-sm font-semibold hover:underline sm:inline-flex"
          >
            Tout voir <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?cat=${cat.id}`}
              className="group overflow-hidden rounded-md border border-visiony-border"
            >
              <div className="aspect-square overflow-hidden bg-visiony-surface">
                <img
                  src={cat.image}
                  alt={cat.label}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <p className="px-3 py-3 text-center text-sm font-semibold">
                {cat.label}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* New arrivals */}
      <section className="bg-visiony-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Nouveautés
              </h2>
              <p className="mt-1 text-sm text-visiony-gray">
                Les dernières arrivées
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"
            >
              Voir tout <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* AI banner */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden rounded-md bg-neutral-900 text-white lg:grid-cols-2">
          <div className="flex flex-col justify-center px-8 py-12 sm:px-12">
            <Package className="mb-4 h-8 w-8 text-white/80" />
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Trouvez la forme qui vous convient
            </h2>
            <p className="mt-3 max-w-md text-sm text-white/75">
              Notre analyse faciale IA détecte votre morphologie et recommande
              les montures les plus flatteuses.
            </p>
            <div className="mt-6">
              <Link to="/ai-analysis">
                <Button className="bg-white text-black hover:bg-neutral-100 border-white">
                  Découvrir
                </Button>
              </Link>
            </div>
          </div>
          <div className="min-h-64">
            <img
              src="https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=1000&q=80"
              alt="Analyse faciale Visiony"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Brands */}
      <section className="border-t border-visiony-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-4 py-10 sm:px-6 lg:px-8">
          {brands.map((brand) => (
            <span
              key={brand}
              className="text-lg font-bold tracking-wide text-neutral-400 grayscale transition-colors hover:text-black"
            >
              {brand}
            </span>
          ))}
        </div>
      </section>
    </div>
  )
}
