import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'regala.me — Tu lista de regalos, sin dramas.',
    short_name: 'regala.me',
    description: 'Compartí una lista, tus amigos eligen lo que traen, nadie llega con la misma cosa.',
    start_url: '/dashboard',
    // Android shows the installed app when sharing a product from a store. The dashboard reads the link.
    share_target: { action: '/dashboard', method: 'GET', enctype: 'application/x-www-form-urlencoded', params: { title: 'titulo', text: 'texto', url: 'link' } },
    scope: '/',
    display: 'standalone',
    background_color: '#FFFFFF',
    theme_color: '#FFFFFF',
    lang: 'es',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
