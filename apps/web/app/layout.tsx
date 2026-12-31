import type { Metadata, Viewport } from 'next'
import { Gabarito } from 'next/font/google'
import './globals.css'

const gabarito = Gabarito({
  subsets: ['latin'],
  variable: '--font-gabarito',
  display: 'swap',
})

export const viewport: Viewport = { themeColor: '#ffffff' }

export const metadata: Metadata = {
  metadataBase: new URL('https://regala.me'),
  title: 'regala.me: que no te regalen dos veces lo mismo',
  description: 'Pegá links de lo que querés y pasá tu lista. Cuando alguien elige un regalo, queda envuelto para el resto.',
  openGraph: {
    siteName: 'regala.me',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={gabarito.variable}>
      <body>
        <a href="#main" className="skip">Saltar al contenido</a>
        {children}
      </body>
    </html>
  )
}
