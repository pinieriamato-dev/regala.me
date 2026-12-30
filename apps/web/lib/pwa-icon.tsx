import { ImageResponse } from 'next/og'
import { paperSheet } from '@/lib/paper-art'

// App icon: a wrapped gift seen from above. Drawn on request, so no binary asset lives in the repo.
export function pwaIcon(size: number) {
  const ribbon = Math.round(size * 0.13)
  const middle = Math.round((size - ribbon) / 2)
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: 'flex', position: 'relative' }}>
        <img alt="" src={paperSheet('flores', size, size, size / 150)} width={size} height={size} style={{ position: 'absolute', top: 0, left: 0 }} />
        <div style={{ display: 'flex', position: 'absolute', top: 0, left: middle, width: ribbon, height: size, background: '#fff' }} />
        <div style={{ display: 'flex', position: 'absolute', top: middle, left: 0, width: size, height: ribbon, background: '#fff' }} />
      </div>
    ),
    { width: size, height: size }
  )
}
