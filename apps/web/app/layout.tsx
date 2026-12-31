import type { Metadata, Viewport } from 'next'
import { Gabarito } from 'next/font/google'
import { CANONICAL_URL, openGraph } from '@/lib/site'
import './globals.css'

const title = 'Lista de regalos online, sin repetidos | regala.me'
const description = 'Hacé tu lista con links de cualquier tienda y pasala. Quien te regala elige sin crear una cuenta, y lo que ya eligieron queda envuelto para el resto.'

const gabarito = Gabarito({
  subsets: ['latin'],
  variable: '--font-gabarito',
  display: 'swap',
})

export const viewport: Viewport = { themeColor: '#ffffff' }

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_URL),
  title,
  description,
  openGraph: openGraph(title, description),
  twitter: {
    card: 'summary_large_image',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={gabarito.variable}>
      <body>
        <a href="#main" className="skip">Saltar al contenido</a>
        {children}
      </body>
    </html>
  )
}
