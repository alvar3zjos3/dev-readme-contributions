import assert from "node:assert/strict"
import { test } from "node:test"
import { forecast } from "../src/forecast.ts"
import { shift } from "../src/streak.ts"

test("Año bisiesto y ritmo estable. No se anticipan resultados posteriores al corte", () => {
  const data = new Map(Array.from({ length: 366 }, (_, i) => [shift("2024-01-01", i), 2] as const))
  const r = forecast(data, "2024-01-01", "2024-02-29", 122)
  assert.equal(r.projection, 732)
  assert.equal(r.estimate, "2024-03-01")
  assert.equal(r.historicRate, 2)
  assert.equal(r.consistency, 100)
  assert.deepEqual(
    r.range?.map((b) => b.projected),
    [732, 732],
  )
  assert.equal(r.quarterly[0].days, 60)
  assert.equal(
    r.weekdays.reduce((a, b) => a + b),
    120,
  )
  assert.equal(r.monthly.at(-1)?.delta, 0)
})
test("Hitos, temporada máxima, descensos, alta parcial y meta cumplida", () => {
  const r = forecast(
    new Map([
      ["2025-03-31", 10],
      ["2025-04-04", 30],
    ]),
    "2025-03-30",
    "2025-07-10",
    12,
  )
  assert.equal(r.estimate, "2025-04-04")
  assert.equal(r.halfYearly.length, 2)
  assert.equal(r.peak?.key, "2025 T2")
  assert.ok((r.quarterly[1].delta ?? 0) < 0)
  assert.ok(r.milestones.some((m) => m.label === "Meta anual alcanzada"))
  assert.ok(r.range && r.range[1].rate >= r.range[0].rate)
  assert.match(r.report, /Cumpliste/)
})
test("Sin historial anterior ni datos suficientes para inferir un intervalo", () => {
  const r = forecast(new Map(), "2026-03-03", "2026-03-08", 100)
  assert.equal(r.range, null)
  assert.equal(r.peak, null)
  assert.equal(r.historicRate, null)
  assert.equal(r.estimate, null)
  assert.equal(r.projection, 0)
  assert.equal(r.milestones.length, 0)
})
