import type { PaperId } from 'shared'

// A gift someone already took. Fills its (relative) parent.
export default function Wrapped({ paper, tag, fresh = false, small = true }: { paper: PaperId; tag?: string; fresh?: boolean; small?: boolean }) {
  return (
    <span className={`wrapped paper p-${paper}${small ? ' is-small' : ''}${fresh ? ' is-fresh' : ''}`}>
      {tag && <span className="tag">{tag}</span>}
    </span>
  )
}
