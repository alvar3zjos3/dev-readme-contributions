import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

// Solo la compilación local. No se toca el proyecto vinculado ni se copian credenciales.
const name = `@vercel/vc-native-${process.platform}-${process.arch}`
const binary = (pkg: string) =>
  resolve(
    "tools",
    "vercel",
    "node_modules",
    pkg,
    "bin",
    process.platform === "win32" ? "vercel.exe" : "vercel",
  )
const command = existsSync(binary(name)) ? binary(name) : binary(`${name}-musl`)
assert.ok(existsSync(command), "Instala las herramientas con npm ci --prefix tools/vercel --ignore-scripts.")
const dir = mkdtempSync(join(tmpdir(), "paquete-vercel-"))
try {
  for (const file of [
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "tsconfig.build.json",
    "vercel.json",
    "licenses",
    "LICENSE",
    "CHANGELOG.md",
    "src",
    "client",
    "public",
    "docs/perfil.json",
    "scripts",
  ]) {
    cpSync(file, join(dir, file), { recursive: true })
  }
  mkdirSync(join(dir, ".vercel"))
  const settings = {
    projectId: "prj_local",
    orgId: "team_local",
    projectName: "dev-readme-contributions",
    settings: {
      createdAt: 1767225600000,
      framework: null,
      buildCommand: "npm run build",
      installCommand: "npm ci --ignore-scripts",
      devCommand: null,
      outputDirectory: null,
      rootDirectory: null,
      nodeVersion: "26.x",
    },
  }
  writeFileSync(join(dir, ".vercel", "project.json"), JSON.stringify(settings))
  const env = { ...process.env, VERCEL_TELEMETRY_DISABLED: "1", NO_UPDATE_NOTIFIER: "1", CI: "1" }
  for (const key of Object.keys(env))
    if (/TOKEN|SECRET|VERCEL_(?:ORG|PROJECT)_ID/i.test(key)) Reflect.deleteProperty(env, key)
  execFileSync(command, ["build", "--prod", "--non-interactive"], {
    cwd: dir,
    env,
    stdio: "inherit",
    timeout: 180000,
  })
  const out = join(dir, ".vercel", "output")
  assert.equal(JSON.parse(readFileSync(join(out, "config.json"), "utf8")).version, 3)
  assert.ok(existsSync(join(out, "functions", "index.func", "src", "http.js")))
  assert.ok(existsSync(join(out, "static", "app.js")))
  assert.ok(existsSync(join(out, "static", "fuente.woff2")))
  console.log("Compilación de producción verificada con la CLI de Vercel.")
} finally {
  rmSync(dir, { recursive: true, force: true })
}
