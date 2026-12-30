import { PAPERS, isPaper } from 'shared'
import { PAPER_ART } from '@/lib/paper-art'

export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return PAPERS.map(p => ({ file: `${p.id}.svg` }))
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const id = (await params).file.replace(/\.svg$/, '')
  if (!isPaper(id)) return new Response(null, { status: 404 })
  return new Response(PAPER_ART[id].svg, {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
  })
}
