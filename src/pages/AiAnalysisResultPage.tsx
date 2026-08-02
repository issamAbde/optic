import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'

const recommendations = [
  {
    name: 'Rectangulaire',
    desc: 'Équilibre idéal pour les visages ovales',
  },
  {
    name: 'Wayfarer',
    desc: 'Style classique, polyvalent au quotidien',
  },
  {
    name: 'Clubmaster',
    desc: 'Contraste élégant sur le haut du visage',
  },
]

export function AiAnalysisResultPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-md border border-visiony-border">
          <img
            src="https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=900&q=80"
            alt="Résultat analyse"
            className="aspect-[4/5] w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <svg viewBox="0 0 200 240" className="h-[60%] w-auto opacity-80">
              <ellipse
                cx="100"
                cy="120"
                rx="55"
                ry="70"
                fill="none"
                stroke="white"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
            </svg>
          </div>
          <div className="absolute left-4 top-4 rounded-md bg-black px-3 py-1.5 text-sm font-bold text-white">
            Forme : Ovale
          </div>
        </div>

        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-visiony-gray">
            Résultat de l’analyse
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            Votre visage est ovale
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-visiony-gray">
            Les formes rectangulaires, wayfarer et clubmaster mettent le mieux
            en valeur vos proportions. Voici nos recommandations.
          </p>

          <ul className="mt-8 space-y-3">
            {recommendations.map((item) => (
              <li
                key={item.name}
                className="flex gap-3 rounded-md border border-visiony-border px-4 py-3"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-sm font-bold">{item.name}</p>
                  <p className="text-xs text-visiony-gray">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/try-on/results">
              <Button size="lg">Voir les modèles</Button>
            </Link>
            <Link to="/try-on">
              <Button size="lg" variant="outline">
                Essayer virtuellement
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
