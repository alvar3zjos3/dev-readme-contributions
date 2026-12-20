import type { Options } from "./options.ts"
import { shift } from "./streak.ts"
import { center, date, text } from "./svg.ts"
import type { Palette } from "./themes.ts"

export type Period = {
  days: number[]
  p: Palette
  total: string
  amount: number
  span: string
  format: Intl.NumberFormat
}

const sum = (values: number[]) => values.reduce((n, value) => n + value, 0)
export function period(days: number[], o: Options, format: Intl.NumberFormat): Period {
  const amount = sum(days)
  return {
    days,
    amount,
    p: o.palette,
    format,
    total: format.format(amount),
    span: o.locale.split("-")[0] === "es" ? "Últimos 28 días" : "28 d",
  }
}

// El primer eje corresponde al lunes, independientemente del día de la consulta.
export function radar({ days, p, span, total, format }: Period, o: Options) {
  const values = Array<number>(7).fill(0)
  const first = new Date(shift(o.today, -27)).getUTCDay()
  days.forEach((v, i) => {
    values[(first + 6 + i) % 7] += v
  })
  const weekday = new Intl.DateTimeFormat(o.locale, { weekday: "short", timeZone: "UTC" })
  const labels = values.map((_, i) => weekday.format(Date.UTC(2024, 0, 1 + i)).replace(".", ""))
  const peak = Math.max(1, ...values)
  const point = (i: number, r: number) => {
    const angle = (i * 2 * Math.PI) / 7
    return [+(r * Math.sin(angle)).toFixed(2), +(-r * Math.cos(angle)).toFixed(2)]
  }
  const polygon = (r: number) => values.map((_, i) => point(i, r).join(",")).join(" ")
  const points = values.map((v, i) => point(i, (48 * v) / peak))
  let svg = `<g transform="translate(109 106)">
    <g fill="none" stroke="${p.stroke}">${[16, 32, 48].map((r) => `<polygon points="${polygon(r)}"/>`).join("")}
    <path d="${values.map((_, i) => `M0 0L${point(i, 48).join(" ")}`).join("")}"/></g>
    <g class="barrido" opacity="0"><path d="M0 0V-49A49 49 0 0 0-35-34Z" fill="${p.ring}" opacity=".16"/><path d="M0 0V-49" stroke="${p.ring}" stroke-width="2" opacity=".8"/></g>
    <polygon points="${points.map((v) => v.join(",")).join(" ")}" fill="${p.fire}" fill-opacity=".32" stroke="${p.fire}" stroke-width="2" stroke-linejoin="round"/>`
  points.forEach(([x, y], i) => {
    const [u, v] = point(i, 63)
    if (values[i]) svg += `<circle cx="${x}" cy="${y}" r="3.3" fill="${p.ring}"/>`
    svg += center(labels[i], u, v + 4, values[i] ? p.ring : p.dates, 10, 26, 600)
  })
  svg += `</g>${center(`${span} · ${total}`, 109, 184, p.dates, 11, 173, 600)}`
  return { svg, summary: `${span} · ${values.map((v, i) => `${labels[i]} ${format.format(v)}`).join(", ")}` }
}

export function phases({ days, p, span, format }: Period, spanish: boolean) {
  const active = Array.from({ length: 4 }, (_, i) => days.slice(i * 7, i * 7 + 7).filter((v) => v > 0).length)
  const label = spanish ? "Días activos" : "d / 7"
  let svg = text(label, 22, 78, p.sideLabels, 15, 113, 700) + text(span, 22, 98, p.dates, 11, 113)
  svg += `<defs><linearGradient id="luna" x2="1" y2="1"><stop stop-color="${p.ring}"/><stop offset="1" stop-color="${p.fire}"/></linearGradient></defs>`
  active.forEach((count, i) => {
    // Dos semielipses delimitan una superficie iluminada de exactamente n/7 del disco.
    const rx = Math.abs(7 - 2 * count) * 3
    svg += `<g transform="translate(${180 + i * 83} 70)">
      <g class="destello d${i * 2}" fill="${p.ring}"><path d="M-31-24l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/><circle cx="28" cy="12" r="1.8"/><circle cx="-24" cy="20" r="1.2"/><circle cx="26" cy="-16" r="1"/></g>
      <circle class="aura d${i * 2}" r="24" fill="none" stroke="${p.fire}" opacity=".22"/>
      <circle r="21" fill="${p.stroke}"/>${count ? `<path d="M0-21A21 21 0 0 1 0 21A${rx} 21 0 0 ${count > 3 ? 1 : 0} 0-21Z" fill="url(#luna)"/>` : ""}
      <g fill="${p.dates}" opacity=".19"><circle cx="-8" cy="-6" r="5"/><circle cx="4" cy="10" r="3"/><circle cx="-10" cy="6" r="2"/></g>
      ${center(`${format.format(count)}/${format.format(7)}`, 0, 44, p.sideLabels, 12, 58, 700)}</g>`
  })
  return { svg, summary: `${label} · ${active.map((n) => `${n}/7`).join(", ")}` }
}

