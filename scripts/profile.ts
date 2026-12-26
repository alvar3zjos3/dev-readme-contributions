// Solo se ejecuta al renovar las ilustraciones. El catálogo y las pruebas funcionan sin red.
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { once } from "node:events"
import { readFileSync, writeFileSync } from "node:fs"
import { chromium } from "playwright"
import { parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import { calculate, type Stats, shift } from "../src/streak.ts"
import { server } from "./serve.ts"

const host = "https://dev-readme-contributions.vercel.app"
const user = "alvar3zjos3"
async function activity(period: "all" | "365") {
  const params = new URLSearchParams({ user, type: "json", period })
  const response = await fetch(`${host}/api/v3/card?${params}`, {
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  })
  assert.equal(response.status, 200, "No se pudo consultar la actividad pública.")
  assert.equal(response.headers.get("x-data-status"), "actual", "Se ha recibido una copia antigua.")
  const synced = response.headers.get("x-synced-at")
  assert.ok(synced && Number.isFinite(Date.parse(synced)))
  return { synced, stats: (await response.json()).data as Stats }
}

const [all, year] = await Promise.all([activity("all"), activity("365")])
const { synced, stats } = year
const date = new Date(synced)
const r = stats.report
assert.ok(r && r.to === date.toISOString().slice(0, 10) && r.to === all.synced.slice(0, 10))
assert.equal(r.values.length, 365)
assert.equal(r.previousValues.length, 365)
const counts: Record<string, number> = {}
for (const [i, n] of [...r.previousValues, ...r.values].entries()) {
  assert.ok(Number.isSafeInteger(n) && n >= 0)
  if (n) counts[shift(r.previousFrom, i)] = n
}
const calendar = new Map(Object.entries(counts))
const options = parse(new URLSearchParams({ user, layout: "calendario" }), date)
assert.deepEqual(calculate(calendar, options), stats, "El informe anual está incompleto.")
const history = all.stats
assert.deepEqual(history.recent, stats.recent)
assert.ok(history.totalContributions >= r.total + r.previous)
if (!history.firstContribution || history.firstContribution >= r.previousFrom)
  assert.deepEqual(calculate(calendar, parse(new URLSearchParams({ user }), date)), history)

// El navegador usa el editor compilado y el mismo calendario que las imágenes del README.
const app = await server()
app.listen(0, "127.0.0.1")
await once(app, "listening")
const images = new Map<string, Buffer>()
try {
  const address = app.address()
  assert.ok(address && typeof address !== "string")
  const local = `http://127.0.0.1:${address.port}`
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage({
      serviceWorkers: "block",
      locale: "es-ES",
      timezoneId: "UTC",
      viewport: { width: 1366, height: 1010 },
    })
    page.setDefaultTimeout(10000)
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== host) return route.abort()
      if (["/", "/api/v3/card"].includes(url.pathname) && url.searchParams.has("user")) {
        const o = parse(url.searchParams, date)
        assert.equal(o.user, user)
        assert.deepEqual(o.range, options.range)
        const svg = render(stats, o)
        assert.ok(svg.includes(`>@${user}</text>`))
        return route.fulfill({
          contentType: "image/svg+xml",
          body: svg,
          headers: {
            "X-Synced-At": synced,
            "X-Data-Status": "actual",
            "X-Resumen": JSON.stringify({ ...r, height: 195 }),
          },
        })
      }
      const response = await route.fetch({ url: local + url.pathname + url.search })
      return route.fulfill({ response })
    })
    for (const [name, layout, theme] of [
      ["generador", "calendario", "carbon"],
      ["constructor", "libre", "carbon"],
      ["movil", "ciudad", "carbon"],
    ]) {
      if (name === "movil") await page.setViewportSize({ width: 375, height: 840 })
      const params = new URLSearchParams({ user, layout, theme })
      await page.goto(`${host}/generador?${params}${name === "constructor" ? "#constructor" : ""}`)
      await page.getByText("Al día", { exact: true }).waitFor()
      await page.evaluate(async () => {
        await document.fonts.ready
      })
      assert.equal(await page.locator("[name=user]").inputValue(), user)
      const image = page.locator(name === "constructor" ? "#scene" : "#card")
      await image.waitFor()
      await image.evaluate((img: HTMLImageElement) => img.decode())
      assert.ok((await page.locator("#code").inputValue()).includes(`user=${user}`))
      const buffer =
        name === "constructor"
          ? await page.locator("#builder").screenshot()
          : await page.screenshot({ fullPage: name !== "movil" })
      images.set(`docs/${name}.png`, buffer)
    }
    await page.setViewportSize({ width: 1366, height: 1260 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(`${host}/generador?user=${user}&layout=calendario#panel`)
    await page.locator("#quick-start").click()
    await page.locator("#image-3").waitFor()
    await page.locator("#panel-usage").filter({ hasText: "Al día" }).waitFor()
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.querySelectorAll<HTMLImageElement>("#panels img")].map((img) => img.decode()),
      )
    })
    assert.equal(await page.locator("#panels img").count(), 4)
    assert.equal(await page.locator("#onboarding").isVisible(), false)
    images.set("docs/panel-editor.png", await page.locator("#dashboard").screenshot())
  } finally {
    await browser.close()
  }
} finally {
  app.closeAllConnections()
  app.close()
}
const captures: Record<string, string> = {}
for (const [path, buffer] of images) captures[path] = createHash("sha256").update(buffer).digest("hex")
const readme = readFileSync("README.md", "utf8")
const pattern = /(<sub>Actividad pública de @alvar3zjos3 · )\d{4}-\d{2}-\d{2}/
assert.match(readme, pattern)
writeFileSync(
  "README.md",
  readme.replace(pattern, (_, prefix) => prefix + r.to),
)
for (const [path, buffer] of images) writeFileSync(path, buffer)
writeFileSync("docs/perfil.json", JSON.stringify({ user, synced, history, counts, captures }, null, 2) + "\n")
console.log(
  `@${user} · ${r.to} · ${history.totalContributions} en total · ${r.total} en los últimos 365 días.`,
)
