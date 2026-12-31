import type { Metadata } from 'next'
import Link from 'next/link'
import PageView from '@/components/PageView'
import TopBar from '@/components/TopBar'
import { parseInterests } from '@/lib/ideas'
import { signupHref } from '@/lib/signup-source'
import { openGraph } from '@/lib/site'
import IdeaFinder from './idea-finder'

const title = 'Ideas para regalar'
const intro = 'Marcá qué le gusta y cuánto querés poner.'

export const metadata: Metadata = {
  title: 'Ideas para regalar según lo que le gusta | regala.me',
  description: 'Más de 150 ideas de regalos para quien cocina, lee, viaja, toma mate o hace deporte. Desde un detalle hasta algo entre varios.',
  alternates: { canonical: '/ideas' },
  openGraph: openGraph(title, intro),
}

type Props = { searchParams: Promise<{ gustos?: string | string[] }> }

export default async function IdeasPage({ searchParams }: Props) {
  const { gustos } = await searchParams
  return (
    <>
      <PageView page="ideas" />
      <TopBar><Link href="/auth" className="text-btn inline-flex items-center">Entrar</Link></TopBar>
      <main id="main" className="page" style={{ maxWidth: 760 }}>
        <h1 className="t-title">{title}</h1>
        <p className="t-lead mt-3 mb-7">{intro}</p>
        <IdeaFinder initial={parseInterests(String(gustos ?? '').split(','))} />
        <section className="section">
          <h2 className="t-sub">¿Y si te dice qué quiere?</h2>
          <p className="mt-2 mb-5 muted">Hacé tu lista, pasásela y pedile la suya. Elegir sale mucho más fácil.</p>
          <Link href={signupHref('ideas')} className="btn">Hacer mi lista</Link>
        </section>
      </main>
    </>
  )
}
