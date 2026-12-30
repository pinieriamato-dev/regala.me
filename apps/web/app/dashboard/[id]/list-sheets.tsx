'use client'

import { useState, useTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'
import { trackLinkClick } from '@/app/track-actions'
import { deleteWishlist, updatePrivacy, updateWishlist } from '@/app/dashboard/actions'
import ConfirmButton from '@/components/ConfirmButton'
import PrivacyFields from '@/components/PrivacyFields'
import ShareActions from '@/components/ShareActions'
import Sheet from '@/components/Sheet'
import { Field } from '@/components/Field'
import { NO_CONNECTION } from '@/lib/use-form-action'
import type { Privacy } from '@/lib/privacy'

export type ListInfo = {
  id: string
  title: string
  occasion_date: string | null
  is_surprise: boolean
  privacy: Privacy
  is_default: boolean
}

export function SettingsSheet({ list, onSaved, onClose }: { list: ListInfo; onSaved: () => void; onClose: () => void }) {
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setError('')
    startTransition(async () => {
      const res = await updateWishlist(list.id, fd).catch(() => ({ error: NO_CONNECTION }))
      if (res.error) { setError(res.error); return }
      onSaved()
    })
  }

  return (
    <Sheet label="Ajustes de la lista" onClose={onClose}>
      <h2 className="t-sub sheet-title">Ajustes de la lista</h2>
      <form onSubmit={submit} className="stack">
        <Field label="Nombre">
          <input name="title" className="input" required maxLength={120} autoComplete="off" autoCapitalize="sentences" defaultValue={list.title} />
        </Field>
        {/* The general list isn't for any day. */}
        {(!list.is_default || list.occasion_date) && (
          <Field label="Fecha">
            <input name="occasion_date" type="date" className="input" defaultValue={list.occasion_date?.slice(0, 10) ?? ''} />
          </Field>
        )}
        <div><PrivacyFields privacy={list.privacy} surprise={list.is_surprise} /></div>
        {error && <p role="alert" className="error" style={{ margin: 0 }}>{error}</p>}
        <button type="submit" className="btn is-wide" disabled={pending}>{pending ? 'Guardando…' : 'Guardar'}</button>
      </form>
      {!list.is_default && (
        <div className="mt-3 flex justify-center">
          <ConfirmButton label="Borrar la lista" confirmLabel="Borrarla" pending={pending}
            question="Se borra con todos sus regalos y el link deja de andar. No se puede recuperar."
            onConfirm={() => startTransition(async () => {
              try { await deleteWishlist(list.id) } catch (e) { unstable_rethrow(e); setError(NO_CONNECTION) }
            })} />
        </div>
      )}
    </Sheet>
  )
}

export function ShareSheet({ list, url, path, onSaved, onClose }: { list: ListInfo; url: string; path: string; onSaved: () => void; onClose: () => void }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState('')

  return (
    <Sheet label="Compartir mi lista" onClose={onClose}>
      <h2 className="t-sub sheet-title">{list.privacy === 'private' ? 'Por ahora solo la ves vos' : 'Pasá tu lista'}</h2>
      {list.privacy === 'private' ? (
        <>
          <p className="mb-5 muted">Para compartirla, tiene que poder abrirla quien reciba el link.</p>
          <button type="button" className="btn is-wide" disabled={pending}
            onClick={() => startTransition(async () => {
              try { await updatePrivacy(list.id, 'link_only'); onSaved() } catch { setError(NO_CONNECTION) }
            })}>
            {pending ? 'Abriendo…' : 'Que la vea quien tenga el link'}
          </button>
          {error && <p role="alert" className="error">{error}</p>}
        </>
      ) : (
        <>
          {list.privacy === 'friends' && <p className="mb-4 muted">Solo la abren tus amigos, entrando con su cuenta de regala.me.</p>}
          <ShareActions url={url} title={list.title} message="Hola, esta es mi lista de regalos. Elegí uno y queda envuelto para el resto:"
            onShare={() => { trackLinkClick('list_shared', list.id).catch(() => {}) }} />
          <p className="mt-3 text-center"><a href={path} target="_blank" rel="noopener noreferrer" className="text-btn inline-flex items-center">Ver cómo la ven</a></p>
        </>
      )}
    </Sheet>
  )
}
