// Gift ideas, picked by hand. No prices: they'd be wrong in a month. `size` says roughly how big a gift it is.
export const INTERESTS = [
  { id: 'cocina', label: 'Cocinar' },
  { id: 'mate', label: 'Mate y café' },
  { id: 'casa', label: 'La casa' },
  { id: 'plantas', label: 'Plantas' },
  { id: 'lectura', label: 'Leer' },
  { id: 'musica', label: 'Música' },
  { id: 'deporte', label: 'Deporte' },
  { id: 'aire-libre', label: 'Aire libre' },
  { id: 'viajes', label: 'Viajar' },
  { id: 'tecnologia', label: 'Tecnología' },
  { id: 'juegos', label: 'Juegos' },
  { id: 'arte', label: 'Arte y manualidades' },
  { id: 'ropa', label: 'Ropa' },
  { id: 'cuidado', label: 'Cuidado personal' },
  { id: 'mascotas', label: 'Mascotas' },
  { id: 'chicos', label: 'Bebés y chicos' },
] as const

export type InterestId = (typeof INTERESTS)[number]['id']

export const SIZES = [
  { id: 'chico', label: 'Un detalle' },
  { id: 'mediano', label: 'Un buen regalo' },
  { id: 'grande', label: 'Entre varios' },
] as const

export type SizeId = (typeof SIZES)[number]['id']
export type Idea = { title: string; for: InterestId[]; size: SizeId }

const ideas = (interest: InterestId, chico: string[], mediano: string[], grande: string[]): Idea[] => [
  ...chico.map(title => ({ title, for: [interest], size: 'chico' as const })),
  ...mediano.map(title => ({ title, for: [interest], size: 'mediano' as const })),
  ...grande.map(title => ({ title, for: [interest], size: 'grande' as const })),
]

export const IDEAS: Idea[] = [
  ...ideas('cocina', ['Un libro de recetas', 'Un set de especias', 'Un molinillo de pimienta', 'Un delantal lindo'], ['Una sartén de hierro', 'Un buen cuchillo de cocina', 'Una tabla de madera grande', 'Una clase de pastas'], ['Una batidora planetaria', 'Una olla de hierro fundido']),
  ...ideas('mate', ['Un mate de calabaza', 'Una bombilla de alpaca', 'Café en grano', 'Dos tazas de cerámica'], ['Un termo de acero', 'Una cafetera Volturno', 'Una matera de cuero', 'Un molinillo de café'], ['Una cafetera express']),
  ...ideas('casa', ['Una vela aromática', 'Un juego de repasadores', 'Un florero', 'Portarretratos'], ['Una manta para el sillón', 'Un juego de sábanas', 'Una lámpara de mesa', 'Copas de vino'], ['Una aspiradora robot', 'Un juego de vajilla completo']),
  ...ideas('plantas', ['Una suculenta en maceta', 'Un rociador', 'Semillas para la huerta', 'Una maceta de barro'], ['Una monstera', 'Un kit de herramientas de jardín', 'Un macetero de pie', 'Un taller de kokedamas'], ['Una mesa de cultivo para el balcón']),
  ...ideas('lectura', ['Una novela recién salida', 'Un señalador de cuero', 'Una luz de lectura', 'Una revista por suscripción'], ['Una caja con tres libros', 'Un taller de escritura', 'Un atril para leer'], ['Un lector de libros electrónicos', 'Una biblioteca']),
  ...ideas('musica', ['Un vinilo', 'Púas y cuerdas nuevas', 'Una remera de una banda'], ['Entradas para un recital', 'Un parlante portátil', 'Un ukelele', 'Un mes de clases de un instrumento'], ['Un tocadiscos', 'Auriculares con cancelación de ruido', 'Una guitarra']),
  ...ideas('deporte', ['Medias de correr', 'Una botella térmica', 'Una soga para saltar', 'Pelotas de pádel'], ['Una colchoneta de yoga', 'Una camiseta de fútbol', 'Un bolso deportivo', 'La inscripción a una carrera'], ['Zapatillas para correr', 'Una paleta de pádel', 'Un reloj deportivo']),
  ...ideas('aire-libre', ['Una linterna de cabeza', 'Una navaja', 'Un repelente y una gorra'], ['Una reposera', 'Una heladerita', 'Una hamaca paraguaya', 'Una mochila de trekking'], ['Una carpa', 'Una bolsa de dormir de abrigo', 'Una parrilla portátil']),
  ...ideas('viajes', ['Un portapasaporte', 'Organizadores de valija', 'Una almohada de viaje', 'Un cuaderno de viaje'], ['Una mochila de mano', 'Una guía de viaje', 'Un adaptador universal'], ['Una valija de cabina', 'Una noche de hotel', 'Plata para el pasaje']),
  ...ideas('tecnologia', ['Un soporte para el celular', 'Un cargador rápido', 'Un cable largo'], ['Auriculares inalámbricos', 'Un cargador portátil', 'Un teclado inalámbrico', 'Un parlante con asistente de voz'], ['Una cámara instantánea', 'Una tablet', 'Un monitor']),
  ...ideas('juegos', ['Un mazo de cartas', 'Un rompecabezas de 1000 piezas', 'Un juego de preguntas'], ['Un juego de mesa para varios', 'Un joystick', 'Crédito para la consola', 'Un juego de rol para empezar'], ['Una silla cómoda para jugar', 'Una consola']),
  ...ideas('arte', ['Un cuaderno de dibujo', 'Un set de acuarelas', 'Lápices de colores buenos'], ['Una clase de cerámica', 'Un kit de bordado', 'Un caballete', 'Un taller de grabado'], ['Una máquina de coser', 'Un curso de tres meses']),
  ...ideas('ropa', ['Un par de medias divertidas', 'Un gorro de lana', 'Un cinturón'], ['Un buzo', 'Una mochila', 'Un pijama abrigado', 'Una orden de compra'], ['Una campera', 'Un par de zapatillas']),
  ...ideas('cuidado', ['Una crema de manos', 'Jabones artesanales', 'Sales de baño'], ['Un perfume', 'Una bata de toalla', 'Un masaje', 'Un kit de afeitado'], ['Un día de spa', 'Un secador de pelo profesional']),
  ...ideas('mascotas', ['Un juguete resistente', 'Una bolsa de premios', 'Una chapita con nombre'], ['Una cama para el perro', 'Un rascador', 'Una correa y un arnés', 'Un retrato de la mascota'], ['Una fuente de agua automática', 'Un transportador para viajar']),
  ...ideas('chicos', ['Un libro de cuentos', 'Un sonajero', 'Bloques de madera', 'Témperas y papel'], ['Una mantita', 'Un mordillo y un babero', 'Un triciclo', 'Un libro personalizado'], ['Un huevito para el auto', 'Una silla de comer', 'Una bicicleta']),
]

