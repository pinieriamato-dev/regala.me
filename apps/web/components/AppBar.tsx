import NavLinks from '@/components/NavLinks'
import TopBar from '@/components/TopBar'
import { createServerSupabase } from '@/lib/supabase/server'

// The header for anyone signed in. The dot on "Amigos" is the only notice of a friend request.
export default async function AppBar({ userId }: { userId: string | undefined }) {
  const supabase = await createServerSupabase()
  const { count } = userId
    ? await supabase.from('friendships').select('id', { count: 'exact', head: true }).eq('addressee_id', userId).eq('status', 'pending')
    : { count: 0 }
  return <TopBar logoHref="/dashboard"><NavLinks requests={count ?? 0} /></TopBar>
}
