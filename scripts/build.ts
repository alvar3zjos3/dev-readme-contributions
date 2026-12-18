import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { icon } from "../src/icons.ts"
import labels from "../src/labels.json" with { type: "json" }
import { colorNames } from "../src/options.ts"
import themes from "../src/themes.json" with { type: "json" }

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
      src: "^/(app[.]js|live[.]js|app[.]css|icon[.]svg)$",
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
for (const file of ["app.js", "live.js"]) copyFileSync(join("dist", "client", file), join(assets, file))
for (const file of ["app.css", "icon.svg"]) copyFileSync(join("public", file), join(assets, file))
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
const paletas = (["pulso", "papel", "contraste", "radical", "tokyonight", "dracula", "gruvbox"] as const).map(
  (key) => {
    const theme = themes[key]
    return `<button type="button" value="${key}" title="${key}" aria-label="Tema ${key}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" fill="${theme.background}"/><path d="M24 0v24H0Z" fill="${theme.ring}"/></svg></button>`
  },
)
const html = readFileSync("public/index.html", "utf8")
  .replace("<!-- REPOSITORIO -->", icon("repositorio"))
  .replace("<!-- SINCRONIZAR -->", icon("sincronizar", 16))
  .replace("<!-- VACIO -->", icon("aportes", 40))
  .replace("<!-- PALETAS -->", paletas.join(""))
  .replace(
    "<!-- TEMAS -->",
    Object.keys(themes)
      .map((k) => `<option value="${k}">${k}</option>`)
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
          `<label>${label}<input name="${k}" placeholder="${k === "background" ? "112233 o 45,112233,335577" : "Color del tema"}" maxlength="64"></label>`,
      )
      .join(""),
  )
writeFileSync(join(fn, "src", "index.html"), html)
console.log("Paquete de producción generado en .vercel/output.")
