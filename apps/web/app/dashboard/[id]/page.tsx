import { redirect, notFound } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import ListScreen from './list-screen'

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ merged?: string }>
}

export default async function ListDetailPage({ params, searchParams }: Props) {
  const { id } = await params
  const merged = (await searchParams).merged === '1'
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: list } = await supabase
    .from('wishlists')
    // Every column: `paper` may not exist yet, and naming it would fail the whole query.
    .select('*, profiles!inner(username)')
    .eq('id', id)
    .eq('owner_id', user.id)
    .single()

  if (!list) notFound()
  if (list.is_default) redirect(merged ? '/dashboard?merged=1' : '/dashboard')

  return <ListScreen list={list} merged={merged} />
}
