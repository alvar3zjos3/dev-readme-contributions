import { refresh, retryDelay, type State, UpdateError } from "./live.js"

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const form = el<HTMLFormElement>("settings"),
  image = el<HTMLImageElement>("card"),
  status = el("status"),
  sync = el<HTMLTimeElement>("sync")
const copy = el<HTMLButtonElement>("copy"),
  open = el<HTMLAnchorElement>("open"),
  output = el<HTMLTextAreaElement>("code"),
  format = el<HTMLSelectElement>("format")
const empty = el("empty")
const theme = form.elements.namedItem("theme") as HTMLSelectElement
const excluded = form.elements.namedItem("exclude_days") as HTMLInputElement
const original = new URLSearchParams(location.search)
for (const field of form.querySelectorAll("input,select")) {
  if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement)) continue
  const val = original.get(field.name)
  if (!val) continue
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
  open.removeAttribute("href")
  copy.disabled = !link
  copy.textContent = "Copiar código"
  if (!link) {
    output.value = ""
    return
  }
  open.href = link
  const safe = link.replaceAll("&", "&amp;")
  output.value =
    format.value === "Markdown"
      ? `![Racha de ${user}](${link})`
      : format.value === "HTML"
        ? `<img src="${safe}" alt="Racha de ${user}">`
        : link
}
function schedule(delay = 0) {
  clearTimeout(timer)
  active?.abort()
  link = ""
  code()
  excluded.disabled = new FormData(form).get("mode") === "weekly"
  for (const button of document.querySelectorAll<HTMLButtonElement>("#swatches button"))
    button.setAttribute("aria-pressed", String(theme.value === button.value))
  const q = new URLSearchParams()
  for (const [key, val] of new FormData(form)) {
    const v = String(val).trim()
    if (
      v &&
      !(key === "locale" && v === "es") &&
      !(key === "mode" && v === "daily") &&
      !(key === "theme" && v === "pulso")
    )
      q.set(key, v === "on" && form.querySelector(`input[type="checkbox"][name="${key}"]`) ? "true" : v)
  }
  const next = q.get("user") ?? ""
  if (next !== user) {
    if (last) URL.revokeObjectURL(last.src)
    last = undefined
    image.hidden = true
    sync.textContent = ""
    user = next
    empty.hidden = false
    failures = 0
  }
  if (!user) {
    display("Sin consulta activa")
    return
  }
  if (last?.url === address(q)) {
    link = last.url
    code()
  }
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
    sync.textContent = `Última sincronización · ${new Date(next.synced).toLocaleString("es-ES")}`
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
      display(message, "error")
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
format.addEventListener("change", code)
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
    copy.textContent = "¡Copiado!"
  } catch {
    output.select()
    copy.textContent = "Copia el texto seleccionado"
  }
}
for (const event of ["online", "offline"]) window.addEventListener(event, () => schedule())
document.addEventListener("visibilitychange", () => schedule())
schedule()
