import type { Metadata } from 'next'
import GuidePage from '@/components/GuidePage'
import { signupHref } from '@/lib/signup-source'
import { openGraph } from '@/lib/site'

const title = 'Amigo invisible con la lista de cada uno'
const intro = 'Sorteás con un link y cada persona ve a quién le toca y qué quiere que le regalen.'

export const metadata: Metadata = {
  title: 'Amigo invisible online con lista de regalos | regala.me',
  description: intro,
  alternates: { canonical: '/amigo-invisible' },
  openGraph: openGraph(title, intro),
}

export default function AmigoInvisiblePage() {
  return (
    <GuidePage
      path="/amigo-invisible"
      name="Amigo invisible"
      paper="confites"
      title={title}
      intro={intro}
      tips={[
        'Creás el sorteo y mandás el link al grupo.',
        'Cada uno entra y carga lo que le gustaría recibir.',
        'Cuando están todos, sorteás. Nadie más ve a quién te tocó.',
      ]}
      questions={[
        { q: '¿Cuántas personas hacen falta?', a: 'Tres o más.' },
        { q: '¿Hay que tener una cuenta?', a: 'Para jugar, sí: así cada uno tiene su lista y solo vos ves a quién te tocó. Se hace en un minuto con Google o con un mail.' },
        { q: '¿Quien organiza ve el resultado de todos?', a: 'No. Quien organiza también ve solo a quién le toca, si juega.' },
        { q: '¿Cómo hago para saber qué regalarle?', a: 'Abrís la lista de la persona que te tocó. Están la foto, el precio y el link de la tienda de lo que cargó.' },
        { q: '¿Se puede sumar alguien después del sorteo?', a: 'No. Esperá a que entren todos antes de sortear.' },
      ]}
      cta={{ label: 'Armar el sorteo', href: signupHref('amigo-invisible', '/dashboard/amigo/new') }}
      view={{ page: 'amigo-invisible' }}
    />
  )
}
