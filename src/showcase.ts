import type { Icon } from "./icons.ts"
import type { Options } from "./options.ts"
import { center, symbol, text } from "./svg.ts"
import type { Palette } from "./themes.ts"
import { ascent, balance, type Period, phases, radar, route } from "./trends.ts"

export type Metric = {
  i: number
  label: string
  number: string
  detail: string
  mark: Icon
  hue: string
  title: string
  ink: string
}
type Feature = "radar" | "fases" | "ruta" | "ascenso" | "billete" | "panel" | "medallas" | "balance"

function columns(metrics: Metric[], p: Palette, y: number) {
  const step = 456 / metrics.length
  return metrics
    .map((m, i) => {
      const x = 247.5 + step * (i - (metrics.length - 1) / 2)
      return (
        (i ? `<path stroke="${p.stroke}" d="M${x - step / 2} ${y - 13}v42"/>` : "") +
        symbol(m.mark, x - step / 2 + 12, y + 1, m.hue, 18) +
        text(m.label, x - step / 2 + 40, y - 1, m.title, 10, step - 48, 600) +
        text(m.number, x - step / 2 + 39, y + 28, m.ink, 28, step - 49, 700)
      )
    })
    .join("")
}

// Cuando solo quedan las rachas, los marcos identifican la vista sin codificar datos ocultos.
function streaks(layout: Exclude<Feature, "billete" | "panel" | "medallas">, metrics: Metric[], p: Palette) {
  const step = 456 / metrics.length
  return metrics
    .map((m, i) => {
      const x = 247.5 + step * (i - (metrics.length - 1) / 2)
      const frames = {
        radar: `<circle r="25" fill="none" stroke="${m.hue}"/><circle r="30" fill="none" stroke="${p.stroke}"/><path class="barrido" opacity="0" d="M0 0V-29A29 29 0 0 1 27-10Z" fill="${m.hue}" fill-opacity=".4"/>`,
        fases: `<circle class="aura" r="26" stroke="${m.hue}" fill="none"/><path class="destello" d="M-39-21l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM39 0l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="${m.hue}"/>`,
        ruta: `<rect x="-100" y="-25" width="200" height="130" rx="25" fill="none" stroke="${p.stroke}" stroke-width="2"/><rect class="viaje" opacity="0" x="-100" y="-25" width="200" height="130" rx="25" fill="none" stroke="${m.hue}" pathLength="100" stroke-width="2" stroke-dasharray="8 102"/>`,
        ascenso: `<path d="M-99 18H-76V-2H-48V-20M99 18H76V-2H48V-20" fill="none" stroke="${p.stroke}" stroke-width="3"/><circle class="eco" cx="48" cy="-20" r="4" fill="none" stroke="${m.hue}"/>`,
        balance: `<path d="M-92 0H-24M24 0H92" class="reflejo" stroke-dasharray="3 7" stroke-width="4" stroke="${m.hue}"/>`,
      }
      return (
        `<g transform="translate(${x} 76)">${frames[layout]}${symbol(m.mark, -15, -15, m.hue, 30)}</g>` +
        center(m.label, x, 122, m.title, 12, 170, 600) +
        center(m.number, x, 151, m.ink, 25, 118, 700) +
        center(m.detail, x, 170, p.dates, 11, 166)
      )
    })
    .join("")
}

function ledger(metrics: Metric[], p: Palette) {
  const height = 139 / metrics.length
  return metrics
    .map((m, i) => {
      const y = 42 + (i + 0.5) * height
      return (
        (i ? `<path d="M201 ${y - height / 2}H473" stroke="${p.stroke}"/>` : "") +
        text(`0${i + 1}`, 201, y + 3, p.dates, 10, 20, 600) +
        text(m.label, 231, y - 3, m.title, 12, 148, 600) +
        text(m.detail, 231, y + 14, p.dates, 10.5, 148) +
        `<g text-anchor="end">${text(m.number, 473, y + 8, m.ink, 30, 85, 700)}</g>`
      )
    })
    .join("")
}

