import { ScanFace } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'

export function AiAnalysisPage() {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
      <div className="order-2 lg:order-1">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-visiony-border px-3 py-1 text-xs font-semibold">
          <ScanFace className="h-3.5 w-3.5" />
          Analyse faciale IA
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Quelle forme de lunettes vous convient ?
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-visiony-gray sm:text-base">
          Prenez une photo ou activez votre caméra. Notre IA analyse votre
          morphologie et recommande les formes de montures les plus flatteuses
          pour votre visage.
        </p>
        <ul className="mt-6 space-y-2 text-sm text-neutral-700">
          <li>· Détection automatique de la forme du visage</li>
          <li>· Recommandations personnalisées</li>
          <li>· Lien direct vers l’essai virtuel</li>
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/ai-analysis/result">
            <Button size="lg">Commencer l’analyse</Button>
          </Link>
          <Link to="/try-on">
            <Button size="lg" variant="outline">
              Essai virtuel
            </Button>
          </Link>
        </div>
      </div>

      <div className="order-1 relative overflow-hidden rounded-md border border-visiony-border lg:order-2">
        <img
          src="https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=1000&q=80"
          alt="Analyse faciale"
          className="aspect-[4/5] w-full object-cover"
        />
        {/* Face mesh overlay simulation */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-[55%] w-[45%] rounded-[45%] border-2 border-dashed border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.15)]" />
        </div>
        <div className="absolute bottom-4 left-4 right-4 rounded-md bg-white/95 px-4 py-3 text-sm font-semibold shadow-sm">
          Positionnez votre visage dans le cadre
        </div>
      </div>
    </div>
  )
}
