import assert from "node:assert/strict"
import { test } from "node:test"
import { csv, periods } from "../client/rhythm.ts"
import { analyse, timeWindow, weekdayStats } from "../src/analysis.ts"

test("Ritmo semanal UTC, días ausentes, años bisiestos y exportación legible", () => {
  const window = timeWindow("2024-02-29", "day")
  assert.ok(window)
  const r = analyse(new Map([["2024-02-29", 5]]), window, 50)
  const [current, previous] = periods(r)
  assert.equal(current.days[3].rate, 100)
  assert.equal(current.days[2].total, null)
  assert.equal(previous.days[2].mean, 0)
  assert.deepEqual(weekdayStats("2024-02-26", [1, 0, 0, 0, 2, 0, 1, 2])[0], { days: 2, total: 3, active: 2 })
  assert.equal(csv(r).trim().split("\r\n").length, 15)
  assert.match(csv(r), /Jueves;1;1;5;5;100/)
  assert.throws(() => csv({ ...r, from: "=1+1" }))
})
