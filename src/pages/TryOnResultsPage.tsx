import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ProductCard } from '../components/product/ProductCard'
import { Button } from '../components/ui/Button'
import { products } from '../data/products'

export function TryOnResultsPage() {
  const ranked = [...products]
    .filter((p) => p.match)
    .sort((a, b) => (b.match ?? 0) - (a.match ?? 0))

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/try-on"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-visiony-gray hover:text-black"
      >
        <ArrowLeft className="h-4 w-4" /> Retour à l’essai
      </Link>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Résultats pour vous
          </h1>
          <p className="mt-1 text-sm text-visiony-gray">
            Montures classées selon votre essai virtuel et votre morphologie
          </p>
        </div>
        <Link to="/ai-analysis">
          <Button variant="outline" size="sm">
            Affiner avec l’analyse IA
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {ranked.map((product) => (
          <ProductCard key={product.id} product={product} showMatch />
        ))}
      </div>
    </div>
  )
}
