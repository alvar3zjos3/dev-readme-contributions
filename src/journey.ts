import type { Options } from "./options.ts"
import type { Calendar } from "./streak.ts"
import { center, escapeXml, symbol, text } from "./svg.ts"

const ranks = [
  "Aprendiz",
  "Explorador",
  "Constructor",
  "Especialista",
  "Arquitecto",
  "Maestro",
  "Leyenda",
  "Élite",
]
export const levels = [1, 10, 20, 30, 40, 50, 75, 100]
export const titleFor = (n: number) =>
  ranks[
    Math.max(
      0,
      levels.findLastIndex((level) => n >= level),
    )
  ]
export const rewards = [
  ["estreno", "Primer día", "Común", 1],
  ["semana", "Siete días activos", "Común", 7],
  ["mes", "Treinta días activos", "Poco común", 30],
  ["centena", "Cien días activos", "Rara", 100],
  ["constancia", "365 días activos", "Épica", 365],
  ["milenio", "Mil días activos", "Legendaria", 1000],
  ["objetivo", "Meta anual", "Especial", 0],
] as const
const day = 86400000
const iso = (n: number) => new Date(n).toISOString().slice(0, 10)
export function journey(calendar: Calendar, today: string, goal: number) {
  const at = Date.parse(today)
  const monday = iso(at - ((new Date(at).getUTCDay() + 6) % 7) * day)
  const year = today.slice(0, 4)
  let active = 0,
    week = 0,
    days = 0,
    yearTotal = 0
  const unlocked = new Map<string, string>()
  const events = [...calendar].filter(([d, n]) => n && d <= today).sort(([a], [b]) => (a < b ? -1 : 1))
  for (const [date, value] of events) {
    active++
    if (date >= monday) {
      week += value
      days++
    }
    if (date.startsWith(year)) yearTotal += value
    for (const [id, , , target] of rewards) {
      if (!unlocked.has(id) && (target ? active >= target : yearTotal >= goal)) unlocked.set(id, date)
    }
  }
  return {
    year,
    yearTotal,
    monday,
    week,
    days,
    collection: rewards.map(([id, label, rarity, target]) => ({
      id,
      label,
      rarity,
      unlock: unlocked.get(id) ?? null,
      value: target ? active : yearTotal,
      goal: target || goal,
    })),
  }
}

export function awardCard(data: ReturnType<typeof journey>, o: Options, stamp = "") {
  const badge = data.collection.find((b) => b.id === o.award)
  if (!badge) throw new Error()
  const p = o.palette
  const state = badge.unlock ? "Desbloqueado el " + badge.unlock : "En progreso"
  const message = badge.label + " · " + state
  const length = Math.min(1, badge.value / badge.goal) * 321
  const background = p.background.split(",")
  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="140" viewBox="0 0 495 140" role="img" aria-labelledby="nombre" lang="es"><title id="nombre">${escapeXml(message)} · @${o.user}</title><rect width="495" height="140" rx="18" fill="${background[1] ?? background[0]}"/><g font-family="DejaVu Sans,sans-serif"><path d="M60 14L100 36V82L60 104L20 82V36Z" fill="${p.ring}" fill-opacity=".09" stroke="${p.ring}"/><path d="M60 21L94 40V78L60 97L26 78V40Z" fill="none" stroke="${p.ring}" stroke-dasharray="1 3"/>${symbol(badge.unlock ? "marca" : "reloj", 38, 39, p.ring, 44)}${center(badge.rarity, 60, 117, p.dates, 11, 101)}${text("@" + o.user, 121, 28, p.dates, 13, 342, 700)}${text(badge.label, 121, 58, p.sideNums, 23, 340, 700)}${text(state + " · " + badge.value + " / " + badge.goal, 121, 83, p.sideLabels, 13, 340)}<rect x="121" y="98" width="321" height="6" rx="3" fill="${p.stroke}"/><rect x="121" y="98" width="${length}" height="6" rx="3" fill="${p.ring}"/>${stamp ? text("Sin actualizar · " + stamp.slice(0, 16), 121, 128, p.dates, 11, 340) : ""}</g></svg>`
}
