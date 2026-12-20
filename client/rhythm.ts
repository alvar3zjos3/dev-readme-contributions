import type { Report } from "../src/analysis.ts"

type Times = Pick<Report, "rhythm" | "from" | "to" | "previousFrom" | "previousTo">
const names = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
const modes = ["current", "previous"] as const
const fmt = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 })
export function periods(r: Times) {
  return modes.map((k) => ({
    from: k === "current" ? r.from : r.previousFrom,
    to: k === "current" ? r.to : r.previousTo,
    days: r.rhythm[k].map(({ days, active, total }, i) => ({
      name: names[i],
      days,
      active,
      total: days ? total : null,
      mean: days ? total / days : null,
      rate: days ? (100 * active) / days : null,
    })),
  }))
}
export function csv(r: Times) {
  const rows = ["desde;hasta;dia;observaciones;dias_activos;aportes;media;porcentaje_activo"]
  for (const p of periods(r)) {
    if (![p.from, p.to].every((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))) throw new Error("Fechas no válidas")
    for (const d of p.days) {
      const metrics = [d.days, d.active, d.total, d.mean, d.rate].map((value) => {
        if (value === null) return ""
        if (!Number.isFinite(value) || value < 0) throw new Error("Medición no válida")
        return String(Math.round(value * 100) / 100).replace(".", ",")
      })
      rows.push([p.from, p.to, d.name, ...metrics].join(";"))
    }
  }
  return "\uFEFF" + rows.join("\r\n") + "\r\n"
}
export function showRhythm(r: Times) {
  const el = (id: string) => document.getElementById(id) as HTMLElement
  el("rhythm").hidden = !r.rhythm
  if (!r.rhythm) return
  const data = periods(r)
  const picker = el("rhythm-key") as HTMLSelectElement
  el("rhythm-dates").textContent = "Periodo anterior · " + r.previousFrom + " – " + r.previousTo
  const body = el("rhythm-data") as HTMLTableSectionElement
  function draw() {
    const key = picker.value === "rate" ? "rate" : picker.value === "total" ? "total" : "mean"
    const max = key === "rate" ? 100 : Math.max(1, ...data.flatMap((p) => p.days.map((d) => d[key] ?? 0)))
    body.replaceChildren()
    for (const [i, name] of names.entries()) {
      const tr = body.insertRow(),
        th = document.createElement("th")
      th.scope = "row"
      th.textContent = name
      tr.append(th)
      for (const p of data) {
        const value = p.days[i][key],
          td = tr.insertCell()
        td.textContent = value === null ? "—" : fmt.format(value) + (key === "rate" ? " %" : "")
        if (value === null) continue
        const bar = document.createElement("progress")
        bar.setAttribute("aria-hidden", "true")
        bar.max = max
        bar.value = value
        td.append(bar)
      }
    }
  }
  picker.onchange = draw
  draw()
  for (const type of ["csv", "json"])
    el("rhythm-" + type).onclick = () => {
      const text = type === "csv" ? csv(r) : JSON.stringify({ actual: data[0], anterior: data[1] }, null, 2)
      const link = document.createElement("a")
      link.download = "ritmo-" + r.from + "-" + r.to + "." + type
      link.href = URL.createObjectURL(
        new Blob([text], { type: type === "csv" ? "text/csv;charset=utf-8" : "application/json" }),
      )
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1500)
    }
}
