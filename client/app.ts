import { colorValue, localeKey, validTitle } from "../src/fields.js"
import { refresh, retryDelay, type State, UpdateError } from "./live.js"

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const form = el<HTMLFormElement>("settings"),
  image = el<HTMLImageElement>("card"),
  status = el("status"),
  sync = el<HTMLTimeElement>("sync")
const copy = el<HTMLButtonElement>("copy"),
  open = el<HTMLAnchorElement>("open"),
  output = el<HTMLTextAreaElement>("code"),
  copyText = el("copy-text"),
  save = el<HTMLAnchorElement>("save"),
  png = el<HTMLAnchorElement>("png"),
  expand = el<HTMLButtonElement>("expand"),
  zoom = el<HTMLDialogElement>("zoom"),
  large = el<HTMLImageElement>("large")
let format = "Markdown"
const empty = el("empty")
const theme = form.elements.namedItem("theme") as HTMLSelectElement
const excluded = form.elements.namedItem("exclude_days") as HTMLInputElement
const original = new URLSearchParams(location.search)
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
const disableMotion = form.elements.namedItem("disable_animations") as HTMLInputElement
disableMotion.defaultChecked = reducedMotion.matches
reducedMotion.addEventListener("change", () => {
  disableMotion.defaultChecked = disableMotion.checked = reducedMotion.matches
  schedule()
})
const login = form.elements.namedItem("user") as HTMLInputElement
// Solo el dominio del proyecto abre el perfil público de su autor.
if (!original.has("user") && location.hostname === "dev-readme-contributions.vercel.app") {
  login.value = "alvar3zjos3"
  login.addEventListener("focus", () => login.select(), { once: true })
}
for (const field of form.querySelectorAll("input,select")) {
  if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement)) continue
  let val = original.get(field.name)
  if (!val) continue
  if (field.name === "theme" || field.name === "locale") val = val.toLowerCase().replaceAll("_", "-")
  if (field === theme) {
    const legacy = val
    val =
      [...theme.options].find((option) => option.dataset.aliases?.split(" ").includes(legacy))?.value ??
      legacy
  }
  if (field.name === "locale" && field instanceof HTMLSelectElement) {
    const choices = new Set([...field.options].map((option) => option.value))
    val = localeKey(val, choices) ?? val
  }
  if (
    field instanceof HTMLInputElement &&
    field.type === "radio" &&
    !form.querySelector(`input[name="${field.name}"][value="${CSS.escape(val)}"]`)
  )
    continue
  if (field instanceof HTMLInputElement && field.type === "checkbox") field.checked = val === "true"
  else if (field instanceof HTMLInputElement && field.type === "radio") field.checked = val === field.value
  else if (field instanceof HTMLInputElement || [...field.options].some((o) => o.value === val))
    field.value = val
}
let last: State | undefined
let active: AbortController | undefined
let timer = 0,
  failures = 0,
  limitedUntil = 0
let user = "",
  link = ""
