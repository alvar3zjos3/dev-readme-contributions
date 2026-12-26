import { rank } from "./analysis.ts"
import type { Options } from "./options.ts"
import { type Calendar, calculate, shift } from "./streak.ts"
import { center, escapeXml, text } from "./svg.ts"

export const storyMotion =
  "@media(prefers-reduced-motion:no-preference){.history{animation:timeline 7s linear infinite}}@keyframes timeline{0%{stroke-dashoffset:1000}75%,100%{stroke-dashoffset:0}}"
function profile(c: Calendar, o: Options) {
  const stats = calculate(c, o)
  const start = c.created && c.created <= o.today ? c.created : o.today
  const months = new Map<string, number>(),
    year = o.today.slice(0, 4)
  let active = 0,
    annual = 0,
    peak = 0,
    best = "",
    monthDays = 0
  const recent = Array.from({ length: 28 }, (_, i) => c.get(shift(o.today, i - 27)) ?? 0)
  const month = o.today.slice(0, 7)
  const last = shift(month + "-01", -1)
  const until =
    last.slice(0, 8) + String(Math.min(Number(o.today.slice(8)), Number(last.slice(8)))).padStart(2, "0")
  let previous = 0
  for (let d = start; d <= o.today; d = shift(d, 1)) {
    const n = c.get(d) ?? 0
    if (n) active++
    if (d.startsWith(year)) annual += n
    if (d.startsWith(month) && n) {
      monthDays++
      if (n > peak) {
        peak = n
        best = d
      }
    }
    if (d.startsWith(last.slice(0, 7)) && d <= until) previous += n
    const key = d.slice(0, 7)
    months.set(key, (months.get(key) ?? 0) + n)
  }
  const total = stats.totalContributions,
    days = (Date.parse(o.today) - Date.parse(start)) / 86400000 + 1
  const age = Number(year) - Number(start.slice(0, 4)) - Number(o.today.slice(5) < start.slice(5))
  return {
    start,
    age,
    total,
    active,
    recent,
    annual,
    percent: Math.round((100 * active) / days),
    record: stats.longestStreak.length,
    streak: stats.currentStreak.length,
    monthDays,
    peak,
    best,
    previous,
    month: months.get(month) ?? 0,
    series: [...months.values()],
    level: rank(total, active, o.scoring).level,
  }
}
export function storyCard(c: Calendar, other: Calendar | undefined, o: Options, stamp = "") {
  const a = profile(c, o),
    p = o.palette
  const ink = p.sideLabels,
    accent = p.ring,
    muted = p.dates,
    mark = p.fire
  const synced = stamp ? "Sin actualizar · " + stamp.slice(0, 16) : o.today
  function frame(title: string, w: number, h: number, body: string) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" lang="es"><title>${escapeXml(title)} · @${o.user}</title><rect width="100%" height="100%" rx="${h < 70 ? 9 : 18}" fill="${p.background.split(",")[1] ?? p.background}"/><g font-family="DejaVu Sans,sans-serif">${body}</g></svg>`
  }
  if (o.badge !== "off") {
    const growth = a.previous ? Math.round((100 * (a.month - a.previous)) / a.previous) : null
    const [label, value] = {
      racha: ["Racha actual", a.streak],
      record: ["Mejor racha", a.record],
      activos: ["Días activos", a.active],
      nivel: ["Nivel", a.level],
      meta: ["Meta anual", Math.floor((100 * a.annual) / o.goal) + " %"],
      crecimiento: ["Cambio mensual", growth === null ? "Sin base" : (growth > 0 ? "+" : "") + growth + " %"],
    }[o.badge]
    return frame(
      label + " · " + value,
      254,
      stamp ? 58 : 36,
      `<path d="M143 0H245Q254 0 254 9V27Q254 36 245 36H131Z" fill="${accent}" opacity=".15"/><path d="M132 4l-9 28m14-28-9 28" stroke="${accent}" opacity=".75"/>` +
        center(String(label), 64, 23, ink, 13, 108, 700) +
        center(String(value), 196, 24, accent, 17, 100, 700) +
        (stamp ? center(synced, 127, 51, muted, 11, 240) : ""),
    )
  }
  const head = (label: string) =>
    `<path d="M22 14V33M28 14V33" stroke="${accent}" stroke-width="3"/><path d="M22 43H570" stroke="${p.stroke}"/>` +
    text(label, 42, 32, ink, 20, 309, 700) +
    `<g text-anchor="end">${text(synced, 570, 31, muted, 12, 212)}</g>`
  function bars(
    values: number[],
    max: number,
    x: number,
    y: number,
    width: number,
    h: number,
    color: string,
  ) {
    const step = width / values.length
    return values
      .map((n, i) => {
        const size = Math.max(2, Math.round((h * n) / max))
        return `<rect x="${x + Math.round(i * step)}" y="${y - size}" width="${Math.max(1, Math.floor(step * 0.65))}" height="${size}" rx="2" fill="${color}" opacity="${n ? 1 : 0.18}"/>`
      })
      .join("")
  }
  if (other) {
    const b = profile(other, o)
    const peak = Math.max(1, ...a.recent, ...b.recent)
    let panel = head("Perfiles · últimos 28 días") + `<path d="M294 55V226" stroke="${p.stroke}"/>`
    for (const [i, s] of [a, b].entries()) {
      const x = 22 + 292 * i,
        color = i ? mark : accent
      panel +=
        text("@" + (i ? o.peer : o.user), x, 67, color, 17, 252, 700) +
        bars(s.recent, peak, x, 141, 253, 59, color)
      panel +=
        text(s.total + " aportes históricos", x, 175, ink, 16, 252, 700) +
        text(s.percent + " % de días activos desde el alta", x, 198, muted, 13, 254) +
        text(`Racha ${s.streak} · Récord ${s.record}`, x, 222, color, 14, 254, 700)
    }
    return frame("Comparación con @" + o.peer, 592, 244, panel)
  }
  let content = head("@" + o.user)
  if (o.story === "mes") {
    const values = Array.from(
      { length: Number(o.today.slice(8)) },
      (_, i) => c.get(o.today.slice(0, 8) + String(i + 1).padStart(2, "0")) ?? 0,
    )
    content +=
      text("Mes en curso · " + o.today.slice(0, 7), 22, 69, accent, 16, 249, 700) +
      text(a.month + " aportes", 22, 113, ink, 36, 235, 700) +
      text(a.monthDays + " días activos", 22, 143, muted, 15, 222) +
      bars(values, Math.max(1, a.peak), 257, 146, 313, 84, accent)
    content += text(
      a.peak ? `Mejor día · ${a.best} · ${a.peak} aportes` : "Todavía sin actividad este mes",
      22,
      190,
      mark,
      16,
      536,
      700,
    )
    return frame("Resumen mensual", 592, 212, content)
  }
  if (o.story === "aniversario") {
    const length = (Date.parse(o.today) - Date.parse(a.start)) / 86400000
    const label = a.age
      ? a.age + (a.age === 1 ? " año" : " años")
      : length + (length === 1 ? " día" : " días")
    content += `<circle cx="121" cy="136" r="66" fill="${accent}" opacity=".09"/>`
    for (let i = 0; i < 32; i++) {
      const t = (i * Math.PI) / 16
      content += `<circle cx="${Math.round(121 + Math.cos(t) * 76)}" cy="${Math.round(136 + Math.sin(t) * 76)}" r="${i % 4 ? 2 : 5}" fill="${i % 4 ? accent : mark}"/>`
    }
    content +=
      center(label, 121, 136, ink, 24, 124, 700) +
      center("en GitHub", 121, 158, accent, 13, 127) +
      text("Desde " + a.start, 244, 86, muted, 16, 317) +
      text(a.total + " aportes", 244, 131, ink, 36, 318, 700) +
      text(a.active + " días activos", 244, 163, accent, 17, 316) +
      text("Mejor racha · " + a.record, 244, 192, mark, 15, 316)
    return frame("Aniversario de GitHub", 592, 238, content)
  }
  const peak = Math.max(1, a.total)
  let sum = 0,
    line = "M22 179"
  for (const [i, n] of a.series.entries()) {
    sum += n
    line += `L${22 + Math.round(((i + 1) * 546) / a.series.length)} ${179 - Math.round((93 * sum) / peak)}`
  }
  if (o.type === "svg" && o.animate) content += `<style>${storyMotion}</style>`
  content +=
    text("Aportes acumulados por mes", 22, 66, muted, 14, 324) +
    center(String(a.total), 502, 66, ink, 22, 136, 700)
  content +=
    `<path d="M22 110H568M22 145H568M22 180H568" stroke="${p.stroke}" stroke-dasharray="2 4"/><path d="${line}V181H22Z" fill="${accent}" opacity=".08"/><path class="history" d="${line}" fill="none" stroke="${accent}" stroke-width="4" stroke-linejoin="round" pathLength="1000" stroke-dasharray="1000"/>` +
    text(a.start, 22, 207, muted, 13, 161) +
    center(o.today, 517, 207, muted, 13, 110)
  return frame("Evolución de la actividad", 592, 227, content)
}
