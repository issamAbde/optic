import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ProductCard } from '../components/product/ProductCard'
import { brands, products } from '../data/products'

const shapes = [
  'rectangulaire',
  'rond',
  'aviator',
  'wayfarer',
  'cat-eye',
  'clubmaster',
] as const

const colorSwatches = [
  { name: 'Noir', hex: '#111111' },
  { name: 'Écaille', hex: '#8B4513' },
  { name: 'Transparent', hex: '#E5E5E5' },
  { name: 'Bleu', hex: '#1E3A5F' },
  { name: 'Bordeaux', hex: '#6B1D2A' },
  { name: 'Or', hex: '#C9A227' },
]

export function ShopPage() {
  const [params] = useSearchParams()
  const [gender, setGender] = useState<string[]>([])
  const [shape, setShape] = useState<string[]>([])
  const [brand, setBrand] = useState<string[]>([])
  const [color, setColor] = useState<string[]>([])
  const [filtersOpen, setFiltersOpen] = useState(false)

  const cat = params.get('cat')

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (cat && p.category !== cat) return false
      if (params.get('sale') && !p.onSale) return false
      if (gender.length && !gender.includes(p.gender) && p.gender !== 'unisexe')
        return false
      if (shape.length && !shape.includes(p.shape)) return false
      if (brand.length && !brand.includes(p.brand)) return false
      if (
        color.length &&
        !p.colors.some((c) => color.includes(c.name))
      )
        return false
      return true
    })
  }, [brand, cat, color, gender, params, shape])

  function toggle(list: string[], value: string, set: (v: string[]) => void) {
    set(list.includes(value) ? list.filter((x) => x !== value) : [...list, value])
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Lunettes
          </h1>
          <p className="mt-1 text-sm text-visiony-gray">
            {filtered.length} modèles
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-md border border-visiony-border px-4 py-2 text-sm font-semibold lg:hidden"
          onClick={() => setFiltersOpen((v) => !v)}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filtres
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside
          className={[
            'space-y-6 lg:block',
            filtersOpen ? 'block' : 'hidden',
          ].join(' ')}
        >
          <FilterGroup title="Genre">
            {['homme', 'femme'].map((g) => (
              <label key={g} className="flex cursor-pointer items-center gap-2 text-sm capitalize">
                <input
                  type="checkbox"
                  checked={gender.includes(g)}
                  onChange={() => toggle(gender, g, setGender)}
                  className="accent-black"
                />
                {g}
              </label>
            ))}
          </FilterGroup>

          <FilterGroup title="Forme">
            {shapes.map((s) => (
              <label key={s} className="flex cursor-pointer items-center gap-2 text-sm capitalize">
                <input
                  type="checkbox"
                  checked={shape.includes(s)}
                  onChange={() => toggle(shape, s, setShape)}
                  className="accent-black"
                />
                {s}
              </label>
            ))}
          </FilterGroup>

          <FilterGroup title="Couleur">
            <div className="flex flex-wrap gap-2">
              {colorSwatches.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  title={c.name}
                  onClick={() => toggle(color, c.name, setColor)}
                  className={[
                    'h-7 w-7 rounded-full border-2',
                    color.includes(c.name) ? 'border-black' : 'border-transparent ring-1 ring-visiony-border',
                  ].join(' ')}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </FilterGroup>

          <FilterGroup title="Marque">
            {brands.map((b) => (
              <label key={b} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={brand.includes(b)}
                  onChange={() => toggle(brand, b, setBrand)}
                  className="accent-black"
                />
                {b}
              </label>
            ))}
          </FilterGroup>
        </aside>

        <div className="grid grid-cols-2 gap-5 xl:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
          {!filtered.length ? (
            <p className="col-span-full py-16 text-center text-sm text-visiony-gray">
              Aucun produit ne correspond à vos filtres.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function FilterGroup({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(true)
  return (
    <div className="border-b border-visiony-border pb-5">
      <button
        type="button"
        className="mb-3 flex w-full items-center justify-between text-sm font-bold"
        onClick={() => setOpen((v) => !v)}
      >
        {title}
        <ChevronDown
          className={[
            'h-4 w-4 transition-transform',
            open ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>
      {open ? <div className="space-y-2.5">{children}</div> : null}
    </div>
  )
}
