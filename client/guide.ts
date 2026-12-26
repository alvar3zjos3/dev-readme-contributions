import type { studio } from "./studio.js"

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const button = (id: string) => element<HTMLButtonElement>(id)
const clean = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()

export function guide(form: HTMLFormElement, editor: ReturnType<typeof studio>) {
  const name = "contributions.borrador.v1"
  const restore = button("resume-draft")
  const notice = element("draft-status")
  const open = element<HTMLDialogElement>("tour")
  const find = element<HTMLInputElement>("find-setting")
  const results = element("setting-results")
  const fields = [
    ...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input[name],select[name],#adaptive"),
  ]
  const base = (input: HTMLInputElement | HTMLSelectElement) => {
    if (input instanceof HTMLSelectElement) return input.options[0]?.value ?? ""
    if (["checkbox", "radio"].includes(input.type)) return input.defaultChecked ? input.value : ""
    return input.defaultValue
  }
  const changed = (input: HTMLInputElement | HTMLSelectElement) =>
    (input instanceof HTMLInputElement && ["radio", "checkbox"].includes(input.type) && !input.checked
      ? ""
      : input.value) !== base(input)
  const target = (c: HTMLInputElement | HTMLSelectElement) => {
    if (c.name === "keyframes") return element("motion-track")
    if (c.name === "theme") return button("browse")
    if (c.name === "order") return element("items")
    if (c.name === "blocks") return button("open-builder")
    if (c.name === "layout" || c.name === "mode") return c.closest("fieldset") ?? c
    return c.labels?.[0] ?? c
  }
  const label = (c: HTMLInputElement | HTMLSelectElement) => {
    if (c.name === "keyframes") return "Línea de tiempo y fotogramas"
    if (c.name === "layout") return "Diseño"
    if (c.name === "mode") return "Frecuencia de la racha"
    if (c.name === "order") return "Orden de las métricas"
    if (c.name === "blocks") return "Constructor libre"
    const text = c.labels?.[0]?.cloneNode(true) as HTMLElement | undefined
    if (text) for (const el of text.querySelectorAll("input,select,small,output,span,svg")) el.remove()
    return text?.textContent?.trim() || c.getAttribute("aria-label") || c.name
  }
  const names = new Map(fields.map((c) => [c, label(c)]))
  function search() {
    const query = clean(find.value)
    results.replaceChildren()
    if (!query) return
    const used = new Set<string>()
    for (const [field, title] of names) {
      if (used.has(title) || !clean(title + " " + field.name).includes(query)) continue
      used.add(title)
      const option = document.createElement("button")
      option.type = "button"
      const item = target(field)
      const unavailable = !!item.closest("[hidden]") || (field.disabled && field.name !== "blocks")
      option.textContent = title + (unavailable ? " · Depende del diseño o periodo" : "")
      option.disabled = unavailable
      option.onclick = () => {
        for (let parent: HTMLElement | null = item; parent; parent = parent.parentElement)
          if (parent instanceof HTMLDetailsElement) parent.open = true
        find.value = ""
        results.replaceChildren()
        if (item instanceof HTMLFieldSetElement)
          item.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true })
        else if (field.name === "order") item.querySelector("select")?.focus({ preventScroll: true })
        else if (item === field || field.getClientRects().length) field.focus({ preventScroll: true })
        else item.focus({ preventScroll: true })
        item.scrollIntoView({ block: "center" })
      }
      results.append(option)
    }
    if (!used.size) results.textContent = "No hay ajustes con ese nombre."
  }
  find.oninput = search
  find.onkeydown = (e) => {
    if (e.key === "Escape") {
      find.value = ""
      search()
    }
    if (e.key === "Enter") {
      e.preventDefault()
      results.querySelector<HTMLButtonElement>("button:not(:disabled)")?.click()
    }
  }

  let invalid = false,
    previous = "",
    pending = ""
  try {
    pending = localStorage.getItem(name) ?? ""
    if (pending) editor.validateSaved(pending)
  } catch {
    pending = ""
  }
  restore.hidden = !pending
  restore.onclick = () => {
    if (!pending) return
    editor.applySaved(pending)
    restore.hidden = true
    notice.textContent = "Borrador recuperado"
  }
  button("forget").onclick = () => {
    try {
      localStorage.removeItem(name)
      editor.forgetHistory()
    } catch {
      notice.textContent = "No se pudo borrar el borrador."
      return
    }
    pending = ""
    restore.hidden = true
    notice.textContent = "Borrador eliminado"
  }
  button("focus-mode").onclick = () => {
    const active = document.body.classList.toggle("focus-mode")
    button("focus-mode").setAttribute("aria-pressed", String(active))
    button("focus-mode").textContent = active ? "Salir de pantalla completa" : "Pantalla completa"
    if (active) {
      if (document.fullscreenEnabled) void document.documentElement.requestFullscreen().catch(() => {})
      form.scrollIntoView({ block: "start" })
    } else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  }
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && document.body.classList.contains("focus-mode"))
      button("focus-mode").click()
  })
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      !document.querySelector("dialog[open]") &&
      document.body.classList.contains("focus-mode")
    )
      button("focus-mode").click()
  })
  button("learn").onclick = () => open.showModal()
  for (const step of open.querySelectorAll<HTMLButtonElement>("[data-step]")) {
    step.onclick = () => {
      open.close()
      button(step.dataset.step ?? "").click()
    }
  }
  const routes = new Map([
    ["/panel", "open-dashboard"],
    ["/temas", "browse"],
    ["/versiones", "releases"],
    ["/galeria", "discover"],
    ["/documentacion", "learn"],
  ])
  function route() {
    const id = routes.get(location.pathname)
    if (id) button(id).click()
    if (location.pathname === "/estadisticas") {
      element<HTMLDetailsElement>("analysis").open = true
      element("analysis").scrollIntoView()
    }
  }
  function sync(valid: boolean) {
    if (!find.value) results.replaceChildren()
    const state = JSON.stringify({ version: 1, options: editor.snapshot() })
    if (previous === state && valid && !invalid) return
    invalid = !valid
    for (const c of fields) target(c).removeAttribute("data-edited")
    for (const c of fields) if (changed(c)) target(c).setAttribute("data-edited", "")
    if (find.value) search()
    if (!previous) {
      previous = state
      return
    }
    if (!valid) {
      notice.textContent = "Corrige los campos para guardar el borrador."
      return
    }
    previous = state
    try {
      editor.validateSaved(state)
      localStorage.setItem(name, state)
      pending = state
      restore.hidden = true
      notice.textContent = "Guardado en este dispositivo"
    } catch {
      notice.textContent = "No se guardó este cambio."
    }
  }
  return { sync, route }
}
