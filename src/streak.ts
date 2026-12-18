import { type Options, week } from "./options.ts"

export function shift(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const dayOfWeek = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()
export type Calendar = Map<string, number>
type Run = { start: string | null; end: string | null; length: number }
const empty = (): Run => ({ start: null, end: null, length: 0 })
export function calculate(calendar: Calendar, { today, mode, excluded }: Options) {
  const weekly = mode === "weekly"
  const period = (date: string) => (weekly ? shift(date, -dayOfWeek(date)) : date)
  let total = 0,
    first: string | null = null,
    current = empty(),
    longest = empty()
  const periods = new Map<string, number>()
  for (const date of [...calendar.keys()].sort()) {
    if (date > today) break
    const count = calendar.get(date) ?? 0
    if (count && !first) first = date
    total += count
    const key = period(date)
    periods.set(key, (periods.get(key) ?? 0) + count)
  }
  // Recorremos también los huecos sin actividad. El periodo en curso sigue abierto.
  const last = period(today)
  for (let key = first ? period(first) : last; key <= last; key = shift(key, weekly ? 7 : 1)) {
    if (periods.get(key) || (!weekly && current.length > 0 && excluded.includes(dayOfWeek(key)))) {
      current = { start: current.start ?? key, end: key, length: current.length + 1 }
      if (current.length > longest.length) longest = current
    } else if (key !== last) current = empty()
  }
  const recent = Array.from({ length: 28 }, (_, i) => calendar.get(shift(today, i - 27)) ?? 0)
  return {
    recent,
    mode,
    totalContributions: total,
    firstContribution: first,
    currentStreak: current,
    longestStreak: longest,
    excludedDays: excluded.map((i) => week[i]),
  }
}
export type Stats = ReturnType<typeof calculate>
