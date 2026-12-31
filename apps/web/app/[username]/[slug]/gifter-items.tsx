'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { currentPrice, formatPrice, isFavourite, type Item, type PaperId } from 'shared'
import GiftPhoto from '@/components/GiftPhoto'
import Wrapped from '@/components/Wrapped'
import { useSettle } from '@/lib/use-settle'
import type { Group } from '@/lib/gifts'
import GiftSheet, { lookingFor, type GiftState } from './gift-sheet'
import { releaseClaim } from './actions'
import { NO_CONNECTION } from '@/lib/use-form-action'

type Props = {
  // Already in the order to show (sortGifts).
  items: Item[]
  claimedIds: string[]
  currency: string
  paper: PaperId
  ownerName: string
  // The server sends the owner no claim data at all, so nothing here can leak it.
  ownerView: boolean
  // Item id → who is looking for someone to share it with.
  groups: Record<string, Group>
  canShare: boolean
  opens?: boolean
  signedIn?: boolean
  demo?: boolean
}

const NOBODY: Group = { names: [], size: null }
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

export default function GifterItems({ items, claimedIds, currency, paper, ownerName, ownerView, groups: serverGroups, canShare, opens = false, signedIn = false, demo = false }: Props) {
  const [claimed, setClaimed] = useState<Set<string>>(() => new Set(claimedIds))
  // Gifts this browser took → undo token (null when it can't be undone).
  const [mine, setMine] = useState<Record<string, string | null>>({})
  // Wrapped while the page is open, by this person or by someone else: they play the wrapping.
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  const [openId, setOpenId] = useState<string | null>(null)
  const [undoError, setUndoError] = useState<string | null>(null)
  const [undoPending, startUndo] = useTransition()
  const [groups, setGroups] = useState(serverGroups)
  const router = useRouter()
  const settle = useSettle()
  const seen = useRef<Set<string> | null>(null)

  // Server refreshes (live claims) carry the authoritative set; follow them.
  useEffect(() => {
    const before = seen.current
    seen.current = new Set(claimedIds)
    setClaimed(new Set(claimedIds))
    if (before) setFresh(prev => new Set([...prev, ...claimedIds.filter(id => !before.has(id))]))
  }, [claimedIds])

  useEffect(() => setGroups(serverGroups), [serverGroups])

  // A link to one gift (?regalo=…), sent by someone looking for company, opens it.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('regalo')
    if (id && items.some(i => i.id === id)) setOpenId(id)
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Tokens for whole gifts and for shared ones, which aren't taken until the group is complete.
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

  // Joining wraps the gift only when it completes the group.
  const handleJoined = (id: string, token: string, name: string, startSize: number) => {
    const { names: before, size } = groups[id] ?? { names: [], size: startSize }
    const names = [...before, name]
    if (!demo) writeToken(id, token)
    setMine(prev => ({ ...prev, [id]: token }))
    setGroups(prev => ({ ...prev, [id]: { names, size } }))
    if (size && names.length >= size) {
      setClaimed(prev => new Set([...prev, id]))
      setFresh(prev => new Set([...prev, id]))
    }
    refresh()
  }

  const handleClosed = (id: string, closed: boolean, names: string[]) => {
    setClaimed(prev => { const next = new Set(prev); if (closed) next.add(id); else next.delete(id); return next })
    if (closed) setFresh(prev => new Set([...prev, id]))
    setGroups(prev => ({
      ...prev,
      // Reopening a full group makes room for one more, as in the database.
      [id]: { names, size: closed ? prev[id]?.size ?? null : Math.max(prev[id]?.size ?? 0, names.length + 1) },
    }))
    refresh()
  }

  // The token no longer belongs to anyone on this gift.
  const forget = (id: string) => {
    if (!demo) writeToken(id, null)
    setMine(prev => without(prev, id))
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
      setGroups(prev => (prev[id]?.names.length > 1 ? { ...prev, [id]: { ...prev[id], names: prev[id].names.slice(0, -1) } } : without(prev, id)))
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
          const favourite = isFavourite(item)
          const meta = [
            price ? `$${formatPrice(price, currency)}${currency !== 'ARS' ? ` ${currency}` : ''}` : null,
            !groups[item.id] ? null : item.id in mine ? 'Estás buscando con quién compartirlo' : lookingFor(groups[item.id]),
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
          ownerView={ownerView}
          group={groups[open.id] ?? NOBODY}
          canShare={canShare}
          opens={opens}
          signedIn={signedIn}
          token={mine[open.id] ?? null}
          undoPending={undoPending}
          undoError={undoError}
          demo={demo}
          onClaimed={token => handleClaimed(open.id, token)}
          onJoined={(token, name, size) => handleJoined(open.id, token, name, size)}
          onClosed={(closed, names) => handleClosed(open.id, closed, names)}
          onForget={() => forget(open.id)}
          onUndo={() => handleUndo(open.id)}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  )
}
