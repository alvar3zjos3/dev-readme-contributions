import type { insights } from "../src/analysis.ts"

type Summary = ReturnType<typeof insights>
const field = (id: string) => document.getElementById(id) as HTMLInputElement
function overview(user: string, s: Summary, peer?: string) {
  const card = document.createElement("section")
  const add = (name: string, text: string) => {
    const item = document.createElement(name)
    item.textContent = text
    card.append(item)
    return item
  }
  add("h3", `@${user} · Nivel ${s.level}`)
  add("p", `${s.xp} puntos · Faltan ${s.next} para subir de nivel`)
  if (s.analysis) report(card, s.analysis)
  if (s.timeline) {
    const box = document.createElement("details")
    box.className = "history-view"
    const summary = document.createElement("summary")
    summary.textContent = "Historia y explorador 3D"
    box.append(summary)
    let loaded = false
    box.ontoggle = async () => {
      if (!box.open) {
        box.dispatchEvent(new Event("pause-space"))
        return
      }
      if (loaded) return
      loaded = true
      try {
        const { explore } = await import("./space.js")
        if (box.isConnected) explore(box, user, s.timeline)
      } catch {
        box.append("No se pudo cargar el explorador. Vuelve a analizar el perfil.")
      }
    }
    card.append(box)
    const tools = document.createElement("details")
    tools.className = "period-list story-links"
    const title = document.createElement("summary")
    title.textContent = "Tarjetas, insignias y datos"
    tools.append(title)
    const links = [
      ["Evolución", "story=evolucion"],
      ["Mes actual", "story=mes"],
      ["Aniversario", "story=aniversario&theme=aniversario-de-github"],
      ["Racha actual", "badge=racha"],
      ["Récord", "badge=record"],
      ["Días activos", "badge=activos"],
      ["Nivel", "badge=nivel"],
      ["Meta anual", "badge=meta&goal=" + encodeURIComponent(String(s.goal))],
      ["Cambio mensual", "badge=crecimiento"],
    ]
    if (peer) links.unshift(["Comparar con @" + peer, "story=comparacion&peer=" + encodeURIComponent(peer)])
    for (const [label, query] of links) {
      const a = document.createElement("a")
      a.href = "/api/v3/card?user=" + encodeURIComponent(user) + "&" + query
      a.textContent = label
      a.target = "_blank"
      a.rel = "noopener noreferrer"
      tools.append(a)
    }
    const { from, values } = s.timeline
    for (const ext of ["csv", "json"]) {
      const download = document.createElement("button")
      download.type = "button"
      download.className = "link"
      download.textContent = "Historial " + ext.toUpperCase()
      download.onclick = () => {
        const rows = values.map((aportes, i) => ({
          fecha: new Date(Date.parse(from) + 86400000 * i).toISOString().slice(0, 10),
          aportes,
        }))
        const blob =
          ext === "csv"
            ? new Blob(["fecha,aportes\r\n" + rows.map((r) => r.fecha + "," + r.aportes).join("\r\n")], {
                type: "text/csv",
              })
            : new Blob([JSON.stringify({ usuario: user, dias: rows })], { type: "application/json" })
        const a = document.createElement("a")
        a.href = URL.createObjectURL(blob)
        a.download = `historial-${user}.${ext}`
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 2000)
      }
      tools.append(download)
    }
    card.append(tools)
  }
  if (s.activity) {
    const { activity: a } = s
    add("h4", "Misiones desde el lunes " + a.monday)
    const lines = [
      ["Aportes", a.week, "week-count"],
      ["Días activos", a.days, "week-active"],
    ] as const
    for (const [label, value, id] of lines) {
      const target = field(id).valueAsNumber
      add("p", `${label} · ${value} / ${target}${value >= target ? " · Completada" : ""}`)
    }
    function drawer(name: string) {
      const node = document.createElement("details")
      node.className = "period-list"
      const summary = document.createElement("summary")
      summary.textContent = name
      node.append(summary)
      card.append(node)
      return node
    }
    const progress = drawer("Progresión · " + s.title)
    const tree = document.createElement("ol")
    for (const entry of s.tree) {
      const n = document.createElement("li")
      n.textContent = `${entry.level} · ${entry.title} · ${entry.reached ? "Alcanzado" : "Pendiente"}`
      tree.append(n)
    }
    progress.append(tree)
    const seasons = drawer("Temporadas anuales")
    for (const season of s.seasons.toReversed()) {
      const item = document.createElement("p")
      item.textContent = `${season.year} · ${season.title} · Nivel ${season.level} · ${season.xp} puntos · ${season.total} aportes`
      seasons.append(item)
    }
    const collection = drawer("Colección de trofeos")
    for (const item of a.collection.toSorted((a, b) => (b.unlock ?? "").localeCompare(a.unlock ?? ""))) {
      const p = document.createElement("p")
      const link = document.createElement("a")
      link.href = "/api/v3/card?" + new URLSearchParams({ user, award: item.id, goal: String(s.goal) })
      link.textContent = item.label
      link.target = "_blank"
      link.rel = "noopener noreferrer"
      p.append(link, ` · ${item.rarity} · ${item.unlock ?? "En progreso"} · ${item.value} / ${item.goal}`)
      collection.append(p)
    }
  }
  function meter(label: string, value: number, goal: number, won: boolean) {
    const tag = add("label", `${label} · ${value} / ${goal}${won ? " · ¡Conseguido!" : ""}`)
    const bar = document.createElement("progress")
    bar.max = goal
    bar.value = Math.min(value, goal)
    tag.append(bar)
    tag.className = won ? "challenge awarded" : "challenge"
  }
  meter("Progreso del nivel (%)", s.progress, 100, false)
  const { month, contributions, consistency, trophies } = s.challenges
  add("h4", `Retos de ${month}`)
  meter("Aportes", contributions.value, contributions.goal, contributions.won)
  meter("Días activos", consistency.value, consistency.goal, consistency.won)
  const titles = ["Aportes", "Días activos", "Días consecutivos"]
  add("h4", "Trofeos del mes")
  for (const [i, trophy] of trophies.entries()) {
    const item = add(
      "p",
      `${titles[i]} · ${trophy.value}${trophy.prior ? ` frente a ${trophy.prior} de récord anterior` : " · Sin récord anterior"}${trophy.won ? " · ¡Nuevo récord!" : ""}`,
    )
    if (trophy.won) item.className = "awarded"
  }
  const days = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
  const facts = add("dl", "")
  facts.className = "facts"
  const rows = {
    "Día más productivo": s.weekday === null ? "—" : days[s.weekday],
    "Récord diario": s.record ? `${s.peak} · ${s.record}` : "—",
    "Mejor mes": s.bestMonth ? `${s.monthTotal} · ${s.bestMonth}` : "—",
    "Mejor año": s.bestYear ?? "—",
    "Días activos": s.active,
    "Media por día activo": s.activeAverage.toLocaleString("es-ES"),
    "Mejor semana": s.bestWeek.from ? `${s.bestWeek.total} · ${s.bestWeek.from}` : "—",
    "Meta anual": s.achieved ? "Alcanzada" : s.estimate ? `Est. ${s.estimate}` : "Sin fecha este año",
  }
  for (const [label, value] of Object.entries(rows)) {
    const box = document.createElement("div"),
      k = document.createElement("dt"),
      v = document.createElement("dd")
    k.textContent = label
    v.textContent = String(value)
    box.append(k, v)
    facts.append(box)
  }
  add("h4", "Ritmo y constancia")
  for (const [i, p] of [s.weekly, s.monthly].entries()) {
    const trend =
      p.change === null
        ? "sin base anterior"
        : `${p.change > 0 ? "+" : ""}${p.change.toLocaleString("es-ES")} %`
    add(
      "p",
      `Últimos ${i ? 30 : 7} días · ${p.total} aportes frente a ${p.prior} (${trend}). ${p.active} días activos frente a ${p.previousActive}.`,
    )
  }
  add("h4", "Distribución histórica")
  if (!s.classified) add("p", "Aún no hay actividad clasificada.")
  else {
    const split = add("div", "")
    split.className = "distribution"
    for (const [i, value] of s.distribution.entries()) {
      const label = document.createElement("label")
      label.textContent = `${["Commits", "Incidencias", "PR", "Revisiones"][i]} · ${value.toLocaleString("es-ES")} %`
      const bar = document.createElement("progress")
      bar.max = 100
      bar.value = value
      label.append(bar)
      split.append(label)
    }
  }
  const badges = ["Primer día", "30 días", "100 días", "365 días", "Meta anual"].filter((_, i) => s.badges[i])
  add("p", badges.length ? `Logros · ${badges.join(" · ")}` : "Aún sin logros")
  return card
}
function table(profiles: { user: string; info: Summary }[]) {
  const wrap = document.createElement("div")
  wrap.className = "scroll"
  wrap.tabIndex = 0
  const table = document.createElement("table")
  table.createCaption().textContent = "Actividad por año · el año en curso es parcial"
  const row = table.createTHead().insertRow()
  for (const label of ["Año", "Perfil", "Aportes", "Días", "Commits", "Incidencias", "PR", "Revisiones"]) {
    const cell = document.createElement("th")
    cell.scope = "col"
    cell.textContent = label
    row.append(cell)
  }
  const data = profiles
    .flatMap(({ user, info }) => info.years.map((y) => ({ ...y, user })))
    .sort((a, b) => Number(b.year) - Number(a.year))
  const body = table.createTBody()
  for (const y of data) {
    const tr = body.insertRow()
    for (const v of [y.year, y.user, y.total, y.active, y.commits, y.issues, y.pullRequests, y.reviews])
      tr.insertCell().textContent = String(v)
  }
  wrap.append(table)
  return wrap
}
export function comparison(login: HTMLInputElement) {
  const other = field("peer"),
    goal = field("aim"),
    go = field("analyze"),
    status = field("analysis-status"),
    charts = field("charts")
  let active: AbortController | undefined
  function reset() {
    active?.abort()
    charts.replaceChildren()
    status.textContent = ""
    go.disabled = false
  }
  const rules = [
    ...document.querySelectorAll<HTMLInputElement>("#scores input"),
    field("monthly_goal"),
    field("active_goal"),
  ]
  const targets = ["week-count", "week-active", "team-count"].map(field)
  for (const input of [goal, other, ...targets, ...rules]) input.addEventListener("input", reset)
  go.onclick = async () => {
    const users = [login.value.trim(), other.value.trim()].filter(Boolean)
    if (
      !login.value.trim() ||
      new Set(users.map((u) => u.toLowerCase())).size !== users.length ||
      targets.some((n) => !n.value || !n.checkValidity()) ||
      !goal.value ||
      !goal.validity.valid ||
      rules.some((field) => !field.validity.valid || !(field.value || field.placeholder)) ||
      users.some((s) => !/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(s))
    ) {
      status.textContent = "Revisa los perfiles, las metas y la puntuación."
      return
    }
    const controller = new AbortController()
    active = controller
    go.disabled = true
    status.textContent = "Consultando el historial…"
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(18000)])
      const profiles = await Promise.all(
        users.map(async (user) => {
          const params = new URLSearchParams({ user, goal: goal.value, type: "json", insights: "true" })
          for (const field of rules) params.set(field.name || field.id, field.value || field.placeholder)
          const res = await fetch(`/api/v3/card?${params}`, {
            headers: { "X-Actualizacion": "1" },
            signal,
            cache: "no-store",
          })
          if (!res.ok) throw new Error()
          const info: Summary = (await res.json()).data.insights
          return { user, info }
        }),
      )
      signal.throwIfAborted()
      charts.replaceChildren(
        ...profiles.map(({ user, info }) =>
          overview(
            user,
            info,
            users.find((u) => u !== user),
          ),
        ),
        table(profiles),
      )
      if (profiles.length === 2 && profiles.every((p) => p.info.activity)) {
        const team = document.createElement("section")
        const total = profiles.reduce((sum, p) => sum + p.info.activity.week, 0)
        const target = field("team-count").valueAsNumber
        const title = document.createElement("h3")
        title.textContent = `Meta del equipo · ${total} / ${target}${total >= target ? " · Conseguida" : ""}`
        const details = document.createElement("p")
        details.textContent = profiles.map((p) => `@${p.user} · ${p.info.activity.week} aportes`).join(" + ")
        const progress = document.createElement("progress")
        progress.setAttribute("aria-label", "Progreso semanal de equipo")
        progress.max = target
        progress.value = Math.min(total, target)
        team.append(title, details, progress)
        charts.prepend(team)
      }
      status.textContent =
        "Datos en UTC. Las categorías de GitHub pueden diferir del total. La estimación supone un ritmo constante."
    } catch {
      if (!controller.signal.aborted)
        status.textContent = "No se pudo actualizar el historial. Revisa los perfiles y vuelve a intentarlo."
    } finally {
      if (!controller.signal.aborted) go.disabled = false
    }
  }
  return reset
}

