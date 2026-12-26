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
    if (received === headers.ETag) return route.fulfill({ status: 304, headers: { ETag: headers.ETag } })
    const body = render(calculate(new Map([["2026-03-07", version]]), o), o)
    return route.fulfill({ status: 200, headers, contentType: "image/svg+xml", body })
  })
  await page.goto(base)
  await page.getByRole("link", { name: "Crear mi tarjeta" }).click()
  await page.waitForURL(base + "/generador")
  const status = page.locator("#status"),
    image = page.locator("#card")
  const ready = async () => page.getByText("Al día", { exact: true }).waitFor()
  assert.equal(await image.isVisible(), false)
  assert.equal(requests, 0)
  assert.equal(await page.locator("html").getAttribute("lang"), "es")
  assert.equal(await page.locator("select[name=theme] option").count(), 534)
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
  assert.equal(await page.locator("#choices button").count(), 534)
  await page.locator("#source").selectOption("degradado")
  assert.equal(await page.locator("#choices button").count(), 186)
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
    const choice = page.locator(`[name=layout][value=${name}]`)
    const group = await choice.locator("..").getAttribute("data-group")
    if (!(await choice.isVisible())) await page.locator(`#groups button[value=${group}]`).click()
    await choice.check()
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
  await page.locator("#groups button[value=clasicos]").click()
  await page.locator("[name=layout][value=mosaico]").check()
  await hasOption("layout=mosaico&theme=iris-prisma")
  await page.locator("#sample-theme").click()
  await hasOption("layout=mosaico&theme=glaciar-carbon")
  assert.equal(await page.locator("#sample-theme").isDisabled(), true)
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
  await status.filter({ hasText: /Se conserva/ }).waitFor()
  assert.equal(await image.getAttribute("src"), good)
  await page.context().setOffline(true)
  await status.filter({ hasText: /Sin conexión/ }).waitFor()
  mode = 200
  await page.context().setOffline(false)
  await ready()
  mode = 429
  await reload()
  await status.filter({ hasText: /Reintento en 60/ }).waitFor()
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
  await page.locator("#browse").click()
  await page.locator("#search").fill("Órbita")
  await page.locator('#choices button[value="orbita"]').click()
  await hasOption("layout=compacta&theme=orbita)")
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
  // Las dos series de 65 imágenes superarían juntas la cuota de 120 por minuto.
  const instance = () =>
    listen(handler({ clock, token: "privado", transport: mock({ "2026-03-07": 5, "2026-03-06": 2 }) }))
  const api = await instance()
  const stationary = await instance()
  t.after(api.close)
  t.after(stationary.close)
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
          `<img alt="${layout}" src="${paused ? stationary.base : api.base}/?user=ana&layout=${layout}${paused ? "&disable_animations=true" : ""}">`,
      )
      .join("")
  await page.route("**/visor-*", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: `<body style="margin:0;display:grid;grid-template-columns:495px 495px;grid-auto-rows:195px">${images(r.request().url().endsWith("quieto"))}</body>`,
    }),
  )
  const show = async (mode: string) => {
    await page.goto(`${mode === "quieto" ? stationary.base : api.base}/visor-${mode}`)
    await page.evaluate(() =>
      Promise.all(
        Array.from(document.images, async (image) => {
          if (!image.naturalWidth) throw new Error("No se cargó " + image.src)
          await image.decode()
        }),
      ),
    )
  }
  // Un único fotograma para todas las tarjetas evita que la captura secuencial coincida con un ciclo completo.
  const frames = async () => {
    const png = (await page.screenshot()).toString("base64")
    const clips = await page.evaluate(async (data) => {
      const img = new Image()
      img.src = "data:image/png;base64," + data
      await img.decode()
      const canvas = document.createElement("canvas")
      canvas.width = 495
      canvas.height = 195
      const ctx = canvas.getContext("2d")
      if (!ctx) throw new Error()
      return Array.from(document.images, (_, i) => {
        ctx.drawImage(img, (i % 2) * 495, Math.floor(i / 2) * 195, 495, 195, 0, 0, 495, 195)
        return canvas.toDataURL()
      })
    }, png)
    return clips.map((clip) => Buffer.from(clip))
  }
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
test("Estudio anual, configuración local, versión y estado del servicio en móvil", async (t) => {
  const app = await server()
  app.listen(0, "127.0.0.1")
  await once(app, "listening")
  t.after(() => {
    app.close()
    app.closeAllConnections()
  })
  const addr = app.address()
  if (typeof addr === "string" || !addr) throw new Error()
  const base = `http://127.0.0.1:${addr.port}`
  const api = await listen(
    handler({
      clock,
      token: "privado",
      transport: mock({ "2024-02-29": 10, "2026-03-08": 5 }, 2023),
      monitorTransport: async () => Response.json({ artifacts: [] }),
      releaseTransport: async () =>
        Response.json([{ tag_name: "v1.0.0", draft: false, prerelease: false, published_at: "2026-01-01" }]),
    }),
  )
  t.after(api.close)
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 375, height: 835 } })
  page.setDefaultTimeout(7500)
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => {
    if (m.text().includes("Content Security Policy")) errors.push(m.text())
  })
  await page.route(`${base}/**`, async (route) => {
    const url = new URL(route.request().url())
    if ((url.pathname === "/" && url.searchParams.has("user")) || url.pathname.startsWith("/api/")) {
      const response = await route.fetch({ url: api.base + url.pathname + url.search })
      return route.fulfill({ response })
    }
    return route.continue()
  })
  const ready = async () => page.getByText("Al día", { exact: true }).waitFor()
  const has = async (value: string) =>
    page.waitForFunction(
      (v) => document.querySelector<HTMLTextAreaElement>("#code")?.value.includes(v),
      value,
    )
  await page.goto(`${base}/generador?user=ana&layout=calendario&year=2024`)
  await ready()
  await has("year=2024")
  assert.ok(await page.locator("#report").isVisible())
  assert.match(await page.locator("#facts").innerText(), /365/)
  await page.locator("#report summary").click()
  assert.equal(await page.locator("#rhythm-data tr").count(), 7)
  await page.locator("#rhythm-key").selectOption("total")
  assert.equal(await page.locator("#rhythm-data tr").nth(3).locator("td").first().innerText(), "10")
  const tableDownload = page.waitForEvent("download")
  await page.locator("#rhythm-csv").click()
  assert.match(await readFile(await (await tableDownload).path(), "utf8"), /Jueves;52;1;10;/)
  await page.locator("#report summary").click()
  await page.locator("#day-index").fill("59")
  await page.locator("#open-month").click()
  assert.equal(await page.locator("#month-grid button").count(), 29)
  await page.keyboard.press("ArrowRight")
  assert.match(await page.locator("#month-name").innerText(), /marzo/i)
  await page.locator("#month-best").click()
  assert.equal(await page.locator("#day-index").inputValue(), "59")
  await page.keyboard.press("Escape")
  assert.match(await page.locator("#day-text").innerText(), /29 de febrero.*10 aportes/)
  await page.locator(".embed-editor summary").click()
  await page.locator("#embed-alt").fill("Año de actividad ✨")
  await page.locator("#embed-profile").check()
  await page.locator("#embed-align").selectOption("center")
  await page.locator("#embed-width").selectOption("75%")
  const fragment = await page.locator("#code").inputValue()
  const profileUrl = new URL(fragment.match(/<a href="([^"]+)">/)?.[1] ?? "")
  assert.equal(profileUrl.origin, "https://github.com")
  assert.equal(profileUrl.pathname, "/ana")
  await page.locator("#readme-open").click()
  await page.locator("#draft").fill("# Hola **mundo**\n\n{{tarjeta}}\n\n<script>alert(1)</script>")
  await page.locator("#paper strong").waitFor()
  assert.equal(await page.locator("#paper script").count(), 0)
  assert.equal(await page.locator("#paper img").count(), 1)
  assert.equal(await page.locator("#paper img").getAttribute("alt"), "Año de actividad ✨")
  await page.locator("#chapter").selectOption("projects")
  await page.locator("#chapter-add").click()
  await page.locator("#paper table").waitFor()
  await page.locator("#review-profile").click()
  await page.getByText("Publicación desactivada en este dominio. Puedes descargar el README.").waitFor()
  await page.route("**/api/studio/session", (route) =>
    route.fulfill({ json: { enabled: true, user: "ana" } }),
  )
  const operations: string[] = []
  await page.route("**/api/studio/readme", (route) => {
    const data = route.request().postDataJSON()
    operations.push(data.operation)
    return route.fulfill({
      json:
        data.operation === "read" ? { content: "<b>Anterior</b>", revision: "1".repeat(40) } : { number: 7 },
    })
  })
  await page.locator("#review-profile").click()
  await page.locator("#doc-diff").waitFor()
  assert.match(await page.locator("#doc-diff").innerText(), /− <b>Anterior/)
  assert.equal(await page.locator("#doc-diff b").count(), 0)
  await page.locator("#propose-doc").click()
  await page.locator('#doc-note a[href="https://github.com/ana/ana/pull/7"]').waitFor()
  assert.deepEqual(operations, ["read", "propose"])
  await page.unroute("**/api/studio/session")
  await page.unroute("**/api/studio/readme")
  const doc = page.waitForEvent("download")
  await page.locator("#download-doc").click()
  assert.ok((await readFile(await (await doc).path(), "utf8")).includes(fragment))
  await page.keyboard.press("Escape")
  await page.getByText("Guardar y recuperar", { exact: true }).click()
  await page.locator("#preset").fill("Mi calendario")
  await page.locator("#store").click()
  await page.locator("#recover").click()
  await ready()
  await page.getByText("Guardar y recuperar", { exact: true }).click()
  await page.locator("#proyectos > summary").click()
  await page.locator("#project-name:enabled").fill("Pruebas")
  await page.locator("#project-save").click()
  await page.getByText("Versión guardada en este dispositivo.").waitFor()
  await page.locator("#project-name").fill("Segunda")
  await page.locator("#project-save").click()
  assert.equal(await page.locator("#project-list option").count(), 2)
  await page.locator("#project-list").selectOption("1")
  page.once("dialog", (dialog) => dialog.accept())
  await page.locator("#project-open").click()
  await page.getByText("Versión abierta.").waitFor()
  assert.equal(await page.locator("#project-name").inputValue(), "Pruebas")
  page.once("dialog", (dialog) => dialog.accept())
  await page.locator("#project-share").click()
  await page.locator("#project-address").waitFor()
  const sharedProject = await page.locator("#project-address").inputValue()
  assert.match(sharedProject, /#proyecto=[a-zA-Z0-9_-]+$/)
  await page.locator("#cloud > summary").click()
  await page.getByText(/El acceso opcional a GitHub está desactivado/).waitFor()
  await page.locator("#proyectos > summary").click()
  await page.locator("#analysis > summary").click()
  await page.locator("#monthly_goal").fill("5")
  await page.locator("#active_goal").fill("1")
  await page.locator("#peer").fill("luz")
  await page.locator("#analyze").click()
  await page.getByText("@luz · Nivel", { exact: false }).waitFor()
  assert.equal(await page.locator("#charts tbody tr").count(), 8)
  const stories = page.locator(".story-links").first()
  await stories.locator("summary").click()
  assert.equal(await stories.locator("a").count(), 10)
  for (const ext of ["CSV", "JSON"]) {
    const file = page.waitForEvent("download")
    await stories.getByText("Historial " + ext).click()
    const content = await readFile(await (await file).path(), "utf8")
    assert.match(content, /2024-02-29/)
    assert.match(content, /2026-03-08/)
  }
  await stories.locator("summary").click()
  const explorer = page.locator("#charts .history-view").first()
  await explorer.locator("summary").click()
  await explorer.locator("img").waitFor()
  await explorer.locator("select").first().selectOption({ label: "Anillos" })
  assert.match((await explorer.locator("a").first().getAttribute("href")) ?? "", /archive=anillos/)
  await explorer.locator("select").first().selectOption({ label: "Galaxia" })
  if (await explorer.locator("canvas").isVisible()) {
    const cursor = explorer.locator("input[type=range]")
    assert.equal(await cursor.inputValue(), await cursor.getAttribute("max"))
    await explorer.locator("canvas").press("ArrowLeft")
    await explorer.getByText("Reproducir", { exact: true }).click()
    await explorer.getByText("Pausar", { exact: true }).click()
  } else await explorer.getByText(/WebGL no está disponible/).waitFor()
  await explorer.locator("summary").click()
  await page.getByText("Meta del equipo", { exact: false }).waitFor()
  assert.equal(await page.locator("#charts a[href*='award=']").count(), 14)
  assert.equal(await page.locator("#charts").getByText("Informe personal", { exact: true }).count(), 2)
  await page.locator("#charts summary").filter({ hasText: "Comparación trimestral" }).first().click()
  assert.match(await page.locator("#charts details[open]").first().innerText(), /diferencia diaria/)
  assert.equal(await page.locator(".distribution progress").count(), 8)
  assert.equal(await page.locator(".challenge.awarded").count(), 4)
  assert.equal(await page.locator(".challenge progress").count(), 6)
  await page.locator("#analysis > summary").click()
  await page.locator("#releases").click()
  await page.getByText("v1.0.0 · 2026-01-01").waitFor()
  await page.locator("#find-release").fill("v3.1.0")
  assert.equal(await page.locator("#published > li:visible").count(), 1)
  await page.locator("#published > li:visible summary").click()
  assert.match(await page.locator("#published > li:visible details").innerText(), /borrador/)
  await page.locator("#find-release").fill("")
  await page.keyboard.press("Escape")
  await page.locator("#favorite").click()
  await page.locator("#browse").click()
  await page.locator("#source").selectOption("favoritos")
  assert.equal(await page.locator("#choices button").count(), 1)
  await page.keyboard.press("Escape")
  await page.locator("#profile").click()
  await page.locator("#compare").click()
  await page.locator("[name=layout][value=objetivos]").check()
  await has("layout=objetivos")
  assert.ok(await page.locator("#pinned img").isVisible())
  await page.locator("#pin-next").click()
  await page.locator("#next-layout").click()
  await page.locator("#pin-next:enabled").click()
  assert.equal(await page.locator("#pinned img").count(), 3)
  assert.ok(await page.locator("#pin-next").isDisabled())
  await page
    .locator("#pinned img")
    .evaluateAll(async (images) => Promise.all(images.map((i) => (i as HTMLImageElement).decode())))
  await page
    .locator("#pinned figure")
    .nth(1)
    .getByRole("button", { name: /Editar/ })
    .click()
  await has("layout=objetivos")
  await page
    .locator("#pinned figure")
    .first()
    .getByRole("button", { name: /Quitar/ })
    .click()
  assert.equal(await page.locator("#pinned img").count(), 2)
  await page.locator("[name=goal]").fill("80")
  await has("goal=80")
  await page.locator("#undo").click()
  await ready()
  assert.equal(await page.locator("[name=goal]").inputValue(), "")
  await page.locator("#redo").click()
  await has("goal=80")
  await page.locator("#compare").click()
  await page.locator("#art > summary").click()
  for (const [k, v] of [
    ["font", "jakarta"],
    ["style", "glass"],
    ["animation", "neon"],
    ["animation_speed", "2"],
  ])
    await page.locator(`[name=${k}]`).selectOption(v)
  await has("animation_speed=2")
  await page.locator("#motion-track > summary").click()
  await page.locator("#track-new").click()
  await has("keyframes=")
  assert.ok(await page.locator("#motion-track").evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
  await page.locator("#track-play").click()
  await page.getByRole("button", { name: "Pausar", exact: true }).click()
  await page.locator("#track-cursor").fill("25")
  await page.locator("#track-add").click()
  assert.equal(await page.locator("#track-points button").count(), 4)
  await page.locator("#track-1").fill("7")
  await has("25%2C7")
  await page.locator("#track-delete").click()
  assert.equal(await page.locator("#track-points button").count(), 3)
  await page.locator("#track-clear").click()
  await ready()
  assert.equal(await page.locator("#track-data").inputValue(), "")
  await page.locator("#motion-track > summary").click()
  await page.locator("#arrange summary").click()
  await page.getByRole("button", { name: "Bajar Total" }).click()
  await has("order=102")
  await page.locator("[name=total_icon]").selectOption("sol")
  await has("total_icon=sol")
  await page.getByText("Colores y diseño", { exact: true }).click()
  await page.locator("#seed-base").selectOption("light")
  await page.locator("#palette-lab summary").click()
  await page.locator("#inspiration:enabled").setInputFiles("tests/web-1280.png")
  await page.locator("#pigments button").first().click()
  await page.locator("#vision").selectOption("d")
  await page.locator("#simulation").waitFor()
  await page.locator("#suggest").click()
  assert.equal(await page.locator("#alternatives img").count(), 3)
  await page.locator("#keep-palette").click()
  await page.locator("#favorites-lab button").first().waitFor()
  await page.locator("#read-palette").setInputFiles({
    name: "paleta.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":1,"tones":["url(x)"]}'),
  })
  await page.getByText("Paleta no válida. Se conserva la anterior.").waitFor()
  await page.locator("#palette-lab summary").click()
  await page.locator("#make-colors").click()
  await has("background=32%2C%23")
  assert.match(await page.locator("#contrast").innerText(), /Alcanza/)
  await page.locator("#undo").click()
  assert.equal(await page.locator("#background").inputValue(), "")
  await page.locator("#gradient").click()
  await has("background=35%2C%23131313")
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await page.locator("#adaptive").check()
  await has("<picture>")
  await has("theme=positivo")
  await page.getByText("Guardar y recuperar", { exact: true }).click()
  const download = page.waitForEvent("download")
  await page.locator("#export").click()
  const stored = await readFile(await (await download).path())
  assert.equal(JSON.parse(stored.toString()).options.order, "102")
  await page.locator("#shuffle").click()
  await page
    .locator("#file")
    .setInputFiles({ name: "ajustes.json", mimeType: "application/json", buffer: stored })
  await page.getByText(/Ajustes cargados/).waitFor()
  await has("goal=80")
  await has("total_icon=sol")
  await page.locator("#file").setInputFiles({
    name: "error.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":1,"options":{"token":"error"}}'),
  })
  await page.getByText(/Archivo de ajustes inválido/).waitFor()
  await has("goal=80")
  page.once("dialog", (dialog) => dialog.accept())
  await page.goto(sharedProject)
  await page.getByText("Versión abierta.").waitFor()
  assert.match(await page.locator("#draft").inputValue(), /Proyectos destacados/)
  await page.goto(`${base}/generador?user=ana&layout=ciudad`)
  await ready()
  await page.locator("[name=rotation]").fill("127")
  await has("rotation=127")
  const paper = page.waitForEvent("download")
  await page.locator("#pdf").click()
  const pdf = await readFile(await (await paper).path())
  assert.equal(pdf.subarray(0, 8).toString(), "%PDF-1.4")
  for (const kind of ["gif", "webp"]) {
    const exporting = page.waitForEvent("download", { timeout: 20000 })
    await page.locator(`#${kind}`).click()
    const data = await readFile(await (await exporting).path())
    assert.equal(
      kind === "gif" ? data.subarray(0, 3).toString() : data.subarray(8, 12).toString(),
      kind === "gif" ? "GIF" : "WEBP",
    )
  }
  await page.goto(`${base}/generador?user=ana&layout=calendario&from=2024-02-27&to=2024-03-01`)
  await has("to=2024-03-01")
  assert.equal(await page.locator("[name=period]").inputValue(), "custom")
  await page.locator("#report summary").click()
  assert.match(await page.locator("#more-facts").innerText(), /Por día activo/)
  await page.goto(`${base}/generador?user=ana&layout=libre#constructor`)
  await page.locator("#scene").waitFor()
  await page.locator("#blank").click()
  await page.locator("#pieces button[value=texto]").click()
  await page.locator("#variable").selectOption("username")
  assert.equal(await page.locator("#caption").inputValue(), "{{username}}")
  await page.locator("#builder details summary").filter({ hasText: "Componentes y vista previa" }).click()
  await page.locator("#part-save").click()
  await page.locator("#part-add").click()
  assert.equal(await page.locator("#handles rect").count(), 2)
  await page.locator("#remove-block").click()
  await page.locator("#handles").press("Alt+ArrowRight")
  assert.equal(await page.locator("#bx").inputValue(), "1.25")
  await page.locator("#handles").press("Alt+ArrowLeft")
  await page.locator("#builder details summary").filter({ hasText: "Componentes y vista previa" }).click()
  await page.locator("#caption").fill("Mi perfil ✨")
  await page.locator("#move").selectOption("brillo")
  await page.locator("#handles").press("ArrowRight")
  const state = async () => JSON.parse(await page.locator("#composition").inputValue())
  await has("blocks=")
  assert.deepEqual(await state(), [["texto", 1, 0, 9, 2, "", "brillo", "Mi perfil ✨"]])
  await page.locator("#step-back").click()
  assert.equal((await state())[0][1], 0)
  await page.locator("#step-next").click()
  assert.equal((await state())[0][1], 1)
  await page.locator("#duplicate").click()
  assert.equal((await state()).length, 2)
  await page.locator("#visibility").click()
  assert.equal(await page.locator("#handles rect").count(), 1)
  await page.locator("#visibility").click()
  await page.locator("#lock").click()
  assert.ok(await page.locator("#bx").isDisabled())
  await page.locator("#lock").click()
  await page.locator("#zoom-in").click()
  assert.equal(await page.locator("#zoom-reset").innerText(), "150 %")
  await page.locator("#zoom-reset").click()
  await page.locator("#remove-block").click()
  await page.locator("#handles").scrollIntoViewIfNeeded()
  const bounds = await page.locator("#handles rect").boundingBox()
  assert.ok(bounds)
  const x = bounds.x + 5,
    y = bounds.y + 5
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 54, y + 29, { steps: 4 })
  await page.mouse.up()
  assert.ok((await state())[0][1] > 1)
  assert.ok((await state())[0][2] > 0)
  await page.locator("#pieces button[value=icono]").click()
  await page.locator("#symbol").selectOption("luna")
  await page.locator("#lower").click()
  assert.equal((await state())[0][7], "luna")
  await page.locator("#remove-block").click()
  assert.equal((await state()).length, 1)
  assert.ok(await page.locator("#builder").evaluate((d) => d.scrollWidth <= d.clientWidth + 1))
  await page.locator("#builder .build-end button").click()
  await has(encodeURIComponent("✨"))
  const design = await state()
  const original = new URL((await page.locator("#open").getAttribute("href")) ?? "", base)
  assert.deepEqual(JSON.parse(original.searchParams.get("blocks") ?? ""), design)
  await page.getByText("Guardar y recuperar", { exact: true }).click()
  const complete = page.waitForEvent("download")
  await page.locator("#export-project").click()
  const projectFile = await readFile(await (await complete).path())
  const project = JSON.parse(projectFile.toString())
  await page.locator("#file").setInputFiles({
    name: "extra.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ ...project, externo: true })),
  })
  await page.getByText(/Archivo de ajustes inválido/).waitFor()
  assert.equal(project.version, 2)
  assert.ok(project.frames.length > 1 && project.components.length === 1)
  await page
    .locator("#file")
    .setInputFiles({ name: "proyecto.json", mimeType: "application/json", buffer: projectFile })
  await page.getByText(/Ajustes cargados/).waitFor()
  assert.deepEqual(await state(), design)
  const saved = page.waitForEvent("download")
  await page.locator("#export").click()
  const buffer = await readFile(await (await saved).path())
  assert.deepEqual(JSON.parse(JSON.parse(buffer.toString()).options.blocks), design)
  await page.locator("form button[type=reset]").click()
  await page.getByText("Sin consulta activa", { exact: true }).waitFor()
  assert.equal(await page.locator("#composition").inputValue(), "")
  assert.equal(await page.locator("#code").inputValue(), "")
  await page.locator("#file").setInputFiles({ name: "libre.json", mimeType: "application/json", buffer })
  await page.getByText(/Ajustes cargados/).waitFor()
  await has(encodeURIComponent("✨"))
  assert.deepEqual(await state(), design)
  await page.goto(`${base}/generador${original.search}#constructor`)
  await page.locator("#scene").waitFor()
  assert.deepEqual(await state(), design)
  assert.equal(await page.locator("#caption").inputValue(), "Mi perfil ✨")
  await page.goto(`${base}/generador?user=ana`)
  await page.locator("#open-year").click()
  await page.locator("#timeline summary").click()
  await page.locator("#years button").filter({ hasText: "2024" }).click()
  assert.equal(await page.locator("#years progress").count(), 4)
  await page.locator("#recap-format").selectOption("social")
  await page.locator("#recap-png").waitFor()
  assert.match(await page.locator("#recap-code").inputValue(), /year=2024&wrapped=social/)
  await page.locator("#recap-img").evaluate((e) => (e as HTMLImageElement).decode())
  assert.equal(await page.locator("#recap-img").evaluate((e) => (e as HTMLImageElement).naturalHeight), 1920)
  await page.keyboard.press("Escape")
  await page.locator("#discover").click()
  await page.locator("#collection article").first().waitFor()
  for (const name of ["Papel", "Luz"]) {
    await page.locator("#collections").selectOption(name)
    assert.equal(await page.locator("#collection article").count(), 3)
    await page.locator("#collection .pick").first().click()
  }
  assert.equal(await page.locator("#gallery-pinned article").count(), 2)
  await page
    .locator("#gallery-pinned img")
    .first()
    .evaluate((e: HTMLImageElement) => e.decode())
  await page.locator("#collection .pick").last().click()
  await page.locator("#collection .pick").nth(1).click()
  assert.equal(await page.locator("#gallery-pinned article").count(), 4)
  await page.locator("#collections").selectOption("Cosmos")
  await page.locator("#collection .pick").first().click()
  assert.match(await page.locator("#catalogue-status").innerText(), /Ya hay cuatro/)
  await page.locator("#compare-picks").click()
  await page.locator("#gallery-pinned .link").first().click()
  assert.equal(await page.locator("#gallery-pinned article").count(), 3)
  assert.ok(await page.locator("#community").evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
  await page.locator("#my-shelves > summary").click()
  await page.locator("#shelf-name").fill("Selección")
  await page.locator("#shelf-new").click()
  await page.locator("#shelf-add").click()
  await page.locator("#shelf-show").click()
  assert.equal(await page.locator("#collection article").count(), 3)
  await page.locator("#shelf-name").fill("Colección móvil")
  await page.locator("#shelf-rename").click()
  await page.locator("#collection .shelf-remove").first().click()
  assert.equal(await page.locator("#collection article").count(), 2)
  assert.ok(await page.locator("#community").evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
  const exported = page.waitForEvent("download")
  await page.locator("#shelf-export").click()
  const backup = await readFile(await (await exported).path())
  assert.equal(JSON.parse(backup.toString()).folders[0].name, "Colección móvil")
  page.once("dialog", (d) => d.accept())
  await page.locator("#shelf-delete").click()
  page.once("dialog", (d) => d.accept())
  await page
    .locator("#shelf-file")
    .setInputFiles({ name: "copia.json", mimeType: "application/json", buffer: backup })
  await page.getByText("Biblioteca recuperada.", { exact: true }).waitFor()
  await page.route("**/api/studio/session", (r) => r.fulfill({ json: { enabled: true, user: "ana" } }))
  const revisions: (string | null)[] = []
  await page.route("**/api/studio/gallery", (r) => {
    const incoming = r.request().postDataJSON()
    if (incoming.operation === "write") revisions.push(incoming.revision)
    return r.fulfill({ json: { content: backup.toString(), revision: "2".repeat(40) } })
  })
  for (const action of ["push", "pull", "push"]) {
    page.once("dialog", (d) => d.accept())
    await page.locator("#shelf-" + action).click()
    await page
      .locator("#shelf-note")
      .filter({ hasText: action === "push" ? "Biblioteca sincronizada" : "Biblioteca recuperada" })
      .waitFor()
  }
  assert.deepEqual(revisions, [null, "2".repeat(40)])
  await page.unroute("**/api/studio/session")
  await page.unroute("**/api/studio/gallery")
  await page.locator("#my-shelves > summary").click()
  await page.locator("#clear-picks").click()
  assert.equal(await page.locator("#side-by-side").isVisible(), false)
  await page.locator("#collections").selectOption("Cosmos")
  await page.locator("#find-preset").fill("estelar")
  assert.equal(await page.locator("#collection article").count(), 1)
  await page.locator("#collection .square").click()
  await page.locator("#collections").selectOption("*")
  await page.locator("#collection img").evaluate((e) => (e as HTMLImageElement).decode())
  assert.equal(
    await page.locator("#collection img").evaluate((e) => (e as HTMLImageElement).naturalWidth),
    495,
  )
  await page.locator("#use-as").fill("@luz")
  await page.locator("#collection .repo").click()
  await has("layout=universo")
  await has("user=luz")
  await page.locator("#discover").click()
  await page.locator("#shared-url").fill("https://externo.invalid/?user=ana")
  await page.locator("#import-url").click()
  await page.getByText("Enlace incompatible.", { exact: false }).waitFor()
  await page.locator("#shared-url").fill(base + "/generador?user=ana&layout=metro")
  await page.locator("#import-url").click()
  await has("layout=metro")
  await has("user=luz")
  await page.goto(`${base}/estado`)
  await page.getByText("API disponible").waitFor()
  // El estado inicia dos lecturas independientes. Verifica ambas antes de cerrar el servidor.
  await page.locator("#probes tr").first().waitFor()
  await page.locator("#studio-status").filter({ hasText: "Integración con GitHub desactivada" }).waitFor()
  assert.deepEqual(errors, [])
})

