'use client'

import { useEffect, useState } from 'react'
import type { PaperId } from 'shared'
import { openGift } from '@/app/dashboard/actions'
import GiftPhoto from '@/components/GiftPhoto'
import type { OpenableGift } from '@/lib/open-gifts'

const and = new Intl.ListFormat('es', { type: 'conjunction' })

// Each gift stays wrapped until it's tapped. Opening it also takes it off the list.
export default function OpenGifts({ listId, gifts, paper }: { listId: string; gifts: OpenableGift[]; paper: PaperId }) {
  const [opened, setOpened] = useState<Set<string>>(() => new Set(gifts.filter(g => g.item.opened_at).map(g => g.item.id)))
  const [opening, setOpening] = useState<Set<string>>(new Set())
  const [canShare, setCanShare] = useState(false)
  useEffect(() => setCanShare('share' in navigator), [])

  const open = (id: string) => {
    setOpening(prev => new Set([...prev, id]))
    setOpened(prev => new Set([...prev, id]))
    // If it isn't saved, it's wrapped again on the next visit.
    openGift(id, listId).catch(() => {})
  }

  return (
    <ul className="tiles">
      {gifts.map(({ item, names }) => {
        const isOpen = opened.has(item.id)
        const who = and.format(names)
        const thanks = `¡Gracias por “${item.title}”!`
        return (
          <li key={item.id} className="tile">
            <button type="button" className="tile-photo" disabled={isOpen} aria-label={isOpen ? item.title : 'Abrir este regalo'} onClick={() => open(item.id)}>
              {isOpen && <GiftPhoto src={item.image_url} name={item.title} />}
              {(!isOpen || opening.has(item.id)) && (
                <span className={`wrapped paper p-${paper}${isOpen ? ' is-opening' : ''}`}>{!isOpen && <span className="tag">Abrir</span>}</span>
              )}
            </button>
            {isOpen && (
              <span role="status">
                {item.image_url && <span className="tile-name block">{item.title}</span>}
                <span className="tile-meta block">De {who}</span>
                {canShare
                  ? <button type="button" className="text-btn" onClick={() => navigator.share({ text: thanks }).catch(() => {})}>Dar las gracias</button>
                  : <a className="text-btn inline-flex items-center" href={`https://wa.me/?text=${encodeURIComponent(thanks)}`} target="_blank" rel="noopener noreferrer">Dar las gracias</a>}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
