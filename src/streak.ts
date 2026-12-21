import { analyse } from "./analysis.ts"
import { type Options, week } from "./options.ts"

export type Breakdown = { commits: number; issues: number; pullRequests: number; reviews: number }
export type Calendar = Map<string, number> & { created?: string; breakdown?: Record<string, Breakdown> }
const dayMs = 86_400_000
const ordinal = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / dayMs
const isoDay = (day: number) => new Date(day * dayMs).toISOString().slice(0, 10)
const weekday = (day: number) => new Date(day * dayMs).getUTCDay()

export function shift(date: string, n: number) {
  return isoDay(ordinal(date) + n)
}

type Interval = { from: number; through: number }
function describe(interval: Interval | undefined, stride: number) {
  if (!interval) return { start: null, end: null, length: 0 }
  return {
    start: isoDay(interval.from),
    end: isoDay(interval.through),
    length: 1 + (interval.through - interval.from) / stride,
  }
}

export function calculate(calendar: Calendar, { today, mode, excluded, range, goal }: Options) {
  const cutoff = ordinal(today)
  const stride = mode === "weekly" ? 7 : 1
  const bucket = (day: number) => (stride === 1 ? day : day - weekday(day))
  const recent = Array<number>(28).fill(0)
  const active = new Set<number>()
  let totalContributions = 0
  let firstContribution: string | null = null
  for (const [date, count] of calendar) {
    if (!count || date > today || (range && date < range.from)) continue
    const day = ordinal(date)
    if (!Number.isInteger(day)) throw new RangeError("Fecha de actividad inválida.")
    totalContributions += count
    if (firstContribution === null || date < firstContribution) firstContribution = date
    const index = recent.length - 1 - (cutoff - day)
    if (index >= 0) recent[index] = count
    active.add(bucket(day))
  }

  // Los descansos solo pueden prolongar una racha iniciada por una contribución.
  // Set también visita los días añadidos durante la iteración, incluidos descansos consecutivos.
  if (stride === 1 && excluded.length) {
    const rest = new Set(excluded)
    for (const start of active) {
      const next = start + 1
      if (next <= cutoff && rest.has(weekday(next))) active.add(next)
    }
  }

  // Solo los periodos sin predecesor abren un tramo. Cada tramo se visita una vez.
  const last = bucket(cutoff)
  let current: Interval | undefined
  let best: Interval | undefined
  for (const from of active) {
    if (active.has(from - stride)) continue
    let through = from
    while (active.has(through + stride)) through += stride
    const length = through - from
    if (
      !best ||
      length > best.through - best.from ||
      (length === best.through - best.from && from < best.from)
    )
      best = { from, through }
    if (through >= last - stride) current = { from, through }
  }
  return {
    ...(range ? { report: analyse(calendar, range, goal) } : {}),
    recent,
    mode,
    totalContributions,
    firstContribution,
    currentStreak: describe(current, stride),
    longestStreak: describe(best, stride),
    excludedDays: excluded.map((i) => week[i]),
  }
}
export type Stats = ReturnType<typeof calculate>
