type Timeline = { from: string; values: number[] }
type Point = [number, number, number]
const day = 86400000
const modes = ["Superficie", "Ciudad", "Jardín", "Globo", "Galaxia"]
export function mesh(data: Timeline, n: number, mode: number) {
  const points: number[] = [],
    triangles: number[] = []
  const max = Math.max(1, ...data.values)
  const from = Date.parse(data.from)
  const date = new Date(from + (n - 1) * day)
  const start = Math.max(0, (Date.UTC(date.getUTCFullYear(), 0, 1) - from) / day)
  const first = (from - Date.UTC(new Date(from).getUTCFullYear(), 0, 1)) / day
  const offset = start === 0 ? first : 0
  const height = (i: number) => Math.sqrt((data.values[i] ?? 0) / max)
  const face = (a: Point, b: Point, c: Point, h: number, light: number) => {
    for (const p of [a, b, c]) triangles.push(...p, h, light)
  }
  const quad = (a: Point, b: Point, c: Point, d: Point, h: number, l: number) => {
    face(a, b, c, h, l)
    face(a, c, d, h, l)
  }
  const grid = (i: number): Point => [
    ((i % 26) - 12.5) * 0.084,
    height(i + start - offset) * 0.53 - 0.29,
    (Math.floor(i / 26) - 6.5) * 0.084,
  ]
  for (let i = mode >= 3 ? 0 : start; i < n; i++) {
    const j = i - start + offset,
      v = height(i)
    if (mode >= 3) {
      const t = (i + 0.5) / data.values.length
      const a = i * 2.39996323
      if (mode === 3) {
        const y = 1 - 2 * t,
          r = Math.sqrt(1 - y * y),
          scale = 0.78 + v * 0.16
        points.push(r * Math.cos(a) * scale, y * scale, r * Math.sin(a) * scale, v, v ? 4 + v * 9 : 2.5)
      } else {
        const angle = ((i % 4) * Math.PI) / 2 + Math.sqrt(t) * 7 + 0.16 * Math.sin(a),
          distance = 1.16 * Math.sqrt(t)
        points.push(
          distance * Math.cos(angle),
          0.07 * Math.sin(a * 2) + v * 0.19,
          distance * Math.sin(angle),
          v,
          2 + 9 * v,
        )
      }
      continue
    }
    const [x, y, z] = grid(j)
    if (mode === 0) {
      if (j % 26 && j >= 26 && i >= start + 27)
        quad(grid(j - 27), grid(j - 26), [x, y, z], grid(j - 1), v, 0.84)
      points.push(x, y + 0.002, z, v, 3 + v * 6)
      continue
    }
    const b = -0.31,
      k = mode === 1 ? 0.034 : 0.008
    const top = mode === 1 ? y : y - 0.018
    const base: Point[] = [
      [x - k, b, z - k],
      [x + k, b, z - k],
      [x + k, b, z + k],
      [x - k, b, z + k],
    ]
    const lid: Point[] = base.map(([x, , z]) => [x, top, z])
    if (mode === 1 || v) {
      for (let side = 0; side < 4; side++) {
        const e = (side + 1) % 4
        quad(base[side], base[e], lid[e], lid[side], v, side % 2 ? 0.54 : 0.78)
      }
      quad(lid[0], lid[1], lid[2], lid[3], v, 1.22)
    }
    if (mode === 2) {
      if (!v) {
        points.push(x, b, z, 0.02, 3)
        continue
      }
      const radius = 0.019 + 0.032 * v
      for (let l = 0; l < 6; l++) {
        const a = (l * Math.PI) / 3
        const leaf: Point = [x + radius * Math.cos(a), top + v * 0.038, z + radius * Math.sin(a)]
        face(
          [x, top - 0.03, z],
          leaf,
          [x + radius * Math.cos(a + 1), top, z + radius * Math.sin(a + 1)],
          v,
          0.67 + l * 0.09,
        )
      }
      points.push(x, top + 0.035, z, v, 4 + v * 9)
    }
  }
  return { points, triangles }
}
function scene(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: false, preserveDrawingBuffer: true })
  if (!gl) return
  const prog = gl.createProgram()
  if (!prog) return
  for (const [type, source] of [
    [
      gl.VERTEX_SHADER,
      `attribute vec3 p;attribute vec2 data;uniform vec3 view;uniform bool dots;varying vec3 color;
 void main(){
 float c=cos(view.x),s=sin(view.x),u=cos(view.y),v=sin(view.y);
 vec3 a=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);
 vec3 b=vec3(a.x,u*a.y-v*a.z,v*a.y+u*a.z);
 float w=1.0-b.z*.18;
 gl_Position=vec4(b.x*.59*view.z,b.y*.94*view.z,-b.z*.4,w);
 gl_PointSize=data.y*view.z/w;
 vec3 tint=mix(vec3(.23,.25,.5),vec3(.62,.54,1.),min(1.,data.x*2.));
 color=mix(tint,vec3(1.,.62,.45),max(0.,2.*data.x-1.))*(dots?1.:data.y)*(.9+.16*b.z);
 }`,
    ],
    [
      gl.FRAGMENT_SHADER,
      `precision mediump float;varying vec3 color;uniform bool dots;
 void main(){if(dots&&distance(gl_PointCoord,vec2(.5))>.5)discard;gl_FragColor=vec4(color,1.); }`,
    ],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) throw new Error()
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error()
    gl.attachShader(prog, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error()
  gl.useProgram(prog)
  gl.enable(gl.DEPTH_TEST)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  for (const [name, size, offset] of [
    ["p", 3, 0],
    ["data", 2, 12],
  ] as const) {
    const index = gl.getAttribLocation(prog, name)
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 20, offset)
  }
  const view = gl.getUniformLocation(prog, "view"),
    dots = gl.getUniformLocation(prog, "dots")
  return (model: ReturnType<typeof mesh>, spin: number, tilt: number, zoom: number) => {
    gl.clearColor(0.054, 0.06, 0.122, 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform3f(view, spin, tilt, zoom)
    for (const [values, kind] of [
      [model.triangles, gl.TRIANGLES],
      [model.points, gl.POINTS],
    ] as const) {
      if (!values.length) continue
      gl.uniform1i(dots, kind === gl.POINTS ? 1 : 0)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.DYNAMIC_DRAW)
      gl.drawArrays(kind, 0, values.length / 5)
    }
  }
}

