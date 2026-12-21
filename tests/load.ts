import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { setTimeout as wait } from "node:timers/promises"
import { gzipSync } from "node:zlib"
import { handler } from "../src/http.ts"
import { clock, listen, mock } from "./fixture.ts"

const output = ".vercel/output"
const files = readdirSync(output, { recursive: true, encoding: "utf8" })
  .map((path) => join(output, path))
  .filter((path) => statSync(path).isFile())
const total = files.reduce((n, f) => n + statSync(f).size, 0)
const scripts = files
  .filter((f) => f.includes("static") && f.endsWith(".js"))
  .reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0)
const page = gzipSync(readFileSync(join(output, "functions/index.func/src/index.html"))).length
console.log({ paquete: total, scriptsComprimidos: scripts, editorComprimido: page })
assert.ok(
  total < 8_000_000 && scripts < 145_000 && page < 80_000,
  "Revisa el presupuesto antes de incorporar más recursos.",
)

// Solo bucle local. La respuesta se retrasa para forzar la coincidencia entre consultas.
let queries = 0
const api = await listen(
  handler({
    clock,
    token: "prueba",
    transport: async (url, params) => {
      queries++
      await wait(35)
      return mock({ "2026-03-08": 4 })(url, params)
    },
  }),
)
try {
  const sample: number[] = []
  for (let i = 0; i < 8; i++) {
    const batch = await Promise.all(
      Array.from({ length: 12 }, async (_, n) => {
        const start = performance.now()
        const r = await fetch(api.base + "/api/v2/card?user=ana&layout=" + (n % 2 ? "lista" : "panorama"))
        assert.equal(r.status, 200)
        const image = await r.text()
        assert.match(image, /@ana/)
        sample.push(performance.now() - start)
        return image
      }),
    )
    assert.equal(new Set(batch).size, 2)
  }
  const p95 = sample.sort((a, b) => a - b)[Math.ceil(0.95 * sample.length) - 1]
  console.log({ solicitudes: sample.length, consultas: queries, p95 })
  assert.ok(queries <= 24 && p95 < 5000)
  const old = await (await fetch(api.base + "/index.php?user=ana&theme=white")).text()
  assert.equal(old, await (await fetch(api.base + "/api/v1/card?user=ana&theme=zafiro-porcelana")).text())
  const excess = await fetch(api.base + "/?user=ana&" + "x=1&".repeat(101))
  assert.equal(excess.status, 400)
} finally {
  api.close()
}
