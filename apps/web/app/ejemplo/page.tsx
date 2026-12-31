import type { Metadata } from 'next'
import Link from 'next/link'
import GifterItems from '@/app/[username]/[slug]/gifter-items'
import { EXAMPLE_ITEMS } from '@/lib/example'

export const metadata: Metadata = {
  title: 'Una lista de ejemplo | regala.me',
  description: 'Así ve tu lista quien te va a regalar. Tocá un regalo y probá cómo queda envuelto.',
}

export default function ExamplePage() {
  return (
    <>
      <div className="cover paper p-flores" />
      <main id="main" className="page" style={{ paddingTop: 24 }}>
        <p className="notice mb-6">
          Es un ejemplo, probá lo que quieras. <Link href="/auth?mode=signup" className="link">Hacer la mía</Link>
        </p>
        <h1 className="t-title">El cumple de Ana</h1>
        <p className="t-lead mt-3 mb-7">14 de febrero. Elegí un regalo y queda envuelto, así nadie lo repite.</p>
        <GifterItems
          demo
          items={EXAMPLE_ITEMS}
          claimedIds={['ceramica', 'juego']}
          currency="ARS"
          paper="flores"
          ownerName="Ana"
          ownerView={false}
          groups={{ camara: { names: ['Caro', 'Tomás'], size: 3 } }}
          canShare
        />
      </main>
    </>
  )
}
