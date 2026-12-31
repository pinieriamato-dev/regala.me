import { createServerSupabase } from '@/lib/supabase/server'
import { trackSignIn } from '@/lib/analytics'
import { NextRequest, NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const token_hash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const code = searchParams.get('code')
  const rawNext = searchParams.get('next') ?? '/dashboard'
  let next = '/dashboard'
  try {
    const candidate = new URL(rawNext, origin)
    if (candidate.origin === origin) next = candidate.pathname + candidate.search
  } catch {
    // malformed — fall back to /dashboard
  }

  const supabase = await createServerSupabase()

  if (token_hash && type) {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash, type })
    if (!error) {
      if (data.user) await trackSignIn(data.user)
      const destination = type === 'recovery' ? '/auth/reset-password' : next
      return NextResponse.redirect(`${origin}${destination}`)
    }
  }

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      if (data.user) await trackSignIn(data.user)
      return NextResponse.redirect(`${origin}${next}`)
    }
    // PKCE links only complete in the browser that started the flow. Opened on
    // another device (or in the mail app's browser) the verifier cookie is
    // missing — but for signups Supabase has already confirmed the email.
    const hasVerifier = request.cookies.getAll().some(c => c.name.endsWith('-code-verifier'))
    if (!hasVerifier) {
      const reason = type === 'recovery' ? 'recovery_other_device' : 'other_device'
      return NextResponse.redirect(`${origin}/auth?error=${reason}`)
    }
  }

  return NextResponse.redirect(`${origin}/auth?error=confirmation_failed`)
}
