type Props = { name: string; src?: string | null; big?: boolean }

export default function Face({ name, src, big = false }: Props) {
  return (
    <span aria-hidden="true" className={big ? 'face is-big' : 'face'}>
      {src && /^https?:\/\//i.test(src) ? <img src={src} alt="" /> : name.trim().slice(0, 1).toUpperCase()}
    </span>
  )
}
