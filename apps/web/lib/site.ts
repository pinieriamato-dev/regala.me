export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://regala.me'

export const profilePath = (username: string) => `/${encodeURIComponent(username)}`

// A public "Mi lista" is what the person's own page shows, so it gets the short link. The rest keep theirs.
export function listPath(username: string, list: { slug: string; is_default?: boolean | null; privacy_level: string | null }): string {
  return list.is_default && list.privacy_level === 'public' ? profilePath(username) : `${profilePath(username)}/${list.slug}`
}
