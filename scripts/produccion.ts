import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { setTimeout as wait } from "node:timers/promises"
import { refresh } from "../client/live.ts"
import { googleVerification } from "../src/site.ts"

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
    for (const n of [1, 2, 3]) {
      const probe = await check(`/api/v${n}/status`)
      assert.equal(probe.headers.get("x-api-version"), String(n))
      assert.equal((await probe.json()).api, "v" + n)
    }
    const status = await (await check("/api/v3/status")).json()
    assert.ok(status.configurado && status.version === version)
    const home = await (await check("/")).text()
    assert.match(home, /href="\/generador"/)
    assert.ok(
      home
        .split("</head>")[0]
        .includes(`<meta name="google-site-verification" content="${googleVerification}">`),
      "Falta la etiqueta de Search Console en la portada.",
    )
    const editor = await (await check("/generador")).text()
    assert.match(editor, /id="find-setting"/)
    assert.match(editor, /id="remote-search"/)
    assert.ok(editor.includes(`rel="canonical" href="${base}/generador"`))
    const sitemap = await fetch(base + "/sitemap.xml", {
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    })
    assert.equal(sitemap.status, 200)
    const xml = await sitemap.text()
    assert.ok(xml.includes(`<loc>${base}/generador</loc>`) && !xml.includes("/api/"))
    const robots = await fetch(base + "/robots.txt", {
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    })
    assert.equal(robots.status, 200)
    assert.ok((await robots.text()).includes(`Sitemap: ${base}/sitemap.xml`))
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
    const catalog = await (await check("/api/v3/catalog")).json()
    assert.equal(catalog.schemaVersion, 3)
    assert.equal(catalog.layouts.length, 65)
    const session = await (await check("/api/studio/session")).json()
    assert.equal(typeof session.enabled, "boolean")
    const dashboard = await check("/api/v2/dashboard?user=alvar3zjos3&layouts=calendario,universo")
    const combined = await check(
      "/api/v2/panel.svg?card=user%3Dalvar3zjos3%26layout%3Dcalendario&card=user%3Dalvar3zjos3%26layout%3Dlogros",
    )
    assert.equal(combined.headers.get("x-data-status"), "actual")
    assert.match(await combined.text(), /id="t1-titulo"/)
    const report = await dashboard.json()
    assert.equal(report.schemaVersion, 2)
    const current = await check("/api/v3/card?user=alvar3zjos3&layout=calendario&type=json")
    const activity = await current.json()
    assert.equal(activity.schemaVersion, 3)
    assert.equal(activity.data.report.values.length, 365)
    assert.equal(current.headers.get("x-data-status"), "actual")
    assert.equal(report.cards.length, 2)
    assert.equal(dashboard.headers.get("x-data-status"), "actual")
    console.log(`Producción v${version} verificada.`)
    break
  } catch (error) {
    if (n >= 8) throw error
    await wait(12000)
  }
}
