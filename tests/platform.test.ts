import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { get } from "node:http"
import { createServer } from "node:net"
import { join, resolve } from "node:path"
import { text } from "node:stream/consumers"
import { test } from "node:test"
import { pathToFileURL } from "node:url"
import { runInNewContext } from "node:vm"
import type { handler } from "../src/http.ts"
import { layoutIds } from "../src/options.ts"
import { googleVerification } from "../src/site.ts"
import { clock, listen, mock } from "./fixture.ts"

const output = resolve(".vercel/output")
const fn = join(output, "functions", "index.func")
const read = (path: string) => readFileSync(path, "utf8")
test("Paquete de Vercel v3, recursos, rutas y función ejecutable", async (t) => {
  const config = JSON.parse(read(join(output, "config.json")))
  assert.equal(config.version, 3)
  assert.match("/", new RegExp(config.routes.at(-1).src))
  const options = JSON.parse(read(join(fn, ".vc-config.json")))
  assert.equal(options.runtime, "nodejs26.x")
  assert.equal(options.launcherType, "Nodejs")
  const runtime: { handler: typeof handler } = await import(pathToFileURL(join(fn, options.handler)).href)
  const api = await listen(runtime.handler({ token: "privado", clock, transport: mock() }))
  t.after(api.close)
  const html = await (await fetch(`${api.base}/`)).text()
  assert.match(html, /lang="es"/)
  assert.match(html, /Crear mi tarjeta/)
  assert.match(html, /\/generador\?user=alvar3zjos3&amp;layout=ciudad&amp;theme=carbon&amp;style=minimalista/)
  assert.match(read(join(output, "static", "portada.svg")), /@alvar3zjos3/)
  for (const path of [
    "/panel",
    "/temas",
    "/galeria",
    "/estadisticas",
    "/documentacion",
    "/versiones",
    "/generador",
  ]) {
    assert.match(path, new RegExp(config.routes.at(-1).src))
    const page = await fetch(api.base + path + "?user=ana")
    assert.equal(page.status, 200)
    assert.match(await page.text(), /id="find-setting"/)
  }
  const version = JSON.parse(read("package.json")).version
  assert.ok(html.includes(`v${version}`))
  const service = await fetch(`${api.base}/estado`)
  assert.equal(service.status, 200)
  assert.ok((await service.text()).includes(`v${version}`))
  for (const path of ["/estado", "/api/v1/card", "/api/v1/status", "/api/v1/versions"]) {
    assert.match(path, new RegExp(config.routes.at(-1).src))
  }
  assert.ok(!html.includes("privado"))
  assert.equal((await (await fetch(`${api.base}/health`)).json()).estado, "disponible")
  assert.equal(read(join(fn, "LICENSE")), read("LICENSE"))
  for (const filename of ["plus-jakarta-sans.txt", "resvg.txt", "origen-resvg.txt"]) {
    assert.equal(read(join(fn, "licenses", filename)), read(join("licenses", filename)))
  }
  for (const former of ["colors.json", "labels.json", "themes.json", "stats-palettes.json"]) {
    assert.ok(!existsSync(join(fn, "src", former)), former)
  }
  assert.ok(!existsSync(join(fn, "licencia-temas.txt")))
  for (const layout of layoutIds) {
    const response = await fetch(`${api.base}/?user=ana&type=png&layout=${layout}&theme=stats-dracula`)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get("content-type"), "image/png")
    const data = Buffer.from(await response.arrayBuffer())
    assert.equal(data.readUInt32BE(16), 495)
    assert.equal(data.readUInt32BE(20), layout === "compacta" ? 112 : 195)
  }
  const files = readdirSync(output, { recursive: true, encoding: "utf8" })
  assert.ok(!files.some((s) => /\.env|\.test\.|fixture|cli\.js/.test(s) || s.endsWith(".php")))
  for (const name of [
    "app.js",
    "live.js",
    "studio.js",
    "status.js",
    "src/fields.js",
    "muestras.png",
    "icon.svg",
    "app.css",
    "fuente.woff2",
    "fuente.txt",
  ])
    assert.ok(existsSync(join(output, "static", name)))
})
test("El estudio es monocromo y cada miniatura ofrece su propia paleta de tarjeta", () => {
  for (const name of ["app.css", "icon.svg", "manifest.webmanifest"]) {
    for (const [, r, g, b] of read(join(output, "static", name)).matchAll(
      /#([\da-f]{2})([\da-f]{2})([\da-f]{2})(?:[\da-f]{2})?\b/gi,
    )) {
      assert.equal(r, g, name)
      assert.equal(g, b, name)
    }
  }
  const html = read(join(fn, "src/index.html"))
  const themes = new Set<string>()
  for (const id of layoutIds) {
    const swatch = html.match(new RegExp(`name="layout" type="radio" value="${id}" data-theme="([a-z-]+)"`))
    assert.ok(swatch, id)
    themes.add(swatch[1])
  }
  assert.ok(themes.size > 20)
})
test("Arranque de producción con el Procfile, puerto dinámico y cierre", async (t) => {
  assert.equal(read("Procfile").trim(), "web: node scripts/serve.ts")
  const socket = createServer()
  socket.listen(0, "127.0.0.1")
  await once(socket, "listening")
  const addr = socket.address()
  if (!addr || typeof addr === "string") throw new Error()
  socket.close()
  await once(socket, "close")
  const app = spawn(process.execPath, ["scripts/serve.ts"], {
    env: {
      ...process.env,
      TOKEN: "marca-privada",
      WHITELIST: "ana",
      NODE_ENV: "production",
      PORT: String(addr.port),
    },
  })
  t.after(() => {
    if (app.exitCode === null && !app.killed) app.kill()
  })
  const chunks: string[] = []
  app.stdout.on("data", (chunk) => chunks.push(String(chunk)))
  await once(app.stdout, "data", { signal: AbortSignal.timeout(9000) })
  const base = `http://127.0.0.1:${addr.port}`
  const page = await fetch(`${base}/generador`)
  assert.equal(page.status, 200)
  assert.equal((await fetch(`${base}/?user=eva`)).status, 403)
  assert.equal((await fetch(`${base}/health`)).status, 200)
  assert.equal((await fetch(`${base}/app.js`)).status, 200)
  assert.equal((await fetch(`${base}/.env`)).status, 404)
  const exit = once(app, "exit", { signal: AbortSignal.timeout(16000) })
  app.kill("SIGTERM")
  const [code] = await exit
  if (process.platform !== "win32") assert.equal(code, 0)
  assert.doesNotMatch(chunks.join(""), /marca-privada|user=eva/)
})
test("Identidad propia, superficie pública y dependencias con integridad", () => {
  for (const root of ["client", "public", "src", "scripts", "docs", ".github"]) {
    for (const path of readdirSync(root, { recursive: true, encoding: "utf8" })) {
      if (!/\.(md|ts|svg|html|js|json|yml|css)$/.test(path)) continue
      const body = read(join(root, path))
      assert.doesNotMatch(body, /\/demo\b|sampleStats|demoStats|fixture\.ts/i)
      if (root === "public" || root === "client")
        for (const link of body.matchAll(/https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)/g)) {
          assert.equal(link[1], "alvar3zjos3")
          assert.equal(link[2], "dev-readme-contributions")
        }
      if (path.endsWith(".svg"))
        assert.doesNotMatch(body, /<script|foreignObject|\son\w+=|javascript:|href=/i)
    }
  }
  assert.ok(read("README.md").includes("(LICENCIA.md)"))
  const rights = read("LICENSE").match(/^Copyright .+$/gm)
  assert.deepEqual(rights, ["Copyright (c) 2026 Jose Alvarez (Dev Readme Contributions)"])
  assert.deepEqual(read("LICENCIA.md").match(/^Copyright .+$/gm), rights)
  for (const [asset, source] of [
    ["fuente.txt", "@fontsource-variable/plus-jakarta-sans/LICENSE"],
    ["gifenc.txt", "gifenc/LICENSE.md"],
    ["marked.txt", "marked/LICENSE"],
    ["web-vitals.txt", "web-vitals/LICENSE"],
  ])
    assert.equal(read(join(output, "static", asset)), read(join("node_modules", source)))
  const fontLicense = join("node_modules", "dejavu-fonts-ttf", "LICENSE")
  assert.equal(read(join(fn, fontLicense)), read(fontLicense))
  assert.equal(JSON.parse(read("package.json")).license, "MIT")
  const lock = JSON.parse(read("package-lock.json"))
  for (const [name, dep] of Object.entries(
    lock.packages as Record<string, { resolved: string; integrity: string; hasInstallScript?: boolean }>,
  )) {
    if (!name) continue
    assert.match(dep.resolved, /^https:\/\/registry\.npmjs\.org\//)
    assert.match(dep.integrity, /^sha512-/)
    assert.ok(!dep.hasInstallScript || name === "node_modules/@biomejs/biome", name)
  }
  for (const file of [
    "action.yml",
    ...readdirSync(".github/workflows").map((name) => join(".github/workflows", name)),
  ]) {
    for (const match of read(file).matchAll(/uses:\s*([^\s]+)/g))
      assert.match(match[1], /^(?:\.\/|[\w-]+\/[\w-]+(?:\/(?:init|analyze))?@[0-9a-f]{40})$/)
  }
})

