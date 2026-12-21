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
