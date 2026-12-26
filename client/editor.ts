import type { Token } from "marked"
import { frames, pose } from "../src/fields.js"
import { calendar } from "./calendar.js"
import type { embed } from "./embed.js"
import { workshop } from "./palette.js"
import type { studio } from "./studio.js"
import { type Board, panelLink } from "./workspace.js"

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const input = (id: string) => el<HTMLInputElement>(id)
const button = (id: string) => el<HTMLButtonElement>(id)
const placeholder = "{{tarjeta}}"
// Solo nodos conocidos y texto. El HTML y las URL de un documento nunca pasan al navegador como código.
function markdown(tokens: Token[], parent: HTMLElement, depth = 0) {
  if (depth > 32) return
  for (const t of tokens) {
    if (t.type === "space") continue
    if (t.type === "table") {
      const table = document.createElement("table")
      for (const [i, row] of [t.header, ...t.rows].entries()) {
        const tr = table.insertRow()
        for (const cell of row) {
          const td = document.createElement(i ? "td" : "th")
          markdown(cell.tokens, td, depth + 1)
          tr.append(td)
        }
      }
      parent.append(table)
      continue
    }
    const names: Record<string, string> = {
      heading: `h${t.type === "heading" ? t.depth : 1}`,
      paragraph: "p",
      list: t.type === "list" && t.ordered ? "ol" : "ul",
      list_item: "li",
      blockquote: "blockquote",
      code: "pre",
      codespan: "code",
      hr: "hr",
      br: "br",
      strong: "strong",
      em: "em",
      del: "del",
      link: "u",
    }
    const child = document.createElement(names[t.type] ?? "span")
    if (t.type === "list") markdown(t.items, child, depth + 1)
    else if (t.type === "image") child.textContent = `[Imagen · ${t.text}]`
    else if ("tokens" in t && t.tokens) markdown(t.tokens, child, depth + 1)
    else child.textContent = "text" in t ? t.text : t.raw
    parent.append(child)
  }
}
function library(editor: ReturnType<typeof studio>) {
  const id = "contributions.biblioteca.v1",
    list = el<HTMLSelectElement>("presets"),
    name = input("preset"),
    msg = el("stored")
  const designs = new Map<string, string>()
  try {
    for (const [label, data] of JSON.parse(localStorage.getItem(id) ?? "[]"))
      if (typeof label === "string" && typeof data === "string" && designs.size < 20) designs.set(label, data)
  } catch {
    msg.textContent = "No se pudo leer la biblioteca local."
  }
  function refresh() {
    list.replaceChildren(...Array.from(designs.keys(), (n) => new Option(n, n)))
    if (!designs.size) list.add(new Option("Biblioteca vacía", ""))
    list.disabled = button("recover").disabled = button("erase").disabled = !designs.size
  }
  function persist(text: string) {
    refresh()
    try {
      localStorage.setItem(id, JSON.stringify([...designs]))
      msg.textContent = text
    } catch {
      msg.textContent = "El almacenamiento está bloqueado. Cambios disponibles durante esta sesión."
    }
  }
  refresh()
  button("store").onclick = () => {
    const label = name.value.trim()
    if (!label || designs.has(label) || designs.size >= 20) {
      msg.textContent = "Usa un nombre nuevo. Se admiten hasta 20 diseños."
      return
    }
    designs.set(label, JSON.stringify({ version: 1, options: editor.snapshot() }))
    persist("Diseño guardado.")
    list.value = label
    name.value = ""
  }
  button("recover").onclick = () => {
    try {
      editor.applySaved(designs.get(list.value) ?? "")
      msg.textContent = "Diseño cargado."
    } catch {
      msg.textContent = "Ajustes incompatibles."
    }
  }
  button("erase").onclick = () => {
    if (confirm(`¿Eliminar «${list.value}» de este dispositivo?`)) {
      designs.delete(list.value)
      persist("Diseño eliminado.")
    }
  }
}
function motionEditor(form: HTMLFormElement, image: HTMLImageElement) {
  const settings = el<HTMLDetailsElement>("motion-track"),
    data = input("track-data"),
    cursor = input("track-cursor"),
    points = el("track-points"),
    stage = el<HTMLCanvasElement>("track-canvas")
  let rows: number[][] = [],
    index = 0,
    animation: Animation | undefined,
    seen: string | undefined,
    raf = 0
  const get = (name: string) => (form.elements.namedItem(name) as HTMLSelectElement).value
  const length = () => (1000 * Number(get("animation_duration") || 4)) / Number(get("animation_speed") || 1)
  const play = button("track-play")
  const bounds: [string, number, number][] = [
    ["Tiempo (%)", 0, 100],
    ["Horizontal", -30, 30],
    ["Vertical", -20, 20],
    ["Escala (%)", 75, 110],
    ["Giro (°)", -10, 10],
    ["Opacidad (%)", 25, 100],
  ]
  function point() {
    el("track-position").textContent = cursor.value + " %"
    button("track-add").disabled = rows.length >= 8 || rows.some((row) => row[0] === cursor.valueAsNumber)
  }
  function stop() {
    cancelAnimationFrame(raf)
    animation?.pause()
    play.textContent = "Reproducir"
  }
  function seek() {
    stop()
    if (animation) animation.currentTime = (length() * cursor.valueAsNumber) / 100
    point()
  }
  cursor.oninput = seek
  play.onclick = () => {
    if (!animation) return
    if (animation.playState === "running") return stop()
    if (cursor.valueAsNumber === 100) animation.currentTime = 0
    animation.play()
    play.textContent = "Pausar"
    function tick() {
      if (!animation) return
      cursor.valueAsNumber = Math.round((100 * Number(animation.currentTime)) / length())
      point()
      if (animation.playState === "running") raf = requestAnimationFrame(tick)
      else stop()
    }
    tick()
  }
  function save() {
    data.value = rows.map((row) => row.join(",")).join(";")
    data.dispatchEvent(new Event("input", { bubbles: true }))
  }
  const sliders = bounds.map(([title, min, max], i) => {
    const label = document.createElement("label"),
      control = document.createElement("input"),
      value = document.createElement("output")
    control.type = "range"
    control.id = "track-" + i
    control.min = String(min)
    control.max = String(max)
    label.append(title + " ", value, control)
    el("track-fields").append(label)
    control.oninput = () => {
      rows[index][i] = control.valueAsNumber
      cursor.valueAsNumber = rows[index][0]
      save()
    }
    return { control, value }
  })
  settings.addEventListener("input", (e) => e.stopPropagation())
  function choose(i: number) {
    index = i
    cursor.valueAsNumber = rows[i][0]
    seen = undefined
    sync()
  }
  function sync() {
    if (!settings.open || data.matches(":disabled")) return stop()
    const signature = [data.value, length(), get("easing")].join("|")
    if (signature === seen) return
    seen = signature
    stop()
    animation?.cancel()
    animation = undefined
    el("track-warning").textContent = ""
    try {
      rows = frames(data.value)
    } catch {
      rows = []
      el("track-warning").textContent = "Secuencia inválida. Elige un movimiento o quita la secuencia."
    }
    el("track-edit").hidden = !rows.length
    button("track-clear").disabled = !data.value
    if (!rows.length) return
    index = Math.min(index, rows.length - 1)
    points.replaceChildren(
      ...rows.map(([t], i) => {
        const b = document.createElement("button")
        b.type = "button"
        b.textContent = t + " %"
        b.setAttribute("aria-pressed", String(index === i))
        b.onclick = () => {
          choose(i)
          points.querySelectorAll("button")[i].focus()
        }
        return b
      }),
    )
    const edge = !index || index === rows.length - 1
    button("track-delete").disabled = edge
    sliders.forEach(({ control, value }, i) => {
      if (!i) {
        control.disabled = edge
        control.min = String(edge ? 0 : rows[index - 1][0] + 1)
        control.max = String(edge ? 100 : rows[index + 1][0] - 1)
      }
      control.value = value.textContent = String(rows[index][i])
    })
    animation = stage.animate(
      rows.map((row) => ({ offset: row[0] / 100, ...pose(row), easing: get("easing") || "ease-in-out" })),
      { duration: length(), fill: "both" },
    )
    seek()
  }
  function capture() {
    if (!settings.open || !image.naturalWidth || !image.complete) return
    stage.width = 495
    stage.height = Math.round((495 * image.naturalHeight) / image.naturalWidth)
    stage.getContext("2d")?.drawImage(image, 0, 0, stage.width, stage.height)
  }
  image.addEventListener("load", capture)
  settings.ontoggle = () => {
    seen = undefined
    sync()
    capture()
  }
  button("track-delete").onclick = () => {
    rows.splice(index, 1)
    index--
    cursor.valueAsNumber = rows[index][0]
    save()
  }
  button("track-add").onclick = () => {
    const time = cursor.valueAsNumber
    const copy = rows[index].slice()
    copy[0] = time
    index = rows.findIndex((row) => row[0] > time)
    rows.splice(index, 0, copy)
    save()
  }
  function preset(value: string) {
    rows = frames(value)
    index = rows.length ? 1 : 0
    cursor.valueAsNumber = rows[index]?.[0] ?? 0
    save()
  }
  button("track-new").onclick = () => preset("0,0,0,100,0,100;50,0,-5,96,1,95;100,0,0,100,0,100")
  button("track-zoom").onclick = () => preset("0,0,0,85,0,55;65,0,0,100,0,100;100,0,0,85,0,55")
  button("track-clear").onclick = () => preset("")
  return sync
}
export function extras(form: HTMLFormElement, editor: ReturnType<typeof studio>, board: () => Board) {
  library(editor)
  const contrast = workshop(form)
  const animate = form.elements.namedItem("animation") as HTMLSelectElement
  const samples = Array.from(animate.options, (option) => {
    const sample = document.createElement("button")
    sample.type = "button"
    sample.value = option.value
    sample.append(document.createElement("i"), option.text)
    sample.onclick = () => {
      animate.value = sample.value
      animate.dispatchEvent(new Event("input", { bubbles: true }))
    }
    el("effects-show").append(sample)
    return sample
  })
  const paper = el("paper"),
    draft = el<HTMLTextAreaElement>("draft"),
    doc = el<HTMLDialogElement>("doc")
  const image = el<HTMLImageElement>("card"),
    floating = el<HTMLImageElement>("floating")
  const motion = motionEditor(form, image)
  let visible = true
  function pin() {
    floating.hidden = visible || !floating.hasAttribute("src") || form.getBoundingClientRect().bottom < 140
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    pin()
  }).observe(el("stage"))
  window.addEventListener("scroll", pin, { passive: true })
  let display: ReturnType<typeof embed> | undefined
  let code = "",
    href = ""
  button("share").onclick = async () => {
    try {
      await navigator.clipboard.writeText(href)
      el("shared").textContent = "Enlace copiado."
    } catch {
      el("shared").textContent = href
    }
  }
  const note = el("doc-note")
  const review = el("review-doc")
  const combined = () => panelLink(board(), location.origin)
  function documentText() {
    const current = combined()
    if (draft.value.includes("{{panel}}") && !current.url) throw Error(current.message)
    const result = draft.value
      .replaceAll(placeholder, () => code)
      .replaceAll("{{panel}}", () => `![Panel de actividad](${current.url})`)
    if (!result.trim() || result.length > 64000)
      throw Error("El documento debe tener entre 1 y 64 000 caracteres.")
    return result
  }
  function insert(value: string) {
    if (draft.value.length + value.length - (draft.selectionEnd - draft.selectionStart) > 64000) {
      note.textContent = "No hay espacio para este bloque."
      return
    }
    draft.setRangeText(value, draft.selectionStart, draft.selectionEnd, "end")
    draft.dispatchEvent(new Event("input"))
    draft.focus()
  }
  const chapters: Record<string, string> = {
    about: "# Sobre mí\n\nMe dedico a…",
    skills: "## Tecnologías\n\n- Lenguajes\n- Herramientas",
    projects:
      "## Proyectos destacados\n\n| Proyecto | Descripción |\n| --- | --- |\n| Nombre | Qué resuelve |",
    stats: "## Actividad en GitHub\n\n{{tarjeta}}",
    contact: "## Contacto\n\n[Mi perfil](https://github.com/{usuario})",
  }
  button("chapter-add").onclick = () =>
    insert(
      "\n\n" +
        chapters[input("chapter").value].replace(
          "{usuario}",
          encodeURIComponent((form.elements.namedItem("user") as HTMLInputElement).value),
        ) +
        "\n\n",
    )
  for (const [label, start, end, sample] of [
    ["Título", "## ", "", "Título"],
    ["Negrita", "**", "**", "Texto"],
    ["Cursiva", "_", "_", "Texto"],
    ["Enlace", "[", "](https://)", "Texto"],
    ["Lista", "- ", "", "Elemento"],
    ["Código", "`", "`", "Código"],
    ["Cita", "> ", "", "Cita"],
    ["Separador", "\n\n---\n\n", "", ""],
  ]) {
    const b = document.createElement("button")
    b.type = "button"
    b.className = "link"
    b.textContent = label
    b.onclick = () =>
      insert(start + (draft.value.slice(draft.selectionStart, draft.selectionEnd) || sample) + end)
    el("write-tools").append(b)
  }
  const panel = document.createElement("button")
  panel.type = "button"
  panel.className = "link"
  panel.textContent = "Insertar panel"
  panel.onclick = () => {
    const state = combined()
    if (!state.url) {
      note.textContent = state.message
      return
    }
    insert("{{panel}}")
  }
  el("write-tools").append(panel)
  const file = input("md-file")
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ""
    if (!f) return
    try {
      if (f.size > 256000) throw Error()
      const value = await f.text()
      if (
        !value.trim() ||
        value.length > 64000 ||
        value.includes("\0") ||
        /[\p{Cs}\p{Bidi_Control}]/u.test(value)
      )
        throw Error()
      if (!confirm("¿Sustituir el borrador por este archivo?")) return
      draft.value = value
      draft.dispatchEvent(new Event("input"))
    } catch {
      note.textContent = "Archivo no válido. Usa Markdown UTF-8 de hasta 64 000 caracteres."
    }
  }
  button("copy-doc").onclick = async () => {
    try {
      await navigator.clipboard.writeText(documentText())
      note.textContent = "README copiado."
    } catch {
      note.textContent = "No se pudo copiar. Revisa los marcadores y los permisos del navegador."
    }
  }
  let timer = 0
  async function preview() {
    const { marked } = await import("./marked.js")
    paper.replaceChildren()
    try {
      for (const [i, part] of draft.value.split(/(\{\{(?:tarjeta|panel)\}\})/).entries()) {
        if (i > 100) throw new Error()
        if (part === "{{panel}}") {
          const state = combined()
          if (!state.url) paper.append(state.message)
          else {
            const picture = new Image()
            picture.src = state.url
            picture.alt = "Panel de actividad"
            paper.append(picture)
          }
          continue
        }
        if (part === placeholder) {
          const card = new Image()
          card.src = image.src
          card.alt = display?.alt ?? image.alt
          const line = document.createElement("div")
          if (display?.align) line.setAttribute("align", display.align)
          if (display?.width) card.setAttribute("width", display.width)
          line.append(card)
          paper.append(line)
          continue
        }
        markdown(marked.lexer(part), paper)
      }
    } catch {
      paper.textContent = "Simplifica el documento para mostrar la vista previa."
    }
  }
  button("readme-open").onclick = () => {
    doc.showModal()
    void preview()
  }
  draft.oninput = () => {
    review.hidden = true
    note.textContent = ""
    clearTimeout(timer)
    timer = window.setTimeout(preview, 180)
  }
  button("insert").onclick = () => {
    insert(placeholder)
  }
  button("download-doc").onclick = () => {
    let output: string
    try {
      output = documentText()
    } catch {
      note.textContent = "Revisa el tamaño del documento y los marcadores."
      return
    }
    const link = document.createElement("a")
    link.href = URL.createObjectURL(new Blob([output], { type: "text/markdown" }))
    link.download = "README.md"
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  let owner = "",
    revision: string | null = null
  doc.addEventListener("close", () => {
    review.hidden = true
    note.textContent = ""
  })
  button("stop-publish").onclick = () => {
    review.hidden = true
  }
  button("review-profile").onclick = async () => {
    review.hidden = true
    const action = button("review-profile")
    action.disabled = true
    try {
      const { call } = await import("./projects.js")
      const session = await call("session")
      if (!session.user) {
        note.textContent = session.enabled
          ? "Guarda tu trabajo y conecta GitHub desde Mis proyectos."
          : "Publicación desactivada en este dominio. Puedes descargar el README."
        return
      }
      owner = session.user
      const before = await call("readme", { operation: "read" })
      if (!doc.open) return
      revision = before.revision
      input("old-doc").value = before.content ?? "Se creará el archivo."
      const proposed = documentText()
      input("new-doc").value = proposed
      const old = before.content?.split("\n") ?? [],
        next = proposed.split("\n")
      let first = 0
      while (first < old.length && old[first] === next[first]) first++
      while (old.length > first && next.length > first && old.at(-1) === next.at(-1)) {
        old.pop()
        next.pop()
      }
      const removed = old.slice(first),
        added = next.slice(first)
      const same = !removed.length && !added.length
      el("diff-summary").textContent = same
        ? "Sin cambios respecto a GitHub."
        : `Bloque modificado desde la línea ${first + 1} · −${removed.length} / +${added.length} líneas`
      el("doc-diff").textContent = [
        ...removed.map((line: string) => "− " + line),
        ...added.map((line) => "+ " + line),
      ].join("\n")
      button("propose-doc").disabled = button("publish-doc").disabled = same
      note.textContent = ""
      el("target-doc").textContent = owner + "/" + owner + "/README.md"
      review.hidden = false
      review.scrollIntoView()
    } catch {
      note.textContent = "Revisa tu cuenta, el permiso de la aplicación y el contenido del README."
    } finally {
      action.disabled = false
    }
  }
  async function submit(proposal: boolean) {
    const publish = button("publish-doc"),
      propose = button("propose-doc"),
      start = button("review-profile")
    if (review.hidden || publish.disabled) return
    if (
      !proposal &&
      !window.confirm("¿Reemplazar ahora el README público de @" + owner + " sin abrir un PR?")
    )
      return
    start.disabled = publish.disabled = propose.disabled = true
    note.textContent = proposal ? "Creando la propuesta…" : "Publicando…"
    try {
      const content = input("new-doc").value
      if (content !== documentText()) throw Error()
      const { call } = await import("./projects.js")
      const result = await call("readme", {
        operation: proposal ? "propose" : "write",
        content,
        revision,
        confirm: owner + "/README.md",
      })
      if (proposal) {
        if (!Number.isSafeInteger(result.number) || result.number < 1) throw Error()
        const link = document.createElement("a")
        link.href = `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(owner)}/pull/${result.number}`
        link.textContent = "Revisar el PR #" + result.number + " en GitHub"
        link.target = "_blank"
        link.rel = "noopener noreferrer"
        note.replaceChildren(link)
      } else note.textContent = "README publicado en el perfil de @" + owner + "."
    } catch (error) {
      note.textContent =
        error instanceof Error && error.message.startsWith("No se pudo confirmar el PR.")
          ? error.message
          : "No se pudo confirmar la publicación. Revisa el archivo en GitHub antes de repetirla."
    } finally {
      review.hidden = true
      start.disabled = publish.disabled = propose.disabled = false
    }
  }
  button("propose-doc").onclick = () => submit(true)
  button("publish-doc").onclick = () => submit(false)
  const bar = input("day-index")
  const month = calendar(bar)
  function inspect(src?: string, summary?: string) {
    el("daily").hidden = true
    if (!src || !summary) month()
    image.onpointermove = image.onpointerdown = null
    if (!src) {
      floating.removeAttribute("src")
      pin()
      return
    }
    floating.src = src
    pin()
    if (doc.open) void preview()
    if (!summary) return
    const data = JSON.parse(summary)
    if (!data.values) return month()
    const counts: number[] = data.values,
      first = Date.parse(data.from)
    const offset = (new Date(first).getUTCDay() + 6) % 7
    const step = Math.min(16, 428 / Math.ceil((offset + counts.length) / 7))
    const date = new Intl.DateTimeFormat("es", { dateStyle: "full", timeZone: "UTC" })
    const initial = bar.dataset.from === data.from ? bar.valueAsNumber : counts.length - 1
    bar.dataset.from = data.from
    bar.max = String(counts.length - 1)
    bar.valueAsNumber = initial
    function select(index: number) {
      if (index < 0 || index >= counts.length) return
      bar.valueAsNumber = index
      const label = `${date.format(first + index * 86400000)} · ${counts[index]} ${counts[index] === 1 ? "aporte" : "aportes"}`
      el("day-text").textContent = label
      bar.setAttribute("aria-valuetext", label)
    }
    bar.oninput = () => select(bar.valueAsNumber)
    image.onpointerdown = image.onpointermove = (event) => {
      const rect = image.getBoundingClientRect()
      const scale = Math.min(rect.width / 495, rect.height / data.height)
      const x = (event.clientX - rect.x - rect.width / 2) / scale + 247.5 - 47
      const y = (event.clientY - rect.y - rect.height / 2) / scale + data.height / 2 - 59
      if (x >= 0 && y >= 0 && y < 63) select(Math.floor(x / step) * 7 + Math.floor(y / 9) - offset)
    }
    select(bar.valueAsNumber)
    month({ start: first, values: counts })
    el("daily").hidden = false
  }
  return {
    inspect,
    controls(valid: boolean) {
      motion()
      for (const b of samples) b.setAttribute("aria-pressed", String(b.value === animate.value))
      el("contrast").textContent = valid ? contrast() : ""
    },
    share(link: string, adaptive: boolean, options: ReturnType<typeof embed> | undefined) {
      button("suggest").disabled =
        button("share").disabled =
        button("readme-open").disabled =
        button("store").disabled =
          !link
      el("shared").textContent = ""
      if (!link) return
      const url = new URL(link)
      display = options
      code = display?.document ?? ""
      if (adaptive) url.searchParams.set("theme", "auto")
      url.pathname = "/generador"
      if (url.searchParams.get("layout") === "libre") url.hash = "constructor"
      href = url.href
    },
  }
}
