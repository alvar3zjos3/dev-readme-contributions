const day = 86400000
type Period = { start: number; values: number[] }
export function monthGrid({ start, values }: Period, index: number) {
  if (
    !Number.isFinite(start) ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= values.length ||
    values.length > 366
  )
    throw new Error("Día fuera del intervalo.")
  const current = new Date(start + index * day)
  const year = current.getUTCFullYear(),
    month = current.getUTCMonth()
  const first = Date.UTC(year, month, 1),
    next = Date.UTC(year, month + 1, 1)
  const begin = (first - start) / day,
    end = (next - start) / day
  const cells = Array.from({ length: end - begin }, (_, d) => ({
    number: d + 1,
    index: begin + d,
    count: values[begin + d] ?? null,
  }))
  const available = values.slice(Math.max(0, begin), end)
  const peak = Math.max(...values)
  return {
    first,
    cells,
    offset: (new Date(first).getUTCDay() + 6) % 7,
    peak,
    best: peak ? values.indexOf(peak) : -1,
    previous: begin > 0 ? begin - 1 : -1,
    next: end < values.length ? end : -1,
    total: available.reduce((a, b) => a + b, 0),
    active: available.filter(Boolean).length,
    days: available.length,
  }
}
export function calendar(bar: HTMLInputElement) {
  const el = (id: string) => document.getElementById(id) as HTMLElement
  const btn = (id: string) => el(id) as HTMLButtonElement
  const dialog = el("month-view") as HTMLDialogElement
  const grid = el("month-grid")
  const month = new Intl.DateTimeFormat("es", { month: "long", year: "numeric", timeZone: "UTC" })
  const full = new Intl.DateTimeFormat("es", { dateStyle: "full", timeZone: "UTC" })
  let data: Period | undefined
  function choose(i: number, focus = true) {
    if (!data || i < 0 || i >= data.values.length) return
    bar.valueAsNumber = i
    bar.dispatchEvent(new Event("input"))
    redraw(focus)
  }
  function redraw(focus = false) {
    if (!data) return
    const index = bar.valueAsNumber
    const model = monthGrid(data, index)
    el("month-name").textContent = month.format(model.first)
    el("month-day").textContent = bar.getAttribute("aria-valuetext")
    el("month-total").textContent =
      model.total + " aportes · " + model.active + " de " + model.days + " días activos en el intervalo."
    for (const [id, n] of [
      ["month-prev", model.previous],
      ["month-next", model.next],
      ["month-best", model.best],
    ] as const) {
      btn(id).disabled = n < 0
      btn(id).onclick = () => choose(n)
    }
    grid.replaceChildren()
    for (const text of ["L", "M", "X", "J", "V", "S", "D", ...Array<string>(model.offset).fill("")]) {
      const span = document.createElement("span")
      span.textContent = text
      span.setAttribute("aria-hidden", "true")
      grid.append(span)
    }
    for (const item of model.cells) {
      const n = item.index,
        b = document.createElement("button")
      b.type = "button"
      b.textContent = String(item.number)
      b.disabled = item.count === null
      b.dataset.level = String(item.count ? Math.ceil(4 * Math.sqrt(item.count / model.peak)) : 0)
      b.tabIndex = index === n ? 0 : -1
      b.setAttribute("aria-pressed", String(index === n))
      b.setAttribute(
        "aria-label",
        full.format(data.start + day * n) +
          " · " +
          (item.count === null
            ? "fuera del intervalo"
            : item.count + (item.count === 1 ? " aporte" : " aportes")),
      )
      b.onclick = () => choose(n)
      b.onkeydown = (e) => {
        if (!data) return
        const targets: Record<string, number> = {
          ArrowLeft: n - 1,
          ArrowRight: n + 1,
          ArrowUp: n - 7,
          ArrowDown: n + 7,
          Home: 0,
          End: data.values.length - 1,
          PageUp: model.previous,
          PageDown: model.next,
        }
        if (!Object.hasOwn(targets, e.key)) return
        e.preventDefault()
        choose(targets[e.key])
      }
      grid.append(b)
    }
    if (focus)
      grid.querySelector<HTMLButtonElement>("button[aria-pressed=true]")?.focus({ preventScroll: true })
  }
  btn("open-month").onclick = () => {
    if (data) {
      dialog.showModal()
      redraw(true)
    }
  }
  return (period?: Period) => {
    data = period
    if (!data) dialog.close()
    else if (dialog.open) redraw(grid.contains(document.activeElement))
  }
}
