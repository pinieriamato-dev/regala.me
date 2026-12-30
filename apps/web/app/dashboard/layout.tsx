import Link from 'next/link'
import TopBar from '@/components/TopBar'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopBar logoHref="/dashboard">
        <nav className="nav" aria-label="Principal">
          <Link href="/dashboard">Listas</Link>
          <Link href="/dashboard/amigos">Amigos</Link>
          <Link href="/dashboard/profile">Perfil</Link>
        </nav>
      </TopBar>
      <main id="main" className="page">{children}</main>
    </>
  )
}
