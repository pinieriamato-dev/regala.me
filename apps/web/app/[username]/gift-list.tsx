import { after } from 'next/server'
import { paperFor } from 'shared'
import { trackEvent } from '@/lib/analytics'
import type { Gifts } from '@/lib/gifts'
import { refreshLivePrices } from '@/lib/live-prices'
import GifterItems from './[slug]/gifter-items'
import ClaimsRealtime from './[slug]/claims-realtime'

type Props = {
  list: { id: string; currency: string | null; is_surprise: boolean | null; privacy_level: string; paper?: string | null; occasion?: string | null }
  gifts: Gifts
  ownerName: string | null
  isOwner: boolean
}

// The gifts of a list, ready to be chosen. Used by the list's own link and by the person's page.
export default function GiftList({ list, gifts: { items, claimedIds, raised }, ownerName, isOwner }: Props) {
  const surprise = !!list.is_surprise
  // The owner's surprise view gets no claim data at all, not just hidden UI.
  const hideClaims = surprise && isOwner
  const currency = list.currency ?? 'ARS'

  trackEvent('list_viewed', `list:${list.id}`, { privacy_level: list.privacy_level, is_surprise: surprise, item_count: items.length })

  // After the response is sent: nobody waits for the stores.
  after(() => refreshLivePrices(items, currency))

  return (
    <>
      <ClaimsRealtime
        enabled={!hideClaims}
        itemIds={items.map(i => i.id)}
        supabaseUrl={process.env.SUPABASE_URL!}
        supabaseKey={process.env.SUPABASE_PUBLISHABLE_KEY!}
      />
      <GifterItems
        items={items}
        claimedIds={hideClaims ? [] : claimedIds}
        currency={currency}
        paper={paperFor(list)}
        ownerName={ownerName ?? 'Quien armó la lista'}
        surprise={surprise}
        ownerView={isOwner}
        raised={raised}
        sharesOpen={!surprise}
      />
    </>
  )
}
