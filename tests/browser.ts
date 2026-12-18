import assert from "node:assert/strict"
import { once } from "node:events"
import { test } from "node:test"
import { chromium } from "playwright"
import { server } from "../scripts/serve.ts"
import { parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import { calculate } from "../src/streak.ts"
import { clock } from "./fixture.ts"

test("Generador en Chromium, sin credenciales ni datos de prueba en producción", async (t) => {
  const app = await server()
  app.listen(0, "127.0.0.1")
  await once(app, "listening")
  t.after(() => {
    app.close()
    app.closeAllConnections()
  })
  const address = app.address()
  if (!address || typeof address === "string") throw new Error()
  const base = `http://127.0.0.1:${address.port}`
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 1360, height: 1000 } })
  page.setDefaultTimeout(6000)
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (msg) => {
    if (msg.text().includes("Content Security Policy")) errors.push(msg.text())
  })
  let requests = 0,
    mode = 200,
    version = 1
  let received = ""
  await page.route(`${base}/?**`, async (route) => {
    requests++
    received = route.request().headers()["if-none-match"] ?? ""
    const o = parse(new URL(route.request().url()).searchParams, clock())
    const headers = {
      "X-Synced-At": clock().toISOString(),
      "X-Data-Status": "actual",
      ETag: `"${version}"`,
    }
    if (mode === 429)
      return route.fulfill({
        status: 429,
        headers: { "Retry-After": "60" },
        json: { error: "Límite de GitHub alcanzado." },
      })
    if (mode === 503) return route.fulfill({ status: 503, json: { error: "No se pudo consultar GitHub." } })
    if (received === headers.ETag) return route.fulfill({ status: 304, headers })
    const body = render(calculate(new Map([["2026-03-07", version]]), o), o)
    return route.fulfill({ status: 200, headers, contentType: "image/svg+xml", body })
  })
  await page.goto(base)
  const status = page.locator("#status"),
    image = page.locator("#card")
  const ready = async () => page.getByText("Al día", { exact: true }).waitFor()
  assert.equal(await image.isVisible(), false)
  assert.equal(requests, 0)
  assert.equal(await page.locator("html").getAttribute("lang"), "es")
  assert.equal(await page.locator("select[name=theme] option").count(), 170)
  await page.getByLabel("Usuario de GitHub").fill("ana")
  await ready()
  assert.equal(await page.locator("#code").inputValue(), `![Racha de ana](${base}/?user=ana)`)
  assert.ok(await image.isVisible())
  if (process.env.CAPTURAS)
    await page.screenshot({ path: `${process.env.CAPTURAS}/escritorio.png`, fullPage: true })
  const first = await image.getAttribute("src")
  const reload = async () => {
    const req = page.waitForResponse((r) => r.url().startsWith(`${base}/?`))
    await page.locator("#refresh").click()
    await req
  }
  await reload()
  await ready()
  assert.equal(received, '"1"')
  assert.equal(await image.getAttribute("src"), first)
  version = 3
  await reload()
  await ready()
  assert.notEqual(await image.getAttribute("src"), first)
  await page.locator("select[name=theme]").selectOption("papel")
  await page.waitForFunction(() =>
    document.querySelector<HTMLTextAreaElement>("#code")?.value.includes("theme=papel"),
  )
  await page.locator("#format").selectOption("HTML")
  assert.match(await page.locator("#code").inputValue(), /&amp;theme=papel/)
  const good = await image.getAttribute("src")
  await page.setViewportSize({ width: 375, height: 815 })
  for (const name of ["Colores y diseño", "Calendario y fechas"])
    await page.getByText(name, { exact: true }).click()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  if (process.env.CAPTURAS)
    await page.screenshot({ path: `${process.env.CAPTURAS}/movil.png`, fullPage: true })
  mode = 503
  await reload()
  await page.getByText(/Se conserva/).waitFor()
  assert.equal(await image.getAttribute("src"), good)
  await page.context().setOffline(true)
  await page.getByText(/Sin conexión/).waitFor()
  mode = 200
  await page.context().setOffline(false)
  await ready()
  mode = 429
  await reload()
  await page.getByText(/Reintento en 60/).waitFor()
  const before = requests
  await page.locator("#refresh").click()
  assert.equal(requests, before)
  assert.match(await status.innerText(), /Límite/)
  await page.getByRole("button", { name: "Restablecer" }).click()
  await page.getByText("Sin consulta activa").waitFor()
  assert.ok(await image.isHidden())
  assert.deepEqual(errors, [])
})
