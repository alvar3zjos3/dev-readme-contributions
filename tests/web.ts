import assert from "node:assert/strict"
import { once } from "node:events"
import { readFileSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import type axeCore from "axe-core"
import { chromium, firefox, type Page, webkit } from "playwright"
import { server } from "../scripts/serve.ts"
import { handler } from "../src/http.ts"
import { clock, mock } from "./fixture.ts"

// WebKit puede enviar la petición desde el trabajador de servicio. El servidor local cubre ambas rutas.
const service = await server()
const [serve] = service.listeners("request")
const api = handler({
  clock,
  token: "prueba",
  transport: mock({ "2024-02-29": 9, "2024-01-03": 2 }, 2023),
  monitorTransport: async () => Response.json({ artifacts: [] }),
})
const app = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1")
  if ((url.pathname === "/" && url.searchParams.has("user")) || url.pathname.startsWith("/api/"))
    void api(req, res)
  else serve.call(service, req, res)
})
app.listen(0, "127.0.0.1")
await once(app, "listening")
const address = app.address()
if (!address || typeof address === "string") throw new Error()
const host = `http://127.0.0.1:${address.port}`
const update = process.argv.includes("--actualizar")
const problems: string[] = []

async function audit(page: Page) {
  const violations = await page.evaluate(async () => {
    const { axe } = window as Window & typeof globalThis & { axe: typeof axeCore }
    const { violations } = await axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    })
    return violations.map((v) =>
      [
        v.id,
        v.nodes
          .slice(0, 4)
          .map((n) => n.target.join(" "))
          .join(", "),
      ].join(" · "),
    )
  })
  problems.push(...violations)
}
async function visual(page: Page, width: number) {
  const file = `tests/web-${width}.png`
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  const image = await page.screenshot({ fullPage: true, animations: "disabled", caret: "hide" })
  if (update) {
    writeFileSync(file, image)
    return
  }
  // Reducir la resolución amortigua las diferencias de rasterización de cada sistema.
  const delta = await page.evaluate(
    async ([before, after]) => {
      const sample = async (base64: string) => {
        const source = await createImageBitmap(
          new Blob([Uint8Array.from(atob(base64), (s) => s.charCodeAt(0))], { type: "image/png" }),
        )
        const canvas = document.createElement("canvas")
        canvas.width = 130
        canvas.height = 240
        const c = canvas.getContext("2d")
        if (!c) throw new Error()
        c.imageSmoothingQuality = "high"
        c.drawImage(source, 0, 0, 130, 240)
        return { px: c.getImageData(0, 0, 130, 240).data, height: source.height }
      }
      const a = await sample(before),
        b = await sample(after)
      let different = 0
      for (let i = 0; i < a.px.length; i += 4) {
        if (Math.max(...[0, 1, 2].map((j) => Math.abs(a.px[i + j] - b.px[i + j]))) > 32) different++
      }
      return { fraction: different / (130 * 240), height: Math.abs(a.height - b.height) }
    },
    [readFileSync(file).toString("base64"), image.toString("base64")],
  )
  console.log(file, delta)
  assert.ok(delta.fraction < 0.038 && delta.height < 32, "Revisa la captura antes de renovar la referencia.")
}
async function mobileBar(page: Page) {
  await page.evaluate(() => window.dispatchEvent(new Event("beforeinstallprompt")))
  await page.locator("#install").waitFor()
  for (const width of [320, 390, 412, 910]) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(async () => {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      )
      window.scrollTo(0, document.documentElement.scrollHeight)
    })
    const bar = page.locator(".project-bar")
    assert.ok(await page.locator("#stage").evaluate((el) => el.getBoundingClientRect().bottom < 0))
    assert.equal(await page.locator("#floating").isVisible(), false)
    assert.equal(await page.locator("#install").evaluate((e) => e.getBoundingClientRect().bottom < 0), true)
    assert.ok(
      await bar.evaluate((el) => {
        const row = el.getBoundingClientRect()
        const buttons = [...el.querySelectorAll("button")].map((b) => b.getBoundingClientRect())
        return (
          row.height <= 68 &&
          Math.abs(row.bottom - innerHeight) <= 1 &&
          el.scrollWidth <= el.clientWidth + 1 &&
          buttons.every(
            (b, i) =>
              b.top === buttons[0].top && b.height >= 44 && (i === 0 || buttons[i - 1].right <= b.left + 1),
          )
        )
      }),
      `Una sola fila de accesos al bajar a ${width} px`,
    )
    for (const id of ["preview", "settings", "code"]) {
      await page.locator(`#go-${id}`).click()
      const target = page.locator(`#${id}`)
      await page.locator(`#go-${id}[aria-current="location"]`).waitFor()
      assert.ok(
        await target.evaluate((el) => {
          const rect = el.getBoundingClientRect()
          const bar = document.querySelector(".project-bar")?.getBoundingClientRect()
          return bar && document.activeElement === el && rect.top >= -1 && rect.top < bar.top
        }),
        `El acceso debe dejar visible el destino ${id}`,
      )
    }
  }
}

