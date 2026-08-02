import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { products } from '../data/products'

export function TryOnComparePage() {
  const left = products[0]
  const right = products[6]

  return (
    <div className="relative min-h-svh bg-black text-white">
      <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between px-4 py-4 sm:px-6">
        <Link
          to="/try-on"
          className="inline-flex items-center gap-2 rounded-full bg-black/50 px-3 py-2 text-sm font-semibold backdrop-blur"
        >
          <ArrowLeft className="h-4 w-4" /> Retour
        </Link>
        <p className="text-sm font-bold">Comparaison</p>
        <Link
          to="/try-on/results"
          className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-black"
        >
          Résultats
        </Link>
      </div>

      <div className="grid min-h-svh md:grid-cols-2">
        <ComparePane
          image="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80"
          frame={left.image}
          label={`${left.brand} ${left.name}`}
          price={`${left.price} DT`}
        />
        <ComparePane
          image="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80&sat=-30"
          frame={right.image}
          label={`${right.brand} ${right.name}`}
          price={`${right.price} DT`}
          edge
        />
      </div>
    </div>
  )
}

function ComparePane({
  image,
  frame,
  label,
  price,
  edge,
}: {
  image: string
  frame: string
  label: string
  price: string
  edge?: boolean
}) {
  return (
    <div
      className={[
        'relative min-h-[50svh] overflow-hidden',
        edge ? 'border-t border-white/20 md:border-l md:border-t-0' : '',
      ].join(' ')}
    >
      <img src={image} alt="" className="h-full w-full object-cover" />
      <div className="pointer-events-none absolute left-1/2 top-[42%] w-[45%] -translate-x-1/2 -translate-y-1/2 md:w-[38%]">
        <img
          src={frame}
          alt=""
          className="w-full opacity-90 mix-blend-multiply drop-shadow-lg"
        />
      </div>
      <div className="absolute bottom-6 left-4 right-4 rounded-md bg-black/60 px-4 py-3 backdrop-blur">
        <p className="text-sm font-bold">{label}</p>
        <p className="text-xs text-white/70">{price}</p>
      </div>
    </div>
  )
}
