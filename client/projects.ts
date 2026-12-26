import type { dashboard } from "./dashboard.js"
import type { studio } from "./studio.js"

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const button = (id: string) => el<HTMLButtonElement>(id)
const storage = "drc.proyectos.1"
type Entry = { name: string; date: string; content: string }
const valid = (s: unknown): s is string =>
  typeof s === "string" && s.length > 0 && s.length <= 40 && !/[\p{Cc}\p{Bidi_Control}\p{Cs}]/u.test(s)
class ProjectFailure extends Error {
  status: number
  constructor(message: string, status = 0) {
    super(message)
    this.status = status
  }
}
const normalize = (s: string) =>
  s.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll(" ", "-")
export async function call(action: string, input?: object) {
  const response = await fetch(
    "/api/studio/" + action,
    input
      ? {
          method: "POST",
          headers: { "X-Studio": "1", "Content-Type": "application/json" },
          body: JSON.stringify(input),
          redirect: "error",
          cache: "no-store",
        }
      : { cache: "no-store", redirect: "error" },
  )
  const result = await response.json()
  if (!response.ok) throw new ProjectFailure(result.error || "GitHub no está disponible.", response.status)
  return result
}
export function library(editor: ReturnType<typeof studio>, panel: ReturnType<typeof dashboard>) {
  const note = el("project-note"),
    input = el<HTMLInputElement>("project-name"),
    list = el<HTMLSelectElement>("project-list")
  const draft = el<HTMLTextAreaElement>("draft")
  const fields = el<HTMLFieldSetElement>("project-fields")
  const cloud = el<HTMLDetailsElement>("cloud")
  fields.disabled = false
  fields.addEventListener("input", (e) => e.stopPropagation())
  let items: Entry[] = []
  const finder = el<HTMLInputElement>("remote-search")
  const results = el("remote-projects")
  const count = el("remote-count")
  const info = el("remote-info")
  let names: string[] = []
  let request = 0
  function suggest() {
    const choices = new Set([...items.map((v) => v.name), ...names.filter((name) => name.length <= 40)])
    el("project-names").replaceChildren(...Array.from(choices, (name) => new Option(name, name)))
  }
  function update() {
    suggest()
    list.replaceChildren(
      ...items.map(
        (e, i) => new Option(`${e.name} · ${new Date(e.date).toLocaleString("es-ES")}`, String(i)),
      ),
    )
    if (!items.length) list.add(new Option("Todavía no hay versiones", ""))
    list.disabled =
      button("project-open").disabled =
      button("project-export").disabled =
      button("project-remove").disabled =
        !items.length
  }
  function read() {
    const raw = localStorage.getItem(storage) ?? "[]"
    const values = JSON.parse(raw)
    if (
      !Array.isArray(values) ||
      values.length > 240 ||
      !values.every(
        (v) => valid(v.name) && typeof v.content === "string" && Number.isFinite(Date.parse(v.date)),
      )
    )
      throw Error()
    items = values
    update()
  }
  try {
    read()
  } catch {
    note.textContent = "No se pudo leer la biblioteca local."
    update()
  }
  window.addEventListener("storage", (e) => {
    if (e.key === storage) {
      try {
        read()
      } catch {
        note.textContent = "No se pudo actualizar la biblioteca."
      }
    }
  })
  function capture() {
    const name = input.value.trim()
    if (!valid(name)) throw Error()
    const card = editor.project()
    if (card.index < 0) {
      card.index = card.frames.length
      card.frames.push(card.options)
    }
    const data = JSON.stringify({ format: 1, name, card, board: panel.snapshot(), markdown: draft.value })
    if (new Blob([data]).size > 500000) throw Error()
    return data
  }
  function restore(content: string) {
    const data = JSON.parse(content)
    if (
      data.format !== 1 ||
      Object.keys(data).length !== 5 ||
      !valid(data.name) ||
      typeof data.markdown !== "string" ||
      data.markdown.length > 64000 ||
      data.markdown.includes("\0") ||
      /[\p{Bidi_Control}\p{Cs}]/u.test(data.markdown)
    )
      throw Error()
    const board = panel.read(JSON.stringify(data.board))
    const card = JSON.stringify(data.card)
    editor.importProject(card, true)
    if (!confirm("¿Abrir «" + data.name + "» y sustituir el diseño, el panel y el borrador actuales?"))
      return false
    editor.importProject(card)
    panel.load(board)
    draft.value = data.markdown
    input.value = data.name
    note.textContent = "Versión abierta."
    return true
  }
  button("project-save").onclick = () => {
    try {
      const name = input.value.trim(),
        content = capture()
      read()
      const other = items.filter((v) => v.name !== name)
      if (new Set(other.map((v) => v.name)).size >= 20) {
        note.textContent = "Ya hay 20 proyectos."
        return
      }
      const previous = items.filter((v) => v.name === name)
      if (previous[0]?.content === content) {
        note.textContent = "Esta versión ya está guardada."
        return
      }
      if (previous.length >= 12 && !confirm("¿Sustituir la revisión más antigua de este proyecto?")) return
      localStorage.setItem(
        storage,
        JSON.stringify([
          { name, date: new Date().toISOString(), content },
          ...previous.slice(0, 11),
          ...other,
        ]),
      )
      read()
      note.textContent = "Versión guardada en este dispositivo."
    } catch {
      note.textContent = "Comprueba el nombre, los campos, el límite de 500 kB y el espacio disponible."
    }
  }
  const selected = () => items[list.selectedIndex]
  button("project-open").onclick = () => {
    try {
      restore(selected().content)
    } catch {
      note.textContent = "No se pudo abrir la versión seleccionada."
    }
  }
  button("project-export").onclick = () => {
    const link = document.createElement("a")
    link.href = URL.createObjectURL(new Blob([selected().content], { type: "application/json" }))
    link.download = "studio.json"
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 2000)
  }
  const address = el<HTMLTextAreaElement>("project-address")
  button("project-share").onclick = async () => {
    address.hidden = true
    if (!selected()) {
      note.textContent = "Guarda y selecciona una versión antes de compartirla."
      return
    }
    const { name, content } = selected()
    if (
      !confirm(
        "¿Incluir el contenido completo de «" + name + "» en el enlace? Revísalo antes de compartirlo.",
      )
    )
      return
    try {
      const data = await new Response(
        new Blob([content]).stream().pipeThrough(new CompressionStream("gzip")),
      ).bytes()
      if (data.length > 9000) throw Error()
      const fragment = btoa(String.fromCharCode(...data))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replaceAll("=", "")
      address.value = location.origin + "/generador#proyecto=" + fragment
      address.hidden = false
      note.textContent = "Copia el enlace. El proyecto va en el fragmento de la URL."
      address.select()
    } catch {
      note.textContent = "No se pudo crear un enlace corto. Descarga el archivo JSON."
    }
  }
  async function shared() {
    if (!location.hash.startsWith("#proyecto=")) return
    const fragment = location.hash.slice(10)
    history.replaceState(null, "", location.pathname + "#proyectos")
    try {
      if (!/^[a-zA-Z0-9_-]{1,12000}$/.test(fragment)) throw Error()
      const bytes = Uint8Array.from(atob(fragment.replaceAll("-", "+").replaceAll("_", "/")), (x) =>
        x.charCodeAt(0),
      )
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader()
      const parts: Uint8Array<ArrayBuffer>[] = []
      let size = 0
      for (;;) {
        const { value, done } = await stream.read()
        if (done) break
        size += value.length
        if (size > 500000) {
          await stream.cancel()
          throw Error()
        }
        parts.push(new Uint8Array(value))
      }
      restore(await new Blob(parts).text())
    } catch {
      note.textContent = "Enlace de proyecto no válido. Se conserva tu diseño."
    }
  }
  void shared()
  button("project-remove").onclick = () => {
    const item = selected()
    if (!confirm("¿Eliminar esta versión local de «" + item.name + "»?")) return
    try {
      read()
      localStorage.setItem(
        storage,
        JSON.stringify(items.filter((v) => v.date !== item.date || v.content !== item.content)),
      )
      read()
      note.textContent = "Versión eliminada."
    } catch {
      note.textContent = "No se pudo eliminar la versión."
    }
  }
  const file = el<HTMLInputElement>("project-file")
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ""
    if (!f) return
    try {
      if (f.size > 500000) throw Error()
      restore(await f.text())
    } catch {
      note.textContent = "Proyecto incompatible. Revisa el archivo."
    }
  }
  const auth = el("cloud-state")
  let user = "",
    remote = "",
    revision: string | null = null
  function displayProjects() {
    const query = normalize(finder.value)
    const matching = names.filter((name) => name.includes(query))
    count.textContent = !names.length
      ? ""
      : matching.length
        ? `${matching.length} de ${names.length} · Elige una copia para abrirla.`
        : "No hay proyectos que coincidan."
    results.replaceChildren(
      ...matching.map((name) => {
        const entry = document.createElement("button")
        entry.type = "button"
        entry.textContent = name
        entry.setAttribute("aria-label", "Abrir proyecto " + name)
        entry.onclick = () => run(() => pull(name))
        return entry
      }),
    )
  }
  finder.oninput = displayProjects
  finder.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault()
      const first = results.querySelector("button")
      if (e.key === "Enter" && results.childElementCount === 1) first?.click()
      else first?.focus()
    }
  }
  function resetList() {
    request++
    names = []
    finder.value = ""
    info.textContent = ""
    revision = null
    remote = ""
    suggest()
    displayProjects()
  }
  async function refreshProjects() {
    if (!user) return
    const seq = ++request
    info.textContent = "Buscando proyectos en GitHub…"
    button("remote-refresh").disabled = true
    try {
      const result = await call("project", { operation: "list", confirm: user })
      if (seq !== request) return
      if (
        !Array.isArray(result.projects) ||
        result.projects.length > 1000 ||
        !result.projects.every(
          (name: unknown) => typeof name === "string" && /^[a-z0-9][a-z0-9-]{0,47}$/.test(name),
        )
      )
        throw Error()
      names = result.projects
      suggest()
      displayProjects()
      info.textContent = result.partial
        ? "Lista parcial de GitHub. Puedes recuperar otras copias por su nombre."
        : names.length
          ? ""
          : "Aún no tienes proyectos en GitHub. Ponle nombre al primero y pulsa Enviar versión."
    } catch (e) {
      if (seq !== request) return
      if (e instanceof ProjectFailure && [401, 403, 409].includes(e.status)) {
        resetList()
        if (e.status !== 403) {
          user = ""
          el("cloud-tools").hidden = true
          button("connect").hidden = false
          auth.textContent = e.message
        }
      }
      info.textContent =
        e instanceof ProjectFailure ? e.message : "No se pudo actualizar la lista. Vuelve a intentarlo."
    } finally {
      if (seq === request || !names.length) button("remote-refresh").disabled = false
    }
  }
  button("remote-refresh").onclick = () => void refreshProjects()
  async function session() {
    try {
      const result = await call("session")
      if (user !== result.user) resetList()
      user = result.user ?? ""
      button("connect").hidden = !result.enabled || Boolean(user)
      el("cloud-tools").hidden = !user
      auth.textContent = user
        ? "Conectado como @" + user + " · Repositorio privado dev-readme-studio"
        : result.enabled
          ? "Necesitas una GitHub App instalada en tu repositorio privado dev-readme-studio."
          : "El acceso opcional a GitHub está desactivado. Puedes transferir proyectos con archivos JSON."
      if (user) await refreshProjects()
    } catch {
      resetList()
      el("cloud-tools").hidden = true
      auth.textContent = "No se pudo consultar la sesión."
    }
  }
  if (location.hash === "#proyectos") cloud.open = true
  let pending = false
  const activate = async () => {
    if (!cloud.open || pending) return
    pending = true
    try {
      await session()
    } finally {
      pending = false
    }
  }
  cloud.ontoggle = activate
  if (cloud.open) void activate()
  async function run(task: () => Promise<void>) {
    fields.disabled = true
    try {
      await task()
    } catch (e) {
      note.textContent = e instanceof ProjectFailure ? e.message : "Comprueba el proyecto y la conexión."
    } finally {
      fields.disabled = false
    }
  }
  button("connect").onclick = () =>
    run(async () => {
      if (!confirm("¿Continuar a GitHub? Guarda la versión actual antes de salir del editor.")) return
      const destination = new URL((await call("connect", {})).url)
      if (destination.origin !== "https://github.com" || destination.pathname !== "/login/oauth/authorize")
        throw Error()
      location.assign(destination)
    })
  button("check-repo").onclick = () =>
    run(async () => {
      note.textContent = "Comprobando el acceso de lectura…"
      const result = await call("project", { operation: "check", confirm: user })
      if (!result.readable) throw Error()
      note.textContent = `Puedes leer ${user}/dev-readme-studio. El permiso de escritura se comprobará al enviar una versión.`
    })
  button("logout").onclick = () =>
    run(async () => {
      await call("logout", {})
      remote = ""
      revision = null
      await session()
    })
  function id() {
    const name = normalize(input.value)
    if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(name))
      throw new ProjectFailure("Para sincronizar usa letras, números, espacios o guiones en el nombre.")
    return name
  }
  async function pull(key: string) {
    const data = await call("project", { operation: "read", id: key, confirm: user })
    if (!data.content) {
      note.textContent = "Aún no existe una copia remota."
      return
    }
    if (restore(data.content)) {
      remote = user + "/" + key
      revision = data.revision
    }
  }
  button("pull-project").onclick = () => run(() => pull(id()))
  button("push-project").onclick = () =>
    run(async () => {
      const key = id(),
        content = capture()
      if (
        !confirm(
          `¿Enviar tarjeta, historial, componentes, panel y README a ${user}/dev-readme-studio/proyectos/${key}.json?`,
        )
      )
        return
      const saved = await call("project", {
        operation: "write",
        id: key,
        content,
        confirm: user,
        revision: remote === user + "/" + key ? revision : null,
      })
      revision = saved.revision
      remote = user + "/" + key
      note.textContent = "Versión sincronizada con GitHub."
      finder.value = ""
      await refreshProjects()
    })
}
