import type { VirtualTryOnConfig } from '../tryon/types'

export type Product = {
  id: string
  brand: string
  name: string
  price: number
  image: string
  images?: string[]
  category: 'vue' | 'solaires' | 'sport' | 'enfants' | 'luxe'
  gender: 'homme' | 'femme' | 'unisexe'
  shape: 'rectangulaire' | 'rond' | 'aviator' | 'wayfarer' | 'cat-eye' | 'clubmaster'
  colors: { name: string; hex: string }[]
  sizes: { label: string; measure: string }[]
  rating: number
  reviews: number
  isNew?: boolean
  onSale?: boolean
  match?: number
  /**
   * Virtual Try-On metadata. Omit `enabled` (or set true) for a compatible
   * frame. Optical frames without `modelUrl` use a procedural stand-in from
   * `shape` and colour; sunglasses can point at a shared GLB.
   *
   * Tune `fit` (scale / position / rotation in degrees) from the try-on
   * page with `?calibrate=1` in a DEV build, then paste the copied JSON here.
   */
  virtualTryOn?: VirtualTryOnConfig
}

const SUNGLASSES_GLB = '/models/sunglasses-khronos.glb'

export const products: Product[] = [
  {
    id: 'rb-7140',
    brand: 'Ray-Ban',
    name: 'RX7140',
    price: 450,
    image:
      'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?w=600&q=80',
    images: [
      'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?w=800&q=80',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80',
      'https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?w=800&q=80',
    ],
    category: 'vue',
    gender: 'unisexe',
    shape: 'rectangulaire',
    colors: [
      { name: 'Noir', hex: '#111111' },
      { name: 'Écaille', hex: '#8B4513' },
      { name: 'Transparent', hex: '#E5E5E5' },
    ],
    sizes: [
      { label: 'S', measure: '48-19-140' },
      { label: 'M', measure: '50-19-145' },
      { label: 'L', measure: '52-20-150' },
    ],
    rating: 4.8,
    reviews: 124,
    isNew: true,
    match: 93,
  },
  {
    id: 'gg-001',
    brand: 'Gucci',
    name: 'GG1221O',
    price: 890,
    image:
      'https://images.unsplash.com/photo-1577803645773-f96470509666?w=600&q=80',
    category: 'luxe',
    gender: 'femme',
    shape: 'cat-eye',
    colors: [
      { name: 'Noir', hex: '#111111' },
      { name: 'Or', hex: '#C9A227' },
    ],
    sizes: [
      { label: 'S', measure: '49-18-140' },
      { label: 'M', measure: '51-19-145' },
    ],
    rating: 4.9,
    reviews: 86,
    match: 88,
  },
  {
    id: 'pr-052',
    brand: 'Prada',
    name: 'PR 17WS',
    price: 720,
    image:
      'https://images.unsplash.com/photo-1509695507497-903c140c43b0?w=600&q=80',
    category: 'solaires',
    gender: 'femme',
    shape: 'cat-eye',
    colors: [
      { name: 'Noir', hex: '#111111' },
      { name: 'Bordeaux', hex: '#6B1D2A' },
    ],
    sizes: [{ label: 'M', measure: '50-20-145' }],
    rating: 4.7,
    reviews: 64,
    onSale: true,
    match: 85,
    virtualTryOn: {
      modelUrl: SUNGLASSES_GLB,
    },
  },
  {
    id: 'ok-9208',
    brand: 'Oakley',
    name: 'OX9208',
    price: 380,
    image:
      'https://images.unsplash.com/photo-1582142306909-195724d0a735?w=600&q=80',
    category: 'sport',
    gender: 'homme',
    shape: 'rectangulaire',
    colors: [
      { name: 'Noir', hex: '#111111' },
      { name: 'Bleu', hex: '#1E3A5F' },
    ],
    sizes: [
      { label: 'M', measure: '52-18-140' },
      { label: 'L', measure: '54-19-145' },
    ],
    rating: 4.6,
    reviews: 201,
    isNew: true,
    match: 79,
    virtualTryOn: {
      modelUrl: SUNGLASSES_GLB,
      fit: { scale: 1.06 },
    },
  },
  {
    id: 'ps-3101',
    brand: 'Persol',
    name: 'PO3101S',
    price: 520,
    image:
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&q=80',
    category: 'solaires',
    gender: 'homme',
    shape: 'aviator',
    colors: [
      { name: 'Écaille', hex: '#8B4513' },
      { name: 'Noir', hex: '#111111' },
    ],
    sizes: [{ label: 'M', measure: '51-20-145' }],
    rating: 4.8,
    reviews: 93,
    match: 91,
    virtualTryOn: {
      modelUrl: SUNGLASSES_GLB,
    },
  },
  {
    id: 'di-4002',
    brand: 'Dior',
    name: 'DiorSignature',
    price: 980,
    image:
      'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?w=600&q=80&sat=-40',
    category: 'luxe',
    gender: 'femme',
    shape: 'rond',
    colors: [
      { name: 'Or rose', hex: '#B76E79' },
      { name: 'Noir', hex: '#111111' },
    ],
    sizes: [{ label: 'S', measure: '49-20-145' }],
    rating: 4.9,
    reviews: 47,
    match: 82,
    virtualTryOn: {
      enabled: false,
    },
  },
  {
    id: 'rb-2140',
    brand: 'Ray-Ban',
    name: 'Wayfarer Classic',
    price: 420,
    image:
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600&q=80',
    category: 'solaires',
    gender: 'unisexe',
    shape: 'wayfarer',
    colors: [
      { name: 'Noir', hex: '#111111' },
      { name: 'Écaille', hex: '#8B4513' },
    ],
    sizes: [
      { label: 'M', measure: '50-22-150' },
      { label: 'L', measure: '54-18-150' },
    ],
    rating: 4.9,
    reviews: 512,
    match: 90,
    virtualTryOn: {
      modelUrl: SUNGLASSES_GLB,
    },
  },
  {
    id: 'rb-5154',
    brand: 'Ray-Ban',
    name: 'Clubmaster',
    price: 480,
    image:
      'https://images.unsplash.com/photo-1473496169904-658ba7c44d8a?w=600&q=80',
    category: 'vue',
    gender: 'unisexe',
    shape: 'clubmaster',
    colors: [
      { name: 'Noir/Or', hex: '#111111' },
      { name: 'Écaille', hex: '#8B4513' },
    ],
    sizes: [{ label: 'M', measure: '49-21-145' }],
    rating: 4.7,
    reviews: 178,
    isNew: true,
    match: 87,
  },
]

