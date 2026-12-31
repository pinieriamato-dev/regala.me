import type { MetadataRoute } from 'next'
import { CANONICAL_URL } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard', '/auth', '/api'],
      },
    ],
    sitemap: `${CANONICAL_URL}/sitemap.xml`,
  }
}
