'use client'

import { useRef, useState, useTransition } from 'react'
import { formatPrice, isFavourite, type Item } from 'shared'
import { addItem, editItem } from '@/app/dashboard/actions'
import Sheet from '@/components/Sheet'
import GiftPhoto from '@/components/GiftPhoto'
import Wrapped from '@/components/Wrapped'
import ConfirmButton from '@/components/ConfirmButton'
import { Field } from '@/components/Field'
import type { PaperId } from 'shared'
import { NO_CONNECTION } from '@/lib/use-form-action'

export type Draft = Partial<Pick<Item, 'title' | 'description' | 'price' | 'url' | 'image_url'>> & {
  // The store's price when it's in another currency: shown as a reference, never filled in.
  foreignPrice?: { amount: number; currency: string }
}

type Props = {
  listId: string
  currency: string
  paper: PaperId
  // Editing a gift from the list, or a new one read from a link.
  item?: Item
  draft?: Draft
  claimer?: string | null
  isSurprise?: boolean
  busy?: boolean
  actionError?: string | null
  canMove?: { up: boolean; down: boolean }
  onMove?: (direction: 'up' | 'down') => void
  onDelete?: () => void
  onRelease?: () => void
  onSaved: () => void
  onClose: () => void
}

// Typed back in es-AR, so the server parses it unchanged (12345.5 → "12345,5").
const priceText = (price: number | null | undefined) => (price ? String(price).replace('.', ',') : '')

export default function GiftForm({ listId, currency, paper, item, draft, claimer, isSurprise, busy, actionError, canMove, onMove, onDelete, onRelease, onSaved, onClose }: Props) {
  const initial = item ?? draft ?? {}
  const [title, setTitle] = useState(initial.title ?? '')
  const [image, setImage] = useState(initial.image_url ?? '')
  const [uploading, setUploading] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)

  const upload = async (file: File) => {
    setUploading(true)
    setPhotoError('')
    const body = new FormData()
    body.append('file', file)
    try {
      const res = await fetch('/api/upload-item-image', { method: 'POST', body })
      const data = await res.json()
      if (res.ok) setImage(data.url)
      else setPhotoError(data.error ?? 'No se pudo subir la foto.')
    } catch {
      setPhotoError('No se pudo conectar. Probá de nuevo.')
    } finally {
      setUploading(false)
    }
  }

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    fd.set('image_url', image)
    // The middle level ("me gusta") isn't offered any more, but gifts that have it keep it.
    fd.set('priority', fd.get('favourite') ? '3' : item?.priority === 2 ? '2' : '1')
    setError('')
    startTransition(async () => {
      try {
        const res = item ? await editItem(item.id, listId, fd) : await addItem(listId, fd)
        // Keep the typed values if the server rejected the gift.
        if (res?.error) { setError(res.error); return }
        onSaved()
      } catch {
        setError(NO_CONNECTION)
      }
    })
  }

  return (
    <Sheet label={item ? item.title : 'Regalo nuevo'} onClose={onClose} photo={!!(claimer || image)}>
      <div className="sheet-split">
        <div>
          {(claimer || image) && <div className="sheet-photo" style={{ marginBottom: 0 }}>
            {claimer
              ? <Wrapped paper={paper} small={false} tag={`Lo regala ${claimer}`} />
              : <GiftPhoto src={image} name={title || 'Tu regalo'} eager />}
          </div>}
          {!claimer && !image && (
            <button type="button" className="photo-add" disabled={uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? 'Subiendo…' : 'Subir una foto'}
            </button>
          )}
          {!claimer && image && (
            <div className="row justify-center">
              <button type="button" className="text-btn" disabled={uploading} onClick={() => fileRef.current?.click()}>
                {uploading ? 'Subiendo…' : 'Cambiar foto'}
              </button>
              {!uploading && <button type="button" className="text-btn" onClick={() => setImage('')}>Sacar foto</button>}
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) upload(file)
            }} />
          {photoError && <p role="alert" className="error">{photoError}</p>}
        </div>

        <div className="sheet-body mt-4 md:mt-0">
          <form onSubmit={submit} className="stack">
            <Field label="Qué es">
              <input name="title" className="input" required maxLength={200} autoComplete="off" autoCapitalize="sentences" value={title} onChange={e => setTitle(e.target.value)} />
            </Field>
            <Field
              label={currency === 'ARS' ? 'Precio' : `Precio en ${currency}`}
              hint={draft?.foreignPrice
                ? `En la tienda está a ${formatPrice(draft.foreignPrice.amount, draft.foreignPrice.currency)} ${draft.foreignPrice.currency}. Ponelo en ${currency}.`
                : undefined}
            >
              <input name="price" className="input" inputMode="decimal" autoComplete="off" defaultValue={priceText(initial.price)} />
            </Field>
            <Field label="Talle, color o lo que haga falta saber">
              <input name="description" className="input" maxLength={500} autoComplete="off" autoCapitalize="sentences" defaultValue={initial.description ?? ''} />
            </Field>
            <Field label="Link">
              <input name="url" type="url" className="input" autoComplete="off" autoCapitalize="none" placeholder="https://" defaultValue={initial.url ?? ''} />
            </Field>
            <label className="option" style={{ padding: 0 }}>
              <input type="checkbox" name="favourite" defaultChecked={item ? isFavourite(item) : false} />
              <span><strong>Es lo que más quiero</strong></span>
            </label>
            {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
            <button type="submit" className="btn is-wide" disabled={pending || uploading}>
              {pending ? 'Guardando…' : item ? 'Guardar' : 'Sumar a mi lista'}
            </button>
          </form>

          {item && (
            <div className="mt-4 flex flex-wrap items-center gap-x-5">
              {onMove && canMove?.up && <button type="button" className="text-btn" onClick={() => onMove('up')}>Subir</button>}
              {onMove && canMove?.down && <button type="button" className="text-btn" onClick={() => onMove('down')}>Bajar</button>}
              {claimer && onRelease && (
                <ConfirmButton label="Desenvolver" pending={busy} confirmLabel="Desenvolver" onConfirm={onRelease}
                  question={`${claimer} ya no lo va a tener elegido y otra persona lo va a poder regalar.`} />
              )}
              {onDelete && (
                <ConfirmButton label="Sacar de la lista" pending={busy} confirmLabel="Sacarlo" onConfirm={onDelete}
                  question={claimer
                    ? `${claimer} ya lo eligió. ¿Lo sacás igual?`
                    : isSurprise ? 'Puede que alguien ya lo haya elegido. ¿Lo sacás igual?' : '¿Lo sacás? No se puede recuperar.'} />
              )}
            </div>
          )}
          {actionError && <p role="alert" className="error">{actionError}</p>}
        </div>
      </div>
    </Sheet>
  )
}
