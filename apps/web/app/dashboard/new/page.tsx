'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CURRENCIES, OCCASIONS, paperForOccasion, type OccasionId, type PaperId } from 'shared'
import { createWishlist, type CreateWishlistResult } from '@/app/dashboard/actions'
import { Field } from '@/components/Field'
import PaperPicker from '@/components/PaperPicker'
import PrivacyFields from '@/components/PrivacyFields'
import { useFormAction } from '@/lib/use-form-action'

export default function NewListPage() {
  const router = useRouter()
  const { state, send, form, pending } = useFormAction<CreateWishlistResult>(createWishlist)
  const [title, setTitle] = useState('')
  const [occasion, setOccasion] = useState<OccasionId | ''>('')
  // Follows the occasion until the person picks one.
  const [picked, setPicked] = useState<PaperId | null>(null)
  const paper = picked ?? paperForOccasion(occasion)
  // Repeated taps queue one createWishlist call each (duplicate lists), and the
  // button re-enables between the action resolving and the redirect landing.
  const submitted = useRef(false)
  const busy = pending || (!!state && 'redirectTo' in state)

  useEffect(() => {
    if (state && 'redirectTo' in state) router.push(state.redirectTo)
    else if (state && 'error' in state) submitted.current = false
  }, [state, router])

  return (
    <div className="new-list">
      <div className="tile-photo new-list-cover">
        <span className={`wrapped paper p-${paper}`}><span className="tag is-title">{title.trim() || 'Tu lista'}</span></span>
      </div>
      <div>
        <h1 className="t-title">Una lista aparte</h1>
        <p className="t-lead mt-3 mb-7">Para una ocasión, con su propio link. Tu lista de siempre queda como está.</p>
        <form
          {...form}
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (submitted.current) return
            submitted.current = true
            const fd = new FormData(e.currentTarget)
            fd.set('occasion', occasion)
            fd.set('paper', paper)
            send(fd)
          }}
        >
          <Field label="Cómo se llama">
            <input name="title" className="input" required maxLength={120} autoComplete="off" autoCapitalize="sentences" enterKeyHint="next"
              placeholder="Mi cumple" value={title} onChange={e => setTitle(e.target.value)} />
          </Field>

          <div role="group" aria-labelledby="occasion-label">
            <span id="occasion-label" className="label">Para qué es</span>
            <div className="chips">
              {OCCASIONS.map(o => (
                <button key={o.id} type="button" className="chip" aria-pressed={occasion === o.id}
                  onClick={() => setOccasion(occasion === o.id ? '' : o.id as OccasionId)}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <Field label="Fecha, si tiene">
            <input name="occasion_date" type="date" className="input" autoComplete="off" />
          </Field>

          <div>
            <span className="label">Papel</span>
            <PaperPicker value={paper} onChange={setPicked} />
          </div>

          <details className="more">
            <summary>Quién la ve, sorpresa y moneda</summary>
            <div className="stack pt-3">
              <div><PrivacyFields /></div>
              <Field label="Moneda">
                <select name="currency" className="input" defaultValue="ARS">
                  {CURRENCIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </Field>
            </div>
          </details>

          {state && 'error' in state && <p role="alert" className="error" style={{ margin: 0 }}>{state.error}</p>}
          <button type="submit" className="btn is-wide" disabled={busy}>{busy ? 'Creando…' : 'Crear lista'}</button>
        </form>
      </div>
    </div>
  )
}
