'use client'

import Link from 'next/link'
import { useEffect, useId, useOptimistic, useRef, useState, useTransition } from 'react'
import { formatPrice, isFavourite, livePrice, occasionDay, secureUrl, type Item, type PaperId } from 'shared'
import { addItem, deleteItem, moveItem, updatePaper } from '@/app/dashboard/actions'
import GiftPhoto from '@/components/GiftPhoto'
import PaperPicker from '@/components/PaperPicker'
import { useSettle } from '@/lib/use-settle'
import GiftForm, { type Draft } from './gift-form'
import BirthdayAsk from './birthday-ask'
import Suggestions from './suggestions'
import Sheet from '@/components/Sheet'
import type { InterestId } from '@/lib/ideas'
import { SettingsSheet, ShareSheet, type ListInfo } from './list-sheets'
import { NO_CONNECTION } from '@/lib/use-form-action'

type Direction = 'up' | 'down'
type Change = { type: 'move'; id: string; direction: Direction } | { type: 'delete'; id: string }

type Props = {
  list: ListInfo & { occasion: string | null; currency: string }
  // Already in the order to show (sortGifts).
  items: Item[]
  paper: PaperId
  shareUrl: string
  publicPath: string
  merged: boolean
  // A link sent from another app: read as if it had been pasted.
  shared: string | null
  interests: InterestId[]
  askBirthday: boolean
  // Gifts from a day that already passed: some still wrapped, or all opened.
  toOpen: 'new' | 'seen' | null
}

// Runs at once in the browser; the server confirms and revalidates after.
function apply(items: Item[], change: Change): Item[] {
  if (change.type === 'delete') return items.filter(i => i.id !== change.id)
  const from = items.findIndex(i => i.id === change.id)
  const to = change.direction === 'up' ? from - 1 : from + 1
  if (from === -1 || !items[to]) return items
  const next = [...items]
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}

