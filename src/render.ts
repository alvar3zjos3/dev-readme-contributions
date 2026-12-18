import { dial, mosaic, panorama, relief, skyline } from "./charts.ts"
import { type Icon, icon } from "./icons.ts"
import { motionCss } from "./motion.ts"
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
function symbol(name: Icon, x: number, y: number, color: string, size = 20) {
  return `<g transform="translate(${x} ${y})" color="${color}">${icon(name, size)}</g>`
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
  const compact = o.layout === "compacta"
  const height = (compact ? 112 : 195) + (s.excludedDays.length ? 19 : 0)
  const recentTotal = format.format(s.recent.reduce((n, x) => n + x, 0))
  const moving = o.animate && o.type === "svg"
  const style = moving ? `<style>${motionCss(o.layout)}</style>` : ""
  const stamp = previous
    ? `${spanish ? "Sin actualizar · " : ""}${previous.slice(0, 16).replace("T", " ")} UTC`
    : ""
  const header = previous
    ? symbol("error", 240, 13, p.ring) + text(stamp, 268, 28, p.dates, 11, 205)
    : text(date(o.today, o), 376, 28, p.dates, 11, 100)
  const terminal = o.layout === "terminal"
  const avatar = terminal
    ? `<circle cx="21" cy="23" r="4" fill="${p.fire}"/><circle cx="35" cy="23" r="4" fill="${p.ring}"/><circle cx="49" cy="23" r="4" fill="${p.dates}"/>`
    : symbol(s.totalContributions ? "aportes" : "vacio", 21, 13, p.ring)
  let body = `<g class="emblema">${avatar}</g>${text(`@${o.user}`, terminal ? 69 : 49, 28, p.sideLabels, 14, previous ? 155 : 296, 700)}${header}`
  const selected = rows.map((metric, i) => ({ ...metric, i })).filter((row) => !o.hidden[row.i])
  const mark = (i: number): Icon => (i === 0 ? "aportes" : i === 1 ? "actividad" : "marca")
  const hue = (i: number) => (i === 1 ? p.ring : p.fire)
  const labelColor = (i: number) => (i === 1 ? p.currStreakLabel : p.sideLabels)
  const numberColor = (i: number) => (i === 1 ? p.currStreakNum : p.sideNums)
  const span = spanish ? "Últimos 28 días" : "28 d"
  const line = (x: number, y: number, x2: number, y2: number) =>
    `<path stroke="${p.stroke}" stroke-width="1" opacity=".8" d="M${x} ${y}L${x2} ${y2}"/>`
  const badge = (i: number, x: number, y: number) => symbol(mark(i), x, y, hue(i), 18)
  const center = (
    value: string,
    x: number,
    y: number,
    color: string,
    size: number,
    limit: number,
    weight = 400,
  ) => `<g text-anchor="middle">${text(value, x, y, color, size, limit, weight)}</g>`
  if (compact) {
    const step = 457 / selected.length
    body += line(21, 43, 474, 43)
    if (moving)
      body += `<path class="guia" d="M21 43H474" pathLength="100" stroke="${p.ring}" stroke-width="3" stroke-linecap="round" stroke-dasharray="22 116"/>`
    selected.forEach(({ i, label, value }, index) => {
      const x = 22 + step * index
      if (index) body += line(x - 9, 58, x - 9, 94)
      body +=
        symbol(mark(i), x, 55, hue(i), 17) +
        text(label, x + 23, 68, labelColor(i), 11, step - 35, 600) +
        text(format.format(value), x, 95, numberColor(i), 23, step - 16, 700)
    })
  } else if (o.layout === "lista") {
    const step = 139 / selected.length
    selected.forEach(({ i, label, value, detail }, index) => {
      const top = 41 + step * index,
        y = top + step / 2
      if (moving)
        body += `<rect class="fila f${index}" x="14" y="${top + 2}" width="467" height="${step - 4}" rx="7" opacity="0" fill="${hue(i)}"/>`
      body +=
        line(22, top, 473, top) +
        symbol(mark(i), 22, y - 10, hue(i)) +
        text(label, 52, y + 4, labelColor(i), 13, 146, 600) +
        text(format.format(value), 211, y + 6, numberColor(i), 19, 70, 700) +
        text(detail, 295, y + 4, p.dates, 11, 175)
    })
  } else if (o.layout === "terminal") {
    body += line(0, 42, 495, 42)
    body += '<g font-family="DejaVu Sans Mono,ui-monospace,monospace">'
    const step = 110 / selected.length
    selected.forEach(({ i, label, value, detail }, index) => {
      const y = 49 + step * (index + 0.5)
      body +=
        text("❯", 22, y + 4, hue(i), 14, 15, 700) +
        text(label, 46, y + 4, labelColor(i), 13, 164, 600) +
        text("=", 220, y + 4, p.dates, 13, 14) +
        text(format.format(value), 245, y + 5, numberColor(i), 16, 72, 700) +
        text(detail, 330, y + 4, p.dates, 11, 143)
    })
    body +=
      text("❯", 22, 178, p.ring, 14, 15, 700) +
      `<rect class="cursor" x="46" y="166" width="10" height="14" fill="${p.fire}"/></g>`
  } else if (o.layout === "anillo") {
    const main = selected.find((row) => row.i === 1) ?? selected[0]
    const rest = selected.filter((m) => m !== main)
    const x = rest.length ? 103 : 247
    const ratio =
      main.i === 1 && !o.hidden[2] && s.longestStreak.length
        ? s.currentStreak.length / s.longestStreak.length
        : undefined
    body +=
      dial(x, 111, ratio, p) +
      badge(main.i, x - 9, 74) +
      center(format.format(main.value), x, 122, numberColor(main.i), 28, 80, 700) +
      center(main.label, x, 140, labelColor(main.i), 10, 72, 600)
    rest.forEach(({ i, label, value, detail }, index) => {
      const y = rest.length === 1 ? 112 : 78 + index * 68
      if (index) body += line(192, 111, 472, 111)
      body +=
        badge(i, 192, y - 19) +
        text(label, 218, y - 5, labelColor(i), 13, 165, 600) +
        text(detail, 218, y + 15, p.dates, 11, 167) +
        center(format.format(value), 429, y + 8, numberColor(i), 25, 82, 700)
    })
  } else if (o.layout === "horizonte") {
    const step = 452 / selected.length
    selected.forEach(({ i, label, value, detail }, index) => {
      const x = 22 + index * step
      const y = o.hidden[0] ? 92 : 57
      body +=
        badge(i, x, y - 14) +
        text(label, x + 23, y, labelColor(i), 11, step - 33, 600) +
        text(format.format(value), x, y + 30, numberColor(i), 25, step - 12, 700)
      if (o.hidden[0]) body += text(detail, x, y + 52, p.dates, 11, step - 15)
    })
    if (!o.hidden[0])
      body +=
        skyline(s.recent, p) +
        text(span, 22, 179, p.dates, 11, 325) +
        text(recentTotal, 419, 179, p.ring, 12, 54, 700)
  } else if (o.layout === "relieve" || o.layout === "mosaico") {
    const left = o.layout === "mosaico"
    const x = o.hidden[0] ? 110 : left ? 242 : 22
    const step = 138 / selected.length
    selected.forEach(({ i, label, value, detail }, index) => {
      const y = 43 + step * (index + 0.5)
      const width = left ? 229 : 205
      if (index) body += line(x, y - step / 2, x + width, y - step / 2)
      body +=
        badge(i, x, y - 10) +
        text(label, x + 25, y - 3, labelColor(i), 11.5, width - 95, 600) +
        text(detail, x + 25, y + 13, p.dates, 10, width - 90) +
        center(format.format(value), x + width - 30, y + 6, numberColor(i), 18, 63, 700)
    })
    if (!o.hidden[0]) {
      body += left ? mosaic(s.recent, p) : relief(s.recent, p)
      const start = left ? 22 : 270
      const baseline = left ? 171 : 182
      body +=
        text(span, start, baseline, p.dates, 11, 116) +
        text(recentTotal, start + 133, baseline, p.ring, 13, 57, 700)
    }
  } else {
    if (!o.hidden[0]) {
      const t = rows[0]
      if (selected.length === 1) body += '<g transform="translate(0 29)">'
      body +=
        text(t.label, 22, 57, p.sideLabels, 12, 175, 500) +
        text(format.format(t.value), 20, 92, p.sideNums, 35, 172, 700) +
        text(t.detail, 22, 110, p.dates, 10.5, 176)
      body += panorama(s.recent, p, moving)
      body += text(span, 207, 110, p.dates, 10.5, 166) + text(recentTotal, 424, 110, p.ring, 11, 42, 700)
      if (selected.length === 1) body += "</g>"
    }
    const streaks = selected.filter((m) => m.i !== 0)
    const top = o.hidden[0] ? 48 : 124
    if (streaks.length) body += line(22, top, 473, top)
    streaks.forEach(({ i, label, value, detail }, index) => {
      const x = 22 + index * 237,
        y = o.hidden[0] ? 107 : 159
      if (index) body += line(245, y - 20, 245, y + 20)
      body +=
        `<rect x="${x}" y="${y - 20}" width="39" height="39" rx="12" fill="${hue(i)}" opacity=".135"/>` +
        symbol(mark(i), x + 8, y - 12, hue(i), 23) +
        text(label, x + 49, y - 5, labelColor(i), 12, 153, 600)
      const n = format.format(value)
      const offset = Math.min(67, Math.max(21, n.length * 13 + 7))
      body +=
        text(n, x + 49, y + 17, numberColor(i), 18, offset - 6, 700) +
        text(detail, x + 49 + offset, y + 16, p.dates, 10, 162 - offset)
    })
  }

  const excluded = o.excluded.map((n) =>
    new Intl.DateTimeFormat(o.locale, { weekday: "short", timeZone: "UTC" }).format(
      new Date(Date.UTC(2023, 0, n + 1)),
    ),
  )
  if (excluded.length)
    body += text(
      o.text[5].replace("{days}", excluded.join(o.text[6])),
      22,
      height - 11,
      p.excludeDaysLabel,
      12,
      446,
    )
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${o.height}" role="img" aria-labelledby="titulo detalle" lang="${escapeXml(o.locale)}">
  <title id="titulo">${escapeXml(o.text[0])} · @${escapeXml(o.user)}</title><desc id="detalle">${escapeXml(stamp ? `${stamp}. ${desc}` : desc)}</desc>${style}${gradient}
  <rect x=".5" y=".5" width="${o.width - 1}" height="${o.height - 1}" rx="${o.radius}" fill="${background}" stroke="${o.border ? p.border : "none"}"/>
  <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 495 ${height}" font-family="DejaVu Sans, Arial, sans-serif">${body}</svg>
</svg>`
}
