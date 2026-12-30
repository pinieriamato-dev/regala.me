import { ImageResponse } from 'next/og'
import { createServerSupabase } from '@/lib/supabase/server'
import { decodeParam } from '@/lib/params'
import { paperFor, publicTitle } from 'shared'
import { paperSheet, ribbonColour } from '@/lib/paper-art'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

type Props = { params: Promise<{ username: string; slug: string }> }

// Satori can't read WOFF2, so ask Google Fonts for WOFF by sending an old browser UA.
const FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=Gabarito:wght@700'
const OLD_BROWSER_UA = 'Mozilla/5.0 (Windows NT 6.1; rv:9.0) Gecko/20100101 Firefox/9.0'

let fontPromise: Promise<ArrayBuffer | null> | undefined

function loadFont() {
  fontPromise ??= (async () => {
    try {
      const css = await (await fetch(FONT_CSS_URL, { headers: { 'User-Agent': OLD_BROWSER_UA } })).text()
      const fontUrl = css.match(/src: url\((.+?)\)/)?.[1]
      if (!fontUrl) return null
      return await (await fetch(fontUrl)).arrayBuffer()
    } catch {
      return null
    }
  })()
  return fontPromise
}

function titleSize(title: string) {
  if (title.length <= 12) return 116
  if (title.length <= 20) return 100
  if (title.length <= 32) return 88
  return 64
}

export default async function OGImage({ params }: Props) {
  const { username: rawUsername, slug } = await params
  const username = decodeParam(rawUsername)
  const supabase = await createServerSupabase()

  const { data: list } = await supabase
    .from('wishlists')
    .select('*, profiles!inner(username, display_name)')
    .eq('slug', slug)
    .eq('profiles.username', username)
    .in('privacy_level', ['public', 'link_only'])
    .single()

  const { count } = list
    ? await supabase.from('items').select('id', { count: 'exact', head: true }).eq('wishlist_id', list.id)
    : { count: 0 }

  const font = await loadFont()

  const owner = (list?.profiles as { display_name?: string } | null)?.display_name ?? null
  const named = publicTitle(list?.title ?? 'Lista de regalos', owner)
  const title = named.showsOwner || !owner ? named.title : `${named.title}, de ${owner}`
  const paper = paperFor(list ?? {})
  // The guest page counts what is left. A preview is cached by chat apps, so it only says how many there are.
  const gifts = count ? `${count} ${count === 1 ? 'regalo' : 'regalos'}` : 'Lista de regalos'

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', alignItems: 'center', justifyContent: 'center', fontFamily: 'Gabarito' }}>
        <img alt="" src={paperSheet(paper, 1200, 630, 1.75)} width={1200} height={630} style={{ position: 'absolute', top: 0, left: 0 }} />
        <div style={{ display: 'flex', position: 'absolute', top: 0, left: 576, width: 48, height: 630, background: ribbonColour(paper) }} />
        <div style={{ display: 'flex', position: 'absolute', top: 291, left: 0, width: 1200, height: 48, background: ribbonColour(paper) }} />
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
          maxWidth: 960, padding: '44px 64px 48px', borderRadius: 36, background: '#fff', color: '#1B1722',
        }}>
          <div style={{ display: 'flex', fontSize: titleSize(title), lineHeight: 1, letterSpacing: -3, textAlign: 'center' }}>{title}</div>
          <div style={{ display: 'flex', marginTop: 24, fontSize: 38, color: '#5E586B' }}>{`${gifts} en regala.me`}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: 'Gabarito', data: font, weight: 700, style: 'normal' }] : undefined,
    }
  )
}
