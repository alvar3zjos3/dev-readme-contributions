const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0")
const triplet = (s: string) => [1, 3, 5].map((i) => Number.parseInt(s.slice(i, i + 2), 16))
function mix(ink: string, surface: string, k: number) {
  const bg = triplet(surface)
  return (
    "#" +
    triplet(ink)
      .map((v, i) => hex(v + (bg[i] - v) * k))
      .join("")
  )
}
function light(s: string) {
  const [r, g, b] = triplet(s)
    .map((n) => n / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrastRatio(ink: string, stops: string[]) {
  const a = light(ink)
  return Math.min(
    ...stops.map((color) => {
      const b = light(color)
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }),
  )
}
// Se muestrean los tramos entre colores, incluidos los puntos intermedios del degradado.
export function samples(stops: string[]) {
  const out = stops.slice()
  for (let n = 1; n < stops.length; n++)
    for (let i = 1; i < 16; i++) out.push(mix(stops[n - 1], stops[n], i / 16))
  return out
}
export function readable(ink: string, bg: string[], target = 4.5) {
  if (contrastRatio(ink, bg) >= target) return ink
  const end = ["#000000", "#ffffff"].sort((a, b) => contrastRatio(b, bg) - contrastRatio(a, bg))[0]
  if (contrastRatio(end, bg) < target) return null
  for (let i = 1; i <= 100; i++) {
    const tone = mix(ink, end, i / 100)
    if (contrastRatio(tone, bg) >= target) return tone
  }
  return null
}
export function design(seed: string, mode: string) {
  if (!/^#[a-f\d]{6}$/i.test(seed)) throw new Error("Color de partida no válido.")
  const day = ["day", "light"].includes(mode)
  const paper = day ? "#ffffff" : "#0b0b17"
  const ink = day ? "#101120" : "#ffffff"
  const base = mix(paper, seed, 0.065),
    tint = mix(paper, seed, 0.205)
  const stops = ["day", "night"].includes(mode) ? [base] : [base, tint]
  const bg = samples(stops)
  const [r, g, b] = triplet(seed)
  const alternate = "#" + hex(b) + hex(r) + hex(g)
  const accent = readable(seed, bg, 5) ?? ink
  const text = mix(ink, seed, 0.09)
  const soft = readable(mix(ink, seed, 0.35), bg, 5) ?? ink
  return [
    stops.length === 1 ? base : "32," + stops.join(","),
    mix(base, accent, 0.4),
    mix(base, accent, 0.32),
    accent,
    readable(mix(seed, alternate, 0.46), bg, 3.2) ?? accent,
    accent,
    text,
    accent,
    text,
    soft,
    soft,
  ]
}
const el = (id: string) => document.getElementById(id) as HTMLElement
const field = (id: string) => el(id) as HTMLInputElement
export function workshop(form: HTMLFormElement) {
  const controls = Array.from(form.querySelectorAll<HTMLInputElement>("#tones input[name]"))
  const theme = form.elements.namedItem("theme") as HTMLSelectElement
  const note = el("palette-note")
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  function decode(c: string) {
    if (!ctx) return ""
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = /^[a-f\d]{3,8}$/i.test(c) ? "#" + c : c
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    return a === 255 ? "#" + hex(r) + hex(g) + hex(b) : ""
  }
  function resolved() {
    const selected = theme.selectedOptions[0].dataset
    const tones = selected.tones?.split(" ") ?? []
    const values = controls.map(
      (c, i) => c.value.trim() || (i === 0 ? selected.background : tones[i]) || tones[i],
    )
    const bg = values[0]
      .split(",")
      .slice(values[0].includes(",") ? 1 : 0)
      .map(decode)
    const colors = values.slice(5).map(decode)
    if (!bg.every(Boolean) || !colors.every(Boolean)) return
    return { bg: samples(bg), colors }
  }
  function write(values: string[], offset: number) {
    values.forEach((v, i) => {
      controls[i + offset].value = v
    })
    field("adaptive").checked = false
    controls[offset].dispatchEvent(new Event("input", { bubbles: true }))
  }
  const proposed = () => design(field("seed-color").value, field("seed-base").value)
  const draw = () => {
    const preview = (el("sample-colors") as HTMLCanvasElement).getContext("2d")
    if (!preview) return
    const palette = proposed()
    const stops = palette[0].split(",")
    const fill = preview.createLinearGradient(0, 0, 510, 90)
    fill.addColorStop(0, stops[1] ?? stops[0])
    fill.addColorStop(1, stops.at(-1) ?? stops[0])
    preview.fillStyle = fill
    preview.fillRect(0, 0, 510, 90)
    preview.font = "bold 28px sans-serif"
    preview.fillStyle = palette[6]
    preview.fillText("Aa", 20, 55)
    for (const [i, index] of [1, 3, 4, 5, 6, 9].entries()) {
      preview.fillStyle = palette[index]
      preview.beginPath()
      preview.arc(140 + i * 65, 45, 21, 0, 2 * Math.PI)
      preview.fill()
    }
  }
  for (const id of ["seed-color", "seed-base"])
    el(id).oninput = (event) => {
      event.stopPropagation()
      draw()
    }
  form.addEventListener("reset", () => queueMicrotask(draw))
  draw()
  el("make-colors").onclick = () => {
    write(proposed(), 0)
    note.textContent = "Paleta aplicada. Puedes deshacer el cambio."
  }
  el("fix-text").onclick = () => {
    const state = resolved()
    if (!state || controls.some((c) => c.getAttribute("aria-invalid") === "true")) {
      note.textContent = "Usa colores válidos y un fondo opaco para ajustar el texto."
      return
    }
    const result = state.colors.map((c) => readable(c, state.bg))
    if (result.some((c) => !c)) {
      note.textContent = "El degradado tiene luces y sombras incompatibles. Acerca los tonos del fondo."
      return
    }
    if (result.every((v, i) => state.colors[i] === v)) {
      note.textContent = "Los textos ya alcanzan 4,5∶1 en la muestra."
      return
    }
    write(
      result.map((v, i) => (v === state.colors[i] ? controls[5 + i].value : (v ?? ""))),
      5,
    )
    note.textContent = "Contraste ajustado. Comprueba el resultado en la vista previa."
  }
  return () => {
    const state = resolved()
    if (!state) return "Hay transparencia. Comprueba el contraste sobre el fondo final."
    const ratio = Math.min(...state.colors.map((c) => contrastRatio(c, state.bg)))
    return (
      "Contraste mínimo de la muestra · " +
      ratio.toFixed(2) +
      "∶1 · " +
      (ratio >= 4.5 ? "Alcanza 4,5∶1" : "Aumenta el contraste hasta 4,5∶1")
    )
  }
}
