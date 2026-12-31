import { OG_SIZE, preview } from '@/lib/list-preview'
import { isOccasionPage, OCCASION_PAGES } from '@/lib/occasion-pages'

export const size = OG_SIZE
export const contentType = 'image/png'
export const alt = 'Lista de regalos en regala.me'

export default async function OccasionPreview({ params }: { params: Promise<{ occasion: string }> }) {
  const { occasion } = await params
  const page = OCCASION_PAGES[isOccasionPage(occasion) ? occasion : 'cumpleanos']
  return preview({ title: page.title, paper: page.paper, note: 'Hacela en regala.me' })
}
