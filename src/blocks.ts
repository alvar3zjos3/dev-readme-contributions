import { validTitle } from "./fields.ts"

// Coordenadas en una retícula de 24 columnas y 8 filas situada bajo la cabecera.
export const kinds = {
  total: "Contribuciones",
  racha: "Racha actual",
  mejor: "Mejor racha",
  activos: "Días activos",
  grafico: "Gráfico",
  calendario: "Calendario",
  meta: "Meta",
  texto: "Texto",
  icono: "Icono",
  insignia: "Insignia",
  fondo: "Fondo",
} as const
export const symbols = [
  "aportes",
  "actividad",
  "marca",
  "calendario",
  "sol",
  "luna",
  "reloj",
  "cambios",
  "propuestas",
  "bien",
] as const
export type Kind = keyof typeof kinds
// Opacidad, sombra, segundo color, grupo, bloqueo y visibilidad.
// Giro, máscara, recorte porcentual, grosor, borde y luz de la segunda capa.
export type Finish = [number, "rect" | "round" | "ellipse" | "diamond", number, number, string, string]
export const finish = (b: Block): Finish => b[8]?.[6] ?? [0, "rect", 0, 0, "ffffff", ""]
export type Layer = [number, boolean, string, number, boolean, boolean, Finish?]
export type Block = [Kind, number, number, number, number, string, string, string, Layer?]
export const layer = (b: Block): Layer => b[8] ?? [100, false, "", 0, false, false]
export function translate(list: Block[], active: Block, x: number, y: number) {
  const group = layer(active)[3]
  const targets = list.filter((b) => b === active || (group && layer(b)[3] === group))
  if (targets.some((b) => layer(b)[4])) return
  const limit = (v: number, i: 1 | 2, max: number) =>
    Math.max(
      ...targets.map((b) => -b[i]),
      Math.min(v, ...targets.map((b) => max - b[i] - b[(i + 2) as 3 | 4])),
    )
  const dx = limit(x - active[1], 1, 24)
  const dy = limit(y - active[2], 2, 8)
  for (const b of targets) {
    b[1] += dx
    b[2] += dy
  }
}
export const initial: Block[] = [
  ["fondo", 0, 0, 15, 8, "", "", ""],
  ["icono", 16, 0, 2, 2, "", "latido", "actividad"],
  ["racha", 18, 0, 6, 3, "", "", ""],
  ["insignia", 16, 6, 8, 2, "", "brillo", ""],
  ["calendario", 1, 4, 13, 4, "", "", ""],
  ["total", 1, 0, 13, 4, "", "", ""],
  ["mejor", 16, 3, 8, 3, "", "", ""],
]
export function blocks(raw: string): Block[] {
  if (!raw) return structuredClone(initial)
  if (raw.length > 1500 || encodeURIComponent(raw).length > 2600) throw new Error()
  const list = JSON.parse(raw)
  if (!Array.isArray(list) || list.length > 12) throw new Error()
  let charts = 0
  for (const block of list) {
    if (!Array.isArray(block) || (block.length !== 8 && block.length !== 9)) throw new Error()
    if (block.length === 9) {
      const style = block[8]
      if (!Array.isArray(style) || ![6, 7].includes(style.length)) throw new Error()
      if (style.length === 7) {
        const fx = style[6]
        if (!Array.isArray(fx) || fx.length !== 6) throw new Error()
        const [turn, shape, clip, width, stroke, light] = fx
        if (
          !Number.isInteger(turn) ||
          Math.abs(turn) > 180 ||
          !["rect", "round", "ellipse", "diamond"].includes(shape) ||
          !Number.isInteger(clip) ||
          clip < 0 ||
          clip > 40 ||
          !Number.isInteger(width) ||
          width < 0 ||
          width > 6 ||
          typeof stroke !== "string" ||
          !/^([a-fA-F0-9]{6})$/.test(stroke) ||
          typeof light !== "string" ||
          !/^([a-fA-F0-9]{6})?$/.test(light)
        )
          throw new Error()
      }
      const [alpha, shadow, second, group, locked, hidden] = style
      if (
        !Number.isInteger(alpha) ||
        alpha < 0 ||
        alpha > 100 ||
        typeof second !== "string" ||
        !/^([a-fA-F0-9]{6})?$/.test(second) ||
        !Number.isInteger(group) ||
        group < 0 ||
        group > 4 ||
        ![shadow, locked, hidden].every((v) => typeof v === "boolean")
      )
        throw new Error()
    }
    const [kind, x, y, w, h, tone, motion, caption] = block
    if (
      typeof kind !== "string" ||
      !Object.hasOwn(kinds, kind) ||
      ![x, y, w, h].every((n) => typeof n === "number" && Number.isInteger(n * 4)) ||
      x < 0 ||
      y < 0 ||
      w < 1 ||
      h < 1 ||
      x + w > 24 ||
      y + h > 8 ||
      typeof tone !== "string" ||
      !/^([a-fA-F0-9]{6})?$/.test(tone) ||
      !["", "latido", "brillo", "flotar"].includes(motion) ||
      typeof caption !== "string" ||
      (caption !== "" &&
        !validTitle(caption) &&
        !(
          kind === "texto" &&
          caption.length <= 100 &&
          /\{\{(username|contributions|longest_streak|goal_percentage)\}\}/.test(caption) &&
          !/[\p{Cc}\p{Cs}\p{Bidi_Control}\uFFFE\uFFFF]/u.test(caption)
        )) ||
      (kind === "icono" && !symbols.some((s) => s === caption))
    )
      throw new Error()
    if (kind === "calendario" && ++charts > 2) throw new Error()
  }
  return list
}
export function geometry([, x, y, w, h]: Block) {
  return { x: 18 + x * 19.125, y: 41 + y * 18, w: w * 19.125 - 3, h: h * 18 - 3 }
}

