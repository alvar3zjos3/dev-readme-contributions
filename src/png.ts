import { readFileSync } from "node:fs"
import { initWasm, Resvg } from "@resvg/resvg-wasm"

const ready = initWasm(readFileSync(new URL(import.meta.resolve("@resvg/resvg-wasm/index_bg.wasm"))))
const fonts = ["DejaVuSans", "DejaVuSansMono", "DejaVuSerif"]
  .flatMap((f) => [`${f}.ttf`, `${f}-Bold.ttf`])
  .map((name) => readFileSync(new URL(import.meta.resolve(`dejavu-fonts-ttf/ttf/${name}`))))
export async function png(svg: string) {
  await ready
  const renderer = new Resvg(svg, { font: { fontBuffers: fonts, defaultFontFamily: "DejaVu Sans" } })
  try {
    const image = renderer.render()
    try {
      return Buffer.from(image.asPng())
    } finally {
      image.free()
    }
  } finally {
    renderer.free()
  }
}
