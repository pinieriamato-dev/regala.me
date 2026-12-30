'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function NavLinks({ requests }: { requests: number }) {
  const path = usePathname()
  const link = (href: string, label: string, here: boolean, extra?: React.ReactNode) => (
    <Link href={href} aria-current={here ? 'page' : undefined}>{label}{extra}</Link>
  )
  return (
    <nav className="nav" aria-label="Principal">
      {link('/dashboard', 'Mi lista', path === '/dashboard')}
      {link('/dashboard/amigos', 'Amigos', path === '/dashboard/amigos', requests > 0 && (
        <><span className="dot" aria-hidden="true" /><span className="sr-only">, {requests === 1 ? 'un pedido nuevo' : `${requests} pedidos nuevos`}</span></>
      ))}
      {link('/dashboard/profile', 'Perfil', path === '/dashboard/profile')}
    </nav>
  )
}
