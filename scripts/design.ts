import { isEdition, isScene, layoutIds } from "../src/options.ts"

// Ilustración de portada. La silueta es decorativa e independiente del calendario del perfil.
export function relief() {
  const tiles = []
  const bodies = []
  const tones = [
    ["#242424", "#161616", "#101010"],
    ["#393939", "#232323", "#171717"],
    ["#525252", "#333333", "#222222"],
    ["#5c5c5c", "#3a3a3a", "#242424"],
    ["#878787", "#626262", "#3e3e3e"],
    ["#aaaaaa", "#8a8a8a", "#585858"],
    ["#c7c7c7", "#a0a0a0", "#717171"],
    ["#e4e4e4", "#bebebe", "#8e8e8e"],
  ]
  const sizes = [4, 9, 16, 24, 38, 53, 70, 94, 119, 150, 182]
  for (const [level, height] of sizes.entries()) {
    for (const [tone, [top, left, right]] of tones.entries()) {
      if ((level > 4 && tone < 3) || (level < 2 && tone > 4)) continue
      const edge = tone >= 4 ? "#e3e3e3" : "#b8b8b8"
      bodies.push(
        `<g id="block-${level}-${tone}" stroke-linejoin="round"><path fill="${left}" d="M-18 0 0 9v${height}l-18-9Z"/><path fill="${right}" d="M18 0 0 9v${height}l18-9Z"/><path fill="url(#shade)" d="M-18 0 0 9 18 0v${height}l-18 9-18-9Z"/><path fill="${top}" stroke="${edge}" stroke-opacity="${tone >= 4 ? 0.55 : 0.18}" stroke-width=".85" d="M0-9 18 0 0 9-18 0Z"/></g>`,
      )
    }
  }
  const noise = (x: number, y: number) => {
    const n = Math.sin(52.137 * x + 19.2 * y + 3.1) * 14396.68
    return n - Math.floor(n)
  }
  for (let row = 0; row < 28; row++)
    for (let i = 0; i < 17; i++) {
      const j = row - i
      if (j < 0 || j >= 12) continue
      const x = 339 + (i - j - 2.5) * 20
      const y = 114 + row * 10
      const r = noise(i, j),
        s = noise(j + 4, i)
      const peak = (a: number, b: number, w: number) => Math.exp(-((i - a) ** 2 + (j - b) ** 2) / w)
      const signal = peak(7, 4, 10) + 0.9 * peak(12, 6, 6) + 0.76 * peak(4, 8, 5) + 0.6 * peak(14, 2, 4)
      if (signal < 0.16 && r < 0.19) continue
      const hot = signal > 0.44 + (r - 0.55) * 0.76 || s > 0.96
      const level = hot
        ? Math.min(10, Math.max(2, Math.round(signal * (3.5 + 7 * s))))
        : Math.round(s * s * 3 + signal)
      const tone = hot ? Math.min(7, 3 + Math.round(level * 0.32 + r * 1.35)) : Math.floor(r * 2.35)
      tiles.push(`<use href="#block-${level}-${tone}" x="${x}" y="${y - sizes[level]}"/>`)
    }
  return `<svg viewBox="0 0 680 436" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
  <linearGradient id="shade" x2="0" y2="1"><stop stop-color="#090909" stop-opacity="0"/><stop offset="1" stop-color="#090909" stop-opacity=".46"/></linearGradient>
  <pattern id="grid" width="40" height="20" patternUnits="userSpaceOnUse" x="9" y="4"><path d="M0 10 20 0 40 10 20 20Z" stroke="#7c7c7c" stroke-opacity=".38" stroke-width=".75"/><circle cx="20" r="1.5" fill="#a7a7a7"/></pattern>
  <radialGradient id="fade"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
  <mask id="faded"><ellipse cx="340" cy="252" rx="356" ry="180" fill="url(#fade)"/></mask>
  ${bodies.join("")}</defs>
  <path mask="url(#faded)" fill="url(#grid)" d="M0 0h680v436H0z"/>
  <g stroke="#8a8a8a" stroke-dasharray="2 6" opacity=".6"><path d="M99 270V133M489 204V45M309 225V30M589 234V135"/></g>
  <g fill="#adadad"><circle cx="99" cy="133" r="2"/><circle cx="489" cy="45" r="2"/><circle cx="309" cy="30" r="2"/><circle cx="589" cy="135" r="2"/></g>
  ${tiles.join("")}</svg>`
}

