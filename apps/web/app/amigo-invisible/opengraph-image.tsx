import { OG_SIZE, preview } from '@/lib/list-preview'

export const size = OG_SIZE
export const contentType = 'image/png'
export const alt = 'Amigo invisible en regala.me'

export default function AmigoInvisiblePreview() {
  return preview({ title: 'Amigo invisible', paper: 'confites', note: 'Con la lista de cada uno, en regala.me' })
}
