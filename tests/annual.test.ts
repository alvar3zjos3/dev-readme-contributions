import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { timeWindow } from "../src/analysis.ts"
import { handler } from "../src/http.ts"
import { effects, extraLayouts, fonts, parse, scenes, styles } from "../src/options.ts"
import { releases } from "../src/releases.ts"
import { render } from "../src/render.ts"
import { calculate, shift } from "../src/streak.ts"
import { clock, listen, mock } from "./fixture.ts"

const options = (q: string) => parse(new URLSearchParams(`user=ana&${q}`), clock())
const data = new Map([
  ["2023-02-28", 100],
  ["2024-01-01", 2],
  ["2024-02-28", 4],
  ["2024-02-29", 5],
  ["2024-12-31", 1],
  ["2025-01-01", 22],
  ["2026-03-08", 2],
])
test("Años naturales cerrados, comparación parcial y día bisiesto", () => {
  const stats = calculate(data, options("layout=calendario&year=2024&goal=12"))
  const r = stats.report
  assert.ok(r)
  assert.equal(stats.totalContributions, 12)
  assert.equal(r.total, 12)
  assert.equal(r.values.length, 366)
  assert.equal(r.values[59], 5)
  assert.equal(r.months.length, 12)
  assert.equal(r.months[1].best, 2)
  assert.equal(r.weekdays[3], 5)
  assert.equal(r.projection, 12)
  assert.equal(r.bestMonth, "2024-02")
  assert.equal(r.record, "2024-02-29")
  assert.equal(r.active, 4)
  assert.equal(r.inactive, 362)
  assert.equal(r.consistency, 1.1)
  assert.equal(r.average, 0.03)
  assert.equal(r.previous, 100)
  assert.equal(r.change, -88)
  assert.equal(r.progress, 100)
  assert.deepEqual(r.achievements, [true, false, false, false, true])
  assert.deepEqual(timeWindow("2024-02-29", "year"), {
    from: "2024-01-01",
    to: "2024-02-29",
    previousFrom: "2023-01-01",
    previousTo: "2023-02-28",
  })
  assert.equal(options("year=2026").today, "2026-03-08")
  assert.equal(options("year=2025").today, "2025-12-31")
  assert.equal(calculate(data, options("period=year")).report?.projection, 11)
})
test("Ventanas completas sin contaminación del periodo anterior ni del futuro", () => {
  for (const [period, days] of Object.entries({ day: 1, week: 7, month: 30, "365": 365, year: 67 })) {
    const o = options(`layout=objetivos&period=${period}`)
    assert.ok(o.range)
    const { from, to, previousFrom, previousTo } = o.range
    const r = calculate(
      new Map([
        [from, 3],
        [previousTo, 4],
        [shift(to, 1), 2],
        [shift(previousFrom, -1), 9],
      ]),
      o,
    )
    assert.equal(r.totalContributions, 3)
    assert.equal(r.report?.previous, 4)
    assert.equal(r.report?.days, days)
    assert.equal(r.report?.change, -25)
    assert.equal(
      r.recent.reduce((a, b) => a + b),
      days > 28 ? 0 : 3,
    )
  }
  const r = calculate(new Map(), options("layout=calendario")).report
  assert.equal(r?.days, 365)
  assert.equal(r?.change, null)
  assert.equal(r?.record, null)
  assert.equal(r?.bestMonth, null)
  assert.equal(r?.progress, 0)
})
test("Rechaza periodos incompatibles y opciones fuera del catálogo", () => {
  for (const q of [
    "year=2030",
    "year=2004",
    "year=2025&period=month",
    "year=2025&starting_year=2020",
    "layout=ciudad&period=all",
    "period=future",
    "goal=-5",
    "goal=0",
    "goal=1.5",
    "animation=html",
    "order=999",
    "style=url(x)",
    "font=javascript",
    "animation_speed=0",
    "animation_duration=1",
    "animation_intensity=bad",
    "total_icon=constructor",
  ])
    assert.throws(() => options(q), { status: 400 }, q)
})
test("Doce superficies, cuatro fuentes, efectos, orden, iconos y modo claro automático", () => {
  const draw = (query: string) => {
    const o = options(query)
    return render(calculate(data, o), o)
  }
  const surfaces = new Set(styles.map((id) => draw(`style=${id}`)))
  assert.equal(surfaces.size, styles.length)
  const faces = new Set(fonts.map((id) => draw(`font=${id}`)))
  assert.equal(faces.size, fonts.length)
  assert.match(draw("font=jakarta"), /data:font\/woff2;base64,/)
  assert.match(draw("theme=auto"), /prefers-color-scheme:light/)
  assert.doesNotMatch(draw("theme=auto&type=png"), /<style/)
  for (const effect of effects) {
    const flags = `animation=${effect}&animation_speed=2&animation_duration=6&animation_intensity=high`
    const svg = draw(flags)
    assert.match(svg, /ritmo doble t6 high/)
    assert.doesNotMatch(svg, /<script|<foreignObject|NaN|undefined|onload=/i)
    assert.doesNotMatch(draw(`${flags}&disable_animations=true`), /@keyframes|class="paso/)
  }
  assert.match(draw("animation=counter"), /class="paso4"/)
  assert.match(draw("animation_speed=0.5"), /lento/)
  const ordered = draw("layout=lista&order=210&current_icon=sol&current_label=Fuego")
  assert.ok(ordered.indexOf(">Mejor racha<") < ordered.indexOf(">Fuego<"))
  assert.notEqual(draw("layout=lista&current_icon=sol"), draw("layout=lista&current_icon=luna"))
})
test("El contador respeta los separadores de miles y el valor final accesible", () => {
  const o = options("animation=counter&layout=calendario")
  const svg = render(calculate(new Map([[o.today, 24000]]), o), o)
  assert.match(svg, /class="paso2"[^>]+>12\.000</)
  assert.match(svg, /class="paso4"[^>]+>24\.000</)
  assert.match(svg, /class="recorrido"/)
})
test("Todas las tarjetas anuales admiten años completos, un único día y actividad máxima", () => {
  const daily = new Map(Array.from({ length: 366 }, (_, i) => [shift("2024-01-01", i), 2147483647] as const))
  for (const layout of extraLayouts)
    for (const period of ["year=2024", "period=day"]) {
      const o = options(`layout=${layout}&${period}&order=201&style=glass&animation=particles`)
      const svg = render(calculate(daily, o), o)
      assert.doesNotMatch(svg, /NaN|Infinity|undefined|<script|foreignObject|\shref=/i)
      assert.ok(Buffer.byteLength(svg) < 180000, layout)
    }
})
test("API v1, periodos aislados, reutilización en edición y actualización manual con ETag", async (t) => {
  let requests = 0
  let instant = clock()
  const counts: Record<string, number> = { "2024-02-29": 4, "2025-02-28": 8, "2026-03-08": 7 }
  const api = await listen(
    handler({
      token: "privado",
      clock: () => instant,
      transport: async (url, init) => {
        requests++
        return mock(counts, 2023)(url, init)
      },
      releaseTransport: async () => Response.json([]),
    }),
  )
  t.after(api.close)
  const url = `${api.base}/api/v1/card?user=ana&layout=calendario&year=2024`
  const first = await fetch(url, { headers: { "X-Actualizacion": "1" } })
  assert.equal(first.status, 200)
  assert.equal(
    first.headers.get("x-project-version"),
    JSON.parse(readFileSync("package.json", "utf8")).version,
  )
  assert.equal(JSON.parse(first.headers.get("x-resumen") ?? "{}").peak, 4)
  const tag = String(first.headers.get("etag"))
  const original = await first.text()
  assert.match(original, /Contribuciones: 4/)
  const calls = requests
  counts["2024-02-29"] = 6
  instant = new Date(+instant + 2000)
  const edit = await fetch(`${url}&theme=papel`, { headers: { "X-Edicion": "1" } })
  assert.equal(edit.headers.get("x-synced-at"), first.headers.get("x-synced-at"))
  assert.equal(requests, calls)
  assert.match(await edit.text(), /Contribuciones: 4/)
  const fresh = await fetch(url, { headers: { "If-None-Match": tag } })
  assert.equal(fresh.status, 200)
  assert.notEqual(fresh.headers.get("etag"), tag)
  assert.match(await fresh.text(), /Contribuciones: 6/)
  const prev = await fetch(`${api.base}/?user=ana&layout=resumen&year=2025&type=json`)
  const json = await prev.json()
  assert.equal(json.report.previous, 6)
  assert.equal(json.report.total, 8)
  const hidden = await fetch(`${url}&hide_total_contributions=true`, { headers: { "X-Actualizacion": "1" } })
  assert.equal(hidden.headers.get("x-resumen"), null)
  assert.equal((await fetch(`${api.base}/api/v1/card`)).status, 400)
  const state = await (await fetch(`${api.base}/api/v1/status`)).json()
  assert.equal(state.api, "v1")
  assert.ok(state.consultas > 0)
  assert.equal(state.github, "disponible")
  assert.doesNotMatch(JSON.stringify(state), /privado|ana/)
  const versions = await (await fetch(`${api.base}/api/v1/versions`)).json()
  assert.equal(versions.version, state.version)
  assert.equal(versions.archive.length, 16)
  assert.equal(versions.archive[0].tag, "v3.1.0")
  assert.deepEqual(versions.items, [])
})
test("La lista pública acepta solo versiones estables y jamás envía credenciales", async () => {
  let count = 0
  const load = releases(async (url, init) => {
    count++
    assert.equal(new Headers(init?.headers).get("Authorization"), null)
    assert.equal(
      String(url),
      "https://api.github.com/repos/alvar3zjos3/dev-readme-contributions/releases?per_page=100",
    )
    const item = { draft: false, prerelease: false, published_at: "2026-06-07T08:13:59Z", tag_name: "v1.0.1" }
    return Response.json([
      item,
      { ...item, tag_name: "javascript:alert(1)" },
      { ...item, draft: true },
      { ...item, prerelease: true },
      null,
    ])
  })
  const list = await Promise.all([load(), load()])
  assert.equal(count, 1)
  assert.deepEqual(list[0], { available: true, items: [{ tag: "v1.0.1", date: "2026-06-07" }] })
  for (const response of [
    new Response("", { status: 429 }),
    Response.json({}),
    new Response("x".repeat(520000)),
  ]) {
    assert.deepEqual(await releases(async () => response)(), { available: false, items: [] })
  }
})

test("Análisis por años, categorías, récords, nivel y proyección de meta", async (t) => {
  const api = await listen(
    handler({ clock, token: "prueba", transport: mock({ "2024-02-29": 10, "2026-03-08": 67 }, 2024) }),
  )
  t.after(api.close)
  const url = api.base + "/api/v1/card?user=ana&insights=true"
  assert.equal((await fetch(url)).status, 400)
  assert.equal((await fetch(url + "&type=json&period=week")).status, 400)
  const { insights: s } = await (await fetch(url + "&type=json&goal=68")).json()
  assert.equal(s.years.length, 3)
  assert.equal(s.years[0].commits, 12)
  assert.equal(s.years[1].total, 0)
  assert.equal(s.level, 1)
  assert.equal(s.estimate, "2026-03-09")
  assert.equal(s.weekday, 6)
  assert.equal(s.bestMonth, "2026-03")
  assert.equal(s.bestYear, "2026")
  assert.equal(s.record, "2026-03-08")
  const empty = await listen(handler({ clock, token: "prueba", transport: mock() }))
  t.after(empty.close)
  const { insights: e } = await (await fetch(empty.base + "/?user=ana&type=json&insights=true")).json()
  assert.equal(e.weekday, null)
  assert.equal(e.estimate, null)
  assert.equal(e.record, null)
})
test("Intervalos inclusivos, semana parcial, media activa y comparación de igual duración", () => {
  const o = options("from=2024-02-28&to=2024-02-29")
  const r = calculate(data, o).report
  assert.equal(o.today, "2024-02-29")
  assert.equal(r?.activeAverage, 4.5)
  assert.equal(r?.previousFrom, "2024-02-26")
  assert.equal(r?.previousTo, "2024-02-27")
  assert.deepEqual(r?.bestWeek, { from: "2024-02-28", total: 9 })
  assert.equal(calculate(new Map(), o).report?.activeAverage, 0)
  for (const v of [
    "from=2024-01-01",
    "period=custom",
    "from=2025-02-29&to=2025-03-01",
    "from=2024-01-02&to=2024-01-01",
    "from=2024-01-01&to=2025-01-01",
    "from=2024-01-01&to=2024-01-01&period=year",
    "from=2026-03-04&to=2026-03-09",
  ])
    assert.throws(() => options(v))
})

test("Cada escena tiene un gráfico y una composición propios, incluso con un usuario largo", () => {
  const anchors = new Set<string>()
  const plots = new Set<string>()
  const user = "a".repeat(39)
  for (const layout of scenes) {
    const o = parse(new URLSearchParams({ user, layout, year: "2024" }), clock())
    const svg = render(calculate(data, o), o)
    const label = svg.match(/<text [^>]+>@a{39}<\/text>/g)
    assert.equal(label?.length, 1, layout)
    assert.ok(label)
    anchors.add(label[0])
    plots.add((svg.split("</title>").at(-1) ?? "").split("</svg>")[0])
  }
  assert.equal(plots.size, 16)
  assert.ok(anchors.size >= 14)
})

test("Niveles personalizados, retos de febrero y récords estrictos de meses distintos", async (t) => {
  const api = await listen(
    handler({
      clock: () => new Date("2024-02-29T12:00Z"),
      token: "prueba",
      transport: mock({ "2024-01-03": 4, "2024-02-28": 3, "2024-02-29": 2 }, 2024),
    }),
  )
  t.after(api.close)
  const q = "xp_per=2&xp_active=4&level_step=30&active_goal=31&monthly_goal=5"
  const res = await fetch(api.base + "/api/v1/card?user=ana&type=json&insights=true&" + q)
  const { insights: s } = await res.json()
  assert.equal(s.xp, 30)
  assert.equal(s.level, 2)
  assert.equal(s.next, 90)
  assert.equal(s.progress, 0)
  assert.equal(s.challenges.consistency.goal, 29)
  assert.equal(s.challenges.consistency.won, false)
  assert.equal(s.challenges.contributions.won, true)
  assert.deepEqual(
    s.challenges.trophies.map((r: { won: boolean }) => r.won),
    [true, true, true],
  )
  const o = options("layout=logros&year=2024&goal=12&" + q)
  assert.match(render(calculate(data, o), o), /40 XP · 2\/5/)
  for (const param of ["level_step=0", "xp_per=101", "xp_active=-1", "monthly_goal=0", "active_goal=32"])
    assert.throws(() => options(param))
})

test("Resumen anual, exportación vertical, datos faltantes y movimiento", async () => {
  const o = options("wrapped=readme&year=2024")
  const svg = render(calculate(data, o), o)
  assert.match(svg, /2024 · @ana/)
  assert.match(svg, /29 feb · 5/)
  assert.match(svg, /Feb · 9/)
  assert.match(svg, /-88 %/)
  assert.match(svg, /prefers-reduced-motion/)
  const still = options("wrapped=social&disable_animations=true")
  const empty = render(calculate(new Map(), still), still, "2026-03-08T10:00:00Z")
  assert.match(empty, /Sin actualizar/)
  assert.match(empty, /Sin base anterior/)
  assert.doesNotMatch(empty, /NaN|undefined|<style>/)
  const image = options("wrapped=social&type=png&theme=cobre")
  const png = await (await import("../src/png.ts")).png(render(calculate(data, image), image))
  assert.equal(png.readUInt32BE(16), 1080)
  assert.equal(png.readUInt32BE(20), 1920)
  for (const q of ["layout=lista", "period=day", "mode=weekly", "hide_total_stats=true"])
    assert.throws(() => options("wrapped=social&" + q))
})