export const quarter = (n: number) => Math.round(n * 4) / 4
// Conserva las capas exteriores y reparte el espacio libre. Las capas fijas no se desplazan.
export function distribute(items: Block[], axis: 1 | 2) {
  const ordered = items.filter((b) => !layer(b)[4] && !layer(b)[5]).sort((a, b) => a[axis] - b[axis])
  const last = ordered.at(-1),
    size = axis === 1 ? 3 : 4
  if (!last || ordered.length < 3) return false
  let p = ordered[0][axis]
  const gap = (last[axis] + last[size] - p - ordered.reduce((n, b) => n + b[size], 0)) / (ordered.length - 1)
  if (gap < 0) return false
  for (const b of ordered) {
    b[axis] = quarter(p)
    p += b[size] + gap
  }
  return true
}
export function snap(list: Block[], b: Block, axis: 1 | 2, pos: number) {
  const size = axis === 1 ? 3 : 4
  const anchors = (n: number, w: number) => [n, n + w / 2, n + w]
  const marks = [
    ...anchors(0, axis === 1 ? 24 : 8),
    ...list.filter((v) => v !== b && !layer(v)[5]).flatMap((v) => anchors(v[axis], v[size])),
  ]
  const candidates = anchors(pos, b[size]).flatMap((v) => marks.map((m) => m - v))
  const offset = candidates.reduce((a, v) => (Math.abs(a) <= Math.abs(v) ? a : v))
  return quarter(pos + (Math.abs(offset) < 0.22 ? offset : 0))
}
export function responsiveTemplate(tall: boolean): Block[] {
  return tall
    ? [
        ["texto", 0, 0, 24, 1.5, "", "", "Hola, soy {{username}}"],
        ["grafico", 0, 1.5, 24, 3, "", "brillo", ""],
        ["total", 0, 4.5, 8, 2, "", "", ""],
        ["racha", 8, 4.5, 8, 2, "", "", ""],
        ["mejor", 16, 4.5, 8, 2, "", "", ""],
        ["meta", 0, 6.5, 24, 1.5, "", "", "{{goal_percentage}} %"],
      ]
    : structuredClone(initial)
}
