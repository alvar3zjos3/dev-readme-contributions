import assert from "node:assert/strict"
import { test } from "node:test"
import { aliases, resolveTheme } from "../src/aliases.ts"
import { cssColors } from "../src/colors.ts"
import { colorValue } from "../src/fields.ts"
import { languages, wording } from "../src/language.ts"
import { parse } from "../src/options.ts"
import { calculate } from "../src/streak.ts"
import { family, themes } from "../src/themes.ts"
import { clock } from "./fixture.ts"

const options = (q: string) => parse(new URLSearchParams(`user=ana&${q}`), clock())
function luminance(hex: string) {
  assert.match(hex, /^#[\da-f]{6}$/i)
  const channels = [1, 3, 5].map((i) => {
    const s = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

test("Las paletas son distintas y los textos y acentos alcanzan 4,5 a 1 sobre cada color de fondo opaco", () => {
  const keys = new Set<string>()
  for (const [id, p] of Object.entries(themes)) {
    keys.add([p.background, p.ring, p.fire].join("|"))
    if (family(p.background) === "transparente") continue
    for (const bg of p.background.split(",").filter((value) => value.startsWith("#"))) {
      const base = luminance(bg) + 0.05
      for (const value of [
        p.sideLabels,
        p.currStreakLabel,
        p.dates,
        p.excludeDaysLabel,
        p.currStreakNum,
        p.sideNums,
        p.ring,
        p.fire,
      ]) {
        const ratio = (luminance(value) + 0.05) / base
        assert.ok(Math.max(ratio, 1 / ratio) >= 4.5, `${id} · ${bg} · ${value}`)
      }
    }
  }
  assert.equal(keys.size, 522)
})

test("Los 443 alias se resuelven sin cadenas, colisiones ni pérdida de colores personalizados", () => {
  const all = new Set<string>()
  for (const [id, group] of aliases) {
    assert.ok(Object.hasOwn(themes, id))
    for (const alias of group) {
      assert.match(alias, /^[a-z0-9-]+$/)
      assert.ok(!all.has(alias) && !Object.hasOwn(themes, alias))
      all.add(alias)
      assert.equal(resolveTheme(alias.toUpperCase().replaceAll("-", "_")), id)
      assert.deepEqual(options(`theme=${alias}`).palette, themes[id])
    }
  }
  assert.equal(all.size, 443)
  assert.equal(options("theme=stats-github-dark&ring=bad123").palette.ring, "#bad123")
  assert.throws(() => options("theme=tema-que-no-existe"))
})

test("Los nombres CSS son palabras clave y no permiten expresiones ni referencias externas", () => {
  assert.equal(cssColors.size, 149)
  for (const name of cssColors) assert.equal(colorValue(name.toUpperCase(), cssColors), name)
  assert.equal(colorValue("32,SlateGrey,Rebeccapurple", cssColors, true), "32,slategrey,rebeccapurple")
  for (const value of ["currentColor", "url(#a)", "var(--color)", "greyblue", "lightlightblue", "inherit"])
    assert.equal(colorValue(value, cssColors), null)
})

test("Los idiomas resuelven ambos modos sin compartir personalizaciones", () => {
  for (const locale of languages) {
    const daily = wording(locale, false)
    const weekly = wording(locale, true)
    assert.ok(daily && weekly)
    assert.notEqual(daily.current, weekly.current, locale)
    assert.notEqual(daily.record, weekly.record, locale)
    assert.ok(Object.values(daily).every((value) => value.trim().length > 0))
  }
  assert.equal(options("locale=mal").locale, "ml")
  assert.deepEqual(options("locale=zh-Hant-TW").text, wording("zh-hant", false))
  assert.equal(options("locale=pt-BR&current_label=Ejemplo").text.current, "Ejemplo")
  assert.notEqual(options("locale=pt-BR").text.current, "Ejemplo")
  assert.throws(() => options("locale=zzz"))
})

test("Los tramos conservan los empates y los descansos seguidos con fechas desordenadas", () => {
  const o = options("exclude_days=sab,dom")
  const calendar = new Map([
    ["2026-03-06", 4],
    ["2026-02-27", 2],
    ["2026-03-08", 0],
    ["2026-03-09", 11],
  ])
  const s = calculate(calendar, o)
  assert.deepEqual(s.longestStreak, { start: "2026-02-27", end: "2026-03-01", length: 3 })
  assert.deepEqual(s.currentStreak, { start: "2026-03-06", end: "2026-03-08", length: 3 })
  assert.equal(s.totalContributions, 6)
  assert.equal(s.recent.at(-1), 0)
  assert.deepEqual(s, calculate(new Map([...calendar].reverse()), o))
  assert.throws(() => calculate(new Map([["0000-00-00", 2]]), o), RangeError)
})

test("Las ocho traducciones adicionales respetan la variante regional y no sustituyen el español", () => {
  assert.equal(options("").locale, "es")
  for (const [region, total] of Object.entries({
    "gl-ES": "Contribucións",
    "eu-ES": "Ekarpenak",
    "cs-CZ": "Příspěvky",
    "sk-SK": "Príspevky",
    "sl-SI": "Prispevki",
    "hr-HR": "Doprinosi",
    "lt-LT": "Indėlis",
    "lv-LV": "Ieguldījumi",
  })) {
    assert.equal(options("locale=" + region).text.total, total)
    assert.equal(
      options(`mode=weekly&locale=${region}`).text.record,
      wording(region.split("-")[0], true)?.record,
    )
  }
})