test("Panel en móvil, componentes, conflictos de sincronización y apertura sin red", async (t) => {
  const app = await server()
  app.listen(0, "127.0.0.1")
  await once(app, "listening")
  t.after(() => {
    app.close()
    app.closeAllConnections()
  })
  const addr = app.address()
  if (typeof addr === "string" || !addr) throw new Error()
  const base = `http://127.0.0.1:${addr.port}`
  const api = await listen(handler({ clock, token: "prueba", transport: mock({ "2026-03-08": 5 }, 2024) }))
  t.after(api.close)
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 375, height: 820 } })
  page.setDefaultTimeout(9500)
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => {
    if (m.text().includes("Content Security Policy")) errors.push(m.text())
  })
  await page.addInitScript(() => {
    Object.defineProperty(window, "showOpenFilePicker", {
      value: async () => [
        {
          getFile: async () => new File([sessionStorage.getItem("test-remote") ?? ""], "panel.json"),
          createWritable: async () => ({
            write: async (value: string) => sessionStorage.setItem("test-remote", value),
            close: async () => {},
            abort: async () => {},
          }),
        },
      ],
    })
  })
  await page.route(base + "/**", async (route) => {
    const url = new URL(route.request().url())
    if ((url.pathname === "/" && url.searchParams.has("user")) || url.pathname.startsWith("/api/"))
      return route.fulfill({ response: await route.fetch({ url: api.base + url.pathname + url.search }) })
    return route.continue()
  })
  await page.goto(base + "/generador?user=ana")
  await page.getByText("Al día", { exact: true }).waitFor()
  assert.equal(await page.locator("#choose-layout option").count(), layoutIds.length)
  await page.locator("#choose-layout").selectOption("metro")
  assert.equal(await page.locator("#layout-name").innerText(), "Metro")
  await page.locator("#choose-layout").selectOption("panorama")
  await page.locator("#previous-layout").click()
  assert.equal(await page.locator("#layout-name").innerText(), "Relieve")
  await page.locator("#next-layout").click()
  assert.equal(await page.locator("#layout-name").innerText(), "Panorama")
  await page.locator("#open-dashboard").click()
  await page.locator("#panel-templates button").nth(1).click()
  await page.locator("#quick-start").click()
  assert.equal(await page.locator("#panels article").count(), 2)
  await page.locator("#board-back").click()
  assert.equal(await page.locator("#panels article").count(), 0)
  await page.locator("#board-forward").click()
  assert.equal(await page.locator("#panels article").count(), 2)
  await page.locator("#board-back").click()
  await page.locator("#panel-templates button").first().click()
  await page.locator("#quick-start").click()
  assert.ok(await page.locator("#board-forward").isDisabled())
  await page.locator("#image-3").waitFor()
  assert.equal(await page.locator("#onboarding").isVisible(), false)
  assert.equal(await page.locator("#panels article").count(), 4)
  assert.match(await page.locator("#board-code").inputValue(), /layout=logros/)
  await page.locator("#single-panel summary").click()
  assert.match(await page.locator("#image-code").inputValue(), /panel[.]svg/)
  const href = await page.locator("#panel-image").getAttribute("href")
  assert.ok(href)
  assert.equal(new URL(href).searchParams.getAll("card").length, 4)
  await page.locator("#single-panel summary").click()
  assert.ok(await page.locator("#dashboard").evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
  await page.locator("#panels article").first().getByText("Guardar", { exact: true }).click()
  await page.locator("#part-use").click()
  assert.equal(await page.locator("#panels article").count(), 5)
  await page.locator("#section-value").fill("Año <actual> ✨")
  await page.locator("#add-heading").click()
  assert.ok(await page.locator("#copy-image").isDisabled())
  await page.locator('[aria-label="Mover antes · 6"]').click()
  assert.match(await page.locator("#board-code").inputValue(), /Año &lt;actual&gt; ✨/)
  await page.locator('[aria-label="Editar · 1"]').click()
  await page.getByText("Al día", { exact: true }).waitFor()
  await page.locator("#add-board").click()
  assert.equal(await page.locator("#panels article").count(), 6)
  await page.locator("#sync-files summary").click()
  await page.evaluate(() =>
    sessionStorage.setItem("test-remote", localStorage.getItem("contributions.panel.v2") ?? ""),
  )
  await page.locator("#link-file").click()
  await page.waitForFunction(() => document.querySelector("#file-state")?.textContent)
  assert.match(await page.locator("#file-state").innerText(), /Vinculado/)
  await page.locator("#board-title").fill("Primera edición")
  await page.locator("#sync-file").click()
  await page.locator("#file-state").filter({ hasText: "Sincronizado" }).waitFor()
  const remote = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("test-remote") ?? "{}").title)
  assert.equal(await remote(), "Primera edición")
  await page.locator("#board-title").fill("Cambio local")
  await page.evaluate(() =>
    sessionStorage.setItem(
      "test-remote",
      (sessionStorage.getItem("test-remote") ?? "").replace("Primera edición", "Cambio remoto"),
    ),
  )
  await page.locator("#sync-file").click()
  await page.getByText("Hay cambios en ambos equipos.", { exact: false }).waitFor()
  assert.equal(await remote(), "Cambio remoto")
  assert.equal(await page.locator("#board-title").inputValue(), "Cambio local")
  await page.locator("#unlink-file").click()
  await page
    .locator("#board-file")
    .setInputFiles({ name: "mal.json", mimeType: "application/json", buffer: Buffer.from("{}") })
  await page.getByText("El archivo no contiene un panel válido.").waitFor()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const cached = await page.evaluate(async () =>
    Promise.all(
      (await caches.keys()).map(async (id) => (await (await caches.open(id)).keys()).map((q) => q.url)),
    ),
  )
  assert.ok(cached.flat().includes(base + "/generador"))
  assert.ok(cached.flat().every((url) => !url.includes("?") && !url.includes("/api/")))
  await page.context().setOffline(true)
  await page.goto(base + "/generador#panel")
  await page.locator("#dashboard").waitFor()
  assert.equal(await page.locator("#board-title").inputValue(), "Cambio local")
  assert.equal(await page.locator("#panels article").count(), 6)
  await page.locator("#panel-usage").filter({ hasText: "Sin conexión" }).waitFor()
  assert.deepEqual(errors, [])
})

