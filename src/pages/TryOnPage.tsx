import {
  Camera,
  Columns2,
  Settings,
  Sparkles,
  SwitchCamera,
  X,
} from 'lucide-react'
import { useMemo } from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { VirtualTryOn } from '../components/tryon/VirtualTryOn'
import { findProduct, products } from '../data/products'
import { DEV_CALIBRATE_PARAM } from '../tryon/config'
import { isTryOnCompatible } from '../tryon/calibration'

export function TryOnPage() {
  const { productId } = useParams()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const colorName = searchParams.get('color') ?? undefined

  const requested = findProduct(productId)
  const missing = Boolean(productId) && !requested

  // The rail shows compatible frames only. A SKU reached from its product
  // page is inserted even when it falls outside the default short list.
  const frames = useMemo(() => {
    const compatible = products.filter(isTryOnCompatible)
    const base = compatible.slice(0, 6)
    if (
      requested &&
      isTryOnCompatible(requested) &&
      !base.some((p) => p.id === requested.id)
    ) {
      return [requested, ...base.slice(0, 5)]
    }
    return base
  }, [requested])

  const current = requested ?? frames[0]
  const from = (location.state as { from?: string } | null)?.from
  const productReturn = current
    ? `/product/${current.id}${searchParams.toString() ? `?${searchParams}` : ''}`
    : '/shop'
  const closeTo = from ?? (missing ? '/shop' : productReturn)

  function selectFrame(id: string) {
    const next = new URLSearchParams()
    const calibrate = searchParams.get(DEV_CALIBRATE_PARAM)
    if (calibrate !== null) next.set(DEV_CALIBRATE_PARAM, calibrate)
    const query = next.toString()
    navigate(`/try-on/${id}${query ? `?${query}` : ''}`, {
      replace: true,
      state: location.state,
    })
  }

  return (
    <div className="relative h-svh overflow-hidden bg-black text-white">
      {/*
        One stage for every breakpoint. The desktop chrome is overlaid rather
        than laid out around it, because rendering a second <VirtualTryOn> for a
        responsive variant would mount a second session and open a second
        camera. The insets keep the feed clear of the side panels.
      */}
      <div className="absolute inset-0 lg:left-[280px] lg:right-[72px]">
        {missing ? (
          <div className="flex h-full items-center justify-center px-6 text-center">
            <div>
              <p className="text-lg font-semibold">Monture introuvable</p>
              <p className="mt-2 text-sm text-white/70">
                Cette référence n’existe pas au catalogue. Choisissez une autre
                monture.
              </p>
            </div>
          </div>
        ) : (
          <VirtualTryOn product={current} colorName={colorName} />
        )}
      </div>

      {/* Desktop: frame picker */}
      <aside className="absolute inset-y-0 left-0 z-10 hidden w-[280px] overflow-y-auto border-r border-white/10 bg-neutral-950 p-4 lg:block">
        <div className="mb-4 flex items-center justify-between">
          <Link to="/" className="text-lg font-extrabold">
            Visiony
          </Link>
          <Link to={closeTo} className="text-white/70 hover:text-white" aria-label="Fermer l'essayage">
            <X className="h-5 w-5" />
          </Link>
        </div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-white/50">
          Choisir une monture
        </p>
        <ul className="space-y-2">
          {frames.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => selectFrame(p.id)}
                className={[
                  'flex w-full cursor-pointer items-center gap-3 rounded-md border p-2 text-left transition-colors',
                  current?.id === p.id
                    ? 'border-white bg-white/10'
                    : 'border-transparent hover:bg-white/5',
                ].join(' ')}
                aria-current={current?.id === p.id ? 'true' : undefined}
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

      {/* Desktop: tool rail */}
      <aside className="absolute inset-y-0 right-0 z-10 hidden w-[72px] flex-col items-center gap-4 border-l border-white/10 bg-neutral-950 py-6 lg:flex">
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

      {/* Mobile chrome */}
      <div className="lg:hidden">
        <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between px-4 py-4 pt-[max(1rem,env(safe-area-inset-top))] landscape:py-2 landscape:pt-[max(0.5rem,env(safe-area-inset-top))]">
          <Link to="/" className="text-lg font-extrabold">
            Visiony
          </Link>
          <Link
            to={closeTo}
            className="rounded-full bg-black/40 p-2 backdrop-blur"
            aria-label="Fermer l'essayage"
          >
            <X className="h-5 w-5" />
          </Link>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black via-black/80 to-transparent px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-16 landscape:pb-[max(0.75rem,env(safe-area-inset-bottom))] landscape:pt-8">
          {current && !missing ? (
            <p className="mb-3 text-center text-sm font-semibold landscape:mb-1.5">
              {current.brand} {current.name}
            </p>
          ) : null}
          <div className="mb-4 flex gap-3 overflow-x-auto pb-1 landscape:mb-2">
            {frames.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectFrame(p.id)}
                className={[
                  'h-16 w-16 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 landscape:h-12 landscape:w-12',
                  current?.id === p.id
                    ? 'border-white'
                    : 'border-transparent opacity-70',
                ].join(' ')}
                aria-label={`${p.brand} ${p.name}`}
                aria-current={current?.id === p.id ? 'true' : undefined}
              >
                <img src={p.image} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="flex items-center justify-center gap-6 landscape:gap-4">
            <Link
              to="/try-on/compare"
              className="rounded-full bg-white/15 p-3 backdrop-blur"
              aria-label="Comparer les montures"
            >
              <Columns2 className="h-5 w-5" />
            </Link>
            <button
              type="button"
              className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/20 landscape:h-12 landscape:w-12"
              aria-label="Capturer"
            >
              <span className="h-12 w-12 rounded-full bg-white landscape:h-9 landscape:w-9" />
            </button>
            <Link
              to="/try-on/results"
              className="rounded-full bg-white/15 p-3 backdrop-blur"
              aria-label="Voir les résultats"
            >
              <Sparkles className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