export function header(version: string, editor = false) {
  const links =
    '<a href="/generador">Editor</a><a href="/galeria">Galería</a><a href="/estadisticas">Estadísticas</a><a href="/temas">Temas</a><a href="/documentacion">Guía</a>'
  const badge = editor
    ? `<button type="button" class="version" id="releases" aria-haspopup="dialog" aria-label="Versiones del proyecto, v${version}">v${version}</button>`
    : `<a class="version" href="/versiones">v${version}</a>`
  return `<a class="skip" href="#contenido">Saltar al contenido</a><header><nav aria-label="Principal">
  <a class="brand" translate="no" href="/"><img src="/icon.svg" width="36" height="36" alt="">Dev Readme <span>Contributions</span></a>
  ${badge}<div class="nav-links">${links}</div>
  <a class="repo" href="https://github.com/alvar3zjos3/dev-readme-contributions" aria-label="Repositorio de GitHub"><!-- i:repositorio --><span>GitHub</span><!-- i:salir --></a>
  <button class="menu-button" aria-label="Abrir navegación" popovertarget="navigation"><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 5h18M2 11h18M2 17h18"/></svg></button>
  <div id="navigation" popover>${links}<a href="/versiones">Versiones</a><a href="/estado">Estado del servicio</a></div>
  </nav></header>`
}

