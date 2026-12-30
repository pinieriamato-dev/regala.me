'use client'

import { useEffect, useRef, useState } from 'react'
import { secureUrl } from 'shared'

// The gift's photo, or its name when there is none ("una torta de chocolate"). Fills its (relative) parent.
export default function GiftPhoto({ src, name, eager = false }: { src: string | null | undefined; name: string; eager?: boolean }) {
  const usable = !!src && (/^https?:\/\//i.test(src) || src.startsWith('/ejemplo/'))
  const [broken, setBroken] = useState(false)
  // Square-ish photos fill the tile. Tall or wide ones keep their edges.
  const [cover, setCover] = useState(false)
  const ref = useRef<HTMLImageElement>(null)

  const measure = (img: HTMLImageElement) => {
    const ratio = img.naturalWidth / img.naturalHeight
    setCover(ratio > 0.8 && ratio < 1.25)
  }

  useEffect(() => {
    setBroken(false)
  }, [src])

  // The image can finish or fail before React attaches its handlers.
  useEffect(() => {
    const img = ref.current
    if (!img?.complete) return
    if (img.naturalWidth) measure(img)
    else setBroken(true)
  }, [src])

  if (!usable || broken) return <span className="photo-words">{name}</span>
  return (
    <img
      ref={ref}
      src={src.startsWith('/') ? src : secureUrl(src)}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={cover ? 'photo is-cover' : 'photo'}
      onLoad={(e) => measure(e.currentTarget)}
      onError={() => setBroken(true)}
    />
  )
}
