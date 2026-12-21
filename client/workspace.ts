import { blocks } from "../src/blocks.ts"
export type Component = { kind: "card" | "heading" | "text"; value: string }
export type Board = { version: 2; title: string; columns: 1 | 2; items: Component[]; library: Component[] }
const clean = (s: unknown, n: number) =>
  typeof s === "string" && s.length <= n && !/[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(s)
export function card(query: string): Component {
  if (!clean(query, 3700) || !query) throw new Error()
  const q = new URLSearchParams(query)
  if (!/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(q.get("user") ?? "")) throw new Error()
  for (const [k, v] of q) {
    if (
      !/^[a-zA-Z][a-zA-Z0-9_]{0,40}$/.test(k) ||
      q.getAll(k).length !== 1 ||
      !clean(v, k === "blocks" ? 1500 : 100) ||
      !v ||
      ["type", "insights", "constructor", "prototype", "token"].includes(k.toLowerCase())
    )
      throw new Error()
  }
  if (q.has("blocks")) blocks(q.get("blocks") ?? "")
  return { kind: "card", value: q.toString() }
}
function entry(obj: Component): Component {
  if (obj.kind === "card") return card(obj.value)
  if (!["heading", "text"].includes(obj.kind) || !clean(obj.value, 180) || !obj.value.trim())
    throw new Error()
  return { kind: obj.kind, value: obj.value }
}
export function readBoard(raw: string): Board {
  if (raw.length > 160000) throw new Error()
  const b: Board = JSON.parse(raw)
  if (
    b.version !== 2 ||
    !clean(b.title, 60) ||
    ![1, 2].includes(b.columns) ||
    !Array.isArray(b.items) ||
    !Array.isArray(b.library) ||
    b.items.length > 12 ||
    b.library.length > 24
  )
    throw new Error()
  return {
    version: 2,
    title: b.title,
    columns: b.columns,
    items: b.items.map(entry),
    library: b.library.map(entry),
  }
}
export function description(item: Component) {
  if (item.kind !== "card") return item.value
  const q = new URLSearchParams(item.value)
  return `@${q.get("user")} · ${q.get("layout") ?? "panorama"} · ${q.get("theme") ?? "orbita"}`
}
export function markup(board: Board, origin: string) {
  const html = (s: string) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;")
  const lines: string[] = board.title.trim() ? [`<h2>${html(board.title)}</h2>`] : []
  let group: string[] = []
  function flush() {
    if (group.length) lines.push(`<p align="center">${group.join(" ")}</p>`)
    group = []
  }
  for (const item of board.items) {
    if (item.kind === "card") {
      const src = origin + "/api/v2/card?" + item.value
      group.push(
        `<img src="${html(src)}" alt="Actividad de ${html(description(item))}" width="${board.columns === 2 ? 48 : 100}%">`,
      )
      if (group.length === board.columns) flush()
    } else {
      flush()
      const tag = item.kind === "heading" ? "h3" : "p"
      lines.push(`<${tag}>${html(item.value)}</${tag}>`)
    }
  }
  flush()
  return lines.join("\n\n")
}

export const presets = [
  {
    name: "Panorámica",
    description: "Calendario, Universo, Metro y Logros",
    columns: 2,
    entries: [
      ["calendario", "orbita"],
      ["universo", "violeta-grafito"],
      ["metro", "papel"],
      ["logros", "pulso"],
    ],
  },
  {
    name: "En breve",
    description: "Resumen y Compacta",
    columns: 1,
    entries: [
      ["resumen", "tinta"],
      ["compacta", "nube"],
    ],
  },
  {
    name: "Órbita",
    description: "Sistema solar y Constelaciones",
    columns: 2,
    entries: [
      ["solar", "ocaso"],
      ["constelaciones", "violeta-grafito"],
    ],
  },
  {
    name: "Paisaje",
    description: "Ciudad 3D, Isla y Ondas",
    columns: 1,
    entries: [
      ["ciudad", "iris-prisma"],
      ["isla", "nube"],
      ["ondas", "tinta"],
    ],
  },
] as const
export function presetBoard(board: Board, user: string, index: number): Board {
  const preset = presets[index]
  if (!preset || board.items.length) throw new Error("Elige una plantilla para un panel vacío.")
  return {
    ...board,
    columns: preset.columns,
    items: preset.entries.map(([layout, theme]) =>
      card(new URLSearchParams({ user, layout, theme }).toString()),
    ),
  }
}
// Se guarda la configuración, nunca las respuestas de GitHub ni las URL temporales.
export function timeline(initial: Board) {
  const states = [JSON.stringify(initial)]
  let cursor = 0
  let typing = false
  return {
    get before() {
      return cursor > 0
    },
    get after() {
      return cursor + 1 < states.length
    },
    record(board: Board, title = false) {
      const state = JSON.stringify(board)
      if (states[cursor] !== state) {
        states.splice(cursor + 1)
        if (title && typing) states[cursor] = state
        else {
          states.push(state)
          cursor++
          if (states.length > 31) {
            states.shift()
            cursor--
          }
        }
      }
      typing = title
    },
    move(step: -1 | 1): Board {
      const next = cursor + step
      if (!states[next]) throw new RangeError("No hay más cambios.")
      cursor = next
      typing = false
      return JSON.parse(states[cursor])
    },
  }
}

export function panelLink(board: Board, origin: string) {
  if (!board.items.length || board.items.length > 6 || board.items.some((i) => i.kind !== "card"))
    return { message: "Admite entre una y seis tarjetas, sin textos intercalados." }
  const path = new URL("/api/v2/panel.svg", origin)
  path.searchParams.set("columns", String(board.columns))
  const users = new Set<string>(),
    dates = new Set<string>()
  for (const item of board.items) {
    const q = new URLSearchParams(item.value)
    users.add(q.get("user")?.toLowerCase() ?? "")
    if (q.has("starting_year") || q.has("wrapped"))
      return { message: "Usa HTML para resúmenes anuales o tarjetas con año inicial." }
    dates.add(q.get("to") ?? q.get("year") ?? "")
    path.searchParams.append("card", item.value)
  }
  if (users.size !== 1 || dates.size !== 1)
    return { message: "Usa la misma cuenta y fecha de corte en todas las tarjetas." }
  if (path.href.length > 4096) return { message: "El enlace es demasiado largo. Usa el código HTML." }
  return {
    url: path.href,
    message:
      "Se incluyen las tarjetas en orden, sin el título del panel. La imagen se actualiza al consultarla. Los efectos de movimiento se pausan y el tema automático usa su variante oscura.",
  }
}
