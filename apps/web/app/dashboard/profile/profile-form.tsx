'use client'

import { useRef, useState } from 'react'
import { updateProfile } from '@/app/dashboard/actions'
import Face from '@/components/Face'
import { Field } from '@/components/Field'
import { Toast } from '@/components/Toast'
import InterestChips from '@/components/InterestChips'
import { parseInterests } from '@/lib/ideas'
import { useFormAction } from '@/lib/use-form-action'

type Profile = {
  username: string | null
  display_name: string | null
  bio: string | null
  birthday: string | null
  avatar_url: string | null
  instagram: string | null
  phone: string | null
  interests?: string[]
  birthday_mails: boolean
}

export default function ProfileForm({ profile, email }: { profile: Profile | null; email: string }) {
  const { state, form, pending } = useFormAction(updateProfile)
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? '')
  const [interests, setInterests] = useState(() => parseInterests(profile?.interests))
  const [uploading, setUploading] = useState(false)
  const [uploadErr, setUploadErr] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setUploadErr('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res  = await fetch('/api/upload-avatar', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) { setUploadErr(data.error ?? 'Error al subir'); return }
      setAvatarUrl(data.url)
    } catch {
      setUploadErr('No se pudo subir la imagen.')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <form {...form} className="stack">
      {/* Hidden field so the form always submits the latest avatar URL */}
      <input type="hidden" name="avatar_url" value={avatarUrl} />

      <div className="row">
        <Face big name={profile?.display_name ?? profile?.username ?? '?'} src={avatarUrl} />
        <div className="flex flex-wrap gap-x-4">
          <button type="button" className="text-btn" disabled={uploading} onClick={() => fileRef.current?.click()}>
            {uploading ? 'Subiendo…' : avatarUrl ? 'Cambiar foto' : 'Subir una foto'}
          </button>
          {avatarUrl && !uploading && <button type="button" className="text-btn" onClick={() => setAvatarUrl('')}>Sacar foto</button>}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileChange} hidden />
      </div>
      {uploadErr && <p role="alert" className="error" style={{ margin: 0 }}>{uploadErr}</p>}

      <Field label="Nombre">
        <input name="display_name" className="input" maxLength={80} autoComplete="name" autoCapitalize="words" defaultValue={profile?.display_name ?? ''} />
      </Field>
      <div>
        <label htmlFor="profile-username" className="label">Tu dirección</label>
        <div className="prefix">
          <span>regala.me/</span>
          <input id="profile-username" name="username" className="input" maxLength={30} autoComplete="username" autoCapitalize="none"
            autoCorrect="off" spellCheck={false} aria-describedby="profile-username-hint" defaultValue={profile?.username ?? ''} />
        </div>
        <p id="profile-username-hint" className="hint">Si la cambiás, los links que ya pasaste dejan de andar.</p>
      </div>
      <Field label="Cumpleaños" hint="En tu perfil se ven el día y el mes, no el año.">
        <input name="birthday" type="date" className="input" autoComplete="bday" defaultValue={profile?.birthday ?? ''} />
      </Field>
      <Field label="Algo sobre vos">
        <textarea name="bio" className="input" maxLength={160} autoComplete="off" defaultValue={profile?.bio ?? ''} />
      </Field>
      <div>
        <span className="label">Qué te gusta</span>
        <InterestChips label="Qué te gusta" value={interests} onChange={setInterests} />
        {interests.map(id => <input key={id} type="hidden" name="interests" value={id} />)}
        <p className="hint">Lo ve quien entra a tu lista, para darse una idea.</p>
      </div>
      <Field label="Instagram">
        <input name="instagram" className="input" maxLength={100} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          placeholder="@" defaultValue={profile?.instagram ? `@${profile.instagram}` : ''} />
      </Field>
      <Field label="Mail" hint="Si lo cambiás, te mandamos un mail para confirmar el nuevo.">
        <input name="email" type="email" className="input" required maxLength={254} autoComplete="email" inputMode="email" autoCapitalize="none" defaultValue={email} />
      </Field>
      <Field label="Teléfono" hint="No se muestra en tu perfil.">
        <input name="phone" type="tel" className="input" maxLength={25} autoComplete="tel" defaultValue={profile?.phone ?? ''} />
      </Field>

      <label className="option" style={{ padding: 0 }}>
        <input type="checkbox" name="birthday_mails" defaultChecked={profile?.birthday_mails ?? true} />
        <span><strong>Avisarme por mail cuando cumple un amigo</strong></span>
      </label>

      {/* Errors stay inline above the button; the success confirmation is a toast. */}
      {state?.error && <p role="alert" className="error" style={{ margin: 0 }}>{state.error}</p>}
      <Toast message={state?.notice} token={state} />
      <button type="submit" className="btn is-wide" disabled={pending || uploading}>{pending ? 'Guardando…' : 'Guardar'}</button>
    </form>
  )
}
