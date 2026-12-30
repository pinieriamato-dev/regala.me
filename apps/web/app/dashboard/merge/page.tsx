import { createServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MergeForm, { type ListSummary } from './MergeForm'

export default async function MergePage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: lists } = await supabase
    .from('wishlists')
    .select('id, title, is_default, items(id)')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })

  if (!lists || lists.length < 2) redirect('/dashboard')

  return (
    <div className="mx-auto" style={{ maxWidth: 460 }}>
      <h1 className="t-title mb-7">Juntar dos listas</h1>
      <MergeForm lists={lists as ListSummary[]} />
    </div>
  )
}