test("El archivo funciona sin GitHub, escapa las notas y rechaza duplicados", async () => {
  const { historyHtml } = await import("../scripts/historial.ts")
  const log = read("CHANGELOG.md")
  const current = JSON.parse(read("package.json")).version
  const html = historyHtml(log.replace(" · ", " · <img src=x> "), current)
  assert.equal(html.split("Archivo · ").length - 1, 16)
  assert.ok(html.includes("&lt;img src=x&gt;"))
  assert.throws(() => historyHtml(log + "\n" + log, current))
  assert.throws(() => historyHtml("", current))
})

test("Solo una ventana del mismo origen puede pedir la activación del nuevo servicio", () => {
  const origin = "https://editor.invalid"
  let activations = 0
  let waits = 0
  let message: (event: object) => void = () => assert.fail("Falta registrar la actualización")
  const self = {
    location: { origin },
    addEventListener(name: string, handler: typeof message) {
      if (name === "message") message = handler
    },
    skipWaiting() {
      activations++
      return Promise.resolve()
    },
  }
  runInNewContext(read(join(output, "static", "sw.js")), { self })
  const event = {
    origin,
    source: { type: "window" },
    data: "actualizar",
    waitUntil: () => {
      waits++
    },
  }
  for (const change of [
    { origin: "https://otro.invalid" },
    { origin: "" },
    { source: null },
    { source: { type: "worker" } },
    { data: "otra" },
  ])
    message({ ...event, ...change })
  assert.equal(activations, 0)
  assert.equal(waits, 0)
  message(event)
  assert.equal(activations, 1)
  assert.equal(waits, 1)
})

