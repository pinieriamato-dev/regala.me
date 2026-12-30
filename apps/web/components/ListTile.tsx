import Link from 'next/link'
import { paperFor } from 'shared'

type Props = {
  href: string
  list: { title: string; paper?: string | null; occasion?: string | null }
  note?: string | null
}

// A list, shown as a wrapped gift with its name on the tag.
export default function ListTile({ href, list, note }: Props) {
  return (
    <Link href={href} className="tile">
      <span className="tile-photo" style={{ display: 'block' }}>
        <span className={`wrapped paper is-small p-${paperFor(list)}`}><span className="tag is-title">{list.title}</span></span>
      </span>
      {note && <span className="tile-meta">{note}</span>}
    </Link>
  )
}
