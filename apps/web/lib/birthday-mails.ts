import { createHash } from 'node:crypto'
import { formatDay } from 'shared'
import { capture, captureError } from '@/lib/posthog'
import { adminClient, unsubscribeQuery } from '@/lib/mail-prefs'
import { profilePath, SITE_URL } from '@/lib/site'

const FROM = 'regala.me <no-reply@app.regala.me>'
// Resend's free plan sends 100 a day. Whoever is left goes out the next day: there are 10 to do it.
const MAX_PER_RUN = 80

type Due = { recipient_id: string; friend_id: string; friend_name: string; friend_username: string; birthday: string }

const HTML: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escape = (value: string) => value.replace(/[&<>"']/g, c => HTML[c])
const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ')

function mail(friends: Due[], stopUrl: string) {
  const day = (f: Due) => formatDay(f.birthday)
  const link = (f: Due) => `${SITE_URL}${profilePath(f.friend_username)}`
  const [first] = friends
  const subject = friends.length === 1 ? `${oneLine(first.friend_name)} cumple el ${day(first)}` : `Se vienen ${friends.length} cumpleaños`
  const text = [
    ...friends.map(f => `${f.friend_name} cumple el ${day(f)}. Su lista: ${link(f)}`),
    `Para no recibir más estos avisos: ${stopUrl}`,
  ].join('\n\n')
  const html = `<div style="font-family:Arial,sans-serif;font-size:17px;line-height:1.45;color:#1B1722;max-width:480px">${friends.map(f => `
    <p style="margin:0 0 14px"><strong>${escape(f.friend_name)}</strong> cumple el ${day(f)}.</p>
    <p style="margin:0 0 30px"><a href="${escape(link(f))}" style="display:inline-block;padding:14px 22px;border-radius:14px;background:#1B1722;color:#fff;text-decoration:none;font-weight:bold">Ver su lista</a></p>`).join('')}
    <p style="margin:0;font-size:14px;color:#5E586B">Te llega porque son amigos en regala.me. <a href="${escape(stopUrl)}" style="color:#5E586B">No quiero más estos avisos</a></p></div>`
  return { subject, text, html }
}

// Tells people about their friends' birthdays, once each. Safe to run many times: every notice is written down
// before it's sent, and erased if the mail fails so the next run tries again.
export async function sendBirthdayMails(): Promise<number> {
  const admin = adminClient()
  const resendKey = process.env.RESEND_API_KEY
  if (!admin || !resendKey) return 0
  const { data, error } = await admin.rpc('birthday_mails_due')
  if (error) throw error

  const byPerson = new Map<string, Due[]>()
  for (const row of (data ?? []) as Due[]) byPerson.set(row.recipient_id, [...(byPerson.get(row.recipient_id) ?? []), row])

  let sent = 0
  for (const [recipient, due] of [...byPerson].slice(0, MAX_PER_RUN)) {
    const { data: marked, error: markError } = await admin
      .from('birthday_mails_sent')
      .upsert(due.map(d => ({ recipient_id: recipient, friend_id: d.friend_id, birthday: d.birthday })), { ignoreDuplicates: true, onConflict: 'recipient_id,friend_id,birthday' })
      .select('friend_id')
    if (markError) throw markError
    const mine = new Set((marked ?? []).map(m => m.friend_id))
    const friends = due.filter(d => mine.has(d.friend_id))
    if (friends.length === 0) continue

    let blocked = true
    try {
      const { data: account } = await admin.auth.admin.getUserById(recipient)
      const to = account.user?.email
      if (!to) continue
      const query = unsubscribeQuery(recipient)
      const res = await fetch(`${process.env.RESEND_URL ?? 'https://api.resend.com'}/emails`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json',
          // A retry after a lost answer doesn't send it twice.
          'Idempotency-Key': createHash('sha256').update(recipient + JSON.stringify(friends)).digest('hex') },
        body: JSON.stringify({
          from: FROM, to: [to], ...mail(friends, `${SITE_URL}/baja?${query}`),
          headers: { 'List-Unsubscribe': `<${SITE_URL}/api/baja?${query}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
        }),
        signal: AbortSignal.timeout(8000),
      })
      // One bad address doesn't stop the rest; a rejected key or a spent quota does.
      blocked = [401, 403, 429].includes(res.status) || res.status >= 500
      if (!res.ok) throw new Error(`Resend ${res.status}`)
      sent++
    } catch (err) {
      for (const f of friends) {
        await admin.from('birthday_mails_sent').delete().match({ recipient_id: recipient, friend_id: f.friend_id, birthday: f.birthday })
      }
      await captureError(err as Error, { where: 'birthday-mails' })
      if (blocked) break
    }
  }
  if (sent > 0) await capture({ event: 'birthday_mails_sent', distinctId: 'app', props: { count: sent, $process_person_profile: false } })
  return sent
}
