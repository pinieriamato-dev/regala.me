'use client'

import type { ReactNode } from 'react'
import { beacon } from '@/lib/beacon'

// A link to the store, for whoever gives the gift. Without `listId` (the example, the owner looking at their own list) it isn't measured.
export default function StoreLink({ url, listId, className, children }: { url: string; listId?: string; className: string; children: ReactNode }) {
  const report = () => {
    if (listId) beacon({ type: 'store', list: listId, store: new URL(url).hostname.replace(/^www\./, '') })
  }
  return <a href={url} target="_blank" rel="noopener noreferrer" className={className} onClick={report}>{children}</a>
}
