export type OccasionId =
  | 'birthday'
  | 'baby_shower'
  | 'wedding'
  | 'quinceañera'
  | 'graduation'
  | 'other'

export type Currency = 'ARS' | 'BRL' | 'MXN' | 'CLP' | 'COP' | 'UYU' | 'PEN' | 'USD'

export type Priority = 1 | 2 | 3

export interface Profile {
  id: string
  username: string
  display_name: string | null
  bio: string | null
  birthday: string | null
  avatar_url: string | null
  created_at: string
}

export interface Wishlist {
  id: string
  owner_id: string
  title: string
  slug: string
  occasion: OccasionId | null
  occasion_date: string | null
  recipient_name: string | null
  is_surprise: boolean
  currency: Currency
  privacy_level: 'public' | 'link_only' | 'private' | 'friends'
  is_premium: boolean
  cover_url: string | null
  is_default: boolean
  // Wrapping paper id (supabase/migrations/20261230120000_wishlist_paper.sql). Absent until that migration runs.
  paper?: string | null
  created_at: string
}

export interface Item {
  id: string
  wishlist_id: string
  title: string
  description: string | null
  price: number | null
  image_url: string | null
  url: string | null
  priority: Priority
  sort_order: number
  // Today's store price (supabase/migrations/20261229120000_item_live_price.sql). Absent until that migration runs.
  live_price?: number | null
  live_price_at?: string | null
  live_price_checked_at?: string | null
  // The owner opened it after the day (supabase/migrations/20270101121000_open_gifts.sql): it's no longer on the list.
  opened_at?: string | null
  created_at: string
}

export interface Claim {
  id: string
  item_id: string
  claimer_name: string
  claimer_phone: string | null
  is_group_gift: boolean
  contribution_amount: number | null
  created_at: string
}