export function route({ days, p, span, total }: Period) {
  const peak = Math.max(1, ...days)
  const path = "M34 115H450a17 17 0 0 1 0 34H34"
  let svg = `<g fill="none" stroke-linecap="round"><path d="${path}" stroke="${p.stroke}" stroke-width="4"/><path d="${path}" class="viaje" opacity="0" stroke="${p.ring}" stroke-width="2" pathLength="100" stroke-dasharray="8 102"/></g>`
  days.forEach((v, i) => {
    const x = 34 + (i < 14 ? i : 27 - i) * 32
    const y = i < 14 ? 115 : 149
    const r = v ? 4 + 6 * Math.sqrt(v / peak) : 3
    svg += `<circle cx="${x}" cy="${y}" r="${r}" fill="${v ? p.fire : p.dates}"/>`
    if (v) svg += `<circle cx="${x}" cy="${y}" r="${r * 0.48}" fill="${p.ring}"/>`
  })
  return (
    svg +
    `<circle cx="34" cy="149" r="13" stroke="${p.ring}" stroke-width="1.8" fill="none"/><path d="M15 111l4 4-4 4" stroke="${p.ring}" stroke-width="2" fill="none"/>` +
    center(`${span} · ${total}`, 247, 181, p.dates, 11, 370, 600)
  )
}

export function ascent({ days, p, amount, total, span }: Period) {
  const max = Math.max(1, amount)
  let cumulative = 0,
    path = "M159 107",
    y = 107
  const points: string[] = []
  days.forEach((v, i) => {
    cumulative += v
    const x = 159 + 11 * (i + 1)
    y = 107 - Math.round((54 * cumulative) / max)
    path += `H${x}V${y}`
    if (v) points.push(`<circle cx="${x}" cy="${y}" r="2.6" fill="${p.ring}"/>`)
  })
  return (
    text(span, 22, 68, p.dates, 12, 123, 600) +
    text(total, 21, 104, p.ring, 32, 120, 700) +
    `<defs><linearGradient id="ascenso" x2="0" y2="1"><stop stop-color="${p.fire}" stop-opacity=".5"/><stop offset="1" stop-color="${p.fire}" stop-opacity=".04"/></linearGradient></defs>
    <path d="M159 53H467M159 80H467M159 107H467M236 53V107M313 53V107M390 53V107" stroke="${p.stroke}" stroke-dasharray="2 4"/>
    <path d="${path}V107Z" fill="url(#ascenso)"/><path d="${path}" fill="none" stroke="${p.fire}" stroke-width="2.5" stroke-linejoin="round"/>
    ${points.join("")}<circle cx="467" cy="${y}" r="4" fill="${p.ring}"/><circle class="eco" cx="467" cy="${y}" r="5" stroke-width="2.5" fill="none" stroke="${p.ring}"/>`
  )
}

export function balance({ days, p, format }: Period, o: Options) {
  const totals = [sum(days.slice(0, 14)), sum(days.slice(14))]
  const peak = Math.max(1, ...totals)
  const day = (offset: number) => date(shift(o.today, offset), o)
  const ranges = [`${day(-27)} – ${day(-14)}`, `${day(-13)} – ${day(0)}`]
  let svg = ""
  totals.forEach((v, i) => {
    const y = 61 + i * 38,
      color = i ? p.ring : p.fire
    const w = (256 * v) / peak
    svg +=
      text(ranges[i], 208, y, p.dates, 11, 178, 600) +
      `<g text-anchor="end">${text(format.format(v), 464, y, color, 16, 73, 700)}</g>
      <rect x="208" y="${y + 6}" width="256" height="9" rx="4.5" fill="${p.dates}" opacity=".18"/>
      ${
        v
          ? `<rect x="208" y="${y + 6}" width="${w}" height="9" rx="4.5" fill="${color}"/>
      <path class="reflejo" d="M208 ${y + 10.5}h${w}" stroke="${p.sideLabels}" stroke-width="4" opacity=".36" stroke-dasharray="3 7"/>`
          : ""
      }`
  })
  return { svg, summary: totals.map((v, i) => `${ranges[i]} · ${format.format(v)}`).join(". ") }
}
