import assert from "node:assert/strict"
import { test } from "node:test"
import { monthGrid } from "../client/calendar.ts"

test("El mes UTC distingue los ceros, los días ausentes, el 29 de febrero y el primer récord", () => {
  const data = { start: Date.parse("2024-02-28"), values: [0, 5, 5] }
  const feb = monthGrid(data, 1)
  assert.equal(feb.cells.length, 29)
  assert.equal(feb.offset, 3)
  assert.equal(feb.cells[26].count, null)
  assert.equal(feb.cells[27].count, 0)
  assert.deepEqual([feb.total, feb.active, feb.days, feb.previous, feb.next, feb.best], [5, 1, 2, -1, 2, 1])
  const march = monthGrid(data, 2)
  assert.equal(march.previous, 1)
  assert.equal(march.next, -1)
  assert.equal(monthGrid({ ...data, values: [0] }, 0).best, -1)
  assert.throws(() => monthGrid(data, 3))
})
