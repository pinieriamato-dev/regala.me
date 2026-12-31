'use client'

import { useState } from 'react'
import InterestChips from '@/components/InterestChips'
import { ideasFor, SIZES, storeSearch, type InterestId, type SizeId } from '@/lib/ideas'

const FIRST = 24

export default function IdeaFinder({ initial }: { initial: InterestId[] }) {
  const [interests, setInterests] = useState(initial)
  const [size, setSize] = useState<SizeId | null>(null)
  const [all, setAll] = useState(false)
  const ideas = ideasFor(interests, size)

  return (
    <>
      <InterestChips label="Qué le gusta" value={interests} onChange={(next) => { setInterests(next); setAll(false) }} />
      <div className="chips mt-5" role="group" aria-label="Cuánto querés poner">
        {SIZES.map(s => (
          <button key={s.id} type="button" className="chip" aria-pressed={size === s.id} onClick={() => { setSize(size === s.id ? null : s.id); setAll(false) }}>{s.label}</button>
        ))}
      </div>
      <ul className="rows mt-7" aria-live="polite">
        {ideas.map(({ title }, n) => {
          const shop = storeSearch(title)
          return (
          // The rest stay in the page, hidden, so search engines read them all.
          <li key={title} hidden={!all && n >= FIRST}>
            <div className="line">
              <span className="grow">{title}</span>
              {shop && <a href={shop} target="_blank" rel="noopener noreferrer" className="text-btn inline-flex items-center" aria-label={`Buscar ${title} en Mercado Libre`}>Buscar</a>}
            </div>
          </li>
          )
        })}
      </ul>
      {!all && ideas.length > FIRST && <button type="button" className="text-btn mt-4" onClick={() => setAll(true)}>Ver más ideas</button>}
    </>
  )
}
