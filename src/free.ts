import type { Report } from "./analysis.ts"
import { type Block, finish, geometry, type symbols } from "./blocks.ts"
import type { Options } from "./options.ts"
import type { Metric } from "./showcase.ts"
import { center, symbol } from "./svg.ts"

const round = (v: number) => Math.round(v * 10) / 10
function cells(r: Report, w: number, h: number, tone: string) {
  const offset = (new Date(r.from).getUTCDay() + 6) % 7
  const step = w / Math.ceil((offset + r.days) / 7),
    row = h / 7
  const paths = ["", "", "", "", ""]
  r.values.forEach((value, i) => {
    const x = round(step * Math.floor((offset + i) / 7)),
      y = round(row * ((offset + i) % 7))
    const level = value ? Math.ceil(4 * Math.sqrt(value / r.peak)) : 0
    paths[level] += `M${x} ${y}h${round(step * 0.84)}v${round(row * 0.82)}H${x}Z`
  })
  return paths
    .map((path, i) =>
      path ? `<path fill="${tone}" d="${path}" opacity="${[0.1, 0.36, 0.55, 0.78, 1][i]}"/>` : "",
    )
    .join("")
}
export function compose(metrics: Metric[], r: Report, o: Options) {
  const p = o.palette
  const descriptions = new Set<string>()
  function paint(block: Block, index: number) {
    const [kind, , , , , color, , template] = block
    const caption = template.replace(
      /\{\{(username|contributions|longest_streak|goal_percentage)\}\}/g,
      (_, key: string) => {
        if (key === "username") return o.user
        if (key === "goal_percentage") return o.hidden[0] ? "—" : String(r.progress)
        return metrics.find((m) => m.i === (key === "contributions" ? 0 : 2))?.number ?? "—"
      },
    )
    const { w, h } = geometry(block)
    const tone = block[8]?.[2] ? `url(#tinta${index})` : color ? `#${color}` : p.ring
    const middle = w / 2
    const size = Math.min(w, h)
    const line = (label: string, y: number, font: number, ink = tone) =>
      center(label, middle, y, ink, font, w - 3, 700)
    switch (kind) {
      case "fondo":
        return `<rect width="${w}" height="${h}" rx="${Math.min(12, size / 3)}" fill="${tone}" opacity=".14"/>`
      case "texto":
        descriptions.add(caption || "GitHub")
        return line(
          caption || "GitHub",
          h * 0.67,
          Math.min(30, h * 0.58),
          color || block[8]?.[2] ? tone : p.sideLabels,
        )
      case "icono":
        return symbol(caption as (typeof symbols)[number], (w - size) / 2, (h - size) / 2, tone, size)
      case "insignia": {
        const n = r.achievements.filter(Boolean).length
        const label = caption || `${n}/5 ${o.locale.startsWith("es") ? "logros" : "★"}`
        descriptions.add(label)
        return (
          `<rect width="${w}" height="${h}" rx="${h / 2}" fill="${tone}" opacity=".2"/>` +
          line(label, h * 0.64, Math.min(14, h * 0.44))
        )
      }
      case "meta": {
        if (o.hidden[0]) return ""
        descriptions.add(`${caption || o.text.total} · ${r.total} / ${r.goal}`)
        const width = round(w * Math.min(1, r.total / r.goal))
        return (
          line(caption || `${r.total} / ${r.goal}`, h * 0.52, Math.min(17, h * 0.48)) +
          `<rect y="${h * 0.76}" width="${w}" height="${h * 0.2}" rx="3" fill="${p.stroke}"/><rect y="${h * 0.76}" width="${width}" height="${h * 0.2}" rx="3" fill="${tone}"/>`
        )
      }
      case "calendario":
        if (o.hidden[0]) return ""
        if (!o.blocks.some(([k]) => k === "total")) descriptions.add(`${o.text.total} · ${r.total}`)
        return cells(r, w, h, tone)
      case "grafico": {
        if (o.hidden[0]) return ""
        if (!o.blocks.some(([k]) => k === "total")) descriptions.add(`${o.text.total} · ${r.total}`)
        const n = Math.min(r.days, 48),
          bars = Array<number>(n).fill(0)
        r.values.forEach((value, i) => {
          bars[Math.floor((i * n) / r.days)] += value
        })
        const peak = Math.max(1, ...bars)
        return bars
          .map((v, i) => {
            const height = round(1 + ((h - 1) * v) / peak)
            return `<rect x="${round((i * w) / n)}" y="${round(h - height)}" width="${round((w * 0.8) / n)}" height="${height}" rx="1" fill="${v ? tone : p.stroke}"/>`
          })
          .join("")
      }
      default: {
        const metric = metrics.find((m) => m.i === ["total", "racha", "mejor"].indexOf(kind))
        if (!metric && kind !== "activos") return ""
        const label = caption || metric?.label || (o.locale.startsWith("es") ? "Días activos" : "d")
        const value = metric?.number ?? String(r.active)
        if (caption || !metric) descriptions.add(`${label} · ${value}`)
        return (
          line(label, h * 0.29, Math.min(h * 0.26, 12), metric?.title ?? p.sideLabels) +
          line(value, h * 0.86, Math.min(h * 0.49, 34), color || block[8]?.[2] ? tone : (metric?.ink ?? tone))
        )
      }
    }
  }
  const svg = o.blocks
    .map((b, index) => {
      if (b[8]?.[5]) return ""
      const { x, y, w, h } = geometry(b)
      const second = b[8]?.[2]
      const grad = second
        ? `<defs><linearGradient id="tinta${index}" x2="1" y2="1"><stop stop-color="${b[5] ? `#${b[5]}` : p.ring}"/><stop offset="1" stop-color="#${second}"/></linearGradient></defs>`
        : ""
      const shadow = b[8]?.[1]
        ? `<defs><filter id="sombra${index}" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="1.4" flood-opacity=".5"/></filter></defs>`
        : ""
      const attr = b[8] ? ` opacity="${b[8][0] / 100}"${shadow ? ` filter="url(#sombra${index})"` : ""}` : ""
      const content = paint(b, index)
      if (!content) return ""
      let inner = `<g class="${b[6]}">${content}</g>`
      if (b[8]?.[6]) {
        const [turn, mask, clip, width, stroke, light] = finish(b)
        const dx = (w * clip) / 100,
          dy = (h * clip) / 100
        const edge =
          mask === "ellipse"
            ? `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2 - dx}" ry="${h / 2 - dy}"/>`
            : mask === "diamond"
              ? `<path d="M${w / 2} ${dy}L${w - dx} ${h / 2}L${w / 2} ${h - dy}L${dx} ${h / 2}Z"/>`
              : `<rect x="${dx}" y="${dy}" width="${w - 2 * dx}" height="${h - 2 * dy}" rx="${mask === "round" ? 10 : 0}"/>`
        const shine = light
          ? `<defs><radialGradient id="l${index}" cx=".2" cy=".2" r=".9"><stop stop-color="#${light}" stop-opacity=".7"/><stop offset="1" stop-color="#${light}" stop-opacity="0"/></radialGradient></defs><g fill="url(#l${index})">${edge}</g>`
          : ""
        const rim = width ? `<g fill="none" stroke="#${stroke}" stroke-width="${width}">${edge}</g>` : ""
        inner = `<defs><clipPath id="c${index}">${edge}</clipPath></defs><g transform="rotate(${turn} ${w / 2} ${h / 2})"><g clip-path="url(#c${index})">${inner}${shine}</g>${rim}</g>`
      }
      return `${grad}${shadow}<g transform="translate(${x} ${y})"${attr}>${inner}</g>`
    })
    .join("")
  return {
    svg,
    summary: [r.from + " – " + r.to, ...descriptions].join(". "),
  }
}
