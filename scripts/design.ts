import { layoutIds } from "../src/options.ts"

// Relieve decorativo de la cabecera. Los niveles representan alturas de las piezas.
export function relief() {
  const tones = ["#393358", "#504778", "#6f60b0", "#8d7ce9", "#aa97ff", "#8465ff", "#ff9f87"]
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
  const designs: Record<(typeof layoutIds)[number], [string, string, string]> = {
    panorama: [
      "Panorama",
      "Curva de contribuciones de los últimos 28 días.",
      '<path d="M4 10h10M4 16h6M18 16l7-7 6 4 9-9M4 23h36"/>',
    ],
    mosaico: [
      "Mosaico",
      "Un cuadro por día, de izquierda a derecha.",
      '<path d="M3 9h11M3 16h7M3 23h38"/><path stroke-width="4" stroke-dasharray=".1 7" d="M20 6h22M20 14h22"/>',
    ],
    lista: [
      "Lista",
      "Cada cifra con sus fechas en una fila.",
      '<path d="M4 6h2m5 0h28M4 14h2m5 0h28M4 22h2m5 0h28"/>',
    ],
    compacta: [
      "Compacta",
      "Solo los títulos y las cifras en 112 píxeles de alto.",
      '<rect x="2" y="6" width="40" height="16" rx="3"/><path d="M9 14h3m8 0h3m8 0h3"/>',
    ],
    anillo: [
      "Anillo",
      "Progreso de la racha actual respecto a la mejor.",
      '<circle cx="22" cy="14" r="11" stroke-dasharray="55 15"/><circle cx="22" cy="14" r="5" stroke-dasharray="17 15"/>',
    ],
    horizonte: [
      "Horizonte",
      "Una barra por cada uno de los últimos 28 días.",
      '<path d="M4 23v-6m6 6V12m6 11V4m6 19V9m6 14v-8m6 8V7m6 16v-9"/>',
    ],
    terminal: [
      "Terminal",
      "Tus estadísticas en una consola de comandos.",
      '<rect x="2" y="2" width="40" height="24" rx="4"/><path d="m9 9 5 5-5 5m10 0h9"/>',
    ],
    relieve: [
      "Relieve",
      "Bloques en perspectiva con la actividad de cada día.",
      '<path d="m3 10 19-8 19 8-19 8ZM3 17l19 8 19-8M22 18v7M13 6l18 8m-18 0 17-8"/>',
    ],
    radar: [
      "Radar",
      "Actividad por día de la semana durante los últimos 28 días.",
      '<path d="M22 2l10 5 2 11-7 8H17l-7-8 2-11ZM22 14 32 7m-10 7-5 12m5-12-10-7"/><circle cx="22" cy="14" r="2"/>',
    ],
    fases: [
      "Fases",
      "Cada luna se ilumina según los días activos de esa semana.",
      '<path d="M11 5a10 10 0 1 0 3 17A12 12 0 0 1 11 5Z"/><circle cx="31" cy="14" r="10"/><path d="M31 4v20"/>',
    ],
    ruta: [
      "Ruta",
      "Sigue los puntos hasta el círculo que marca hoy.",
      '<path d="M10 6h23a8 8 0 0 1 0 16H10"/><circle cx="7" cy="6" r="3"/><circle cx="7" cy="22" r="3"/><path d="m20 3 3 3-3 3m4 10-3 3 3 3"/>',
    ],
    ascenso: [
      "Ascenso",
      "Suma acumulada de los últimos 28 días.",
      '<path d="M3 22h9v-6h10V9h10V4h8M3 4v21h37"/>',
    ],
    billete: [
      "Billete",
      "Una entrada con una barra por cada día.",
      '<path d="M3 4h38v6a4 4 0 0 0 0 8v6H3v-6a4 4 0 0 0 0-8ZM29 5v3m0 5v2m0 5v3M12 10v8m5-8v8m5-8v8"/>',
    ],
    panel: [
      "Panel",
      "Cifras en un marcador mecánico con fechas.",
      '<rect x="3" y="4" width="17" height="20" rx="3"/><rect x="24" y="4" width="17" height="20" rx="3"/><path d="M3 14h17m4 0h17M11 9v10m21-10v10"/>',
    ],
    medallas: [
      "Medallas",
      "Cada métrica tiene su propia insignia.",
      '<path d="m11 2 5 9m17-9-5 9M17 2l5 8 5-8"/><circle cx="22" cy="18" r="8"/><path d="m20 18 2 2 3-4"/>',
    ],
    balance: [
      "Balance",
      "Compara las contribuciones de dos periodos de 14 días.",
      '<path d="M4 7h30l-5-5m5 5-5 5m11 9H10l5 5m-5-5 5-5"/>',
    ],
  }
  return layoutIds
    .map((value, i) => {
      const [name, description, graphic] = designs[value]
      return `<label><input name="layout" type="radio" value="${value}" data-tip="${description}"${i === 0 ? " checked" : ""}><svg aria-hidden="true" viewBox="0 0 44 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${graphic}</svg>${name}</label>`
    })
    .join("")
}
