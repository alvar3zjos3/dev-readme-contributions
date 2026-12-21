import assert from "node:assert/strict"
import { test } from "node:test"
import { editions, layoutIds, parse } from "../src/options.ts"
import { png } from "../src/png.ts"
import { render } from "../src/render.ts"
import { calculate } from "../src/streak.ts"
import { clock } from "./fixture.ts"

function card(q: string, counts = new Map<string, number>()) {
  const o = parse(new URLSearchParams(`user=${"a".repeat(39)}&${q}`), clock())
  return render(calculate(counts, o), o)
}
test("64 plantillas y un constructor. Las composiciones de autor cambian de firma y responden a la actividad", () => {
  assert.equal(new Set(layoutIds).size, 65)
  const signatures = new Set<string>()
  for (const layout of editions) {
    const q = `layout=${layout}&year=2024`
    const svg = card(q)
    const match = svg.match(/<text [^>]+>@a{39}<\/text>/g)
    assert.ok(match && match.length === 1)
    signatures.add(match[0])
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/)
    assert.notEqual(svg, card(q, new Map([["2024-02-29", 15]])))
    assert.doesNotMatch(
      card(q + "&hide_total_contributions=true&hide_current_streak=true&disable_animations=true"),
      /class="techo"|@keyframes|>Racha actual<|>Contribuciones</,
    )
  }
  assert.equal(signatures.size, 16)
})
test("Los siete formatos conservan sus dimensiones en PNG, la insignia sigue el orden visible", async () => {
  for (const [shape, w, h] of [
    ["wide", 720, 195],
    ["portrait", 360, 480],
    ["square", 495, 495],
    ["banner", 1000, 250],
    ["transparent", 495, 195],
    ["mini", 495, 64],
    ["badge", 300, 52],
  ] as const) {
    const svg = card(`layout=atlas&shape=${shape}&type=png&order=201`)
    const image = await png(svg)
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [w, h])
    if (shape === "badge") {
      assert.match(svg, />Mejor racha</)
      assert.doesNotMatch(svg, /Contribuciones:|Racha actual:/)
    }
    if (shape === "transparent") assert.match(svg, /rx="14" fill="none"/)
  }
  assert.throws(() => card("shape=no-existe"))
})