function ticket(metrics: Metric[], { days, p, span, total }: Period) {
  const main = metrics.find((m) => m.i === 1) ?? metrics[0]
  const others = metrics.filter((m) => m !== main)
  const peak = Math.max(1, ...days)
  const side = 393.5
  const bar = metrics.some((m) => m.i === 0)
  let svg =
    `<path d="M28 43H302a8 8 0 0 0 16 0H467Q477 43 477 53V171Q477 181 467 181H318a8 8 0 0 0-16 0H28Q18 181 18 171V53Q18 43 28 43Z" fill="${p.fire}" fill-opacity=".11" stroke="${p.stroke}" stroke-width="1.5"/>
    <path d="M318 44H467Q476 44 476 53V171Q476 180 466 180H318Z" fill="${p.ring}" opacity=".11"/>
    <path d="M310 56V168" stroke="${p.dates}" opacity=".7" stroke-width="1.5" stroke-dasharray="3 5"/>
    <g class="sello">${symbol(main.mark, side - 14, 57, main.hue, 28)}</g>` +
    center(main.label, side, 102, main.title, 12, 138, 600) +
    center(main.number, side, 142, main.ink, 38, 132, 700) +
    center(main.detail, side, 163, p.dates, 10.5, 138)
  if (!bar && !others.length)
    svg += `<circle cx="163" cy="112" r="50" stroke="${main.hue}" stroke-width="2" stroke-dasharray="3 4" fill="none"/>${symbol(main.mark, 130, 79, main.hue, 66)}`
  const room = bar ? 82 : 125
  others.forEach((m, i) => {
    const y = 50 + (room * (i + 0.5)) / others.length
    svg +=
      text(m.label, 35, y - 3, m.title, 12, 164, 600) +
      text(m.detail, 35, y + 12, p.dates, 10, 164) +
      `<g text-anchor="end">${text(m.number, 290, y + 6, m.ink, 21, 81, 700)}</g>`
  })
  if (bar) {
    const y = others.length ? 134 : 75
    const h = others.length ? 20 : 52
    svg += days
      .map((v, i) => {
        const w = v ? 3 + 4 * Math.sqrt(v / peak) : 1.5
        return `<rect x="${39 + i * 9.15 - w / 2}" y="${y}" width="${w}" height="${h}" fill="${v ? p.ring : p.dates}" opacity="${v ? 1 : 0.5}"/>`
      })
      .join("")
    svg +=
      `<path class="lector" opacity="0" d="M33 ${y - 2}v${h + 4}" stroke="${p.fire}" stroke-width="3"/>` +
      center(`${span} · ${total}`, 162, y + h + 16, p.dates, 11, 255, 600)
  }
  return svg
}

function scoreboard(metrics: Metric[], p: Palette) {
  const step = 457 / metrics.length
  return metrics
    .map((m, i) => {
      const x = 19 + step * (i + 0.5)
      const chars = Array.from(m.number)
      const pitch = Math.min(36, (step - 14) / chars.length)
      const tiles = chars
        .map((char, j) => {
          const left = x + (j - chars.length / 2) * pitch
          const w = pitch - 2
          return `<g transform="translate(${left + 1} 77)">
        <rect width="${w}" height="57" rx="5" fill="${m.hue}" opacity=".12"/>
        <rect width="${w}" height="28" rx="4" fill="${m.hue}" class="solapa d${(j + i * 3) % 10}" opacity=".18"/>
        ${center(char, w / 2, 40, m.ink, Math.min(33, pitch * 1.1), w - 1, 700)}
        <path d="M0 28H${w}" stroke="${p.stroke}" stroke-width="1.5"/>
        <path d="M1 26v4m${w - 2} 0v-4" stroke="${p.dates}" stroke-width="1.5"/>
      </g>`
        })
        .join("")
      return (
        center(m.label, x, 62, m.title, 12, step - 14, 600) +
        tiles +
        center(m.detail, x, 159, p.dates, 10.5, step - 12)
      )
    })
    .join("")
}

