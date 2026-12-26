import { existsSync, readFileSync } from "node:fs"
import { escapeXml } from "./svg.ts"
import { themes } from "./themes.ts"

// Solo se incrusta el archivo latino local cuando se pide expresamente esa fuente.
const local = new URL(
  "../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  import.meta.url,
)
export const fontCss = existsSync(local)
  ? `@font-face{font-family:"Plus Jakarta Sans";font-weight:200 800;src:url(data:font/woff2;base64,${readFileSync(local).toString("base64")}) format("woff2")}`
  : ""
export const jakarta = fontCss
  ? `<metadata>${escapeXml(readFileSync(new URL("../licenses/plus-jakarta-sans.txt", import.meta.url), "utf8"))}</metadata><style>${fontCss}</style>`
  : ""

// Coincidencias exactas con la paleta predeterminada. Se respetan los demás colores personalizados.
const light = new Map<string, string>()
for (const key of Object.keys(themes.carbon) as (keyof typeof themes.carbon)[]) {
  if (key !== "background") light.set(themes.carbon[key], themes.positivo[key])
}
export const automaticCss = `@media (prefers-color-scheme:light){[fill="${themes.carbon.background}"]{fill:${themes.positivo.background}}${[...light].map(([dark, day]) => ["fill", "color", "stroke", "stop-color"].map((attr) => `[${attr}="${dark}"]{${attr}:${day}}`).join("")).join("")}}`
