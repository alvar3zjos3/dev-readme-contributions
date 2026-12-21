import assert from "node:assert/strict"
import { test } from "node:test"
import { contrastRatio, design, pigments, readable, samples, simulate } from "../client/palette.ts"

test("Paletas claras y oscuras y muestras interiores del degradado", () => {
  for (const seed of ["#000000", "#ffffff", "#7757fc", "#f00217", "#34ffaa"]) {
    for (const mode of ["day", "night", "light", "twilight"]) {
      const tones = design(seed, mode)
      assert.equal(tones.length, 11)
      const stops = tones[0].includes(",") ? tones[0].split(",").slice(1) : [tones[0]]
      for (const text of tones.slice(5)) assert.ok(contrastRatio(text, samples(stops)) >= 4.5)
    }
  }
  assert.equal(contrastRatio("#000000", ["#ffffff"]), 21)
  assert.equal(readable("#777777", samples(["#000000", "#ffffff"])), null)
  assert.throws(() => design("no es un color", "night"))
})

test("Extrae los grupos dominantes sin mezclar píxeles transparentes", () => {
  assert.deepEqual(
    pigments(new Uint8ClampedArray([255, 0, 0, 255, 255, 2, 0, 255, 0, 0, 255, 255, 10, 10, 10, 0])),
    ["#ff0100", "#0000ff"],
  )
})
test("Simula tres deficiencias visuales sin modificar el canal alfa", () => {
  const results = new Set<string>()
  for (const mode of ["p", "d", "t"]) {
    const pixel = new Uint8ClampedArray([254, 86, 101, 132])
    simulate(pixel, mode)
    assert.equal(pixel[3], 132)
    results.add(pixel.join())
  }
  assert.equal(results.size, 3)
})
