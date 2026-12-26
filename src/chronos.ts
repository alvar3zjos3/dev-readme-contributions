import type { Options } from "./options.ts"
import type { Calendar } from "./streak.ts"
import { center, text } from "./svg.ts"

const day = 86400000
export function chronology(calendar: Calendar, today: string, from: string) {
  const first = Date.parse(from)
  const values = Array.from(
    { length: Math.max(1, 1 + (Date.parse(today) - first) / day) },
    (_, n) => calendar.get(new Date(first + n * day).toISOString().slice(0, 10)) ?? 0,
  )
  return { from, values }
}
export function archiveCard(calendar: Calendar, o: Options, stamp = "") {
  const p = o.palette,
    round = o.archive === "anillos"
  const year = Number(o.today.slice(0, 4))
  const from = calendar.created && calendar.created <= o.today ? calendar.created : `${year}-01-01`
  const start = Number(from.slice(0, 4))
  const count = year - start + 1
  const height = round ? 404 : 75 + count * 90
  let chart = "",
    sum = 0
  const peak = Math.max(1, ...calendar.values())
  for (let y = start; y <= year; y++) {
    const offset = (new Date(Date.UTC(y, 0, 1)).getUTCDay() + 6) % 7
    const row = y - start
    const bins = Array<string>(5).fill("")
    let total = 0
    const radius = 33 + (row * 126) / Math.max(1, count - 1)
    const weeks = Array<number>(54).fill(0)
    for (let i = 0; i < 366; i++) {
      const date = new Date(Date.UTC(y, 0, 1) + i * day).toISOString().slice(0, 10)
      if (date > o.today || !date.startsWith(String(y))) break
      if (date < from) continue
      const value = calendar.get(date) ?? 0
      const group = value ? Math.ceil(4 * Math.sqrt(value / peak)) : 0
      const week = Math.floor((i + offset) / 7)
      weeks[week] += value
      total += value
      bins[group] += `M${96 + week * 12} ${62 + row * 90 + ((i + offset) % 7) * 11}h10v9h-10Z`
    }
    sum += total
    if (round) {
      chart += `<circle cx="207" cy="213" r="${radius}" fill="none" stroke="${p.ring}" stroke-opacity=".13"/>`
      chart += `<g fill="${row % 2 ? p.fire : p.ring}">`
      for (const [w, n] of weeks.entries()) {
        if (!n) continue
        const t = (w / 54) * 2 * Math.PI
        chart += `<circle cx="${Math.round(207 + Math.sin(t) * radius)}" cy="${Math.round(213 - Math.cos(t) * radius)}" r="${1 + Math.round(3 * Math.sqrt(n / (7 * peak)))}"/>`
      }
      chart += "</g>"
      const x = 420 + Math.floor(row / 12) * 161,
        top = 69 + (row % 12) * 25
      chart +=
        text(String(y), x, top, row % 2 ? p.fire : p.ring, 14, 54, 700) +
        `<g text-anchor="end">${text(String(total), x + 133, top, p.sideLabels, 17, 78, 700)}</g>`
    } else {
      chart +=
        text(String(y), 19, 85 + row * 90, p.sideLabels, 21, 68, 700) +
        text(String(total), 19, 108 + row * 90, p.dates, 13, 71)
      bins.forEach((d, i) => {
        if (d)
          chart += `<path d="${d}" fill="${i === 4 ? p.fire : p.ring}" opacity="${[0.1, 0.35, 0.55, 0.8, 1][i]}"/>`
      })
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="${height}" viewBox="0 0 760 ${height}" role="img" lang="es"><title>Historia de @${o.user} · ${sum} contribuciones</title><rect width="760" height="${height}" rx="15" fill="${p.background.split(",")[1] ?? p.background}"/><g font-family="DejaVu Sans,sans-serif"><path d="M20 44H740" stroke="${p.stroke}"/><path d="M20 44H89" stroke="${p.ring}" stroke-width="3"/>${text("@" + o.user, 20, 32, p.sideLabels, 22, 328, 700)}${center(stamp ? "Sin actualizar · " + stamp.slice(0, 16) : from + " – " + o.today, 570, 31, p.dates, 14, 320)}${chart}</g></svg>`
}
