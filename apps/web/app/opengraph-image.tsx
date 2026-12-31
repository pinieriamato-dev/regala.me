import { OG_SIZE, preview } from '@/lib/list-preview'

export const size = OG_SIZE
export const contentType = 'image/png'
export const alt = 'regala.me, listas de regalos'

export default function HomePreview() {
  return preview({ title: 'Que no te regalen dos veces lo mismo', paper: 'flores', note: 'Hacé tu lista en regala.me' })
}
