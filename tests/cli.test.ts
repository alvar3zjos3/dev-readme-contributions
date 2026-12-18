import assert from "node:assert/strict"
import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { generate, parameters, save } from "../src/cli.ts"
import { mock } from "./fixture.ts"

test("Argumentos de consulta y parámetros JSON equivalentes", () => {
  assert.equal(
    parameters('{"user":"ana","exclude_days":["Sat","Sun"],"hide_border":true,"a":null}').toString(),
    parameters("?user=ana&exclude_days=Sat,Sun&hide_border=true").toString(),
  )
  assert.throws(() => parameters('{"a":{}}'))
})
test("Escritura segura y atómica en un espacio de trabajo con tildes y espacios", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "contribución ñ "))
  t.after(() => rm(root, { recursive: true, force: true }))
  const file = join(root, "perfil", "tarjeta.svg")
  const env = {
    GITHUB_WORKSPACE: root,
    TOKEN: "reserva",
    GITHUB_REPOSITORY_OWNER: "ana",
    GITHUB_OUTPUT: join(root, "salida"),
    INPUT_PATH: "perfil\\tarjeta.svg",
  }
  const result = await generate(env, mock({}, new Date().getUTCFullYear()))
  assert.equal(result, "perfil/tarjeta.svg")
  const original = await readFile(file, "utf8")
  assert.match(original, /Sin actividad/)
  assert.equal(await readFile(env.GITHUB_OUTPUT, "utf8"), "path=perfil/tarjeta.svg\n")
  for (const status of [429, 503]) {
    await assert.rejects(generate(env, async () => new Response(null, { status })))
    assert.equal(await readFile(file, "utf8"), original)
  }
  await assert.rejects(generate({ ...env, INPUT_OPTIONS: "type=png" }, mock()))
  await writeFile(file, "anterior")
  await save(root, result, original)
  assert.equal(await readFile(file, "utf8"), original)
  for (const path of [
    "../archivo.svg",
    "C:\\archivo.svg",
    "/tmp/x.svg",
    "./x.svg",
    "aux.svg",
    ".git/a.svg",
    "a.svg\nclave=v.svg",
    "destino.ts",
    "a/../x.svg",
    "~/.ssh/x.svg",
  ])
    await assert.rejects(save(root, path, original))
  await symlink(root, join(root, "puente"), process.platform === "win32" ? "junction" : "dir")
  await assert.rejects(save(root, "puente/destino.svg", original))
})
