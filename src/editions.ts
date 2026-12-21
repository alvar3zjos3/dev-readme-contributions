import type { Report } from "./analysis.ts"
import type { Edition, Options } from "./options.ts"
import type { Metric } from "./showcase.ts"
import { center, symbol, text } from "./svg.ts"

const many = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join("")
const line = (d: string, c: string, w = 1, a = 1) =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="${a}"/>`
const paint = (d: string, c: string, a = 1) => `<path d="${d}" fill="${c}" opacity="${a}"/>`
const dot = (x: number, y: number, r: number, c: string, a = 1) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${a}"/>`
const light = (s: string, i = 0) => `<g class="luz d${i % 10}">${s}</g>`
const serif = (s: string) => `<g font-family="DejaVu Serif,serif">${s}</g>`
function bins(values: number[], n: number) {
  const counts = Array<number>(n).fill(0)
  for (const [i, v] of values.entries()) counts[Math.floor((i * n) / values.length)] += v
  return counts
}

export function edition(id: Edition, metrics: Metric[], r: Report, o: Options, stamp: string) {
  const p = o.palette,
    a = p.ring,
    b = p.fire,
    c = p.sideLabels
  const name = "@" + o.user
  const sign = (x: number, y: number, width: number, size = 17) => center(name, x, y, c, size, width, 700)
  const date = (x: number, y: number, width = 196) =>
    center(stamp || `${r.from} – ${r.to}`, x, y, p.dates, 10, width)
  const row = (x: number, y: number, width: number, boxes = false) =>
    metrics
      .map((m, i) => {
        const step = width / metrics.length,
          mid = x + (i + 0.5) * step
        return (
          (boxes ? paint(`M${mid - step / 2 + 3} ${y - 29}h${step - 6}v54h-${step - 6}Z`, m.hue, 0.1) : "") +
          center(m.number, mid, y, m.ink, 24, step - 16, 700) +
          center(m.label, mid, y + 17, m.title, 11, step - 12, 600)
        )
      })
      .join("")
  const column = (x: number, y: number, w: number, h: number) =>
    metrics
      .map((m, i) => {
        const cy = y + (h * (i + 0.5)) / metrics.length
        return (
          symbol(m.mark, x, cy - 9, m.hue, 17) +
          text(m.label, x + 23, cy + 4, m.title, 11, w - 90, 600) +
          center(m.number, x + w - 31, cy + 6, m.ink, 18, 61, 700)
        )
      })
      .join("")
  if (o.hidden[0])
    return {
      svg: sign(247, 46, 418, 21) + date(247, 68) + light(line("M92 88H403", a, 2)) + row(16, 137, 463, true),
    }
  const series = (n: number) => {
    const values = bins(r.values, n),
      peak = Math.max(...values, 1)
    return values.map((v) => Math.sqrt(v / peak))
  }
  const ridge = (x: number, y: number, w: number, h: number, n: number) =>
    series(n)
      .map((v, i) => `${Math.round(x + (i * w) / (n - 1))} ${Math.round(y - v * h)}`)
      .join("L")
  const picture = () => {
    switch (id) {
      case "atlas": {
        const heights = series(24)
        const contours = many(12, (i) => {
          const d =
            "M" +
            heights
              .map((v, j) => {
                const angle = (j * Math.PI) / 12,
                  dist = (i + 1) * (4 + v * 1.6) + Math.cos(angle * 3 + i * 0.12) * 6
                return `${Math.round(120 + 1.52 * dist * Math.cos(angle))} ${Math.round(92 + dist * Math.sin(angle))}`
              })
              .join("L") +
            "Z"
          return light(line(d, i % 4 ? b : a, i % 4 ? 1 : 2, 0.85), i)
        })
        return (
          contours +
          dot(120, 92, 4, c) +
          line("M219 18l-6 15 6-4 6 4Z", c, 2) +
          text(name, 247, 43, c, 20, 225, 700) +
          date(355, 65) +
          column(247, 76, 227, 106)
        )
      }
      case "neon": {
        const d = "M" + ridge(19, 95, 457, 48, 50)
        return (
          sign(247, 32, 390, 21) +
          many(4, (i) => light(line(d, i === 3 ? c : b, 16 - i * 5, [0.09, 0.17, 0.48, 1][i]), i)) +
          row(13, 141, 469) +
          date(247, 182)
        )
      }
      case "vinilo": {
        const levels = series(19)
        return (
          dot(390, 97, 88, a, 0.22) +
          levels
            .map((v, i) =>
              light(
                `<circle cx="390" cy="97" r="${26 + i * 3}" stroke="${i % 3 ? a : b}" stroke-width="${1 + v}" fill="none" opacity="${0.23 + v * 0.75}"/>`,
                i,
              ),
            )
            .join("") +
          dot(390, 97, 23, b) +
          dot(390, 97, 5, c) +
          line("M469 21V90L438 136", c, 5) +
          dot(469, 21, 8, a) +
          column(22, 16, 254, 111) +
          line("M22 133H276", p.stroke) +
          sign(148, 158, 253) +
          date(148, 177)
        )
      }
      case "pasaporte":
        return (
          line("M237 14V181", p.stroke, 2) +
          serif(sign(120, 39, 204, 18)) +
          date(120, 58) +
          column(17, 72, 206, 106) +
          r.achievements
            .map((won, i) => {
              const x = [301, 408, 350, 286, 414][i],
                y = [49, 47, 94, 142, 135][i]
              return `<g transform="rotate(${(i % 2 ? -1 : 1) * (9 + i * 3)} ${x} ${y})" opacity="${won ? 1 : 0.24}">${light(`<circle cx="${x}" cy="${y}" r="30" fill="none" stroke="${b}" stroke-width="3" stroke-dasharray="3 2"/>` + dot(x, y, 25, a, 0.14), i)}${symbol(i === 4 ? "marca" : i % 2 ? "actividad" : "aportes", x - 10, y - 18, a)}${center(["1", "7", "100", "30", r.goal.toString()][i], x, y + 16, c, 10, 40, 700)}</g>`
            })
            .join("")
        )
      case "polaroid":
        return (
          `<g transform="rotate(-5 120 98)">${line("M28 22H215V168H28Z", c, 6)}${paint("M32 26H211V129H32Z", b, 0.16)}${light(dot(169, 61, 21, b))}${paint("M" + ridge(32, 118, 179, 73, 30) + "V129H32Z", a, 0.62)}${paint("M" + ridge(32, 125, 179, 36, 21) + "V129H32Z", b)}${serif(sign(121, 155, 169, 15))}</g>` +
          column(241, 18, 232, 125) +
          date(356, 169)
        )
      case "tinta":
        return (
          serif(sign(247, 37, 439, 25) + date(247, 54) + row(19, 153, 457)) +
          many(8, (i) => light(line("M" + ridge(18, 92 + i * 4, 459, 30, 18 + i), c, i === 7 ? 2 : 1), i))
        )
      case "nave":
        return (
          line("M15 120L53 40H442L480 120M74 40L42 120M421 40L453 120", a, 3) +
          sign(132, 27, 222, 14) +
          date(355, 26) +
          many(45, (i) => dot(85 + ((i * 53) % 325), 45 + ((i * 17) % 65), 1, c, 0.45)) +
          light(line("M" + ridge(68, 111, 359, 54, 46), b, 2.4)) +
          line("M227 78H267M247 58V98", c, 1.5) +
          row(12, 155, 471, true)
        )
      case "bonsai": {
        const growth = Math.min(1, Math.log1p(r.total) / 7)
        return (
          paint("M58 144H186L174 165H70Z", a, 0.64) +
          light(line("M53 142H191", a, 5)) +
          line(
            "M120 139Q85 111 134 88Q151 73 107 56M109 109L69 89M133 89L175 75",
            c,
            3 + Math.min(7, r.active / 9),
          ) +
          many(Math.ceil(growth * 73), (i) => {
            const cluster = i % 3,
              angle = i * 2.4,
              d = Math.sqrt(i) * 5
            return light(
              dot(
                Math.round([107, 63, 176][cluster] + d * Math.sin(angle)),
                Math.round([41, 80, 68][cluster] + 0.51 * d * Math.cos(angle)),
                6 + (i % 7),
                i % 5 ? a : b,
                0.85,
              ),
              i,
            )
          }) +
          date(121, 183) +
          serif(sign(358, 46, 229, 22)) +
          column(242, 64, 233, 106)
        )
      }
      case "futbol": {
        const step = 448 / r.months.length,
          max = Math.max(...r.months.map((m) => m.total), 1)
        return (
          paint("M17 16H478V54H17Z", a, 0.14) +
          symbol("marca", 29, 24, b, 22) +
          text(name, 61, 41, c, 18, 195, 700) +
          date(369, 39, 188) +
          row(19, 94, 457, true) +
          r.months
            .map(
              (m, i) =>
                light(
                  paint(`M${24 + i * step} 159v-${2 + Math.round((31 * m.total) / max)}h${step - 5}V159Z`, b),
                  i,
                ) + center(m.key.slice(-2), 22 + (i + 0.5) * step, 176, p.dates, 10, step - 3),
            )
            .join("")
        )
      }
      case "arcade":
        return `<g font-family="DejaVu Sans Mono,monospace">${line("M23 15H240L252 139H11ZM11 139L23 180H239L252 139", a, 3)}${sign(132, 39, 199, 16)}${series(
          8,
        )
          .map((v, i) =>
            many(1 + Math.round(3 * v), (j) =>
              light(
                paint(
                  `M${35 + i * 25} ${116 - j * 19}h4v-4h10v4h4v8h-4v-3H${39 + i * 25}v3h-4Z`,
                  j % 2 ? a : b,
                ),
                i + j,
              ),
            ),
          )
          .join(
            "",
          )}${line("M55 166V153", c, 4) + dot(55, 152, 7, b) + dot(201, 159, 6, a) + dot(220, 159, 6, b)}${column(270, 21, 212, 125)}${date(373, 172)}</g>`
      case "reloj-arena": {
        const [early, late] = bins(r.values, 2),
          top = Math.round((57 * early) / Math.max(1, r.total)),
          base = Math.round((57 * late) / Math.max(1, r.total))
        return (
          line("M323 22H455M323 173H455", c, 6) +
          line("M335 29C335 90 443 108 443 166M443 29C443 90 335 108 335 166", a, 3) +
          paint(`M389 91l-${top * 0.85} -${top}h${top * 1.7}Z`, b, 0.9) +
          paint(`M345 164L389 ${164 - base}L433 164Z`, b, 0.9) +
          light(line("M389 93V105", b, 4) + dot(389, 98, 5, a)) +
          serif(sign(151, 35, 264, 21)) +
          column(22, 48, 262, 102) +
          date(149, 173)
        )
      }
      case "cristal":
        return (
          many(3, (i) => paint(`M${21 + i * 61} 156l61-124 44 131Z`, i % 2 ? a : b, 0.16)) +
          series(9)
            .map((v, i) => {
              const x = 22 + 21 * i,
                y = Math.round(108 - 85 * v)
              return light(
                paint(`M${x} 158V${y}l14-10 15 10V158Z`, i % 2 ? a : b, 0.62) +
                  paint(`M${x + 14} 158V${y - 10}l15 10V158Z`, c, 0.22),
                i,
              )
            })
            .join("") +
          date(125, 178) +
          column(246, 18, 229, 110) +
          line("M250 135H474", p.stroke) +
          sign(361, 166, 224, 20)
        )
      case "periodico":
        return serif(
          line("M15 14H480M15 74H480", c, 2) +
            sign(247, 51, 421, 31) +
            date(247, 68) +
            line("M15 79H480M15 175H480", c) +
            row(15, 117, 465) +
            light(paint("M" + ridge(16, 169, 463, 27, 50) + "V170H16Z", c, 0.8)),
        )
      case "mariposa": {
        const wings = [bins(r.previousValues, 14), bins(r.values, 14)],
          max = Math.max(...wings.flat(), 1)
        return (
          wings
            .map(
              (wing, k) =>
                `<g transform="translate(247 0) scale(${k ? 1 : -1} 1)">${wing.map((v, i) => light(line(`M9 ${17 + i * 7}L${Math.round(25 + 60 * Math.abs(Math.sin(0.42 * i)) + 110 * Math.sqrt(v / max))} ${17 + i * 7}`, k ? a : b, 5, v ? 1 : 0.14), i)).join("")}</g>`,
            )
            .join("") +
          line("M247 21V107M236 12L247 24L258 12", c, 3) +
          row(18, 143, 459) +
          text(name, 18, 183, c, 14, 230, 700) +
          date(371, 182, 204)
        )
      }
      case "expedicion": {
        const route = [
          [21, 108],
          [128, 57],
          [238, 89],
          [354, 33],
          [471, 60],
        ]
        return (
          paint("M21 108L128 57L238 89L354 33L471 60V112H21Z", a, 0.13) +
          line("M" + route.map((pt) => pt.join(" ")).join("L"), p.stroke, 3) +
          route
            .map(
              ([x, y], i) =>
                light(dot(x, y, 7, r.progress >= i * 25 ? b : p.stroke), i) +
                center(`${i * 25}%`, x, y - 12, c, 9, 36),
            )
            .join("") +
          text(name, 20, 29, c, 15, 212, 700) +
          row(20, 144, 455) +
          date(247, 184)
        )
      }
      case "museo":
        return serif(
          sign(247, 28, 315, 17) +
            metrics
              .map((m, i) => {
                const step = 464 / metrics.length,
                  x = 15 + step * (i + 0.5)
                return (
                  light(paint(`M${x - 15} 39h30l37 69h-104Z`, m.hue, 0.17), i) +
                  symbol(m.mark, x - 21, 58, m.hue, 42) +
                  line(`M${x - 52} 108h104`, a, 4) +
                  center(m.label, x, 128, m.title, 11, step - 9, 600) +
                  center(m.number, x, 154, m.ink, 21, step - 9, 700)
                )
              })
              .join("") +
            date(247, 178) +
            r.achievements.map((won, i) => dot(31 + 12 * i, 174, 4, won ? b : p.stroke)).join(""),
        )
    }
  }
  return { svg: picture() }
}