function display(text: string, kind = "") {
  status.textContent = text
  status.dataset.kind = kind
}
function code() {
  open.hidden = !link
  png.hidden = save.hidden = expand.disabled = !link
  if (!link) {
    save.removeAttribute("href")
    png.removeAttribute("href")
    if (!last) zoom.close()
  }
  open.removeAttribute("href")
  copy.disabled = !link
  copyText.textContent = "Copiar código"
  if (!link) {
    output.value = ""
    return
  }
  open.href = link
  png.href = `${link}&type=png`
  if (last) {
    save.href = last.src
    save.download = `contribuciones-${user}.svg`
    large.src = last.src
  }
  const safe = link.replaceAll("&", "&amp;")
  output.value =
    format === "Markdown"
      ? `![Racha de ${user}](${link})`
      : format === "HTML"
        ? `<img src="${safe}" alt="Racha de ${user}">`
        : link
}
const names = new Set(el("tones").dataset.names?.split(" "))
const colorControls = Array.from(form.querySelectorAll<HTMLInputElement>("[data-picker]"), (picker) => {
  const key = picker.dataset.picker ?? ""
  const input = el<HTMLInputElement>(key)
  const clear = input.nextElementSibling as HTMLButtonElement
  picker.oninput = () => {
    input.value = picker.value
  }
  clear.onclick = () => {
    input.value = ""
    schedule()
  }
  return { picker, input, clear, hint: el(`hint-${key}`) }
})
const context = document.createElement("canvas").getContext("2d")
function validateFields() {
  const tones = theme.selectedOptions[0].dataset.tones?.split(" ") ?? []
  let valid = true
  colorControls.forEach(({ input, picker, clear, hint }, i) => {
    const raw = input.value.trim()
    const background = input.name === "background"
    const color = raw ? colorValue(raw, names, background) : tones[i]
    const bad = !color
    if (bad) valid = false
    input.placeholder = background ? "Color del tema" : tones[i]
    clear.disabled = !raw
    input.setAttribute("aria-invalid", String(bad))
    hint.textContent = bad
      ? background
        ? "Usa #A78BFA o un degradado como 45,15142A,4A3180."
        : "Usa un color como #A78BFA. Puedes cambiar el texto en «Textos de la tarjeta»."
      : ""
    if (context && color) {
      context.fillStyle = color.split(",")[1] ?? color
      const rgb = context.fillStyle
      const normalized = rgb.startsWith("#")
        ? rgb
        : `#${rgb
            .match(/\d+/g)
            ?.slice(0, 3)
            .map((n) => Number(n).toString(16).padStart(2, "0"))
            .join("")}`
      if (picker.value !== normalized) picker.value = normalized
    }
  })
  for (const title of form.querySelectorAll<HTMLInputElement>(".titles input")) {
    const value = title.value.trim()
    const bad = Boolean(value && !validTitle(value))
    title.setCustomValidity(bad ? "Escribe hasta 32 caracteres y evita los controles de texto." : "")
    el(`hint-${title.name}`).textContent = title.validationMessage
    if (bad) valid = false
  }
  for (const field of form.querySelectorAll<HTMLInputElement>('#sizes input[type="number"]')) {
    const bad =
      !field.validity.valid ||
      Boolean(
        field.value && !(field.name === "border_radius" ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(field.value),
      )
    el(`hint-${field.name}`).textContent = bad
      ? `Usa un valor entre ${field.min} y ${field.max}${field.step ? " con hasta dos decimales" : " sin decimales"}.`
      : ""
    field.setAttribute("aria-invalid", String(bad))
    if (bad) valid = false
  }
  const hideAll = ["hide_total_contributions", "hide_current_streak", "hide_longest_streak"].every(
    (key) => (form.elements.namedItem(key) as HTMLInputElement).checked,
  )
  el("visibility-error").textContent = hideAll ? "Deja visible al menos una métrica." : ""
  return valid && !hideAll
}
function schedule(delay = 0) {
  clearTimeout(timer)
  active?.abort()
  excluded.disabled = new FormData(form).get("mode") === "weekly"
  el("theme-name").textContent = theme.selectedOptions[0].text
  const height = form.elements.namedItem("card_height") as HTMLInputElement
  const layout = form.querySelector<HTMLInputElement>("input[name=layout]:checked")
  height.placeholder = layout?.value === "compacta" ? "112" : "195"
  const tip = el("layout-tip")
  const description = form.querySelector("[name=hide_total_contributions]:checked")
    ? "El total y la actividad de los últimos 28 días están ocultos."
    : (layout?.dataset.tip ?? "")
  if (tip.textContent !== description) tip.textContent = description
  for (const button of document.querySelectorAll<HTMLButtonElement>("#swatches button"))
    button.setAttribute("aria-pressed", String(theme.value === button.value))
  const current = form.elements.namedItem("current_label") as HTMLInputElement
  const best = form.elements.namedItem("longest_label") as HTMLInputElement
  current.placeholder = excluded.disabled ? "Racha semanal" : "Racha actual"
  best.placeholder = excluded.disabled ? "Mejor racha semanal" : "Mejor racha"
  const q = new URLSearchParams()
  for (const [key, val] of new FormData(form)) {
    const v = String(val).trim()
    if (
      v &&
      !(key === "locale" && v === "es") &&
      !(key === "mode" && v === "daily") &&
      !(key === "layout" && v === "panorama") &&
      !(key === "theme" && v === "orbita")
    )
      q.set(key, v === "on" && form.querySelector(`input[type="checkbox"][name="${key}"]`) ? "true" : v)
  }
  const next = q.get("user") ?? ""
  if (next !== user) {
    if (last) URL.revokeObjectURL(last.src)
    last = undefined
    zoom.close()
    image.hidden = true
    sync.textContent = ""
    user = next
    empty.hidden = false
    failures = 0
  }
  const valid = validateFields()
  if (!valid) el("tones").closest("details")?.setAttribute("open", "")
  if (!valid && last) {
    link = last.url
    code()
    display("Última tarjeta válida")
    return
  }
  link = ""
  code()
  if (!user || !valid) {
    display(valid ? "Sin consulta activa" : "Revisa «Colores y diseño»")
    return
  }
  if (last?.url === address(q)) {
    link = last.url
    code()
  } else if (delay) display("Actualizando…")
  if (document.hidden || !navigator.onLine) {
    display(navigator.onLine ? "Actualización en pausa" : "Sin conexión. Se reintentará al volver.", "error")
    return
  }
  const wait = Math.max(0, limitedUntil - Date.now())
  if (wait) display(`Límite de GitHub. Reintento en ${Math.ceil(wait / 1000)} s.`, "error")
  timer = window.setTimeout(() => load(q), Math.max(delay, wait))
}
function address(q: URLSearchParams) {
  return new URL(`/?${q}`, location.origin).href
}
async function load(q: URLSearchParams) {
  const controller = new AbortController()
  active = controller
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)])
  const url = address(q)
  display("Consultando GitHub…")
  let candidate = ""
  try {
    const next = await refresh(url, last, signal)
    if (next.src !== last?.src) {
      candidate = next.src
      const test = new Image()
      test.src = candidate
      await test.decode()
    }
    signal.throwIfAborted()
    if (candidate) {
      image.src = candidate
      if (last) URL.revokeObjectURL(last.src)
      candidate = ""
    }
    last = next
    failures = 0
    image.hidden = false
    empty.hidden = true
    image.alt = `Contribuciones de ${user}`
    link = url
    code()
    display("Al día", "ok")
    sync.dateTime = next.synced
    sync.title = `Última sincronización · ${new Date(next.synced).toLocaleString("es-ES")}`
    sync.textContent = `Actualizado a las ${new Date(next.synced).toLocaleTimeString("es-ES")}`
    timer = window.setTimeout(() => schedule(), 60000)
  } catch (error) {
    if (controller.signal.aborted) return
    const err = error instanceof UpdateError ? error : null
    const message = err?.message ?? "No se pudo conectar."
    if (err && [400, 403, 404].includes(err.status)) {
      if (err.status === 403 || err.status === 404) {
        if (last) URL.revokeObjectURL(last.src)
        last = undefined
        image.hidden = true
        empty.hidden = false
        sync.textContent = ""
      }
      link = ""
      code()
      display(last ? `${message} Se conserva la última tarjeta.` : message, "error")
      return
    }
    const delay = retryDelay(err?.retry ?? null, failures++)
    if (err?.status === 429) limitedUntil = Date.now() + delay
    display(
      `${message} Reintento en ${Math.ceil(delay / 1000)} s.${last ? " Se conserva la última tarjeta." : ""}`,
      "error",
    )
    timer = window.setTimeout(() => schedule(), delay)
  } finally {
    if (candidate) URL.revokeObjectURL(candidate)
  }
}
form.addEventListener("input", () => schedule(400))
form.addEventListener("submit", (e) => {
  e.preventDefault()
  schedule()
})
form.addEventListener("reset", () => setTimeout(() => schedule(), 0))
const formats = document.querySelectorAll<HTMLButtonElement>("#format button")
for (const tab of formats)
  tab.onclick = () => {
    format = tab.textContent
    for (const item of formats) item.setAttribute("aria-pressed", String(tab === item))
    code()
  }
