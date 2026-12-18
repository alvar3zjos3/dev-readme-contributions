import { type Icon, icon } from "./icons.ts"
import type { Options } from "./options.ts"
import type { Stats } from "./streak.ts"

export function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}
function date(value: string, o: Options) {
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
function fit(value: string, limit: number, size: number) {
  return Array.from(value).length * size * 0.62 > limit
    ? `textLength="${limit}" lengthAdjust="spacingAndGlyphs"`
    : ""
}
function text(value: string, x: number, y: number, color: string, size: number, limit: number, weight = 400) {
  return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" ${fit(value, limit, size)}>${escapeXml(value)}</text>`
}
function symbol(name: Icon, x: number, y: number, color: string) {
  return `<g transform="translate(${x} ${y})" stroke="${color}">${icon(name)}</g>`
}
export function render(s: Stats, o: Options, previous?: string) {
  const p = o.palette
  const [angle, ...stops] = p.background.split(",")
  const background = stops.length ? "url(#degradado)" : p.background
  const gradient = stops.length
    ? `<defs><linearGradient id="degradado" gradientTransform="rotate(${angle} .5 .5)">${stops.map((stop, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${stop}"/>`).join("")}</linearGradient></defs>`
    : ""
  const weekly = s.mode === "weekly"
  const spanish = o.locale.split("-")[0] === "es"
  const empty = spanish ? "Sin actividad" : "—"
  const range = (run: Stats["currentStreak"]) =>
    run.start && run.end
      ? run.start === run.end
        ? date(run.start, o)
        : `${date(run.start, o)} – ${date(run.end, o)}`
      : empty
  const format = new Intl.NumberFormat(o.locale, {
    notation: o.short ? "compact" : "standard",
    maximumFractionDigits: o.short ? 1 : 0,
  })
  const rows = [
    {
      label: o.text[0],
      value: s.totalContributions,
      detail: s.firstContribution ? (spanish ? "Desde " : "") + date(s.firstContribution, o) : empty,
    },
    { label: o.text[weekly ? 3 : 1], value: s.currentStreak.length, detail: range(s.currentStreak) },
    { label: o.text[weekly ? 4 : 2], value: s.longestStreak.length, detail: range(s.longestStreak) },
  ]
  const desc = rows
    .filter((_, i) => !o.hidden[i])
    .map((c) => `${c.label}: ${c.value}, ${c.detail}`)
    .join(". ")
  const height = 195 + (s.excludedDays.length ? 19 : 0)
  const peak = Math.max(1, ...s.recent)
  const bars = s.recent
    .map((count, i) => {
      const h = count ? 4 + Math.round(34 * Math.sqrt(count / peak)) : 2
      return `<rect x="${249 + i * 8}" y="${81 - h}" rx="1.5" width="5" height="${h}" fill="${count ? p.fire : p.stroke}"/>`
    })
    .join("")
  const animation =
    o.animate && o.type === "svg" ? '<animate attributeName="opacity" from=".5" to="1" dur=".3s"/>' : ""
  const stamp = previous
    ? `${spanish ? "Sin actualizar · " : ""}${previous.slice(0, 16).replace("T", " ")} UTC`
    : ""
  const header = previous
    ? symbol("error", 240, 13, p.ring) + text(stamp, 268, 28, p.dates, 11, 205)
    : text(date(o.today, o), 376, 28, p.dates, 11, 100)
  let body = `${symbol(s.totalContributions ? "aportes" : "vacio", 21, 13, p.ring)}${text(`@${o.user}`, 49, 28, p.sideLabels, 14, previous ? 180 : 310, 700)}${header}`
  if (!o.hidden[0]) {
    const total = rows[0]
    body +=
      text(format.format(total.value), 21, 66, p.sideNums, 31, 205, 700) +
      text(total.label, 22, 83, p.sideLabels, 13, 210, 600) +
      text(total.detail, 22, 99, p.dates, 11, 210) +
      `<g>${animation}${bars}</g>` +
      text(spanish ? "Últimos 28 días" : "28 d", 249, 99, p.dates, 11, 214)
  }
  const visible = [1, 2].filter((i) => !o.hidden[i])
  visible.forEach((i, j) => {
    const row = rows[i]
    const y = (o.hidden[0] ? 45 : 110) + ((j + 0.5) * (183 - (o.hidden[0] ? 45 : 110))) / visible.length
    const label = i === 1 ? p.currStreakLabel : p.sideLabels
    body +=
      `<path stroke="${p.stroke}" d="M22 ${y - 18}H471"/>` +
      symbol(i === 1 ? "actividad" : "marca", 21, y - 10, i === 1 ? p.ring : p.fire) +
      text(row.label, 50, y + 5, label, 14, 146, 600) +
      text(format.format(row.value), 206, y + 6, i === 1 ? p.currStreakNum : p.sideNums, 19, 61, 700) +
      text(row.detail, 280, y + 4, p.dates, 12, 190)
  })
  const excluded = o.excluded.map((n) =>
    new Intl.DateTimeFormat(o.locale, { weekday: "short", timeZone: "UTC" }).format(
      new Date(Date.UTC(2023, 0, n + 1)),
    ),
  )
  if (excluded.length)
    body += text(o.text[5].replace("{days}", excluded.join(o.text[6])), 22, 198, p.excludeDaysLabel, 12, 446)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${o.height}" role="img" aria-labelledby="titulo detalle" lang="${escapeXml(o.locale)}">
  <title id="titulo">${escapeXml(o.text[0])} · @${escapeXml(o.user)}</title><desc id="detalle">${escapeXml(stamp ? `${stamp}. ${desc}` : desc)}</desc>${gradient}
  <rect x=".5" y=".5" width="${o.width - 1}" height="${o.height - 1}" rx="${o.radius}" fill="${background}" stroke="${o.border ? p.border : "none"}"/>
  <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 495 ${height}" font-family="DejaVu Sans, Arial, sans-serif">${body}</svg>
</svg>`
}
