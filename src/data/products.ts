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
}

export const products: Product[] = [
  {
    id: "rb-7140",
    brand: "Ray-Ban",
    name: "RX7140",
    price: 450,
    image: "/glasses/rb-7140.png",
    images: ["/glasses/rb-7140.png"],
    category: "vue",
    gender: "unisexe",
    shape: "rectangulaire",
    colors: [
      { name: "Noir", hex: "#111111" },
      { name: "Écaille", hex: "#8B4513" },
      { name: "Transparent", hex: "#E5E5E5" },
    ],
    sizes: [
      { label: "S", measure: "48-19-140" },
      { label: "M", measure: "50-19-145" },
      { label: "L", measure: "52-20-150" },
    ],
    rating: 4.8,
    reviews: 124,
    isNew: true,
    match: 93,
  },
 
];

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

export function getProduct(id: string) {
  return products.find((p) => p.id === id) ?? products[0]
}
