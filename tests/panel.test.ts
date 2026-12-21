import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { card, markup, presetBoard, presets, readBoard, timeline } from "../client/workspace.ts"
import { handler } from "../src/http.ts"
import { parse } from "../src/options.ts"
import { clock, listen, mock } from "./fixture.ts"

test("API v2 comparte el calendario, conserva v1 y limita los paneles", async (t) => {
  let requests = 0
  let broken = false
  const api = await listen(
    handler({
      clock,
      token: "prueba",
      transport: async (url, init) => {
        requests++
        if (broken) return new Response("", { status: 500 })
        return mock({ "2026-03-08": 5, "2025-01-30": 4 }, 2025)(url, init)
      },
    }),
  )
  t.after(api.close)
  const v1 = api.base + "/api/v1/card?user=ana&type=json&period=week"
  const original = await (await fetch(v1)).json()
  const calls = requests
  const address = api.base + "/api/v2/dashboard?user=ana&period=week&layouts=panorama,metro,anillo"
  const response = await fetch(address)
  const board = await response.json()
  assert.equal(response.status, 200)
  assert.equal(response.headers.get("x-api-version"), "2")
  assert.equal(board.schemaVersion, 2)
  assert.deepEqual(board.data, original)
  assert.equal(requests, calls * 2)
  assert.equal(board.cards.length, 3)
  for (const card of board.cards) {
    assert.match(card.svg, />@ana</)
    assert.match(card.url, /^\/api\/v2\/card\?/)
    assert.equal(await (await fetch(api.base + card.url)).text(), card.svg)
  }
  const tag = String(response.headers.get("etag"))
  assert.equal((await fetch(address, { headers: { "If-None-Match": tag } })).status, 304)
  const same = await (await fetch(v1.replace("/v1/", "/v2/"))).json()
  assert.deepEqual(same.data, original)
  assert.equal(same.user, "ana")
  assert.deepEqual(await (await fetch(v1)).json(), original)
  assert.equal((await (await fetch(api.base + "/api/v2/status")).json()).api, "v2")
  const before = requests
  for (const extra of [
    "layout=a",
    "layouts=a",
    "layouts=lista,lista",
    "layouts=lista,",
    "layouts=lista&layouts=panel",
    "layouts=a,b,c,d,e,f,g",
    "type=svg",
    "blocks=test",
    "insights=true",
  ])
    assert.equal((await fetch(api.base + "/api/v2/dashboard?user=ana&" + extra)).status, 400)
  assert.equal(requests, before)
  broken = true
  const fallback = await fetch(address)
  assert.equal(fallback.headers.get("x-data-status"), "anterior")
  for (const item of (await fallback.json()).cards) assert.match(item.svg, /Sin actualizar/)
  assert.equal((await (await fetch(v1)).json()).schemaVersion, undefined)
  assert.equal((await fetch(api.base + "/api/v1/dashboard?user=ana")).status, 404)
})
test("El archivo del panel contiene opciones y texto. El código escapa los componentes", () => {
  const settings = card("user=alvar3zjos3&layout=libre&theme=orbita")
  const raw = {
    version: 2,
    title: "Hola <script> ✨",
    columns: 2,
    items: [settings, { kind: "heading", value: "<img src=x>" }],
    library: [settings],
  }
  const local = readBoard(JSON.stringify(raw))
  const html = markup(local, "https://ejemplo.test")
  assert.doesNotMatch(html, /<script\b|<img\s+src=x\b/i)
  assert.match(html, /&amp;layout=libre/)
  assert.match(html, /width="48%"/)
  assert.deepEqual(local, raw)
  for (const bad of [
    { version: 1 },
    { columns: 3 },
    { items: Array(13).fill(settings) },
    { title: "abc\n" },
    { items: [{ kind: "script", value: "xxx" }] },
    { items: [{ kind: "card", value: "user=x&user=y" }] },
  ])
    assert.throws(() => readBoard(JSON.stringify({ ...raw, ...bad })))
  for (const query of ["", "user=@a", "user=a&blocks=invalid", "user=a&token=falso", "user=ana&type=json"])
    assert.throws(() => card(query))
})
test("Rutas de Vercel, manifiesto instalable y recursos sin conexión", () => {
  const out = ".vercel/output/"
  const routes = JSON.parse(readFileSync(out + "config.json", "utf8")).routes
  for (const path of ["card", "dashboard", "status", "versions", "history"])
    assert.match("/api/v2/" + path, new RegExp(routes.at(-1).src))
  for (const path of ["session", "connect", "callback", "project", "logout"])
    assert.match("/api/studio/" + path, new RegExp(routes.at(-1).src))
  const manifest = JSON.parse(readFileSync(out + "static/manifest.webmanifest", "utf8"))
  assert.equal(manifest.display, "standalone")
  for (const px of [192, 512])
    assert.equal(readFileSync(out + "static/icon-" + px + ".png").readUInt32BE(16), px)
  const worker = readFileSync(out + "static/sw.js", "utf8")
  assert.doesNotMatch(worker, /VERSION_ACTUAL|\/api\//)
})

test("Plantillas independientes, títulos agrupados y límite de deshacer", () => {
  const empty = readBoard(JSON.stringify({ version: 2, title: "", items: [], library: [], columns: 2 }))
  const h = timeline(empty)
  for (const i of presets.keys()) {
    const board = presetBoard(empty, "ana", i)
    for (const item of board.items)
      assert.equal(parse(new URLSearchParams(item.value), new Date()).user, "ana")
    assert.throws(() => presetBoard(board, "ana", 0))
    h.record(board)
  }
  const b = h.move(-1)
  b.title = "A"
  h.record(b, true)
  b.title = "Año"
  h.record(b, true)
  assert.equal(h.after, false)
  assert.equal(h.move(-1).title, "")
  assert.equal(h.move(1).title, "Año")
  for (let i = 0; i < 35; i++) h.record({ ...empty, title: String(i) })
  for (let i = 0; i < 30; i++) assert.equal(h.move(-1).title, String(33 - i))
  assert.equal(h.before, false)
  assert.throws(() => h.move(-1))
  assert.throws(() => presetBoard(empty, "abc&token", 0))
})
