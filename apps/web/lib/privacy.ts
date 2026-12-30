export type Privacy = 'public' | 'link_only' | 'private' | 'friends'

export const PRIVACY_OPTIONS: { value: Privacy; label: string; note: string }[] = [
  { value: 'public',    label: 'Cualquiera',            note: 'También aparece en tu perfil y en Google.' },
  { value: 'link_only', label: 'Quien tenga el link',   note: 'No aparece en ningún otro lado.' },
  { value: 'friends',   label: 'Mis amigos en regala.me', note: 'Tienen que entrar con su cuenta.' },
  { value: 'private',   label: 'Solo yo',               note: 'Mientras la vas armando.' },
]