function awards(metrics: Metric[], p: Palette) {
  const step = 456 / metrics.length
  return metrics
    .map((m, i) => {
      const x = 247.5 + step * (i - (metrics.length - 1) / 2)
      const branches = [-1, 1]
        .map(
          (side) => `<g transform="scale(${side} 1)" fill="${m.hue}">
      <path d="M20 33Q50 22 46-8" stroke="${m.hue}" stroke-width="1.5" fill="none"/>
      ${Array.from({ length: 5 }, (_, k) => `<path transform="rotate(${k * 14 - 9})" d="M46 1Q42-5 47-12Q51-6 46 1M46 8Q46-1 55-4Q54 4 46 8" opacity="${1 - k * 0.12}"/>`).join("")}</g>`,
        )
        .join("")
      return (
        `<g transform="translate(${x} 84)">
      ${branches}
      <path d="M-21 17l-5 25 12-5 8 7 6-24 6 24 8-7 12 5-5-25Z" fill="${m.hue}" opacity=".62"/>
      <circle r="30" fill="${m.hue}" fill-opacity=".16" stroke="${m.hue}" stroke-width="2.5"/>
      <circle r="25" fill="none" stroke="${m.hue}" stroke-dasharray="1 3" opacity=".8"/>
      ${symbol(m.mark, -15, -15, m.hue, 30)}
      <path class="brillo d${i * 3}" d="M31-39l2 8 8 2-8 2-2 8-2-8-8-2 8-2Z" fill="${p.ring}"/>
    </g>` +
        center(m.number, x, 149, m.ink, 23, step - 16, 700) +
        center(m.label, x, 166, m.title, 11, step - 12, 600) +
        center(m.detail, x, 181, p.dates, 10, step - 12)
      )
    })
    .join("")
}

export function renderFeature(
  layout: Feature,
  metrics: Metric[],
  data: Period,
  o: Options,
): { svg: string; summary?: string } {
  const p = o.palette
  if (layout === "panel")
    return {
      svg: `<g font-family="DejaVu Sans Mono,monospace"><path d="M18 42H477M18 174H477" stroke="${p.stroke}" stroke-width="2" stroke-dasharray="2 4"/>${scoreboard(metrics, p)}</g>`,
    }
  if (layout === "medallas")
    return {
      svg: `<g font-family="DejaVu Serif,serif">${metrics.map((m, i) => `<path d="M${247.5 + 456 * ((i + 0.5) / metrics.length - 0.5) - 53} 38h106v77l-53 22-53-22Z" fill="${m.hue}" opacity=".09"/>`).join("")}${awards(metrics, p)}</g>`,
    }
  const summary = `${data.span} · ${data.total}`
  if (layout === "billete") return { svg: ticket(metrics, data), summary: o.hidden[0] ? undefined : summary }
  // Al ocultar el total se oculta también cualquier serie derivada del calendario.
  if (o.hidden[0]) return { svg: streaks(layout, metrics, p) }
  if (layout === "radar") {
    const chart = radar(data, o)
    return { svg: chart.svg + ledger(metrics, p), summary: chart.summary }
  }
  if (layout === "ruta") return { svg: columns(metrics, p, 57) + route(data), summary }
  const rule = `<path d="M22 124H473" stroke="${p.stroke}"/>`
  if (layout === "balance") {
    const m = metrics[0]
    const graph = balance(data, o)
    const rest = metrics.slice(1)
    const top =
      text(m.label, 22, 60, m.title, 12, 162, 600) +
      text(m.number, 20, 97, m.ink, 39, 158, 700) +
      text(m.detail, 22, 113, p.dates, 11, 161) +
      graph.svg
    return {
      svg: rest.length ? top + rule + columns(rest, p, 146) : `<g transform="translate(0 26)">${top}</g>`,
      summary: graph.summary,
    }
  }
  const graph =
    layout === "fases" ? phases(data, o.locale.split("-")[0] === "es") : { svg: ascent(data), summary }
  return { svg: graph.svg + rule + columns(metrics, p, 146), summary: graph.summary }
}
