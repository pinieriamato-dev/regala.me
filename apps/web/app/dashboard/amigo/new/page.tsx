import { createServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import NewGroupForm from './NewGroupForm'

export default async function NewAmigoGroupPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  return (
    <div className="mx-auto" style={{ maxWidth: 460 }}>
      <h1 className="t-title mb-7">Sorteo nuevo</h1>
      <NewGroupForm />
    </div>
  )
}
