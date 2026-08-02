import {
  Camera,
  Columns2,
  Settings,
  Sparkles,
  SwitchCamera,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { products } from '../data/products'

export function TryOnPage() {
  const [active, setActive] = useState(0)
  const frames = products.slice(0, 6)
  const current = frames[active]

  return (
    <div className="relative min-h-svh bg-black text-white">
      {/* Desktop layout */}
      <div className="hidden h-svh lg:grid lg:grid-cols-[280px_1fr_72px]">
        <aside className="overflow-y-auto border-r border-white/10 bg-neutral-950 p-4">
          <div className="mb-4 flex items-center justify-between">
            <Link to="/" className="text-lg font-extrabold">
              Visiony
            </Link>
            <Link to={`/product/${current.id}`} className="text-white/70 hover:text-white">
              <X className="h-5 w-5" />
            </Link>
          </div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-white/50">
            Choisir une monture
          </p>
          <ul className="space-y-2">
            {frames.map((p, i) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  className={[
                    'flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors',
                    active === i
                      ? 'border-white bg-white/10'
                      : 'border-transparent hover:bg-white/5',
                  ].join(' ')}
                >
                  <img
                    src={p.image}
                    alt=""
                    className="h-14 w-14 rounded object-cover"
                  />
                  <div>
                    <p className="text-xs text-white/60">{p.brand}</p>
                    <p className="text-sm font-semibold">{p.name}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-6 space-y-2">
            <Link
              to="/try-on/compare"
              className="flex items-center gap-2 rounded-md border border-white/20 px-3 py-2.5 text-sm font-semibold hover:bg-white/10"
            >
              <Columns2 className="h-4 w-4" /> Comparer
            </Link>
            <Link
              to="/try-on/results"
              className="flex items-center gap-2 rounded-md bg-white px-3 py-2.5 text-sm font-semibold text-black hover:bg-neutral-200"
            >
              <Sparkles className="h-4 w-4" /> Voir résultats
            </Link>
          </div>
        </aside>

        <div className="relative overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1400&q=80"
            alt="Essai virtuel"
            className="h-full w-full object-cover"
          />
          {/* Simulated glasses overlay */}
          <div className="pointer-events-none absolute left-1/2 top-[42%] w-[38%] -translate-x-1/2 -translate-y-1/2">
            <img
              src={current.image}
              alt={current.name}
              className="w-full opacity-90 mix-blend-multiply drop-shadow-lg"
            />
          </div>
          <div className="absolute bottom-6 left-6 rounded-md bg-black/60 px-4 py-3 backdrop-blur">
            <p className="text-xs text-white/60">{current.brand}</p>
            <p className="font-bold">
              {current.name} · {current.price} DT
            </p>
          </div>
        </div>

        <aside className="flex flex-col items-center gap-4 border-l border-white/10 bg-neutral-950 py-6">
          <button type="button" className="rounded-full p-3 hover:bg-white/10" aria-label="Photo">
            <Camera className="h-5 w-5" />
          </button>
          <button type="button" className="rounded-full p-3 hover:bg-white/10" aria-label="Retourner">
            <SwitchCamera className="h-5 w-5" />
          </button>
          <Link
            to="/try-on/compare"
            className="rounded-full p-3 hover:bg-white/10"
            aria-label="Comparer"
          >
            <Columns2 className="h-5 w-5" />
          </Link>
          <button type="button" className="mt-auto rounded-full p-3 hover:bg-white/10" aria-label="Réglages">
            <Settings className="h-5 w-5" />
          </button>
        </aside>
      </div>

      {/* Mobile layout */}
      <div className="relative flex h-svh flex-col lg:hidden">
        <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between px-4 py-4">
          <Link to="/" className="text-lg font-extrabold">
            Visiony
          </Link>
          <Link to="/shop" className="rounded-full bg-black/40 p-2 backdrop-blur">
            <X className="h-5 w-5" />
          </Link>
        </div>

        <div className="relative flex-1 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80"
            alt="Essai virtuel mobile"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute left-1/2 top-[40%] w-[55%] -translate-x-1/2 -translate-y-1/2">
            <img
              src={current.image}
              alt={current.name}
              className="w-full opacity-90 mix-blend-multiply drop-shadow-lg"
            />
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent px-4 pb-6 pt-16">
          <p className="mb-3 text-center text-sm font-semibold">
            {current.brand} {current.name}
          </p>
          <div className="mb-4 flex gap-3 overflow-x-auto pb-1">
            {frames.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActive(i)}
                className={[
                  'h-16 w-16 shrink-0 overflow-hidden rounded-md border-2',
                  active === i ? 'border-white' : 'border-transparent opacity-70',
                ].join(' ')}
              >
                <img src={p.image} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="flex items-center justify-center gap-6">
            <Link
              to="/try-on/compare"
              className="rounded-full bg-white/15 p-3 backdrop-blur"
            >
              <Columns2 className="h-5 w-5" />
            </Link>
            <button
              type="button"
              className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/20"
              aria-label="Capturer"
            >
              <span className="h-12 w-12 rounded-full bg-white" />
            </button>
            <Link
              to="/try-on/results"
              className="rounded-full bg-white/15 p-3 backdrop-blur"
            >
              <Sparkles className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
