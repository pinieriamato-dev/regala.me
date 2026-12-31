'use client'

import { useEffect, useRef } from 'react'
import { beacon } from '@/lib/beacon'

type Props = { page: string; list?: string; detail?: string }

// document.referrer stays the same while someone moves around the app: it only counts for the first page.
let arrived = false

function referrerHost(): string | undefined {
  try {
    const { host } = new URL(document.referrer)
    return host === location.host ? undefined : host
  } catch {
    return undefined
  }
}

export default function PageView({ page, list, detail }: Props) {
  const sent = useRef(false)
  useEffect(() => {
    if (sent.current) return
    sent.current = true
    const params = new URLSearchParams(location.search)
    beacon({
      type: 'view', page, list, detail,
      from: params.get('from') ?? undefined,
      ref: arrived ? undefined : referrerHost(),
      utm: arrived ? undefined : params.get('utm_source') ?? undefined,
    })
    arrived = true
  }, [page, list, detail])
  return null
}
