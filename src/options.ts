import { resolveTheme } from "./aliases.ts"
import { periods, timeWindow } from "./analysis.ts"
import { type Block, blocks } from "./blocks.ts"
import { cssColors } from "./colors.ts"
import { colorValue, frames, validTitle } from "./fields.ts"
import { rewards } from "./journey.ts"
import { wording } from "./language.ts"
import { themes } from "./themes.ts"

export class Failure extends Error {
  status: number
  retry?: number
  constructor(status: number, message: string, retry?: number) {
    super(message)
    this.status = status
    this.retry = retry
  }
}
function invalid() {
  return new Failure(400, "Revisa los parámetros de la tarjeta.")
}
const login = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i
export const week = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"]
const aliases = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
export const colorNames = {
  background: "del fondo",
  border: "del borde",
  stroke: "de los separadores",
  ring: "de los iconos principales",
  fire: "del gráfico y la mejor marca",
  currStreakNum: "de la cifra de la racha actual",
  sideNums: "del total y la mejor marca",
  currStreakLabel: "del título de la racha actual",
  sideLabels: "de los títulos del total y la mejor marca",
  dates: "de las fechas",
  excludeDaysLabel: "de los días de descanso",
}
const keys = Object.keys(colorNames) as (keyof typeof colorNames)[]
export const editions = [
  "atlas",
  "neon",
  "vinilo",
  "pasaporte",
  "polaroid",
  "tinta",
  "nave",
  "bonsai",
  "futbol",
  "arcade",
  "reloj-arena",
  "cristal",
  "periodico",
  "mariposa",
  "expedicion",
  "museo",
] as const
export type Edition = (typeof editions)[number]
export function isEdition(id: string): id is Edition {
  return editions.some((value) => value === id)
}
export const scenes = [
  "universo",
  "adn",
  "oceano",
  "arquitectura",
  "circuito",
  "vitral",
  "aurora",
  "metro",
  "espiral",
  "isla",
  "constelaciones",
  "ecualizador",
  "cascada",
  "prisma",
  "velocimetro",
  "pixel-city",
] as const
export type Scene = (typeof scenes)[number]
export function isScene(id: string): id is Scene {
  return scenes.some((s) => s === id)
}
export const extraLayouts = [
  "calendario",
  "ciudad",
  "circular",
  "solar",
  "montanas",
  "pixeles",
  "torres",
  "objetivos",
  "evolucion",
  "logros",
  "galaxia",
  "ondas",
  "reloj",
  "resumen",
  "bosque",
  "historial",
  "libre",
  ...scenes,
  ...editions,
] as const
export const styles = [
  "base",
  "aurora",
  "nebulosa",
  "cyberpunk",
  "glass",
  "holograma",
  "minimalista",
  "arcade",
  "blueprint",
  "galaxia",
  "liquido",
  "espacio",
  "pixel",
] as const
export const effects = [
  "auto",
  "neon",
  "particles",
  "counter",
  "flow",
  "pulse",
  "gradient",
  "draw",
  "weeks",
  "depth",
  "light",
  "transition",
  "celebrate",
  "rain",
  "snow",
] as const
export const fonts = ["sans", "jakarta", "mono", "serif"] as const
export const marks = [
  "default",
  "aportes",
  "actividad",
  "marca",
  "calendario",
  "reloj",
  "cambios",
  "propuestas",
  "bien",
  "sol",
  "luna",
] as const
export const layoutIds = [
  "panorama",
  "mosaico",
  "lista",
  "compacta",
  "anillo",
  "horizonte",
  "terminal",
  "relieve",
  "radar",
  "fases",
  "ruta",
  "ascenso",
  "billete",
  "panel",
  "medallas",
  "balance",
  ...extraLayouts,
] as const
const allowed = new Set([
  "blocks",
  "insights",
  "award",
  "archive",
  "story",
  "peer",
  "badge",
  "rotation",
  "tilt",
  "year",
  "period",
  "wrapped",
  "from",
  "to",
  "goal",
  "xp_per",
  "xp_active",
  "level_step",
  "monthly_goal",
  "active_goal",
  "style",
  "animation",
  "delay",
  "loop",
  "easing",
  "animation_seed",
  "keyframes",
  "animation_speed",
  "animation_duration",
  "animation_intensity",
  "font",
  "order",
  "total_icon",
  "current_icon",
  "longest_icon",
  "total_label",
  "current_label",
  "longest_label",
  "user",
  "mode",
  "layout",
  "theme",
  "type",
  "timezone",
  "locale",
  "starting_year",
  "exclude_days",
  "date_format",
  "shape",
  "card_width",
  "card_height",
  "border_radius",
  "hide_border",
  "hide_total_contributions",
  "hide_current_streak",
  "hide_longest_streak",
  "disable_animations",
  "short_numbers",
  ...keys,
])
export function paletteFor(params: URLSearchParams) {
  const id = resolveTheme(params.get("theme") ?? "carbon")
  const theme = id === "auto" ? "carbon" : id
  if (!Object.hasOwn(themes, theme)) throw new Failure(400, "Elige un tema del catálogo.")
  const palette = { ...themes[theme] }
  for (const k of keys) {
    const value = colorValue(params.get(k) ?? palette[k], cssColors, k === "background")
    if (!value)
      throw new Failure(
        400,
        `El color ${colorNames[k]} no es válido. Usa un hexadecimal como #A78BFA.${k === "currStreakLabel" ? " Para cambiar el texto usa current_label." : ""}`,
      )
    palette[k] = value
  }
  return palette
}
export function parse(params: URLSearchParams, now: Date) {
  if (params.toString().length > (params.has("blocks") ? 3700 : 2048)) throw invalid()
  params = new URLSearchParams(params)
  for (const key of ["speed", "duration", "intensity"]) {
    for (const v of params.getAll(key)) params.append("animation_" + key, v)
    params.delete(key)
  }
  for (const [key, value] of params)
    if (!allowed.has(key) || params.getAll(key).length !== 1 || !value || /\p{Cc}/u.test(value))
      throw invalid()
  const get = (k: string, d = "") => params.get(k) ?? d
  function one<const T extends string>(k: string, values: readonly T[]): T {
    const val = get(k, values[0])
    const found = values.find((value) => value === val)
    if (found === undefined) throw invalid()
    return found
  }
  function num(k: string, d: number, min: number, max: number) {
    const val = get(k, String(d))
    if (
      !(k === "border_radius" ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(val) ||
      Number(val) < min ||
      Number(val) > max
    )
      throw invalid()
    return Number(val)
  }
  const flag = (k: string) => one(k, ["false", "true"]) === "true"
  const user = get("user").toLowerCase()
  if (!login.test(user)) throw new Failure(400, "Escribe un usuario de GitHub válido, sin arroba.")
  let sequence: number[][]
  try {
    sequence = frames(get("keyframes"))
  } catch {
    throw new Failure(400, "Revisa los fotogramas de la tarjeta.")
  }
  const layout = one("layout", layoutIds)
  let pieces: Block[] = []
  if (params.has("blocks") && layout !== "libre")
    throw new Failure(400, "Usa los bloques con el diseño libre.")
  if (layout === "libre") {
    try {
      pieces = blocks(get("blocks"))
    } catch {
      throw new Failure(400, "Revisa el tamaño, el contenido y la posición de cada bloque.")
    }
  }
  const mode = one("mode", ["daily", "weekly"])
  const type = one("type", ["svg", "png", "json"])
  const requested = get("locale", "es").toLowerCase().replaceAll("_", "-")
  if (!/^[a-z]{2,3}(?:-[a-z]{4})?(?:-(?:[a-z]{2}|[0-9]{3}))?$/.test(requested)) throw invalid()
  const locale = requested.replace(/^mal(?=-|$)/, "ml")
  const text = wording(locale, mode === "weekly")
  if (!text) throw new Failure(400, "El idioma de la tarjeta no está disponible.")
  for (const [name, field] of [
    ["total_label", "total"],
    ["current_label", "current"],
    ["longest_label", "record"],
  ] as const) {
    const value = params.get(name)
    if (value === null) continue
    if (!validTitle(value))
      throw new Failure(400, "Escribe un título de entre 1 y 32 caracteres, sin controles de texto.")
    text[field] = value.trim()
  }
  try {
    Intl.getCanonicalLocales(locale)
  } catch {
    throw invalid()
  }
  const palette = paletteFor(params)
  const zone = get("timezone", "UTC")
  if (zone.length > 64 || !/^[-A-Za-z0-9+_/]+$/.test(zone)) throw invalid()
  let today: string
  try {
    today = new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now)
  } catch {
    throw new Failure(400, "La zona horaria no es válida.")
  }
  const actual = today
  const year = params.has("year") ? num("year", 2005, 2005, Number(today.slice(0, 4))) : undefined
  const advanced = extraLayouts.some((key) => key === layout)
  const dates = params.has("from") || params.has("to")
  const wrapped = one("wrapped", ["off", "readme", "social"])
  if (wrapped !== "off") {
    for (const key of params.keys())
      if (!["user", "type", "year", "period", "wrapped", "theme", "disable_animations", "goal"].includes(key))
        throw new Failure(400, "El resumen anual admite usuario, año, tema, meta, tipo y movimiento.")
    if (params.has("period") && params.get("period") !== "year") throw invalid()
  }
  const period =
    wrapped !== "off"
      ? "year"
      : params.has("period")
        ? one("period", [...periods, "custom"] as const)
        : dates
          ? "custom"
          : year
            ? "year"
            : advanced
              ? "365"
              : "all"
  if (dates && period !== "custom") throw invalid()
  if (year && period !== "year") throw new Failure(400, "Usa el año con el periodo anual.")
  if (advanced && period === "all") throw new Failure(400, "Este diseño necesita un periodo de hasta un año.")
  if (year && year < Number(today.slice(0, 4))) today = `${year}-12-31`
  function custom() {
    const from = get("from"),
      to = get("to")
    for (const d of [from, to]) {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
        d < "2005-01-01" ||
        d > today ||
        !Number.isFinite(Date.parse(d)) ||
        new Date(d).toISOString().slice(0, 10) !== d
      )
        throw new Failure(400, "Elige fechas válidas hasta hoy.")
    }
    const day = 86400000,
      length = (Date.parse(to) - Date.parse(from)) / day + 1
    if (length < 1 || length > 366) throw new Failure(400, "Elige entre 1 y 366 días en orden cronológico.")
    today = to
    const before = (n: number) => new Date(Date.parse(from) - n * day).toISOString().slice(0, 10)
    return { from, to, previousFrom: before(length), previousTo: before(1) }
  }
  const range = period === "custom" ? custom() : timeWindow(today, period)
  if (range && params.has("starting_year")) throw new Failure(400, "Elige un periodo o un año inicial.")
  const start = params.has("starting_year")
    ? num("starting_year", 2005, 2005, Number(today.slice(0, 4)))
    : undefined
  const story = one("story", ["off", "comparacion", "evolucion", "mes", "aniversario"])
  const badge = one("badge", ["off", "racha", "record", "activos", "nivel", "meta", "crecimiento"])
  const peer = get("peer").toLowerCase()
  if (story === "comparacion" ? !login.test(peer) || peer === user : peer !== "")
    throw new Failure(400, "Para comparar, elige dos usuarios distintos.")
  if (story !== "off" || badge !== "off") {
    const allowed = ["user", "type", "theme", story === "off" ? "badge" : "story"]
    if (peer) allowed.push("peer")
    if (story === "evolucion") allowed.push("disable_animations")
    if (badge === "meta") allowed.push("goal")
    if (type === "json" || [...params.keys()].some((k) => !allowed.includes(k))) throw invalid()
  }
  const archive = one("archive", ["off", "calendario", "anillos"])
  if (
    archive !== "off" &&
    (type === "json" || [...params.keys()].some((k) => !["user", "archive", "type", "theme"].includes(k)))
  )
    throw invalid()
  const award = get("award")
  if (
    award &&
    (!rewards.some((r) => r[0] === award) ||
      type === "json" ||
      [...params.keys()].some((k) => !["user", "award", "goal", "theme", "type"].includes(k)))
  )
    throw invalid()
  const insights = flag("insights")
  if (insights && (type !== "json" || range || start))
    throw new Failure(400, "El análisis requiere JSON y todo el historial.")
  const excluded = [
    ...new Set(
      get("exclude_days")
        .split(",")
        .filter(Boolean)
        .map((s) => {
          const v = s
            .trim()
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
          return Math.max(["dom", "lun", "mar", "mie", "jue", "vie", "sab"].indexOf(v), aliases.indexOf(v))
        }),
    ),
  ]
  if (excluded.includes(-1) || excluded.length === 7 || (mode === "weekly" && excluded.length))
    throw new Failure(400, "Revisa los días de descanso en la racha diaria.")
  const format = get("date_format", locale.split("-")[0] === "es" ? "j M[ Y]" : "")
  if (
    format.length > 24 ||
    !/^[-djmMnFYy /.,]*(?:\[[-djmMnFYy /.,]+\][-djmMnFYy /.,]*)?$/.test(format) ||
    (format !== "" && !/[djmMnFYy]/.test(format))
  )
    throw invalid()
  const hidden = [flag("hide_total_contributions"), flag("hide_current_streak"), flag("hide_longest_streak")]
  if (hidden.every(Boolean)) throw new Failure(400, "Deja visible al menos una métrica.")
  const shape = one("shape", [
    "standard",
    "square",
    "wide",
    "portrait",
    "mini",
    "banner",
    "transparent",
    "badge",
  ])
  const [width, height] = {
    standard: [495, layout === "compacta" ? 112 : 195],
    square: [495, 495],
    wide: [720, 195],
    portrait: [360, 480],
    mini: [495, 64],
    banner: [1000, 250],
    transparent: [495, layout === "compacta" ? 112 : 195],
    badge: [300, 52],
  }[shape]
  return {
    shape,
    user,
    actual,
    archive,
    story,
    peer,
    badge,
    award,
    insights,
    blocks: pieces,
    rotation: num("rotation", 45, 0, 360),
    tilt: num("tilt", 30, 10, 75),
    range,
    period,
    wrapped,
    scoring: {
      xp_per: num("xp_per", 1, 1, 100),
      xp_active: num("xp_active", 5, 0, 500),
      level_step: num("level_step", 100, 1, 10000),
      monthly_goal: num("monthly_goal", 100, 1, 1000000000),
      active_goal: num("active_goal", 15, 1, 31),
    },
    goal: num(
      "goal",
      period === "day" ? 5 : period === "week" ? 25 : period === "month" ? 100 : 1000,
      1,
      1000000000,
    ),
    style: one("style", styles),
    font: one("font", fonts),
    order: one("order", ["012", "021", "102", "120", "201", "210"]),
    icons: [one("total_icon", marks), one("current_icon", marks), one("longest_icon", marks)],
    sequence,
    effect: one("animation", effects),
    delay: num("delay", 0, 0, 10),
    loop: one("loop", ["true", "false", "1", "2", "3", "5"]),
    easing: one("easing", ["auto", "linear", "ease", "ease-in", "ease-out", "ease-in-out"]),
    seed: num("animation_seed", 0, 0, 999999),
    speed: one("animation_speed", ["1", "0.5", "1.5", "2"]),
    duration: one("animation_duration", ["auto", "2", "4", "6", "8"]),
    intensity: one("animation_intensity", ["normal", "low", "high"]),
    locale,
    text,
    mode,
    layout,
    type,
    palette,
    adaptive: get("theme").toLowerCase() === "auto",
    today,
    start,
    excluded,
    format,
    hidden,
    width: num("card_width", width, 300, 1200),
    height: num("card_height", height, shape === "mini" || shape === "badge" ? 48 : 100, 500),
    radius: num("border_radius", 14, 0, 248),
    border: !flag("hide_border"),
    animate: !flag("disable_animations"),
    short: flag("short_numbers"),
  }
}
export type Options = ReturnType<typeof parse>
export function authorize(user: string, list?: string, companion = user) {
  if (!list?.trim()) return
  const users = list
    .toLowerCase()
    .split(",")
    .map((x) => x.trim())
  if (!users.every((x) => login.test(x)) || !users.includes(user) || !users.includes(companion))
    throw new Failure(403, "Este perfil no está permitido.")
}
