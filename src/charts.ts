import type { Palette } from "./themes.ts"

// Las marcas se ordenan del día más antiguo al actual. La animación nunca altera los recuentos.
export function panorama(recent: number[], p: Palette, moving: boolean) {
  const peak = Math.max(1, ...recent)
  const data = recent.map((v, i) => ({ x: 207 + i * 9.65, y: 93 - 44 * Math.sqrt(v / peak) }))
  const path = data
    .map(({ x, y }, i) => {
      if (!i) return `M${x} ${y}`
      const prev = data[i - 1]
      const mid = (prev.x + x) / 2
      return `C${mid} ${prev.y} ${mid} ${y} ${x} ${y}`
    })
    .join("")
  const stems = data.map(({ x, y }) => `M${x} 93V${y}`).join("")
  const dots = data
    .map(({ x, y }, i) => (recent[i] ? `<circle cx="${x}" cy="${y}" r="2.6" fill="${p.ring}"/>` : ""))
    .join("")
  const trace = moving
    ? `<path class="rastro" d="${path}" pathLength="100" stroke="${p.sideNums}" stroke-dasharray="11 110" stroke-width="4" stroke-linecap="round" fill="none"/>`
    : ""
  return `<defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="${p.fire}" stop-opacity=".6"/><stop offset="1" stop-color="${p.fire}" stop-opacity="0"/></linearGradient></defs>
 <path d="M207 49h261M207 71h261M207 93h261" stroke="${p.stroke}" stroke-dasharray="3 4" opacity=".7"/>
 <path d="${stems}" stroke="${p.ring}" stroke-width="5" opacity=".22"/><path d="${path}L467.55 93H207Z" fill="url(#area)"/><path d="${path}" stroke="${p.fire}" stroke-width="2.4" stroke-linecap="round" fill="none"/>${dots}${trace}`
}

export function mosaic(recent: number[], p: Palette) {
  const peak = Math.max(1, ...recent)
  return recent
    .map((count, i) => {
      const col = i % 7,
        row = Math.floor(i / 7)
      return `<rect class="celda d${col + row}" x="${22 + col * 28}" y="${51 + row * 25}" width="24" height="21" rx="${count ? 10 : 2}" fill="${count ? p.fire : p.stroke}" opacity="${count ? 0.35 + 0.65 * Math.sqrt(count / peak) : 0.72}"/>`
    })
    .join("")
}

export function skyline(recent: number[], p: Palette) {
  const peak = Math.max(1, ...recent)
  return recent
    .map((count, i) => {
      const height = count ? 8 + 53 * Math.sqrt(count / peak) : 3
      const x = 22 + 16.25 * i
      const rect = `x="${x}" y="${159 - height}" width="12" height="${height}" rx="1"`
      return `<path d="M${x} ${155 - height}h12" stroke="${p.ring}" stroke-width="2"/><rect ${rect} fill="${count ? p.fire : p.stroke}"/><rect class="barra d${Math.floor(i / 3)}" ${rect} fill="${p.ring}" opacity=".22"/>`
    })
    .join("")
}

export function relief(recent: number[], p: Palette) {
  const peak = Math.max(1, ...recent)
  // Se pintan primero las piezas más alejadas para mantener la perspectiva.
  return recent
    .map((count, i) => ({ count, col: i % 7, row: Math.floor(i / 7) }))
    .sort((a, b) => a.col + a.row - b.col - b.row)
    .map(({ count, col, row }) => {
      const x = 330 + (col - row) * 20,
        y = 83 + (col + row) * 7.5
      const h = count ? 8 + Math.round(22 * Math.sqrt(count / peak)) : 4
      return `<g transform="translate(${x} ${y})"><g class="pieza d${col + row}">
      <path d="M-18 -${h}l18-8 18 8v${h}l-18 8-18-8Z" fill="${count ? p.fire : p.stroke}"/>
      <path d="M0 ${8 - h}l18-8v${h}l-18 8Z" fill="#141414" opacity=".37"/>
      <path d="M-18 -${h}l18-8 18 8-18 8Z" fill="${count ? p.ring : p.dates}" opacity="${count ? 0.96 : 0.32}"/>
     </g></g>`
    })
    .join("")
}

export function dial(x: number, y: number, ratio: number | undefined, p: Palette) {
  const progress =
    ratio === undefined
      ? ""
      : `<circle r="50" fill="none" stroke="${p.ring}" stroke-width="7" stroke-dasharray="${ratio * 100 * Math.PI} ${100 * Math.PI}" transform="rotate(-90)"/>`
  return `<g transform="translate(${x} ${y})">
 <circle r="50" fill="none" stroke="${p.stroke}" stroke-width="7"/>
 ${progress}
 <circle class="orbita" r="61" fill="none" stroke="${p.fire}" stroke-width="3" stroke-linecap="round" stroke-dasharray="40 14 6 12 4 307.27"/>
 </g>`
}
