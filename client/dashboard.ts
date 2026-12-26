import { imported } from "./community.js"
import { refresh, retryDelay, type State, UpdateError } from "./live.js"
import type { studio } from "./studio.js"
import {
  type Board,
  type Component,
  card,
  description,
  markup,
  panelLink,
  presetBoard,
  presets,
  readBoard,
  timeline,
} from "./workspace.js"

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const btn = (id: string) => el<HTMLButtonElement>(id)
const field = (id: string) => el<HTMLInputElement>(id)
const message = (value: string) => {
  el("panel-message").textContent = value
}
const storage = "contributions.panel.v2"
const address = (item: Component) => location.origin + "/api/v3/card?" + item.value
const options = (item: Component) =>
  JSON.stringify({
    version: 1,
    options: {
      ...imported(address(item), location.origin),
      user: new URLSearchParams(item.value).get("user"),
    },
  })
function files(get: () => Board, read: (raw: string) => Board, replace: (board: Board) => void) {
  const notice = el("file-state")
  const input = field("board-file")
  const json = () => JSON.stringify(get(), null, 2)
  const parse = async (file: File) => {
    if (file.size > 480000) throw new Error()
    return read(await file.text())
  }
  const open = async (file: File) => {
    const board = await parse(file)
    if (
      json() !== JSON.stringify(board, null, 2) &&
      (get().items.length || get().library.length) &&
      !confirm("¿Sustituir el panel y la biblioteca de este dispositivo por los del archivo?")
    )
      return false
    replace(board)
    return true
  }
  btn("export-board").onclick = () => {
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([json()], { type: "application/json" }))
    a.download = "mi-panel.json"
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  btn("import-board").onclick = () => input.click()
  input.onchange = async () => {
    try {
      const file = input.files?.[0]
      if (file && (await open(file))) {
        disconnect()
        notice.textContent = "Panel importado."
      }
    } catch {
      notice.textContent = "El archivo no contiene un panel válido."
    }
    input.value = ""
  }
  const picker = (
    window as Window & { showOpenFilePicker?: (options: object) => Promise<FileSystemFileHandle[]> }
  ).showOpenFilePicker
  let handle: FileSystemFileHandle | undefined,
    snapshot = "",
    busy = false
  function disconnect() {
    handle = undefined
    snapshot = ""
    btn("link-file").hidden = false
    btn("sync-file").hidden = btn("unlink-file").hidden = true
    notice.textContent = "Archivo desvinculado."
  }
  if (!picker) return
  el("link-area").hidden = false
  btn("unlink-file").onclick = disconnect
  btn("link-file").onclick = async () => {
    try {
      const [selected] = await picker.call(window, {
        multiple: false,
        types: [{ description: "Panel de contribuciones", accept: { "application/json": [".json"] } }],
      })
      if (!(await open(await selected.getFile()))) return
      handle = selected
      snapshot = json()
      btn("link-file").hidden = true
      btn("sync-file").hidden = btn("unlink-file").hidden = false
      notice.textContent = "Vinculado durante esta sesión. Sincroniza antes de cambiar de equipo."
    } catch {
      notice.textContent = "No se vinculó el archivo. Usa un JSON exportado desde Mi panel."
    }
  }
  async function sync(auto: boolean) {
    if (!handle || busy) return
    const target = handle
    busy = true
    try {
      const remote = await parse(await target.getFile())
      if (handle !== target) return
      const raw = JSON.stringify(remote, null, 2),
        local = json()
      if (raw !== local && raw !== snapshot && local !== snapshot) {
        notice.textContent =
          "Hay cambios en ambos equipos. Exporta una copia local antes de volver a vincular el archivo."
        return
      }
      if (raw !== local && raw === snapshot) {
        if (auto) {
          notice.textContent = "Tienes cambios locales pendientes. Pulsa Sincronizar ahora para guardarlos."
          return
        }
        const stream = await target.createWritable()
        try {
          const check = JSON.stringify(await parse(await target.getFile()), null, 2)
          if (check !== snapshot || handle !== target || json() !== local) throw new Error()
          await stream.write(local)
          await stream.close()
        } catch (err) {
          await stream.abort().catch(() => {})
          throw err
        }
        snapshot = local
      } else {
        if (raw !== local) replace(remote)
        snapshot = raw
      }
      notice.textContent = `Sincronizado · ${new Date().toLocaleTimeString("es-ES")}`
    } catch {
      notice.textContent = "No se pudo sincronizar. Comprueba el archivo y sus permisos."
    } finally {
      busy = false
    }
  }
  btn("sync-file").onclick = () => sync(false)
  window.addEventListener("focus", () => void sync(true))
  el("dashboard").addEventListener("panel-open", () => void sync(true))
}
export function dashboard(editor: ReturnType<typeof studio>, login: HTMLInputElement) {
  const modal = el<HTMLDialogElement>("dashboard"),
    grid = el("panels"),
    title = field("board-title"),
    cols = el<HTMLSelectElement>("board-columns"),
    code = el<HTMLTextAreaElement>("board-code"),
    library = el<HTMLSelectElement>("part-list")
  const add = btn("add-board")
  const previews = new Map<string, State>()
  let active: AbortController | undefined
  let retry = 0
  let selected = -1
  let current = ""
  let board: Board = { version: 2, title: "Mi actividad en GitHub", columns: 2, items: [], library: [] }
  function read(raw: string) {
    const next = readBoard(raw)
    for (const entry of [...next.items, ...next.library])
      if (entry.kind === "card") editor.validateSaved(options(entry))
    return next
  }
  try {
    const saved = localStorage.getItem(storage)
    if (saved) board = read(saved)
  } catch {
    message("No se pudo abrir la copia local. Importa una copia válida.")
  }
  let history = timeline(board)
  const undo = btn("board-back"),
    redo = btn("board-forward")
  function restore(step: -1 | 1) {
    board = history.move(step)
    render()
    message(step === -1 ? "Cambio deshecho." : "Cambio recuperado.")
  }
  undo.onclick = () => restore(-1)
  redo.onclick = () => restore(1)
  function save(typing = false) {
    history.record(board, typing)
    undo.disabled = !history.before
    redo.disabled = !history.after
    el("panel-count").textContent = String(board.items.length)
    el("board-heading").hidden = !board.title.trim()
    el("board-heading").textContent = board.title
    code.value = board.items.length ? markup(board, location.origin) : ""
    btn("copy-board").disabled = !code.value
    const combined = panelLink(board, location.origin)
    const single = el<HTMLAnchorElement>("panel-image")
    single.hidden = btn("copy-image").disabled = !combined.url
    if (combined.url) single.href = combined.url
    else single.removeAttribute("href")
    el("image-note").textContent = combined.message
    el<HTMLTextAreaElement>("image-code").value = combined.url
      ? "![Panel de actividad de GitHub](" + combined.url + ")"
      : ""
    el("image-code").hidden = !combined.url
    try {
      localStorage.setItem(storage, JSON.stringify(board))
    } catch {
      message("Almacenamiento bloqueado. Exporta una copia para conservar los cambios.")
    }
  }
  function stop() {
    active?.abort()
    clearTimeout(retry)
  }
  function release(query: string) {
    const old = previews.get(query)
    if (old) URL.revokeObjectURL(old.src)
    previews.delete(query)
  }
  async function update(manual = false) {
    stop()
    if (!modal.open || document.hidden) return
    const cards = new Set(board.items.filter((i) => i.kind === "card").map((i) => i.value))
    for (const query of previews.keys()) if (!cards.has(query)) release(query)
    const ctrl = new AbortController()
    active = ctrl
    let pause = 60000,
      errors = 0
    function show(query: string) {
      const preview = previews.get(query)
      for (const [i, item] of board.items.entries()) {
        if (item.kind !== "card" || item.value !== query) continue
        const img = el<HTMLImageElement>("image-" + i)
        if (preview) {
          if (img.src !== preview.src) img.src = preview.src
          img.hidden = false
        } else img.hidden = true
        el("age-" + i).textContent = preview
          ? new Date(preview.synced).toLocaleTimeString("es-ES")
          : "Sin lectura"
      }
    }
    for (const q of cards) show(q)
    const status = el("panel-usage")
    const count = `${board.items.length} de 12 componentes`
    status.textContent = count
    if (!cards.size) return
    if (!navigator.onLine) {
      status.textContent = count + " · Sin conexión"
      return
    }
    status.textContent = count + " · Actualizando…"
    const queue = [...cards]
    async function load() {
      while (queue.length && !ctrl.signal.aborted) {
        const query = queue.shift()
        if (!query) return
        const before = previews.get(query)
        if (!manual && before && Date.now() - Date.parse(before.synced) < 15000) continue
        try {
          const next = await refresh(
            "/api/v3/card?" + query,
            before,
            AbortSignal.any([ctrl.signal, AbortSignal.timeout(18000)]),
            fetch,
            !manual,
          )
          if (ctrl.signal.aborted) {
            if (next.src !== before?.src) URL.revokeObjectURL(next.src)
            return
          }
          if (next.src !== before?.src) release(query)
          previews.set(query, next)
          show(query)
        } catch (err) {
          if (ctrl.signal.aborted) return
          errors++
          if (err instanceof UpdateError) {
            if (err.status === 429) {
              pause = Math.max(pause, retryDelay(err.retry, 0))
              queue.length = 0
            }
            if ([400, 403, 404].includes(err.status)) {
              release(query)
              show(query)
            }
          }
        }
      }
    }
    await Promise.all([load(), load()])
    if (ctrl.signal.aborted) return
    status.textContent = count + (errors ? " · Actualización incompleta. Revisa las horas." : " · Al día")
    retry = window.setTimeout(() => void update(true), pause)
  }
  function editing(i: number) {
    selected = i
    const label = add.querySelector("span")
    if (label) label.textContent = i < 0 ? "Añadir al panel" : "Actualizar en el panel"
    btn("cancel-edit").hidden = i < 0
  }
  function move(i: number, to: number) {
    if (to < 0 || to >= board.items.length || i === to) return
    const [item] = board.items.splice(i, 1)
    board.items.splice(to, 0, item)
    render()
    grid.querySelectorAll("article")[to].focus()
  }
  function insert(entry: Component, replace = -1) {
    if (replace < 0 && board.items.length >= 12) {
      message("Tu panel admite hasta doce componentes.")
      return
    }
    if (replace < 0) board.items.push(entry)
    else board.items[replace] = entry
    editing(-1)
    render()
    if (modal.open)
      grid
        .querySelectorAll("article")
        [replace < 0 ? board.items.length - 1 : replace]?.scrollIntoView({ block: "nearest" })
  }
  function render() {
    editing(-1)
    save()
    title.value = board.title
    cols.value = String(board.columns)
    grid.dataset.cols = cols.value
    grid.replaceChildren()
    library.replaceChildren(...board.library.map((item, i) => new Option(description(item), String(i))))
    if (!board.library.length) library.add(new Option("Biblioteca vacía", ""))
    library.disabled = btn("part-use").disabled = btn("part-delete").disabled = !board.library.length
    el("onboarding").hidden = !!board.items.length
    for (const [i, item] of board.items.entries()) {
      const article = document.createElement("article")
      article.tabIndex = -1
      article.className = item.kind
      article.draggable = true
      article.ondragstart = (e) => e.dataTransfer?.setData("application/x-panel-index", String(i))
      article.ondragover = (e) => e.preventDefault()
      article.ondrop = (e) => {
        e.preventDefault()
        const from = e.dataTransfer?.getData("application/x-panel-index")
        if (from && /^\d+$/.test(from) && Number(from) < board.items.length) move(Number(from), i)
      }
      const bar = document.createElement("div")
      bar.className = "part-actions"
      function action(text: string, name: string, fn: () => void, disabled = false) {
        const b = document.createElement("button")
        b.type = "button"
        b.title = name
        b.textContent = text
        b.disabled = disabled
        b.setAttribute("aria-label", `${name} · ${i + 1}`)
        b.onclick = fn
        bar.append(b)
      }
      if (item.kind === "card") {
        const img = new Image()
        img.hidden = true
        img.draggable = false
        img.id = "image-" + i
        img.alt = description(item)
        const footer = document.createElement("div"),
          age = document.createElement("time")
        age.id = "age-" + i
        footer.className = "item-time"
        footer.append(description(item), age)
        article.append(img, footer)
      } else {
        const text = document.createElement(item.kind === "heading" ? "h3" : "p")
        text.textContent = item.value
        article.append(text)
      }
      action("←", "Mover antes", () => move(i, i - 1), !i)
      action("→", "Mover después", () => move(i, i + 1), i === board.items.length - 1)
      action("Editar", "Editar", () => {
        if (item.kind === "card") {
          try {
            editor.applySaved(options(item))
            editing(i)
            modal.close()
            login.scrollIntoView({ block: "center" })
          } catch {
            message("Este diseño no es compatible con el editor.")
          }
        } else {
          const value = prompt("Nuevo texto", item.value)?.trim()
          if (value && value.length <= 180) insert({ kind: item.kind, value }, i)
          else if (value) message("El máximo es de 180 caracteres.")
        }
      })
      action("Duplicar", "Duplicar", () => insert({ ...item }))
      action("Guardar", "Guardar en la biblioteca", () => {
        if (board.library.length >= 24) {
          message("La biblioteca admite 24 componentes.")
          return
        }
        board.library.push({ ...item })
        render()
        el<HTMLDetailsElement>("parts").open = true
        library.selectedIndex = board.library.length - 1
        message("Componente guardado en la biblioteca.")
      })
      action("×", "Eliminar", () => {
        board.items.splice(i, 1)
        render()
      })
      article.append(bar)
      grid.append(article)
    }
    void update()
  }
  title.oninput = () => {
    board.title = title.value
    save(true)
  }
  title.onblur = () => history.record(board)
  cols.onchange = () => {
    board.columns = cols.value === "2" ? 2 : 1
    render()
  }
  btn("part-use").onclick = () => insert({ ...board.library[library.selectedIndex] })
  btn("part-delete").onclick = () => {
    board.library.splice(library.selectedIndex, 1)
    render()
  }
  btn("recheck").onclick = () => void update(true)
  const note = field("section-value")
  for (const [id, kind] of [
    ["add-heading", "heading"],
    ["add-note", "text"],
  ] as const) {
    btn(id).onclick = () => {
      if (!note.value.trim()) {
        note.focus()
        message("Escribe primero el contenido.")
        return
      }
      insert({ kind, value: note.value.trim() })
      note.value = ""
    }
  }
  function open() {
    message("")
    modal.showModal()
    modal.dispatchEvent(new Event("panel-open"))
    render()
  }
  const destinations = ["preview", "settings", "code"].map((id) => [btn("go-" + id), el(id)] as const)
  const narrow = matchMedia("(max-width: 910px)")
  let frame = 0
  function indicate() {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
      const position = atEnd ? innerHeight : Math.min(innerHeight * 0.4, 260)
      const active = narrow.matches
        ? (destinations.findLast(([, target]) => target.getBoundingClientRect().top <= position) ??
          destinations[0])
        : undefined
      for (const entry of destinations) {
        if (entry === active) {
          if (entry[0].getAttribute("aria-current") !== "location")
            entry[0].setAttribute("aria-current", "location")
        } else entry[0].removeAttribute("aria-current")
      }
    })
  }
  window.addEventListener("scroll", indicate, { passive: true })
  window.addEventListener("resize", indicate)
  // El indicador sigue la posición de las secciones sin observar el tamaño de todo el documento.
  const sections = new IntersectionObserver(indicate, { threshold: [0, 0.25, 0.5, 0.75, 1] })
  for (const [, target] of destinations) sections.observe(target)
  document.addEventListener("load", indicate, true)
  indicate()
  btn("open-dashboard").onclick = open
  function jump(id: string) {
    const target = el(id)
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: "start" })
  }
  btn("go-preview").onclick = () => jump("preview")
  btn("go-settings").onclick = () => {
    if (matchMedia("(max-width: 910px)").matches) jump("settings")
    else login.focus()
  }
  btn("go-code").onclick = () => jump("code")
  btn("cancel-edit").onclick = () => editing(-1)
  btn("new-card").onclick = () => {
    modal.close()
    login.focus()
  }
  btn("capture-card").onclick = () => {
    if (current) insert(card(current))
  }
  add.onclick = () => {
    if (!current) return
    if (selected < 0 && board.items.length >= 12) {
      open()
      message("Tu panel admite hasta doce componentes.")
      return
    }
    const index = selected
    message("")
    modal.showModal()
    insert(card(current), index)
  }
  const picker = el("panel-templates")
  let preset = 0
  for (const [index, entry] of presets.entries()) {
    const choose = document.createElement("button")
    choose.type = "button"
    choose.value = String(index)
    choose.setAttribute("aria-pressed", String(index === preset))
    const tiles = document.createElement("span")
    tiles.className = "mini-grid"
    tiles.dataset.columns = String(entry.columns)
    tiles.setAttribute("aria-hidden", "true")
    for (const _ of entry.entries) tiles.append(document.createElement("span"))
    choose.append(tiles, entry.name)
    choose.onclick = () => {
      preset = index
      for (const b of picker.children) b.setAttribute("aria-pressed", String(b === choose))
      el("preset-items").textContent =
        entry.description + " · " + (entry.columns === 2 ? "Dos columnas" : "Una columna")
    }
    picker.append(choose)
    if (index === 0) choose.click()
  }
  btn("quick-start").onclick = () => {
    try {
      board = presetBoard(board, login.value.trim(), preset)
      render()
      undo.focus({ preventScroll: true })
    } catch {
      message("Indica tu usuario de GitHub en el editor para empezar.")
    }
  }
  btn("copy-image").onclick = async () => {
    const source = el<HTMLTextAreaElement>("image-code")
    try {
      await navigator.clipboard.writeText(source.value)
      message("Imagen copiada como Markdown.")
    } catch {
      source.select()
      message("Copia el texto seleccionado.")
    }
  }
  btn("copy-board").onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.value)
      message("Código copiado. Pégalo en tu README.")
    } catch {
      code.select()
      message("Copia el código seleccionado.")
    }
  }
  files(
    () => board,
    read,
    (data) => {
      board = data
      history = timeline(board)
      render()
    },
  )
  el("panel-count").textContent = String(board.items.length)
  modal.addEventListener("close", stop)
  for (const event of ["online", "offline", "visibilitychange"])
    (event === "visibilitychange" ? document : window).addEventListener(event, () => void update())
  return {
    snapshot: () => structuredClone(board),
    read,
    load(data: Board) {
      stop()
      board = data
      history = timeline(board)
      el("panel-count").textContent = String(board.items.length)
      if (modal.open) render()
      else save()
    },
    current(url: string, adaptive: boolean) {
      const q = new URLSearchParams(url ? new URL(url).search : "")
      if (url && adaptive) q.set("theme", "auto")
      current = q.toString()
      btn("capture-card").disabled = add.disabled = !current
    },
  }
}
