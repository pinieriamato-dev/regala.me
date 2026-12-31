'use client'

import { INTERESTS, type InterestId } from '@/lib/ideas'

export default function InterestChips({ value, onChange, label }: { value: InterestId[]; onChange: (next: InterestId[]) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {INTERESTS.map(({ id, label }) => {
        const on = value.includes(id)
        return (
          <button key={id} type="button" className="chip" aria-pressed={on} onClick={() => onChange(on ? value.filter(i => i !== id) : [...value, id])}>
            {label}
          </button>
        )
      })}
    </div>
  )
}
