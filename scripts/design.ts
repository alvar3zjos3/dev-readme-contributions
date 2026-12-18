// Relieve decorativo de la cabecera. Los niveles representan alturas de las piezas.
export function relief() {
  const tones = ["#e5e3fc", "#d5d0ff", "#b7afff", "#9687ff", "#7657f6", "#583ddc", "#ffac91"]
  const levels = [
    "   000001020000   ",
    "  00120102321000  ",
    "  011362213415310 ",
    " 00103244522321000",
    "  00011152361002  ",
    "   000021112010   ",
    "      0001000     ",
  ]
  const tiles = levels.flatMap((row, i) =>
    Array.from(row, (c, j) => {
      if (c === " ") return ""
      const k = Number(c)
      const h = [3, 5, 8, 14, 23, 34, 17][k]
      const x = 14 + j * 26 + (i % 2) * 13
      const y = 43 + i * 13 - h
      const opacity = k ? 1 : 0.6
      return `<g transform="translate(${x} ${y})" fill="${tones[k]}" opacity="${opacity}"><path d="M-12 0 0-6 12 0v${h}l-12 6-12-6Z"/><path fill="#3820b4" opacity=".23" d="M0 6 12 0v${h}l-12 6Z"/><path fill="#3c2091" opacity=".1" d="M0 6-12 0v${h}l12 6Z"/></g>`
    }),
  )
  return `<svg class="relief" aria-hidden="true" viewBox="0 0 475 132">${tiles.join("")}</svg>`
}
export function layouts() {
  const rows = [
    ["panorama", "Panorama", '<path d="M4 10h10M4 16h6M18 16l7-7 6 4 9-9M4 23h36"/>'],
    [
      "mosaico",
      "Mosaico",
      '<path d="M3 9h11M3 16h7M3 23h38"/><path stroke-width="4" stroke-dasharray=".1 7" d="M20 6h22M20 14h22"/>',
    ],
    ["lista", "Lista", '<path d="M4 6h2m5 0h28M4 14h2m5 0h28M4 22h2m5 0h28"/>'],
    [
      "compacta",
      "Compacta",
      '<rect x="2" y="6" width="40" height="16" rx="3"/><path d="M9 14h3m8 0h3m8 0h3"/>',
    ],
  ]
  return rows
    .map(
      ([value, name, graphic], i) =>
        `<label><input name="layout" type="radio" value="${value}"${i === 0 ? " checked" : ""}><svg aria-hidden="true" viewBox="0 0 44 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${graphic}</svg>${name}</label>`,
    )
    .join("")
}
