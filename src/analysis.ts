import { chronology } from "./chronos.ts"
import { forecast } from "./forecast.ts"
import { journey, levels, titleFor } from "./journey.ts"
import type { Calendar } from "./streak.ts"

export const periods = ["all", "day", "week", "month", "365", "year"] as const
const ms = 86400000
const iso = (n: number) => new Date(n).toISOString().slice(0, 10)
const shift = (date: string, days: number) => iso(Date.parse(date) + days * ms)
const span = (start: string, end: string) => 1 + (Date.parse(end) - Date.parse(start)) / ms

// Un año en curso se compara hasta el mismo día del año anterior, con ajuste de febrero.
export function timeWindow(today: string, period: (typeof periods)[number]) {
  if (period === "all") return
  const year = Number(today.slice(0, 4))
  if (period === "year") {
    const suffix = today.slice(4) === "-02-29" ? "-02-28" : today.slice(4)
    return {
      from: `${year}-01-01`,
      to: today,
      previousFrom: `${year - 1}-01-01`,
      previousTo: `${year - 1}${suffix}`,
    }
  }
  const n = { day: 1, week: 7, month: 30, "365": 365 }[period]
  return {
    from: shift(today, 1 - n),
    to: today,
    previousFrom: shift(today, 1 - 2 * n),
    previousTo: shift(today, -n),
  }
}
type Window = NonNullable<ReturnType<typeof timeWindow>>
type Month = { key: string; total: number; active: number; best: number }
function series(calendar: Calendar, start: string, end: string) {
  const months: Month[] = []
  const values: number[] = []
  const weekdays = Array<number>(7).fill(0)
  let run = 0,
    total = 0,
    active = 0,
    peak = 0,
    record: string | null = null
  const length = span(start, end)
  for (let i = 0; i < length; i++) {
    const date = shift(start, i)
    const count = calendar.get(date) ?? 0
    const key = date.slice(0, 7)
    let month = months.at(-1)
    if (!month || month.key !== key) {
      month = { key, total: 0, active: 0, best: 0 }
      months.push(month)
      run = 0
    }
    values.push(count)
    weekdays[(new Date(date).getUTCDay() + 6) % 7] += count
    month.total += count
    total += count
    if (count > 0) {
      active++
      month.active++
      month.best = Math.max(month.best, ++run)
    } else run = 0
    if (count > peak) {
      peak = count
      record = date
    }
  }
  return { values, months, weekdays, total, active, peak, record }
}
function pace(calendar: Calendar, end: string, days: number) {
  const count = (offset: number) =>
    Array.from({ length: days }, (_, i) => calendar.get(shift(end, -offset - i)) ?? 0)
  const now = count(0),
    last = count(days)
  const sum = (v: number[]) => v.reduce((n, x) => n + x, 0)
  const prior = sum(last),
    total = sum(now)
  return {
    total,
    prior,
    active: now.filter(Boolean).length,
    previousActive: last.filter(Boolean).length,
    change: prior ? Math.round(((total - prior) * 1000) / prior) / 10 : null,
  }
}
function strongestWeek(calendar: Calendar, start: string, end: string) {
  let total = 0,
    best = 0,
    from: string | null = null
  for (let d = start; d <= end; d = shift(d, 1)) {
    if (new Date(d).getUTCDay() === 1) total = 0
    total += calendar.get(d) ?? 0
    if (total > best) {
      best = total
      const monday = shift(d, -((new Date(d).getUTCDay() + 6) % 7))
      from = monday < start ? start : monday
    }
  }
  return { from, total: best }
}
export function weekdayStats(from: string, values: number[]) {
  const bins = Array.from({ length: 7 }, () => ({ days: 0, total: 0, active: 0 }))
  const offset = (new Date(from).getUTCDay() + 6) % 7
  for (const [index, count] of values.entries()) {
    const bin = bins[(offset + index) % 7]
    bin.days++
    bin.total += count
    if (count) bin.active++
  }
  return bins
}
export function analyse(calendar: Calendar, range: Window, goal: number) {
  const { from, to, previousFrom, previousTo } = range
  const current = series(calendar, from, to)
  const prior = series(calendar, previousFrom, previousTo)
  const { total, active, values, months } = current
  const days = values.length
  const bestMonth = months.reduce((a, b) => (a.total >= b.total ? a : b))
  const year = to.slice(0, 4)
  let toDate = 0
  for (const [date, value] of calendar) if (date.startsWith(year) && date <= to) toDate += value
  const first = `${year}-01-01`
  return {
    ...range,
    ...current,
    days,
    bestWeek: strongestWeek(calendar, from, to),
    activeAverage: active ? Math.round((total * 100) / active) / 100 : 0,
    inactive: days - active,
    average: Math.round((100 * total) / days) / 100,
    consistency: Math.round((1000 * active) / days) / 10,
    bestMonth: total ? bestMonth.key : null,
    rhythm: { current: weekdayStats(from, values), previous: weekdayStats(previousFrom, prior.values) },
    previous: prior.total,
    previousMonths: prior.months,
    previousValues: prior.values,
    change: prior.total ? Math.round((1000 * (total - prior.total)) / prior.total) / 10 : null,
    projection: Math.round((toDate * span(first, `${year}-12-31`)) / span(first, to)),
    goal,
    progress: Math.round((1000 * total) / goal) / 10,
    achievements: [total >= 1, active >= 7, total >= 100, active >= 30, total >= goal],
  }
}
export type Report = ReturnType<typeof analyse>

