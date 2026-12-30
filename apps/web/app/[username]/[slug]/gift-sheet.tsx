'use client'

import { useEffect, useState } from 'react'
import { currentPrice, formatPrice, livePrice, type Item, type PaperId } from 'shared'
import Sheet from '@/components/Sheet'
import GiftPhoto from '@/components/GiftPhoto'
import Wrapped from '@/components/Wrapped'
import { Field } from '@/components/Field'
import { claimItem, pledgeToGift } from './actions'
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
  surprise: boolean
  // The owner opened their own list: they look, they don't choose.
  ownerView: boolean
  raised: number
  sharesOpen: boolean
  hasPledged: boolean
  canUndo: boolean
  undoPending: boolean
  undoError: string | null
  // Example list: nothing is sent to the server.
  demo: boolean
  onClaimed: (token: string | null) => void
  onPledged: (token: string | null, amount?: number) => void
  onUndo: () => void
  onClose: () => void
}

const NAME_KEY = 'regalame:name'

export function storeName(url: string | null): string | null {
  if (!url || !/^https?:\/\//i.test(url)) return null
  // Drops the subdomain only when a full domain is left (tienda.marca.com → marca.com, tienda.com stays).
  try { return new URL(url).hostname.replace(/^(www|articulo|tienda|shop)\.(?=.+\..)/, '') } catch { return null }
}

export default function GiftSheet(props: Props) {
  const { item, state, fresh, paper, currency, ownerName, surprise, ownerView, raised, sharesOpen, hasPledged, canUndo, undoPending, undoError, onUndo, onClose } = props
  const [splitting, setSplitting] = useState(false)
  const price = currentPrice(item)
  const store = storeName(item.url)
  const remaining = price ? Math.max(0, Math.ceil(price - raised)) : 0
  const canSplit = sharesOpen && remaining > 0
  // Once someone put in a part, the gift can only be completed with more parts.
  const shared = raised > 0

  // Without a photo the title already says it all.
  const hasPhoto = state !== 'free' || !!item.image_url

  return (
    <Sheet label={item.title} onClose={onClose} photo={hasPhoto}>
      <div className="sheet-split">
        {hasPhoto && <div className="sheet-photo">
          {state === 'free'
            ? <GiftPhoto src={item.image_url} name={item.title} eager />
            : <Wrapped paper={paper} small={false} fresh={fresh} tag={state === 'mine' ? 'Lo regalás vos' : 'Ya lo regalan'} />}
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
                <p className="notice mt-5">Es tu lista. Acá quien te regala ve el botón para elegirlo.</p>
              ) : (
                <div className="mt-5">
                  {shared && price && (
                    <div className="mb-5">
                      <div role="progressbar" aria-label="Lo que ya juntaron" aria-valuemin={0} aria-valuemax={price} aria-valuenow={Math.min(raised, price)}
                        aria-valuetext={`$${formatPrice(raised, currency)} de $${formatPrice(price, currency)}`}
                        className="h-6 overflow-hidden rounded-lg bg-tint">
                        <div className={`paper is-small p-${paper} h-full`} style={{ width: `${Math.min(100, (raised / price) * 100)}%` }} />
                      </div>
                      <p className="mt-2">Va entre varios. {remaining > 0 ? `Faltan $${formatPrice(remaining, currency)}.` : 'Ya juntaron todo.'}</p>
                    </div>
                  )}
                  {hasPledged ? (
                    <>
                      <p>Tu parte está anotada. Arreglen entre ustedes cómo juntar la plata.</p>
                      {canUndo && <button type="button" className="text-btn mt-2" disabled={undoPending} onClick={onUndo}>{undoPending ? 'Sacando…' : 'Sacar mi parte'}</button>}
                    </>
                  ) : shared || splitting ? (
                    canSplit && (
                      <PledgeForm {...props} remaining={remaining}
                        onPledged={(token, amount) => { setSplitting(false); props.onPledged(token, amount) }} />
                    )
                  ) : (
                    <ClaimForm {...props} />
                  )}
                  {!shared && canSplit && (
                    <button type="button" className="text-btn mt-1 w-full" onClick={() => setSplitting(s => !s)}>
                      {splitting ? 'Prefiero regalarlo yo' : 'Regalarlo entre varios'}
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {state === 'taken' && <p className="mt-2 muted">Alguien ya lo tiene. Quedan otros sin envolver.</p>}

          {state === 'mine' && (
            <div role="status">
              <p className="mt-2 mb-5 muted">
                Queda envuelto para el resto. {surprise ? `${ownerName} no se entera.` : `${ownerName} ve tu nombre en su lista.`}
              </p>
              {store && <a href={item.url!} target="_blank" rel="noopener noreferrer" className="btn is-wide">Comprarlo en {store}</a>}
              {canUndo && (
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

function PledgeForm({ item, demo, currency, remaining, onPledged }: Props & { remaining: number }) {
  const { name, setName, remember } = useGifterName()
  const { state, form, pending } = useFormAction(pledgeToGift)

  useEffect(() => {
    if (!state?.success) return
    remember()
    onPledged(state.releaseToken ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  return (
    <form className="grid gap-4" {...form} onSubmit={demo ? (e) => {
        e.preventDefault()
        const amount = Number(String(new FormData(e.currentTarget).get('amount')).replace(/\D/g, ''))
        if (amount > 0) onPledged('demo', Math.min(amount, remaining))
      } : form.onSubmit}>
      <input type="hidden" name="item_id" value={item.id} />
      <NameField name={name} setName={setName} />
      <Field label="Cuánto ponés" error={state?.error} hint={`Hasta $${formatPrice(remaining, currency)}. La plata la juntan entre ustedes, acá solo queda anotado.`}>
        <input className="input" name="amount" required inputMode="numeric" enterKeyHint="send" autoComplete="off" />
      </Field>
      <button type="submit" className="btn is-wide" disabled={pending}>{pending ? 'Anotando…' : 'Sumar mi parte'}</button>
    </form>
  )
}
