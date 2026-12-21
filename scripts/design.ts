import { isEdition, isScene, layoutIds } from "../src/options.ts"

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
    atlas: [
      "Atlas",
      "Curvas de nivel a partir de las aportaciones por tramo.",
      '<path d="M5 22Q1 8 19 5T38 18Q35 28 20 24T5 22ZM11 17Q18 7 28 12T26 20Z"/>',
    ],
    neon: [
      "Neón",
      "Letrero luminoso y perfil eléctrico del periodo.",
      '<path d="M5 17H15L20 6L25 22L30 12H39M5 22H13"/>',
    ],
    vinilo: [
      "Vinilo",
      "Cada pista del disco muestra la intensidad de un tramo.",
      '<path d="M22 3a11 11 0 1 1-1 0ZM22 11a3 3 0 1 1-1 0ZM15 13Q16 8 20 8"/>',
    ],
    pasaporte: [
      "Pasaporte",
      "Sellos de los cinco logros del periodo.",
      '<path d="M9 3H34V25H9ZM21 7a6 6 0 1 1-1 0ZM17 22H26"/>',
    ],
    polaroid: [
      "Polaroid",
      "Paisaje instantáneo de máximos y mínimos de actividad.",
      '<path d="M11 3L35 6L32 26L8 23ZM9 18L33 21M15 14L21 9L25 13"/>',
    ],
    tinta: [
      "Tinta",
      "Grabado monocromo de actividad por intervalos.",
      '<path d="M5 21Q11 2 22 17T39 10M5 25Q11 6 21 21T39 15"/>',
    ],
    nave: [
      "Nave",
      "Panel de vuelo con telemetría diaria.",
      '<path d="M5 21L11 7H33L39 21ZM22 9V17M15 14H29"/>',
    ],
    bonsai: [
      "Bonsái",
      "La copa crece con las contribuciones y el tronco con los días activos.",
      '<path d="M16 24H28L30 21H14ZM22 21Q17 15 24 11M13 16Q4 14 15 9Q13 1 27 5Q38 5 31 12H25"/>',
    ],
    futbol: [
      "Fútbol",
      "Marcador con los meses de la temporada y sus aportes.",
      '<path d="M4 5H40V23H4ZM22 5V23M4 10H10V18H4M40 10H34V18H40"/>',
    ],
    arcade: [
      "Arcade",
      "Una recreativa con una fila de invasores por nivel de actividad.",
      '<path d="M10 19V11H15V7H29V11H34V19M15 16H29M18 7V4M26 7V4M13 22H17M27 22H31"/>',
    ],
    "reloj-arena": [
      "Reloj de arena",
      "Arena de la primera mitad arriba y de la segunda abajo.",
      '<path d="M11 3H33M11 25H33M14 4C14 17 30 10 30 24M30 4C30 17 14 10 14 24"/>',
    ],
    cristal: [
      "Cristal",
      "Prismas superpuestos con alturas proporcionales a los aportes.",
      '<path d="M7 11L17 4L32 8L37 19L22 25L8 21ZM7 11L22 15L32 8M22 15V25"/>',
    ],
    periodico: [
      "Periódico",
      "Portada con la actividad destacada en columnas.",
      '<path d="M5 4H39V24H5ZM10 9H34M10 14H21V19H10ZM26 14H34M26 19H34"/>',
    ],
    mariposa: [
      "Mariposa",
      "Actividad anterior en el ala izquierda y actual en la derecha, con escala común.",
      '<path d="M22 14C0-12 1 36 22 16C43 36 44-12 22 14ZM22 8V21"/>',
    ],
    expedicion: [
      "Expedición",
      "Ruta de avance hacia la meta, con cuatro campamentos.",
      '<path d="M3 23L14 10L20 17L29 6L41 23ZM29 6V2H36"/>',
    ],
    museo: [
      "Museo",
      "Colección de trofeos iluminada por tus logros.",
      '<path d="M5 10L22 3L39 10ZM10 14V21M22 14V21M34 14V21M6 24H38"/>',
    ],
    universo: [
      "Universo",
      "Cada día ocupa un lugar en los brazos de una galaxia. Los puntos crecen con los aportes.",
      '<path d="M4 23C2 4 38 -2 31 12C26 22 9 14 17 10C29 5 48 15 31 25"/>',
    ],
    adn: [
      "ADN",
      "Doble hélice con una conexión por intervalo y más intensidad en los tramos activos.",
      '<path d="M3 4C16 4 25 24 40 24M3 24C16 24 25 4 40 4M8 6V22M33 6V22"/>',
    ],
    oceano: [
      "Océano",
      "Tres olas siguen los aportes de los tramos recientes.",
      '<path d="M2 10Q11 3 19 10T38 10M2 19Q11 12 19 19T38 19"/>',
    ],
    arquitectura: [
      "Arquitectura",
      "Cada torre representa un tramo. Su altura refleja la actividad.",
      '<path d="M3 25V15H12V25M16 25V4H26V25M30 25V10H40V25"/>',
    ],
    circuito: [
      "Circuito",
      "La actividad ilumina las pistas hacia el procesador.",
      '<path d="M15 7H29V21H15ZM2 3H8L15 10M2 18H15M29 12L37 4H42M29 18H42"/>',
    ],
    vitral: [
      "Vitral",
      "Facetas coloreadas según el volumen de cada tramo.",
      '<path d="M4 3H39V25H4ZM4 3L30 25L39 3L4 25Z"/>',
    ],
    aurora: [
      "Aurora",
      "Cortinas de luz que siguen la evolución de las contribuciones.",
      '<path d="M2 20Q11 -3 25 15T41 4M2 26Q11 3 25 21T41 10"/>',
    ],
    metro: [
      "Metro",
      "Una estación por mes. Las estaciones con mayor actividad son más grandes.",
      '<path d="M2 8H14L26 20H41M2 20H15L27 8H41M6 4V12M36 16V24"/>',
    ],
    espiral: [
      "Espiral",
      "Desde el centro hacia fuera, cada punto representa un día.",
      '<path d="M20 14C20 8 31 10 29 16C25 28 8 20 12 10C19 -2 40 6 36 20"/>',
    ],
    isla: [
      "Isla",
      "El relieve de la isla muestra la actividad por intervalos.",
      '<path d="M3 16L21 5L40 16L21 26ZM13 10V4L21 1L29 4V10"/>',
    ],
    constelaciones: [
      "Constelaciones",
      "Las estrellas de los días consecutivos con actividad se unen por trazos.",
      '<path d="M3 6L10 19L22 11L31 24L39 5M8 19H12M29 24H33"/>',
    ],
    ecualizador: [
      "Ecualizador",
      "Cada barra muestra la intensidad relativa de un intervalo.",
      '<path d="M3 10V18M11 5V24M20 12V16M28 2V26M37 9V20"/>',
    ],
    cascada: [
      "Cascada",
      "Los caudales verticales crecen según los aportes por tramo.",
      '<path d="M3 5H17V15H26V24H41M8 2V14M21 7V22M33 15V26"/>',
    ],
    prisma: [
      "Prisma",
      "Los prismas muestran los totales de cada mes.",
      '<path d="M2 23L13 7L22 23ZM18 17L29 3L40 23H22M29 3V23"/>',
    ],
    velocimetro: [
      "Velocímetro",
      "La aguja indica el porcentaje alcanzado de tu objetivo.",
      '<path d="M4 24A17 17 0 0 1 38 24M21 23L30 10M20 21H22"/>',
    ],
    "pixel-city": [
      "Pixel City",
      "Cada edificio de píxeles resume un tramo de actividad.",
      '<path d="M3 25V14H11V8H18V3H26V14H33V9H40V25M17 15H20M24 20H28"/>',
    ],
    calendario: [
      "Calendario",
      "Un cuadro por día, de lunes a domingo. La intensidad indica cuántas contribuciones hubo.",
      '<path d="M4 4h36M4 11h36M4 18h36M4 25h36" stroke-dasharray="2 5" stroke-width="3.5"/>',
    ],
    ciudad: [
      "Ciudad 3D",
      "Una torre por día. La altura crece con la actividad de cada fecha.",
      '<path d="M4 18l7-4 7 4v6H4ZM18 18V5l6-3 6 3v17M18 5l6 3 6-3M24 8v17M30 14l6-3 5 3v10H30"/>',
    ],
    torres: [
      "Torres 3D",
      "Totales por mes en columnas tridimensionales. El primer y el último mes pueden ser parciales.",
      '<path d="M5 24V12l4-2 4 2v12H5M18 24V5l4-2 4 2v19ZM31 24v-8l4-2 4 2v8Z"/>',
    ],
    objetivos: [
      "Objetivos",
      "Progreso hacia la meta de contribuciones del periodo.",
      '<circle cx="21" cy="14" r="11"/><circle cx="21" cy="14" r="6"/><path d="M21 14 33 2h5m-6 0v5"/>',
    ],
    evolucion: [
      "Evolución",
      "La línea muestra los totales mensuales del periodo y las barras los del anterior, en orden.",
      '<path d="M5 24V13M16 24V10M27 24v-4M38 24V8M5 10l10-6 12 9 12-10"/>',
    ],
    logros: [
      "Logros",
      "Se iluminan los hitos alcanzados. Los días activos no tienen que ser consecutivos.",
      '<path d="m22 2 4 8 10 1-7 6 2 9-9-5-9 5 2-9-7-6 10-1Z"/>',
    ],
    galaxia: [
      "Galaxia",
      "Cada estrella representa un día activo. Las más altas tienen más aportes.",
      '<path d="m6 22 8-16 12 11 12-9"/><circle cx="6" cy="22" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="26" cy="17" r="2"/><circle cx="38" cy="8" r="2"/>',
    ],
    ondas: [
      "Ondas",
      "Amplitud proporcional al total de cada intervalo, en hasta 56 grupos de días consecutivos.",
      '<path d="M4 12v4m6-10v16m6-12v8m6-16v24m6-16v8m6-12v16m6-10v4"/>',
    ],
    reloj: [
      "Reloj",
      "Totales por día de la semana. El lunes está arriba y los días avanzan en sentido horario.",
      '<circle cx="22" cy="14" r="11"/><path d="M22 6v8l6 3M5 5l4-3m26 0 4 3"/>',
    ],
    resumen: [
      "Resumen",
      "Días activos, constancia, promedio, máximo diario, periodo anterior y estimación anual.",
      '<rect x="3" y="3" width="38" height="22" rx="3"/><path d="M10 19v-5m6 5V8m6 11v-8m6-1h6m-6 6h6"/>',
    ],
    bosque: [
      "Bosque",
      "Un árbol por mes y una hoja por cada día con actividad.",
      '<path d="M22 26V9M22 16Q6 16 6 4Q22 4 22 16M22 23Q22 9 38 9Q38 23 22 23Z"/>',
    ],
    historial: [
      "Historial",
      "Máximo de días activos consecutivos dentro de cada mes, sin contar descansos.",
      '<path d="M5 25h34M10 25V11m12 14V6m12 19v-8"/><circle cx="10" cy="8" r="3"/><circle cx="22" cy="4" r="3"/><circle cx="34" cy="14" r="3"/>',
    ],
    circular: [
      "Circular",
      "Los meses siguen el sentido horario desde arriba. Cada punto representa un día.",
      '<circle cx="22" cy="14" r="11" stroke-dasharray="2 3"/><circle cx="22" cy="14" r="6"/>',
    ],
    solar: [
      "Sistema solar",
      "Cada planeta representa un mes. Su tamaño indica la actividad.",
      '<ellipse cx="22" cy="14" rx="18" ry="8" transform="rotate(-20 22 14)"/><circle cx="22" cy="14" r="5"/><circle cx="34" cy="5" r="3"/>',
    ],
    montanas: [
      "Montañas",
      "Altura según los aportes de cada bloque de siete días. La silueta tenue corresponde al periodo anterior.",
      '<path d="M2 24L15 7L22 15L29 3L42 24Z M10 14L16 17L19 12"/>',
    ],
    pixeles: [
      "Píxeles",
      "Los días se agrupan por mes. Cada columna de píxeles empieza el día 1 y termina el 31.",
      '<path stroke-dasharray="4 3" stroke-width="5" d="M3 5H42 M3 13H31 M3 21H39"/>',
    ],
    libre: [
      "Libre",
      "Abre el constructor para colocar textos, métricas y gráficos sobre el lienzo.",
      '<rect x="3" y="3" width="38" height="22" rx="3"/><path d="M16 3V25M16 14H41M24 8H34M25 19H31"/>',
    ],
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
      return `<label data-group="${i < 8 ? "clasicos" : i < 16 ? "creativos" : isEdition(value) ? "autor" : isScene(value) ? "escenas" : "anuales"}"><input name="layout" type="radio" value="${value}" data-tip="${description}"${i === 0 ? " checked" : ""}><svg aria-hidden="true" viewBox="0 0 44 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${graphic}</svg>${name}</label>`
    })
    .join("")
}
