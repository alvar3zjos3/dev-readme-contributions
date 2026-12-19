import { resolveTheme } from "./aliases.ts"
import { cssColors } from "./colors.ts"
import { colorValue, validTitle } from "./fields.ts"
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
] as const
const allowed = new Set([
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
  const theme = resolveTheme(params.get("theme") ?? "orbita")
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
  if (params.toString().length > 2048) throw invalid()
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
  const layout = one("layout", layoutIds)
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
  const start = params.has("starting_year")
    ? num("starting_year", 2005, 2005, Number(today.slice(0, 4)))
    : undefined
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
  return {
    user,
    locale,
    text,
    mode,
    layout,
    type,
    palette,
    today,
    start,
    excluded,
    format,
    hidden,
    width: num("card_width", 495, 300, 1200),
    height: num("card_height", layout === "compacta" ? 112 : 195, 100, 500),
    radius: num("border_radius", 14, 0, 248),
    border: !flag("hide_border"),
    animate: !flag("disable_animations"),
    short: flag("short_numbers"),
  }
}
export type Options = ReturnType<typeof parse>
export function authorize(user: string, list?: string) {
  if (!list?.trim()) return
  const users = list
    .toLowerCase()
    .split(",")
    .map((x) => x.trim())
  if (!users.every((x) => login.test(x)) || !users.includes(user))
    throw new Failure(403, "Este perfil no está permitido.")
}