function report(host: HTMLElement, r: Summary["analysis"]) {
  const title = document.createElement("h4")
  title.textContent = "Informe personal"
  const intro = document.createElement("p")
  intro.textContent = r.report
  host.append(title, intro)
  function section(label: string) {
    const box = document.createElement("details")
    box.className = "period-list"
    const bar = document.createElement("summary")
    bar.textContent = label
    box.append(bar)
    host.append(box)
    return (value: string) => {
      const p = document.createElement("p")
      p.textContent = value
      box.append(p)
    }
  }
  const projection = section(`Previsión anual · ${r.projection.toLocaleString("es-ES")} aportes`)
  projection(
    "La previsión mantiene la media diaria desde enero o desde el alta si es posterior. Los escenarios usan los percentiles 10 y 90 de las medias de las últimas semanas completas de siete días. El ritmo puede cambiar.",
  )
  if (r.range) {
    projection(
      `Muestra de ${r.weeks} semanas. Los escenarios describen la variación observada y no garantizan un resultado.`,
    )
    r.range.forEach(
      (v, i) =>
        void projection(
          `${i ? "Ritmo alto" : "Ritmo bajo"} · ${v.rate.toLocaleString("es-ES")} al día · ${v.projected} al cierre del año · ${v.estimate ? "Meta el " + v.estimate : "Meta fuera del año"}`,
        ),
    )
  } else projection("Hacen falta cuatro semanas completas para calcular la variación.")
  const daily = section("Actividad por día de la semana")
  r.weekdays.forEach(
    (n, i) =>
      void daily(`${["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"][i]} · ${n}`),
  )
  if (r.peak) {
    const line = document.createElement("p")
    line.textContent = `Trimestre con más aportes · ${r.peak.key} (${r.peak.total})`
    host.append(line)
  }
  for (const [name, periods] of [
    ["Tendencia mensual", r.monthly],
    ["Comparación trimestral", r.quarterly],
    ["Comparación semestral", r.halfYearly],
  ] as const) {
    const write = section(name)
    write(
      "La diferencia diaria se calcula frente al periodo anterior. Las fechas indican los periodos parciales.",
    )
    for (const v of periods.toReversed()) {
      const delta =
        v.delta === null
          ? "Sin referencia"
          : v.delta === 0
            ? "Estable"
            : `${v.delta > 0 ? "Crecimiento" : "Descenso"} de ${Math.abs(v.delta).toLocaleString("es-ES")} al día`
      write(`${v.key} · ${v.from} – ${v.to} · ${v.total} aportes en ${v.active} días activos · ${delta}`)
    }
  }
  const milestones = section("Calendario de hitos")
  if (!r.milestones.length) milestones("Aún no hay hitos en el historial.")
  for (const m of r.milestones.toReversed()) milestones(`${m.date} · ${m.label}`)
}
