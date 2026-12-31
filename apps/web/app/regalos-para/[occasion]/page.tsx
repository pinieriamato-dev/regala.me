import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import GuidePage from '@/components/GuidePage'
import { isOccasionPage, OCCASION_PAGES } from '@/lib/occasion-pages'
import { signupHref } from '@/lib/signup-source'
import { openGraph } from '@/lib/site'

type Props = { params: Promise<{ occasion: string }> }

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
    openGraph: openGraph(page.title, page.intro),
  }
}

export default async function OccasionPage({ params }: Props) {
  const { occasion } = await params
  if (!isOccasionPage(occasion)) notFound()

  return (
    <GuidePage
      {...OCCASION_PAGES[occasion]}
      path={`/regalos-para/${occasion}`}
      cta={{ label: 'Hacer mi lista', href: signupHref(`ocasion.${occasion}`) }}
      view={{ page: 'ocasion', detail: occasion }}
    />
  )
}
