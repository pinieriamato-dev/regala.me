import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { paperFor, sortGifts, type Item } from 'shared'
import { giftsToOpen } from '@/lib/open-gifts'
import { createServerSupabase } from '@/lib/supabase/server'
import OpenGifts from './open-gifts'

type Props = { params: Promise<{ id: string }> }

export default async function OpenGiftsPage({ params }: Props) {
  const { id } = await params
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: list } = await supabase.from('wishlists').select('*, items(*)').eq('id', id).eq('owner_id', user.id).single()
  if (!list) notFound()
  const back = list.is_default ? '/dashboard' : `/dashboard/${list.id}`
  const gifts = await giftsToOpen(supabase, list.id, sortGifts(list.items as Item[]))
  if (gifts.length === 0) redirect(back)

  return (
    <>
      <h1 className="t-title mb-7">Tus regalos</h1>
      <OpenGifts listId={list.id} gifts={gifts} paper={paperFor(list)} />
      <p className="mt-12"><Link href={back} className="text-btn inline-flex items-center">Volver a la lista</Link></p>
    </>
  )
}
