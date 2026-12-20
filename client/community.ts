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
    for (const { title, group, author, image, options } of entries) {
      if (filter.value === "*" ? !stars.has(title) : filter.value && group !== filter.value) continue
      if (
        !fold([title, group, "@" + author, ...Object.values(options)].join(" ")).includes(
          fold(find.value.trim()),
        )
      )
        continue
      const item = document.createElement("article"),
        label = document.createElement("h3"),
        img = new Image(),
        by = document.createElement("p"),
        star = document.createElement("button"),
        apply = document.createElement("button")
      label.textContent = title
      img.src = URL.createObjectURL(new Blob([image], { type: "image/svg+xml" }))
      urls.push(img.src)
      img.alt = `${options.layout} · ${options.theme}`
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
      item.append(img, label, by, star, apply)
      grid.append(item)
    }
    status.textContent = grid.children.length
      ? `Diseños disponibles · ${grid.children.length}`
      : "Sin coincidencias. Prueba otra colección."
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
