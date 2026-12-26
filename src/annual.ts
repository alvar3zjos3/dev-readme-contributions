import { type Report, rank } from "./analysis.ts"
import { edition } from "./editions.ts"
import { compose } from "./free.ts"
import { type Edition, type extraLayouts, isEdition, isScene, type Options, type Scene } from "./options.ts"
import { illustration } from "./scenes.ts"
import type { Metric } from "./showcase.ts"
import { center, symbol, text } from "./svg.ts"
import type { Palette } from "./themes.ts"

type Layout = (typeof extraLayouts)[number]
const round = (x: number) => Math.round(x * 10) / 10
const path = (d: string, color: string, opacity = 1) =>
  `<path fill="${color}" opacity="${opacity}" d="${d}"/>`
const line = (d: string, color: string, width = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
const dot = (x: number, y: number, r: number, color: string, opacity = 1) =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${color}" opacity="${opacity}"/>`
const light = (s: string, i = 0) => `<g class="luz d${i % 10}">${s}</g>`
const peak = (arr: number[]) => Math.max(1, ...arr)
const monday = (s: string) => (new Date(s).getUTCDay() + 6) % 7
const fmt = (locale: string, options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" })
  return (ms: number) => formatter.format(ms).replace(".", "")
}
function heat(r: Report, o: Options) {
  const p = o.palette
  const offset = monday(r.from)
  const width = Math.min(16, 428 / Math.ceil((offset + r.days) / 7))
  const month = fmt(o.locale, { month: "short" })
  const weekday = fmt(o.locale, { weekday: "short" })
  const groups = Array<string>(5).fill("")
  const weeks: string[] = []
  const unfold = o.effect === "weeks" && o.animate && o.type === "svg"
  let labels = "",
    last = -40
  const origin = Date.parse(r.from)
  for (const [i, n] of r.values.entries()) {
    const t = origin + i * 86400000
    const x = round(47 + Math.floor((i + offset) / 7) * width)
    const y = 59 + 9 * ((i + offset) % 7)
    const level = n === 0 ? 0 : Math.ceil(4 * Math.sqrt(n / r.peak))
    const w = round(width - 1.6)
    const cell = `M${x} ${y}h${w}v7H${x}Z`
    if (unfold) {
      const week = Math.floor((i + offset) / 7)
      weeks[week] =
        (weeks[week] ?? "") + path(cell, level === 4 ? p.ring : p.fire, [0.1, 0.33, 0.55, 0.79, 1][level])
    } else groups[level] += cell
    if (
      ((!i && (new Date(t).getUTCDate() <= 7 || r.days < 28)) || new Date(t).getUTCDate() === 1) &&
      x - last >= 27 &&
      x <= 455
    ) {
      labels += text(month(t), x, 52, p.dates, 9, 25)
      last = x
    }
  }
  for (const i of [0, 2, 4, 6])
    labels += text(weekday(Date.UTC(2024, 0, 1 + i)), 18, 66 + 9 * i, p.dates, 9, 25)
  const cells = groups
    .map((d, i) => (d ? path(d, i === 4 ? p.ring : p.fire, [0.1, 0.33, 0.55, 0.79, 1][i]) : ""))
    .join("")
  const legend = groups
    .map((_, i) =>
      path(`M${368 + i * 10} 42h8v8h-8Z`, i === 4 ? p.ring : p.fire, [0.1, 0.33, 0.55, 0.79, 1][i]),
    )
    .join("")
  const sequence = weeks
    .map((week, i) => `<g class="semana s${Math.floor((i * 54) / weeks.length)}">${week}</g>`)
    .join("")
  return sequence + cells + labels + (last < 355 ? legend : "")
}

// Proyección paralela. Las caras se pintan de atrás hacia delante para que las barras se oculten entre sí.
function tower(x: number, y: number, w: number, h: number, ink: string, index: number) {
  const side = round(w * 0.53),
    rise = round(w * 0.31)
  const top = round(y - h)
  return `<g transform="translate(${round(x)} ${top})" fill="${ink}">
 <path d="M0 0h${w}v${h}H0Z"/><path d="M${w} 0l${side} -${rise}v${h}l-${side} ${rise}Z"/>
 <path fill="#0c0c0c" opacity=".37" d="M${w} 0l${side} -${rise}v${h}l-${side} ${rise}Z"/>
 <path d="M0 0l${side} -${rise}h${w}L${w} 0Z"/><path class="techo d${index % 10}" fill="#fff" opacity=".36" d="M0 0l${side} -${rise}h${w}L${w} 0Z"/></g>`
}
// Cada parcela se proyecta en dos ejes y se pinta de atrás hacia delante.
function city(r: Report, o: Options) {
  const p = o.palette,
    offset = monday(r.from),
    weeks = Math.ceil((offset + r.days) / 7)
  const districts = Math.ceil(weeks / 14),
    cols = Math.ceil(weeks / districts)
  const angle = (o.rotation * Math.PI) / 180,
    inclination = (o.tilt * Math.PI) / 180
  const c = Math.cos(angle),
    s = Math.sin(angle),
    z = Math.sin(inclination)
  const step = Math.min(
    11,
    436 / districts / (cols * Math.abs(c) + 7 * Math.abs(s)),
    54 / (z * (cols * Math.abs(s) + 7 * Math.abs(c))),
  )
  const height =
    Math.min(42, Math.max(14, 79 - step * z * (cols * Math.abs(s) + 7 * Math.abs(c)))) * Math.cos(inclination)
  const tiles = r.values
    .map((n, i) => {
      const week = Math.floor((i + offset) / 7),
        district = Math.floor(week / cols)
      const a = (week % cols) - (cols - 1) / 2,
        b = ((i + offset) % 7) - 3
      const depth = a * s + b * c
      const x = 247.5 + (448 / districts) * (district + 0.5 - districts / 2) + step * (a * c - b * s)
      const y = 79 + height / 2 + step * depth * z
      return { x, y, n, depth }
    })
    .sort((a, b) => a.depth - b.depth)
  const u = round(c * step * 0.9),
    v = round(s * step * 0.9),
    w = round(u * z),
    d = round(v * z)
  const roof = `l${u} ${d} ${-v} ${w} ${-u} ${-d}Z`
  let floor = "",
    towers = ""
  for (const { x, y, n, depth } of tiles) {
    const px = round(x - (u - v) / 2),
      py = round(y - (d + w) / 2)
    floor += `M${px} ${py}${roof}`
    if (!n) continue
    const h = round(1 + (height * n) / r.peak)
    const face = (x: number, y: number, a: number, b: number) =>
      `M${round(x)} ${round(y)}l${a} ${b}v${h}l${-a} ${-b}Z`
    const front = face(c > 0 ? -v : 0, c > 0 ? w : 0, u, d)
    const side = face(s > 0 ? u : 0, s > 0 ? d : 0, -v, w)
    towers += `<g fill="${n === r.peak ? p.ring : p.fire}" transform="translate(${px} ${round(py - h)})"><path d="${front}${side}M0 0${roof}"/><path d="${side}" fill="#141414" opacity=".46"/><path class="techo d${Math.round(depth + 15) % 10}" fill="#fff" opacity=".44" d="M0 0${roof}"/></g>`
  }
  const legend = Array.from({ length: districts }, (_, i) => {
    const start = Math.max(0, i * cols * 7 - offset)
    const end = (i + 1) * cols * 7 - offset
    return center(
      String(r.values.slice(start, end).reduce((sum, n) => sum + n, 0)),
      247.5 + (448 / districts) * (i + 0.5 - districts / 2),
      124,
      p.dates,
      10,
      62,
      600,
    )
  }).join("")
  return path(floor, p.ring, 0.18) + towers + legend
}
function landscape(r: Report, o: Options) {
  const p = o.palette
  const buckets = (values: number[]) => {
    const list: number[] = []
    for (let i = 0; i < values.length; i += 7) list.push(values.slice(i, i + 7).reduce((a, b) => a + b, 0))
    return list
  }
  const a = buckets(r.values),
    b = buckets(r.previousValues)
  const max = peak(a.concat(b))
  return [b, a]
    .map((series, i) => {
      const points = series.map(
        (v, j) => `${round(22 + (451 * (j + 0.5)) / series.length)} ${round(117 - (71 * v) / max)}`,
      )
      const d = `M22 117L${points.join("L")}L473 117`
      const color = i ? p.fire : p.ring
      return path(`${d}Z`, color, i ? 0.42 : 0.18) + line(d, color, i ? 2 : 1)
    })
    .join("")
}
function constellation(r: Report, o: Options, mode: "solar" | "circular" | "pixeles") {
  const p = o.palette
  const month = fmt(o.locale, { month: "short" })
  const max = peak(r.months.map((m) => m.total))
  const step = 450 / r.months.length
  let svg = ""
  if (mode === "solar")
    svg = light(dot(247, 77, 29, p.ring, 0.12)) + dot(247, 77, 16, p.ring) + dot(247, 77, 10, p.fire)
  if (mode === "circular") svg = center(String(r.active), 89, 85, p.ring, 16, 36, 700)
  const first = Date.parse(r.from)
  let planets = ""
  let index = 0
  for (const [i, m] of r.months.entries()) {
    const a = (2 * Math.PI * i) / r.months.length - Math.PI / 2
    const x = round(22 + step * (i + 0.5))
    const name = month(Date.parse(`${m.key}-01`))
    if (mode === "solar") {
      const t = Math.floor(i / 2)
      const dir = i % 2 === 0 ? -1 : 1
      const radius = round(29 + (184 * (Math.floor(i / 2) + 0.5)) / Math.ceil(r.months.length / 2))
      const altitude = round(9 + (20 * radius) / 220)
      const phase = (t % 2 ? 0.46 : -0.46) * dir
      svg += `<ellipse cx="247" cy="77" rx="${radius}" ry="${altitude}" fill="none" stroke="${p.stroke}" stroke-width="1"/>`
      const cx = round(247 + dir * radius * Math.cos(phase)),
        cy = round(77 + altitude * Math.sin(phase))
      planets += dot(cx, cy, m.total ? 3 + 7 * Math.sqrt(m.total / max) : 2, i % 3 ? p.fire : p.ring)
      planets += center(String(i + 1), cx, cy - 12, p.dates, 8, 18)
      svg += center(`${i + 1} ${name}`, x, 120, p.dates, 8, step - 1)
      continue
    }
    if (mode === "circular") {
      const col = Math.floor(i / 4),
        row = i % 4,
        left = 155 + col * 81
      svg +=
        text(name, left, 53 + row * 20, p.dates, 10, 26) +
        text(String(m.total), left + 30, 53 + row * 20, p.sideNums, 11, 45, 700)
    } else svg += center(name, x, 119, p.dates, 9, step - 3)
    while (index < r.values.length) {
      const date = new Date(first + index * 86400000)
      if (date.toISOString().slice(0, 7) !== m.key) break
      const day = date.getUTCDate() - 1,
        n = r.values[index++]
      const alpha = n ? round(0.32 + 0.68 * Math.sqrt(n / r.peak)) : 0.12
      const color = n === r.peak ? p.ring : p.fire
      if (mode === "circular") {
        const theta = a + (2 * Math.PI * ((day % 5) + 0.5)) / 5 / r.months.length
        const radius = 21 + 3.45 * Math.floor(day / 5)
        svg += dot(89 + radius * Math.cos(theta), 81 + radius * Math.sin(theta), 1.25, color, alpha)
      } else
        svg += path(`M${round(x - 14 + (day % 5) * 6)} ${48 + Math.floor(day / 5) * 9}h5v7h-5Z`, color, alpha)
    }
  }
  return svg + planets
}
function months(layout: Layout, r: Report, o: Options) {
  const p = o.palette
  const labels = fmt(o.locale, { month: "short" })
  const values = r.months.map((m) => (layout === "historial" ? m.best : m.total))
  const previous = r.previousMonths.map((m) => m.total)
  const compare = layout === "evolucion"
  const step = 450 / Math.max(values.length, compare ? previous.length : 0)
  const scale = (layout === "torres" ? 42 : 53) / peak(compare ? values.concat(previous) : values)
  let svg = ""
  const points: string[] = []
  if (compare) svg += line("M22 103H473", p.stroke)
  for (let i = 0; i < Math.max(values.length, compare ? previous.length : 0); i++) {
    const x = round(22 + step * (i + 0.5)),
      h = round((values[i] ?? 0) * scale)
    const month = r.months[i]
    if (month) svg += center(labels(Date.parse(`${month.key}-01`)), x, 119, p.dates, 9, step - 4)
    if (compare) {
      const oldHeight = round((previous[i] ?? 0) * scale)
      if (oldHeight) svg += path(`M${x - 7} 103v-${oldHeight}h14v${oldHeight}Z`, p.ring, 0.28)
      if (month) {
        points.push(`${x} ${103 - h}`)
        svg += dot(x, 103 - h, 3, p.fire)
      }
    } else if (layout === "torres") {
      svg += tower(x - 12, 104, 17, Math.max(2, h), h ? p.fire : p.stroke, i)
      if (h) svg += center(String(values[i]), x, 94 - h, p.dates, 9, step - 2, 600)
    } else {
      const y = round(104 - h)
      svg += line(`M${x} 104V${y}`, p.stroke, 4) + dot(x, y, 5, h ? p.ring : p.stroke)
      svg += center(String(values[i]), x, y - 9, p.sideLabels, 10, step - 2, 700)
    }
  }
  return svg + (points.length ? line(`M${points.join("L")}`, p.fire, 2.4) : "")
}
function clock(r: Report, o: Options) {
  const p = o.palette,
    scale = peak(r.weekdays)
  const weekday = fmt(o.locale, { weekday: "short" })
  let svg = `<g transform="translate(105 83)">${dot(0, 0, 37, p.fire, 0.09)}`
  const pos = (i: number, len: number) => [
    round(Math.sin((i * Math.PI * 2) / 7) * len),
    round(-Math.cos((i * Math.PI * 2) / 7) * len),
  ]
  r.weekdays.forEach((value, i) => {
    const [x, y] = pos(i, 35)
    const [a, b] = pos(i, 7 + (value * 28) / scale)
    const left = i < 4 ? 182 : 326
    const top = 57 + (i % 4) * 19
    svg +=
      line(`M0 0L${x} ${y}`, p.stroke, 5) +
      line(`M0 0L${a} ${b}`, value ? p.fire : p.stroke, 5) +
      dot(a, b, 3.8, value ? p.ring : p.stroke)
    svg +=
      text(weekday(Date.UTC(2024, 0, 1 + i)), left - 105, top - 83, p.dates, 11, 45) +
      text(String(value), left - 49, top - 83, p.sideNums, 12, 70, 700)
  })
  return `${svg + dot(0, 0, 7, p.ring)}</g>`
}
function sky(r: Report, p: Palette) {
  let svg = ""
  const tracks = [0, 1, 2].map(() => [] as string[])
  r.values.forEach((v, i) => {
    if (!v) return
    const x = round(26 + (440 * i) / Math.max(1, r.days - 1)),
      y = round(115 - 62 * Math.sqrt(v / r.peak))
    tracks[i % 3].push(`${x} ${y}`)
    svg += light(dot(x, y, 1 + 2.7 * Math.sqrt(v / r.peak), i % 2 ? p.fire : p.ring), i)
  })
  return (
    tracks
      .filter((a) => a.length)
      .map((a) => line(`M${a.join("L")}`, p.stroke, 0.8))
      .join("") + svg
  )
}
function waves(r: Report, p: Palette) {
  const n = Math.min(r.days, 56)
  const bands = Array<number>(n).fill(0)
  r.values.forEach((v, i) => {
    bands[Math.floor((i * n) / r.days)] += v
  })
  const max = peak(bands)
  return bands
    .map((v, i) => {
      const x = round(22 + (450 * (i + 0.5)) / n),
        h = round(2 + (35 * v) / max)
      return light(line(`M${x} ${83 - h}v${2 * h}`, v ? p.fire : p.stroke, 5), i)
    })
    .join("")
}
function grove(r: Report, p: Palette) {
  return r.months
    .map(({ active }, i) => {
      const x = round(22 + (450 * (i + 0.5)) / r.months.length)
      let tree = line("M0 0V-8", p.dates, 2)
      for (let j = 0; j < active; j++) {
        const y = -8 - 2 * j
        const side = j % 2 ? 1 : -1
        tree += line(`M0 ${y}v-2`, p.dates, 1.5)
        tree += path(
          `M0 ${y}q${side * 9} 1 ${side * 13} -7q${-side * 12} -1 ${-side * 13} 7Z`,
          j % 3 ? p.ring : p.fire,
        )
      }
      return `<g transform="translate(${x} 105)">${tree}${center(String(active), 0, 15, p.dates, 10, 29)}</g>`
    })
    .join("")
}

function graphic(layout: Exclude<Layout, "libre" | Scene | Edition>, r: Report, o: Options) {
  const p = o.palette
  const es = o.locale.startsWith("es")
  const number = new Intl.NumberFormat(o.locale, { maximumFractionDigits: 1 })
  const pct = (n: number) => `${number.format(n)}%`
  switch (layout) {
    case "calendario":
      return heat(r, o)
    case "ciudad":
      return city(r, o)
    case "circular":
    case "solar":
    case "pixeles":
      return constellation(r, o, layout)
    case "montanas":
      return landscape(r, o)
    case "torres":
    case "historial":
    case "evolucion":
      return months(layout, r, o)
    case "reloj":
      return clock(r, o)
    case "ondas":
      return waves(r, p)
    case "bosque":
      return grove(r, p)
    case "galaxia":
      return sky(r, p)
    case "logros": {
      const { xp, level, progress } = rank(r.total, r.active, o.scoring)
      const won = r.achievements.filter(Boolean).length
      const stars = r.achievements
        .map((earned, i) => {
          const x = 193 + i * 62
          const title = (
            es
              ? ["Inicio", "7 días", "100 aportes", "30 días", "Meta"]
              : ["+1", "7 d", "+100", "30 d", "100%"]
          )[i]
          const color = earned ? p.ring : p.dates
          const icon = (["aportes", "calendario", "actividad", "sol", "marca"] as const)[i]
          const seal = dot(x, 73, 20, color, 0.14) + symbol(icon, x - 10, 63, color, 20)
          const rays =
            earned && i === 4
              ? light(
                  path(
                    `M${x} 44l4 14 12 -7 -3 13 14 3 -12 9 10 12 -15 -3 -5 14 -6 -11 -12 9 1 -13 -14 -3 9 -9 -8 -10 14 1 -2 -12 10 7Z`,
                    p.fire,
                    0.35,
                  ),
                  4,
                )
              : ""
          return (
            rays +
            `<g opacity="${earned ? 1 : 0.6}">${seal}${earned ? light(symbol("bien", x + 9, 82, p.fire, 14), i) : ""}${center(title, x, 114, color, 9, 58, 600)}</g>`
          )
        })
        .join("")
      return (
        text(`${es ? "Nivel" : "★"} ${level}`, 23, 66, p.sideNums, 22, 126, 700) +
        text(`${number.format(xp)} XP · ${won}/5`, 23, 88, p.dates, 11, 130) +
        line("M24 105h118", p.stroke, 7) +
        (progress ? line(`M24 105h${round(1.18 * progress)}`, p.ring, 7) : "") +
        light(dot(24 + 1.18 * progress, 105, 4, p.fire)) +
        stars
      )
    }
    case "objetivos": {
      const filled = round(445 * Math.min(1, r.total / r.goal))
      return (
        text(es ? "Meta" : "100%", 23, 61, p.dates, 12, 69) +
        text(`${number.format(r.total)} / ${number.format(r.goal)}`, 95, 61, p.sideNums, 16, 245, 700) +
        center(pct(r.progress), 417, 62, p.ring, 23, 110, 700) +
        line("M25 92H470", p.stroke, 14) +
        (filled ? line(`M25 92h${filled}`, p.fire, 14) + light(dot(25 + filled, 92, 5, p.ring)) : "")
      )
    }
    case "resumen": {
      const labels = es
        ? [
            "Días activos",
            "Constancia",
            "Media diaria",
            "Récord diario",
            "Periodo anterior",
            "Proyección anual",
          ]
        : ["d", "%", "∑ / d", "↑", "−1", "~ ∑"]
      return [
        `${r.active} / ${r.days}`,
        pct(r.consistency),
        number.format(r.average),
        r.peak,
        r.previous,
        r.projection,
      ]
        .map((n, i) => {
          const x = 22 + 152 * (i % 3),
            y = 50 + 43 * Math.floor(i / 3)
          return (
            text(labels[i], x, y, p.dates, 10, 142) +
            text(String(n), x, y + 19, i % 2 ? p.ring : p.sideNums, 16, 137, 700)
          )
        })
        .join("")
    }
  }
}

export function annual(layout: Layout, metrics: Metric[], r: Report, o: Options, stamp = "") {
  if (isEdition(layout)) return edition(layout, metrics, r, o, stamp)
  if (isScene(layout)) return illustration(layout, metrics, r, o, stamp)
  const p = o.palette
  if (layout === "libre") return compose(metrics, r, o)
  const shown = !o.hidden[0]
  const w = 453 / metrics.length
  // Los gráficos con rótulos de meses conservan todo el ancho. Las series sin eje
  // de texto pueden crecer verticalmente junto a una columna de cifras.
  const sidebar = ["galaxia", "ondas", "montanas", "ciudad"].includes(layout)
  const left = layout === "ondas" || layout === "ciudad"
  const first = ["calendario", "evolucion", "bosque", "logros"].includes(layout)
  const invert = ["solar", "historial", "pixeles", "resumen"].includes(layout)
  const row = metrics
    .map((m, i) => {
      const x = 22 + w * i
      if (!shown)
        return (
          center(m.number, x + w / 2, 104, m.ink, 40, w - 16, 700) +
          center(m.label, x + w / 2, 132, m.title, 13, w - 15, 600) +
          center(m.detail, x + w / 2, 154, p.dates, 11, w - 10)
        )
      if (sidebar) {
        const col = left ? 20 : 340,
          cy = 40 + ((i + 0.5) * 141) / metrics.length
        return (
          (i ? line(`M${col} ${cy - 70.5 / metrics.length}h133`, p.stroke) : "") +
          text(m.number, col, cy + 4, m.ink, 28, 102, 700) +
          text(m.label, col, cy + 18, m.title, 10, 131, 600) +
          symbol(m.mark, col + 109, cy - 12, m.hue, 18)
        )
      }
      if (invert)
        return (
          (i ? line(`M${x} 143v33`, p.stroke) : "") +
          center(m.number, x + w / 2, 160, m.ink, 28, w - 10, 700) +
          center(m.label, x + w / 2, 178, m.title, 11, w - 13, 500)
        )
      const y = first ? 40 : 135
      if (layout === "torres" || layout === "reloj" || layout === "circular")
        return (
          symbol(m.mark, x, y + 12, m.hue, 23) +
          text(m.number, x + 32, y + 24, m.ink, 26, w - 38, 700) +
          text(m.label, x + 32, y + 41, m.title, 10.5, w - 38, 600)
        )
      return (
        text(m.label, x, y + 12, m.title, 11, w - 23, 600) +
        text(m.number, x - 1, y + 42, m.ink, 30, w - 21, 700) +
        symbol(m.mark, x + w - 32, y + 22, m.hue, 17)
      )
    })
    .join("")
  if (!shown) return { svg: row }
  const chart = graphic(layout, r, o)
  const guide =
    line("M22 129H473", p.stroke) + `<g class="recorrido">${light(line("M22 129h49", p.ring, 2.5))}</g>`
  let svg: string
  if (sidebar) {
    const shift = left ? 155 : 5
    svg =
      path(`M${left ? 10 : 328} 36h156v149H${left ? 10 : 328}Z`, p.sideLabels, 0.05) +
      `<g transform="translate(${shift} ${layout === "ciudad" ? 10 : -18}) scale(.67 ${layout === "ciudad" ? 1.3 : 1.53})">${chart}${guide}</g>` +
      row
  } else if (first)
    svg = row + `<g transform="translate(0 53)">${chart}</g><g transform="translate(0 -38)">${guide}</g>`
  else svg = chart + guide + row
  const summary = `${r.from} – ${r.to} · ${r.active}/${r.days} · ${r.consistency}%`
  return { svg, summary: layout === "objetivos" ? `${summary} · ${r.total}/${r.goal}` : summary }
}
