import type { Options } from "./options.ts"
import type { Stats } from "./streak.ts"
import { center, text } from "./svg.ts"
export const yearMotion = `@media (prefers-reduced-motion:no-preference){.crece{transform-box:fill-box;transform-origin:center bottom;animation:brote 1.1s cubic-bezier(.15,.83,.3,1) both}.faro{transform-box:fill-box;transform-origin:center;animation:pulso 4s ease-in-out infinite}@keyframes brote{50%{transform:translateY(-5px)}}@keyframes pulso{50%{transform:scale(1.05);opacity:.48}}${Array.from({ length: 12 }, (_, i) => `.mes${i}{animation-delay:${i * 85}ms}`).join("")}}`
export function yearbook(s: Stats, o: Options, background: string, gradient: string, stamp: string) {
  const r = s.report
  if (!r) throw new Error("Falta el resumen del año.")
  const vertical = o.wrapped === "social",
    w = vertical ? 540 : 900,
    h = vertical ? 960 : 508
  const { sideLabels: ink, dates: muted, ring: accent, fire: color, stroke: line } = o.palette
  const year = r.to.slice(0, 4)
  const yearBefore = Number(year) - 1
  const monthNames = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
  const label = (value: string, x: number, y: number, width: number, size = 14) =>
    text(value, x, y, muted, size, width, 500)
  const bold = (value: string, x: number, y: number, width: number, size = 22, c = ink) =>
    text(value, x, y, c, size, width, 700)
  const num = (n: number) => n.toLocaleString("es-ES")
  const delta = r.change === null ? "Sin base anterior" : `${r.change > 0 ? "+" : ""}${num(r.change)} %`
  const month = r.months.find((m) => m.key === r.bestMonth)
  const top = month ? `${monthNames[Number(month.key.slice(5)) - 1]} · ${num(month.total)}` : "Sin actividad"
  const record = r.record
    ? `${Number(r.record.slice(-2))} ${monthNames[Number(r.record.slice(5, 7)) - 1].toLowerCase()} · ${num(r.peak)}`
    : "Sin actividad"
  const trophy = r.achievements.filter(Boolean).length
  const chart = (x: number, y: number, width: number, height: number) => {
    const step = width / 12,
      max = Math.max(1, ...[...r.months, ...r.previousMonths].map((m) => m.total))
    return monthNames
      .map((name, i) => {
        const current = r.months[i]?.total,
          previous = r.previousMonths[i]?.total
        const bar = (n: number | undefined, offset: number, fill: string, opacity: number) => {
          if (n === undefined) return ""
          const size = Math.max(2, (height * n) / max)
          return `<rect class="crece mes${i}" x="${x + i * step + offset}" y="${y - size}" width="${step * 0.32}" height="${size}" rx="${Math.min(5, size / 2)}" fill="${fill}" opacity="${opacity}"/>`
        }
        return (
          bar(previous, step * 0.12, muted, 0.45) +
          bar(current, step * 0.5, r.months[i]?.key === r.bestMonth ? accent : color, 1) +
          center(name, x + (i + 0.5) * step, y + 23, current === undefined ? line : muted, 12, step - 4, 600)
        )
      })
      .join("")
  }
  const split = (y: number) => `<path stroke="${line}" d="M32 ${y}H${w - 32}"/>`
  const stats = [
    ["MEJOR RACHA", `${s.longestStreak.length} ${s.longestStreak.length === 1 ? "día" : "días"}`],
    ["DÍAS ACTIVOS", `${r.active} / ${r.days}`],
    ["MEJOR MES", top],
    ["DÍA RÉCORD", record],
  ]
  const grid = stats
    .map(([name, value], i) => {
      const x = 32 + (vertical ? i % 2 : i) * (vertical ? 243 : 212),
        y = vertical ? 618 + Math.floor(i / 2) * 93 : 370
      return label(name, x, y, 190, 13) + bold(value, x, y + 35, 189, 29)
    })
    .join("")
  const cx = vertical ? 415 : 763,
    cy = vertical ? 188 : 104
  const rosette = `<g class="faro">${Array.from({ length: 36 }, (_, i) => {
    const length =
      12 + 57 * Math.sqrt((r.months[Math.floor(i / 3)]?.total ?? 0) / Math.max(1, month?.total ?? 0))
    return `<path transform="rotate(${i * 10} ${cx} ${cy})" d="M${cx} ${cy - 20}v-${length}" stroke="${i % 3 === 0 ? accent : color}" stroke-width="3.2" stroke-linecap="round"/>`
  }).join("")}</g>`
  const title = `Mi año en GitHub · ${year} · @${o.user}`
  const notes = `${r.total} ${r.total === 1 ? "contribución" : "contribuciones"}. ${stats.map(([k, v]) => k + " " + v).join(". ")}. ${yearBefore} · ${r.previous}. ${delta}. ${trophy} de 5 logros. ${stamp}`
  const y = vertical ? 300 : 180
  const graph = vertical ? 539 : 301
  const sub = vertical ? 822 : 465
  const date = stamp || `${r.from} – ${r.to}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${vertical ? 1080 : w}" height="${vertical ? 1920 : h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="tit det" lang="es"><title id="tit">${title}</title><desc id="det">${notes}</desc>${o.animate && o.type === "svg" ? `<style>${yearMotion}</style>` : ""}${gradient}
<rect width="${w}" height="${h}" rx="${vertical ? 0 : 22}" fill="${background}"/><g font-family="DejaVu Sans, Arial, sans-serif"><path d="M16 ${graph + 42}H${w - 16}V${sub - 36}H16Z" fill="${ink}" opacity=".055"/>${rosette}
${bold("MI AÑO EN GITHUB", 32, vertical ? 60 : 43, 242, 16, accent)}
<g font-family="DejaVu Serif,serif">${bold(year, 27, vertical ? 164 : 122, 240, vertical ? 101 : 87)}</g>
${bold(num(r.total), vertical ? 32 : 277, vertical ? 242 : 105, vertical ? 263 : 336, vertical ? 58 : 62, accent)}
${label(r.total === 1 ? "contribución" : "contribuciones", vertical ? 36 : 282, vertical ? 268 : 132, 215, 18)}
${label(`${yearBefore}  ·  ${num(r.previous)} ${r.previous === 1 ? "aporte" : "aportes"}`, 34, y + 10, 219, 15)}
${bold(`${year}  ·  ${delta}`, 269, y + 10, 231, 16, color)}
${chart(28, graph, w - 56, vertical ? 192 : 86)}
${split(graph + 40)}${grid}${split(sub - 34)}
${bold(`${trophy}/5 logros`, 32, sub, 146, 17, accent)}
${label(`Meta · ${num(r.goal)}`, 188, sub, vertical ? 316 : 209, 15)}
${bold("@" + o.user, vertical ? 32 : 437, vertical ? 874 : 459, vertical ? 466 : 425, vertical ? 29 : 22)}
${label(date, vertical ? 32 : 438, vertical ? 908 : 484, 414, 14)}
</g></svg>`
}
