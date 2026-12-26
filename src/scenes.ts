import type { Report } from "./analysis.ts"
import type { Options, Scene } from "./options.ts"
import type { Metric } from "./showcase.ts"
import { center, symbol, text } from "./svg.ts"

const round = (n: number) => Math.round(n * 10) / 10
const times = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join("")
const path = (d: string, c: string, a = 1) => `<path d="${d}" fill="${c}" opacity="${a}"/>`
const line = (d: string, c: string, w = 1, a = 1) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" opacity="${a}"/>`
const dot = (x: number, y: number, r: number, c: string, a = 1) =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${c}" opacity="${a}"/>`
const rect = (x: number, y: number, w: number, h: number, c: string, a = 1, rx = 0) =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" rx="${rx}" fill="${c}" opacity="${a}"/>`
const lit = (i: number, svg: string) => `<g class="luz d${i % 10}">${svg}</g>`
const polar = (t: number, d: number, x = 150, y = 80): [number, number] => [
  round(x + d * Math.cos(t)),
  round(y + d * Math.sin(t)),
]
const pi = Math.PI
const gradient = (id: string, a: string, b: string) =>
  `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`
// Planos secundarios en las coordenadas del dibujo. El primer plano siempre se calcula con el informe.
function backdrop(key: Scene, { palette: p }: Options) {
  const a = p.ring,
    b = p.fire,
    c = p.sideLabels
  const grid = (w: number, h: number) =>
    line(
      times(Math.floor(300 / w), (i) => `M${w * i} 0v160`) +
        times(Math.floor(160 / h), (i) => `M0 ${i * h}h300`),
      c,
      0.7,
      0.14,
    )
  const ellipse = (rx: number, ry: number, y: number, alpha: number) =>
    `<ellipse cx="150" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${a}" opacity="${alpha}"/>`
  switch (key) {
    case "universo":
      return (
        `<g transform="rotate(-18 150 80)">${times(8, (i) => ellipse(64 + i * 10, 8 + i * 3, 80, 0.11 + i * 0.024))}</g>` +
        dot(150, 80, 48, a, 0.06)
      )
    case "adn":
      return (
        line("M3 80H297", a, 1, 0.28) +
        line(
          times(57, (i) => `M${10 + i * 5} 8v${i % 4 ? 5 : 12}m0 ${i % 4 ? 134 : 120}v${i % 4 ? 5 : 12}`),
          c,
          0.7,
          0.45,
        )
      )
    case "oceano":
      return (
        times(12, (i) => line(`M${200 - i * 3} ${11 + i * 6}h${44 + i * 4}`, b, 1, 0.24)) +
        path("M0 104L34 54L55 70L82 39L116 72L140 62L184 111Z", c, 0.17) +
        line("M97 29q4-6 10-1q4-8 9-5M113 36q3-4 7-1q4-6 7-4", a, 1.4)
      )
    case "arquitectura":
      return grid(20, 20) + line("M8 16h184m-183 -4v8m182-8v8M243 30h43v90", a, 1, 0.5)
    case "pixel-city":
      return (
        times(12, (i) => path(`M${i * 25} 145v-${24 + ((i * 29) % 64)}h23V145Z`, a, 0.12)) +
        times(8, (i) => line(`M0 ${5 + i * 19}h300`, a, 0.6, 0.18))
      )
    case "circuito":
      return (
        grid(12, 12) +
        times(4, (i) =>
          line(`M${98 + i * 3} ${16 + i * 4}h${104 - i * 6}v${128 - i * 8}H${98 + i * 3}Z`, b, 1, 0.29),
        )
      )
    case "vitral":
      return (
        times(8, (i) => dot(150, 80, 14 + i * 17, a, 0.031)) +
        line("M6 80H294M150 0V160M6 8L294 152M6 152L294 8", b, 2, 0.4)
      )
    case "aurora":
      return (
        dot(228, 84, 29, c, 0.32) +
        dot(228, 84, 39, c, 0.12) +
        times(12, (i) => line(`M0 ${82 + i * 3}Q92 ${8 + i * 3} 300 ${118 - i * 6}`, a, 1, 0.18))
      )
    case "metro":
      return path("M0 145L50 95L187 130L300 5V34L197 150L55 114L0 160Z", b, 0.16) + grid(20, 20)
    case "espiral":
      return (
        times(60, (i) =>
          line(
            "M" + polar((i * pi) / 30, 70).join(" ") + "L" + polar((i * pi) / 30, i % 5 ? 73 : 78).join(" "),
            a,
            1,
            0.58,
          ),
        ) + times(5, (i) => ellipse(15 + i * 11, 15 + i * 11, 80, 0.15))
      )
    case "isla":
      return (
        times(9, (i) => ellipse(75 + i * 9, 25 + i * 3, 103, 0.38 - i * 0.038)) +
        path("M225 33l13 -5 19 6-14 6ZM35 121l9-4 16 6-9 5Z", b, 0.32)
      )
    case "constelaciones":
      return (
        times(12, (i) => line(`M${i * 36 - 57} 0q-50 80 0 160`, b, 0.6, 0.26)) +
        times(5, (i) => line(`M0 ${i * 36}q150 38 300 0`, b, 1, 0.23))
      )
    case "ecualizador":
      return (
        times(5, (i) => line(`M8 ${20 + 30 * i}h284`, a, 0.8, 0.29)) +
        times(32, (i) => dot(i * 9 + 10, 151, i % 4 ? 1 : 2, c, 0.6))
      )
    case "cascada":
      return (
        times(17, (i) => line(`M${4 + 17 * i} 4v120`, c, 1, 0.13)) +
        times(5, (i) => line(`M0 ${140 + i * 4}Q95 ${127 + i * 5} 300 ${154 - i}`, a, 1, 0.3))
      )
    case "prisma":
      return (
        times(10, (i) => line(`M0 ${50 + i * 3}L159 ${61 + i}L300 ${i * 16}`, a, 1, 0.32)) +
        line("M53 125L159 9L236 139Z", c, 1, 0.62)
      )
    case "velocimetro":
      return (
        times(4, (i) =>
          line(`M${70 + i * 11} 126a${80 - i * 11} ${80 - i * 11} 0 0 1 ${160 - i * 22} 0`, c, 1, 0.23),
        ) +
        times(5, (i) =>
          center(String(i * 25), ...polar(pi + (i * pi) / 4, 120, 150, 129), p.dates, 10, 26, 600),
        )
      )
  }
}
function plot(key: Scene, r: Report, o: Options) {
  const { ring: a, fire: b, sideLabels: c, dates: d, stroke: s } = o.palette
  const bins = (n: number) => {
    const series = Array<number>(n).fill(0)
    r.values.forEach((v, i) => {
      series[Math.floor((n * i) / r.days)] += v
    })
    const peak = Math.max(1, ...series)
    return series.map((v) => Math.sqrt(v / peak))
  }
  const nights = times(56, (i) =>
    dot(((31 + i * 73) % 293) + 3, 4 + ((i * 59 + i * i) % 149), i % 8 ? 0.7 : 1.5, d, 0.43),
  )
  const daily = r.values.map((v) => Math.sqrt(v / Math.max(1, r.peak)))
  const monthPeak = Math.max(1, ...r.months.map((m) => m.total))
  const months = r.months.map((m) => Math.sqrt(m.total / monthPeak))
  switch (key) {
    case "universo":
      return (
        nights +
        gradient("sol", b, a) +
        times(daily.length, (i) => {
          const v = daily[i],
            p = (i + 1) / daily.length,
            t = p * 7 + ((i % 3) * 2 * pi) / 3
          const [x, y] = polar(t, 12 + 56 * p)
          const star = dot(150 + (x - 150) * 1.83, y, 0.65 + v * 3.1, v ? (i % 2 ? a : b) : d, v ? 0.95 : 0.2)
          return v ? lit(i, star) : star
        }) +
        dot(150, 80, 25, a, 0.12) +
        dot(150, 80, 14, b, 0.22) +
        lit(1, dot(150, 80, 10, "url(#sol)")) +
        line("M125 87Q146 86 177 71", c, 1.3, 0.74)
      )
    case "adn": {
      const series = bins(33)
      const pos = (i: number, side: number) => round(80 + side * Math.sin((i * pi) / 8) * 48)
      return (
        times(33, (i) => {
          const x = 14 + 8.5 * i,
            k = series[i],
            y = pos(i, 1),
            z = pos(i, -1)
          return (
            line(`M${x} ${y}V${z}`, d, 1 + k * 3, 0.18 + k * 0.59) +
            dot(x, y, 3 + k * 3, a) +
            lit(i, dot(x, z, 3 + k * 3, b))
          )
        }) +
        [a, b]
          .map((ink, j) => line("M" + times(33, (i) => `${14 + 8.5 * i} ${pos(i, j ? -1 : 1)} `), ink, 2))
          .join("")
      )
    }
    case "oceano": {
      const series = bins(24)
      return (
        gradient("mar", a, b) +
        dot(218, 48, 30, b, 0.67) +
        lit(3, dot(218, 48, 23, c, 0.33)) +
        times(3, (j) => {
          const curve =
            "M0 150 " +
            times(
              24,
              (i) =>
                `L${round((i * 300) / 23)} ${round(95 + j * 22 - 46 * series[i] + 11 * Math.cos(i * 0.58 + j * 1.6))} `,
            )
          return path(curve + "V160H0Z", j === 1 ? a : "url(#mar)", 0.5) + line(curve, c, 1, 0.65)
        }) +
        times(20, (i) => lit(i, rect(5 + i * 14, 139 - ((i * 17) % 27), 6 + (i % 9), 1.5, c, 0.55, 1)))
      )
    }
    case "arquitectura":
    case "pixel-city": {
      const pixel = key === "pixel-city",
        towers = bins(pixel ? 18 : 12)
      const pitch = pixel ? 16 : 24
      const skyline = times(towers.length, (i) => {
        const k = towers[i],
          x = 6 + i * pitch,
          h = 12 + Math.round(k * 15) * 7
        const y = 142 - h,
          ink = i % 3 === 0 ? b : a
        return (
          rect(x, y, pitch - 2, h, ink, 0.42) +
          rect(x + pitch - 8, y, 6, h, s, 0.62) +
          (pixel
            ? rect(x + 3, y - 5, pitch - 10, 5, ink, 0.67)
            : line(`M${x + 7} ${y}v-10`, ink, 1.3) + lit(i, dot(x + 7, y - 10, 1.7, b))) +
          times(Math.floor(h / 7), (j) =>
            times(pixel ? 2 : 3, (l) =>
              rect(x + 2 + l * 5, 135 - j * 7, 3, 4, c, (i + j * 7 + l * 3) % 5 === 0 ? 0.85 : 0.19),
            ),
          )
        )
      })
      return (
        nights +
        (pixel
          ? times(6, (i) => rect(198 + Math.abs(3 - i) * 4, 8 + i * 6, 54 - Math.abs(3 - i) * 8, 5, b, 0.85))
          : dot(80, 39, 26, a, 0.25)) +
        times(20, (i) => rect(i * 15, 142 - ((i * 37) % 52), 14, (i * 37) % 52, d, 0.12)) +
        skyline +
        line("M3 143H297", a, 1.2) +
        times(21, (i) => lit(i, rect(i * 14 + 4, 148 + ((i * 3) % 8), 10, 2, i % 2 ? a : b, 0.5)))
      )
    }
    case "circuito": {
      const nodes = bins(16)
      return (
        times(16, (i) => {
          const x = i < 8 ? 1 : -1,
            j = i % 8,
            y = 14 + j * 19,
            dx = 13 + (j % 3) * 16,
            cy = 51 + j * 8,
            ink = j % 3 ? a : b
          const trace = `M${dx} ${y}H${41 + j * 4}L${41 + j * 4 + Math.abs(cy - y)} ${cy}H114`
          return `<g transform="translate(${x === 1 ? 0 : 300} 0) scale(${x} 1)">${line(trace, ink, 1 + nodes[i] * 2, 0.6)}${lit(j, dot(dx, y, 3 + nodes[i] * 5, ink))}${dot(dx, y, 1.6, s)}</g>`
        }) +
        rect(111, 38, 78, 82, s, 1, 7) +
        rect(115, 42, 70, 74, a, 0.3, 5) +
        center(String(r.active), 150, 87, c, 24, 59, 700) +
        times(8, (i) => rect(121 + i * 8, 30, 3, 7, a) + rect(121 + i * 8, 121, 3, 7, b))
      )
    }
    case "vitral": {
      const values = bins(32)
      return times(32, (i) => {
        const col = i % 8,
          row = Math.floor(i / 8),
          x = col * 36 + 6,
          y = row * 36 + 8,
          f = values[i]
        const tx = 10 + ((i * 13) % 17),
          ty = 10 + ((i * 11) % 17)
        return (
          `<g transform="translate(${x} ${y})">` +
          times(4, (k) => {
            const v = ["0 0", "34 0", "34 34", "0 34"]
            const part = path(
              `M${v[k]}L${v[(k + 1) % 4]} ${tx} ${ty}Z`,
              [a, b, c, a][(i + k) % 4],
              0.12 + 0.55 * f + k * 0.06,
            )
            return k === 1 ? lit(i, part) : part
          }) +
          "</g>"
        )
      })
    }
    case "aurora": {
      const light = bins(60)
      return (
        nights +
        gradient("norte", a, b) +
        times(60, (i) => {
          const y = round(84 + 22 * Math.sin(i * 0.14) - 14 * Math.cos(i * 0.33)),
            h = 22 + 43 * light[i]
          return lit(i, rect(2 + i * 5, Math.max(2, y - h), 5.2, h, "url(#norte)", 0.27 + 0.65 * light[i], 2))
        }) +
        path("M0 160V132L52 114L83 137L181 95L211 113L247 92L300 130V160Z", a, 0.35) +
        path("M0 160V123L72 142L122 121L191 139L270 107L300 115V160Z", s, 0.88)
      )
    }
    case "metro": {
      const pts = months.map((_, i) => [
        14 + (i * 272) / Math.max(1, months.length - 1),
        [98, 98, 64, 64, 64, 98, 98, 98, 64, 64, 98, 98, 98][i],
      ])
      return (
        line("M24 13V34L125 135H280", b, 5, 0.65) +
        line("M115 148V100L198 17H271", d, 4, 0.45) +
        line("M" + pts.map(([x, y]) => round(x) + " " + y).join(" L"), a, 6) +
        times(months.length, (i) => {
          const [x, y] = pts[i]
          return (
            `<g transform="translate(${round(x)} ${y}) scale(.49 1.37)">` +
            dot(0, 0, 5 + months[i] * 6, c) +
            lit(i, dot(0, 0, 3 + months[i] * 5, b)) +
            center(r.months[i].key.slice(-2), 0, i % 2 ? 25 : -15, c, 12, 24) +
            "</g>"
          )
        })
      )
    }
    case "espiral": {
      return (
        times(5, (i) => `<circle cx="150" cy="80" r="${12 + i * 15}" fill="none" stroke="${s}"/>`) +
        times(daily.length, (i) => {
          const t = (i + 1) / daily.length,
            [x, y] = polar(t * 10 * pi, 8 + 65 * t)
          return dot(x, y, 1 + 3.1 * daily[i], daily[i] ? b : a, daily[i] ? 0.98 : 0.32)
        }) +
        lit(2, dot(150, 80, 6, b)) +
        line("M224 80H275M25 80H75", d, 1, 0.4)
      )
    }
    case "isla": {
      const values = bins(69)
      let tile = 0
      return times(81, (i) => {
        const u = i % 9,
          v = Math.floor(i / 9)
        if ((u - 4) ** 2 + (v - 4) ** 2 > 21) return ""
        const value = values[tile++]
        const x = 150 + (u - v) * 16,
          y = round(43 + (u + v) * 6),
          h = round(3 + value * 36)
        const face = path(`M-16 0L0 6L16 0V${h}l-16 6-16-6Z`, a, 0.5) + path(`M0 6L16 0V${h}l-16 6Z`, s, 0.8)
        const roof = path("M-16 0L0 -6L16 0L0 6Z", value ? b : a)
        return `<g transform="translate(${x} ${y - h})">${face}${roof}${lit(i, path("M-16 0L0 -6L16 0L0 6Z", c, 0.35))}</g>`
      })
    }
    case "constelaciones": {
      const pts = daily.map((_, i) => [
        round(10 + (279 * i) / Math.max(1, r.days - 1)),
        round(79 + 41 * Math.sin(i * 0.26) + 24 * Math.cos(i * 0.07)),
      ])
      return (
        nights +
        times(daily.length, (i) => {
          const [x, y] = pts[i]
          return daily[i]
            ? (i > 0 && daily[i - 1] ? line(`M${pts[i - 1].join(" ")}L${x} ${y}`, a, 1.4) : "") +
                lit(i, dot(x, y, 1.7 + daily[i] * 4, b)) +
                dot(x, y, 1.2, c)
            : ""
        }) +
        lit(6, dot(22, 99, 3, a))
      )
    }
    case "ecualizador": {
      const levels = bins(28)
      return times(28, (i) => {
        const n = 1 + Math.round(levels[i] * 12)
        return (
          times(13, (j) => rect(10 + i * 10, 143 - j * 10, 7, 7, j >= 9 ? b : a, j < n ? 0.83 : 0.09, 1)) +
          lit(i, rect(10 + i * 10, 143 - n * 10, 7, 5, c, 1, 1))
        )
      })
    }
    case "cascada": {
      const values = bins(14)
      return (
        gradient("rio", a, b) +
        times(14, (i) => {
          const x = 9 + i * 20,
            y = round(21 + i * 5 + 9 * Math.sin(i * 1.2)),
            k = values[i]
          return (
            path(`M${x} ${y}h17V139h-17Z`, "url(#rio)", 0.14 + k * 0.73) +
            line(`M${x} ${y}h17`, a, 2.4) +
            lit(i, line(`M${x + 9} ${y + 4}v${12 + 40 * k}`, c, 1 + k * 2, 0.68)) +
            dot(x + 4, 141 + (i % 3) * 3, 2 + k * 5, b, 0.65)
          )
        })
      )
    }
    case "prisma":
      return times(months.length, (i) => {
        const x = 12 + (274 * i) / months.length,
          y = 130 - (i % 3) * 12,
          h = 14 + 78 * months[i],
          w = 225 / months.length
        return (
          `<g transform="translate(${round(x)} ${y})">` +
          path(`M0 0L${round(w * 0.3)} -${round(h)}L${round(w)} 0Z`, a) +
          path(`M0 0L${round(w * 0.3)} -${round(h)}L${round(w * 0.45)} 0Z`, b) +
          lit(i, path(`M0 0L${round(w * 0.45)} 0L${round(w * 0.3)} 14Z`, c, 0.68)) +
          "</g>"
        )
      })
    case "velocimetro": {
      const ratio = Math.min(1, r.total / r.goal)
      return (
        times(41, (i) => {
          const t = pi + (i * pi) / 40
          return line(
            "M" + polar(t, i % 5 ? 99 : 90, 150, 126).join(" ") + "L" + polar(t, 110, 150, 126).join(" "),
            i <= ratio * 40 ? (i > 30 ? b : a) : s,
            4,
          )
        }) +
        line("M150 126L" + polar(pi + pi * ratio, 82, 150, 126).join(" "), b, 4) +
        lit(3, dot(150, 126, 9, b)) +
        center(`${Math.round(r.progress)} %`, 150, 154, c, 15, 145, 700)
      )
    }
  }
}
// Las coordenadas de las ilustraciones son independientes de la caja tipográfica.
export function illustration(key: Scene, metrics: Metric[], r: Report, o: Options, stamp: string) {
  const p = o.palette,
    name = "@" + o.user
  const range = stamp || `${r.from} – ${r.to}`
  const main = metrics[0]
  const art = (x: number, y: number, w: number, h: number) =>
    `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 300 160" preserveAspectRatio="none"><title>${key}</title>${backdrop(key, o)}${plot(key, r, o)}</svg>`
  const by = (x: number, y: number, limit: number, size = 15) =>
    text(name, x, y, p.sideLabels, size, limit, 700)
  const under = (x: number, y: number, limit: number) => text(range, x, y, p.dates, 10, limit)
  const panel = (x: number, y: number, w: number, h: number) =>
    rect(x, y, w, h, p.ring, 0.06, 2) + line(`M${x} ${y}h22M${x + w} ${y + h}h-22`, p.ring, 2)
  const row = (x: number, y: number, w: number) =>
    metrics
      .map((m, i) => {
        const step = w / metrics.length,
          centerX = x + (i + 0.5) * step
        if (["metro", "pixel-city", "adn"].includes(key)) {
          const start = x + i * step + 12
          return (
            symbol(m.mark, start, y - 10, m.hue, 18) +
            text(m.number, start + 26, y + 1, m.ink, 27, step - 44, 700) +
            text(m.label, start + 26, y + 17, m.title, 10, step - 44, 600)
          )
        }
        return (
          center(m.number, centerX, y, m.ink, 28, w / metrics.length - 10, 700) +
          center(m.label, centerX, y + 17, m.title, 10, w / metrics.length - 10, 600)
        )
      })
      .join("")
  const column = (x: number, y: number, w: number, step: number) =>
    metrics
      .map((m, i) => {
        const top = y + i * step
        if (["universo", "ecualizador", "cascada", "velocimetro"].includes(key))
          return (
            (i ? line(`M${x} ${top - 17}h${w}`, p.stroke) : "") +
            text(m.label, x, top + 9, m.title, 11, w - 64, 600) +
            `<g text-anchor="end">${text(m.number, x + w, top + 12, m.ink, 24, 60, 700)}</g>`
          )
        return (
          symbol(m.mark, x, top - 10, m.hue, 14) +
          text(m.label, x + 20, top, m.title, 10, w - 20, 600) +
          text(m.number, x + 19, top + 22, m.ink, 23, w - 20, 700)
        )
      })
      .join("")
  const lead = (x: number, y: number, w: number) =>
    text(main.label, x, y, main.title, 12, w, 600) + text(main.number, x, y + 44, main.ink, 44, w, 700)
  const tail = (x: number, y: number, w: number) =>
    metrics
      .slice(1)
      .map(
        (m, i) =>
          text(m.label, x, y + i * 26, m.title, 11, w * 0.61) +
          text(m.number, x + w * 0.65, y + i * 26, m.ink, 16, w * 0.35, 700),
      )
      .join("")
  let svg = ""
  if (o.hidden[0]) {
    svg =
      center(name, 247, 42, p.sideLabels, 18, 425, 700) +
      center(range, 247, 63, p.dates, 10, 320) +
      panel(25, 82, 445, 86) +
      row(29, 125, 437)
  } else
    switch (key) {
      case "universo":
        svg = art(0, 0, 290, 167) + by(24, 178, 252, 16) + column(300, 32, 175, 46) + under(300, 178, 172)
        break
      case "adn":
        svg = by(20, 30, 225, 17) + under(302, 29, 174) + art(15, 35, 464, 95) + row(0, 154, 495)
        break
      case "oceano":
        svg =
          art(0, 93, 495, 102) +
          rect(0, 0, 495, 96, p.stroke, 0.11) +
          row(10, 38, 475) +
          by(20, 88, 228) +
          under(301, 87, 176)
        break
      case "arquitectura":
        svg =
          art(192, 2, 290, 145) +
          lead(21, 35, 175) +
          tail(21, 113, 170) +
          line("M20 154H475", p.stroke) +
          under(21, 177, 200) +
          `<g text-anchor="end">${by(475, 179, 210, 17)}</g>`
        break
      case "circuito":
        svg =
          panel(12, 11, 190, 173) +
          column(27, 35, 161, 49) +
          center(name, 347, 34, p.sideLabels, 15, 243, 700) +
          art(211, 43, 272, 117) +
          center(range, 347, 177, p.dates, 10, 240)
        break
      case "vitral":
        svg =
          art(0, 0, 234, 195) +
          by(252, 33, 216, 18) +
          under(252, 51, 218) +
          line("M252 62H469", p.stroke) +
          lead(252, 81, 215) +
          tail(252, 145, 215)
        break
      case "aurora":
        svg =
          art(0, 0, 495, 133) +
          rect(0, 0, 495, 45, "#121212", 0.78) +
          center(name, 248, 20, "#ffffff", 15, 370, 700) +
          center(range, 248, 36, "#dfdfdf", 10, 365) +
          row(0, 157, 495)
        break
      case "metro":
        svg =
          panel(16, 12, 460, 35) +
          by(29, 35, 235) +
          under(295, 34, 168) +
          art(16, 45, 462, 88) +
          row(16, 155, 462)
        break
      case "espiral":
        svg =
          art(0, 5, 268, 185) +
          lead(270, 32, 205) +
          tail(270, 106, 197) +
          by(270, 159, 205, 16) +
          under(270, 177, 198)
        break
      case "isla":
        svg = by(21, 28, 193, 16) + column(22, 54, 170, 45) + art(162, 3, 330, 160) + under(263, 178, 215)
        break
      case "constelaciones":
        svg =
          art(3, 0, 489, 96) +
          center(name, 247, 106, p.sideLabels, 17, 359, 700) +
          center(range, 247, 122, p.dates, 10, 337) +
          row(5, 157, 485)
        break
      case "ecualizador":
        svg =
          art(16, 11, 260, 122) +
          panel(292, 9, 193, 177) +
          column(308, 33, 160, 50) +
          by(22, 155, 250, 17) +
          under(22, 176, 248)
        break
      case "cascada":
        svg =
          column(22, 30, 170, 43) +
          art(182, 0, 303, 152) +
          line("M22 151H473", p.stroke) +
          by(22, 177, 236) +
          under(283, 177, 192)
        break
      case "prisma":
        svg =
          art(6, 4, 284, 143) +
          by(32, 165, 233, 17) +
          under(32, 181, 230) +
          lead(293, 40, 179) +
          tail(293, 126, 180)
        break
      case "velocimetro":
        svg =
          art(8, 27, 249, 150) +
          column(298, 40, 174, 49) +
          center(name, 135, 28, p.sideLabels, 15, 219, 700) +
          under(279, 180, 185)
        break
      case "pixel-city":
        svg =
          art(2, 34, 491, 96) +
          `<g font-family="DejaVu Sans Mono,monospace" text-anchor="end">${by(474, 27, 249, 14)}</g>` +
          under(22, 27, 180) +
          row(3, 154, 489)
        break
    }
  if (o.font === "sans" && ["vitral", "oceano", "prisma", "constelaciones"].includes(key))
    svg = `<g font-family="DejaVu Serif,serif">${svg}</g>`
  if (o.font === "sans" && ["circuito", "ecualizador", "velocimetro", "pixel-city"].includes(key))
    svg = `<g font-family="DejaVu Sans Mono,monospace">${svg}</g>`
  return { svg, summary: o.hidden[0] ? range : `${r.from} – ${r.to} · ${r.active}/${r.days}` }
}
