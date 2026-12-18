import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { type Icon, icon, icons } from "../src/icons.ts"
import labels from "../src/labels.json" with { type: "json" }
import { authorize, Failure, layoutIds, parse } from "../src/options.ts"
import { escapeXml, render } from "../src/render.ts"
import { calculate, shift } from "../src/streak.ts"
import { collection, themeName, themes } from "../src/themes.ts"
import { clock } from "./fixture.ts"

const opts = (extra = "") => parse(new URLSearchParams(`user=Ana${extra}`), clock())
const activity = new Map([
  ["2026-03-05", 3],
  ["2026-03-06", 1],
  ["2026-03-08", 2],
])
const unsafe =
  /<script|foreignObject|javascript:|\son\w+=|(?:href|src)\s*=|<!DOCTYPE|<iframe|NaN|undefined|url\((?!#)/i
test("Suma diaria, interrupciones, cero, fecha bisiesta y semana en curso", () => {
  const s = calculate(activity, opts())
  assert.equal(s.totalContributions, 6)
  assert.equal(s.currentStreak.length, 1)
  assert.equal(s.longestStreak.length, 2)
  assert.equal(s.firstContribution, "2026-03-05")
  assert.equal(s.recent.at(-1), 2)
  assert.equal(calculate(new Map(), opts()).currentStreak.start, null)
  assert.equal(
    calculate(
      new Map([
        ["2026-03-07", 3],
        ["2026-03-09", 12],
      ]),
      opts(),
    ).currentStreak.length,
    1,
  )
  assert.equal(calculate(activity, opts("&mode=weekly")).currentStreak.length, 2)
  assert.equal(calculate(activity, opts("&exclude_days=sáb,Sat")).currentStreak.length, 4)
  assert.equal(shift("2024-02-28", 1), "2024-02-29")
  assert.equal(
    parse(new URLSearchParams("user=ana&timezone=America/Lima"), new Date("2026-01-01T01:00Z")).today,
    "2025-12-31",
  )
})
test("Días sin actividad, descanso y desempate cronológico", () => {
  const d = calculate(
    new Map([
      ["2026-03-01", 1],
      ["2026-03-03", 1],
    ]),
    opts(),
  )
  assert.equal(d.longestStreak.start, "2026-03-01")
  assert.equal(d.currentStreak.length, 0)
  assert.equal(calculate(new Map([["2026-03-07", 0]]), opts("&exclude_days=sab,dom")).longestStreak.length, 0)
  const o = opts(
    "&hide_total_contributions=true&hide_current_streak=true&disable_animations=true&hide_border=true",
  )
  const body = render(calculate(new Map(), o), o)
  assert.match(body, /Sin actividad/)
  assert.doesNotMatch(body, /<animate|Racha actual|Últimos/)
})
for (const attack of [
  "user=eva",
  "__proto__=x",
  "path=..",
  "mode=xxx",
  "layout=desconocido",
  "date_format=%3Cscript%3E",
  "background=url(https://invalido)",
  "fire=%22%20onload%3D%22",
  "fire=red%0A",
  "theme=constructor",
  "timezone=..",
  "starting_year=0",
  "starting_year=2027",
  "timezone=NoExiste",
  "exclude_days=lun,mar,mie,jue,vie,sab,dom",
  "exclude_days=zzz",
  "mode=weekly&exclude_days=Sat",
  "type=html",
  "background=99,fff",
  "background=777,fff,fff",
  "card_width=999999",
  "hide_border=1",
  "card_height=1",
  "locale=%F0%9F%94%A5",
  "hide_total_contributions=true&hide_current_streak=true&hide_longest_streak=true",
]) {
  test(`Rechaza la opción ${attack}`, () => assert.throws(() => opts(`&${attack}`), Failure))
}
test("Perfil y lista de usuarios, sin correcciones silenciosas", () => {
  for (const bad of ["🔥", "a--b", "-a", "a-", "a b", "a/b", "x".repeat(40), "ana\n", "álvaro", ""])
    assert.throws(() => parse(new URLSearchParams({ user: bad }), clock()), Failure)
  authorize("ana", "Ana,Bob")
  assert.throws(() => authorize("eva", "Ana"), Failure)
  assert.equal(escapeXml("á🔥<&>\u0022'"), "á🔥&lt;&amp;&gt;&quot;&apos;")
})
test("Toda la iconografía usa la misma cuadrícula segura", () => {
  for (const key of icons) {
    const svg = icon(key)
    assert.match(svg, /viewBox="0 0 24 24"/)
    assert.doesNotMatch(svg, unsafe)
  }
  assert.throws(() => icon("constructor" as Icon))
  assert.throws(() => icon("error", NaN))
})
test("Los 454 temas y 68 idiomas mantienen un SVG seguro", () => {
  assert.equal(Object.keys(themes).length, 454)
  assert.equal(Object.keys(labels).length, 68)
  for (const q of [
    ...Object.keys(themes).map((s) => `&theme=${s}`),
    ...Object.keys(labels).map((s) => `&locale=${s}`),
    "&locale=sr",
    "&locale=zh",
    "&locale=es-ES",
    "&locale=es",
    "&short_numbers=true&background=45,def,abc&date_format=j/n/Y",
  ]) {
    const o = opts(q)
    assert.doesNotMatch(render(calculate(activity, o), o), unsafe)
  }
})
for (const theme of ["papel", "pulso", "contraste"])
  test(`Instantánea de diseño ${theme}`, () => {
    const o = opts(`&theme=${theme}`)
    const svg = render(calculate(activity, o), o)
    const expected = JSON.parse(readFileSync("tests/estructura.json", "utf8"))
    assert.equal(createHash("sha256").update(svg).digest("hex"), expected[theme])
  })

test("Las paletas locales conservan sus identificadores y las importadas son distinguibles", () => {
  assert.equal(themeName("orbita"), "Órbita")
  assert.equal(collection.size, 276)
  assert.equal([...collection].filter((id) => id.startsWith("stats-")).length, 73)
  assert.equal(themeName("stats-tokyonight"), "Stats Tokyonight")
  assert.deepEqual(opts().palette, themes.orbita)
  assert.notDeepEqual(opts("&theme=STATS_TOKYONIGHT").palette, opts("&theme=tokyonight").palette)
  assert.equal(opts().layout, "panorama")
  assert.match(render(calculate(activity, opts()), opts("&background=191831")), /fill="#191831"/)
})
for (const layout of layoutIds)
  test(`Estructura y métricas de ${layout}`, () => {
    const o = opts(`&layout=${layout}`)
    const svg = render(calculate(activity, o), o)
    assert.doesNotMatch(svg, unsafe)
    assert.match(svg, /Contribuciones: 6.*Racha actual: 1.*Mejor racha: 2/)
    assert.match(svg, /@media \(prefers-reduced-motion:no-preference\)/)
    assert.match(svg, /@keyframes/)
    for (const flags of ["type=png", "disable_animations=true"]) {
      const still = opts(`&layout=${layout}&${flags}`)
      assert.doesNotMatch(render(calculate(activity, still), still), /<style|<animate|@keyframes/)
    }
    const single = opts(`&layout=${layout}&hide_current_streak=true&hide_longest_streak=true`)
    assert.doesNotMatch(render(calculate(activity, single), single), /Racha actual|Mejor racha/)
    assert.equal(o.height, layout === "compacta" ? 112 : 195)
    assert.equal(svg.includes('id="area"'), layout === "panorama")
    assert.equal(svg.match(/class="celda d/g)?.length ?? 0, layout === "mosaico" ? 28 : 0)
    for (const flags of ["hide_total_contributions", "hide_longest_streak", "hide_current_streak"]) {
      const custom = opts(`&layout=${layout}&${flags}=true&exclude_days=dom&card_height=110`)
      const result = render(calculate(new Map(), custom), custom)
      assert.doesNotMatch(result, unsafe)
      assert.match(result, /Sin actividad/)
      if (flags === "hide_total_contributions")
        assert.doesNotMatch(result, /Últimos 28 días|id="area"|Racha semanal/)
    }
  })
test("Los textos de las tres métricas son independientes de los colores y de otros perfiles", () => {
  const custom = new URLSearchParams({
    total_label: "Aportes ✨",
    current_label: "La mejor racha",
    longest_label: '<svg>&"⭐',
    currStreakLabel: "#aabbcc",
  })
  for (const mode of ["weekly", "daily"]) {
    for (const layout of layoutIds) {
      const o = opts(`&layout=${layout}&mode=${mode}&${custom}`)
      const result = render(calculate(activity, o), o)
      assert.match(result, /fill="#aabbcc"[^>]*>La mejor racha<\/text>/)
      assert.match(result, /Aportes ✨/)
      assert.match(result, /&lt;svg&gt;&amp;&quot;⭐/)
      assert.doesNotMatch(result, unsafe)
    }
  }
  assert.equal(opts().text[1], "Racha actual")
  assert.throws(() => opts("&currStreakLabel=La+mejor+racha"), /color del título.*current_label/)
  assert.throws(() => opts("&current_label=%E2%80%AEtexto"), Failure)
  assert.throws(() => opts(`&total_label=${"a".repeat(33)}`), Failure)
  assert.throws(() => opts("&longest_label=+++"), Failure)
  assert.throws(() => opts("&current_label=%EF%BF%BE"), Failure)
  assert.equal(opts("&background=45,300,%20aabbcc").palette.background, "45,#300,#aabbcc")
})
