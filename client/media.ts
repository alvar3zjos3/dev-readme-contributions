const button = (id: string) => document.getElementById(id) as HTMLButtonElement
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
export function media(form: HTMLFormElement, image: HTMLImageElement) {
  const gif = button("gif"),
    webp = button("webp"),
    pdf = button("pdf"),
    info = button("render-info")
  const read = (name: string) => form.elements.namedItem(name) as HTMLInputElement
  const turn = read("rotation"),
    tilt = read("tilt")
  let active = false,
    valid = false,
    drag: { x: number; y: number; turn: number; tilt: number } | undefined
  let updateTimer = 0
  image.addEventListener("pointerdown", (e) => {
    if (turn.disabled || e.button !== 0) return
    drag = { x: e.clientX, y: e.clientY, turn: turn.valueAsNumber, tilt: tilt.valueAsNumber }
    image.setPointerCapture(e.pointerId)
    e.preventDefault()
  })
  image.addEventListener("lostpointercapture", () => {
    drag = undefined
  })
  image.addEventListener("pointermove", (e) => {
    if (!drag || turn.disabled) return
    turn.valueAsNumber = ((Math.round(drag.turn + e.clientX - drag.x) % 360) + 360) % 360
    tilt.valueAsNumber = Math.min(75, Math.max(10, Math.round(drag.tilt + drag.y - e.clientY)))
    clearTimeout(updateTimer)
    updateTimer = window.setTimeout(() => turn.dispatchEvent(new Event("input", { bubbles: true })), 25)
  })
  function state(ready: boolean) {
    valid = ready
    gif.disabled = pdf.disabled = webp.disabled = !valid || active
    image.classList.toggle("rotatable", !turn.disabled)
  }
  async function exportImage(kind: "webp" | "gif" | "pdf") {
    if (active || !valid) return
    const src = image.src
    active = true
    state(valid)
    info.textContent = "Preparando la imagen…"
    try {
      const canvas = document.createElement("canvas")
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const { width: w, height: h } = canvas
      const ctx = canvas.getContext("2d", { willReadFrequently: true })
      if (!w || !h || !ctx) throw new Error()
      let blob: Blob
      if (kind === "pdf") {
        ctx.fillStyle = "#ffffff"
        ctx.fillRect(0, 0, w, h)
        ctx.drawImage(image, 0, 0)
        const jpg = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob((data) => (data ? resolve(data) : reject(Error())), "image/jpeg", 0.98),
        )
        blob = paper(jpg, w, h)
      } else if (kind === "webp") {
        ctx.drawImage(image, 0, 0, w, h)
        blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (b) => (b?.type === "image/webp" ? resolve(b) : reject(new Error())),
            "image/webp",
            0.96,
          ),
        )
      } else {
        const { GIFEncoder, quantize, applyPalette } = await import("./gifenc.js")
        const encoder = GIFEncoder()
        const frames =
          read("disable_animations").checked || matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 1
            : 24
        for (let i = 0; i < frames; i++) {
          if (src !== image.src || !valid) throw new Error()
          info.textContent = `Fotograma ${i + 1} de ${frames}`
          ctx.fillStyle = "#10111e"
          ctx.fillRect(0, 0, w, h)
          ctx.drawImage(image, 0, 0, w, h)
          if (frames > 1) {
            // La banda de luz mantiene el movimiento incluso si el navegador congela el SVG al dibujarlo.
            const start = w * ((i / (frames - 1)) * 1.5 - 0.5)
            const glow = ctx.createLinearGradient(start, 0, start + w * 0.42, 0)
            glow.addColorStop(0, "#ffffff00")
            glow.addColorStop(0.5, "#ffffff1c")
            glow.addColorStop(1, "#ffffff00")
            ctx.fillStyle = glow
            ctx.fillRect(0, 0, w, h)
          }
          const data = ctx.getImageData(0, 0, w, h).data
          const palette = quantize(data, 256)
          encoder.writeFrame(applyPalette(data, palette), w, h, { palette, delay: 125 })
          if (frames > 1) await wait(105)
        }
        encoder.finish()
        blob = new Blob([encoder.bytes()], { type: "image/gif" })
      }
      const link = document.createElement("a")
      link.href = URL.createObjectURL(blob)
      link.download = `contribuciones.${kind}`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1500)
      info.textContent = "Imagen preparada."
    } catch {
      info.textContent = "No se pudo exportar. Espera a que termine la edición o elige otro formato."
    } finally {
      active = false
      state(valid)
    }
  }
  pdf.onclick = () => exportImage("pdf")
  gif.onclick = () => exportImage("gif")
  webp.onclick = () => exportImage("webp")
  return state
}

// Página a la medida de la tarjeta. Los comandos se limitan a ASCII para conservar los desplazamientos.
export function paper(jpeg: Blob, w: number, h: number) {
  const parts: BlobPart[] = [],
    offsets: number[] = []
  let size = 0
  function put(data: string | Blob) {
    parts.push(data)
    size += typeof data === "string" ? data.length : data.size
  }
  function object(body: string, data?: Blob) {
    offsets.push(size)
    put(`${offsets.length} 0 obj\n<< ${body} >>\n`)
    if (data) {
      put("stream\n")
      put(data)
      put("\nendstream\n")
    }
    put("endobj\n")
  }
  put("%PDF-1.4\n")
  object("/Type /Catalog /Pages 2 0 R")
  object("/Type /Pages /Count 1 /Kids [3 0 R]")
  object(
    `/Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /F 4 0 R >> >> /Contents 5 0 R`,
  )
  object(
    `/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Width ${w} /Height ${h} /Filter /DCTDecode /Length ${jpeg.size}`,
    jpeg,
  )
  const draw = new Blob([`q ${w} 0 0 ${h} 0 0 cm /F Do Q`])
  object("/Length " + draw.size, draw)
  const end = size
  put("xref\n0 6\n0000000000 65535 f \n")
  for (const offset of offsets) put(String(offset).padStart(10, "0") + " 00000 n \n")
  put(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${end}\n%%EOF\n`)
  return new Blob(parts, { type: "application/pdf" })
}