test("Portada, guía, búsqueda sin tildes y recuperación de un borrador local", async (t) => {
  const app = await server()
  app.listen(0, "127.0.0.1")
  await once(app, "listening")
  t.after(() => {
    app.close()
    app.closeAllConnections()
  })
  const address = app.address()
  assert.ok(address && typeof address !== "string")
  const base = `http://127.0.0.1:${address.port}`
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 320, height: 790 }, serviceWorkers: "block" })
  page.setDefaultTimeout(5000)
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  await page.route("**/api/v3/versions", (route) => route.fulfill({ json: [] }))
  await page.goto(base)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  for (const [name, layout] of [
    ["Solsticio", "solar"],
    ["Frecuencia", "ecualizador"],
  ]) {
    await page.getByRole("button", { name, exact: true }).click()
    await page.locator(".story img").evaluate((img: HTMLImageElement) => img.decode())
    assert.ok((await page.locator(".showcase a").getAttribute("href"))?.includes("layout=" + layout))
  }
  await page.fill("#try-user", "ana&theme=otro")
  await page.press("#try-user", "Enter")
  assert.equal(await page.locator("#try-user:invalid").count(), 1)
  await page.fill("#try-user", "@alvar3zjos3")
  await page.press("#try-user", "Enter")
  await page.waitForURL(/generador\?user=alvar3zjos3&layout=ecualizador&/)
  await page.goto(base)
  await page.getByRole("link", { name: "Documentación" }).click()
  await page.locator("#tour [data-step=go-settings]").click()
  const search = page.locator("#find-setting")
  await search.fill("titulo de la racha actual")
  await search.press("Enter")
  const title = page.locator("[name=current_label]")
  assert.equal(await title.evaluate((input) => document.activeElement === input), true)
  const custom = "Mi mejor racha 🔥"
  await title.fill(custom)
  assert.ok(await title.evaluate((el) => el.closest("label")?.hasAttribute("data-edited")))
  assert.match(await page.locator("#draft-status").innerText(), /Guardado/)
  await search.fill("desconocido")
  assert.match(await page.locator("#setting-results").innerText(), /No hay ajustes/)
  await search.press("Escape")
  assert.equal(await search.inputValue(), "")
  await page.goto(base + "/generador?theme=nube")
  assert.equal(await title.inputValue(), "")
  await page.locator("#resume-draft").click()
  assert.equal(await title.inputValue(), custom)
  await page.locator("#focus-mode").click()
  assert.equal(await page.locator("#focus-mode").getAttribute("aria-pressed"), "true")
  await page.keyboard.press("Escape")
  await page.locator('#focus-mode[aria-pressed="false"]').waitFor()
  await page.locator("#forget").click()
  await page.reload()
  assert.equal(await page.locator("#resume-draft").isVisible(), false)
  for (const [path, id] of [
    ["/galeria", "community"],
    ["/panel", "dashboard"],
    ["/temas", "gallery"],
    ["/estadisticas", "analysis"],
    ["/versiones", "versions"],
    ["/#versiones", "versions"],
  ]) {
    await page.goto(base + path)
    await page.locator(`#${id}[open]`).waitFor()
  }
  assert.deepEqual(errors, [])
})

