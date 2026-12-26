import type { studio } from "./studio.js"

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
type Entry = {
  title: string
  author: string
  group: string
  options: Record<string, string>
  image: string
  date: string
}
export function imported(value: string, origin: string) {
  if (value.length > 4096) throw new Error()
  const url = new URL(value)
  if (
    ![origin, "https://dev-readme-contributions.vercel.app"].includes(url.origin) ||
    !["/generador", "/", "/api/v1/card", "/api/v2/card"].includes(url.pathname) ||
    url.username ||
    url.password ||
    url.hash ||
    !url.search
  )
    throw new Error()
  const q = url.searchParams
  for (const key of q.keys()) if (q.getAll(key).length !== 1) throw new Error()
  q.delete("user")
  q.delete("type")
  if (q.has("year") && !q.has("period")) q.set("period", "year")
  if (q.has("from") && !q.has("period")) q.set("period", "custom")
  if (q.get("theme") === "auto") {
    q.delete("theme")
    q.set("adaptive", "true")
  }
  return Object.fromEntries(q)
}
export function community(login: HTMLInputElement, editor: ReturnType<typeof studio>) {
  const modal = el<HTMLDialogElement>("community"),
    filter = el<HTMLSelectElement>("collections"),
    find = el<HTMLInputElement>("find-preset"),
    me = el<HTMLInputElement>("use-as"),
    shared = el<HTMLInputElement>("shared-url"),
    status = el("catalogue-status"),
    grid = el("collection")
  const favoritesStorage = "contributions.galeria.v1"
  const stars = new Set<string>()
  try {
    const stored = JSON.parse(localStorage.getItem(favoritesStorage) ?? "[]")
    if (Array.isArray(stored)) for (const item of stored) if (typeof item === "string") stars.add(item)
  } catch {}
  let entries: Entry[] = []
  const urls: string[] = []
  const picks = new Set<Entry>()
  const compare = el<HTMLButtonElement>("compare-picks")
  const selection = el("side-by-side")
  const pinned = el("gallery-pinned")
  function picture(entry: Entry) {
    const img = new Image()
    img.src = URL.createObjectURL(new Blob([entry.image], { type: "image/svg+xml" }))
    urls.push(img.src)
    img.alt = entry.options.layout + " · " + entry.options.theme
    return img
  }
  function clean() {
    for (const url of urls.splice(0)) URL.revokeObjectURL(url)
  }
  const use = (options: Record<string, string>) => {
    const user = me.value.trim().replace(/^@/, "")
    if (!/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(user)) {
      status.textContent = "Revisa tu usuario."
      me.focus()
      return
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      options = { ...options, disable_animations: "true" }
    editor.applySaved(JSON.stringify({ version: 1, options: { ...options, user } }))
    modal.close()
  }
  const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  function draw() {
    clean()
    grid.replaceChildren()
    pinned.replaceChildren()
    selection.hidden = picks.size === 0
    compare.disabled = !picks.size
    compare.textContent = "Comparar · " + picks.size + "/4"
    for (const entry of picks) {
      const item = document.createElement("article")
      const title = document.createElement("h4")
      const remove = document.createElement("button")
      const apply = document.createElement("button")
      title.textContent = entry.title
      remove.type = apply.type = "button"
      remove.className = "link"
      remove.textContent = "Quitar"
      remove.setAttribute("aria-label", "Quitar de la comparación · " + entry.title)
      remove.onclick = () => {
        picks.delete(entry)
        draw()
        if (picks.size) pinned.querySelector("button")?.focus()
        else find.focus()
      }
      apply.className = "repo"
      apply.textContent = "Usar " + entry.title
      apply.onclick = () => use(entry.options)
      item.append(title, remove, picture(entry), apply)
      pinned.append(item)
    }
    for (const entry of entries) {
      const { title, group, author, options } = entry
      if (filter.value === "*" ? !stars.has(title) : filter.value && group !== filter.value) continue
      if (
        !fold([title, group, "@" + author, ...Object.values(options)].join(" ")).includes(
          fold(find.value.trim()),
        )
      )
        continue
      const item = document.createElement("article"),
        label = document.createElement("h3"),
        img = picture(entry),
        by = document.createElement("p"),
        star = document.createElement("button"),
        apply = document.createElement("button")
      label.textContent = title
      by.textContent = `${group} · @${author} · ${options.theme}`
      star.type = apply.type = "button"
      star.setAttribute("aria-label", "Favorito · " + title)
      star.setAttribute("aria-pressed", String(stars.has(title)))
      star.textContent = stars.has(title) ? "★" : "☆"
      star.className = "square"
      star.onclick = () => {
        if (stars.has(title)) stars.delete(title)
        else stars.add(title)
        draw()
        grid.querySelector<HTMLButtonElement>(`[aria-label="Favorito · ${title}"]`)?.focus()
        try {
          localStorage.setItem(favoritesStorage, JSON.stringify([...stars]))
        } catch {
          status.textContent = "Favoritos disponibles durante esta sesión."
        }
      }
      apply.className = "repo"
      apply.textContent = "Usar con mi usuario"
      apply.onclick = () => use(options)
      const pin = document.createElement("button")
      pin.type = "button"
      pin.className = "pick"
      pin.textContent = picks.has(entry) ? "Fijado" : "Fijar"
      pin.setAttribute("aria-pressed", String(picks.has(entry)))
      const action = "Fijar para comparar · " + title
      pin.setAttribute("aria-label", action)
      pin.onclick = () => {
        if (picks.has(entry)) picks.delete(entry)
        else if (picks.size === 4) {
          status.textContent = "Ya hay cuatro diseños. Quita uno para fijar otro."
          compare.focus()
          return
        } else picks.add(entry)
        draw()
        if (picks.size === 4) compare.click()
        else
          grid
            .querySelector<HTMLButtonElement>('[aria-label="' + action + '"]')
            ?.focus({ preventScroll: true })
      }
      item.append(img, label, by, star, apply, pin)
      grid.append(item)
    }
    status.textContent = grid.children.length
      ? `Diseños disponibles · ${grid.children.length}`
      : "Sin coincidencias. Prueba otra colección."
  }
  compare.onclick = () => {
    selection.scrollIntoView({ block: "center" })
    pinned.querySelector("button")?.focus({ preventScroll: true })
  }
  el("clear-picks").onclick = () => {
    picks.clear()
    draw()
    find.focus()
  }
  modal.addEventListener("close", clean)
  find.oninput = filter.onchange = draw
  el("import-url").onclick = () => {
    try {
      use(imported(shared.value.trim(), location.origin))
    } catch {
      status.textContent = "Enlace incompatible. Pega una URL de tarjeta o del generador de este proyecto."
    }
  }
  el("discover").onclick = async () => {
    me.value = login.value
    modal.showModal()
    if (!entries.length) {
      status.textContent = "Cargando colecciones…"
      try {
        const res = await fetch("/comunidad.json", { signal: AbortSignal.timeout(8000) })
        if (!res.ok) throw new Error()
        entries = await res.json()
        for (const name of new Set(entries.map((entry) => entry.group))) filter.add(new Option(name, name))
        el("sample-date").textContent =
          `Muestras de @alvar3zjos3 · ${entries[0].date} (UTC). Al elegir un diseño se consulta tu perfil.`
      } catch {
        status.textContent = "Galería sin conexión. Puedes importar un enlace."
        return
      }
    }
    if (modal.open) draw()
  }
}
