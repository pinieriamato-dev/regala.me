import AppBar from '@/components/AppBar'
import { createServerSupabase } from '@/lib/supabase/server'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  return (
    <>
      <AppBar userId={user?.id} />
      <main id="main" className="page">{children}</main>
    </>
  )
}