test("El SVG servido autoriza solo la secuencia compilada y respeta el movimiento reducido", async (t) => {
  const api = await listen(handler({ clock, token: "privado", transport: mock() }))
  t.after(api.close)
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const url = api.base + "/?user=ana&keyframes=0,0,0,100,0,100;60,10,0,95,0,60;100,0,0,100,0,100"
  await page.goto(url)
  const group = page.locator(".trayecto")
  const name = () => group.evaluate((g) => getComputedStyle(g).animationName)
  assert.equal(await name(), "trayectoStudio")
  const trace = page.locator(".rastro").first()
  assert.equal(await trace.evaluate((e) => getComputedStyle(e).animationName), "recorrer")
  await page.emulateMedia({ reducedMotion: "reduce" })
  assert.equal(await name(), "none")
})

test("Mis proyectos vuelve de OAuth, verifica lectura y evita sobrescribir una edición remota", async (t) => {
  const app = await server()
  app.listen(0, "127.0.0.1")
  await once(app, "listening")
  t.after(() => {
    app.close()
    app.closeAllConnections()
  })
  const address = app.address()
  if (!address || typeof address === "string") throw Error()
  const origin = "http://127.0.0.1:" + address.port
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 360, height: 780 }, serviceWorkers: "block" })
  page.setDefaultTimeout(7500)
  let connected = true,
    content = ""
  const revisions: (string | null)[] = []
  const revision = "a".repeat(40)
  await page.route("**/api/studio/session", (r) =>
    r.fulfill({ json: { enabled: true, user: connected ? "ana" : undefined } }),
  )
  await page.route("**/api/studio/logout", (r) => {
    connected = false
    return r.fulfill({ json: { ok: true } })
  })
  await page.route("**/api/studio/project", (r) => {
    const data = r.request().postDataJSON()
    if (data.operation === "list") {
      assert.equal(data.confirm, "ana")
      return r.fulfill({ json: { projects: content ? ["diseno-1", "otro"] : [], partial: false } })
    }
    if (data.operation === "check") return r.fulfill({ json: { readable: data.confirm === "ana" } })
    if (data.operation === "read") return r.fulfill({ json: { content, revision } })
    if (data.operation !== "write" || data.id !== "diseno-1" || data.confirm !== "ana") return r.abort()
    revisions.push(data.revision)
    if (content) return r.fulfill({ status: 409, json: { error: "Otra edición cambió el archivo." } })
    content = data.content
    return r.fulfill({ json: { revision } })
  })
  await page.goto(origin + "/generador")
  for (const target of ["layouts-section", "themes-section", "art", "colors-section"]) {
    await page.locator(`[data-jump="${target}"]`).click()
    assert.ok(await page.locator("#" + target).evaluate((el) => el.contains(document.activeElement)))
  }
  await page.locator("#projects-shortcut").click()
  await page.locator("#remote-info").filter({ hasText: "Aún no tienes proyectos" }).waitFor()
  await page.locator("#check-repo").click()
  await page.locator("#project-note").filter({ hasText: "Puedes leer ana/dev-readme-studio" }).waitFor()
  assert.equal(revisions.length, 0)
  await page.locator("#project-name").fill("Diseño 1")
  page.once("dialog", (d) => d.accept())
  await page.locator("#push-project").click()
  await page.getByText("Versión sincronizada con GitHub.").waitFor()
  assert.equal(JSON.parse(content).name, "Diseño 1")
  await page.goto(origin + "/generador#proyectos")
  await page.reload()
  await page.getByRole("button", { name: "Abrir proyecto otro" }).waitFor()
  assert.equal(await page.locator("#project-names option").count(), 2)
  await page.locator("#remote-search").fill("ausente")
  await page.getByText("No hay proyectos que coincidan.").waitFor()
  await page.locator("#remote-search").fill("SEÑO 1")
  assert.equal(await page.locator("#remote-projects button").count(), 1)
  page.once("dialog", (d) => d.accept())
  await page.locator("#remote-search").press("Enter")
  await page.getByText("Versión abierta.", { exact: true }).waitFor()
  page.once("dialog", (d) => d.accept())
  await page.locator("#push-project").click()
  await page.getByText("Otra edición cambió el archivo.").waitFor()
  assert.deepEqual(revisions, [null, revision])
  await page.locator("#logout").click()
  await page.locator("#connect").waitFor()
  assert.ok(await page.locator("#cloud-tools").isHidden())
  assert.equal(await page.locator("#remote-projects button").count(), 0)
  assert.equal(await page.locator("#project-names option").count(), 0)
})