export function layouts() {
  const designs: Record<(typeof layoutIds)[number], [string, string]> = {
    atlas: ["Atlas", "Curvas de nivel a partir de las aportaciones por tramo."],
    neon: ["Neón", "Letrero luminoso y perfil eléctrico del periodo."],
    vinilo: ["Vinilo", "Cada pista del disco muestra la intensidad de un tramo."],
    pasaporte: ["Pasaporte", "Sellos de los cinco logros del periodo."],
    polaroid: ["Polaroid", "Paisaje instantáneo de máximos y mínimos de actividad."],
    tinta: ["Tinta", "Grabado monocromo de actividad por intervalos."],
    nave: ["Nave", "Panel de vuelo con telemetría diaria."],
    bonsai: ["Bonsái", "La copa crece con las contribuciones y el tronco con los días activos."],
    futbol: ["Fútbol", "Marcador con los meses de la temporada y sus aportes."],
    arcade: ["Arcade", "Una recreativa con una fila de invasores por nivel de actividad."],
    "reloj-arena": ["Reloj de arena", "Arena de la primera mitad arriba y de la segunda abajo."],
    cristal: ["Cristal", "Prismas superpuestos con alturas proporcionales a los aportes."],
    periodico: ["Periódico", "Portada con la actividad destacada en columnas."],
    mariposa: [
      "Mariposa",
      "Actividad anterior en el ala izquierda y actual en la derecha, con escala común.",
    ],
    expedicion: ["Expedición", "Ruta de avance hacia la meta, con cuatro campamentos."],
    museo: ["Museo", "Colección de trofeos iluminada por tus logros."],
    universo: [
      "Universo",
      "Cada día ocupa un lugar en los brazos de una galaxia. Los puntos crecen con los aportes.",
    ],
    adn: ["ADN", "Doble hélice con una conexión por intervalo y más intensidad en los tramos activos."],
    oceano: ["Océano", "Tres olas siguen los aportes de los tramos recientes."],
    arquitectura: ["Arquitectura", "Cada torre representa un tramo. Su altura refleja la actividad."],
    circuito: ["Circuito", "La actividad ilumina las pistas hacia el procesador."],
    vitral: ["Vitral", "Facetas coloreadas según el volumen de cada tramo."],
    aurora: ["Aurora", "Cortinas de luz que siguen la evolución de las contribuciones."],
    metro: ["Metro", "Una estación por mes. Las estaciones con mayor actividad son más grandes."],
    espiral: ["Espiral", "Desde el centro hacia fuera, cada punto representa un día."],
    isla: ["Isla", "El relieve de la isla muestra la actividad por intervalos."],
    constelaciones: [
      "Constelaciones",
      "Las estrellas de los días consecutivos con actividad se unen por trazos.",
    ],
    ecualizador: ["Ecualizador", "Cada barra muestra la intensidad relativa de un intervalo."],
    cascada: ["Cascada", "Los caudales verticales crecen según los aportes por tramo."],
    prisma: ["Prisma", "Los prismas muestran los totales de cada mes."],
    velocimetro: ["Velocímetro", "La aguja indica el porcentaje alcanzado de tu objetivo."],
    "pixel-city": ["Pixel City", "Cada edificio de píxeles resume un tramo de actividad."],
    calendario: [
      "Calendario",
      "Un cuadro por día, de lunes a domingo. La intensidad indica cuántas contribuciones hubo.",
    ],
    ciudad: ["Ciudad 3D", "Una torre por día. La altura crece con la actividad de cada fecha."],
    torres: [
      "Torres 3D",
      "Totales por mes en columnas tridimensionales. El primer y el último mes pueden ser parciales.",
    ],
    objetivos: ["Objetivos", "Progreso hacia la meta de contribuciones del periodo."],
    evolucion: [
      "Evolución",
      "La línea muestra los totales mensuales del periodo y las barras los del anterior, en orden.",
    ],
    logros: ["Logros", "Se iluminan los hitos alcanzados. Los días activos no tienen que ser consecutivos."],
    galaxia: ["Galaxia", "Cada estrella representa un día activo. Las más altas tienen más aportes."],
    ondas: [
      "Ondas",
      "Amplitud proporcional al total de cada intervalo, en hasta 56 grupos de días consecutivos.",
    ],
    reloj: [
      "Reloj",
      "Totales por día de la semana. El lunes está arriba y los días avanzan en sentido horario.",
    ],
    resumen: [
      "Resumen",
      "Días activos, constancia, promedio, máximo diario, periodo anterior y estimación anual.",
    ],
    bosque: ["Bosque", "Un árbol por mes y una hoja por cada día con actividad."],
    historial: ["Historial", "Máximo de días activos consecutivos dentro de cada mes, sin contar descansos."],
    circular: ["Circular", "Los meses siguen el sentido horario desde arriba. Cada punto representa un día."],
    solar: ["Sistema solar", "Cada planeta representa un mes. Su tamaño indica la actividad."],
    montanas: [
      "Montañas",
      "Altura según los aportes de cada bloque de siete días. La silueta tenue corresponde al periodo anterior.",
    ],
    pixeles: [
      "Píxeles",
      "Los días se agrupan por mes. Cada columna de píxeles empieza el día 1 y termina el 31.",
    ],
    libre: ["Libre", "Abre el constructor para colocar textos, métricas y gráficos sobre el lienzo."],
    panorama: ["Panorama", "Curva de contribuciones de los últimos 28 días."],
    mosaico: ["Mosaico", "Un cuadro por día, de izquierda a derecha."],
    lista: ["Lista", "Cada cifra con sus fechas en una fila."],
    compacta: ["Compacta", "Solo los títulos y las cifras en 112 píxeles de alto."],
    anillo: ["Anillo", "Progreso de la racha actual respecto a la mejor."],
    horizonte: ["Horizonte", "Una barra por cada uno de los últimos 28 días."],
    terminal: ["Terminal", "Tus estadísticas en una consola de comandos."],
    relieve: ["Relieve", "Bloques en perspectiva con la actividad de cada día."],
    radar: ["Radar", "Actividad por día de la semana durante los últimos 28 días."],
    fases: ["Fases", "Cada luna se ilumina según los días activos de esa semana."],
    ruta: ["Ruta", "Sigue los puntos hasta el círculo que marca hoy."],
    ascenso: ["Ascenso", "Suma acumulada de los últimos 28 días."],
    billete: ["Billete", "Una entrada con una barra por cada día."],
    panel: ["Panel", "Cifras en un marcador mecánico con fechas."],
    medallas: ["Medallas", "Cada métrica tiene su propia insignia."],
    balance: ["Balance", "Compara las contribuciones de dos periodos de 14 días."],
  }
  return layoutIds
    .map((value, i) => {
      const [name, description] = designs[value]
      return `<label data-group="${i < 8 ? "clasicos" : i < 16 ? "creativos" : isEdition(value) ? "autor" : isScene(value) ? "escenas" : "anuales"}"><input name="layout" type="radio" value="${value}" data-theme="${gallery[value]}" data-tip="${description}"${i === 0 ? " checked" : ""}><span aria-hidden="true" class="sample"></span>${name}</label>`
    })
    .join("")
}

