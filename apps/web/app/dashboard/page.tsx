import Link from 'next/link'
import { redirect } from 'next/navigation'
import { occasionDay } from 'shared'
import { createServerSupabase } from '@/lib/supabase/server'
import ListTile from '@/components/ListTile'

export default async function DashboardPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data } = await supabase
    .from('wishlists')
    // Every column: `paper` may not exist yet, and naming it would fail the whole query.
    .select('*, items(id)')
    .eq('owner_id', user.id)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false })
  const lists = data ?? []

  // Surprise lists never query claims, so the owner can't learn what was claimed from the payload either.
  const itemIds = lists.filter(l => !l.is_surprise).flatMap(l => (l.items ?? []).map((i: { id: string }) => i.id))
  const { data: claims } = itemIds.length
    ? await supabase.from('claims').select('item_id, is_group_gift').in('item_id', itemIds)
    : { data: [] }
  // Shared-gift pledges don't mark an item as claimed.
  const taken = new Set((claims ?? []).filter(c => !c.is_group_gift).map(c => c.item_id))

  const note = (list: (typeof lists)[number]) => {
    const items = (list.items ?? []) as { id: string }[]
    const wrapped = items.filter(i => taken.has(i.id)).length
    return [
      occasionDay(list),
      items.length === 0 ? 'Todavía vacía' : `${items.length} ${items.length === 1 ? 'regalo' : 'regalos'}${wrapped ? `, ${wrapped} ya ${wrapped === 1 ? 'elegido' : 'elegidos'}` : ''}`,
    ].filter(Boolean).join('. ')
  }

  return (
    <>
      <div className="head">
        <h1 className="t-title">Mis listas</h1>
        {lists.length > 0 && <Link href="/dashboard/new" className="btn">Hacer otra lista</Link>}
      </div>

      {lists.length === 0 ? (
        <div className="empty">
          <p className="t-lead mb-6">Para tu cumple, un casamiento o porque sí. Pegás links de lo que querés y pasás la lista.</p>
          <Link href="/dashboard/new" className="btn">Hacer mi primera lista</Link>
        </div>
      ) : (
        <div className="tiles">
          {lists.map(list => <ListTile key={list.id} href={`/dashboard/${list.id}`} list={list} note={note(list)} />)}
        </div>
      )}

      <p className="section muted flex flex-wrap gap-x-6">
        <Link href="/dashboard/amigo" className="text-btn inline-flex items-center text-ink">Sortear un amigo invisible</Link>
        {lists.length > 1 && <Link href="/dashboard/merge" className="text-btn inline-flex items-center text-ink">Juntar dos listas</Link>}
      </p>
    </>
  )
}
