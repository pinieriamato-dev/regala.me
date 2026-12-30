import type { Item } from 'shared'

// Gifts for the landing and /ejemplo. Photos from Unsplash (free licence), in public/ejemplo.
const GIFTS: [photo: string, title: string, price: number | null, priority: 1 | 3][] = [
  ['auriculares', 'Auriculares', 90000, 3],
  ['ceramica', 'Tazas de cerámica', 28000, 1],
  ['camara', 'Cámara instantánea', 185000, 1],
  ['cactus', 'Un cactus', null, 1],
  ['mochila', 'Mochila de cuero', 120000, 1],
  ['juego', 'Un juego de mesa', 45000, 1],
  ['lampara', 'Lámpara de pie', 74000, 1],
  ['botella', 'Botella térmica', 32000, 1],
  ['platos', 'Platos hondos, son cuatro', 56000, 1],
]

export const EXAMPLE_ITEMS: Item[] = GIFTS.map(([photo, title, price, priority], i) => ({
  id: photo,
  wishlist_id: 'ejemplo',
  title,
  description: null,
  price,
  image_url: `/ejemplo/${photo}.jpg`,
  url: null,
  priority,
  sort_order: i,
  created_at: '2026-01-01',
}))
