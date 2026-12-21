import assert from "node:assert/strict"
import { test } from "node:test"
import { handler } from "../src/http.ts"
import { journey, levels, rewards, titleFor } from "../src/journey.ts"
import { clock, listen, mock } from "./fixture.ts"

test("Rangos, reinicio de temporada, límites de semana, desbloqueos y días futuros", () => {
  assert.equal(new Set(levels.map(titleFor)).size, 8)
  assert.equal(titleFor(9), "Aprendiz")
  assert.equal(titleFor(99), "Leyenda")
  assert.equal(titleFor(100), "Élite")
  const c = new Map([
    ["2025-12-31", 60],
    ["2026-03-01", 2],
    ["2026-03-02", 1],
    ["2026-03-08", 8],
    ["2026-03-09", 12],
  ])
  const p = journey(c, "2026-03-08", 11)
  assert.equal(p.week, 9)
  assert.equal(p.days, 2)
  assert.equal(p.yearTotal, 11)
  assert.equal(p.collection[0].unlock, "2025-12-31")
  assert.equal(p.collection[1].unlock, null)
  assert.equal(p.collection.at(-1)?.unlock, "2026-03-08")
  assert.equal(journey(c, "2026-03-09", 11).week, 12)
})
test("Cada logro dispone de una URL independiente y se rechazan combinaciones ambiguas", async (t) => {
  const api = await listen(handler({ clock, token: "privado", transport: mock({ "2026-03-04": 5 }) }))
  t.after(api.close)
  const base = api.base + "/api/v2/card?user=ana&award="
  for (const [id, title] of rewards) {
    const res = await fetch(base + id)
    assert.equal(res.status, 200)
    const svg = await res.text()
    assert.ok(svg.includes(title) && svg.includes("@ana"))
  }
  for (const v of ["invalido", "mes&layout=lista", "mes&type=json", "mes&award=centena"])
    assert.equal((await fetch(base + v)).status, 400)
  const png = await fetch(base + "objetivo&goal=2&type=png")
  assert.equal(png.headers.get("content-type"), "image/png")
})
