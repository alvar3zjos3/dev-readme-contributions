import { colorValue } from "../src/fields.js"
import { contrastRatio, pigments, simulate } from "./palette.js"

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
function button(label: string, action: () => void) {
  const node = document.createElement("button")
  node.type = "button"
  node.className = "repo"
  node.textContent = label
  node.onclick = action
  return node
}
export function assist(
  form: HTMLFormElement,
  controls: HTMLInputElement[],
  write: (colors: string[]) => void,
) {
  const theme = form.elements.namedItem("theme") as HTMLSelectElement
  const note = el("lab-note"),
    names = new Set(el("tones").dataset.names?.split(" "))
  const storage = "drc.tonos.1"
  const lab = el("palette-lab")
  lab.addEventListener("input", (e) => e.stopPropagation())
  const image = el<HTMLImageElement>("card"),
    mode = el<HTMLSelectElement>("vision")
  function render() {
    const canvas = el<HTMLCanvasElement>("simulation")
    canvas.hidden = true
    if (!mode.value || !image.naturalWidth || !lab.hasAttribute("open")) return
    canvas.width = Math.min(image.naturalWidth, 780)
    canvas.height = Math.min(1200, Math.round((canvas.width * image.naturalHeight) / image.naturalWidth))
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) return
    try {
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
      simulate(data.data, mode.value)
      ctx.putImageData(data, 0, 0)
      canvas.hidden = false
    } catch {
      note.textContent = "No se pudo leer la imagen de vista previa."
    }
  }
  image.addEventListener("load", render)
  mode.onchange = render
  lab.addEventListener("toggle", render)
  const input = el<HTMLInputElement>("inspiration")
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return
    input.value = ""
    const row = el("pigments")
    row.replaceChildren()
    try {
      if (file.size > 5_000_000 || !/^image\/(png|webp|jpeg)$/.test(file.type)) throw Error()
      const bmp = await createImageBitmap(file, { resizeWidth: 72, resizeHeight: 72 })
      const c = document.createElement("canvas")
      c.width = c.height = 72
      const ctx = c.getContext("2d")
      if (!ctx) throw Error()
      ctx.drawImage(bmp, 0, 0)
      bmp.close()
      const colors = pigments(ctx.getImageData(0, 0, 72, 72).data)
      if (!colors.length) throw Error()
      note.textContent = "Elige un tono y pulsa Aplicar paleta."
      for (const color of colors) {
        const swatch = button("", () => {
          const seed = el<HTMLInputElement>("seed-color")
          seed.value = color
          seed.dispatchEvent(new Event("input"))
          note.textContent = `Color de partida ${color}. Pulsa Aplicar paleta.`
        })
        swatch.setAttribute("aria-label", "Elegir " + color)
        swatch.style.backgroundColor = color
        row.append(swatch)
      }
    } catch {
      note.textContent = "Usa una imagen válida con zonas opacas de hasta 5 MB."
    }
  }
  function validate(data: unknown): string[] {
    if (
      !Array.isArray(data) ||
      data.length !== controls.length ||
      !data.every((c, i) => typeof c === "string" && c.length <= 80 && colorValue(c, names, i === 0))
    )
      throw Error()
    return data
  }
  function current() {
    const { tones, background } = theme.selectedOptions[0].dataset
    const defaults = tones?.split(" ") ?? []
    return validate(controls.map((c, i) => c.value.trim() || (i ? defaults[i] : background)))
  }
  const favorites = el("favorites-lab")
  let saved: string[][] = []
  function save(next: string[][]) {
    try {
      localStorage.setItem(storage, JSON.stringify(next))
      saved = next
      list()
      note.textContent = "Favoritos actualizados en este navegador."
    } catch {
      note.textContent = "No hay almacenamiento local disponible."
    }
  }
  function list() {
    favorites.replaceChildren()
    saved.forEach((v, i) => {
      const row = document.createElement("div")
      row.className = "row"
      const use = button(`Paleta ${i + 1} · ${v[3]}`, () => write(v))
      use.style.borderLeft = "12px solid " + colorValue(v[3], names)
      row.append(
        use,
        button("Eliminar", () => save(saved.filter((c) => c !== v))),
      )
      favorites.append(row)
    })
  }
  try {
    saved = JSON.parse(localStorage.getItem(storage) ?? "[]")
      .slice(0, 16)
      .map(validate)
    list()
  } catch {
    note.textContent = "No se pudieron leer los favoritos de color."
  }
  el("keep-palette").onclick = () => {
    try {
      const colors = current()
      if (saved.some((v) => String(v) === String(colors))) note.textContent = "Ya guardaste esta combinación."
      else if (saved.length >= 16) note.textContent = "Hay 16 paletas. Elimina una para añadir otra."
      else save([...saved, colors])
    } catch {
      note.textContent = "Revisa los colores antes de guardar."
    }
  }
  el("send-palette").onclick = () => {
    try {
      const a = document.createElement("a")
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify({ version: 1, tones: current() })], { type: "application/json" }),
      )
      a.download = "paleta.json"
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    } catch {
      note.textContent = "Revisa los colores antes de exportar."
    }
  }
  const file = el<HTMLInputElement>("read-palette")
  file.onchange = async () => {
    const f = file.files?.[0]
    file.value = ""
    if (!f) return
    try {
      if (f.size > 2048) throw Error()
      const parsed = JSON.parse(await f.text())
      if (parsed.version !== 1 || Object.keys(parsed).length !== 2) throw Error()
      write(validate(parsed.tones))
      note.textContent = "Paleta importada."
    } catch {
      note.textContent = "Paleta no válida. Se conserva la anterior."
    }
  }
  const results = el("alternatives")
  el("suggest").onclick = () => {
    const open = el<HTMLAnchorElement>("open")
    if (open.hidden || !open.search) {
      note.textContent = "Espera a que se cargue tu tarjeta."
      return
    }
    const url = new URL(open.href)
    const layout = url.searchParams.get("layout") ?? "panorama"
    const chart = /anual|relieve|mosaico|torres|calendario|ciudad/.test(layout)
    const text = /lista|terminal|compacta/.test(layout)
    const families = chart
      ? ["oscuro", "claro", "degradado"]
      : text
        ? ["claro", "oscuro", "degradado"]
        : ["degradado", "oscuro", "claro"]
    for (const c of controls) url.searchParams.delete(c.name)
    results.replaceChildren()
    for (const family of families) {
      const candidates = [...theme.options].filter(
        (o) => o.dataset.source === family && o.value !== theme.value,
      )
      const score = (o: HTMLOptionElement) => {
        const tones = o.dataset.tones?.split(" ") ?? []
        return contrastRatio(tones[chart ? 4 : text ? 8 : 3], [tones[0]])
      }
      const pick = candidates.sort((a, b) => score(b) - score(a))[0]
      if (!pick) continue
      url.searchParams.set("theme", pick.value)
      const img = new Image()
      img.alt = pick.text
      img.src = url.href
      const option = button("Usar " + pick.text, () => {
        theme.value = pick.value
        write(controls.map(() => ""))
      })
      option.prepend(img)
      results.append(option)
    }
    note.textContent =
      "Comparación del mismo diseño por contraste de " + (chart ? "gráfico." : text ? "texto." : "acentos.")
  }
}
