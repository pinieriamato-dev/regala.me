import Link from 'next/link'
import type { ReactNode } from 'react'
import type { PaperId } from 'shared'

// Pages with one thing to do (sign in, join a draw, an error): a wrapped gift on one side, the task on the other.
export default function Entry({ paper = 'flores', children }: { paper?: PaperId; children: ReactNode }) {
  return (
    <div className="entry">
      <div className="entry-paper">
        <span className={`wrapped paper p-${paper}`}>
          <Link href="/" className="tag is-title">regala.me</Link>
        </span>
      </div>
      <main id="main" className="entry-main">{children}</main>
    </div>
  )
}
