'use client'

import { useEffect, useState } from 'react'
import { currentPrice, formatPrice, livePrice, type Item, type PaperId } from 'shared'
import Sheet from '@/components/Sheet'
import GiftPhoto from '@/components/GiftPhoto'
import Wrapped from '@/components/Wrapped'
import { Field } from '@/components/Field'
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
  // How many are sharing it and looking for someone else. 0 when nobody is, or once the group is complete.
  people: number
  canShare: boolean
  // This browser's proof that it chose the gift, alone or in a group.
  token: string | null
  undoPending: boolean
  undoError: string | null
  // Example list: nothing is sent to the server.
  demo: boolean
  onClaimed: (token: string | null) => void
  onJoined: (token: string) => void
  onClosed: (closed: boolean, people: number) => void
  onForget: () => void
  onUndo: () => void
  onClose: () => void
}

const NAME_KEY = 'regalame:name'
const PHONE_KEY = 'regalame:phone'

export function storeName(url: string | null): string | null {
  if (!url || !/^https?:\/\//i.test(url)) return null
  // Drops the subdomain only when a full domain is left (tienda.marca.com → marca.com, tienda.com stays).
  try { return new URL(url).hostname.replace(/^(www|articulo|tienda|shop)\.(?=.+\..)/, '') } catch { return null }
}

export default function GiftSheet(props: Props) {
  const { item, state, fresh, paper, currency, ownerName, ownerView, people, canShare, token, undoPending, undoError, onUndo, onClose } = props
  const [sharing, setSharing] = useState(false)
  // Members of a complete group, told apart from someone who took it alone.
  const [grouped, setGrouped] = useState(false)
  const price = currentPrice(item)
  const store = storeName(item.url)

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
                  {store && <a href={item.url!} target="_blank" rel="noopener noreferrer" className="link">{store}</a>}
                </p>
              )}
              {item.description && <p className="mt-3">{item.description}</p>}

              {ownerView ? (
                <p className="notice mt-5">Es tu lista. Acá quien te regala ve el botón para elegirlo, y vos no te enterás.</p>
              ) : (
                <div className="mt-5">
                  {people > 0 && token ? (
                    <GiftGroup {...props} token={token} price={price} closed={false} />
                  ) : people > 0 ? (
                    <>
                      <p className="mb-5">
                        {people === 1 ? 'Alguien lo quiere regalar y busca con quién compartirlo.' : `Ya son ${people} y buscan a alguien más.`}
                        {price && ` Entre ${people + 1} son $${formatPrice(Math.ceil(price / (people + 1)), currency)} cada uno.`}
                      </p>
                      <JoinForm {...props} button="Sumarme" />
                    </>
                  ) : sharing ? (
                    <JoinForm {...props} button="Buscar con quién" />
                  ) : (
                    <ClaimForm {...props} />
                  )}
                  {people === 0 && canShare && (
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
              <p className="mt-2 mb-5 muted">Queda envuelto para el resto. {ownerName} no se entera.</p>
              {store && <a href={item.url!} target="_blank" rel="noopener noreferrer" className="btn is-wide">Comprarlo en {store}</a>}
              {token && canShare && <GiftGroup {...props} token={token} price={price} closed onLoaded={setGrouped} />}
              {token && !grouped && (
                <button type="button" className="text-btn mt-1 w-full" disabled={undoPending} onClick={onUndo}>
                  {undoPending ? 'Desenvolviendo…' : 'Desenvolver, no puedo'}
                </button>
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

function ClaimForm({ item, demo, onClaimed }: Props) {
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
      <NameField name={name} setName={setName} error={state?.error} hint="No hace falta crear una cuenta." />
      <button type="submit" className="btn is-wide mt-4" disabled={pending}>{pending ? 'Envolviendo…' : 'Lo regalo yo'}</button>
    </form>
  )
}

// Starts a shared gift or joins one. The WhatsApp is how they find each other: there are no accounts or messages here.
function JoinForm({ item, demo, button, onJoined }: Props & { button: string }) {
  const { name, setName, remember } = useGifterName()
  const [phone, setPhone] = useState('')
  const { state, form, pending } = useFormAction(joinGift)
  const phoneError = state?.error?.includes('número')

  useEffect(() => {
    try { setPhone(localStorage.getItem(PHONE_KEY) ?? '') } catch {}
  }, [])

  useEffect(() => {
    if (!state?.success || !state.releaseToken) return
    remember()
    try { localStorage.setItem(PHONE_KEY, phone.trim()) } catch {}
    onJoined(state.releaseToken)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  return (
    <form className="grid gap-4" {...form} onSubmit={demo ? (e) => { e.preventDefault(); onJoined('demo') } : form.onSubmit}>
      <input type="hidden" name="item_id" value={item.id} />
      <NameField name={name} setName={setName} error={phoneError ? null : state?.error} />
      <Field label="Tu WhatsApp" error={phoneError ? state?.error : null} hint="Lo ve solo quien se suma a este regalo, para arreglar entre ustedes.">
        <input className="input" name="phone" type="tel" required maxLength={30} autoComplete="tel" enterKeyHint="send"
          value={phone} onChange={e => setPhone(e.target.value)} />
      </Field>
      <button type="submit" className="btn is-wide" disabled={pending}>{pending ? 'Anotando…' : button}</button>
    </form>
  )
}
