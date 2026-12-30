import { createClient } from '@supabase/supabase-js'
import { paperFor } from 'shared'

type ClaimNotice = {
  listId: string
  itemTitle: string
  claimerName: string
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://regala.me'
const FROM = 'Regala.Me <no-reply@app.regala.me>'

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => HTML_ESCAPES[c])

// Emails the list owner when a gifter claims an item. Surprise lists are skipped: the owner must not learn who claimed.
// Best-effort: it does nothing until RESEND_API_KEY and SUPABASE_SERVICE_ROLE_KEY are set, and it never throws,
// so a failed email can't fail the claim.
export async function notifyOwnerOfClaim(notice: ClaimNotice): Promise<void> {
  const resendKey = process.env.RESEND_API_KEY
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!resendKey || !serviceKey) return

  try {
    // The list's owner and the owner's email live behind RLS / auth.users, so only the service role reads them here.
    const admin = createClient(process.env.SUPABASE_URL!, serviceKey, { auth: { persistSession: false } })
    const { data: list } = await admin
      .from('wishlists')
      // Every column: `paper` may not exist yet, and naming it would fail the whole query.
      .select('*')
      .eq('id', notice.listId)
      .single()
    if (!list || list.is_surprise) return

    const { data } = await admin.auth.admin.getUserById(list.owner_id)
    const to = data.user?.email
    if (!to) return

    const claimer = escapeHtml(notice.claimerName)
    const item = escapeHtml(notice.itemTitle)
    const listTitle = escapeHtml(list.title)
    const link = `${SITE_URL}/dashboard/${notice.listId}`

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to: [to],
        subject: `${notice.claimerName} te regala algo de tu lista`,
        html: `<div style="max-width:480px;margin:0 auto;font-family:Arial,sans-serif;font-size:17px;line-height:1.5;color:#1B1722">
<div style="height:72px;background:#EF4A3C url(${SITE_URL}/papel/${paperFor(list)}.svg);border-radius:14px"></div>
<h1 style="font-size:26px;line-height:1.2;margin:24px 0 12px">${claimer} te regala ${item}</h1>
<p style="margin:0 0 24px">Ya quedó envuelto en ${listTitle}, así nadie más lo repite.</p>
<a href="${link}" style="display:inline-block;padding:14px 22px;border-radius:14px;background:#1B1722;color:#ffffff;text-decoration:none;font-weight:bold">Ver mi lista</a>
</div>`,
      }),
    })
    if (!res.ok) console.error('Owner claim notice: Resend responded', res.status)
  } catch (err) {
    console.error('Owner claim notice failed', err)
  }
}
