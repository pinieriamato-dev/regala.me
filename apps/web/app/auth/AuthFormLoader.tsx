'use client'

import dynamic from 'next/dynamic'
import Entry from '@/components/Entry'

const AuthFormDynamic = dynamic(() => import('./AuthForm'), {
  ssr: false,
  loading: () => <AuthSkeleton />,
})

// Same frame as the real form, so the page doesn't jump when the JS arrives.
function AuthSkeleton() {
  return (
    <Entry>
      <div aria-busy="true" className="stack">
        <p role="status" className="sr-only">Cargando…</p>
        <div className="bone" style={{ width: '75%', height: 52 }} />
        {[1, 2, 3, 4].map(i => <div key={i} className="bone" style={{ height: 52 }} />)}
      </div>
    </Entry>
  )
}

export default function AuthFormLoader({ siteKey }: { siteKey: string }) {
  return <AuthFormDynamic siteKey={siteKey} />
}
