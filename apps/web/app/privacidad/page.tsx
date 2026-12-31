import type { Metadata } from 'next'
import Link from 'next/link'
import TopBar from '@/components/TopBar'

export const metadata: Metadata = {
  title: 'Privacidad | regala.me',
  description: 'Qué datos guarda regala.me, para qué y quién los ve.',
  alternates: { canonical: '/privacidad' },
}

// Keep it true: whoever adds a new piece of data or a new service updates this page in the same change.
const SECTIONS: { title: string; text: string[] }[] = [
  { title: 'Si tenés cuenta', text: [
    'Guardamos tu mail, tu nombre y lo que cargues: la foto, el cumpleaños, lo que te gusta, Instagram, el teléfono y tus listas. Si entrás con Google, nos pasa tu nombre, tu mail y tu foto.',
    'Tu perfil lo puede ver cualquiera que tenga tu link: nombre, foto, día y mes de tu cumpleaños, lo que te gusta, Instagram y lo que escribas sobre vos. El mail y el teléfono no se muestran. Quién ve cada lista lo elegís vos.',
  ] },
  { title: 'Si regalás algo', text: [
    'Guardamos el nombre que ponés y qué regalo elegiste. Quien hizo la lista no lo ve hasta que pasa el día del festejo. Si buscás con quién compartir un regalo, tu nombre lo ven los que entran a esa lista.',
    'Lo podés deshacer desde el mismo celular o computadora donde lo elegiste.',
  ] },
  { title: 'Si jugás al amigo invisible sin cuenta', text: [
    'Guardamos tu nombre y lo que contás que te gustaría. El nombre lo ve el grupo. Lo otro, solo quien te tenga que regalar.',
  ] },
  { title: 'Mails', text: [
    'Te escribimos para confirmar tu cuenta, para cambiar la contraseña y cuando se viene el cumpleaños de un amigo. Estos últimos se apagan desde el mismo mail o desde tu perfil.',
  ] },
  { title: 'Cómo medimos el uso', text: [
    'Contamos cuántas veces se abre una página, se elige un regalo o falla algo. Si no tenés cuenta, usamos un código anónimo que cambia todos los días. No mandamos nombres, mails ni el texto de tus listas, y no hay publicidad.',
    'Usamos cookies para mantener tu sesión, recordar desde qué página llegaste a crear la cuenta y reconocer tu lugar en un sorteo.',
  ] },
  { title: 'Con quién trabajamos', text: [
    'Los datos se guardan en Supabase, en Brasil. La página corre en Vercel, los avisos de cumpleaños salen con Resend, las mediciones van a PostHog y hCaptcha frena a los robots cuando creás una cuenta. No vendemos tus datos.',
  ] },
]

export default function PrivacyPage() {
  return (
    <>
      <TopBar />
      <main id="main" className="page is-narrow">
        <h1 className="t-title mb-8">Privacidad</h1>
        <div className="grid gap-9">
          {SECTIONS.map(({ title, text }) => (
            <section key={title} className="grid gap-3">
              <h2 className="t-sub">{title}</h2>
              {text.map(p => <p key={p}>{p}</p>)}
            </section>
          ))}
        </div>
        <p className="section muted">Actualizado el 31 de diciembre de 2026. <Link href="/" className="link">Volver al inicio</Link></p>
      </main>
    </>
  )
}
