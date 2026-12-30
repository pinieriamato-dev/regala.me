import { PRIVACY_OPTIONS, type Privacy } from '@/lib/privacy'

// Who can open the list, and whether the owner sees what was taken. Used when creating a list and in its settings.
export default function PrivacyFields({ privacy = 'public', surprise = false }: { privacy?: Privacy; surprise?: boolean }) {
  return (
    <>
      <fieldset>
        <legend className="label" style={{ marginBottom: 0 }}>Quién la puede ver</legend>
        {PRIVACY_OPTIONS.map(o => (
          <label key={o.value} className="option">
            <input type="radio" name="privacy_level" value={o.value} defaultChecked={o.value === privacy} />
            <span><strong>{o.label}</strong><span>{o.note}</span></span>
          </label>
        ))}
      </fieldset>
      <label className="option" style={{ borderTop: '1px solid var(--line)' }}>
        <input type="checkbox" name="is_surprise" defaultChecked={surprise} />
        <span><strong>Que sea sorpresa</strong><span>No te mostramos qué regalos ya eligieron ni quién.</span></span>
      </label>
    </>
  )
}
