import type { Token } from "marked"
import { calendar } from "./calendar.js"
import type { studio } from "./studio.js"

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
function contrast(form: HTMLFormElement) {
  const theme = form.elements.namedItem("theme") as HTMLSelectElement
  const tones = theme.selectedOptions[0].dataset.tones?.split(" ") ?? []
  const colors = [...form.querySelectorAll<HTMLInputElement>("#tones input[name]")].map(
    (c, i) =>
      c.value.trim() || (i === 0 ? theme.selectedOptions[0].dataset.background : tones[i]) || tones[i],
  )
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (!ctx) return ""
  function lum(c: string) {
    if (!ctx) return NaN
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = /^[a-f\d]{3,8}$/i.test(c) ? `#${c}` : c
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    if (a < 255) return NaN
    const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    return 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255)
  }
  const bg = colors[0].includes(",") ? colors[0].split(",").slice(1) : [colors[0]]
  const ratio = Math.min(
    ...bg.flatMap((c) =>
      colors.slice(5).map((f) => {
        const a = lum(c),
          b = lum(f)
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      }),
    ),
  )
  if (!Number.isFinite(ratio)) return "Hay transparencia. Comprueba el contraste sobre el fondo final."
  return `Contraste mínimo del texto en los colores de fondo · ${ratio.toFixed(2)}∶1 · ${ratio >= 4.5 ? "Cumple 4,5∶1" : "Aumenta el contraste hasta 4,5∶1"}`
}
export function extras(form: HTMLFormElement, editor: ReturnType<typeof studio>) {
  library(editor)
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
  let visible = true
  function pin() {
    floating.hidden = visible || !floating.hasAttribute("src") || form.getBoundingClientRect().bottom < 140
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    pin()
  }).observe(el("stage"))
  window.addEventListener("scroll", pin, { passive: true })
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
  let timer = 0
  async function preview() {
    const { marked } = await import("./marked.js")
    paper.replaceChildren()
    try {
      for (const [i, part] of draft.value.split(placeholder).entries()) {
        if (i > 50) throw new Error()
        if (i) {
          const card = new Image()
          card.src = image.src
          card.alt = image.alt
          paper.append(card)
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
    clearTimeout(timer)
    timer = window.setTimeout(preview, 180)
  }
  button("insert").onclick = () => {
    draft.setRangeText(placeholder, draft.selectionStart, draft.selectionEnd, "end")
    void preview()
  }
  button("download-doc").onclick = () => {
    const link = document.createElement("a")
    link.href = URL.createObjectURL(
      new Blob([draft.value.replaceAll(placeholder, () => code)], { type: "text/markdown" }),
    )
    link.download = "README.md"
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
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
      for (const b of samples) b.setAttribute("aria-pressed", String(b.value === animate.value))
      el("contrast").textContent = valid ? contrast(form) : ""
    },
    share(link: string, adaptive: boolean) {
      button("share").disabled = button("readme-open").disabled = button("store").disabled = !link
      el("shared").textContent = ""
      if (!link) return
      const url = new URL(link)
      const user = url.searchParams.get("user")
      if (adaptive) {
        const variant = (v: string) => {
          url.searchParams.set("theme", v)
          return url.href.replaceAll("&", "&amp;")
        }
        code = `<picture><source media="(prefers-color-scheme: dark)" srcset="${variant("orbita")}"><img src="${variant("nube")}" alt="Contribuciones de ${user}"></picture>`
        url.searchParams.set("theme", "auto")
      } else code = `![Contribuciones de ${user}](${link})`
      url.pathname = "/generador"
      if (url.searchParams.get("layout") === "libre") url.hash = "constructor"
      href = url.href
    },
  }
}
