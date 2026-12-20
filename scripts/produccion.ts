import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { setTimeout as wait } from "node:timers/promises"
import { refresh } from "../client/live.ts"

const version = JSON.parse(readFileSync("package.json", "utf8")).version
const base = "https://dev-readme-contributions.vercel.app"
async function check(path: string) {
  const res = await fetch(base + path, {
    signal: AbortSignal.timeout(18000),
    redirect: "error",
    cache: "no-store",
  })
  assert.equal(res.status, 200, path)
  assert.equal(res.headers.get("x-project-version"), version, "La versión de producción aún no coincide.")
  return res
}
for (let n = 0; ; n++) {
  try {
    const status = await (await check("/api/v1/status")).json()
    assert.ok(status.configurado && status.version === version)
    assert.match(await (await check("/")).text(), /href="\/generador"/)
    const editor = await (await check("/generador")).text()
    assert.match(editor, /id="find-setting"/)
    assert.ok(
      editor.includes('href="https://github.com/alvar3zjos3/dev-readme-contributions"'),
      "El despliegue enlaza a otro repositorio.",
    )
    assert.match(await (await check("/versiones")).text(), /id="find-release"/)
    const url = `${base}/api/v1/card?user=alvar3zjos3&layout=calendario`
    const card = await refresh(url, undefined, AbortSignal.timeout(18000))
    try {
      assert.ok(card.tag && card.summary)
      assert.match(await (await fetch(card.src)).text(), /^<svg/)
      const next = await refresh(url, card, AbortSignal.timeout(18000))
      if (next.src !== card.src) URL.revokeObjectURL(next.src)
      assert.ok(next.tag && next.summary)
    } finally {
      URL.revokeObjectURL(card.src)
    }
    const dashboard = await check("/api/v2/dashboard?user=alvar3zjos3&layouts=calendario,universo")
    const report = await dashboard.json()
    assert.equal(report.schemaVersion, 2)
    assert.equal(report.cards.length, 2)
    assert.equal(dashboard.headers.get("x-data-status"), "actual")
    console.log(`Producción v${version} verificada.`)
    break
  } catch (error) {
    if (n >= 8) throw error
    await wait(12000)
  }
}
