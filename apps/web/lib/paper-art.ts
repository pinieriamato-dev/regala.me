import type { PaperId } from 'shared'

// One repeating tile per paper, as SVG. Served by app/papel/[file]/route.ts and drawn on link previews and icons.
const tile = (size: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`

const flower = (x: number, y: number, petal: string, centre: string) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3
    return `<circle cx="${(x + 14 * Math.cos(a)).toFixed(1)}" cy="${(y + 14 * Math.sin(a)).toFixed(1)}" r="8.7" fill="${petal}"/>`
  }).join('') + `<circle cx="${x}" cy="${y}" r="7.7" fill="${centre}"/>`

const scale = (x: number, y: number) =>
  [[40, '#0C6B4A'], [33, '#A9E3B5'], [24, '#0C6B4A'], [13, '#F7B6D2']].map(([r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')

const candy = (x: number, y: number, angle: number, colour: string) =>
  `<rect x="${x - 13}" y="${y - 5}" width="26" height="10" rx="5" fill="${colour}" transform="rotate(${angle} ${x} ${y})"/>`

const leaf = (x: number, y: number, angle: number) =>
  `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M0 24V-24" stroke="#0C6B4A" stroke-width="3" stroke-linecap="round"/>${
    [-14, 0, 14].map(t => `<path d="M0 ${t}q3-13 16-14q-1 13-16 14zM0 ${t}q-3-13-16-14q1 13 16 14z" fill="#0C6B4A"/>`).join('')
  }</g>`

const star = (x: number, y: number, r: number, colour: string) =>
  `<path d="${Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2
    const d = i % 2 ? r * 0.46 : r
    return `${i ? 'L' : 'M'}${(x + d * Math.cos(a)).toFixed(1)} ${(y + d * Math.sin(a)).toFixed(1)}`
  }).join('')}z" fill="${colour}" stroke="${colour}" stroke-width="3" stroke-linejoin="round"/>`

export const PAPER_ART: Record<PaperId, { size: number; svg: string }> = {
  flores: { size: 120, svg: tile(120, `<rect width="120" height="120" fill="#EF4A3C"/>${flower(32, 32, '#FFD3DC', '#EF4A3C')}${flower(92, 92, '#FFF', '#FFB400')}<circle cx="92" cy="30" r="6" fill="#8E1530"/><circle cx="32" cy="92" r="6" fill="#8E1530"/>`) },
  confites: { size: 120, svg: tile(120, `<rect width="120" height="120" fill="#FFC61A"/>${candy(22, 24, 30, '#E8322B')}${candy(72, 18, -50, '#FFF')}${candy(102, 58, 80, '#2447D6')}${candy(50, 62, 10, '#0C6B4A')}${candy(20, 98, -35, '#FFF')}${candy(82, 98, 40, '#E8322B')}`) },
  rayas: { size: 96, svg: tile(96, '<rect width="96" height="96" fill="#2447D6"/><rect width="32" height="96" fill="#BFD4FF"/><rect x="60" width="8" height="96" fill="#FFF"/>') },
  escamas: { size: 80, svg: tile(80, [-20, 0, 20, 40, 60, 80, 100].map((y, row) => (row % 2 ? [0, 80] : [-40, 40, 120]).map(x => scale(x, y)).join('')).join('')) },
  lunares: { size: 100, svg: tile(100, '<rect width="100" height="100" fill="#FFB3CE"/><circle cx="25" cy="25" r="16" fill="#E0301E"/><circle cx="75" cy="75" r="16" fill="#E0301E"/><circle cx="75" cy="25" r="6" fill="#FFF"/><circle cx="25" cy="75" r="6" fill="#FFF"/>') },
  hojas: { size: 120, svg: tile(120, `<rect width="120" height="120" fill="#BFE8CF"/>${leaf(32, 34, 28)}${leaf(92, 92, -32)}<circle cx="90" cy="28" r="7" fill="#EF4A3C"/><circle cx="104" cy="38" r="5" fill="#EF4A3C"/><circle cx="28" cy="92" r="7" fill="#EF4A3C"/><circle cx="16" cy="82" r="5" fill="#EF4A3C"/>`) },
  estrellas: { size: 120, svg: tile(120, `<rect width="120" height="120" fill="#3A1D78"/>${star(30, 34, 17, '#FFC61A')}${star(92, 90, 17, '#FFC61A')}${star(90, 28, 8, '#FFB3CE')}${star(30, 94, 8, '#FFB3CE')}`) },
  cuadros: { size: 64, svg: tile(64, '<rect width="64" height="64" fill="#FFF"/><rect width="32" height="64" fill="#FF6A1F" fill-opacity=".55"/><rect width="64" height="32" fill="#FF6A1F" fill-opacity=".55"/>') },
}

// White ribbons vanish on papers that have a lot of white. Same values as --ribbon-color in globals.css.
export const ribbonColour = (id: PaperId) => (id === 'rayas' ? '#FFC61A' : id === 'cuadros' ? '#0C6B4A' : '#FFFFFF')

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

// A whole sheet as one image, for the renderer of link previews and icons, which can't repeat a background.
export function paperSheet(id: PaperId, width: number, height: number, zoom = 1): string {
  const { size, svg } = PAPER_ART[id]
  const inner = svg.replace(/^<svg[^>]*>|<\/svg>$/g, '')
  const step = size * zoom
  let tiles = ''
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      tiles += `<svg x="${x}" y="${y}" width="${step}" height="${step}" viewBox="0 0 ${size} ${size}">${inner}</svg>`
    }
  }
  return dataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${tiles}</svg>`)
}
