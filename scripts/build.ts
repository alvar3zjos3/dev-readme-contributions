import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import colorsList from "../src/colors.json" with { type: "json" }
import { type Icon, icon } from "../src/icons.ts"
import labels from "../src/labels.json" with { type: "json" }
import { colorNames, paletteFor } from "../src/options.ts"
import { collection, names as highlights, themeName, themes } from "../src/themes.ts"
import { layouts, relief } from "./design.ts"

const output = join(".vercel", "output")
const fn = join(output, "functions", "index.func")
const assets = join(output, "static")
rmSync(output, { recursive: true, force: true })
mkdirSync(assets, { recursive: true })
mkdirSync(join(fn, "node_modules", "dejavu-fonts-ttf", "ttf"), { recursive: true })
const json = (path: string, data: unknown) => writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`)
json(join(output, "config.json"), {
  version: 3,
  routes: [
    {
      src: "^/(app[.]js|live[.]js|src/fields[.]js|app[.]css|icon[.]svg|fuente[.]woff2|fuente[.]txt)$",
      headers: {
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=0, must-revalidate",
        "Content-Security-Policy": "default-src 'none'",
      },
      continue: true,
    },
    { handle: "filesystem" },
    { src: "^/(?:index[.]php|generador|healthz?)?$", dest: "/index" },
  ],
})
json(join(fn, ".vc-config.json"), {
  runtime: "nodejs26.x",
  handler: "src/http.js",
  launcherType: "Nodejs",
  shouldAddHelpers: false,
  maxDuration: 20,
})
json(join(fn, "package.json"), { type: "module", private: true })
cpSync("dist/src", join(fn, "src"), { recursive: true })
mkdirSync(join(assets, "src"), { recursive: true })
copyFileSync(join("dist", "src", "fields.js"), join(assets, "src", "fields.js"))
for (const file of ["app.js", "live.js"]) copyFileSync(join("dist", "client", file), join(assets, file))
for (const file of ["app.css", "icon.svg"]) copyFileSync(join("public", file), join(assets, file))
copyFileSync("licenses/dev-readme-stats.txt", join(fn, "licencia-temas.txt"))
const fontDir = join("node_modules", "@fontsource-variable", "plus-jakarta-sans")
copyFileSync(
  join(fontDir, "files", "plus-jakarta-sans-latin-wght-normal.woff2"),
  join(assets, "fuente.woff2"),
)
copyFileSync(join(fontDir, "LICENSE"), join(assets, "fuente.txt"))
const modulePath = join("node_modules", "@resvg", "resvg-wasm")
cpSync(modulePath, join(fn, modulePath), {
  recursive: true,
  filter: (file) => !file.endsWith(".md") && !file.endsWith(".d.ts") && !file.endsWith("index.min.js"),
})
const font = join("node_modules", "dejavu-fonts-ttf")
for (const file of ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf"])
  copyFileSync(join(font, "ttf", file), join(fn, font, "ttf", file))
copyFileSync(join(font, "LICENSE"), join(fn, font, "LICENSE"))
const names = new Intl.DisplayNames(["es"], { type: "language" })
const locales = [
  "es",
  ...Object.keys(labels)
    .filter((x) => x !== "es")
    .sort(),
]
const themeInfo = (id: string) => {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error("Identificador de tema no válido.")
  const t = paletteFor(new URLSearchParams({ theme: id }))
  const tones = (Object.keys(colorNames) as (keyof typeof colorNames)[]).map(
    (key) => t[key].split(",")[1] ?? t[key],
  )
  return { palette: [tones[0], t.fire, t.ring], tones }
}
const paletas = Object.keys(highlights).map((key) => {
  const [a, b, c] = themeInfo(key).palette
  return `<button type="button" value="${key}" title="${themeName(key)}" aria-label="Tema ${themeName(key)}"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" fill="${a}"/><path d="M32 0v32H0Z" fill="${b}"/><path d="M32 17v15H17Z" fill="${c}"/></svg></button>`
})
const html = readFileSync("public/index.html", "utf8")
  .replace(/<!-- i:(\w+) -->/g, (_, name) => icon(name as Icon, 18))
  .replace("<!-- RELIEVE -->", relief())
  .replace("NOMBRES_CSS", colorsList.join(" "))
  .replace("<!-- DISENOS -->", layouts())
  .replace("<!-- PALETAS -->", paletas.join(""))
  .replace(
    "<!-- TEMAS -->",
    Object.keys(themes)
      .map((k) => {
        const { palette, tones } = themeInfo(k)
        return `<option value="${k}" data-palette="${palette.join(" ")}" data-tones="${tones.join(" ")}" data-source="${collection.has(k) ? "stats" : "local"}">${themeName(k)}</option>`
      })
      .join(""),
  )
  .replace(
    "<!-- IDIOMAS -->",
    locales.map((k) => `<option value="${k}">${names.of(k === "mal" ? "ml" : k)} (${k})</option>`).join(""),
  )
  .replace(
    "<!-- COLORES -->",
    Object.entries(colorNames)
      .map(
        ([k, label]) =>
          `<div class="tone"><label for="${k}">Color ${label}</label>
          <div class="tone-input"><input type="color" aria-label="Elegir color ${label}" data-picker="${k}"><input id="${k}" name="${k}" aria-describedby="hint-${k}" spellcheck="false" maxlength="64" placeholder="Del tema"><button type="button" class="clear" aria-label="Restaurar color ${label}" title="Usar el color del tema">${icon("limpiar", 15)}</button></div>
          <small id="hint-${k}" role="status"></small></div>`,
      )
      .join(""),
  )
writeFileSync(join(fn, "src", "index.html"), html)
console.log("Paquete de producción generado en .vercel/output.")
