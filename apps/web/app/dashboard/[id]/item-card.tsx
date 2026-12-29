'use client'

import { useRef, useState, useTransition } from 'react'
import { deleteItem, editItem, releaseClaim } from '@/app/dashboard/actions'
import { formatPrice, livePrice, secureUrl, type Item, type Priority } from 'shared'
import ConfirmPanel from '@/components/ConfirmPanel'
import { Field } from '@/components/Field'
import ItemImageField from './item-image-field'
import { useSettle } from '@/lib/use-settle'

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 1, label: 'OPCIONAL' },
  { value: 2, label: 'ME GUSTA' },
  { value: 3, label: 'ESENCIAL' },
]

type Props = {
  item: Item
  claimer: string | null
  listId: string
  currency: string
  isSurprise: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onMove: (direction: 'up' | 'down') => void
}

export default function ItemCard({ item, claimer, listId, currency, isSurprise, canMoveUp, canMoveDown, onMove }: Props) {
  const [hidden,  setHidden]  = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState<'delete' | 'release' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [deletePending, startDeleteTransition] = useTransition()
  const [releasePending, startReleaseTransition] = useTransition()
  const settle = useSettle()
  const deleteButtonRef = useRef<HTMLButtonElement>(null)
  const releaseButtonRef = useRef<HTMLButtonElement>(null)

  if (hidden) return null

  // Surprise lists: the page doesn't fetch claims at all, so `claimer` is already null; this is a backstop.
  const displayedClaimer = isSurprise ? null : claimer
  const isClaimed        = !!displayedClaimer

  const handleDelete = () => {
    setConfirming(null)
    setHidden(true)
    startDeleteTransition(async () => {
      await deleteItem(item.id, listId)
      settle()
    })
  }

  const handleRelease = () => {
    setConfirming(null)
    setActionError(null)
    startReleaseTransition(async () => {
      const res = await releaseClaim(item.id, listId)
      if (res.error) setActionError(res.error)
      settle()
    })
  }

  if (editing) {
    return (
      <EditForm
        item={item}
        listId={listId}
        currency={currency}
        onCancel={() => setEditing(false)}
        onSaved={() => { setEditing(false); settle() }}
      />
    )
  }

  return (
    <div
      className="rg-card"
      style={{
        padding: '14px 16px',
        opacity: isClaimed ? 0.7 : 1,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        {/^https?:\/\//i.test(item.image_url ?? '') && (
          <img
            src={secureUrl(item.image_url!)}
            alt=""
            style={{ width: 56, height: 56, objectFit: 'cover', border: '2px solid var(--ink)', flexShrink: 0 }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
          />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <p style={{
              fontWeight: 800, fontSize: 14, margin: 0,
              textDecoration: isClaimed ? 'line-through' : 'none',
              color: isClaimed ? 'var(--ink-muted)' : 'var(--ink)',
            }}>
              {item.title}
            </p>
            {isClaimed && (
              <span className="rg-sticker rg-sticker-green">✓ {displayedClaimer}</span>
            )}
            {isClaimed && (
              <button
                ref={releaseButtonRef}
                type="button"
                onClick={() => setConfirming('release')}
                disabled={releasePending}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer', fontSize: 11,
                  fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase',
                  color: 'var(--ink-muted)', minHeight: 44, padding: '0 6px', textDecoration: 'underline',
                }}
              >
                {releasePending ? '...' : 'LIBERAR'}
              </button>
            )}
            {!isClaimed && item.priority === 3 && (
              <span className="rg-sticker rg-sticker-red">ESENCIAL</span>
            )}
            {!isClaimed && item.priority === 2 && (
              <span className="rg-sticker">ME GUSTA</span>
            )}
          </div>
          {item.description && (
            <p style={{ fontSize: 12, color: 'var(--ink-muted)', margin: '0 0 6px 0', lineHeight: 1.4 }}>
              {item.description}
            </p>
          )}
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <ItemPrice item={item} currency={currency} />
            {/^https?:\/\//i.test(item.url ?? '') && (
              <a href={item.url!} target="_blank" rel="noopener noreferrer"
                className="rg-mono" style={{ fontSize: 10, color: 'var(--red-ink)', textDecoration: 'none' }}>
                VER PRODUCTO →
              </a>
            )}
          </div>
          {confirming && (
            <ConfirmPanel
              message={
                confirming === 'delete'
                  ? isClaimed
                    ? `¿BORRAR ESTE REGALO? ${displayedClaimer?.toUpperCase()} YA LO RECLAMÓ.`
                    : isSurprise
                      ? '¿BORRAR ESTE REGALO? SI ALGUIEN LO RECLAMÓ, SE PIERDE.'
                      : '¿BORRAR ESTE REGALO? NO SE PUEDE DESHACER.'
                  : `¿LIBERAR? ${displayedClaimer?.toUpperCase()} YA NO LO VA A TENER RECLAMADO.`
              }
              confirmLabel={confirming === 'delete' ? 'SÍ, BORRAR' : 'SÍ, LIBERAR'}
              onConfirm={confirming === 'delete' ? handleDelete : handleRelease}
              onCancel={() => setConfirming(null)}
              returnFocusRef={confirming === 'delete' ? deleteButtonRef : releaseButtonRef}
            />
          )}
          {actionError && (
            <p role="alert" className="rg-error" style={{ fontSize: 11, margin: '6px 0 0' }}>{actionError}</p>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, paddingTop: 12, borderTop: '2px dashed var(--ink)' }}>
        {(['up', 'down'] as const).map((direction) => {
          const enabled = direction === 'up' ? canMoveUp : canMoveDown
          return (
            <button
              key={direction}
              type="button"
              disabled={!enabled}
              onClick={() => onMove(direction)}
              aria-label={direction === 'up' ? `Subir ${item.title}` : `Bajar ${item.title}`}
              style={{
                minWidth: 44, minHeight: 44, display: 'inline-grid', placeItems: 'center',
                background: 'var(--paper)', border: '2px solid var(--ink)', borderRadius: 4,
                boxShadow: enabled ? 'var(--shadow-sm)' : 'none',
                opacity: enabled ? 1 : 0.35,
                cursor: enabled ? 'pointer' : 'default',
                fontFamily: 'var(--font-display)', fontSize: 12, lineHeight: 1, color: 'var(--ink)',
              }}
            >
              {direction === 'up' ? '▲' : '▼'}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rg-btn rg-btn-ghost"
          style={{ flex: 1, minHeight: 44, padding: '0 12px', fontSize: 11 }}
        >
          EDITAR
        </button>
        <button
          ref={deleteButtonRef}
          type="button"
          onClick={() => setConfirming('delete')}
          disabled={deletePending}
          aria-label={`Borrar ${item.title}`}
          className="rg-btn rg-btn-ghost"
          style={{ minHeight: 44, padding: '0 12px', fontSize: 11, opacity: deletePending ? 0.5 : 1 }}
        >
          BORRAR
        </button>
      </div>
    </div>
  )
}

// What the store charges today next to what the owner typed, when they differ by more than 1%.
function ItemPrice({ item, currency }: { item: Item; currency: string }) {
  const live = livePrice(item)
  const typed = item.price ? Number(item.price) : null
  if (live === null) {
    return typed ? <span className="rg-mono" style={{ fontSize: 11 }}>~{currency} {formatPrice(typed, currency)}</span> : null
  }
  const change = typed ? Math.round((live / typed - 1) * 100) : 0
  return (
    <span className="rg-mono" style={{ fontSize: 11 }}>
      {currency} {formatPrice(live, currency)} en la tienda
      {typed !== null && change !== 0 && (
        <span style={{ display: 'block', marginTop: 4, color: 'var(--ink-muted)' }}>
          {change > 0 ? 'Subió' : 'Bajó'} {Math.abs(change)}% · cargaste {formatPrice(typed, currency)}
        </span>
      )}
    </span>
  )
}

function EditForm({
  item,
  listId,
  currency,
  onCancel,
  onSaved,
}: {
  item: Item
  listId: string
  currency: string
  onCancel: () => void
  onSaved: () => void
}) {
  const [priority, setPriority] = useState(item.priority ?? 1)
  const [formError, setFormError] = useState('')
  const [pending, startTransition] = useTransition()

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    fd.set('priority', String(priority))
    setFormError('')
    startTransition(async () => {
      const res = await editItem(item.id, listId, fd)
      // Stay in edit mode with the typed values if the save failed.
      if (res?.error) { setFormError(res.error); return }
      onSaved()
    })
  }

  return (
    <div className="rg-card" style={{ padding: 0, boxShadow: 'var(--shadow)', overflow: 'hidden' }}>
      <div
        className="rg-mono"
        style={{ padding: '6px 16px', background: 'var(--yellow)', borderBottom: '2px solid var(--ink)', color: 'var(--ink)', fontSize: 11 }}
      >
        EDITANDO REGALO
      </div>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 16px' }}>
        <Field label="Nombre del regalo">
          <input
            name="title"
            type="text"
            defaultValue={item.title}
            required
            autoComplete="off"
            autoCapitalize="sentences"
            className="rg-input"
            style={{ fontSize: 13 }}
            placeholder="Nombre del regalo *"
          />
        </Field>
        <Field label="Descripción">
          <input
            name="description"
            type="text"
            defaultValue={item.description ?? ''}
            autoComplete="off"
            className="rg-input"
            style={{ fontSize: 13 }}
            placeholder="Descripción (opcional)"
          />
        </Field>
        <Field label="Precio">
          <input
            name="price"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            // es-AR decimal comma so addItemSchema parses it back unchanged (12345.5 → "12345,5")
            defaultValue={item.price ? String(item.price).replace('.', ',') : ''}
            className="rg-input"
            style={{ fontSize: 13 }}
            placeholder={`Precio en ${currency} (opcional)`}
          />
        </Field>
        <Field label="Link al producto">
          <input
            name="url"
            type="url"
            inputMode="url"
            enterKeyHint="next"
            autoComplete="off"
            autoCapitalize="none"
            defaultValue={item.url ?? ''}
            className="rg-input"
            style={{ fontSize: 13 }}
            placeholder="Link al producto (opcional)"
          />
        </Field>
        <ItemImageField defaultValue={item.image_url} />
        <div>
          <div className="rg-mono" style={{ fontSize: 9, marginBottom: 6, color: 'var(--ink-muted)' }}>
            PRIORIDAD
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {PRIORITIES.map((p) => (
              <button
                key={p.value}
                type="button"
                aria-pressed={priority === p.value}
                onClick={() => setPriority(p.value)}
                className="rg-btn"
                style={{
                  flex: 1, padding: '6px', fontSize: 9,
                  background: priority === p.value ? 'var(--ink)' : 'var(--paper)',
                  color: priority === p.value ? 'var(--paper)' : 'var(--ink)',
                  border: '2px solid var(--ink)',
                  boxShadow: priority === p.value ? '2px 2px 0 0 var(--ink)' : 'none',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        {formError && <p role="alert" className="rg-error" style={{ margin: 0 }}>{formError}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <button
            type="button"
            onClick={onCancel}
            className="rg-btn rg-btn-ghost"
            style={{ flex: 1, padding: '10px', fontSize: 11 }}
          >
            CANCELAR
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rg-btn rg-btn-primary"
            style={{ flex: 1, padding: '10px', fontSize: 11, opacity: pending ? 0.6 : 1 }}
          >
            {pending ? '...' : 'GUARDAR'}
          </button>
        </div>
      </form>
    </div>
  )
}
