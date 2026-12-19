import assert from "node:assert/strict"
import { once } from "node:events"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import { chromium } from "playwright"
import { server } from "../scripts/serve.ts"
import { handler } from "../src/http.ts"
import { layoutIds, parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import { calculate } from "../src/streak.ts"
import { clock, listen, mock } from "./fixture.ts"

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
  assert.equal(await page.locator("select[name=theme] option").count(), 454)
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
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).colorScheme), "dark")
  assert.equal(await page.locator("#dark").getAttribute("aria-pressed"), "true")
  await page.locator("#dark").click()
  assert.doesNotMatch((await page.locator("#stage").getAttribute("class")) ?? "", /night/)
  await page.locator("#dark").click()
  assert.match((await page.locator("#stage").getAttribute("class")) ?? "", /night/)
  await page.locator("#expand").click()
  assert.equal(await page.locator("#large").getAttribute("src"), await image.getAttribute("src"))
  await page.keyboard.press("Escape")
  const download = page.waitForEvent("download")
  await page.locator("#save").click()
  assert.equal((await download).suggestedFilename(), "contribuciones-ana.svg")
  assert.equal(await page.locator("#png").getAttribute("href"), `${base}/?user=ana&type=png`)
  await page.locator("#browse").click()
  assert.equal(await page.locator("#choices button").count(), 454)
  await page.locator("#source").selectOption("degradado")
  assert.equal(await page.locator("#choices button").count(), 158)
  await page.locator("#search").fill("Ópalo_aurora")
  assert.equal(await page.locator("#choices button").textContent(), "Ópalo Aurora")
  await page.locator("#search").fill("sin_resultados")
  assert.equal(await page.locator("#count").textContent(), "Sin resultados")
  await page.locator("#search").fill("stats_tokyonight")
  await page.locator("#choices button").click()
  const hasOption = async (value: string) =>
    page.waitForFunction(
      (v) => document.querySelector<HTMLTextAreaElement>("#code")?.value.includes(v),
      value,
    )
  await hasOption("theme=iris-prisma")
  assert.equal(await page.locator("input[name=layout]").count(), layoutIds.length)
  for (const name of layoutIds.slice(1)) {
    await page.locator(`[name=layout][value=${name}]`).check()
    await hasOption(`layout=${name}`)
    assert.equal(
      await page.locator("#layout-tip").innerText(),
      await page.locator("input[name=layout]:checked").getAttribute("data-tip"),
    )
    assert.equal(
      await image.evaluate((node) => (node as HTMLImageElement).naturalHeight),
      name === "compacta" ? 112 : 195,
    )
  }
  await page.locator("[name=layout][value=compacta]").check()
  await hasOption("layout=compacta")
  await page.locator("#format").getByText("URL", { exact: true }).click()
  assert.match(await page.locator("#code").inputValue(), /^http:.*layout=compacta/)
  await page.locator("#browse").click()
  await page.locator("#source").selectOption("claro")
  await page.locator("#search").fill("papel")
  await page.locator("#choices button[value=papel]").click()
  await page.waitForFunction(() =>
    document.querySelector<HTMLTextAreaElement>("#code")?.value.includes("theme=papel"),
  )
  await page.getByRole("button", { name: "HTML" }).click()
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
  mode = 200
  for (const [locale, key] of [
    ["zh", "zh-hans"],
    ["sr", "sr-cyrl"],
    ["mal", "ml"],
    ["zh_Hant_TW", "zh-hant"],
  ]) {
    await page.goto(`${base}/generador?user=ana&locale=${locale}`)
    await ready()
    assert.equal(await page.locator("select[name=locale]").inputValue(), key)
    await hasOption(`locale=${key}`)
  }
  await page.goto(`${base}/generador?user=ana&theme=STATS_DRACULA&layout=compacta&locale=es`)
  await ready()
  assert.equal(
    await page.locator("#code").inputValue(),
    `![Racha de ana](${base}/?user=ana&layout=compacta&theme=violeta-grafito)`,
  )
  assert.equal(await page.locator("#theme-name").textContent(), "Violeta Grafito")
  await page.getByRole("button", { name: "Tema Órbita" }).click()
  await hasOption("layout=compacta)")
  await page.getByText("Semanal", { exact: true }).click()
  await hasOption("mode=weekly")
  assert.equal(await page.locator("[name=exclude_days]").isDisabled(), true)
  await page.getByText("Colores y diseño", { exact: true }).click()
  const title = page.locator("input[name=current_label]")
  await title.fill("La mejor racha")
  await hasOption("current_label=La+mejor+racha")
  const readCard = async () => {
    const file = page.waitForEvent("download")
    await page.locator("#save").click()
    return readFile(await (await file).path(), "utf8")
  }
  assert.match(await readCard(), />La mejor racha<\/text>/)
  const color = page.locator("#currStreakLabel")
  const previous = await page.locator("#code").inputValue()
  const total = requests
  await color.fill("La mejor racha")
  await page.waitForTimeout(500)
  assert.equal(await color.getAttribute("aria-invalid"), "true")
  assert.match(await page.locator("#hint-currStreakLabel").innerText(), /Usa un color/)
  assert.equal(await page.locator("#code").inputValue(), previous)
  assert.equal(requests, total)
  await page.locator('input[data-picker="currStreakLabel"]').fill("#faa277")
  await hasOption("currStreakLabel=%23faa277")
  assert.match(await readCard(), /fill="#faa277"[^>]*>La mejor racha/)
  await page.locator("input[name=card_width]").fill("35")
  assert.match(await page.locator("#hint-card_width").innerText(), /300/)
  await page.locator("input[name=card_width]").fill("500")
  await hasOption("card_width=500")
  await page.locator("[name=disable_animations]").check()
  await hasOption("disable_animations=true")
  assert.doesNotMatch(await readCard(), /@keyframes|<animate/)
  await page.locator("[name=disable_animations]").uncheck()
  await hasOption("card_width=500")
  assert.match(await readCard(), /@keyframes/)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await hasOption("disable_animations=true")
  assert.equal(await page.locator("[name=disable_animations]").isChecked(), true)
  assert.doesNotMatch(await readCard(), /@keyframes/)
  assert.deepEqual(errors, [])
})
test("Todos los SVG cambian de fotograma en el navegador y respetan la reducción de movimiento", async (t) => {
  const api = await listen(
    handler({ clock, token: "privado", transport: mock({ "2026-03-07": 5, "2026-03-06": 2 }) }),
  )
  t.after(api.close)
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 1000, height: 195 * Math.ceil(layoutIds.length / 2) },
    reducedMotion: "no-preference",
  })
  const images = (paused: boolean) =>
    layoutIds
      .map(
        (layout) =>
          `<img alt="${layout}" src="${api.base}/?user=ana&layout=${layout}${paused ? "&disable_animations=true" : ""}">`,
      )
      .join("")
  await page.route(`${api.base}/visor*`, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: `<body style="margin:0;display:grid;grid-template-columns:495px 495px;grid-auto-rows:195px">${images(r.request().url().endsWith("quieto"))}</body>`,
    }),
  )
  const show = async (mode: string) => {
    await page.goto(`${api.base}/visor-${mode}`)
    await page.evaluate(() => Promise.all(Array.from(document.images, (image) => image.decode())))
  }
  const frames = async () =>
    Promise.all(
      layoutIds.map((_, i) =>
        page.screenshot({
          clip: { x: (i % 2) * 495, y: Math.floor(i / 2) * 195 + 40, width: 495, height: 150 },
        }),
      ),
    )
  await show("activo")
  const first = await frames()
  await page.waitForTimeout(540)
  const second = await frames()
  await page.waitForTimeout(350)
  const third = await frames()
  for (const [index, name] of layoutIds.entries()) {
    assert.ok(!first[index].equals(second[index]) || !first[index].equals(third[index]), name)
  }
  await show("quieto")
  await page.waitForTimeout(200)
  const paused = await page.screenshot()
  await page.waitForTimeout(550)
  assert.ok(paused.equals(await page.screenshot()), "Las tarjetas deben permanecer estáticas")
  await page.goto(`${api.base}/?user=ana&layout=anillo`)
  await page.waitForFunction(() => document.getAnimations().length > 0, null, { timeout: 5000 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.waitForFunction(() => document.getAnimations().length === 0, null, { timeout: 5000 })
})