test("Solo la portada del dominio oficial acredita la propiedad en Google Search Console", async (t) => {
  const runtime: { handler: typeof handler } = await import(pathToFileURL(join(fn, "src/http.js")).href)
  const api = await listen(runtime.handler({ token: "privado", clock, transport: mock() }))
  t.after(api.close)
  const host = "dev-readme-contributions.vercel.app"
  async function html(path: string, domain: string) {
    const request = get(api.base + path, { headers: { Host: domain } })
    const [response] = await once(request, "response")
    assert.equal(response.statusCode, 200)
    return text(response)
  }
  assert.match(googleVerification, /^[a-zA-Z0-9_-]+$/)
  const home = await html("/", host)
  const head = home.split("</head>")[0]
  assert.ok(head.includes(`<meta name="google-site-verification" content="${googleVerification}">`))
  assert.equal(home.match(/google-site-verification/g)?.length, 1)
  assert.doesNotMatch(await html("/", host + ".example.org"), /google-site-verification/)
  assert.doesNotMatch(await html("/generador", host), /google-site-verification/)
  assert.doesNotMatch(await html("/?user=ana", host), /google-site-verification/)
})

test("Páginas públicas con metadatos propios, mapa del sitio y privacidad de la API", async (t) => {
  const runtime: { handler: typeof handler } = await import(pathToFileURL(join(fn, "src/http.js")).href)
  const api = await listen(runtime.handler({ token: "privado", clock, transport: mock() }))
  t.after(api.close)
  const origin = "https://dev-readme-contributions.vercel.app"
  const sitemap = read(join(output, "static/sitemap.xml"))
  const robots = read(join(output, "static/robots.txt"))
  assert.ok(
    robots.includes("Sitemap: " + origin + "/sitemap.xml") && robots.includes("Disallow: /api/studio/"),
  )
  const image = readFileSync(join(output, "static/compartir.png"))
  assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1200, 630])
  const paths = [
    "/",
    "/generador",
    "/panel",
    "/temas",
    "/galeria",
    "/documentacion",
    "/estadisticas",
    "/versiones",
  ]
  const titles = new Set()
  const summaries = new Set()
  assert.deepEqual(
    [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort(),
    paths.map((p) => origin + p).sort(),
  )
  for (const path of paths) {
    const res = await fetch(api.base + path + (path === "/" ? "?utm_source=prueba" : "?user=privado"))
    assert.equal(res.headers.get("x-robots-tag"), null)
    const html = await res.text()
    assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`))
    assert.ok(html.includes(`property="og:image" content="${origin}/compartir.png"`))
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'))
    const head = html.split("</head>")[0]
    assert.doesNotMatch(head, /privado|TITULO_PAGINA|localhost/)
    const graph = JSON.parse(head.match(/application\/ld\+json">([^<]+)<\/script>/)?.[1] ?? "{}")["@graph"]
    assert.equal(graph[1].url, origin + path)
    assert.equal(head.split("<title>").length, 2)
    assert.ok(head.includes(`<title>${graph[1].name}</title>`))
    titles.add(graph[1].name)
    summaries.add(graph[1].description)
  }
  assert.equal(titles.size, paths.length)
  assert.equal(summaries.size, paths.length)
  for (const path of ["/estado", "/api/v3/status", "/api/studio/session", "/?user=ana", "/no-existe"]) {
    assert.equal((await fetch(api.base + path)).headers.get("x-robots-tag"), "noindex")
  }
})
