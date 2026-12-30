import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Entry from '@/components/Entry'
import { OCCASION_PAGES, type OccasionPageId } from '@/lib/occasion-pages'

type Props = { params: Promise<{ occasion: string }> }

const isOccasionPage = (occasion: string): occasion is OccasionPageId =>
  Object.prototype.hasOwnProperty.call(OCCASION_PAGES, occasion)

export function generateStaticParams() {
  return Object.keys(OCCASION_PAGES).map((occasion) => ({ occasion }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { occasion } = await params
  if (!isOccasionPage(occasion)) return {}

  const page = OCCASION_PAGES[occasion]
  return {
    title: `${page.title} | regala.me`,
    description: page.intro,
    alternates: { canonical: `/regalos-para/${occasion}` },
    openGraph: { title: page.title, description: page.intro },
  }
}

export default async function OccasionPage({ params }: Props) {
  const { occasion } = await params
  if (!isOccasionPage(occasion)) notFound()

  const page = OCCASION_PAGES[occasion]

  return (
    <Entry paper={page.paper}>
      <h1 className="t-title">{page.title}</h1>
      <p className="t-lead mt-4 mb-6">{page.intro}</p>
      <ul className="mb-8 grid gap-3">
        {page.tips.map(tip => <li key={tip}>{tip}</li>)}
      </ul>
      <div className="row flex-wrap">
        <Link href="/auth?mode=signup" className="btn">Hacer mi lista</Link>
        <Link href="/ejemplo" className="btn is-quiet">Ver un ejemplo</Link>
      </div>
    </Entry>
  )
}
