import { annual } from "./annual.ts"
import { decorate, families } from "./art.ts"
import { dial, mosaic, panorama, relief, skyline } from "./charts.ts"
import { archiveCard } from "./chronos.ts"
import type { Icon } from "./icons.ts"
import { awardCard, journey } from "./journey.ts"
import { motionCss } from "./motion.ts"
import { extraLayouts, isEdition, isScene, type Options } from "./options.ts"
import { renderFeature } from "./showcase.ts"
import { storyCard } from "./stories.ts"
import type { Calendar, Stats } from "./streak.ts"
import { center, date, escapeXml, symbol, text } from "./svg.ts"
import { period } from "./trends.ts"
import { automaticCss, jakarta } from "./typography.ts"
import { yearbook } from "./wrapped.ts"

// La Action, la CLI y la API eligen la misma representación para cada consulta.
export function cardRenderer(calendar: Calendar, stats: Stats, o: Options, other?: Calendar) {
  if (o.story !== "off" || o.badge !== "off") return (stamp?: string) => storyCard(calendar, other, o, stamp)
  if (o.archive !== "off") return (stamp?: string) => archiveCard(calendar, o, stamp)
  if (o.award) {
    const trophy = journey(calendar, o.today, o.goal)
    return (stamp?: string) => awardCard(trophy, o, stamp)
  }
  return (stamp?: string) => render(stats, o, stamp)
}

