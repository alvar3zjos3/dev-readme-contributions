import { collectionFile, type Shelf } from "../src/fields.ts"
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
    !["/generador", "/", "/api/v1/card", "/api/v2/card", "/api/v3/card"].includes(url.pathname) ||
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
  const folderStorage = "contributions.colecciones.v1",
    note = el("shelf-note")
  const button = (key: string) => el<HTMLButtonElement>("shelf-" + key)
  const name = el<HTMLInputElement>("shelf-name"),
    select = el<HTMLSelectElement>("shelf-select")
  let folders: Shelf[] = []
  try {
    folders = collectionFile(
      JSON.stringify({
        format: 1,
        folders: JSON.parse(localStorage.getItem(folderStorage) ?? "[]"),
        favorites: [],
        themes: [],
      }),
    ).folders
  } catch {
    note.textContent = "No se pudieron leer las colecciones guardadas."
  }
  function current() {
    return folders[select.selectedIndex]
  }
  function list(index = 0) {
    const value = filter.value
    for (const option of filter.querySelectorAll("option[data-personal]")) option.remove()
    select.replaceChildren()
    for (const [i, shelf] of folders.entries()) {
      const option = new Option("Mis colecciones · " + shelf.name, "@" + i)
      option.dataset.personal = "true"
      filter.add(option)
      select.add(new Option(shelf.name + " · " + shelf.items.length, String(i)))
    }
    filter.value = value
    if (filter.selectedIndex < 0) filter.selectedIndex = 0
    select.selectedIndex = Math.min(index, folders.length - 1)
    for (const id of ["rename", "delete", "show", "add"]) button(id).disabled = !folders.length
    button("new").disabled = folders.length >= 20
    select.disabled = !folders.length
  }
  function persist(message: string) {
    note.textContent = message
    try {
      localStorage.setItem(folderStorage, JSON.stringify(folders))
      localStorage.setItem(favoritesStorage, JSON.stringify([...stars]))
    } catch {
      note.textContent = "Cambios en memoria. Descarga el JSON antes de salir."
    }
  }
  function pack() {
    const content = JSON.stringify({ format: 1, folders, favorites: [...stars], themes: editor.starred() })
    collectionFile(content)
    return content
  }
  function rename(create: boolean) {
    const label = name.value.trim()
    const candidate = structuredClone(folders)
    const index = create ? candidate.length : select.selectedIndex
    candidate[index] = { name: label, items: create ? [] : current().items }
    try {
      folders = collectionFile(
        JSON.stringify({ format: 1, folders: candidate, favorites: [], themes: [] }),
      ).folders
    } catch {
      note.textContent =
        "Elige un nombre distinto que empiece por una letra o un número. Usa letras, números, espacios, puntos o guiones."
      return
    }
    name.value = ""
    persist(create ? "Colección creada." : "Nombre actualizado.")
    list(index)
    draw()
  }
  button("new").onclick = () => rename(true)
  button("rename").onclick = () => rename(false)
  button("delete").onclick = () => {
    if (!confirm("¿Eliminar la colección «" + current().name + "»? Los diseños seguirán disponibles.")) return
    folders.splice(select.selectedIndex, 1)
    filter.value = ""
    persist("Colección eliminada.")
    list()
    draw()
  }
  button("add").onclick = () => {
    if (!picks.size) {
      note.textContent = "Primero fija uno o varios diseños."
      return
    }
    current().items = [...new Set([...current().items, ...[...picks].map((e) => e.title)])]
    persist("Selección guardada en «" + current().name + "».")
    list(select.selectedIndex)
    draw()
  }
  button("show").onclick = () => {
    filter.value = "@" + select.selectedIndex
    find.value = ""
    draw()
    status.scrollIntoView({ block: "center" })
  }
  function restore(content: string, source: string) {
    const file = collectionFile(content)
    const known = new Set(entries.map((e) => e.title))
    if ([...file.favorites, ...file.folders.flatMap((s) => s.items)].some((title) => !known.has(title)))
      throw Error()
    if (
      !confirm(
        `¿Sustituir la biblioteca local con la copia de ${source}? Contiene ${file.folders.length} colecciones, ${file.favorites.length} diseños favoritos y ${file.themes.length} temas favoritos.`,
      )
    )
      return false
    const saved = editor.setThemes(file.themes)
    folders = file.folders
    stars.clear()
    for (const title of file.favorites) stars.add(title)
    filter.value = ""
    list()
    draw()
    persist(saved ? "Biblioteca recuperada." : "Temas disponibles solo durante esta sesión.")
    return true
  }
  button("export").onclick = () => {
    const link = document.createElement("a")
    link.href = URL.createObjectURL(new Blob([pack()], { type: "application/json" }))
    link.download = "mis-colecciones.json"
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  const file = el<HTMLInputElement>("shelf-file")
  button("import").onclick = () => file.click()
  file.onchange = async () => {
    try {
      const data = file.files?.[0]
      if (!data || data.size > 400000) throw Error()
      restore(await data.text(), "tu archivo")
    } catch {
      note.textContent = "Archivo incompatible. Se conserva la biblioteca local."
    }
    file.value = ""
  }
  let owner = "",
    revision: string | null = null
  async function cloud(upload: boolean) {
    const tools = el<HTMLFieldSetElement>("shelf-tools")
    tools.disabled = true
    note.textContent = "Consultando GitHub…"
    try {
      const { call } = await import("./projects.js")
      const { user, enabled } = await call("session")
      if (!user) {
        note.textContent = enabled
          ? "Conecta GitHub desde Mis proyectos."
          : "GitHub desactivado en este dominio. Puedes transferir la biblioteca en JSON."
        return
      }
      if (!upload) {
        const result = await call("gallery", { operation: "read", confirm: user })
        if (result.content && !restore(result.content, "@" + user)) {
          note.textContent = "Se conserva la copia local."
          return
        }
        if (!result.content) note.textContent = "No hay una copia en GitHub. Puedes enviar la tuya."
        owner = user
        revision = result.revision
        return
      }
      if (
        !confirm(`¿Enviar tus colecciones y favoritos a ${user}/dev-readme-studio/biblioteca/galeria.json?`)
      ) {
        note.textContent = "Envío cancelado."
        return
      }
      const result = await call("gallery", {
        operation: "write",
        content: pack(),
        confirm: user,
        revision: owner === user ? revision : null,
      })
      revision = result.revision
      owner = user
      note.textContent = "Biblioteca sincronizada con GitHub."
    } catch (error) {
      note.textContent =
        error instanceof Error && error.message
          ? error.message
          : "No se pudo sincronizar. Comprueba la conexión y la copia de GitHub."
    } finally {
      tools.disabled = false
    }
  }
  button("push").onclick = () => cloud(true)
  button("pull").onclick = () => cloud(false)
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
      const folder = filter.value.startsWith("@") ? folders[Number(filter.value.slice(1))] : undefined
      if (
        folder
          ? !folder.items.includes(title)
          : filter.value === "*"
            ? !stars.has(title)
            : filter.value && group !== filter.value
      )
        continue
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
      if (folder) {
        const remove = document.createElement("button")
        remove.className = "link shelf-remove"
        remove.type = "button"
        remove.textContent = "Quitar de la colección"
        remove.onclick = () => {
          folder.items = folder.items.filter((t) => t !== title)
          persist("Diseño retirado de la colección.")
          list(select.selectedIndex)
          draw()
        }
        item.append(remove)
      }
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
  find.oninput = draw
  filter.onchange = () => {
    if (filter.value.startsWith("@")) select.selectedIndex = Number(filter.value.slice(1))
    draw()
  }
  el("import-url").onclick = () => {
    try {
      use(imported(shared.value.trim(), location.origin))
    } catch {
      status.textContent = "Enlace incompatible. Pega una URL de tarjeta o del generador de este proyecto."
    }
  }
  el("discover").onclick = async () => {
    me.value = login.value
    list(Math.max(0, select.selectedIndex))
    modal.showModal()
    if (!entries.length) {
      status.textContent = "Cargando colecciones…"
      try {
        const res = await fetch("/comunidad.json", { signal: AbortSignal.timeout(8000) })
        if (!res.ok) throw new Error()
        entries = await res.json()
        for (const name of new Set(entries.map((entry) => entry.group))) filter.add(new Option(name, name))
        list()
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
