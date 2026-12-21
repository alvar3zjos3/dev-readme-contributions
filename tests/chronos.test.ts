import assert from "node:assert/strict"
import { test } from "node:test"
import { mesh } from "../client/space.ts"
import { chronology } from "../src/chronos.ts"
import { handler } from "../src/http.ts"
import { clock, listen, mock } from "./fixture.ts"

test("Desde el día de alta, el 29 de febrero y las cinco geometrías sin valores no finitos", () => {
  const data = chronology(
    new Map([
      ["2024-02-29", 5],
      ["2024-03-01", 2],
    ]),
    "2025-03-01",
    "2024-02-28",
  )
  assert.deepEqual(data.values.slice(0, 4), [0, 5, 2, 0])
  assert.equal(data.values.length, 368)
  const geometries = new Set<string>()
  for (let mode = 0; mode < 5; mode++) {
    for (const n of [1, 2, 3, data.values.length]) {
      const { points, triangles } = mesh(data, n, mode)
      assert.ok([...points, ...triangles].every(Number.isFinite))
      assert.equal(triangles.length % 15, 0)
      if (n === 3) geometries.add(JSON.stringify([points, triangles]))
    }
  }
  assert.equal(geometries.size, 5)
})
test("Los dos archivos históricos se generan en SVG y PNG con la misma cuenta", async (t) => {
  const api = await listen(
    handler({ clock, token: "privado", transport: mock({ "2024-02-29": 10, "2026-03-08": 7 }, 2024) }),
  )
  t.after(api.close)
  const url = api.base + "/api/v2/card?user=ana&archive="
  for (const name of ["calendario", "anillos"]) {
    const svg = await (await fetch(url + name)).text()
    assert.match(svg, /Historia de @ana · 17 contribuciones/)
    assert.match(svg, />2025</)
    assert.doesNotMatch(svg, /NaN|Infinity|<script/)
    const png = await fetch(url + name + "&type=png")
    assert.equal(png.headers.get("content-type"), "image/png")
  }
  for (const v of ["mal", "anillos&year=2024", "anillos&type=json"])
    assert.equal((await fetch(url + v)).status, 400)
})
