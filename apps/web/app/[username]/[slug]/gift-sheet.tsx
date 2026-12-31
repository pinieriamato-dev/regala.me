'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { currentPrice, formatPrice, livePrice, type Item, type PaperId } from 'shared'
import StoreLink from '@/components/StoreLink'
import { signupHref } from '@/lib/signup-source'
import Sheet from '@/components/Sheet'
import GiftPhoto from '@/components/GiftPhoto'
import Wrapped from '@/components/Wrapped'
import { Field } from '@/components/Field'
import type { Group } from '@/lib/gifts'
import { claimItem, joinGift } from './actions'
import GiftGroup from './gift-group'
import { useFormAction } from '@/lib/use-form-action'

export type GiftState = 'free' | 'taken' | 'mine'

type Props = {
  item: Item
  state: GiftState
  // Just wrapped in this visit: plays the wrapping.
  fresh: boolean
  paper: PaperId
  currency: string
  ownerName: string
  // The owner opened their own list: they look, they don't choose.
  ownerView: boolean
  // Who is looking for someone to share it with. Empty when nobody is, or once the group is complete.
  group: Group
  canShare: boolean
  // The owner opens the gifts once the day passes, and then sees who gave each one.
  opens: boolean
  signedIn: boolean
  // This browser's proof that it chose the gift, alone or in a group.
  token: string | null
  undoPending: boolean
  undoError: string | null
  // Example list: nothing is sent to the server.
  demo: boolean
  onClaimed: (token: string | null) => void
  onJoined: (token: string, name: string, size: number) => void
  onClosed: (closed: boolean, names: string[]) => void
  onForget: () => void
  onUndo: () => void
  onClose: () => void
}

// Same as the check_claim trigger.
const MAX_GROUP = 20
const NAME_KEY = 'regalame:name'

const and = new Intl.ListFormat('es', { type: 'conjunction' })
export function lookingFor({ names, size }: Group): string {
  const missing = size ? size - names.length : 1
  const who = and.format(names.length > 3 ? [...names.slice(0, 2), `otros ${names.length - 2}`] : names)
  if (names.length === 1) return missing > 1 ? `${who} busca a ${missing} más` : `${who} busca con quién compartirlo`
  return `${who} buscan a ${missing > 1 ? missing : 'alguien'} más`
}

