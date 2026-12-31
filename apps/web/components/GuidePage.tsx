import Link from 'next/link'
import type { PaperId } from 'shared'
import Entry from '@/components/Entry'
import JsonLd, { faqData, type Question } from '@/components/JsonLd'
import PageView from '@/components/PageView'
import { OCCASION_PAGES } from '@/lib/occasion-pages'
import { CANONICAL_URL } from '@/lib/site'

type Props = {
  path: string
  name: string
  paper: PaperId
  title: string
  intro: string
  tips: string[]
  questions: Question[]
  cta: { label: string; href: string }
  view: { page: string; detail?: string }
}

// The pages people reach from a search: what it is, how it works and the usual questions, already answered.
export default function GuidePage({ path, name, paper, title, intro, tips, questions, cta, view }: Props) {
  const others = [
    ...Object.entries(OCCASION_PAGES).map(([id, page]) => ({ href: `/regalos-para/${id}`, name: page.name })),
    { href: '/amigo-invisible', name: 'Amigo invisible' },
    { href: '/ideas', name: 'Ideas para regalar' },
  ].filter(page => page.href !== path)

  return (
    <Entry paper={paper}>
      <PageView {...view} />
      <JsonLd data={[
        faqData(questions),
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'regala.me', item: `${CANONICAL_URL}/` },
            { '@type': 'ListItem', position: 2, name, item: `${CANONICAL_URL}${path}` },
          ],
        },
      ]} />
      <h1 className="t-title">{title}</h1>
      <p className="t-lead mt-4 mb-6">{intro}</p>
      <ul className="mb-8 grid gap-3">
        {tips.map(tip => <li key={tip}>{tip}</li>)}
      </ul>
      <div className="row flex-wrap">
        <Link href={cta.href} className="btn">{cta.label}</Link>
        <Link href="/ejemplo" className="btn is-quiet">Ver un ejemplo</Link>
      </div>
      <section className="section grid gap-6">
        {questions.map(({ q, a }) => (
          <div key={q}>
            <h2 className="font-semibold">{q}</h2>
            <p className="mt-1 muted">{a}</p>
          </div>
        ))}
      </section>
      <nav aria-label="Otras ocasiones" className="section flex flex-wrap gap-x-6">
        {others.map(page => <Link key={page.href} href={page.href} className="text-btn inline-flex items-center">{page.name}</Link>)}
      </nav>
    </Entry>
  )
}
