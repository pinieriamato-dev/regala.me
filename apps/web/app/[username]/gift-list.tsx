import { after } from 'next/server'
import { paperFor } from 'shared'
import PageView from '@/components/PageView'
import type { Gifts } from '@/lib/gifts'
import { refreshLivePrices } from '@/lib/live-prices'
import GifterItems from './[slug]/gifter-items'
import ClaimsRealtime from './[slug]/claims-realtime'

type Props = {
  list: { id: string; currency: string | null; paper?: string | null; occasion?: string | null }
  gifts: Gifts
  ownerName: string | null
  isOwner: boolean
  // The owner will be able to open the gifts once the day passes, and see who gave each one.
  opens: boolean
  signedIn: boolean
}

// The gifts of a list, ready to be chosen. Used by the list's own link and by the person's page.
export default function GiftList({ list, gifts: { items, taken, groups, canShare }, ownerName, isOwner, opens, signedIn }: Props) {
  const currency = list.currency ?? 'ARS'

  // After the response is sent: nobody waits for the stores.
  after(() => refreshLivePrices(items, currency))

  return (
    <>
      {!isOwner && <PageView page="lista" list={list.id} />}
      <ClaimsRealtime
        enabled={!isOwner}
        itemIds={items.map(i => i.id)}
        supabaseUrl={process.env.SUPABASE_URL!}
        supabaseKey={process.env.SUPABASE_PUBLISHABLE_KEY!}
      />
      <GifterItems
        items={items}
        // The owner gets no claim data at all, not just hidden UI.
        claimedIds={isOwner ? [] : taken}
        groups={isOwner ? {} : groups}
        currency={currency}
        paper={paperFor(list)}
        ownerName={ownerName ?? 'Quien armó la lista'}
        ownerView={isOwner}
        canShare={canShare}
        opens={opens}
        signedIn={signedIn}
      />
    </>
  )
}
