import Link from 'next/link'

// Shared header. Children fill the right-hand slot.
export default function TopBar({ children, logoHref = '/' }: { children?: React.ReactNode; logoHref?: string }) {
  return (
    <header className="topbar">
      <Link href={logoHref} className="logo">regala.me</Link>
      {children}
    </header>
  )
}
