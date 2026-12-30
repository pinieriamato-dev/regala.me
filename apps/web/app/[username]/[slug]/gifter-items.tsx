'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { currentPrice, formatPrice, isFavourite, type Item, type PaperId } from 'shared'
import GiftPhoto from '@/components/GiftPhoto'
import Wrapped from '@/components/Wrapped'
import { useSettle } from '@/lib/use-settle'
import GiftSheet, { type GiftState } from './gift-sheet'
import { releaseClaim } from './actions'
import { NO_CONNECTION } from '@/lib/use-form-action'

type Props = {
  // Already in the order to show (sortGifts).
  items: Item[]
  claimedIds: string[]
  currency: string
  paper: PaperId
  ownerName: string
  surprise: boolean
  // On surprise lists the server sends the owner no claim data at all, so nothing here can leak it.
  ownerView: boolean
  // Amount already pledged per item by people sharing a gift. Empty on surprise lists.
  raised: Record<string, number>
  // False on surprise lists: a shared gift would show how much was raised.
  sharesOpen: boolean
  demo?: boolean
}

const tokenKey = (itemId: string) => `regalame:claim:${itemId}`

function readToken(itemId: string): string | null {
  try { return localStorage.getItem(tokenKey(itemId)) } catch { return null }
}
function writeToken(itemId: string, token: string | null) {
  try {
    if (token) localStorage.setItem(tokenKey(itemId), token)
    else localStorage.removeItem(tokenKey(itemId))
  } catch {}
}
function without<T>(record: Record<string, T>, id: string): Record<string, T> {
  const next = { ...record }
  delete next[id]
  return next
}

export default function GifterItems({ items, claimedIds, currency, paper, ownerName, surprise, ownerView, raised: serverRaised, sharesOpen, demo = false }: Props) {
  const [claimed, setClaimed] = useState<Set<string>>(() => new Set(claimedIds))
  // Gifts this browser took → undo token (null when it can't be undone).
  const [mine, setMine] = useState<Record<string, string | null>>({})
  // Wrapped while the page is open, by this person or by someone else: they play the wrapping.
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  const [openId, setOpenId] = useState<string | null>(null)
  const [undoError, setUndoError] = useState<string | null>(null)
  const [undoPending, startUndo] = useTransition()
  const [demoRaised, setDemoRaised] = useState<Record<string, number>>({})
  const router = useRouter()
  const settle = useSettle()
  const seen = useRef<Set<string> | null>(null)
  const raised = demo ? { ...serverRaised, ...demoRaised } : serverRaised

  // Server refreshes (live claims) carry the authoritative set; follow them.
  useEffect(() => {
    const before = seen.current
    seen.current = new Set(claimedIds)
    setClaimed(new Set(claimedIds))
    if (before) setFresh(prev => new Set([...prev, ...claimedIds.filter(id => !before.has(id))]))
  }, [claimedIds])

  // Tokens for whole gifts and for parts of a shared one, which don't mark the gift as taken.
  useEffect(() => {
    if (demo) return
    const found: Record<string, string> = {}
    for (const { id } of items) {
      const token = readToken(id)
      if (token) found[id] = token
    }
    if (Object.keys(found).length) setMine(prev => ({ ...found, ...prev }))
  }, [items, demo])

  const refresh = useCallback(() => {
    if (demo) return
    router.refresh()
    settle()
  }, [demo, router, settle])

  const handleClaimed = (id: string, token: string | null) => {
    if (!demo) writeToken(id, token)
    setMine(prev => ({ ...prev, [id]: token }))
    setClaimed(prev => new Set([...prev, id]))
    setFresh(prev => new Set([...prev, id]))
  }

  // A part keeps the gift open for others: only the undo token is kept. The total comes from the server.
  const handlePledged = (id: string, token: string | null, amount = 0) => {
    if (demo) setDemoRaised(prev => ({ ...prev, [id]: amount }))
    else if (token) writeToken(id, token)
    setMine(prev => ({ ...prev, [id]: token }))
    refresh()
  }

  const handleUndo = (id: string) => {
    const token = mine[id]
    if (!token) return
    setUndoError(null)
    startUndo(async () => {
      if (!demo) {
        const res = await releaseClaim(id, token).catch(() => ({ error: NO_CONNECTION }))
        if (res.error) { setUndoError(res.error); return }
        writeToken(id, null)
      }
      setClaimed(prev => { const next = new Set(prev); next.delete(id); return next })
      setFresh(prev => { const next = new Set(prev); next.delete(id); return next })
      setMine(prev => without(prev, id))
      setDemoRaised(prev => without(prev, id))
      refresh()
    })
  }

  const stateOf = (id: string): GiftState => (!claimed.has(id) ? 'free' : id in mine ? 'mine' : 'taken')
  const open = items.find(i => i.id === openId)
  const favourites = items.filter(isFavourite).length

  return (
    <>
      <div className="tiles">
        {items.map((item, index) => {
          const state = stateOf(item.id)
          const price = currentPrice(item)
          const got = raised[item.id] ?? 0
          const favourite = isFavourite(item)
          const meta = [
            !price ? null
              : got >= price ? 'Ya juntaron todo'
              : got > 0 ? `Faltan $${formatPrice(Math.ceil(price - got), currency)} de $${formatPrice(price, currency)}`
              : `$${formatPrice(price, currency)}${currency !== 'ARS' ? ` ${currency}` : ''}`,
            favourite ? (favourites > 1 ? 'De lo que más quiere' : 'Es lo que más quiere') : null,
          ].filter(Boolean).join('. ')
          return (
            <button
              key={item.id}
              type="button"
              className={`tile${index === 0 && favourite && items.length > 1 ? ' is-first' : ''}`}
              onClick={() => { setUndoError(null); setOpenId(item.id) }}
            >
              <span className="tile-photo">
                {state === 'free'
                  ? <GiftPhoto src={item.image_url} name={item.title} eager={index < 4} />
                  : <Wrapped paper={paper} fresh={fresh.has(item.id)} tag={state === 'mine' ? 'Lo regalás vos' : 'Ya lo regalan'} />}
              </span>
              {/* Without a photo the name is already written where the photo goes. */}
              {(item.image_url || state !== 'free') && <span className="tile-name">{item.title}</span>}
              {state === 'free' && meta && <span className="tile-meta">{meta}</span>}
            </button>
          )
        })}
      </div>

      {open && (
        <GiftSheet
          key={open.id}
          item={open}
          state={stateOf(open.id)}
          fresh={fresh.has(open.id)}
          paper={paper}
          currency={currency}
          ownerName={ownerName}
          surprise={surprise}
          ownerView={ownerView}
          raised={raised[open.id] ?? 0}
          sharesOpen={sharesOpen}
          hasPledged={open.id in mine && !claimed.has(open.id)}
          canUndo={!!mine[open.id]}
          undoPending={undoPending}
          undoError={undoError}
          demo={demo}
          onClaimed={token => handleClaimed(open.id, token)}
          onPledged={(token, amount) => handlePledged(open.id, token, amount)}
          onUndo={() => handleUndo(open.id)}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  )
}
