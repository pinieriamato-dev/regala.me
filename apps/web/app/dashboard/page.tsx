import Link from 'next/link'
import { redirect } from 'next/navigation'
import { occasionDay } from 'shared'
import { createServerSupabase } from '@/lib/supabase/server'
import ListTile from '@/components/ListTile'
import PageView from '@/components/PageView'
import ListScreen from './[id]/list-screen'

// Home: the person's one general list, open and ready to edit. Lists for an occasion are an extra below it.
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ merged?: string }> }) {
  const { merged } = await searchParams
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data } = await supabase
    .from('wishlists')
    // Every column: `paper` may not exist yet, and naming it would fail the whole query.
    .select('*, profiles!inner(username), items(id)')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })
  // A database trigger creates the default list with the account.
  const main = data?.find(l => l.is_default)
  const others = (data ?? []).filter(l => !l.is_default)

  const note = (list: (typeof others)[number]) => {
    const items = (list.items ?? []) as { id: string }[]
    return [
      occasionDay(list),
      items.length === 0 ? 'Todavía vacía' : `${items.length} ${items.length === 1 ? 'regalo' : 'regalos'}`,
    ].filter(Boolean).join('. ')
  }

  return (
    <>
      <PageView page="panel" />
      {main && <ListScreen list={main} merged={merged === '1'} />}

      <section className="mx-auto" style={{ maxWidth: 720, marginTop: main ? 72 : 0 }}>
        <h2 className="t-sub">Listas para una ocasión</h2>
        <p className="mt-2 mb-5 muted">Si un cumple o un casamiento necesita la suya, con su propio link.</p>
        {others.length > 0 && (
          <div className="tiles is-three mb-6">
            {others.map(list => <ListTile key={list.id} href={`/dashboard/${list.id}`} list={list} note={note(list)} />)}
          </div>
        )}
        <Link href="/dashboard/new" className="btn is-small is-quiet">Hacer una lista aparte</Link>
        <p className="mt-6 flex flex-wrap gap-x-6">
          <Link href="/dashboard/amigo" className="text-btn inline-flex items-center">Sortear un amigo invisible</Link>
          {others.length > 0 && <Link href="/dashboard/merge" className="text-btn inline-flex items-center">Juntar dos listas</Link>}
        </p>
      </section>
    </>
  )
}
