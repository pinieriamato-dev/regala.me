import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatPrice } from 'shared'
import GiftPhoto from '@/components/GiftPhoto'
import GiftWall from '@/components/GiftWall'
import JsonLd, { faqData } from '@/components/JsonLd'
import PageView from '@/components/PageView'
import TopBar from '@/components/TopBar'
import { EXAMPLE_ITEMS } from '@/lib/example'
import { OCCASION_PAGES } from '@/lib/occasion-pages'
import { signupHref } from '@/lib/signup-source'
import { CANONICAL_URL } from '@/lib/site'
import { createServerSupabase } from '@/lib/supabase/server'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const FAQS: { q: string; a: string; more?: { href: string; label: string } }[] = [
  { q: '¿Qué es regala.me?', a: 'Una página para hacer tu lista de regalos con cosas de cualquier tienda. Pasás un link, cada persona elige qué regalarte y lo elegido queda envuelto, así nadie lo repite.' },
  { q: '¿Quien me regala tiene que crear una cuenta?', a: 'No. Abre el link, elige un regalo y pone su nombre. Tampoco tiene que instalar nada.' },
  { q: '¿Tiene que ser para un cumple?', a: 'No. Tenés una lista tuya para todo el año y vas anotando lo que querés. Si un cumple o un casamiento necesita la suya, la hacés aparte.' },
  { q: '¿Puedo pedir algo que no esté en una tienda?', a: 'Sí. Escribís “una torta de chocolate” o “una planta para el balcón” y listo. La foto, el precio y el link son opcionales.' },
  { q: '¿Puedo no enterarme de qué me van a regalar?', a: 'Sí, siempre es así. No te mostramos qué regalos eligieron ni quién. Cuando pasa el día los abrís en la página y ves de quién es cada uno.' },
  { q: '¿Quién puede ver mi lista?', a: 'Vos elegís: cualquiera, solo quien tenga el link, tus amigos en regala.me o nadie más que vos.' },
  { q: '¿Sirve para un amigo invisible?', a: 'Sí. Invitás con un link, cada uno cuenta qué le gustaría y sorteás. Cada persona ve solo a quién le toca regalarle, y no necesita cuenta para jugar.', more: { href: '/amigo-invisible', label: 'Cómo es el sorteo' } },
  { q: '¿Cuánto cuesta?', a: 'Hoy es gratis.' },
  { q: '¿Anda fuera de Argentina?', a: 'Sí. Podés poner los precios en pesos argentinos, uruguayos, chilenos, colombianos y mexicanos, reales, soles o dólares.' },
]

type HomeProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function HomePage({ searchParams }: HomeProps) {
  const params = await searchParams
  // Redirect logged-in users straight to their dashboard
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/dashboard')
  // Supabase falls back to Site URL when redirectTo isn't in allowlist — catch it here
  if (params.code || params.token_hash) {
    const qs = new URLSearchParams(
      Object.fromEntries(
        Object.entries(params).flatMap(([k, v]) =>
          v === undefined ? [] : [[k, Array.isArray(v) ? v[0] : v]]
        )
      )
    ).toString()
    redirect(`/auth/callback?${qs}`)
  }
  const [featured] = EXAMPLE_ITEMS

  return (
    <>
      <PageView page="inicio" />
      <JsonLd data={[
        { '@type': 'Organization', '@id': `${CANONICAL_URL}/#org`, name: 'regala.me', url: `${CANONICAL_URL}/`, logo: `${CANONICAL_URL}/icon-512.png` },
        { '@type': 'WebSite', name: 'regala.me', url: `${CANONICAL_URL}/`, inLanguage: 'es-AR', publisher: { '@id': `${CANONICAL_URL}/#org` } },
        {
          '@type': 'WebApplication', name: 'regala.me', url: `${CANONICAL_URL}/`, inLanguage: 'es-AR',
          applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', description: FAQS[0].a,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'ARS' },
        },
        faqData(FAQS),
      ]} />
      <TopBar><Link href="/auth" className="text-btn inline-flex items-center">Entrar</Link></TopBar>
      <main id="main" className="page" style={{ paddingTop: 0 }}>
        <section className="hero">
          <div>
            <h1 className="t-hero">Que no te regalen dos veces lo mismo</h1>
            <p className="t-lead mt-5 mb-7" style={{ maxWidth: '30em' }}>
              Hacé tu lista y pasá el link. Cuando alguien elige un regalo, queda envuelto para el resto. Nadie más que vos necesita una cuenta.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href={signupHref('inicio')} className="btn is-big">Hacer mi lista</Link>
              <Link href="/ejemplo" className="btn is-big is-quiet">Ver un ejemplo</Link>
            </div>
          </div>
          <GiftWall items={EXAMPLE_ITEMS} wrapped={['ceramica', 'juego', 'lampara']} paper="flores" />
        </section>

        <section className="feature">
          <div>
            <h2 className="t-title">Pegás un link y se carga solo</h2>
            <p className="t-lead mt-4">Leemos la foto, el nombre y el precio de la tienda. Si no lo encontramos, lo completás vos.</p>
          </div>
          <div>
            <div className="input flex items-center" style={{ overflowWrap: 'anywhere' }}>https://tienda.com/auriculares</div>
            <div className="line mt-3">
              <span className="thumb"><GiftPhoto src={featured.image_url} name="" /></span>
              <span className="grow">{featured.title}<span className="muted">${formatPrice(featured.price!, 'ARS')}</span></span>
            </div>
          </div>
        </section>

        <section className="feature is-flipped">
          <div>
            <h2 className="t-title">Lo caro, entre varios</h2>
            <p className="t-lead mt-4">Si un regalo es mucho para uno, decís entre cuántos lo quieren hacer y pasás el link. Cuando están todos, queda envuelto.</p>
          </div>
          <div>
            <div className="tile-photo" style={{ aspectRatio: '3 / 2' }}><GiftPhoto src="/ejemplo/camara.jpg" name="Cámara instantánea" /></div>
            <p className="mt-3">Cámara instantánea<br /><span className="muted">$185.000. Caro y Tomás buscan a alguien más</span></p>
          </div>
        </section>

        <section className="section" style={{ marginTop: 88 }}>
          <h2 className="t-title mb-7">Un papel para cada ocasión</h2>
          <div className="occasions">
            {Object.entries(OCCASION_PAGES).map(([id, page]) => (
              <Link key={id} href={`/regalos-para/${id}`}>
                <span className={`wrapped paper is-small p-${page.paper}`}><span className="tag">{page.name}</span></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section faq mx-auto" style={{ marginTop: 88, maxWidth: 720 }}>
          <h2 className="t-title mb-5">Preguntas</h2>
          <div className="rows">
            {FAQS.map(({ q, a, more }) => (
              <details key={q}><summary>{q}</summary><p>{a}{more && <> <Link href={more.href} className="link">{more.label}</Link></>}</p></details>
            ))}
          </div>
          <p className="mt-10 text-center"><Link href={signupHref('inicio')} className="btn is-big">Hacer mi lista</Link></p>
        </section>
        <footer className="section flex flex-wrap justify-center gap-x-6">
          <Link href="/ideas" className="text-btn inline-flex items-center">Ideas para regalar</Link>
          <Link href="/privacidad" className="text-btn inline-flex items-center">Privacidad</Link>
        </footer>
      </main>
    </>
  )
}
