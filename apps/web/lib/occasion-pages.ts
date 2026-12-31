import type { PaperId } from 'shared'

// Copy for the per-occasion SEO pages at /regalos-para/[occasion].
// Argentine Spanish (voseo), per docs/project/brand.md. Only describes what the app does today.
type OccasionPage = { name: string; paper: PaperId; title: string; intro: string; tips: string[]; questions: { q: string; a: string }[] }

export const OCCASION_PAGES = {
  cumpleanos: {
    name: 'Cumpleaños',
    paper: 'flores',
    title: 'Lista de regalos para tu cumpleaños',
    intro: 'Pasá el link y que cada uno elija algo. Lo que ya eligieron queda envuelto, así nadie repite.',
    tips: [
      'Marcá lo que más querés y aparece primero.',
      'Mezclá cosas de una tienda con otras que no tienen link, como una torta o una planta.',
      'Quien te regala no tiene que crear una cuenta.',
    ],
    questions: [
      { q: '¿Cómo paso mi lista sin quedar mal?', a: 'Esperá a que te pregunten qué querés y mandá el link. También podés dejarlo en tu perfil de Instagram y listo.' },
      { q: '¿Qué pasa si dos personas eligen lo mismo?', a: 'No pueden. Cuando alguien elige un regalo, queda envuelto y nadie más lo puede elegir.' },
      { q: '¿Me entero de qué me van a regalar?', a: 'No. A vos no te mostramos qué regalos eligieron ni quién.' },
    ],
  },
  'baby-shower': {
    name: 'Baby shower',
    paper: 'lunares',
    title: 'Lista de regalos para un baby shower',
    intro: 'La cuna, la ropa, los pañales. Que se vea lo que falta y nadie lleve dos veces lo mismo.',
    tips: [
      'Pegá el link del producto y se cargan la foto y el precio.',
      'Lo grande, como el cochecito, lo pueden regalar entre varios.',
      'El link se abre desde el celular, sin instalar nada.',
    ],
    questions: [
      { q: '¿Qué conviene poner en la lista?', a: 'Pañales de varios talles, ropa de tres meses en adelante, cosas para el baño y uno o dos regalos grandes para compartir. Lo recién nacido suele sobrar.' },
      { q: '¿Cómo se comparte un regalo caro?', a: 'Quien empieza dice entre cuántos lo quieren hacer y pasa el link de ese regalo. Cuando están todos, queda envuelto. La plata la arreglan entre ustedes.' },
      { q: '¿Sirve si ya compré algunas cosas?', a: 'Sí. Poné solo lo que falta, y si comprás algo después lo sacás de la lista.' },
    ],
  },
  casamiento: {
    name: 'Casamiento',
    paper: 'hojas',
    title: 'Lista de regalos para tu casamiento',
    intro: 'Lo que falta para la casa, en un solo link. Dos invitados no van a comprar la misma sartén.',
    tips: [
      'Ponela en la invitación. Podés seguir sumando cosas después.',
      'Quien no llegue a un regalo caro puede buscar con quién compartirlo.',
      'Lo que ya eligieron no te lo mostramos, así es sorpresa.',
    ],
    questions: [
      { q: '¿En qué se diferencia de la lista de una casa de regalos?', a: 'No te ata a una tienda. Ponés cosas de cualquier lado y cada invitado compra donde quiere. Nosotros no vendemos ni cobramos comisión.' },
      { q: '¿Los invitados tienen que registrarse?', a: 'No. Abren el link, eligen y ponen su nombre.' },
      { q: '¿Puedo pedir algo que no sea un producto?', a: 'Sí. Escribís “una noche de hotel” o “plata para el viaje” y listo. El link y el precio son opcionales.' },
    ],
  },
  quince: {
    name: 'Quince años',
    paper: 'estrellas',
    title: 'Lista de regalos para tus quince',
    intro: 'Tu fiesta y tus cosas. Tu familia y tus amigos eligen sin tener que adivinar.',
    tips: [
      'Sumá cosas de distintos precios, para la tía y para las amigas del cole.',
      'Aclarar el talle o el color ayuda.',
      'No te mostramos qué eligieron, así te enterás en la fiesta.',
    ],
    questions: [
      { q: '¿La puede armar la mamá o el papá?', a: 'Sí. Hacés la lista con tu cuenta, le ponés el nombre de la fiesta y pasás el link a los invitados.' },
      { q: '¿Quién puede ver la lista?', a: 'Vos elegís. Para una quinceañera conviene “Quien tenga el link”: no aparece en Google ni en tu página.' },
      { q: '¿Y si alguien se arrepiente?', a: 'La persona que eligió lo desenvuelve desde el mismo celular y el regalo queda libre para otro.' },
    ],
  },
  graduacion: {
    name: 'Graduación',
    paper: 'confites',
    title: 'Lista de regalos para tu graduación',
    intro: 'Terminaste una etapa. Que te regalen algo que sirva para la que empieza.',
    tips: [
      'Poné lo que necesitás para la facultad, el viaje o el primer trabajo.',
      'Marcá lo que más querés, así saben por dónde empezar.',
      'Quien te regala abre el link, elige y listo. Sin crear una cuenta.',
    ],
    questions: [
      { q: '¿Qué se regala en una graduación?', a: 'Lo que ayuda con lo que viene: una mochila, auriculares, un curso, algo para la primera casa. Con una lista no hay que adivinar.' },
      { q: '¿Se puede regalar entre varios?', a: 'Sí. Alguien dice entre cuántos lo quieren hacer y pasa el link. Es lo más cómodo para un grupo de amigos o la familia.' },
      { q: '¿Los precios se actualizan?', a: 'En muchas tiendas sí: volvemos a leer el precio de la página. Si no podemos, queda el que cargaste.' },
    ],
  },
} satisfies Record<string, OccasionPage>

export type OccasionPageId = keyof typeof OCCASION_PAGES

export const isOccasionPage = (occasion: string): occasion is OccasionPageId =>
  Object.prototype.hasOwnProperty.call(OCCASION_PAGES, occasion)
