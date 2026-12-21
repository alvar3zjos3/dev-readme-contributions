import {
  type Block,
  blocks,
  distribute,
  finish,
  geometry,
  initial,
  type Kind,
  kinds,
  type Layer,
  layer,
  quarter,
  responsiveTemplate,
  snap,
  symbols,
  translate,
} from "../src/blocks.js"

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const input = (id: string) => el<HTMLInputElement>(id)
const btn = (id: string) => el<HTMLButtonElement>(id)
const select = (id: string) => el<HTMLSelectElement>(id)
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const partsStorage = "contributions.piezas.v1"
export function readParts(raw: string) {
  if (raw.length > 64000) throw new Error()
  const list: unknown = JSON.parse(raw)
  if (!Array.isArray(list) || list.length > 24) throw new Error()
  return list.map((item) => {
    if (!Array.isArray(item) || !item.length) throw new Error()
    return blocks(JSON.stringify(item))
  })
}
const ns = "http://www.w3.org/2000/svg"
const sizes: Record<Kind, [number, number]> = {
  total: [7, 3],
  racha: [7, 3],
  mejor: [7, 3],
  activos: [7, 3],
  grafico: [12, 4],
  calendario: [20, 4],
  meta: [11, 2],
  texto: [9, 2],
  icono: [2, 2],
  insignia: [6, 2],
  fondo: [10, 5],
}
export function builder(form: HTMLFormElement, update: () => void) {
  const launch = btn("open-builder"),
    dialog = el<HTMLDialogElement>("builder")
  const field = input("composition")
  const radio = form.querySelector<HTMLInputElement>('[name=layout][value="libre"]')
  if (!radio) throw new Error()
  const choice = radio
  const board = document.getElementById("handles") as unknown as SVGSVGElement
  board.tabIndex = 0
  const status = el("build-status"),
    scene = el<HTMLImageElement>("scene"),
    layers = select("layers")
  const caption = input("caption"),
    icon = select("symbol"),
    motion = select("move"),
    color = input("paint")
  const coords = ["bx", "by", "bw", "bh"].map(input)
  let selected = 0,
    pieces: Block[] = [],
    raw: string | undefined
  const current = () => pieces[selected]
  let area: [number, number, number, number] | undefined
  let marking = false
  const picked = new Set<Block>()
  const selection = () =>
    picked.size ? pieces.filter((b) => picked.has(b)) : pieces.filter((b) => b === current())
  const components = select("block-parts")
  let parts: Block[][] = []
  function refreshParts() {
    try {
      parts = readParts(localStorage.getItem(partsStorage) ?? "[]")
    } catch {
      parts = []
    }
    components.replaceChildren(
      ...parts.map((part, i) => new Option(`${i + 1} · ${kinds[part[0][0]]} (${part.length})`, String(i))),
    )
    btn("part-add").disabled = btn("part-remove").disabled = !parts.length
  }
  function saveParts(next: Block[][]) {
    try {
      const data = JSON.stringify(next)
      readParts(data)
      localStorage.setItem(partsStorage, data)
      refreshParts()
      components.selectedIndex = parts.length - 1
    } catch {
      status.textContent = "No se pudo guardar el componente. Revisa el almacenamiento y el límite de 24."
    }
  }
  refreshParts()
  window.addEventListener("components-imported", refreshParts)
  btn("part-save").onclick = () => saveParts([...parts, selection()])
  btn("part-add").onclick = () => {
    const component = parts[components.selectedIndex]
    if (!component) return
    selected = pieces.length
    pieces.push(...structuredClone(component))
    commit()
  }
  btn("part-remove").onclick = () => saveParts(parts.filter((_, i) => i !== components.selectedIndex))
  btn("marquee").onclick = () => {
    marking = !marking
    picked.clear()
    btn("marquee").setAttribute("aria-pressed", String(marking))
    mark()
  }
  for (const [id, axis] of [
    ["space-x", 1],
    ["space-y", 2],
  ] as const)
    btn(id).onclick = () => {
      if (distribute(selection(), axis)) commit()
      else
        status.textContent =
          "Selecciona al menos tres bloques desbloqueados y deja espacio entre los extremos."
    }
  btn("adapt-blocks").onclick = () => {
    const shape = (form.elements.namedItem("shape") as HTMLSelectElement).value
    pieces = responsiveTemplate(["portrait", "square"].includes(shape) || dialog.clientWidth < 760)
    selected = 0
    commit()
  }
  for (const c of coords) c.step = "0.25"
  select("variable").onchange = () => {
    const key = select("variable").value
    if (!key || !current()) return
    if (caption.value === "Mi actividad") caption.value = ""
    caption.setRangeText("{{" + key + "}}", caption.selectionStart ?? 0, caption.selectionEnd ?? 0, "end")
    select("variable").value = ""
    caption.dispatchEvent(new Event("input"))
  }
  for (const id of ["block-turn", "mask", "crop", "line-width", "outline-color", "shine", "light-color"])
    el(id).onchange = () =>
      changeStyle((s) => {
        s[6] = [
          input("block-turn").valueAsNumber,
          select("mask").value as ReturnType<typeof finish>[1],
          input("crop").valueAsNumber,
          input("line-width").valueAsNumber,
          input("outline-color").value.slice(1),
          input("shine").checked ? input("light-color").value.slice(1) : "",
        ]
      })
  const names = [
    "Aportes",
    "Llama",
    "Copa",
    "Calendario",
    "Sol",
    "Luna",
    "Reloj",
    "Cambios",
    "Propuestas",
    "Marca",
  ]
  symbols.forEach((v, i) => {
    icon.add(new Option(names[i], v))
  })
  function mark() {
    const fragment = document.createDocumentFragment()
    pieces.forEach((b, i) => {
      if (layer(b)[5]) return
      const { x, y, w, h } = geometry(b)
      const rect = document.createElementNS(ns, "rect")
      for (const [k, v] of Object.entries({ x, y, width: w, height: h, rx: 4, "data-index": i }))
        rect.setAttribute(k, String(v))
      if (finish(b)[0]) rect.setAttribute("transform", `rotate(${finish(b)[0]} ${x + w / 2} ${y + h / 2})`)
      if (i === selected || picked.has(b)) rect.setAttribute("class", "picked")
      else if (current() && layer(b)[3] && layer(b)[3] === layer(current())[3])
        rect.setAttribute("class", "grouped")
      fragment.append(rect)
    })
    const active = current()
    if (active && !layer(active)[4] && !layer(active)[5]) {
      const { x, y, w, h } = geometry(active)
      if (drag) {
        const others = pieces.filter((b) => b !== active && !layer(b)[5]).map(geometry)
        const guide = (x1: number, y1: number, x2: number, y2: number) => {
          const line = document.createElementNS(ns, "line")
          for (const [name, value] of Object.entries({ x1, y1, x2, y2 }))
            line.setAttribute(name, String(value))
          fragment.append(line)
        }
        for (const v of [x, x + w + 3, x + (w + 3) / 2])
          if (v === 247.5 || others.some((t) => [t.x, t.x + t.w + 3, t.x + (t.w + 3) / 2].includes(v)))
            guide(v, 37, v, 187)
        for (const v of [y, y + h + 3, y + (h + 3) / 2])
          if (v === 113 || others.some((t) => [t.y, t.y + t.h + 3, t.y + (t.h + 3) / 2].includes(v)))
            guide(14, v, 480, v)
      }
      for (const corner of ["nw", "ne", "sw", "se"]) {
        const handle = document.createElementNS(ns, "circle")
        handle.dataset.corner = corner
        handle.setAttribute("cx", String(corner.endsWith("w") ? x : x + w))
        handle.setAttribute("cy", String(corner.startsWith("n") ? y : y + h))
        handle.setAttribute("r", String(Math.min(7, h / 3, w / 3)))
        fragment.append(handle)
      }
    }
    if (area) {
      const rect = document.createElementNS(ns, "rect")
      for (const [k, v] of Object.entries({
        class: "area",
        x: 18 + 19.125 * area[0],
        y: 41 + 18 * area[1],
        width: area[2] * 19.125,
        height: area[3] * 18,
      }))
        rect.setAttribute(k, String(v))
      fragment.append(rect)
    }
    board.replaceChildren(fragment)
  }
  function properties() {
    const b = current()
    const [opacity, shadow, end, group, locked, hidden] = b
      ? layer(b)
      : ([100, false, "", 0, false, false] as Layer)
    btn("visibility").textContent = hidden ? "Mostrar" : "Ocultar"
    btn("lock").textContent = locked ? "Desbloquear" : "Bloquear"
    btn("lock").disabled = !b
    btn("duplicate").disabled = !b || pieces.length >= 12
    for (const id of ["visibility", "remove-block", "center-x", "center-y"]) btn(id).disabled = !b || locked
    el<HTMLFieldSetElement>("properties").disabled = !b || locked
    input("alpha").value = String(opacity)
    el("alpha-label").textContent = opacity + " %"
    input("shadow").checked = shadow
    input("blend").checked = !!end
    input("tone-end").value = end ? "#" + end : "#ffb5a3"
    el("blend-label").hidden = !end
    select("group-layer").value = String(group)
    btn("lower").disabled = !b || locked || selected === 0
    btn("raise").disabled = !b || locked || selected === pieces.length - 1
    layers.replaceChildren(
      ...pieces.map(
        (item, i) =>
          new Option(
            `${i + 1} · ${kinds[item[0]]}${layer(item)[5] ? " · oculto" : ""}${layer(item)[4] ? " · fijo" : ""}`,
            String(i),
          ),
      ),
    )
    layers.disabled = !b
    layers.value = String(selected)
    if (!b) {
      caption.value = ""
      for (const c of coords) c.value = ""
      return
    }
    const [k, x, y, w, h, tone, movement, label] = b
    el("write-label").hidden = ["icono", "grafico", "calendario", "fondo"].includes(k)
    el("icon-label").hidden = k !== "icono"
    el("insert-variable").hidden = k !== "texto"
    caption.maxLength = k === "texto" ? 100 : 32
    const [turn, shape, clip, width, stroke, light] = finish(b)
    input("block-turn").value = String(turn)
    select("mask").value = shape
    input("crop").value = String(clip)
    input("line-width").value = String(width)
    input("outline-color").value = "#" + stroke
    input("shine").checked = !!light
    input("light-color").value = "#" + (light || "f8cfff")
    if (k === "icono") icon.value = label
    if (document.activeElement !== caption) caption.value = k === "icono" ? "" : label
    motion.value = movement
    color.value = tone ? `#${tone}` : "#b6a3ff"
    ;[x + 1, y + 1, w, h].forEach((value, i) => {
      coords[i].value = String(value)
      coords[i].max = String([25 - w, 9 - h, 24 - x, 8 - y][i])
    })
  }
  function show() {
    mark()
    properties()
  }
  function sync() {
    if (raw !== field.value) {
      picked.clear()
      try {
        pieces = blocks(field.value)
        raw = field.value
      } catch {
        pieces = []
        raw = undefined
        status.textContent = "El diseño es inválido. Elige una plantilla para reemplazarlo."
      }
      selected = clamp(selected, 0, Math.max(0, pieces.length - 1))
      show()
    }
    btn("step-back").disabled = btn("undo").disabled
    btn("step-next").disabled = btn("redo").disabled
    if (!choice.checked) scene.hidden = true
    if (dialog.open) {
      if (!inputUser.value) status.textContent = "Escribe tu usuario en el editor para ver datos reales."
      else if (!choice.checked) dialog.close()
    }
  }
  const inputUser = form.elements.namedItem("user") as HTMLInputElement
  function commit() {
    try {
      const json = JSON.stringify(pieces)
      blocks(json)
      field.value = json
      raw = json
    } catch {
      pieces = blocks(raw ?? "")
      selected = clamp(selected, 0, Math.max(0, pieces.length - 1))
      show()
      caption.value = current()?.[7] ?? ""
      status.textContent =
        "Límite de 12 bloques, dos calendarios y 32 caracteres por texto. Revisa el contenido."
      return
    }
    picked.clear()
    status.textContent = "Actualizando…"
    show()
    update()
  }
  function add(k: Kind, at?: [number, number]) {
    const [w, h] = sizes[k]
    let [x, y] = at ?? [0, 0]
    if (!at) {
      outer: for (let row = 0; row <= 8 - h; row++)
        for (let col = 0; col <= 24 - w; col++) {
          if (
            !pieces.some(
              ([kind, a, b, c, d]) =>
                kind !== "fondo" && col < a + c && col + w > a && row < b + d && row + h > b,
            )
          ) {
            x = col
            y = row
            break outer
          }
        }
    }
    const b: Block = [
      k,
      clamp(x, 0, 24 - w),
      clamp(y, 0, 8 - h),
      w,
      h,
      "",
      "",
      k === "texto" ? "Mi actividad" : k === "icono" ? "marca" : "",
    ]
    if (k === "fondo") {
      pieces.unshift(b)
      selected = 0
    } else {
      pieces.push(b)
      selected = pieces.length - 1
    }
    commit()
  }
  let dragging: Kind | undefined
  for (const k of Object.keys(kinds) as Kind[]) {
    const button = document.createElement("button")
    button.type = "button"
    button.draggable = true
    button.textContent = kinds[k]
    button.value = k
    button.onclick = () => add(k)
    button.ondragstart = (e) => {
      dragging = k
      e.dataTransfer?.setData("text/plain", k)
    }
    button.ondragend = () => {
      dragging = undefined
    }
    el("pieces").append(button)
  }
  function point(e: MouseEvent): [number, number] {
    const ctm = board.getScreenCTM()
    if (!ctm) return [0, 0]
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    return [quarter((p.x - 18) / 19.125), quarter((p.y - 41) / 18)]
  }
  board.ondragover = (e) => e.preventDefault()
  board.ondrop = (e) => {
    e.preventDefault()
    if (dragging) add(dragging, point(e))
    dragging = undefined
  }
  const scroll = el("board-scroll")
  let zoom = 1
  function scale(level: number) {
    zoom = clamp(level, 1, 4)
    el("drawing").style.width = `${zoom * 100}%`
    btn("zoom-reset").textContent = `${Math.round(zoom * 100)} %`
  }
  btn("zoom-in").onclick = () => scale(zoom + 0.5)
  btn("zoom-out").onclick = () => scale(zoom - 0.5)
  btn("zoom-reset").onclick = () => scale(1)
  btn("full-board").onclick = () => {
    const full = dialog.classList.toggle("expanded")
    btn("full-board").setAttribute("aria-pressed", String(full))
    btn("full-board").textContent = full ? "Restaurar" : "Pantalla completa"
  }
  function changeStyle(change: (style: Layer) => void) {
    if (!current()) return
    const style = layer(current())
    change(style)
    current()[8] = style
    commit()
  }
  btn("visibility").onclick = () =>
    changeStyle((s) => {
      s[5] = !s[5]
    })
  btn("lock").onclick = () =>
    changeStyle((s) => {
      s[4] = !s[4]
    })
  btn("duplicate").onclick = () => {
    const b = structuredClone(current())
    b[1] = Math.min(24 - b[3], b[1] + 1)
    b[2] = Math.min(8 - b[4], b[2] + 1)
    if (b[8]) {
      b[8][3] = 0
      b[8][4] = false
      b[8][5] = false
    }
    selected = pieces.push(b) - 1
    commit()
  }
  btn("center-x").onclick = () => adjust(0, 1 + Math.round((24 - current()[3]) / 2))
  btn("center-y").onclick = () => adjust(1, 1 + Math.round((8 - current()[4]) / 2))
  select("group-layer").onchange = () =>
    changeStyle((s) => {
      s[3] = Number(select("group-layer").value)
    })
  input("alpha").oninput = () => {
    el("alpha-label").textContent = input("alpha").value + " %"
  }
  input("alpha").onchange = () =>
    changeStyle((s) => {
      s[0] = input("alpha").valueAsNumber
    })
  input("shadow").onchange = () =>
    changeStyle((s) => {
      s[1] = input("shadow").checked
    })
  input("blend").onchange = input("tone-end").onchange = () =>
    changeStyle((s) => {
      s[2] = input("blend").checked ? input("tone-end").value.slice(1) : ""
    })
  dialog.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.ctrlKey || e.metaKey) {
      const key = e.key.toLowerCase()
      if (!["d", "z", "y"].includes(key)) return
      e.preventDefault()
      btn(key === "d" ? "duplicate" : key === "y" || e.shiftKey ? "step-next" : "step-back").click()
    } else if (e.key === "Delete") btn("remove-block").click()
  })
  let drag: { x: number; y: number; corner?: string; start: Block } | undefined
  const touches = new Map<number, PointerEvent>()
  let distance = 0
  const gap = () => {
    const [a, b] = touches.values()
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
  }
  let origin: [number, number] | undefined
  board.onpointerdown = (e) => {
    if (e.button !== 0) return
    board.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, e)
    if (touches.size >= 2) {
      if (drag) {
        drag = undefined
        commit()
      }
      distance = gap()
      return
    }
    if (marking || e.shiftKey) {
      origin = point(e)
      picked.clear()
      return
    }
    const target = e.target
    if (!(target instanceof SVGCircleElement || target instanceof SVGRectElement)) return
    if (target instanceof SVGRectElement) selected = Number(target.dataset.index)
    const b = current()
    if (!b) return
    const [x, y] = point(e)
    if (!layer(b)[4]) drag = { x, y, corner: target.dataset.corner, start: structuredClone(b) }
    show()
  }
  board.onpointermove = (e) => {
    const prev = touches.get(e.pointerId)
    if (!prev) return
    touches.set(e.pointerId, e)
    if (touches.size > 1) {
      const next = gap()
      scale((zoom * next) / distance)
      distance = next
      return
    }
    if (origin) {
      const [x, y] = point(e)
      area = [
        Math.min(origin[0], x),
        Math.min(origin[1], y),
        Math.abs(x - origin[0]),
        Math.abs(y - origin[1]),
      ]
      picked.clear()
      for (const b of pieces)
        if (
          !layer(b)[5] &&
          !layer(b)[4] &&
          b[1] < area[0] + area[2] &&
          b[1] + b[3] > area[0] &&
          b[2] < area[1] + area[3] &&
          b[2] + b[4] > area[1]
        )
          picked.add(b)
      mark()
      return
    }
    if (!drag) {
      scroll.scrollBy(prev.clientX - e.clientX, prev.clientY - e.clientY)
      return
    }
    const b = current()
    if (!b) return
    const [x, y] = point(e),
      dx = x - drag.x,
      dy = y - drag.y
    const [, a, c, w, h] = drag.start
    if (!drag.corner) {
      if (picked.has(b)) {
        const list = selection()
        const mx = clamp(
          a + dx - b[1],
          Math.max(...list.map((v) => -v[1])),
          Math.min(...list.map((v) => 24 - v[1] - v[3])),
        )
        const my = clamp(
          c + dy - b[2],
          Math.max(...list.map((v) => -v[2])),
          Math.min(...list.map((v) => 8 - v[2] - v[4])),
        )
        for (const target of list) {
          target[1] += mx
          target[2] += my
        }
      } else
        translate(
          pieces,
          b,
          e.altKey ? a + dx : snap(pieces, b, 1, a + dx),
          e.altKey ? c + dy : snap(pieces, b, 2, c + dy),
        )
    } else {
      const west = drag.corner.endsWith("w"),
        north = drag.corner.startsWith("n")
      b[1] = west ? clamp(a + dx, 0, a + w - 1) : a
      b[2] = north ? clamp(c + dy, 0, c + h - 1) : c
      b[3] = west ? a + w - b[1] : clamp(w + dx, 1, 24 - a)
      b[4] = north ? c + h - b[2] : clamp(h + dy, 1, 8 - c)
    }
    mark()
  }
  board.onlostpointercapture = (e) => {
    touches.delete(e.pointerId)
    if (origin) {
      origin = undefined
      area = undefined
      marking = false
      btn("marquee").setAttribute("aria-pressed", "false")
      if (picked.size) selected = pieces.findIndex((b) => picked.has(b))
      status.textContent = `${picked.size} bloques seleccionados`
      show()
      return
    }
    if (drag) {
      drag = undefined
      commit()
    }
  }
  function adjust(index: number, value: number) {
    const b = current()
    if (!b || layer(b)[4] || !Number.isInteger(value * 4)) return
    if (index < 2) translate(pieces, b, index === 0 ? value - 1 : b[1], index === 1 ? value - 1 : b[2])
    if (index === 2) b[3] = clamp(value, 1, 24 - b[1])
    if (index === 3) b[4] = clamp(value, 1, 8 - b[2])
    commit()
  }
  board.onkeydown = (e) => {
    const dir = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(e.key)
    if (dir < 0 || !current() || drag) return
    e.preventDefault()
    const i = Math.floor(dir / 2) + (e.shiftKey ? 2 : 0)
    adjust(i, coords[i].valueAsNumber + (dir % 2 ? 1 : -1) * (e.altKey ? 0.25 : 1))
  }
  coords.forEach((c, i) => {
    c.onchange = () => adjust(i, c.valueAsNumber)
  })
  layers.onchange = () => {
    selected = layers.selectedIndex
    show()
  }
  caption.oninput = () => {
    current()[7] = caption.value.trim() ? caption.value : ""
    commit()
  }
  icon.onchange = () => {
    current()[7] = icon.value
    commit()
  }
  color.onchange = () => {
    current()[5] = color.value.slice(1)
    commit()
  }
  motion.onchange = () => {
    current()[6] = motion.value
    commit()
  }
  btn("auto-tone").onclick = () => {
    current()[5] = ""
    commit()
  }
  btn("remove-block").onclick = () => {
    pieces.splice(selected, 1)
    selected = Math.max(0, selected - 1)
    commit()
  }
  for (const id of ["raise", "lower"])
    btn(id).onclick = () => {
      const [b] = pieces.splice(selected, 1)
      selected = id === "raise" ? pieces.length : 0
      pieces.splice(selected, 0, b)
      commit()
    }
  btn("step-back").onclick = () => btn("undo").click()
  btn("step-next").onclick = () => btn("redo").click()
  btn("blank").onclick = () => {
    pieces = []
    selected = 0
    commit()
  }
  btn("template").onclick = () => {
    pieces = structuredClone(initial)
    selected = 2
    commit()
  }
  launch.onclick = () => {
    const changed = !choice.checked
    choice.checked = true
    dialog.showModal()
    if (changed) status.textContent = "Preparando la vista…"
    update()
    show()
  }
  function preview(src?: string, q?: URLSearchParams) {
    scene.hidden = !src || q?.get("layout") !== "libre"
    for (const id of ["small-preview", "normal-preview", "large-preview"]) {
      const img = el<HTMLImageElement>(id)
      img.hidden = scene.hidden
      if (!scene.hidden && src) img.src = src
    }
    if (!scene.hidden && src) {
      scene.src = src
      const h = q?.get("exclude_days") ? 214 : 195
      board.setAttribute("viewBox", `0 0 495 ${h}`)
      status.textContent = `${pieces.length} de 12 bloques`
    }
  }
  function notice(message: string) {
    if (dialog.open) status.textContent = message
  }
  return { sync, preview, notice }
}
