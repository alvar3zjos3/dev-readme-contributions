import { blocks } from "../src/blocks.js"
import { frames } from "../src/fields.js"
import { partsStorage, readParts } from "./builder.js"
import { showRhythm } from "./rhythm.js"

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const button = (id: string) => el<HTMLButtonElement>(id)
const field = (id: string) => el<HTMLInputElement>(id)
const selected = <T>(values: T[]) => values[Math.floor(Math.random() * values.length)]
const calendarYear = new Date().getUTCFullYear()

type Settings = Record<string, string>
const stars = new Set<string>()
const favoritesStorage = "contributions.favoritos.v1"
try {
  const saved = JSON.parse(localStorage.getItem(favoritesStorage) ?? "[]")
  if (Array.isArray(saved)) for (const id of saved) if (typeof id === "string") stars.add(id)
} catch {
  /* El almacenamiento puede estar bloqueado. */
}
export const favorite = (id: string) => stars.has(id)
export function studio(form: HTMLFormElement, update: () => void) {
  const input = (key: string) => form.elements.namedItem(key) as HTMLInputElement
  const select = (key: string) => form.elements.namedItem(key) as HTMLSelectElement
  const controls = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[name]")]
  const theme = select("theme"),
    adaptive = field("adaptive")
  const period = select("period"),
    goal = input("goal"),
    year = input("year"),
    start = input("starting_year")
  const layouts = [...form.querySelectorAll<HTMLInputElement>("[name=layout]")]
  const current = () => layouts.find((c) => c.checked) ?? layouts[0]
  const groups = [...el("groups").querySelectorAll("button")]
  function group(id: string) {
    for (const b of groups) b.setAttribute("aria-pressed", String(b.value === id))
    for (const item of layouts)
      if (item.parentElement) item.parentElement.hidden = item.parentElement.dataset.group !== id
  }
  const sampleTheme = button("sample-theme")
  sampleTheme.onclick = () => {
    theme.value = current().dataset.theme ?? "carbon"
    adaptive.checked = false
    update()
  }
  const chooser = el<HTMLSelectElement>("choose-layout")
  for (const button of groups) {
    const group = document.createElement("optgroup")
    group.label = button.textContent
    for (const choice of layouts) {
      const label = choice.parentElement
      if (label?.dataset.group === button.value)
        group.append(new Option(label.textContent.trim(), choice.value))
    }
    chooser.append(group)
  }
  chooser.onchange = () => layouts.find((c) => c.value === chooser.value)?.click()
  function cycle(step: number) {
    const choices = layouts.filter((c) => !c.parentElement?.hidden)
    const index = choices.indexOf(current())
    choices[(index + step + choices.length) % choices.length].click()
  }
  button("previous-layout").onclick = () => cycle(-1)
  button("next-layout").onclick = () => cycle(1)
  const recent = new Map<string, HTMLInputElement>()
  for (const b of groups)
    b.onclick = () => {
      const chosen = current()
      recent.set(chosen.parentElement?.dataset.group ?? "clasicos", chosen)
      const next = recent.get(b.value) ?? layouts.find((c) => c.parentElement?.dataset.group === b.value)
      if (next && next !== chosen) {
        next.checked = true
        update()
      }
    }
  const order = select("order")
  const list = el("items")
  const items = [...list.querySelectorAll<HTMLElement>("[data-id]")]
  function move(from: HTMLElement, to: HTMLElement) {
    const series = [...list.children]
    const index = series.indexOf(to)
    series.splice(series.indexOf(from), 1)
    series.splice(index, 0, from)
    const value = series.map((item) => item.getAttribute("data-id")).join("")
    order.value = value === "012" ? "" : value
    update()
  }
  let dragging: HTMLElement | undefined
  for (const row of items) {
    const [up, down] = row.querySelectorAll("button")
    up.onclick = () => {
      if (row.previousElementSibling) move(row, row.previousElementSibling as HTMLElement)
    }
    down.onclick = () => {
      if (row.nextElementSibling) move(row, row.nextElementSibling as HTMLElement)
    }
    row.ondragstart = () => {
      dragging = row
    }
    row.ondragend = () => {
      dragging = undefined
    }
    row.ondragover = (e) => e.preventDefault()
    row.ondrop = (e) => {
      e.preventDefault()
      if (dragging) move(dragging, row)
    }
  }
  function snapshot() {
    const state: Settings = {}
    for (const c of controls) {
      if (c.type === "radio" && !(c as HTMLInputElement).checked) continue
      if (c.type === "checkbox") {
        if ((c as HTMLInputElement).checked) state[c.name] = "true"
      } else if (c.value) state[c.name] = c.value
    }
    if (adaptive.checked) state.adaptive = "true"
    return state
  }
  function restore(state: Settings) {
    for (const c of controls) {
      const value = state[c.name] ?? ""
      if (c instanceof HTMLSelectElement)
        c.value = value || (c.name === "theme" ? "carbon" : c.options[0].value)
      else if (c.type === "checkbox") c.checked = value === "true"
      else if (c.type === "radio") c.checked = value ? value === c.value : c.defaultChecked
      else c.value = c.type === "range" && !value ? c.defaultValue : value
    }
    for (const control of [angle, ...colors]) control.value = control.defaultValue
    adaptive.checked = state.adaptive === "true"
    update()
  }
  const historyStorage = "contributions.historial.v1"
  const history: string[] = []
  function timeline(data: unknown) {
    if (!Array.isArray(data) || data.length > 60) throw new Error()
    return data.map((options) => JSON.stringify(validateSaved(JSON.stringify({ version: 1, options }))))
  }
  function recover(serialized: string) {
    try {
      const stored = localStorage.getItem(historyStorage)
      if (!stored || stored.length > 500000) return false
      const saved = JSON.parse(stored)
      if (
        !Number.isInteger(saved.index) ||
        !Array.isArray(saved.frames) ||
        saved.frames.length > 60 ||
        JSON.stringify(saved.frames[saved.index]) !== serialized
      )
        return false
      const frames = timeline(saved.frames)
      history.splice(0, history.length, ...frames)
      index = saved.index
      return true
    } catch {
      return false
    }
  }
  function persistHistory() {
    try {
      localStorage.setItem(
        historyStorage,
        JSON.stringify({ frames: history.map((v) => JSON.parse(v)), index }),
      )
    } catch {
      /* Se conserva la sesión en memoria. */
    }
  }
  function forgetHistory() {
    localStorage.removeItem(historyStorage)
    history.splice(0, history.length, JSON.stringify(snapshot()))
    index = 0
    button("undo").disabled = button("redo").disabled = true
  }
  let index = -1
  function travel(delta: number) {
    if (index + delta < 0 || index + delta >= history.length) return
    index += delta
    persistHistory()
    restore(JSON.parse(history[index]))
  }
  button("undo").onclick = () => travel(-1)
  button("redo").onclick = () => travel(1)
  button("shuffle").onclick = () => {
    selected(layouts).checked = true
    theme.value = selected([...theme.options]).value
    adaptive.checked = false
    select("style").selectedIndex = Math.floor(Math.random() * select("style").length)
    update()
  }
  const star = button("favorite")
  function favoriteLabel() {
    const on = favorite(theme.value)
    star.setAttribute("aria-pressed", String(on))
    star.textContent = on ? "★" : "☆"
    star.title = on ? "Quitar tema favorito" : "Guardar tema favorito"
    star.setAttribute("aria-label", star.title)
  }
  star.onclick = () => {
    if (favorite(theme.value)) stars.delete(theme.value)
    else stars.add(theme.value)
    try {
      localStorage.setItem(favoritesStorage, JSON.stringify([...stars]))
    } catch {
      star.title = "Disponible durante esta sesión"
    }
    favoriteLabel()
  }
  const canvas = el<HTMLCanvasElement>("ramp")
  const colors = ["start-color", "end-color"].map(field),
    angle = field("angle")
  function gradient() {
    const ctx = canvas.getContext("2d")
    if (ctx) {
      const a = (Number(angle.value) * Math.PI) / 180
      const x = 300 * Math.cos(a),
        y = 22.5 * Math.sin(a)
      const fill = ctx.createLinearGradient(300 - x, 22.5 - y, 300 + x, 22.5 + y)
      colors.forEach((c, i) => {
        fill.addColorStop(i, c.value)
      })
      ctx.fillStyle = fill
      ctx.fillRect(0, 0, 600, 45)
    }
    el("degrees").textContent = `${angle.value}°`
  }
  function apply() {
    gradient()
    input("background").value = [angle.value, ...colors.map((c) => c.value)].join(",")
  }
  for (const c of [...colors, angle]) c.oninput = apply
  button("gradient").onclick = () => {
    apply()
    update()
  }
  button("export").onclick = () => {
    const link = document.createElement("a")
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, options: snapshot() }, null, 2)], { type: "application/json" }),
    )
    link.href = url
    link.download = "contribuciones.json"
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  function project() {
    const options = snapshot()
    validateSaved(JSON.stringify({ version: 1, options }))
    const frames = history.flatMap((frame) => {
      try {
        return [validateSaved(JSON.stringify({ version: 1, options: JSON.parse(frame) }))]
      } catch {
        return []
      }
    })
    return {
      version: 2,
      options,
      frames,
      index: frames.findLastIndex((f) => JSON.stringify(f) === JSON.stringify(options)),
      components: readParts(localStorage.getItem(partsStorage) ?? "[]"),
    }
  }
  function importProject(data: string, validateOnly = false) {
    if (data.length > 500000) throw new Error()
    const saved = JSON.parse(data)
    if (saved?.version !== 2 || Object.keys(saved).length !== 5) throw new Error()
    const options = validateSaved(JSON.stringify({ version: 1, options: saved.options }))
    const frames = timeline(saved.frames)
    if (!Number.isInteger(saved.index) || frames[saved.index] !== JSON.stringify(options)) throw new Error()
    const incoming = readParts(JSON.stringify(saved.components))
    const merged = readParts(localStorage.getItem(partsStorage) ?? "[]")
    const ids = new Set(merged.map((item) => JSON.stringify(item)))
    for (const c of incoming)
      if (!ids.has(JSON.stringify(c))) {
        merged.push(c)
        ids.add(JSON.stringify(c))
      }
    readParts(JSON.stringify(merged))
    if (validateOnly) return
    localStorage.setItem(partsStorage, JSON.stringify(merged))
    window.dispatchEvent(new Event("components-imported"))
    history.splice(0, history.length, ...frames)
    index = saved.index
    persistHistory()
    restore(options)
  }
  button("export-project").onclick = () => {
    try {
      const href = URL.createObjectURL(new Blob([JSON.stringify(project())], { type: "application/json" }))
      const link = document.createElement("a")
      link.href = href
      link.download = "proyecto-contribuciones.json"
      link.click()
      setTimeout(() => URL.revokeObjectURL(href), 1000)
    } catch {
      el("file-info").textContent = "Revisa los campos y el almacenamiento antes de exportar."
    }
  }
  const file = field("file")
  button("import").onclick = () => file.click()
  file.onchange = async () => {
    const data = file.files?.[0]
    if (!data) return
    try {
      if (data.size > 500000) throw new Error()
      const raw = await data.text()
      if (JSON.parse(raw)?.version === 2) importProject(raw)
      else {
        if (data.size > 12000) throw new Error()
        applySaved(raw)
      }
      el("file-info").textContent = "Ajustes cargados. Puedes deshacer el cambio."
    } catch {
      el("file-info").textContent = "Archivo de ajustes inválido. Se conserva tu diseño."
    }
    file.value = ""
  }
  function validateSaved(data: string): Settings {
    const file = JSON.parse(data)
    if (Object.keys(file).length !== 2) throw new Error()
    const { version, options } = file
    if (version !== 1 || !options || typeof options !== "object" || Array.isArray(options)) throw new Error()
    for (const [name, value] of Object.entries(options)) {
      if (
        typeof value !== "string" ||
        value.length > (name === "blocks" ? 1500 : name === "keyframes" ? 192 : 100) ||
        /[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(value)
      )
        throw new Error()
      if (name === "adaptive" && value === "true") continue
      const target = controls.find((c) => c.name === name)
      if (!target) throw new Error()
      if (target instanceof HTMLSelectElement) {
        if (![...target.options].some((o) => o.value === value)) throw new Error()
      } else if (target.type === "radio") {
        if (!controls.some((c) => c.name === name && c.value === value)) throw new Error()
      } else if (target.type === "checkbox") {
        if (value !== "true") throw new Error()
      } else {
        if (name === "blocks") blocks(value)
        if (name === "keyframes") frames(value)
        const clone = target.cloneNode() as HTMLInputElement
        clone.value = value
        if (
          (clone.maxLength > 0 && value.length > clone.maxLength) ||
          clone.value !== value ||
          !clone.checkValidity()
        )
          throw new Error()
      }
    }
    return options
  }
  function applySaved(data: string) {
    const saved = validateSaved(data)
    recover(JSON.stringify(saved))
    restore(saved)
  }
  const stage = el("stage"),
    pinned = el("pinned"),
    image = el<HTMLImageElement>("card")
  const compare = button("compare"),
    more = button("pin-next")
  const fixed = new Set<string>()
  let displayed: { key: string; state: Settings; label: string } | undefined
  function comparing() {
    const on = fixed.size > 0
    compare.setAttribute("aria-pressed", String(on))
    stage.classList.toggle("comparing", on)
    el("compare-hint").hidden = pinned.hidden = !on
    el("compare-count").textContent = `${fixed.size} de 3 fijas y una en edición`
    more.disabled = !displayed || fixed.size >= 3 || fixed.has(displayed.key)
  }
  function rendered(key: string) {
    displayed = {
      key,
      state: snapshot(),
      label: el("layout-name").textContent + " · " + el("theme-name").textContent,
    }
    comparing()
  }
  function unpin() {
    fixed.clear()
    pinned.replaceChildren()
    displayed = undefined
    comparing()
  }
  function pin() {
    if (!displayed || more.disabled || image.hidden) return
    const { key, state, label } = displayed
    const cell = document.createElement("figure"),
      caption = document.createElement("figcaption"),
      copy = new Image()
    copy.src = image.src
    copy.alt = label
    const use = document.createElement("button"),
      remove = document.createElement("button")
    use.type = remove.type = "button"
    use.className = remove.className = "link"
    use.textContent = label
    use.setAttribute("aria-label", "Editar " + label)
    use.onclick = () => restore(state)
    remove.textContent = "Quitar"
    remove.setAttribute("aria-label", "Quitar " + label)
    remove.onclick = () => {
      fixed.delete(key)
      cell.remove()
      comparing()
      compare.focus()
    }
    caption.append(use, remove)
    cell.append(copy, caption)
    pinned.append(cell)
    fixed.add(key)
    comparing()
  }
  function closeComparison() {
    const last = displayed
    unpin()
    displayed = last
    comparing()
    compare.focus()
  }
  compare.onclick = () => (fixed.size ? closeComparison() : pin())
  more.onclick = pin
  button("end-compare").onclick = closeComparison
  button("profile").onclick = () => {
    const on = stage.classList.toggle("profile")
    button("profile").setAttribute("aria-pressed", String(on))
    el("profile-head").hidden = !on
  }
  adaptive.oninput = () => {
    if (adaptive.checked) theme.value = "carbon"
  }
  const lookup = field("find-release")
  const published = el("published")
  const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()
  function filterHistory() {
    let shown = 0
    const query = normalize(lookup.value)
    for (const li of published.querySelectorAll<HTMLElement>(":scope > li")) {
      li.hidden = !normalize(li.textContent ?? "").includes(query)
      if (!li.hidden) shown++
    }
    el("release-count").textContent =
      shown === 1 ? "1 versión" : shown ? shown + " versiones" : "Sin resultados"
  }
  lookup.oninput = filterHistory
  button("releases").onclick = async () => {
    el<HTMLDialogElement>("versions").showModal()
    filterHistory()
    const info = el("release-state")
    try {
      const response = await fetch("/api/v3/versions", {
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      })
      if (!response.ok) throw new Error()
      const { items, available } = await response.json()
      if (!Array.isArray(items)) throw new Error()
      for (const row of items.slice(0, 100)) {
        if (
          typeof row?.tag !== "string" ||
          !/^v\d{1,8}\.\d{1,8}\.\d{1,8}$/.test(row.tag) ||
          typeof row.date !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(row.date)
        )
          continue
        let target = published.querySelector<HTMLElement>('[data-tag="' + row.tag + '"] .source')
        if (!target) {
          const li = document.createElement("li")
          li.dataset.tag = row.tag
          target = document.createElement("div")
          target.className = "source"
          li.append(target)
          published.prepend(li)
        }
        const link = document.createElement("a")
        link.href = "https://github.com/alvar3zjos3/dev-readme-contributions/releases/tag/" + row.tag
        link.textContent = row.tag + " · " + row.date
        target.replaceChildren(link)
      }
      filterHistory()
      info.textContent = available ? "Historial actualizado" : "Último historial disponible"
    } catch {
      info.textContent = "Sin conexión con GitHub. Puedes consultar las notas guardadas."
    }
  }
  if (location.hash === "#versiones") button("releases").click()
  function sync() {
    const chosen = current()
    sampleTheme.disabled = !adaptive.checked && theme.value === chosen.dataset.theme
    sampleTheme.textContent = sampleTheme.disabled ? "Tema de la muestra aplicado" : "Usar tema de la muestra"
    const family = chosen.parentElement?.dataset.group ?? "clasicos"
    input("blocks").disabled = chosen.value !== "libre"
    const annual = family === "anuales" || family === "escenas" || family === "autor"
    if (chosen.parentElement?.hidden || index === -1) group(family)
    const visible = layouts.filter((c) => !c.parentElement?.hidden)
    chooser.value = chosen.value
    el("layout-name").textContent = chosen.parentElement?.textContent?.trim() ?? chosen.value
    el("layout-info").textContent =
      groups.find((b) => b.value === family)?.textContent +
      " · " +
      (visible.indexOf(chosen) + 1) +
      " de " +
      visible.length
    el("camera").hidden = chosen.value !== "ciudad"
    for (const [name, id] of [
      ["rotation", "turn"],
      ["tilt", "slope"],
    ]) {
      const control = input(name)
      control.disabled = chosen.value !== "ciudad"
      el(id).textContent = control.value + "°"
    }
    period.options[0].text = annual ? "Últimos 365 días" : "Todo el historial"
    period.options[4].hidden = annual
    for (const name of ["from", "to"]) {
      const date = input(name)
      date.disabled = period.value !== "custom"
      date.max = new Date().toISOString().slice(0, 10)
      if (!date.disabled && !date.value && !date.validity.badInput)
        date.value = new Date(Date.now() - (name === "from" ? 29 : 0) * 86400000).toISOString().slice(0, 10)
      el(name + "-date").hidden = date.disabled
    }
    year.disabled = period.value !== "year"
    el("which-year").hidden = year.disabled
    year.max = start.max = String(calendarYear)
    goal.disabled = !period.value && !["objetivos", "logros", "libre", "velocimetro"].includes(chosen.value)
    el("target").hidden = goal.disabled
    goal.placeholder =
      ({ day: "5", week: "25", month: "100" } as Record<string, string>)[period.value] ?? "1000"
    start.disabled = annual || !!period.value
    start.placeholder = start.disabled ? "Periodo seleccionado" : "Todo el historial"
    el<HTMLFieldSetElement>("effects").disabled = input("disable_animations").checked
    for (const [i, id] of [...(order.value || "012")].entries()) {
      const item = items[Number(id)]
      const [up, down] = item.querySelectorAll("button")
      up.disabled = i === 0
      down.disabled = i === 2
      if (list.children[i] !== item) list.insertBefore(item, list.children[i] ?? null)
    }
    const raw = input("background").value.split(",")
    if (
      raw.length === 3 &&
      /^\d{1,3}$/.test(raw[0]) &&
      raw.slice(1).every((x) => /^#?[\da-f]{6}$/i.test(x))
    ) {
      angle.value = raw[0]
      colors.forEach((c, i) => {
        c.value = `#${raw[i + 1].replace("#", "")}`
      })
    }
    gradient()
    favoriteLabel()
    const serialized = JSON.stringify(snapshot())
    if (index === -1) recover(serialized)
    if (history[index] !== serialized) {
      history.splice(index + 1)
      history.push(serialized)
      if (history.length > 60) history.shift()
      index = history.length - 1
      if (index > 0) persistHistory()
    }
    button("undo").disabled = index <= 0
    button("redo").disabled = index >= history.length - 1
    compare.disabled = Boolean(image.hidden)
    el("profile-name").textContent = `@${input("user").value}`
  }
  function setThemes(ids: string[]) {
    const available = new Set([...theme.options].map((opt) => opt.value))
    if (ids.some((id) => !available.has(id))) throw Error()
    stars.clear()
    for (const id of ids) stars.add(id)
    favoriteLabel()
    try {
      localStorage.setItem(favoritesStorage, JSON.stringify(ids))
    } catch {
      return false
    }
    return true
  }
  return {
    starred: () => [...stars],
    setThemes,
    sync,
    rendered,
    unpin,
    snapshot,
    applySaved,
    validateSaved,
    forgetHistory,
    project,
    importProject,
  }
}

export function showReport(summary?: string) {
  const section = el("report")
  section.hidden = true
  if (!summary) return
  try {
    const r = JSON.parse(summary)
    const number = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 })
    const pct = (n: number) => `${number.format(n)} %`
    const date = (iso: string) =>
      new Date(iso).toLocaleDateString("es-ES", {
        timeZone: "UTC",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    function display(id: string, values: Record<string, string | number>) {
      const cells = Object.entries(values).map(([label, value]) => {
        const cell = document.createElement("div"),
          k = document.createElement("dt"),
          v = document.createElement("dd")
        k.textContent = label
        v.textContent = String(value)
        cell.append(k, v)
        return cell
      })
      el(id).replaceChildren(...cells)
    }
    el("dates-range").textContent = `${date(r.from)} – ${date(r.to)}`
    display("facts", {
      "Días activos": r.active,
      "Sin actividad": r.inactive,
      Constancia: pct(r.consistency),
      "Media diaria": number.format(r.average),
    })
    display("more-facts", {
      "Por día activo": number.format(r.activeAverage),
      "Mejor semana": r.bestWeek?.from ? `${r.bestWeek.total} · ${date(r.bestWeek.from)}` : "—",
      [`Meta de ${number.format(r.goal)}`]: pct(r.progress),
      "Mejor día": r.record ? date(r.record) : "—",
      "Máximo diario": r.peak,
      "Mejor mes": r.bestMonth ?? "—",
      "Proyección anual": r.projection,
      "Periodo anterior": r.previous,
      Variación: r.change === null ? "Sin base" : pct(r.change),
    })
    showRhythm(r)
    section.hidden = false
  } catch {
    section.hidden = true
  }
}
