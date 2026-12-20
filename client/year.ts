const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export function year(form: HTMLFormElement) {
  const now = new Date().getUTCFullYear()
  const chooser = el<HTMLSelectElement>("recap-year"),
    format = el<HTMLSelectElement>("recap-format")
  const img = el<HTMLImageElement>("recap-img"),
    output = el<HTMLTextAreaElement>("recap-code"),
    status = el("recap-status"),
    save = el<HTMLAnchorElement>("recap-png")
  const modal = el<HTMLDialogElement>("yearbook")
  const login = form.elements.namedItem("user") as HTMLInputElement
  const theme = form.elements.namedItem("theme") as HTMLSelectElement
  const goal = form.elements.namedItem("goal") as HTMLInputElement
  for (let y = now; y >= 2005; y--) chooser.add(new Option(String(y), String(y)))
  let current: AbortController | undefined
  let url = ""
  function clear() {
    current?.abort()
    URL.revokeObjectURL(url)
    img.hidden = true
    img.removeAttribute("src")
    output.value = ""
    save.hidden = true
    save.removeAttribute("href")
  }
  async function view() {
    clear()
    const user = login.value.trim()
    if (!/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(user)) {
      status.textContent = "Escribe un usuario válido en Personalizar."
      return
    }
    const params = new URLSearchParams({
      user,
      year: chooser.value,
      wrapped: format.value,
      theme: theme.value,
    })
    if (goal.value && !goal.disabled && goal.validity.valid) params.set("goal", goal.value)
    if ((form.elements.namedItem("disable_animations") as HTMLInputElement).checked)
      params.set("disable_animations", "true")
    const source = new URL("/api/v1/card", location.origin)
    source.search = params.toString()
    status.textContent = "Preparando el resumen…"
    const controller = new AbortController()
    current = controller
    try {
      const res = await fetch(source, {
        cache: "no-store",
        headers: { "X-Edicion": "1" },
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]),
      })
      if (!res.ok || !res.headers.get("content-type")?.startsWith("image/svg+xml")) throw new Error()
      const blob = await res.blob()
      controller.signal.throwIfAborted()
      img.src = url = URL.createObjectURL(blob)
      img.hidden = false
      output.value = `![Mi año ${chooser.value} en GitHub · @${user}](${source.href})`
      source.searchParams.set("type", "png")
      save.href = source.href
      save.download = `${user}-${chooser.value}-${format.value}.png`
      save.hidden = false
      status.textContent =
        res.headers.get("x-data-status") === "actual"
          ? Number(chooser.value) === now
            ? "Año en curso · comparación hasta la misma fecha."
            : "Año completo · comparación con el anterior."
          : "Copia anterior. Comprueba la fecha de la imagen."
    } catch {
      if (!controller.signal.aborted) status.textContent = "No se pudo cargar el año. Prueba de nuevo."
    }
  }
  const timeline = el<HTMLDetailsElement>("timeline"),
    years = el("years"),
    hint = el("years-hint")
  let history: AbortController | undefined
  timeline.ontoggle = async () => {
    history?.abort()
    if (!timeline.open) return
    const controller = new AbortController()
    history = controller
    years.replaceChildren()
    const user = login.value.trim()
    hint.textContent = "Cargando años…"
    try {
      const response = await fetch(
        "/api/v1/card?" + new URLSearchParams({ user, type: "json", insights: "true" }),
        { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(18000)]), cache: "no-store" },
      )
      if (!response.ok || response.headers.get("x-data-status") !== "actual") throw new Error()
      const annual: { year: string; total: number }[] = (await response.json()).insights.years
      controller.signal.throwIfAborted()
      const peak = Math.max(1, ...annual.map((y) => y.total))
      const animate =
        !(form.elements.namedItem("disable_animations") as HTMLInputElement).checked &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      for (const [i, y] of annual.entries()) {
        const btn = document.createElement("button"),
          track = document.createElement("progress")
        btn.type = "button"
        btn.className = "link"
        btn.textContent = `${y.year} · ${y.total}`
        track.max = peak
        track.value = y.total
        track.setAttribute("aria-label", "Aportes en " + y.year)
        btn.onclick = () => {
          chooser.value = y.year
          void view()
          modal.scrollTo(0, 0)
        }
        years.append(btn, track)
        if (animate)
          track.animate([{ transform: "scaleX(.25)" }, { transform: "scaleX(1)" }], {
            delay: i * 100,
            duration: 650,
            easing: "ease-out",
            fill: "backwards",
          })
      }
      hint.textContent = "Elige un año para verlo en la tarjeta. El año en curso es parcial."
    } catch {
      if (!controller.signal.aborted)
        hint.textContent = "No se pudo leer el historial. Vuelve a abrir la trayectoria."
    }
  }
  modal.addEventListener("close", () => {
    timeline.open = false
    history?.abort()
    years.replaceChildren()
  })
  el("open-year").onclick = () => {
    modal.showModal()
    void view()
  }
  chooser.onchange = format.onchange = el("recap-refresh").onclick = view
  modal.addEventListener("close", clear)
}
