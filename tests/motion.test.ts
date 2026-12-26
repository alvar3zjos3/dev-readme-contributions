import assert from "node:assert/strict"
import { test } from "node:test"
import { motionCss } from "../src/motion.ts"
import { layoutIds, parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import { calculate } from "../src/streak.ts"
import { clock } from "./fixture.ts"

const image = (params: string) => {
  const o = parse(new URLSearchParams("user=ana&" + params), clock())
  return render(calculate(new Map([[o.today, 5]]), o), o)
}
test("Una coreografía por diseño y controles compatibles con las URL anteriores", () => {
  assert.equal(new Set(layoutIds.map(motionCss)).size, layoutIds.length)
  const short = image("speed=2&intensity=high&duration=4&delay=1&loop=false&easing=ease-in")
  assert.equal(
    short,
    image(
      "animation_speed=2&animation_intensity=high&animation_duration=4&delay=1&loop=false&easing=ease-in",
    ),
  )
  assert.match(short, /ritmo doble t4 high control espera espera1 veces1 curva-ease-in/)
  for (const q of [
    "speed=1&animation_speed=2",
    "delay=11",
    "loop=-1",
    "easing=url(x)",
    "animation_seed=-1",
    "animation_seed=1000000",
  ])
    assert.throws(() => image(q))
})
test("Partículas repetibles, objetivo cumplido, semanas, trazado y transición de estadísticas", () => {
  const q = "animation=snow&animation_seed=18"
  assert.equal(image(q), image(q))
  assert.notEqual(image(q), image(q + "0"))
  assert.match(image("animation=rain"), /class="mota caida/)
  assert.match(image("animation=celebrate&goal=5"), /class="mota confeti/)
  assert.doesNotMatch(image("animation=celebrate&goal=6"), /class="mota confeti/)
  assert.match(image("animation=draw"), /class="dibujo"/)
  assert.match(image("animation=transition"), /class="relevo s17"/)
  const calendar = "layout=calendario&animation=weeks&year=2024"
  assert.equal(image(calendar).match(/class="semana s/g)?.length, 53)
  for (const variant of ["&disable_animations=true", "&type=png"])
    assert.doesNotMatch(image(calendar + variant), /@keyframes|class="semana/)
})

test("Los fotogramas admiten solo transformaciones numéricas, ordenadas y acotadas", () => {
  const start = "0,0,0,100,0,100",
    end = "100,0,0,100,0,100",
    middle = "50,-5,2,95,-3,75"
  const sequence = [start, middle, end].join(";")
  const svg = image("keyframes=" + sequence)
  const custom = svg.match(/class="trayecto"/)
  assert.ok(custom)
  const id = svg.match(/\.trayecto\{[^}]*animation:([\w-]+)/)?.[1]
  assert.ok(id)
  for (const layout of layoutIds) {
    const composed = image("layout=" + layout + "&keyframes=" + sequence)
    const animations = [...composed.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1])
    assert.equal(animations.filter((name) => name === id).length, 1, layout)
  }
  assert.match(svg, /50%\{transform:translate\(-5px,2px\) scale\(0.95\) rotate\(-3deg\);opacity:0.75\}/)
  assert.match(
    image("keyframes=" + sequence + "&speed=2&delay=1&loop=false&easing=linear"),
    /animation:trayectoStudio 2s linear 1s 1 both/,
  )
  assert.doesNotMatch(image("keyframes=" + sequence + "&disable_animations=true"), /trayecto|trayectoStudio/)
  assert.doesNotMatch(image("keyframes=" + sequence + "&type=png"), /trayecto|trayectoStudio/)
  for (const s of [
    start,
    middle + ";" + end,
    start + ";" + middle,
    sequence + ";" + end,
    "0,0,0,1,1,1;" + end,
    sequence.replace("-5", "url(bad)"),
    sequence.replace("-3", "11"),
    sequence.replace("95", ""),
    "1".repeat(193),
  ]) {
    assert.throws(() => image("keyframes=" + encodeURIComponent(s)), /fotogramas/)
  }
})
