import colors from "./colors.json" with { type: "json" }
import labels from "./labels.json" with { type: "json" }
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
  background: "Fondo",
  border: "Borde",
  stroke: "Separadores",
  ring: "Iconos principales",
  fire: "Gráfico y mejor marca",
  currStreakNum: "Cifra de la racha actual",
  sideNums: "Total y mejor marca",
  currStreakLabel: "Título de la racha actual",
  sideLabels: "Títulos del total y la mejor marca",
  dates: "Fechas",
  excludeDaysLabel: "Días de descanso",
}
const keys = Object.keys(colorNames) as (keyof typeof colorNames)[]
const allowed = new Set([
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
function color(value: string, gradient = false): string {
  if (gradient && value.includes(",")) {
    const [angle, ...stops] = value.split(",")
    if (!/^\d{1,3}$/.test(angle) || Number(angle) > 360 || stops.length < 2 || stops.length > 5)
      throw invalid()
    return [angle, ...stops.map((stop) => color(stop))].join(",")
  }
  if (/^#?(?:[a-f0-9]{3,4}|[a-f0-9]{6}|[a-f0-9]{8})$/i.test(value)) return `#${value.replace("#", "")}`
  if (colors.includes(value.toLowerCase())) return value.toLowerCase()
  throw invalid()
}
export function paletteFor(params: URLSearchParams) {
  const theme = (params.get("theme") ?? "orbita").toLowerCase().replaceAll("_", "-")
  if (!Object.hasOwn(themes, theme)) throw new Failure(400, "Elige un tema del catálogo.")
  const palette = { ...themes[theme as keyof typeof themes] }
  for (const k of keys) palette[k] = color(params.get(k) ?? palette[k], k === "background")
  return palette
}
export function parse(params: URLSearchParams, now: Date) {
  if (params.toString().length > 2048) throw invalid()
  for (const [key, value] of params)
    if (!allowed.has(key) || params.getAll(key).length !== 1 || !value || /\p{Cc}/u.test(value))
      throw invalid()
  const get = (k: string, d = "") => params.get(k) ?? d
  function one(k: string, values: string[]) {
    const val = get(k, values[0])
    if (!values.includes(val)) throw invalid()
    return val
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
  const layout = one("layout", ["panorama", "mosaico", "lista", "compacta"])
  const mode = one("mode", ["daily", "weekly"])
  const type = one("type", ["svg", "png", "json"])
  const requested = get("locale", "es").toLowerCase().replaceAll("_", "-")
  if (!/^[a-z]{2,3}(?:-[a-z]{4})?(?:-(?:[a-z]{2}|[0-9]{3}))?$/.test(requested)) throw invalid()
  const base = requested.split("-")[0]
  const alias = base === "sr" ? "sr-cyrl" : base === "zh" ? "zh-hans" : base
  const key = [requested, requested.split("-").slice(0, 2).join("-"), alias].find((k) =>
    Object.hasOwn(labels, k),
  )
  if (!key) throw new Failure(400, "El idioma de la tarjeta no está disponible.")
  const text = labels[key as keyof typeof labels]
  const locale = requested === "mal" ? "ml" : requested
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
  const format = get("date_format", text[7])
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
