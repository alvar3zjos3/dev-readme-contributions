import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { createServer } from "node:net"
import { join, resolve } from "node:path"
import { test } from "node:test"
import { pathToFileURL } from "node:url"
import type { handler } from "../src/http.ts"
import { layoutIds } from "../src/options.ts"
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
  assert.ok(!files.some((s) => /\.env|\.test\.|fixture|cli\.js|\.php$/.test(s)))
  for (const name of [
    "app.js",
    "live.js",
    "src/fields.js",
    "icon.svg",
    "app.css",
    "fuente.woff2",
    "fuente.txt",
  ])
    assert.ok(existsSync(join(output, "static", name)))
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
      if (root !== "docs" || path !== "procedencia.md")
        assert.doesNotMatch(
          body,
          /DenverCoder1|github-readme-streak-stats|streak-stats\.demolab|\/demo\b|sampleStats|demoStats|fixture\.ts/i,
        )
      if (path.endsWith(".svg"))
        assert.doesNotMatch(body, /<script|foreignObject|\son\w+=|javascript:|href=/i)
    }
  }
  assert.ok(read("README.md").includes("docs/procedencia.md"))
  assert.ok(read("LICENSE").includes("Copyright (c) 2020 Jonah Lawrence"))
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
      assert.match(match[1], /^(?:\.\/|[\w-]+\/[\w-]+@[0-9a-f]{40})$/)
  }
})
