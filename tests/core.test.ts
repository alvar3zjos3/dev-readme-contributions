import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { type Icon, icon, icons } from "../src/icons.ts"
import { languages } from "../src/language.ts"
import { authorize, Failure, layoutIds, parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import { calculate, shift } from "../src/streak.ts"
import { escapeXml } from "../src/svg.ts"
import { themeName, themes } from "../src/themes.ts"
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
test("Los 522 temas y 76 opciones de idioma mantienen un SVG seguro", () => {
  assert.equal(Object.keys(themes).length, 522)
  assert.equal(languages.length, 76)
  for (const q of [
    ...Object.keys(themes).map((s) => `&theme=${s}`),
    ...languages.map((s) => `&locale=${s}`),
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

test("Órbita es la paleta inicial y los enlaces anteriores siguen funcionando", () => {
  assert.equal(themeName("orbita"), "Órbita")
  assert.equal(themeName("azafran-carbon"), "Azafrán Carbón")
  assert.deepEqual(opts("&theme=stats-github-dark").palette, themes["zafiro-carbon"])
  assert.deepEqual(opts("&theme=white").palette, themes["zafiro-porcelana"])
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
  assert.equal(opts().text.current, "Racha actual")
  assert.throws(() => opts("&currStreakLabel=La+mejor+racha"), /color del título.*current_label/)
  assert.throws(() => opts("&current_label=%E2%80%AEtexto"), Failure)
  assert.throws(() => opts(`&total_label=${"a".repeat(33)}`), Failure)
  assert.throws(() => opts("&longest_label=+++"), Failure)
  assert.throws(() => opts("&current_label=%EF%BF%BE"), Failure)
  assert.equal(opts("&background=45,300,%20aabbcc").palette.background, "45,#300,#aabbcc")
})

test("Radar, Fases, Ascenso y Balance respetan el cambio de año y los extremos de los 28 días", () => {
  const counts = new Map([
    ["2025-12-12", 1000],
    ["2025-12-13", 2],
    ["2025-12-19", 1],
    ["2025-12-26", 7],
    ["2025-12-27", 5],
    ["2026-01-02", 4],
    ["2026-01-03", 8],
    ["2026-01-09", 2],
    ["2026-01-10", 1000],
  ])
  for (const mode of ["weekly", "daily"]) {
    const card = (layout: string) => {
      const o = parse(
        new URLSearchParams({ user: "ana", layout, mode, date_format: "d/m/Y" }),
        new Date("2026-01-09T15:00:00Z"),
      )
      return render(calculate(counts, o), o)
    }
    assert.match(card("radar"), /lun 0, mar 0, mié 0, jue 0, vie 14, sáb 15, dom 0/)
    assert.ok(card("fases").includes("Días activos · 2/7, 1/7, 2/7, 2/7"))
    assert.ok(card("balance").includes("13/12/2025 – 26/12/2025 · 10. 27/12/2025 – 09/01/2026 · 19"))
    assert.match(card("ascenso"), /Últimos 28 días · 29/)
    assert.match(card("ascenso"), /H467V53/)
  }
})
test("Las fases llenas y vacías cuentan días, independientemente de cuántos aportes haya", () => {
  const o = opts("&layout=fases")
  const counts = new Map(Array.from({ length: 14 }, (_, i) => [shift(o.today, -i), i + 2] as const))
  const svg = render(calculate(counts, o), o)
  assert.ok(svg.includes("0/7, 0/7, 7/7, 7/7"))
  assert.equal(svg.split('fill="url(#luna)"').length - 1, 2)
})
test("Cada diseño admite una única métrica y omite la serie cuando se oculta el total", () => {
  const flags = ["hide_total_contributions", "hide_current_streak", "hide_longest_streak"]
  for (const layout of layoutIds) {
    for (const visible of [0, 1, 2]) {
      const hidden = flags
        .filter((_, i) => i !== visible)
        .map((k) => `&${k}=true`)
        .join("")
      const o = opts(
        `&layout=${layout}${hidden}&current_label=Mi+racha&longest_label=Récord&short_numbers=true`,
      )
      const stats = calculate(activity, o)
      const svg = render(stats, o)
      assert.doesNotMatch(svg, unsafe)
      const detail = svg.match(/<desc id="detalle">(.+?)<\/desc>/)?.[1] ?? ""
      for (const [i, label] of [o.text.total, o.text.current, o.text.record].entries())
        assert.equal(detail.includes(label), i === visible, layout)
      if (visible !== 0) assert.equal(render({ ...stats, recent: Array(28).fill(321) }, o), svg, layout)
    }
  }
})