export function storeName(url: string | null): string | null {
  if (!url || !/^https?:\/\//i.test(url)) return null
  // Drops the subdomain only when a full domain is left (tienda.marca.com → marca.com, tienda.com stays).
  try { return new URL(url).hostname.replace(/^(www|articulo|tienda|shop)\.(?=.+\..)/, '') } catch { return null }
}

export default function GiftSheet(props: Props) {
  const { item, state, fresh, paper, currency, ownerName, ownerView, group, canShare, token, undoPending, undoError, opens, signedIn, demo, onUndo, onClose } = props
  const [sharing, setSharing] = useState(false)
  // Members of a complete group, told apart from someone who took it alone.
  const [grouped, setGrouped] = useState(false)
  const { names } = group
  const price = currentPrice(item)
  // Until a group has a size, one more is assumed.
  const sharers = group.size ?? names.length + 1
  const store = storeName(item.url)
  const linkList = demo || ownerView ? undefined : item.wishlist_id

  // Without a photo the title already says it all.
  const hasPhoto = state !== 'free' || !!item.image_url

  return (
    <Sheet label={item.title} onClose={onClose} photo={hasPhoto}>
      <div className="sheet-split">
        {hasPhoto && <div className="sheet-photo">
          {state === 'free'
            ? <GiftPhoto src={item.image_url} name={item.title} eager />
            : <Wrapped paper={paper} small={false} fresh={fresh} tag={state === 'mine' ? (grouped ? 'Lo regalan ustedes' : 'Lo regalás vos') : 'Ya lo regalan'} />}
        </div>}
        <div className="sheet-body">
          <h2 className={hasPhoto ? 't-sub' : 't-sub pr-12'}>{item.title}</h2>

          {state === 'free' && (
            <>
              {(price || store) && (
                <p className="mt-1 muted">
                  {price && <>{livePrice(item) === null && 'Unos '}${formatPrice(price, currency)}{currency !== 'ARS' && ` ${currency}`}</>}
                  {price && store && ' en '}
                  {store && <StoreLink url={item.url!} listId={linkList} className="link">{store}</StoreLink>}
                </p>
              )}
              {item.description && <p className="mt-3">{item.description}</p>}

              {ownerView ? (
                <p className="notice mt-5">Es tu lista. Acá quien te regala ve el botón para elegirlo, y vos no te enterás.</p>
              ) : (
                <div className="mt-5">
                  {names.length > 0 && token ? (
                    <GiftGroup {...props} token={token} price={price} closed={false} />
                  ) : names.length > 0 ? (
                    <>
                      <p className="mb-5">
                        {lookingFor(group)}.
                        {price && ` Entre ${sharers} son $${formatPrice(Math.ceil(price / sharers), currency)} cada uno.`}
                      </p>
                      <JoinForm {...props} price={price} />
                    </>
                  ) : sharing ? (
                    <JoinForm {...props} price={price} starting />
                  ) : (
                    <ClaimForm {...props} />
                  )}
                  {names.length === 0 && canShare && (
                    <button type="button" className="text-btn mt-1 w-full" onClick={() => setSharing(s => !s)}>
                      {sharing ? 'Prefiero regalarlo yo' : 'Es mucho para mí, busco con quién'}
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {state === 'taken' && <p className="mt-2 muted">Alguien ya lo tiene. Quedan otros sin envolver.</p>}

          {state === 'mine' && (
            <div role="status">
              <p className="mt-2 mb-5 muted">Queda envuelto para el resto. {opens ? `${ownerName} lo abre y ve tu nombre recién cuando pase el día.` : `${ownerName} no se entera.`}</p>
              {store && <StoreLink url={item.url!} listId={linkList} className="btn is-wide">Comprarlo en {store}</StoreLink>}
              {token && canShare && <GiftGroup {...props} token={token} price={price} closed onLoaded={setGrouped} />}
              {token && !grouped && (
                <button type="button" className="text-btn mt-1 w-full" disabled={undoPending} onClick={onUndo}>
                  {undoPending ? 'Desenvolviendo…' : 'Desenvolver, no puedo'}
                </button>
              )}
              {!signedIn && (
                <div className="notice mt-5">
                  <p>¿Y a vos qué te gustaría que te regalen?</p>
                  <Link href={signupHref(demo ? 'ejemplo' : `lista.${item.wishlist_id}`)} className="btn is-small is-quiet mt-3">Hacer mi lista</Link>
                </div>
              )}
            </div>
          )}
          {undoError && <p role="alert" className="error">{undoError}</p>}
        </div>
      </div>
    </Sheet>
  )
}

// Remembers the gifter's name on this device, so a second gift doesn't ask again.
function useGifterName() {
  const [name, setName] = useState('')
  useEffect(() => {
    try { setName(localStorage.getItem(NAME_KEY) ?? '') } catch {}
  }, [])
  const remember = () => { try { localStorage.setItem(NAME_KEY, name.trim()) } catch {} }
  return { name, setName, remember }
}

function NameField({ name, setName, error, hint }: { name: string; setName: (v: string) => void; error?: string | null; hint?: string }) {
  return (
    <Field label="Tu nombre" error={error} hint={hint}>
      <input className="input" name="name" required minLength={2} maxLength={60} autoComplete="name" autoCapitalize="words"
        enterKeyHint="done" value={name} onChange={e => setName(e.target.value)} />
    </Field>
  )
}

function ClaimForm({ item, demo, opens, ownerName, onClaimed }: Props) {
  const { name, setName, remember } = useGifterName()
  const { state, form, pending } = useFormAction(claimItem)

  useEffect(() => {
    if (!state?.success) return
    remember()
    onClaimed(state.releaseToken ?? null)
    // Runs once per answer from the server.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  return (
    <form {...form} onSubmit={demo ? (e) => { e.preventDefault(); onClaimed('demo') } : form.onSubmit}>
      <input type="hidden" name="item_id" value={item.id} />
      <NameField name={name} setName={setName} error={state?.error} hint={`No hace falta crear una cuenta.${opens ? ` ${ownerName} ve tu nombre recién cuando pase el día.` : ''}`} />
      <button type="submit" className="btn is-wide mt-4" disabled={pending}>{pending ? 'Envolviendo…' : 'Lo regalo yo'}</button>
    </form>
  )
}

// Starts a shared gift or joins one.
function JoinForm({ item, demo, opens, ownerName, currency, price, starting = false, onJoined }: Props & { price: number | null; starting?: boolean }) {
  const [size, setSize] = useState(2)
  const { name, setName, remember } = useGifterName()
  const { state, form, pending } = useFormAction(joinGift)

  useEffect(() => {
    if (!state?.success || !state.releaseToken) return
    remember()
    onJoined(state.releaseToken, name.trim(), size)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  return (
    <form className="grid gap-4" {...form} onSubmit={demo ? (e) => { e.preventDefault(); onJoined('demo', name.trim(), size) } : form.onSubmit}>
      <input type="hidden" name="item_id" value={item.id} />
      {starting && (
        <div role="group" aria-label="Entre cuántos">
          <span className="label">Entre cuántos</span>
          <div className="stepper">
            <button type="button" className="btn is-quiet" aria-label="Uno menos" disabled={size <= 2} onClick={() => setSize(n => n - 1)}>−</button>
            <output aria-live="polite">{size}</output>
            <button type="button" className="btn is-quiet" aria-label="Uno más" disabled={size >= MAX_GROUP} onClick={() => setSize(n => n + 1)}>+</button>
            {price && <span className="muted">${formatPrice(Math.ceil(price / size), currency)} cada uno</span>}
          </div>
          <input type="hidden" name="size" value={size} />
        </div>
      )}
      <NameField name={name} setName={setName} error={state?.error} hint={`Lo ven los que entran a la lista. ${opens ? `${ownerName} lo ve recién cuando pase el día` : `A ${ownerName} no se lo mostramos`}.`} />
      <button type="submit" className="btn is-wide" disabled={pending}>{pending ? 'Anotando…' : starting ? 'Buscar con quién' : 'Sumarme'}</button>
    </form>
  )
}
