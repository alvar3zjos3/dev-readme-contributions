import assert from "node:assert/strict"
import { test } from "node:test"
import { paper } from "../client/media.ts"
import { handler } from "../src/http.ts"
import { clock, listen, mock } from "./fixture.ts"

test("Las historias y las insignias usan las fechas de alta, calendario y dos perfiles autorizados", async (t) => {
  let uses = 0
  const api = await listen(
    handler({
      clock,
      token: "privado",
      users: "ana,luz",
      quota: async () => {
        uses++
      },
      transport: mock({ "2026-02-01": 5, "2026-02-09": 100, "2026-03-08": 10 }, 2024),
    }),
  )
  t.after(api.close)
  const get = (q: string) => fetch(api.base + "/api/v2/card?user=ana&" + q)
  const comparison = await (await get("story=comparacion&peer=luz")).text()
  assert.match(comparison, /@luz/)
  assert.match(comparison, /115 aportes históricos/)
  assert.equal(uses, 2)
  assert.equal((await get("story=comparacion&peer=otra")).status, 403)
  const denied = await fetch(api.base + "/api/v2/card?user=otra&story=comparacion&peer=ana")
  assert.equal(denied.status, 403)
  assert.equal(uses, 2)
  for (const q of [
    "story=comparacion&peer=ana",
    "story=comparacion",
    "peer=ana",
    "badge=nivel&story=mes",
    "story=mes&type=json",
    "badge=otro",
    "story=evolucion&peer=https://localhost",
    "badge=nivel&goal=12",
  ])
    assert.equal((await get(q)).status, 400, q)
  for (const [q, expect] of [
    ["story=mes", "2026-03-08 · 10 aportes"],
    ["story=aniversario", "2 años"],
    ["story=evolucion", "@keyframes timeline"],
    ["badge=crecimiento", "100 %"],
    ["badge=racha", "Racha actual"],
    ["badge=record", "Mejor racha"],
    ["badge=activos", ">3<"],
    ["badge=nivel", "Nivel"],
    ["badge=meta&goal=20", "575 %"],
  ]) {
    const svg = await (await get(q)).text()
    assert.ok(svg.includes(expect), q + svg.slice(0, 200))
    assert.doesNotMatch(svg, /<script|NaN|undefined|Infinity/)
    assert.equal((await get(q + "&type=png")).headers.get("content-type"), "image/png")
  }
  assert.doesNotMatch(await (await get("story=evolucion&disable_animations=true")).text(), /<style/)
})
test("Sin aportes no se inventan hitos ni crecimientos porcentuales", async (t) => {
  const api = await listen(handler({ clock, token: "privado", transport: mock() }))
  t.after(api.close)
  for (const [q, label] of [
    ["story=mes", "Todavía sin actividad"],
    ["badge=crecimiento", "Sin base"],
    ["story=aniversario", "66 días"],
  ]) {
    const svg = await (await fetch(api.base + "/?user=ana&" + q)).text()
    assert.ok(svg.includes(label), svg.slice(0, 160))
  }
})
test("Cada desplazamiento del PDF apunta al objeto correcto incluso con datos binarios", async () => {
  const data = Buffer.from(
    await paper(new Blob([new Uint8Array([0, 2, 255, 90])]), 320, 200).arrayBuffer(),
  ).toString("latin1")
  const start = Number(data.split("startxref\n")[1].split("\n")[0])
  const rows = data.slice(start).split("\n")
  assert.equal(rows[0], "xref")
  for (let i = 1; i <= 5; i++)
    assert.ok(data.slice(Number(rows[2 + i].slice(0, 10))).startsWith(i + " 0 obj"))
})
