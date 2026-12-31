import { NextRequest } from 'next/server'
import { unsubscribe } from '@/lib/mail-prefs'

// The "unsubscribe" button of Gmail and others (List-Unsubscribe-Post).
export async function POST(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const ok = await unsubscribe(searchParams.get('u') ?? '', searchParams.get('t') ?? '')
  return new Response(null, { status: ok ? 200 : 400 })
}
