import assert from "node:assert/strict"
import { test } from "node:test"
import { blocks, geometry, initial, kinds, translate } from "../src/blocks.ts"
import { handler } from "../src/http.ts"
import { parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import { calculate } from "../src/streak.ts"
import { clock, listen, mock } from "./fixture.ts"

const sample = ["texto", 1, 0, 9, 2, "fce5b1", "brillo", "<script> & ✨"]
const query = (list: unknown[], extra: Record<string, string> = {}) =>
  new URLSearchParams({
    user: "ana",
    layout: "libre",
    blocks: JSON.stringify(list),
    ...extra,
  })
test("La plantilla es independiente y la cuadrícula termina dentro de la tarjeta", () => {
  const a = blocks("")
  assert.deepEqual(a, initial)
  a[0][1]++
  assert.notDeepEqual(a, blocks(""))
  assert.deepEqual(geometry(["fondo", 0, 0, 24, 8, "", "", ""]), { x: 18, y: 41, w: 456, h: 141 })
  assert.deepEqual(blocks("[]"), [])
  const o = parse(query([sample]), clock())
  const card = render(calculate(new Map(), o), o)
  assert.doesNotMatch(card, /Racha actual|Mejor racha/)
  assert.match(card, /<desc[^>]*>[^<]*&lt;script&gt;/)
})
test("Solo se admiten bloques completos, acotados y sin atributos externos", () => {
  for (const [i, value] of [
    [0, "__proto__"],
    [1, -1],
    [1, 16],
    [2, 7],
    [3, 0],
    [4, 2.1],
    [4, "2"],
    [5, "url(#a)"],
    [6, "infinito"],
    [7, "\u202e"],
    [7, "x".repeat(33)],
    [7, null],
    [0, "icono"],
  ] as const) {
    const copy = sample.slice()
    copy[i] = value as string | number
    assert.throws(() => parse(query([copy]), clock()))
  }
  for (const raw of [
    "{",
    "null",
    "[{}]",
    "[[1]]",
    " ".repeat(1501),
    "✨".repeat(314),
    JSON.stringify(Array(13).fill(sample)),
    JSON.stringify(Array(3).fill(initial[4])),
  ]) {
    assert.throws(() => blocks(raw))
  }
  assert.throws(() => parse(query([sample], { layout: "panorama" }), clock()))
})
test("Once clases de bloque en SVG con y sin actividad, color y movimiento", () => {
  const list = Object.keys(kinds).map((kind) =>
    kind === "texto" ? sample : [kind, 0, 0, 9, 3, "", "", kind === "icono" ? "sol" : ""],
  )
  for (const count of [0, 5]) {
    const o = parse(query(list), clock())
    const card = render(calculate(new Map([[o.today, count]]), o), o)
    assert.match(card, /&lt;script&gt; &amp; ✨/)
    assert.doesNotMatch(card, /<script>|NaN|undefined|Infinity/)
    assert.match(card, /#fce5b1/)
    assert.match(card, /Días activos/)
    assert.match(card, /@keyframes resaltar/)
    assert.match(card, /prefers-reduced-motion/)
  }
  const opts = parse(query(list, { hide_total_contributions: "true", disable_animations: "true" }), clock())
  assert.doesNotMatch(render(calculate(new Map(), opts), opts), /@keyframes|undefined|NaN|Infinity/)
})
test("La API conserva la composición al cambiar los datos y sirve PNG y SVG", async (t) => {
  let n = 1
  const api = await listen(
    handler({
      clock,
      token: "prueba",
      transport: async (url, params) => mock({ "2026-03-08": n })(url, params),
    }),
  )
  t.after(api.close)
  const list = [sample, ["total", 0, 4, 12, 4, "", "", "Aportes"]]
  const url = `${api.base}/api/v1/card?${query(list)}`
  const first = await fetch(url)
  assert.equal(first.status, 200)
  assert.match(await first.text(), />1<\/text>/)
  n = 8
  const changed = await fetch(url, { headers: { "If-None-Match": first.headers.get("etag") ?? "" } })
  assert.equal(changed.status, 200)
  assert.notEqual(changed.headers.get("etag"), first.headers.get("etag"))
  const body = await changed.text()
  assert.match(body, />8<\/text>/)
  assert.match(body, /Aportes/)
  const png = await fetch(url + "&type=png")
  assert.equal(png.headers.get("content-type"), "image/png")
  assert.equal(
    Buffer.from(await png.arrayBuffer())
      .subarray(1, 4)
      .toString(),
    "PNG",
  )
  assert.equal((await fetch(api.base + "/api/v1/card?" + query([["otro"]]))).status, 400)
})
test("Grupos, límites y capas ocultas con estilos seguros", () => {
  const style = [65, true, "ffb5a3", 1, false, false]
  const a = [...sample, style]
  const list = blocks(JSON.stringify([a, ["total", 14, 3, 8, 2, "", "", "", style]]))
  translate(list, list[0], 14, 8)
  assert.deepEqual(
    list.map((b) => b.slice(1, 3)),
    [
      [3, 3],
      [16, 6],
    ],
  )
  const o = parse(query([a]), clock())
  const svg = render(calculate(new Map(), o), o)
  assert.match(svg, /feDropShadow/)
  assert.match(svg, /opacity="0.65"/)
  assert.match(svg, /linearGradient id="tinta0"/)
  style[5] = true
  const hidden = parse(query([a]), clock())
  assert.doesNotMatch(render(calculate(new Map(), hidden), hidden), /✨|feDropShadow/)
  for (const invalid of [
    [110, false, "", 1, true, true],
    [100, true, "red", 0, false, false],
    [95, true, "", 5, false, false],
    null,
  ])
    assert.throws(() => blocks(JSON.stringify([[...sample, invalid]])))
})