export function render(s: Stats, o: Options, previous?: string) {
  const p = o.palette
  const [angle, ...stops] = p.background.split(",")
  const background = stops.length ? "url(#degradado)" : p.background
  const gradient = stops.length
    ? `<defs><linearGradient id="degradado" gradientTransform="rotate(${angle} .5 .5)">${stops.map((stop, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${stop}"/>`).join("")}</linearGradient></defs>`
    : ""
  const spanish = o.locale.split("-")[0] === "es"
  const empty = spanish ? "Sin actividad" : "—"
  const range = (run: Stats["currentStreak"]) =>
    run.start && run.end
      ? run.start === run.end
        ? date(run.start, o)
        : `${date(run.start, o)} – ${date(run.end, o)}`
      : empty
  const format = new Intl.NumberFormat(o.locale, {
    notation: o.short ? "compact" : "standard",
    maximumFractionDigits: o.short ? 1 : 0,
  })
  const rows = [
    {
      label: o.text.total,
      value: s.totalContributions,
      detail: s.firstContribution ? (spanish ? "Desde " : "") + date(s.firstContribution, o) : empty,
    },
    { label: o.text.current, value: s.currentStreak.length, detail: range(s.currentStreak) },
    { label: o.text.record, value: s.longestStreak.length, detail: range(s.longestStreak) },
  ]
  let desc = rows
    .filter(
      (_, i) =>
        !o.hidden[i] &&
        (o.layout !== "libre" ||
          o.blocks.some(
            ([kind, , , , , , , , layer]) => !layer?.[5] && kind === ["total", "racha", "mejor"][i],
          )),
    )
    .map((c) => `${c.label}: ${c.value}, ${c.detail}`)
    .join(". ")
  const compact = o.layout === "compacta"
  let height = (compact ? 112 : 195) + (s.excludedDays.length ? 19 : 0)
  const recent = period(s.recent, o, format)
  const { span, total: recentTotal } = recent
  const moving = o.animate && o.type === "svg"
  const style =
    (moving ? `<style>${motionCss(o.layout)}</style>` : "") +
    (o.type === "svg" && o.adaptive ? `<style>${automaticCss}</style>` : "") +
    (o.type === "svg" && o.font === "jakarta" ? jakarta : "")
  const stamp = previous
    ? `${spanish ? "Sin actualizar · " : ""}${previous.slice(0, 16).replace("T", " ")} UTC`
    : ""
  if (o.wrapped !== "off") return yearbook(s, o, background, gradient, stamp)
  const header = previous
    ? symbol("error", 240, 13, p.ring) + text(stamp, 268, 28, p.dates, 11, 205)
    : o.range
      ? text(`${o.range.from} – ${o.range.to}`, 307, 28, p.dates, 10, 166)
      : text(date(o.today, o), 376, 28, p.dates, 11, 100)
  const terminal = o.layout === "terminal"
  const avatar = terminal
    ? `<circle cx="21" cy="23" r="4" fill="${p.fire}"/><circle cx="35" cy="23" r="4" fill="${p.ring}"/><circle cx="49" cy="23" r="4" fill="${p.dates}"/>`
    : symbol(s.totalContributions ? "aportes" : "vacio", 21, 13, p.ring)
  const standard = `<g class="emblema">${avatar}</g>${text(`@${o.user}`, terminal ? 69 : 49, 28, p.sideLabels, 14, previous ? 155 : o.range ? 244 : 296, 700)}${header}`
  let body = ""
  const selected = Array.from(o.order, Number)
    .filter((i) => !o.hidden[i])
    .map((i) => ({ ...rows[i], i }))
  const mark = (i: number): Icon =>
    o.icons[i] !== "default" ? o.icons[i] : i === 0 ? "aportes" : i === 1 ? "actividad" : "marca"
  const hue = (i: number) => (i === 1 ? p.ring : p.fire)
  const labelColor = (i: number) => (i === 1 ? p.currStreakLabel : p.sideLabels)
  const numberColor = (i: number) => (i === 1 ? p.currStreakNum : p.sideNums)
  const line = (x: number, y: number, x2: number, y2: number) =>
    `<path stroke="${p.stroke}" stroke-width="1" opacity=".8" d="M${x} ${y}L${x2} ${y2}"/>`
  const rightValue = (n: string, x: number, y: number, color: string, size: number, w: number) =>
    `<g text-anchor="end">${text(n, x, y, color, size, w, 700)}</g>`
  const badge = (i: number, x: number, y: number) => symbol(mark(i), x, y, hue(i), 18)
  if (o.layout === "compacta") {
    const step = 457 / selected.length
    body += `<path d="M14 43H481V101H14Z" fill="${p.sideNums}" opacity=".052"/>`
    if (moving)
      body += `<path class="guia" d="M21 43H474" pathLength="100" stroke="${p.ring}" stroke-width="3" stroke-linecap="round" stroke-dasharray="22 116"/>`
    selected.forEach(({ i, label, value }, index) => {
      const x = 22 + step * index
      if (index) body += line(x - 9, 58, x - 9, 94)
      body +=
        symbol(mark(i), x + 2, 64, hue(i), 19) +
        text(label, x + 29, 64, labelColor(i), 10, step - 40, 600) +
        text(format.format(value), x + 28, 91, numberColor(i), 25, step - 40, 700)
    })
  } else if (o.layout === "lista") {
    const step = 139 / selected.length
    selected.forEach(({ i, label, value, detail }, index) => {
      const top = 41 + step * index,
        y = top + step / 2
      if (moving)
        body += `<rect class="fila f${index}" x="14" y="${top + 2}" width="467" height="${step - 4}" rx="7" opacity="0" fill="${hue(i)}"/>`
      body +=
        line(22, top, 473, top) +
        text(`0${index + 1}`, 22, y + 3, p.dates, 10, 18, 600) +
        symbol(mark(i), 55, y - 9, hue(i), 17) +
        text(label, 84, y + 4, labelColor(i), 13, 137, 600) +
        rightValue(format.format(value), 470, y + 8, numberColor(i), 26, 83) +
        text(detail, 229, y + 4, p.dates, 11, 148)
    })
  } else if (o.layout === "terminal") {
    body +=
      `<path d="M1 42H494V1H1Z M1 42H47V194H1Z" opacity=".065" fill="${p.sideNums}"/>` +
      line(0, 42, 495, 42) +
      line(47, 42, 47, 194)
    body += '<g font-family="DejaVu Sans Mono,ui-monospace,monospace">'
    const step = 110 / selected.length
    selected.forEach(({ i, label, value, detail }, index) => {
      const y = 49 + step * (index + 0.5)
      body +=
        text(`0${index + 1}`, 16, y + 4, p.dates, 11, 20) +
        text("❯", 59, y + 4, hue(i), 14, 15, 700) +
        text(label, 81, y + 4, labelColor(i), 13, 131, 600) +
        text("=", 220, y + 4, p.dates, 13, 14) +
        text(format.format(value), 245, y + 5, numberColor(i), 16, 72, 700) +
        text(detail, 330, y + 4, p.dates, 11, 143)
    })
    body +=
      text("❯", 59, 178, p.ring, 14, 15, 700) +
      `<rect class="cursor" x="82" y="166" width="10" height="14" fill="${p.fire}"/></g>`
  } else if (o.layout === "anillo") {
    const main = selected.find((row) => row.i === 1) ?? selected[0]
    const rest = selected.filter((m) => m !== main)
    const x = rest.length ? 103 : 247
    const ratio =
      main.i === 1 && !o.hidden[2] && s.longestStreak.length
        ? s.currentStreak.length / s.longestStreak.length
        : undefined
    body +=
      `<g transform="translate(${x} 111)" stroke="${p.dates}" opacity=".63">${Array.from({ length: 60 }, (_, i) => `<path transform="rotate(${i * 6})" d="M0 -70v${i % 5 ? 2 : 6}"/>`).join("")}</g>` +
      dial(x, 111, ratio, p) +
      badge(main.i, x - 9, 74) +
      center(format.format(main.value), x, 122, numberColor(main.i), 28, 80, 700) +
      center(main.label, x, 140, labelColor(main.i), 10, 72, 600)
    rest.forEach(({ i, label, value, detail }, index) => {
      const y = rest.length === 1 ? 112 : 78 + index * 68
      if (index) body += line(192, 111, 472, 111)
      body +=
        badge(i, 192, y - 19) +
        text(label, 218, y - 5, labelColor(i), 13, 165, 600) +
        text(detail, 218, y + 15, p.dates, 11, 167) +
        center(format.format(value), 429, y + 10, numberColor(i), 31, 82, 700)
    })
  } else if (o.layout === "horizonte") {
    const step = 452 / selected.length
    selected.forEach(({ i, label, value, detail }, index) => {
      const x = 22 + index * step
      const y = o.hidden[0] ? 92 : 57
      body +=
        line(x + step - 13, y - 12, x + step - 13, y + 32) +
        badge(i, x, y - 14) +
        text(label, x + 23, y, labelColor(i), 11, step - 33, 600) +
        text(format.format(value), x, y + 32, numberColor(i), 30, step - 12, 700)
      if (o.hidden[0]) body += text(detail, x, y + 52, p.dates, 11, step - 15)
    })
    if (!o.hidden[0])
      body +=
        skyline(s.recent, p) +
        text(span, 22, 179, p.dates, 11, 325) +
        text(recentTotal, 419, 179, p.ring, 12, 54, 700)
  } else if (o.layout === "relieve" || o.layout === "mosaico") {
    const left = o.layout === "mosaico"
    const x = o.hidden[0] ? 110 : left ? 242 : 22
    if (!o.hidden[0])
      body += left
        ? `<path fill="${p.fire}" opacity=".07" d="M11 40H224V182H11Z"/>`
        : `<path fill="${p.ring}" opacity=".07" d="M252 39H482V187H252Z"/>`
    const step = 138 / selected.length
    selected.forEach(({ i, label, value, detail }, index) => {
      const y = 43 + step * (index + 0.5)
      const width = left ? 229 : 205
      if (index) body += line(x, y - step / 2, x + width, y - step / 2)
      body +=
        badge(i, x, y - 10) +
        text(label, x + 25, y - 3, labelColor(i), 11.5, width - 95, 600) +
        text(detail, x + 25, y + 13, p.dates, 10, width - 90) +
        center(format.format(value), x + width - 30, y + 6, numberColor(i), 24, 63, 700)
    })
    if (!o.hidden[0]) {
      body += left ? mosaic(s.recent, p) : relief(s.recent, p)
      const start = left ? 22 : 270
      const baseline = left ? 171 : 182
      body +=
        text(span, start, baseline, p.dates, 11, 116) +
        text(recentTotal, start + 133, baseline, p.ring, 13, 57, 700)
    }
  } else if (o.layout === "panorama") {
    if (!o.hidden[0]) {
      const t = rows[0]
      const single = selected.length === 1
      body +=
        `<g transform="translate(0 ${single ? 28 : 0})">` +
        text(t.label, 21, 55, p.dates, 11, 166, 600) +
        text(format.format(t.value), 18, 99, p.sideNums, 49, 171, 700) +
        text(t.detail, 21, 116, p.dates, 10, 170) +
        `<g transform="translate(0 6)">${panorama(s.recent, p, moving)}</g>` +
        text(span, 207, 116, p.dates, 10, 176) +
        rightValue(recentTotal, 469, 116, p.ring, 12, 68) +
        "</g>"
    }
    const streaks = selected.filter((m) => m.i !== 0)
    streaks.forEach(({ i, label, value, detail }, index) => {
      const x = 20 + index * 235,
        y = o.hidden[0] ? 110 : 158
      body +=
        `<path d="M${x} ${y - 28}h220" stroke="${p.stroke}"/><path d="M${x} ${y - 28}h31" stroke="${hue(i)}" stroke-width="2"/>` +
        symbol(mark(i), x, y - 12, hue(i), 17) +
        text(label, x + 24, y + 1, labelColor(i), 12, 127, 600) +
        text(detail, x, y + 19, p.dates, 10, 145) +
        rightValue(format.format(value), x + 218, y + 14, numberColor(i), 35, 64)
    })
  } else {
    const metrics = selected.map(({ i, label, value, detail }) => ({
      i,
      label,
      detail,
      number: format.format(value),
      mark: mark(i),
      hue: hue(i),
      title: labelColor(i),
      ink: numberColor(i),
    }))
    const layout = extraLayouts.find((key) => key === o.layout)
    const feature: { svg: string; summary?: string } =
      layout && s.report
        ? annual(layout, metrics, s.report, o, stamp)
        : renderFeature(o.layout as Parameters<typeof renderFeature>[0], metrics, recent, o)
    body += feature.svg
    if (feature.summary) desc = [desc, feature.summary].filter(Boolean).join(". ")
  }

  if (!isEdition(o.layout) && !isScene(o.layout)) {
    const name = "@" + o.user
    const when = stamp || (o.range ? `${o.range.from} – ${o.range.to}` : date(o.today, o))
    const right = (s: string) => `<g text-anchor="end">${s}</g>`
    const sign = (x: number, y: number, width: number, size = 15) =>
      text(name, x, y, p.sideLabels, size, width, 700)
    const calendar = (x: number, y: number) => text(when, x, y, p.dates, 10, 198)
    const bottom = [
      "horizonte",
      "ascenso",
      "circular",
      "montanas",
      "historial",
      "relieve",
      "balance",
    ].includes(o.layout)
    if (o.layout === "panorama") {
      body =
        `<path d="M21 15v15m6-15v15m6-15v15" stroke="${p.fire}" stroke-width="3"/>` +
        sign(44, 28, 219, 16) +
        right(calendar(472, 27)) +
        body
    } else if (bottom) {
      const flip = ["horizonte", "circular", "balance"].includes(o.layout)
      body =
        `<g transform="translate(0 -31)">${body}</g>` +
        line(21, 154, 474, 154) +
        (flip
          ? calendar(21, 177) + right(sign(474, 179, 229))
          : sign(21, 178, 229) + right(calendar(474, 177)))
    } else if (
      ["lista", "pixel-city", "objetivos", "bosque", "fases", "mosaico", "galaxia", "reloj"].includes(
        o.layout,
      )
    ) {
      body = calendar(21, 27) + right(sign(474, 29, 235, 16)) + body
    } else if (["anillo", "radar", "panel", "evolucion", "ondas"].includes(o.layout)) {
      body =
        `<g transform="translate(22 186) rotate(-90)">${sign(0, 0, 174, 13)}</g>` +
        line(34, 12, 34, 182) +
        `<g transform="translate(36 -5) scale(.92 1)">${right(calendar(474, 27))}${body}</g>`
    } else if (["torres", "ruta", "medallas", "solar", "resumen"].includes(o.layout)) {
      body = center(name, 247, 20, p.sideLabels, 14, 314, 700) + center(when, 247, 34, p.dates, 9, 306) + body
    } else if (["compacta", "ciudad", "pixeles", "billete"].includes(o.layout)) {
      body =
        `<path d="M15 14v16m5-16v16" stroke="${p.ring}" stroke-width="2"/>` +
        sign(26, 27, 201, 13) +
        right(calendar(474, 27)) +
        body
    } else body = standard + body
  }

  let canvasWidth = 495
  const rest = s.excludedDays.length ? 19 : 0
  if (o.shape === "badge" || o.shape === "mini") {
    const badge = o.shape === "badge"
    const visible = badge ? selected.slice(0, 1) : selected
    desc = visible.map((m) => `${m.label}: ${m.value}, ${m.detail}`).join(". ")
    canvasWidth = badge ? 300 : 495
    height = (badge ? 52 : 64) + rest
    const width = badge ? 300 : 360 / visible.length
    body =
      (badge
        ? `<path d="M198 5v42" stroke="${p.stroke}"/>`
        : `<path d="M131 10V54" stroke="${p.stroke}"/>` +
          center("@" + o.user, 69, 34, p.sideLabels, 14, 122, 700)) +
      visible
        .map(({ i, label, value }, index) => {
          const x = (badge ? 0 : 135) + width * index
          return (
            `<g class="emblema">${symbol(mark(i), x + 6, 17, hue(i), 18)}</g>` +
            text(label, x + 28, 21, labelColor(i), 11, badge ? 165 : width - 32, 600) +
            text(
              format.format(value),
              badge ? 204 : x + 28,
              badge ? 34 : 42,
              numberColor(i),
              badge ? 29 : 23,
              badge ? 82 : width - 32,
              700,
            ) +
            (badge ? text("@" + o.user, 28, 39, p.dates, 11, 166) : "")
          )
        })
        .join("")
    if (stamp) {
      body += center(stamp, canvasWidth / 2, height - rest + 9, p.dates, 10, canvasWidth - 24)
      height += 16
    }
  } else if (o.shape === "square" || o.shape === "portrait" || o.shape === "wide" || o.shape === "banner") {
    const stacked = o.shape === "square" || o.shape === "portrait"
    const portrait = o.shape === "portrait"
    const banner = o.shape === "banner"
    canvasWidth = stacked ? 495 : banner ? 780 : 720
    height = (stacked ? (portrait ? 660 : 495) : 195) + rest
    const offset = stacked ? 0 : 505,
      top = stacked ? 216 : 15
    const width = canvasWidth - offset
    const step = (height - rest - top - 14) / selected.length
    body =
      `<g transform="translate(0 ${compact ? 41 : 0})">${body}</g>` +
      (stacked ? line(18, 204, 477, 204) : line(501, 16, 501, 179)) +
      selected
        .map(({ i, label, value, detail }, j) => {
          const x = offset + 14,
            y = top + step * (j + 0.5)
          const size = stacked ? 32 : 17
          return (
            `<rect x="${x}" y="${y - step / 2 + 3}" width="${width - 28}" height="${step - 6}" rx="2" fill="${hue(i)}" opacity=".065"/><path d="M${x} ${y - step * 0.32}v${step * 0.64}" stroke="${hue(i)}" stroke-width="2"/>` +
            symbol(mark(i), x + 9, y - size / 2, hue(i), size) +
            text(
              label,
              x + size + 17,
              y - (stacked ? 5 : 3),
              labelColor(i),
              stacked ? 19 : 11,
              stacked ? 244 : width - 128,
              700,
            ) +
            text(
              detail,
              x + size + 17,
              y + (stacked ? 21 : 13),
              p.dates,
              stacked ? 15 : 9,
              stacked ? 242 : width - 128,
            ) +
            center(
              format.format(value),
              offset + width - (stacked ? 96 : 50),
              y + (stacked ? 13 : 6),
              numberColor(i),
              stacked ? 36 : 18,
              stacked ? 144 : 61,
              700,
            )
          )
        })
        .join("")
  }
  const excluded = o.excluded.map((n) =>
    new Intl.DateTimeFormat(o.locale, { weekday: "short", timeZone: "UTC" }).format(
      new Date(Date.UTC(2023, 0, n + 1)),
    ),
  )
  if (excluded.length)
    body += text(
      `${o.text.rest}: ${new Intl.ListFormat(o.locale, { style: "short", type: "unit" }).format(excluded)}`,
      22,
      height - 11,
      p.excludeDaysLabel,
      12,
      canvasWidth - 44,
    )
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${o.height}" role="img" aria-labelledby="titulo detalle" lang="${escapeXml(o.locale)}">
  <title id="titulo">${escapeXml(o.text.total)} · @${escapeXml(o.user)}</title><desc id="detalle">${escapeXml(stamp ? `${stamp}. ${desc}` : desc)}</desc>${style}${gradient}
  <rect x=".5" y=".5" width="${o.width - 1}" height="${o.height - 1}" rx="${o.radius}" fill="${o.shape === "transparent" ? "none" : background}" stroke="${o.border ? p.border : "none"}"/>
  <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 ${canvasWidth} ${height}" font-family="${families[o.font]}">${decorate(body, o.shape === "transparent" ? { ...o, style: "base" } : o, height, moving, canvasWidth, !o.hidden[0] && s.totalContributions >= o.goal)}</svg>
</svg>`
}
