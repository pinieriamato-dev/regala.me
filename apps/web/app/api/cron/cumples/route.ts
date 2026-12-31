import { NextRequest } from 'next/server'
import { sendBirthdayMails } from '@/lib/birthday-mails'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Called once a day by Vercel (vercel.json). With CRON_SECRET set, only Vercel can call it. Without it a stranger could,
// and the worst they'd get is the same mails a bit earlier: nobody is told twice, and only in the hours of the cron.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (secret) {
    if (request.headers.get('authorization') !== `Bearer ${secret}`) return new Response(null, { status: 401 })
  } else if (![13, 14].includes(new Date().getUTCHours())) {
    return new Response(null, { status: 204 })
  }
  return Response.json({ sent: await sendBirthdayMails() })
}
