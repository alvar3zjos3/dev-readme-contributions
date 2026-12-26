const field = (id: string) => document.getElementById(id) as HTMLElement
const button = field("check") as HTMLButtonElement
const state = field("status")
async function check() {
  if (button.disabled) return
  button.disabled = true
  try {
    const response = await fetch("/api/v1/status", { cache: "no-store", signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error()
    const data = await response.json()
    void samples()
    void checkStudio()
    state.textContent = "API disponible"
    state.dataset.kind = "ok"
    field("github").textContent = data.configurado ? data.github : "sin configurar"
    field("reuse").textContent = String(data.reutilizadas)
    field("joins").textContent = String(data.agrupadas)
    field("fallbacks").textContent = String(data.respaldos)
    field("cooldown").textContent = `${data.esperaSegundos} s`
    field("reads").textContent = String(data.consultas)
    field("fail").textContent = String(data.fallos)
    field("latency").textContent = data.mediaMs === null ? "—" : `${data.mediaMs} ms`
    field("time").textContent = `Última lectura · ${new Date(data.fecha).toLocaleString("es-ES")}`
  } catch {
    state.textContent = "No se pudo actualizar. Se conserva la última lectura."
    state.dataset.kind = "error"
  } finally {
    button.disabled = false
  }
}
button.onclick = check
void check()
setInterval(() => {
  if (!document.hidden) void check()
}, 30000)

async function samples() {
  const message = field("latest")
  try {
    const response = await fetch("/api/v1/history", { cache: "no-store", signal: AbortSignal.timeout(6000) })
    if (!response.ok) throw new Error()
    const data = await response.json()
    message.textContent = !data.available
      ? "No se pudo actualizar el historial."
      : data.latest
        ? `Última muestra · ${new Date(data.latest).toLocaleString("es-ES")}`
        : "Aún no hay mediciones."
    field("outage").textContent = data.stale
      ? "Faltan mediciones recientes."
      : data.strikes
        ? `Fallos consecutivos · ${data.strikes}`
        : data.lastFailure
          ? `Último fallo · ${new Date(data.lastFailure).toLocaleString("es-ES")}`
          : "Sin fallos en las muestras disponibles."
    const signals = data.recent.map((s: { time: number; ok: boolean; latency: number }) => {
      const li = document.createElement("li")
      li.dataset.ok = String(s.ok)
      li.title = `${new Date(s.time).toLocaleString("es-ES")} · ${s.ok ? "Disponible" : "Fallo"} · ${s.latency} ms`
      li.setAttribute("aria-label", li.title)
      li.textContent = s.ok ? "✓" : "×"
      return li
    })
    field("signals").replaceChildren(...signals)
    const rows = data.periods.map(
      (v: {
        days: number
        samples: number
        availability: number | null
        median: number | null
        p95: number | null
      }) => {
        const tr = document.createElement("tr")
        for (const cell of [
          v.days === 1 ? "24 horas" : `${v.days} días`,
          String(v.samples),
          v.availability === null ? "—" : `${v.availability} %`,
          ...[v.median, v.p95].map((n) => (n === null ? "—" : `${n} ms`)),
        ])
          tr.insertCell().textContent = cell
        return tr
      },
    )
    field("probes").replaceChildren(...rows)
  } catch {
    message.textContent = "No se pudo actualizar el historial."
  }
}

async function checkStudio() {
  const hint = field("studio-status")
  try {
    const response = await fetch("/api/studio/session", {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) throw Error()
    const { enabled } = await response.json()
    hint.textContent = enabled
      ? "Integración con GitHub configurada. La sincronización y la publicación requieren autorización."
      : "Integración con GitHub desactivada. Puedes guardar proyectos en tu dispositivo y exportarlos en JSON."
  } catch {
    hint.textContent = "No se pudo consultar la configuración de GitHub."
  }
}
