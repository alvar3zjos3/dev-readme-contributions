import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync, writeFileSync } from "node:fs"
import { languages } from "../src/language.ts"
import { layoutIds, parse } from "../src/options.ts"
import { png } from "../src/png.ts"
import { render } from "../src/render.ts"
import { calculate, shift } from "../src/streak.ts"
import { themes } from "../src/themes.ts"
import { catalogue } from "./comunidad.ts"

// La salida PNG de resvg depende solo del motor WASM y de las fuentes del paquete.
const files: Record<string, string> = {}
for (const layout of layoutIds) {
  const file = layout === "panorama" ? "tarjeta" : layout
  const svg = readFileSync(`docs/${file}.svg`, "utf8")
  files[layout] = createHash("sha256")
    .update(await png(svg))
    .digest("hex")
}
const gallery = catalogue(JSON.parse(readFileSync("scripts/comunidad.json", "utf8")))
for (const { title, image } of [
  ...gallery,
  { title: "Resumen anual", image: readFileSync("docs/anual.svg", "utf8") },
]) {
  const key = "galeria/" + title
  assert.ok(!(key in files))
  const bytes = await png(image)
  assert.ok(bytes.length > 1000 && bytes.readUInt32BE(16) >= 495)
  assert.match(image, />@alvar3zjos3<\/text>/)
  files[key] = createHash("sha256").update(bytes).digest("hex")
}
const baseline = "tests/galeria.json"
if (process.argv.includes("--actualizar")) {
  writeFileSync(baseline, `${JSON.stringify(files, null, 2)}\n`)
} else {
  assert.deepEqual(
    files,
    JSON.parse(readFileSync(baseline, "utf8")),
    "Cambió la imagen de una tarjeta. Revisa las diferencias antes de renovar las referencias.",
  )
  const unsafe =
    /<script|foreignObject|javascript:|\son\w+=|(?:href|src)\s*=|<!DOCTYPE|<iframe|NaN|undefined|Infinity|url\((?!#)/i
  const calendar = new Map(Array.from({ length: 730 }, (_, i) => [shift("2025-01-02", -i), i % 9] as const))
  const date = new Date("2025-01-02T12:00Z")
  const palettes = Object.entries(themes)
  let max = 0
  for (const layout of layoutIds) {
    const o = parse(new URLSearchParams({ user: "ejemplo", layout }), date)
    const stats = calculate(calendar, o)
    function check(svg: string, combination: string) {
      assert.doesNotMatch(svg, unsafe, combination)
      max = Math.max(max, Buffer.byteLength(svg))
    }
    for (const [name, palette] of palettes) check(render(stats, { ...o, palette }), `${layout} · ${name}`)
    for (const locale of languages)
      check(
        render(stats, parse(new URLSearchParams({ user: "ejemplo", layout, locale }), date)),
        `${layout} · ${locale}`,
      )
  }
  assert.ok(max < 180000, "Una tarjeta superó el límite previsto de 180 kB.")
  console.log(
    `${Object.keys(files).length} referencias PNG, ${layoutIds.length * palettes.length} combinaciones de tema y ${layoutIds.length * languages.length} de idioma. Mayor SVG de la muestra: ${max} bytes.`,
  )
}
