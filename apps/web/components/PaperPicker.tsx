'use client'

import { PAPERS, type PaperId } from 'shared'

export default function PaperPicker({ value, onChange, wide = false }: { value: PaperId; onChange: (paper: PaperId) => void; wide?: boolean }) {
  return (
    <div role="group" aria-label="Papel de regalo" className={wide ? 'papers is-wide' : 'papers'}>
      {PAPERS.map(p => (
        <button
          key={p.id}
          type="button"
          aria-label={p.name}
          aria-pressed={p.id === value}
          onClick={() => onChange(p.id)}
          className={`paper is-small p-${p.id}`}
        />
      ))}
    </div>
  )
}
