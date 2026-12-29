'use client'

import { useState, useRef, useId } from 'react'
import { addItem } from '@/app/dashboard/actions'
import { formatPrice } from 'shared'
import { Field } from '@/components/Field'
import ItemImageField from './item-image-field'
import { useSettle } from '@/lib/use-settle'

const PRIORITIES = [
  { value: 1, label: 'OPCIONAL' },
  { value: 2, label: 'ME GUSTA' },
  { value: 3, label: 'ESENCIAL' },
]

type ExtractedProduct = {
  title?: string | null
  description?: string | null
  price?: number | null
  currency?: string | null
  image_url?: string | null
  url?: string | null
}

type Props = {
  listId: string
  currency: string
  // The list is empty: the form starts open and can't be dismissed, because it's the only thing to do here.
  first?: boolean
}

export default function AddItemForm({ listId, currency, first = false }: Props) {
  const [open,         setOpen]         = useState(first)
  const [priority,     setPriority]     = useState(1)
  const [pending,      setPending]      = useState(false)
  const [extractUrl,   setExtractUrl]   = useState('')
  const [extracting,   setExtracting]   = useState(false)
  const [extractError, setExtractError] = useState('')
  const [extracted,    setExtracted]    = useState<ExtractedProduct | null>(null)
  const [formError,    setFormError]    = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const settle = useSettle()
  const extractId = useId()

  const handleExtract = async (link = extractUrl) => {
    const productUrl = link.trim()
    if (!productUrl || extracting) return
    setExtracting(true)
    setExtractError('')
    setExtracted(null)
    try {
      const res = await fetch(`/api/extract-product?url=${encodeURIComponent(productUrl)}`)
      const data = await res.json()
      if (!res.ok) { setExtractError(data.error ?? 'Error al extraer'); return }
      const anyData = data.title || data.description || data.price || data.image_url
      if (!anyData) {
        setExtractError('No pudimos leer ese link. Completalo a mano, es un toque.')
        return
      }
      setExtracted(data)
      if (formRef.current) {
        const form = formRef.current
        const set = (name: string, value: string) => {
          const el = form.elements.namedItem(name) as HTMLInputElement | null
          if (!el) return
          el.value = value
          // Restart the yellow flash so a second extraction is visible too.
          el.classList.remove('is-filled')
          void el.offsetWidth
          el.classList.add('is-filled')
        }
        if (data.title)       set('title', data.title)
        if (data.description) set('description', data.description.slice(0, 200))
        // A price in another currency would be read as the list's: better to leave it for the owner.
        if (data.price && !foreignCurrency(data)) set('price', String(Math.round(data.price)))
        if (data.image_url)   set('image_url', data.image_url)
        set('url', productUrl)
      }
    } catch {
      setExtractError('No se pudo conectar')
    } finally {
      setExtracting(false)
    }
  }

  const foreignCurrency = (p: ExtractedProduct) => (p.currency && p.currency !== currency ? p.currency : null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    fd.set('priority', String(priority))
    setFormError('')
    setPending(true)
    try {
      const res = await addItem(listId, fd)
      // Keep the form open with the typed values if the server rejected the item.
      if (res?.error) { setFormError(res.error); return }
      formRef.current?.reset()
      setPriority(1)
      setExtractUrl('')
      setExtracted(null)
      setExtractError('')
      setOpen(false)
      settle()
    } catch {
      setFormError('No se pudo conectar. Probá de nuevo.')
    } finally {
      setPending(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rg-btn rg-btn-ghost"
        style={{ width: '100%', padding: '16px', fontSize: 12, border: '2px dashed var(--ink)' }}
      >
        + AGREGAR REGALO
      </button>
    )
  }

  return (
    <div className="rg-card" style={{ padding: 22 }}>
      {first ? (
        <h2 className="rg-display" style={{ fontSize: 28, margin: '0 0 18px' }}>
          CARGÁ EL <span className="rg-em">PRIMERO.</span>
        </h2>
      ) : (
        <div className="rg-mono" style={{ fontSize: 10, marginBottom: 18 }}>NUEVO REGALO</div>
      )}

      {/* URL extractor */}
      <div className="rg-card-yellow" style={{ padding: 16, marginBottom: 20 }}>
        <div className="rg-mono" style={{ fontSize: 9, marginBottom: 10, color: 'rgba(15,15,15,0.7)' }}>
          🔗 PEGÁ EL LINK → LO LLENAMOS AUTOMÁTICAMENTE
        </div>
        <label htmlFor={extractId} className="sr-only">Link del producto para extraer datos</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            id={extractId}
            type="url"
            inputMode="url"
            enterKeyHint="go"
            autoComplete="off"
            autoCapitalize="none"
            value={extractUrl}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setExtractUrl(e.target.value)}
            // Pasting a link is the whole request: read it without asking for another tap.
            onPaste={(e) => {
              const pasted = e.clipboardData.getData('text').trim()
              if (!/^https?:\/\/\S+$/i.test(pasted)) return
              e.preventDefault()
              setExtractUrl(pasted)
              handleExtract(pasted)
            }}
            placeholder="https://www.mercadolibre.com.ar/..."
            className="rg-input"
            style={{ fontSize: 12, padding: '8px 12px' }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleExtract() } }}
          />
          <button
            type="button"
            onClick={() => handleExtract()}
            disabled={extracting || !extractUrl.trim()}
            className="rg-btn rg-btn-primary"
            style={{ padding: '8px 14px', fontSize: 11, whiteSpace: 'nowrap', opacity: (extracting || !extractUrl.trim()) ? 0.4 : 1 }}
          >
            {extracting ? 'LEYENDO…' : 'EXTRAER'}
          </button>
        </div>
        {extractError && (
          <p role="alert" className="rg-error" style={{ fontSize: 11, margin: '8px 0 0' }}>
            {extractError}
          </p>
        )}
        {extracted && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
            {/^https?:\/\//i.test(extracted.image_url ?? '') && (
              <img
                src={extracted.image_url!}
                alt=""
                style={{ width: 48, height: 48, objectFit: 'cover', border: '2px solid var(--ink)', flexShrink: 0 }}
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
            )}
            <p role="status" className="rg-mono" style={{ fontSize: 9, color: 'var(--ink)', margin: 0 }}>
              {foreignCurrency(extracted) && extracted.price
                ? `✓ LISTO. EL PRECIO ESTÁ EN ${extracted.currency} (${formatPrice(extracted.price, extracted.currency!)}): CARGALO EN ${currency}.`
                : '✓ LISTO. REVISÁ Y AJUSTÁ SI HACE FALTA.'}
            </p>
          </div>
        )}
      </div>

      {/* Manual form */}
      <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Nombre del regalo">
          <input
            name="title"
            type="text"
            required
            autoComplete="off"
            autoCapitalize="sentences"
            placeholder="Nombre del regalo *"
            className="rg-input"
            style={{ fontSize: 13 }}
          />
        </Field>
        <Field label="Descripción">
          <input
            name="description"
            type="text"
            autoComplete="off"
            placeholder="Descripción breve (opcional)"
            className="rg-input"
            style={{ fontSize: 13 }}
          />
        </Field>
        <Field label="Precio">
          <input
            name="price"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder={`Precio en ${currency} (ej: 66500)`}
            className="rg-input"
            style={{ fontSize: 13 }}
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
            placeholder="Link al producto (opcional)"
            className="rg-input"
            style={{ fontSize: 13 }}
          />
        </Field>
        <ItemImageField />
        {formError && <p role="alert" className="rg-error" style={{ margin: 0 }}>{formError}</p>}

        <div>
          <div className="rg-mono" style={{ fontSize: 9, marginBottom: 8, color: 'var(--ink-muted)' }}>PRIORIDAD</div>
          <div style={{ display: 'flex', gap: 8 }}>
            {PRIORITIES.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPriority(p.value)}
                className="rg-btn"
                style={{
                  flex: 1, padding: '8px', fontSize: 10,
                  background: priority === p.value ? 'var(--ink)' : 'var(--paper)',
                  color: priority === p.value ? 'var(--paper)' : 'var(--ink)',
                  border: '2px solid var(--ink)',
                  boxShadow: priority === p.value ? 'var(--shadow-sm)' : 'none',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
          {!first && <button
            type="button"
            onClick={() => { setOpen(false); setExtractUrl(''); setExtracted(null); setExtractError('') }}
            className="rg-btn rg-btn-ghost"
            style={{ flex: 1, padding: '12px', fontSize: 12 }}
          >
            CANCELAR
          </button>}
          <button
            type="submit"
            disabled={pending}
            className="rg-btn rg-btn-primary"
            style={{ flex: 1, padding: '12px', fontSize: 12, opacity: pending ? 0.6 : 1 }}
          >
            {pending ? '...' : 'AGREGAR REGALO'}
          </button>
        </div>
      </form>
    </div>
  )
}
