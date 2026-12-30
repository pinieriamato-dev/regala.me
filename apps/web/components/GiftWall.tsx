'use client'

import { useState } from 'react'
import type { Item, PaperId } from 'shared'
import GiftPhoto from '@/components/GiftPhoto'
import Wrapped from '@/components/Wrapped'

// The product in one gesture: tap a gift and it gets wrapped, tap again and it opens.
export default function GiftWall({ items, wrapped, paper }: { items: Item[]; wrapped: string[]; paper: PaperId }) {
  const [taken, setTaken] = useState(() => new Set(wrapped))
  const [fresh, setFresh] = useState<Set<string>>(new Set())

  const toggle = (id: string) => {
    setFresh(prev => new Set([...prev, id]))
    setTaken(prev => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  return (
    <div className="wall" role="group" aria-label="Probá envolver un regalo">
      {items.map(item => (
        <button key={item.id} type="button" aria-label={item.title} aria-pressed={taken.has(item.id)} onClick={() => toggle(item.id)}>
          {taken.has(item.id) ? <Wrapped paper={paper} fresh={fresh.has(item.id)} /> : <GiftPhoto src={item.image_url} name={item.title} eager />}
        </button>
      ))}
    </div>
  )
}