export const categories = [
  {
    id: 'vue',
    label: 'Lunettes de vue',
    image:
      'https://images.unsplash.com/photo-1574258495973-f010dfbb5371?w=400&q=80',
  },
  {
    id: 'solaires',
    label: 'Solaires',
    image:
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=400&q=80',
  },
  {
    id: 'sport',
    label: 'Sport',
    image:
      'https://images.unsplash.com/photo-1582142306909-195724d0a735?w=400&q=80',
  },
  {
    id: 'enfants',
    label: 'Enfants',
    image:
      'https://images.unsplash.com/photo-1509695507497-903c140c43b0?w=400&q=80',
  },
  {
    id: 'luxe',
    label: 'Luxe',
    image:
      'https://images.unsplash.com/photo-1577803645773-f96470509666?w=400&q=80',
  },
]

export const brands = [
  'Ray-Ban',
  'Gucci',
  'Dior',
  'Persol',
  'Prada',
  'Oakley',
]

export const cartItems = [
  {
    product: products[0],
    size: 'M · 50-19-145',
    color: 'Noir',
    qty: 1,
  },
  {
    product: products[4],
    size: 'M · 51-20-145',
    color: 'Écaille',
    qty: 1,
  },
  {
    product: products[6],
    size: 'M · 50-22-150',
    color: 'Noir',
    qty: 1,
  },
]

export const orders = [
  {
    id: 'CMD-2847',
    date: '28 juil. 2026',
    status: 'Livré' as const,
    total: 450,
  },
  {
    id: 'CMD-2912',
    date: '30 juil. 2026',
    status: 'En cours' as const,
    total: 900,
  },
  {
    id: 'CMD-2955',
    date: '01 août 2026',
    status: 'En préparation' as const,
    total: 380,
  },
]

export function findProduct(id: string | undefined): Product | undefined {
  if (!id) return undefined
  return products.find((p) => p.id === id)
}

export function getProduct(id: string) {
  return findProduct(id) ?? products[0]
}