const dark = el("dark")
dark.onclick = () => {
  const selected = dark.getAttribute("aria-pressed") !== "true"
  dark.setAttribute("aria-pressed", String(selected))
  for (const stage of document.querySelectorAll(".stage")) stage.classList.toggle("night", selected)
}
expand.onclick = () => zoom.showModal()
for (const button of document.querySelectorAll<HTMLButtonElement>("dialog .close")) {
  button.onclick = () => button.closest("dialog")?.close()
}
const gallery = el<HTMLDialogElement>("gallery"),
  search = el<HTMLInputElement>("search"),
  source = el<HTMLSelectElement>("source"),
  choices = el("choices")
function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}|[_ -]/gu, "")
}
function showThemes() {
  const query = normalize(search.value)
  const fragment = document.createDocumentFragment()
  for (const item of theme.options) {
    if (source.value && source.value !== item.dataset.source) continue
    if (
      !normalize(item.text).includes(query) &&
      !normalize(item.value).includes(query) &&
      !item.dataset.aliases?.split(" ").some((id) => normalize(id).includes(query))
    )
      continue
    const button = document.createElement("button")
    button.type = "button"
    button.value = item.value
    button.title = item.value
    button.setAttribute("aria-pressed", String(theme.value === item.value))
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    svg.setAttribute("viewBox", "0 0 90 18")
    svg.setAttribute("aria-hidden", "true")
    for (const [i, tone] of (item.dataset.palette ?? "").split(" ").entries()) {
      const rect = document.createElementNS(svg.namespaceURI, "rect")
      rect.setAttribute("x", String(30 * i))
      rect.setAttribute("width", "30")
      rect.setAttribute("height", "18")
      rect.setAttribute("fill", tone)
      svg.append(rect)
    }
    button.append(svg, item.text)
    button.onclick = () => {
      theme.value = item.value
      gallery.close()
      schedule()
    }
    fragment.append(button)
  }
  const total = fragment.childElementCount
  el("count").textContent = total ? `${total} ${total === 1 ? "tema" : "temas"}` : "Sin resultados"
  choices.replaceChildren(fragment)
  choices.scrollTop = 0
}
el("browse").onclick = () => {
  showThemes()
  gallery.showModal()
  search.focus()
}
search.oninput = source.onchange = showThemes
el("refresh").onclick = () => schedule()
for (const button of document.querySelectorAll<HTMLButtonElement>("#swatches button")) {
  button.onclick = () => {
    theme.value = button.value
    schedule()
  }
}
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(output.value)
    copyText.textContent = "¡Copiado!"
  } catch {
    output.select()
    copyText.textContent = "Copia el texto seleccionado"
  }
}
for (const event of ["online", "offline"]) window.addEventListener(event, () => schedule())
document.addEventListener("visibilitychange", () => schedule())
schedule()