export default function ListEditor({ list, items: serverItems, paper: savedPaper, shareUrl, publicPath, merged, shared, interests, askBirthday, toOpen }: Props) {
  const [items, change] = useOptimistic(serverItems, apply)
  const [paper, setPaper] = useState(savedPaper)
  const [picking, setPicking] = useState(false)
  const [paperError, setPaperError] = useState('')
  const [sheet, setSheet] = useState<'settings' | 'share' | 'ideas' | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, startTransition] = useTransition()
  const settle = useSettle()
  const [startedEmpty] = useState(serverItems.length === 0)

  const editing = items.find(i => i.id === editingId)
  const index = items.findIndex(i => i.id === editingId)
  const canSwap = (a?: Item, b?: Item) => !!a && !!b && isFavourite(a) === isFavourite(b)
  const day = occasionDay(list)

  const changePaper = (next: PaperId) => {
    const before = paper
    setPaper(next)
    setPaperError('')
    startTransition(async () => {
      const res = await updatePaper(list.id, next).catch(() => ({ error: NO_CONNECTION }))
      if (res.error) { setPaper(before); setPaperError(res.error) }
      settle()
    })
  }

  const run = (c: Change, save: () => Promise<unknown>) => startTransition(async () => {
    setActionError(null)
    change(c)
    await save().catch(() => setActionError(NO_CONNECTION))
    settle()
  })

  const openGift = (id: string) => { setActionError(null); setEditingId(id) }

  return (
    <div className="mx-auto" style={{ maxWidth: 720 }}>
      <div className={`cover paper p-${paper} -mx-5 flex items-end justify-end gap-2 p-3 md:mx-0 md:rounded-3xl`}>
        <button type="button" className="btn is-small is-quiet" style={{ borderColor: 'transparent' }} aria-expanded={picking} onClick={() => setPicking(p => !p)}>
          {picking ? 'Listo' : 'Cambiar papel'}
        </button>
      </div>
      {picking && (
        <div className="mt-4">
          <PaperPicker value={paper} onChange={changePaper} wide />
          {paperError && <p role="alert" className="error">{paperError}</p>}
        </div>
      )}

      <div className="mt-6 flex items-start justify-between gap-4">
        <h1 className="t-title">{list.title}</h1>
        <button type="button" className="text-btn mt-1" onClick={() => setSheet('settings')}>Ajustes</button>
      </div>
      <p className="t-lead mt-2 mb-7">
        {day && `${day}. `}
        {items.length === 0 ? list.is_default ? 'Anotá lo que quieras cuando se te ocurra. Tus amigos la ven todo el año.' : 'Sumá lo primero que se te ocurra.' : ''}
      </p>

      {merged && <p role="status" className="notice mb-6">Listo, ya están todos los regalos acá.</p>}

      {toOpen === 'new' && (
        <p className="notice mb-6">Ya pasó el día. <Link href={`/dashboard/${list.id}/abrir`} className="link">Abrir tus regalos</Link></p>
      )}

      <AddGift listId={list.id} currency={list.currency} shared={shared} onDraft={setDraft} onAdded={settle} />

      {/* Stays while the first ones are added, so the ideas don't jump away after one tap. */}
      {list.is_default && startedEmpty && (
        <section className="mt-9">
          <h2 className="t-sub mb-4">¿No sabés qué poner? Marcá lo que te gusta</h2>
          <Suggestions listId={list.id} interests={interests} have={items.map(i => i.title)} onAdded={settle} />
        </section>
      )}

      {actionError && !editing && <p role="alert" className="error">{actionError}</p>}

      {items.length > 0 && (
        <ul className="rows mt-7">
          {items.map(item => (
            <li key={item.id}>
              <button type="button" className="line" onClick={() => openGift(item.id)}>
                <span className="thumb">
                  {item.image_url ? <GiftPhoto src={secureUrl(item.image_url)} name="" /> : <NoPhoto />}
                </span>
                <span className="grow">
                  {item.title}
                  <span className="muted"><GiftNote item={item} currency={list.currency} /></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!(list.is_default && startedEmpty) && (
        <p className="mt-3 flex flex-wrap gap-x-6">
          <button type="button" className="text-btn" onClick={() => setSheet('ideas')}>Dame ideas</button>
          {toOpen === 'seen' && <Link href={`/dashboard/${list.id}/abrir`} className="text-btn inline-flex items-center">Lo que te regalaron</Link>}
        </p>
      )}
      {askBirthday && items.length > 0 && <BirthdayAsk />}

      {/* Nothing to share until there's a gift in it. */}
      {items.length > 0 && (
        <div className="bottom-bar">
          <button type="button" className="btn is-wide" onClick={() => setSheet('share')}>Compartir mi lista</button>
        </div>
      )}

      {sheet === 'settings' && <SettingsSheet list={list} onSaved={() => { setSheet(null); settle() }} onClose={() => setSheet(null)} />}
      {sheet === 'share' && <ShareSheet list={list} url={shareUrl} path={publicPath} onSaved={settle} onClose={() => setSheet(null)} />}
      {sheet === 'ideas' && (
        <Sheet label="Ideas" onClose={() => setSheet(null)}>
          <h2 className="t-sub sheet-title">¿Qué te gusta?</h2>
          <Suggestions listId={list.id} interests={interests} have={items.map(i => i.title)} onAdded={settle} />
        </Sheet>
      )}
      {draft && (
        <GiftForm listId={list.id} currency={list.currency} draft={draft}
          onSaved={() => { setDraft(null); settle() }} onClose={() => setDraft(null)} />
      )}
      {editing && (
        <GiftForm
          key={editing.id}
          listId={list.id}
          currency={list.currency}
          item={editing}
          busy={busy}
          actionError={actionError}
          canMove={{ up: canSwap(editing, items[index - 1]), down: canSwap(editing, items[index + 1]) }}
          onMove={direction => run({ type: 'move', id: editing.id, direction }, () => moveItem(editing.id, list.id, direction))}
          onDelete={() => { setEditingId(null); run({ type: 'delete', id: editing.id }, () => deleteItem(editing.id, list.id)) }}
          onSaved={() => { setEditingId(null); settle() }}
          onClose={() => setEditingId(null)}
        />
      )}
    </div>
  )
}

function NoPhoto() {
  return (
    <svg aria-hidden="true" viewBox="0 0 72 72" fill="none" stroke="var(--field)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M20 35h32v18H20zM17 27h38v8H17zM36 27v26M36 27c-4-9-14-8-12-2 1 2 6 2 12 2zM36 27c4-9 14-8 12-2-1 2-6 2-12 2z" />
    </svg>
  )
}

// Today's store price. When it moved more than 1% from what the owner typed, says how much.
function GiftNote({ item, currency }: { item: Item; currency: string }) {
  const live = livePrice(item)
  const typed = item.price ? Number(item.price) : null
  const price = live ?? typed
  const change = live && typed ? Math.round((live / typed - 1) * 100) : 0
  return (
    <>
      {price ? `$${formatPrice(price, currency)}` : 'Sin precio'}
      {price && currency !== 'ARS' ? ` ${currency}` : ''}
      {change !== 0 && `, ${change > 0 ? 'subió' : 'bajó'} ${Math.abs(change)}%`}
      {isFavourite(item) && '. Lo que más querés'}
    </>
  )
}

const LINK = /^(https?:\/\/|www\.)\S+$/i

// One box for everything: a link is read and opens a form to check it, any other text goes straight to the list.
function AddGift({ listId, currency, shared, onDraft, onAdded }: { listId: string; currency: string; shared: string | null; onDraft: (draft: Draft) => void; onAdded: () => void }) {
  const id = useId()
  const [text, setText] = useState('')
  const [status, setStatus] = useState<'reading' | 'saving' | null>(null)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const read = async (raw: string) => {
    const url = /^www\./i.test(raw) ? `https://${raw}` : raw
    setStatus('reading')
    try {
      const res = await fetch(`/api/extract-product?url=${encodeURIComponent(url)}`)
      const data = await res.json()
      const foreign = !!data.price && !!data.currency && data.currency !== currency
      // Even when the store doesn't answer, the link is kept and the rest is typed by hand.
      onDraft(res.ok ? {
        url,
        title: data.title ?? '',
        description: '',
        image_url: data.image_url ?? '',
        price: data.price && !foreign ? Math.round(data.price) : null,
        foreignPrice: foreign ? { amount: data.price, currency: data.currency } : undefined,
      } : { url })
      setText('')
    } catch {
      onDraft({ url })
    } finally {
      setStatus(null)
    }
  }

  useEffect(() => {
    if (!shared) return
    // Out of the address, so going back or refreshing doesn't read it again.
    window.history.replaceState(null, '', '/dashboard')
    setText(shared)
    read(shared)
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const add = async (value: string) => {
    const clean = value.trim()
    if (!clean || status) return
    setError('')
    if (LINK.test(clean)) return read(clean)
    setStatus('saving')
    try {
      const fd = new FormData()
      fd.set('title', clean.slice(0, 200))
      for (const field of ['description', 'price', 'url', 'image_url']) fd.set(field, '')
      fd.set('priority', '1')
      const res = await addItem(listId, fd)
      if (res?.error) { setError(res.error); return }
      setText('')
      onAdded()
    } catch {
      setError(NO_CONNECTION)
    } finally {
      setStatus(null)
      inputRef.current?.focus()
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); add(text) }}>
      <label htmlFor={id} className="label">Agregar un regalo</label>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          id={id}
          className="input min-w-0 flex-1"
          autoComplete="off"
          enterKeyHint="done"
          placeholder="Pegá el link o escribilo"
          value={text}
          readOnly={status !== null}
          onChange={e => setText(e.target.value)}
          // Pasting a link is the whole request: read it without asking for another tap.
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text').trim()
            if (!LINK.test(pasted)) return
            e.preventDefault()
            setText(pasted)
            add(pasted)
          }}
        />
        <button type="submit" className="btn is-quiet" disabled={status !== null || !text.trim()}>
          {status === 'reading' ? 'Leyendo…' : 'Sumar'}
        </button>
      </div>
      <span role="status" className="sr-only">{status === 'reading' ? 'Leyendo el link' : ''}</span>
      {error && <p role="alert" className="error">{error}</p>}
    </form>
  )
}