export function explore(host: HTMLElement, user: string, data: Timeline) {
  const create = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    caption = "",
    parent: HTMLElement = host,
  ) => {
    const node = document.createElement(tag)
    node.textContent = caption
    parent.append(node)
    return node
  }
  const url = (archive: string, png = false) =>
    "/api/v3/card?" + new URLSearchParams({ user, archive, ...(png ? { type: "png" } : {}) })
  const select = create("select")
  select.setAttribute("aria-label", "Vista histórica")
  for (const name of ["Todos los años", "Anillos", ...modes]) select.add(new Option(name))
  const image = create("img")
  image.alt = "Años desde la creación de la cuenta"
  const links = create("div")
  links.className = "precision"
  const svg = create("a", "Abrir SVG", links),
    png = create("a", "Abrir PNG", links)
  for (const link of [svg, png]) {
    link.target = "_blank"
    link.rel = "noopener noreferrer"
  }
  const area = create("div")
  const canvas = create("canvas", "", area)
  canvas.width = 960
  canvas.height = 600
  canvas.setAttribute("aria-label", "Exploración tridimensional. Usa las flechas para girar.")
  canvas.tabIndex = 0
  const caption = create("output", "", area)
  const time = create("input", "", area)
  time.type = "range"
  time.min = "1"
  time.max = String(data.values.length)
  time.value = time.max
  time.setAttribute("aria-label", "Fecha de la visualización")
  const controls = create("div", "", area)
  controls.className = "precision"
  const button = (label: string) => {
    const button = create("button", label, controls)
    button.type = "button"
    button.className = "link"
    return button
  }
  const play = button("Reproducir")
  const speed = create("select", "", controls)
  speed.setAttribute("aria-label", "Velocidad del historial")
  for (const s of [30, 90, 365]) speed.add(new Option(s + " días por segundo", String(s)))
  const hint = create("p", "", area)
  const status = create("p")
  let frame = 0,
    spin = -0.38,
    tilt = 0.65,
    zoom = 1,
    render: ReturnType<typeof scene>,
    model: ReturnType<typeof mesh> | undefined
  const redraw = () => {
    if (model) render?.(model, spin, tilt, zoom)
  }
  const draw = () => {
    const n = time.valueAsNumber,
      mode = select.selectedIndex - 2
    model = mesh(data, n, mode)
    const date = new Date(Date.parse(data.from) + (n - 1) * day).toISOString().slice(0, 10)
    caption.textContent = `${date} · ${data.values[n - 1]} aportes ese día · ${data.values.slice(0, n).reduce((a, b) => a + b, 0)} acumulados`
    hint.textContent =
      mode >= 3
        ? "Cada punto representa un día desde el alta. El tamaño crece con los aportes."
        : "La cuadrícula de 26 columnas recorre el año por días y empieza de nuevo cada enero. La altura indica la actividad."
    redraw()
  }
  const pause = () => {
    cancelAnimationFrame(frame)
    frame = 0
    play.textContent = "Reproducir"
  }
  host.addEventListener("pause-space", pause)
  time.oninput = () => {
    pause()
    draw()
  }
  select.onchange = () => {
    pause()
    const archive = select.selectedIndex === 1 ? "anillos" : "calendario"
    svg.href = url(archive)
    png.href = url(archive, true)
    area.hidden = select.selectedIndex < 2
    image.hidden = !area.hidden
    status.textContent = ""
    if (area.hidden) {
      image.src = svg.href
      return
    }
    try {
      render ??= scene(canvas)
    } catch {
      render = undefined
    }
    if (!render) {
      status.textContent = "WebGL no está disponible. Se muestra el calendario de todos los años."
      image.src = svg.href
      image.hidden = false
      area.hidden = true
      return
    }
    draw()
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault()
    pause()
    status.textContent = "Se ha interrumpido la vista 3D."
  })
  canvas.addEventListener("webglcontextrestored", () => {
    render = undefined
    select.dispatchEvent(new Event("change"))
  })
  const rotate = (x: number, y: number) => {
    spin += x
    tilt = Math.max(-1.5, Math.min(1.5, tilt + y))
    redraw()
  }
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) rotate(e.movementX * 0.01, e.movementY * 0.01)
  }
  canvas.onkeydown = (e) => {
    const i = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(e.key)
    if (i < 0) return
    e.preventDefault()
    rotate([-0.14, 0.14, 0, 0][i], [0, 0, -0.14, 0.14][i])
  }
  button("Acercar").onclick = () => {
    zoom = Math.min(3, zoom + 0.2)
    redraw()
  }
  button("Alejar").onclick = () => {
    zoom = Math.max(0.5, zoom - 0.2)
    redraw()
  }
  button("Guardar PNG").onclick = () => {
    const link = document.createElement("a")
    link.href = canvas.toDataURL()
    link.download = user + "-historia.png"
    link.click()
  }
  play.onclick = () => {
    if (frame) {
      pause()
      return
    }
    play.textContent = "Pausar"
    const at = performance.now(),
      first = time.value === time.max ? 1 : time.valueAsNumber
    const animate = (now: number) => {
      if (
        !host.isConnected ||
        !host.closest("details[open]") ||
        host.closest("details:not([open])") !== null ||
        document.hidden
      ) {
        pause()
        return
      }
      const next = Math.min(data.values.length, first + Math.floor(((now - at) * Number(speed.value)) / 1000))
      if (next !== time.valueAsNumber) {
        time.value = String(next)
        draw()
      }
      if (next >= data.values.length) pause()
      else frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
  }
  select.dispatchEvent(new Event("change"))
}
