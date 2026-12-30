import type { PaperId } from 'shared'

// Copy for the per-occasion SEO pages at /regalos-para/[occasion].
// Argentine Spanish (voseo), per docs/project/brand.md. Only describes what the app does today.
type OccasionPage = { name: string; paper: PaperId; title: string; intro: string; tips: string[] }

export const OCCASION_PAGES = {
  birthday: {
    name: 'Cumpleaños',
    paper: 'flores',
    title: 'Lista de regalos para tu cumpleaños',
    intro: 'Pasá el link y que cada uno elija algo. Lo que ya eligieron queda envuelto, así nadie repite.',
    tips: [
      'Marcá lo que más querés y aparece primero.',
      'Mezclá cosas de una tienda con otras que no tienen link, como una torta o una planta.',
      'Quien te regala no tiene que crear una cuenta.',
    ],
  },
  baby_shower: {
    name: 'Baby shower',
    paper: 'lunares',
    title: 'Lista de regalos para un baby shower',
    intro: 'La cuna, la ropa, los pañales. Que se vea lo que falta y nadie lleve dos veces lo mismo.',
    tips: [
      'Pegá el link del producto y se cargan la foto y el precio.',
      'Lo grande, como el cochecito, lo pueden regalar entre varios.',
      'El link se abre desde el celular, sin instalar nada.',
    ],
  },
  wedding: {
    name: 'Casamiento',
    paper: 'hojas',
    title: 'Lista de regalos para tu casamiento',
    intro: 'Lo que falta para la casa, en un solo link. Dos invitados no van a comprar la misma sartén.',
    tips: [
      'Ponela en la invitación. Podés seguir sumando cosas después.',
      'Los regalos caros los pueden pagar entre varios.',
      'Ves quién te regala cada cosa. O activás la sorpresa y no te mostramos nada.',
    ],
  },
  quinceanera: {
    name: 'Quince años',
    paper: 'estrellas',
    title: 'Lista de regalos para tus quince',
    intro: 'Tu fiesta y tus cosas. Tu familia y tus amigos eligen sin tener que adivinar.',
    tips: [
      'Sumá cosas de distintos precios, para la tía y para las amigas del cole.',
      'Aclarar el talle o el color ayuda.',
      'Si no querés enterarte antes, activá la sorpresa y no te mostramos qué eligieron.',
    ],
  },
  graduation: {
    name: 'Graduación',
    paper: 'confites',
    title: 'Lista de regalos para tu graduación',
    intro: 'Terminaste una etapa. Que te regalen algo que sirva para la que empieza.',
    tips: [
      'Poné lo que necesitás para la facultad, el viaje o el primer trabajo.',
      'Marcá lo que más querés, así saben por dónde empezar.',
      'Quien te regala abre el link, elige y listo. Sin crear una cuenta.',
    ],
  },
} satisfies Record<string, OccasionPage>

export type OccasionPageId = keyof typeof OCCASION_PAGES