// El historial llega validado por años completos, aunque las páginas terminen en otro orden.
export type Scoring = {
  xp_per: number
  xp_active: number
  level_step: number
  monthly_goal: number
  active_goal: number
}
export function rank(total: number, active: number, scoring: Scoring) {
  const xp = total * scoring.xp_per + active * scoring.xp_active
  const level = 1 + Math.floor(Math.sqrt(xp / scoring.level_step))
  const floor = scoring.level_step * (level - 1) ** 2
  const next = scoring.level_step * level ** 2 - xp
  return { xp, level, next, progress: Math.floor((100 * (xp - floor)) / (xp - floor + next)) }
}
function challenges(months: Month[], scoring: Scoring) {
  const current = months[months.length - 1]
  const earlier = months.slice(0, -1)
  const record = (key: "total" | "active" | "best") => {
    const prior = Math.max(0, ...earlier.map((m) => m[key]))
    return { prior, value: current[key], won: prior > 0 && current[key] > prior }
  }
  const [year, month] = current.key.split("-").map(Number)
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const days = Math.min(last, scoring.active_goal)
  return {
    month: current.key,
    contributions: {
      value: current.total,
      goal: scoring.monthly_goal,
      won: current.total >= scoring.monthly_goal,
    },
    consistency: { value: current.active, goal: days, won: current.active >= days },
    trophies: [record("total"), record("active"), record("best")],
  }
}
export function insights(calendar: Calendar, today: string, goal: number, scoring: Scoring) {
  const annual = Object.keys(calendar.breakdown ?? {})
    .sort()
    .map((year) => {
      const end = year === today.slice(0, 4) ? today : `${year}-12-31`
      const { active, total, weekdays, peak, record, months } = series(calendar, `${year}-01-01`, end)
      return { year, active, total, weekdays, peak, record, months, ...calendar.breakdown?.[year] }
    })
  const current = annual.at(-1)
  if (!current) throw new Error("Falta el historial anual.")
  const start = calendar.created && calendar.created <= today ? calendar.created : annual[0].year + "-01-01"
  const analysis = forecast(calendar, start, today, goal)
  const { total } = current

  const weekdays = Array<number>(7).fill(0)
  for (const line of annual)
    line.weekdays.forEach((value, i) => {
      weekdays[i] += value
    })
  const active = annual.reduce((n, a) => n + a.active, 0)
  const contributions = annual.reduce((n, a) => n + a.total, 0)

  const types = (["commits", "issues", "pullRequests", "reviews"] as const).map((key) =>
    annual.reduce((sum, y) => sum + (y[key] ?? 0), 0),
  )
  const classified = types.reduce((a, b) => a + b, 0)

  const profile = rank(contributions, active, scoring)
  const best = annual.reduce((a, b) => (a.peak >= b.peak ? a : b))
  const month = annual.flatMap((a) => a.months).reduce((a, b) => (a.total >= b.total ? a : b))
  return {
    distribution: types.map((value) => (classified ? Math.round((value * 1000) / classified) / 10 : 0)),
    classified,
    weekly: pace(calendar, today, 7),
    monthly: pace(calendar, today, 30),
    bestWeek: strongestWeek(calendar, annual[0].year + "-01-01", today),
    activeAverage: active ? Math.round((contributions * 100) / active) / 100 : 0,
    years: annual.map(({ year, active, total, commits, issues, pullRequests, reviews }) => ({
      year,
      active,
      total,
      commits,
      issues,
      pullRequests,
      reviews,
    })),
    weekday: active ? weekdays.indexOf(Math.max(...weekdays)) : null,
    record: best.record,
    peak: best.peak,
    bestMonth: active ? month.key : null,
    monthTotal: month.total,
    bestYear: active ? annual.reduce((a, b) => (a.total >= b.total ? a : b)).year : null,
    ...profile,
    title: titleFor(profile.level),
    tree: levels.map((n) => ({ level: n, title: titleFor(n), reached: profile.level >= n })),
    activity: journey(calendar, today, goal),
    seasons: annual.map((a) => {
      const score = rank(a.total, a.active, scoring)
      return { year: a.year, total: a.total, active: a.active, ...score, title: titleFor(score.level) }
    }),
    challenges: challenges(
      annual.flatMap((y) => y.months),
      scoring,
    ),
    active,
    goal,
    achieved: total >= goal,
    timeline: chronology(calendar, today, start),
    analysis,
    estimate: total >= goal ? null : analysis.estimate,
    badges: [active >= 1, active >= 30, active >= 100, active >= 365, total >= goal],
  }
}
