// For search engines. regala.me answers with a redirect to www, and a canonical or a sitemap
// must name the final address. SITE_URL is the short one people share.
export const CANONICAL_URL = 'https://www.regala.me'

// A page that sets openGraph replaces the layout's whole object, so the common fields go in each one.
export const openGraph = (title: string, description: string) =>
  ({ title, description, siteName: 'regala.me', locale: 'es_AR', type: 'website' }) as const

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://regala.me'

export const profilePath = (username: string) => `/${encodeURIComponent(username)}`

// A public "Mi lista" is what the person's own page shows, so it gets the short link. The rest keep theirs.
export function listPath(username: string, list: { slug: string; is_default?: boolean | null; privacy_level: string | null }): string {
  return list.is_default && list.privacy_level === 'public' ? profilePath(username) : `${profilePath(username)}/${list.slug}`
}
