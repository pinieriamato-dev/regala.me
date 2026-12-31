import { createServerSupabase } from '@/lib/supabase/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { signOut } from '@/app/auth/actions'
import ShareActions from '@/components/ShareActions'
import ProfileForm from './profile-form'

export default async function ProfilePage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const { data: contact } = await supabase
    .from('profile_contacts')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  const url = profile?.username
    ? `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://regala.me'}/${encodeURIComponent(profile.username)}`
    : null

  return (
    <div className="mx-auto" style={{ maxWidth: 460 }}>
      <h1 className="t-title mb-7">Mi perfil</h1>
      <ProfileForm profile={profile ? { ...profile, phone: contact?.phone ?? null, birthday_mails: contact?.birthday_mails ?? true } : null} email={user.email ?? ''} />
      {url && (
        <section className="section">
          <h2 className="t-sub mb-1">Tu link</h2>
          <p className="mb-4 muted">Muestra tu lista y las que hiciste aparte, si las puede abrir cualquiera.</p>
          <ShareActions url={url} label="Link de tu perfil" title="Mi lista de regalos" message="Hola, acá está mi lista de regalos:" />
        </section>
      )}
      <form action={signOut} className="section text-center">
        <button type="submit" className="text-btn">Cerrar sesión</button>
        <p className="mt-2 muted"><Link href="/privacidad" className="link">Privacidad</Link></p>
      </form>
    </div>
  )
}