const KNOWN = new Set<string>(INTERESTS.map(i => i.id))
export const parseInterests = (raw: unknown): InterestId[] =>
  [...new Set(Array.isArray(raw) ? raw : [])].filter((id): id is InterestId => KNOWN.has(id))

// One from each interest in turn, so nobody gets ten things for the kitchen before the first book.
export function ideasFor(interests: InterestId[], size?: SizeId | null): Idea[] {
  const groups = (interests.length ? interests : INTERESTS.map(i => i.id))
    .map(id => IDEAS.filter(idea => idea.for.includes(id) && (!size || idea.size === size)))
    // Alternates sizes inside each interest.
    .map(group => SIZES.flatMap(s => group.filter(i => i.size === s.id).map((idea, n) => ({ idea, n }))).sort((a, b) => a.n - b.n).map(x => x.idea))
  const longest = Math.max(0, ...groups.map(g => g.length))
  return Array.from({ length: longest }, (_, n) => groups.flatMap(g => g[n] ?? [])).flat()
}

// "cocinar, plantas y viajar"
export const interestNames = (ids: InterestId[]) =>
  new Intl.ListFormat('es', { type: 'conjunction' }).format(INTERESTS.filter(i => ids.includes(i.id)).map(i => i.label.toLowerCase()))

// Null for what a shop doesn't sell: a class, a trip, money.
const NOT_IN_A_SHOP = /clase|taller|curso|inscripción|entradas|masaje|spa$|noche de|plata|orden de compra|retrato/i

export const storeSearch = (title: string) => NOT_IN_A_SHOP.test(title) ? null :
  `https://listado.mercadolibre.com.ar/${encodeURIComponent(title.replace(/^(una?|unos|unas|la|las|el|los|dos) /i, '').toLowerCase().replace(/\s+/g, '-'))}`
