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
export type Layer = [number, boolean, string, number, boolean, boolean]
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
  ["fondo", 0, 0, 8, 8, "", "", ""],
  ["icono", 3, 0, 2, 2, "", "latido", "actividad"],
  ["racha", 1, 2, 6, 3, "", "", ""],
  ["insignia", 1, 5, 6, 2, "", "brillo", ""],
  ["calendario", 9, 0, 15, 4, "", "", ""],
  ["total", 9, 4, 7, 4, "", "", ""],
  ["mejor", 16, 4, 8, 4, "", "", ""],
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
      if (!Array.isArray(style) || style.length !== 6) throw new Error()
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
      ![x, y, w, h].every(Number.isInteger) ||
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
      (caption !== "" && !validTitle(caption)) ||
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
