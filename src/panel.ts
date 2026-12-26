import { Failure, type Options, parse } from "./options.ts"
import { render } from "./render.ts"
import { type Calendar, calculate } from "./streak.ts"

export function parsePanel(q: URLSearchParams, now: Date) {
  const cards = q.getAll("card")
  const columns = q.get("columns") ?? "2"
  if (
    !cards.length ||
    cards.length > 6 ||
    !["1", "2"].includes(columns) ||
    q.getAll("columns").length > 1 ||
    Array.from(q.keys()).some((k) => k !== "card" && k !== "columns")
  )
    throw new Failure(400, "Elige de una a seis tarjetas y una o dos columnas.")
  const items = cards.map((query) => {
    const params = new URLSearchParams(query)
    if (
      ["type", "insights", "wrapped", "starting_year", "story", "archive", "badge", "award", "peer"].some(
        (k) => params.has(k),
      )
    )
      throw new Failure(400, "El panel admite tarjetas SVG sin año inicial.")
    const item = parse(params, now)
    return { ...item, animate: false, adaptive: false }
  })
  if (items.some((c) => c.user !== items[0].user || c.today !== items[0].today))
    throw new Failure(400, "Todas las tarjetas deben compartir cuenta y fecha de corte.")
  // El lector que necesita más historial proporciona los días de las demás tarjetas.
  const source = items.reduce((a, b) =>
    (a.range?.previousFrom ?? "") <= (b.range?.previousFrom ?? "") ? a : b,
  )
  return { source, items, columns: Math.min(Number(columns), items.length) }
}

export function place(card: string, i: number, x: number, y: number) {
  const prefix = "t" + i + "-"
  // Solo atributos de las etiquetas generadas. Se conserva literalmente el texto de las etiquetas del usuario.
  return card.replace(/^<svg /, '<svg x="' + x + '" y="' + y + '" ').replace(/<[^>]+>/g, (tag) =>
    tag
      .replaceAll(' id="', ' id="' + prefix)
      .replaceAll('="url(#', '="url(#' + prefix)
      .replace(
        'aria-labelledby="titulo detalle"',
        'aria-labelledby="' + prefix + "titulo " + prefix + 'detalle"',
      ),
  )
}
export function renderPanel(calendar: Calendar, panel: ReturnType<typeof parsePanel>, stamp?: string) {
  const { items, columns, source } = panel
  const gap = 12
  const cellWidth = Math.max(...items.map((c) => c.width))
  const rows: Options[][] = []
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns))
  const width = cellWidth * columns + gap * (columns - 1)
  let y = 0,
    index = 0
  const pieces: string[] = []
  for (const row of rows) {
    const rowHeight = Math.max(...row.map((c) => c.height))
    for (const [col, config] of row.entries()) {
      const x = col * (cellWidth + gap) + (cellWidth - config.width) / 2
      pieces.push(
        place(
          render(calculate(calendar, config), config, stamp),
          index++,
          x,
          y + (rowHeight - config.height) / 2,
        ),
      )
    }
    y += rowHeight + gap
  }
  const height = y - gap
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="panel" lang="es"><title id="panel">Actividad de @${source.user} · ${items.map((c) => c.layout).join(", ")}</title>${pieces.join("")}</svg>`
}