try {
  for (const engine of [chromium, firefox, webkit]) {
    if (process.env.WEB_ENGINE && process.env.WEB_ENGINE !== engine.name()) continue
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ locale: "es-ES", timezoneId: "UTC", reducedMotion: "reduce" })
      page.setDefaultTimeout(12000)
      page.on("pageerror", (error) => problems.push(error.message))
      if (engine === chromium) await page.addInitScript({ path: "node_modules/axe-core/axe.min.js" })
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(host)
        assert.ok(
          await page.locator(".story img").evaluate((image: HTMLImageElement) => image.naturalWidth > 0),
        )
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        if (engine === chromium) await audit(page)
        await page.goto(host + "/generador?user=ana&layout=calendario&year=2024")
        await page.getByText("Al día", { exact: true }).waitFor()
        await page.evaluate(async () => {
          await document.fonts.ready
        })
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          engine.name(),
        )
        if (engine === chromium) {
          const ids = await page.locator("[id]").evaluateAll((nodes) => nodes.map((node) => node.id))
          assert.equal(
            new Set(ids).size,
            ids.length,
            "Cada control del editor necesita un identificador único.",
          )
          await page.locator("#perf-LCP").filter({ hasText: /ms/ }).waitFor({ state: "attached" })
          await visual(page, width)
          await audit(page)
          await page.locator("#open-dashboard").click()
          await page.locator("#capture-card").click()
          await page.locator("#image-0").waitFor()
          await audit(page)
          await page.locator("#dashboard .close").click()
        }
        await page.locator("[name=layout][value=ciudad]").check()
        await page.waitForFunction(() =>
          document.querySelector<HTMLTextAreaElement>("#code")?.value.includes("layout=ciudad"),
        )
        await page.locator("[name=disable_animations]").uncheck()
        await page.locator("#art > summary").click()
        await page.locator("#effects-show [value=neon]").click()
        await page.waitForFunction(() =>
          document.querySelector<HTMLTextAreaElement>("#code")?.value.includes("animation=neon"),
        )
        if (engine === chromium) await audit(page)
        await page.locator("#open-builder").click()
        await page.locator("#scene").waitFor()
        await page.locator("#pieces button[value=texto]").click()
        await page.locator("#caption").fill("Mis objetivos")
        await page.locator("#handles").press("Shift+ArrowLeft")
        assert.equal(await page.locator("#bw").inputValue(), "8")
        assert.ok(await page.locator("#builder").evaluate((d) => d.scrollWidth <= d.clientWidth + 1))
        if (engine === chromium) await audit(page)
        await page.locator("#builder .build-end button").click()
      }
      await page.setViewportSize({ width: 412, height: 800 })
      await page.goto(host + "/generador?user=ana")
      await page.getByText("Al día", { exact: true }).waitFor()
      await mobileBar(page)
      await page.goto(host + "/estado")
      await page.getByText("API disponible").waitFor()
      if (engine === chromium) await audit(page)
      console.log(engine.name(), browser.version())
    } finally {
      await browser.close()
    }
  }
  assert.deepEqual([...new Set(problems)], [])
} finally {
  app.closeAllConnections()
  app.close()
}
