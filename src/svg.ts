import { type Icon, icon } from "./icons.ts"
import type { Options } from "./options.ts"

export function date(value: string, o: Options) {
  const [year, month, day] = value.split("-")
  const same = year === o.today.slice(0, 4)
  const local = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(o.locale, { ...options, timeZone: "UTC" }).format(new Date(value))
  if (!o.format) return local({ day: "numeric", month: "short", year: same ? undefined : "numeric" })
  const parts: Record<string, string> = {
    Y: year,
    y: year.slice(-2),
    m: month,
    n: String(+month),
    d: day,
    j: String(+day),
    F: local({ month: "long" }),
    M: local({ month: "short" }).replace(".", ""),
  }
  return o.format.replace(/\[([^\]]+)\]/, same ? "" : "$1").replace(/[YymndjFM]/g, (key) => parts[key])
}

export function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}
function fit(value: string, limit: number, size: number) {
  return Array.from(value).length * size * 0.62 > limit
    ? `textLength="${limit}" lengthAdjust="spacingAndGlyphs"`
    : ""
}
export function text(
  value: string,
  x: number,
  y: number,
  color: string,
  size: number,
  limit: number,
  weight = 400,
) {
  return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" ${fit(value, limit, size)}>${escapeXml(value)}</text>`
}
export function symbol(name: Icon, x: number, y: number, color: string, size = 20) {
  return `<g transform="translate(${x} ${y})" color="${color}">${icon(name, size)}</g>`
}
export const center = (
  value: string,
  x: number,
  y: number,
  color: string,
  size: number,
  limit: number,
  weight = 400,
) => `<g text-anchor="middle">${text(value, x, y, color, size, limit, weight)}</g>`