// La guía y el selector comparten la misma paleta de muestra por composición.
export const gallery: Record<(typeof layoutIds)[number], string> = {
  libre: "carbon",
  atlas: "marea-carbon",
  neon: "pulso",
  vinilo: "granate-eclipse",
  pasaporte: "papel",
  polaroid: "duna-marfil",
  tinta: "positivo",
  nave: "verano",
  bonsai: "otono",
  futbol: "marea-tormenta",
  arcade: "azafran-carbon",
  "reloj-arena": "cobre",
  cristal: "glaciar-tormenta",
  periodico: "positivo",
  mariposa: "algodon-eclipse",
  expedicion: "duna-noche",
  museo: "miel-carbon",
  universo: "iris-tormenta",
  adn: "arrecife-carbon",
  oceano: "verano",
  arquitectura: "titanio-carbon",
  circuito: "glaciar-eclipse",
  vitral: "coral-sombra",
  aurora: "cristal-aurora",
  metro: "papel",
  espiral: "cometa-carbon",
  isla: "marea-noche",
  constelaciones: "tinta",
  ecualizador: "lava-carbon",
  cascada: "cobalto",
  prisma: "rosa",
  velocimetro: "mandarina-carbon",
  "pixel-city": "azafran-tormenta",
  calendario: "carbon",
  ciudad: "carbon",
  circular: "pizarra-noche",
  solar: "azafran-carbon",
  montanas: "cobalto",
  pixeles: "granate-sombra",
  torres: "cobre",
  objetivos: "miel-eclipse",
  evolucion: "marea-carbon",
  logros: "otono",
  galaxia: "tinta",
  ondas: "coral-carbon",
  reloj: "plata",
  resumen: "acero",
  bosque: "glaciar-noche",
  historial: "papel",
  panorama: "carbon",
  mosaico: "glaciar-carbon",
  lista: "positivo",
  compacta: "acero",
  anillo: "lava-carbon",
  horizonte: "cobalto",
  terminal: "negativo",
  relieve: "cobre",
  radar: "verano",
  fases: "tinta",
  ruta: "marea-carbon",
  ascenso: "otono",
  billete: "papel",
  panel: "plata",
  medallas: "miel-carbon",
  balance: "arrecife-noche",
}

// Curvas de nivel del fondo de la portada. Las líneas comparten la misma cuadrícula de control.
export function landscape() {
  const lines = Array.from({ length: 64 }, (_, i) => {
    const t = i / 63
    const y = 120 + t * 212
    const h = (n: number) => Math.round(n)
    const v = Math.sin(Math.PI * t)
    const d = `M0 ${h(y + 75)}C150 ${h(y + 86)} 177 ${h(y - 87 + 165 * t)} 300 ${h(y - 15 + 99 * v)}S500 ${h(y - 168 + 278 * t)} 634 ${h(y - 56 + 45 * v)}S820 ${h(y + 66 - 186 * t)} 934 ${h(y - 12 + 78 * t)}`
    return `<path opacity="${(0.28 + 0.55 * v).toFixed(2)}" d="${d}"/>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 934 480" fill="none">
    <defs><linearGradient id="luz"><stop stop-color="#111" stop-opacity="0"/><stop offset=".35" stop-color="#7c7c7c"/><stop offset=".62" stop-color="#eee"/><stop offset=".86" stop-color="#aaa"/><stop offset="1" stop-color="#292929" stop-opacity="0"/></linearGradient></defs>
    <g stroke="url(#luz)" stroke-width=".92">${lines.join("")}</g></svg>`
}
