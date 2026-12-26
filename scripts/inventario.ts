import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { once } from "node:events"
import {
  closeSync,
  constants,
  existsSync,
  fstatSync,
  lstatSync,
  openSync,
  readdirSync,
  readFileSync,
} from "node:fs"
import { join, posix, relative } from "node:path"
import { inflateSync } from "node:zlib"
import { server } from "./serve.ts"

// El paquete desplegado carece de índice Git. La auditoría completa se ejecuta en el clon.
if (!existsSync(".git") && process.argv.includes("--si-clon")) {
  console.log("Sin índice Git. Se mantienen los controles de compilación y pruebas.")
  process.exit(0)
}
const entries = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean)
const paths = new Set(entries)
assert.ok(
  paths.has("package.json") && paths.has("src/http.ts"),
  "Ejecuta la auditoría en la raíz del proyecto.",
)
assert.equal(
  new Set(entries.map((path) => path.normalize("NFC").toLowerCase())).size,
  entries.length,
  "Hay rutas incompatibles entre sistemas.",
)
const decoder = new TextDecoder("utf-8", { fatal: true })
// Comprueba y lee el mismo descriptor, incluso si cambia la ruta durante la auditoría.
function readRegular(path: string) {
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
  try {
    const file = fstatSync(fd, { bigint: true })
    const entry = lstatSync(path, { bigint: true })
    assert.ok(file.isFile() && entry.isFile() && file.dev === entry.dev && file.ino === entry.ino, path)
    return readFileSync(fd)
  } finally {
    closeSync(fd)
  }
}
function audit(path: string) {
  assert.ok(
    !path.split("/").some((part) => /^\.env(?:\.|$)/.test(part) && part !== ".env.example"),
    "Hay un archivo de entorno en Git.",
  )
  const data = readRegular(path)
  assert.ok(data.length, path)
  if (path.endsWith(".png")) {
    assert.equal(data.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", path)
    const parts: Buffer[] = []
    for (let i = 8; i < data.length; ) {
      const size = data.readUInt32BE(i)
      assert.ok(i + 12 + size <= data.length, path)
      if (data.toString("ascii", i + 4, i + 8) === "IDAT") parts.push(data.subarray(i + 8, i + 8 + size))
      i += 12 + size
    }
    assert.ok(inflateSync(Buffer.concat(parts), { maxOutputLength: 64 * 1024 * 1024 }).length, path)
    return `PNG ${data.readUInt32BE(16)} × ${data.readUInt32BE(20)}`
  }
  const text = decoder.decode(data)
  assert.doesNotMatch(text, /^(?:<<<<<<< |>>>>>>> |=======$)|\0/m, path)
  if (path.endsWith(".svg")) {
    assert.doesNotMatch(text, /<script|foreignObject|\son\w+=|javascript:|href=/i, path)
    const ids = [...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
    const known = new Set(ids)
    assert.equal(ids.length, known.size, path)
    for (const [, id] of text.matchAll(/url\(#([^)]+)\)/g)) assert.ok(known.has(id), path + " · " + id)
    return "SVG y referencias internas"
  }
  if (/\.(json|webmanifest)$/.test(path)) {
    JSON.parse(text)
    return "JSON"
  }
  if (/\.(ts|m?js)$/.test(path)) {
    for (const [, rel] of text.matchAll(/(?:from |import\()["'](\.{1,2}\/[^"']+)["']/g)) {
      const name = posix.normalize(posix.join(posix.dirname(path), rel))
      assert.ok(
        paths.has(name) ||
          paths.has(name.replace(/\.js$/, ".ts")) ||
          paths.has(name.replace(/\.js$/, ".d.ts")),
        path + " · " + name,
      )
    }
    if (path.startsWith("client/") && !path.endsWith("community.ts"))
      assert.doesNotMatch(text, /\/api\/v[12]\//, path)
    return "Referencias de código"
  }
  if (path === ".env.example") {
    for (const line of text.split(/\r?\n/))
      if (line && !line.startsWith("#")) assert.match(line, /^[A-Z_]+=$/, path)
    return "Variables sin valores"
  }
  return "Texto UTF-8 y marcadores de conflicto"
}
for (const path of entries) console.log(`${path} · ${audit(path)}`)

const output = ".vercel/output"
const config = JSON.parse(readRegular(join(output, "config.json")).toString("utf8"))
const headers = config.routes
  .filter((r: { headers?: object }) => r.headers)
  .map((r: { src: string }) => new RegExp(r.src))
const root = join(output, "static")
const app = await server()
app.listen(0, "127.0.0.1")
await once(app, "listening")
let assets = 0
try {
  const address = app.address()
  assert.ok(address && typeof address !== "string")
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue
    assert.ok(entry.isFile(), entry.name)
    const file = join(entry.parentPath, entry.name)
    const expected = readRegular(file)
    const path = "/" + relative(root, file).replaceAll("\\", "/")
    assert.ok(
      headers.some((rule: RegExp) => rule.test(path)),
      path + " sin cabeceras en Vercel",
    )
    const response: Response = await fetch(`http://127.0.0.1:${address.port}${path}`)
    assert.equal(response.status, 200, path)
    assert.equal(response.headers.get("x-content-type-options"), "nosniff", path)
    assert.ok(expected.equals(Buffer.from(await response.arrayBuffer())), path)
    assets++
  }
  assert.ok(assets > 0)
  console.log(`${entries.length} archivos de Git y ${assets} recursos de producción verificados.`)
} finally {
  app.close()
  app.closeAllConnections()
}
