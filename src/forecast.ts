import type { Calendar } from "./streak.ts"

const day = 86400000
const date = (t: number) => new Date(t).toISOString().slice(0, 10)
const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0)
const decimal = (v: number) => Math.round(v * 100) / 100
const fmt = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 2 })
type Bucket = { key: string; total: number; active: number; days: number; from: string; to: string }
export function forecast(calendar: Calendar, from: string, today: string, goal: number) {
  const origin = Date.parse(from),
    end = Date.parse(today)
  const year = today.slice(0, 4)
  const remaining = (Date.parse(year + "-12-31") - end) / day
  const months = new Map<string, Bucket>(),
    quarters = new Map<string, Bucket>(),
    halves = new Map<string, Bucket>()
  const milestones: { date: string; label: string }[] = []
  let sum = 0,
    annual = 0,
    elapsed = 0,
    active = 0,
    threshold = 1,
    annualDate: string | null = null
  const counts: number[] = []
  const weekdays = Array<number>(7).fill(0)
  for (let t = origin; t <= end; t += day) {
    const dt = date(t),
      value = calendar.get(dt) ?? 0
    counts.push(value)
    sum += value
    const month = Number(dt.slice(5, 7)),
      y = dt.slice(0, 4)
    if (y === year) {
      annual += value
      elapsed++
      if (!annualDate && annual >= goal) {
        annualDate = dt
        milestones.push({ date: dt, label: "Meta anual alcanzada" })
      }
    }
    if (value) {
      weekdays[(new Date(t).getUTCDay() + 6) % 7] += value
      active++
      if ([1, 7, 30, 100, 365, 1000, 2000, 5000].includes(active))
        milestones.push({ date: dt, label: active === 1 ? "Primer día activo" : active + " días activos" })
      while (sum >= threshold) {
        if (threshold > 1) milestones.push({ date: dt, label: fmt(threshold) + " contribuciones acumuladas" })
        threshold *= 10
      }
    }
    for (const [map, key] of [
      [months, dt.slice(0, 7)],
      [quarters, y + " T" + Math.ceil(month / 3)],
      [halves, y + " S" + Math.ceil(month / 6)],
    ] as const) {
      const entry = map.get(key) ?? { key, total: 0, days: 0, active: 0, from: dt, to: dt }
      entry.total += value
      entry.days++
      entry.to = dt
      if (value) entry.active++
      map.set(key, entry)
    }
  }
  function compare(map: Map<string, Bucket>) {
    const values = [...map.values()]
    return values.map((m, i) => {
      const previous = values[i - 1]
      const daily = m.total / m.days
      const delta = previous ? decimal(daily - previous.total / previous.days) : null
      return { ...m, daily: decimal(daily), delta }
    })
  }
  const monthly = compare(months),
    quarterly = compare(quarters),
    halfYearly = compare(halves)
  const peak = quarterly.filter((q) => q.total > 0).sort((a, b) => b.total - a.total)[0] ?? null
  const recent = counts.slice(-30),
    history = counts.slice(0, -30)
  const recentRate = decimal(mean(recent)),
    historicRate = history.length ? decimal(mean(history)) : null
  const consistency = decimal((100 * recent.filter(Boolean).length) / Math.max(1, recent.length))
  const blocks: number[] = []
  for (let i = counts.length; i >= 7 && blocks.length < 52; i -= 7) blocks.push(mean(counts.slice(i - 7, i)))
  blocks.sort((a, b) => a - b)
  const rate = annual / Math.max(1, elapsed)
  const projected = (r: number) => annual + Math.round(r * remaining)
  const estimate = (r: number) => {
    if (annualDate) return annualDate
    const days = r ? Math.ceil((goal - annual) / r) : Infinity
    return days <= remaining ? date(end + day * days) : null
  }
  // Dos escenarios empíricos con semanas no solapadas. No presuponen independencia entre días.
  const range =
    blocks.length >= 4
      ? ([0.1, 0.9] as const).map((p) => {
          const daily = blocks[Math.ceil(p * blocks.length) - 1]
          return { rate: decimal(daily), projected: projected(daily), estimate: estimate(daily) }
        })
      : null
  const report = `En los últimos ${recent.length} días de la cuenta registraste actividad en ${recent.filter(Boolean).length}. Tu constancia fue del ${fmt(consistency)} %. ${historicRate === null ? "Aún no hay un periodo anterior para comparar." : `Tu media reciente es de ${fmt(recentRate)} aportes diarios frente a ${fmt(historicRate)} en el historial anterior.`} ${annualDate ? `Cumpliste tu meta el ${annualDate}.` : estimate(rate) ? `Al ritmo de este año alcanzarías la meta el ${estimate(rate)}.` : "El ritmo de este año no permite prever que alcances la meta antes de enero."}`
  return {
    from,
    today,
    monthly,
    quarterly,
    halfYearly,
    peak,
    milestones,
    weekdays,
    consistency,
    historicRate,
    recentRate,
    report,
    projection: projected(rate),
    estimate: estimate(rate),
    range,
    weeks: blocks.length,
  }
}
