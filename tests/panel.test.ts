import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { card, markup, panelLink, presetBoard, presets, readBoard, timeline } from "../client/workspace.ts"
import { handler } from "../src/http.ts"
import { layoutIds, parse } from "../src/options.ts"
import { parsePanel, renderPanel } from "../src/panel.ts"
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
  for (const path of ["session", "connect", "callback", "project", "logout", "readme", "gallery"])
    assert.match("/api/studio/" + path, new RegExp(routes.at(-1).src))
  assert.match("/api/v2/panel.svg", new RegExp(routes.at(-1).src))
  for (const name of [
    "panel.svg",
    "status",
    "versions",
    "history",
    "activity",
    "catalog",
    "card",
    "dashboard",
  ])
    assert.match("/api/v3/" + name, new RegExp(routes.at(-1).src))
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

test("Panel en una imagen, consultas compartidas, caché condicional y copia de emergencia", async (t) => {
  let calls = 0
  let broken = false
  let count = 7
  const app = await listen(
    handler({
      clock,
      token: "prueba",
      transport: async (url, init) => {
        calls++
        if (broken) return new Response("", { status: 500 })
        return mock({ "2026-03-08": count }, 2025)(url, init)
      },
    }),
  )
  t.after(app.close)
  const board = presetBoard(
    readBoard(JSON.stringify({ version: 2, title: "", items: [], library: [], columns: 2 })),
    "ana",
    0,
  )
  const path = panelLink(board, app.base).url
  assert.ok(path)
  const res = await fetch(path)
  assert.equal(res.status, 200)
  assert.match(res.headers.get("content-type") ?? "", /svg/)
  const svg = await res.text()
  assert.match(svg, /width="1002" height="402"/)
  assert.equal([...svg.matchAll(/id="t\d-titulo"/g)].length, 4)
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  assert.equal(new Set(ids).size, ids.length)
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id))
  assert.doesNotMatch(svg, /<script|<foreignObject|<animate|@keyframes/)
  const cost = calls
  await fetch(app.base + "/?" + board.items[0].value)
  assert.equal(calls, cost * 2)
  const headers = { "If-None-Match": String(res.headers.get("etag")) }
  assert.equal((await fetch(path, { headers })).status, 304)
  count++
  const changed = await fetch(path, { headers })
  assert.equal(changed.status, 200)
  assert.notEqual(await changed.text(), svg)
  const before = calls
  for (const query of [
    "",
    "?columns=1",
    "?card=user%3Dfoo&card=user%3Dbar",
    "?card=user%3Dana&columns=3",
    "?card=user%3Dana%26type%3Djson",
    "?card=user%3Dana&card=user%3Dana%26year%3D2024",
    "?card=user%3Dana&x=y",
    "?" + "card=user%3Dana&".repeat(7),
  ]) {
    assert.equal((await fetch(app.base + "/api/v2/panel.svg" + query)).status, 400, query)
  }
  assert.equal(calls, before)
  broken = true
  const fallback = await fetch(path)
  assert.equal(fallback.headers.get("x-data-status"), "anterior")
  assert.match(await fallback.text(), /Sin actualizar/)
  assert.ok(!panelLink({ ...board, items: [...board.items, { kind: "text", value: "Nota" }] }, app.base).url)
  assert.ok(!panelLink({ ...board, items: [...board.items, card("user=luz")] }, app.base).url)
})

test("Cada diseño se puede repetir sin interferir con los colores o títulos del otro", () => {
  const date = new Date("2026-03-08T12:00:00Z")
  for (const layout of layoutIds) {
    const cards = new URLSearchParams({ columns: "1" })
    for (const theme of ["orbita", "auto"]) {
      const query = new URLSearchParams({
        user: "alvar3zjos3",
        layout,
        theme,
        style: "blueprint",
        total_label: "Aportes <2026> ✨",
        card_height: "220",
      })
      cards.append("card", query.toString())
    }
    const svg = renderPanel(new Map([["2026-03-08", 16]]), parsePanel(cards, date))
    assert.ok(svg.includes('viewBox="0 0 495 452"'), layout)
    assert.ok(svg.includes("Aportes &lt;2026&gt; ✨"), layout)
    const ids = Array.from(svg.matchAll(/ id="([^"]+)"/g), (match) => match[1])
    assert.equal(new Set(ids).size, ids.length, layout)
    for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), layout + " · " + id)
    assert.doesNotMatch(svg, /<script|<foreignObject|<animate|@keyframes|<2026>/i)
  }
})

test("API v3, catálogo público, historial detallado y compatibilidad v1 y v2", async (t) => {
  const api = await listen(handler({ clock, token: "privado", transport: mock({ "2026-03-08": 4 }) }))
  t.after(api.close)
  const get = (path: string) => fetch(api.base + "/api/v3/" + path)
  const catalog = await (await get("catalog")).json()
  assert.equal(catalog.schemaVersion, 3)
  assert.equal(catalog.themes.length, 534)
  assert.equal(catalog.layouts.length, 65)
  assert.ok(catalog.locales.includes("es"))
  assert.equal((await get("catalog?user=ana")).status, 400)
  const state = await (await get("status")).json()
  assert.equal(state.api, "v3")
  for (const n of [1, 2, 3]) {
    const response = await fetch(api.base + "/api/v" + n + "/status")
    assert.equal(response.headers.get("x-api-version"), String(n))
    assert.equal((await response.json()).api, "v" + n)
  }
  assert.deepEqual(state.disponibles, ["v1", "v2", "v3"])
  const response = await get("activity?user=ana")
  assert.equal(response.headers.get("x-api-version"), "3")
  const result = await response.json()
  assert.equal(result.data.insights.timeline.values.at(-1), 4)
  assert.equal(result.asOf, "2026-03-08")
  assert.equal((await get("activity?user=ana&type=svg")).status, 400)
  const summary = await (await get("dashboard?user=ana&layouts=atlas,metro")).json()
  assert.equal(summary.schemaVersion, 3)
  assert.match(summary.cards[1].url, /^\/api\/v3\/card/)
  assert.equal(
    (await get("panel.svg?card=user%3Dana")).headers.get("content-type")?.split(";")[0],
    "image/svg+xml",
  )
  for (const route of ["story=mes", "archive=anillos", "badge=nivel", "award=mes"])
    assert.equal((await get("panel.svg?card=" + encodeURIComponent("user=ana&" + route))).status, 400)
  const url = "card?user=ana&type=json"
  const third = await (await get(url)).json()
  assert.deepEqual(third.data, await (await fetch(api.base + "/api/v1/" + url)).json())
  assert.deepEqual(third.data, (await (await fetch(api.base + "/api/v2/" + url)).json()).data)
})
