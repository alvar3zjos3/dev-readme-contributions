import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { aliases } from "../src/aliases.ts"
import { cssColors } from "../src/colors.ts"
import { type Icon, icon } from "../src/icons.ts"
import { languages } from "../src/language.ts"
import { colorNames, effects, fonts, marks, paletteFor, styles } from "../src/options.ts"
import { png } from "../src/png.ts"
import { family, names as highlights, themeName, themes } from "../src/themes.ts"
import { catalogue } from "./comunidad.ts"
import { layouts, spectrum } from "./design.ts"
import { historyHtml } from "./historial.ts"

const version: string = JSON.parse(readFileSync("package.json", "utf8")).version
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("Versión de compilación no válida.")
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
      src: "^/sw[.]js$",
      headers: {
        "Content-Security-Policy": "default-src 'none'; script-src 'self'; connect-src 'self'",
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
      continue: true,
    },
    {
      src: "^/(manifest[.]webmanifest|icon-192[.]png|icon-512[.]png|app[.]js|portada[.]js|guide[.]js|embed[.]js|palette[.]js|rhythm[.]js|calendar[.]js|workspace[.]js|dashboard[.]js|year[.]js|community[.]js|live[.]js|studio[.]js|builder[.]js|src/blocks[.]js|editor[.]js|media[.]js|gifenc[.]js|gifenc[.]txt|web-vitals[.]js|web-vitals[.]txt|insights[.]js|projects[.]js|assist[.]js|space[.]js|marked[.]js|marked[.]txt|status[.]js|src/fields[.]js|comunidad[.]json|app[.]css|icon[.]svg|portada[.]svg|solar[.]svg|frecuencia[.]svg|fuente[.]woff2|fuente[.]txt)$",
      headers: {
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=0, must-revalidate",
        "Content-Security-Policy": "default-src 'none'",
      },
      continue: true,
    },
    { handle: "filesystem" },
    {
      src: "^/(?:index[.]php|generador|panel|galeria|estadisticas|temas|documentacion|versiones|estado|api/v[12]/(?:card|status|versions|history)|api/v[23]/(?:dashboard|panel[.]svg)|api/v3/(?:card|status|versions|history|activity|catalog)|api/studio/(?:session|connect|callback|project|logout|readme)|healthz?)?$",
      dest: "/index",
    },
  ],
})
json(join(fn, ".vc-config.json"), {
  runtime: "nodejs26.x",
  handler: "src/http.js",
  launcherType: "Nodejs",
  shouldAddHelpers: false,
  maxDuration: 20,
})
json(join(fn, "package.json"), { type: "module", private: true, version })
cpSync("dist/src", join(fn, "src"), { recursive: true })
mkdirSync(join(assets, "src"), { recursive: true })
copyFileSync(join("dist", "src", "blocks.js"), join(assets, "src", "blocks.js"))
copyFileSync(join("dist", "src", "fields.js"), join(assets, "src", "fields.js"))
for (const file of [
  "builder.js",
  "app.js",
  "portada.js",
  "guide.js",
  "embed.js",
  "palette.js",
  "rhythm.js",
  "calendar.js",
  "workspace.js",
  "dashboard.js",
  "year.js",
  "community.js",
  "live.js",
  "studio.js",
  "editor.js",
  "media.js",
  "insights.js",
  "projects.js",
  "assist.js",
  "space.js",
  "status.js",
])
  copyFileSync(join("dist", "client", file), join(assets, file))
copyFileSync("node_modules/gifenc/dist/gifenc.esm.js", join(assets, "gifenc.js"))
copyFileSync("node_modules/web-vitals/dist/web-vitals.js", join(assets, "web-vitals.js"))
copyFileSync("node_modules/web-vitals/LICENSE", join(assets, "web-vitals.txt"))
copyFileSync("node_modules/gifenc/LICENSE.md", join(assets, "gifenc.txt"))
copyFileSync("node_modules/marked/lib/marked.esm.js", join(assets, "marked.js"))
copyFileSync("node_modules/marked/LICENSE", join(assets, "marked.txt"))
const symbol = readFileSync("public/icon.svg", "utf8")
for (const n of [192, 512])
  writeFileSync(
    join(assets, `icon-${n}.png`),
    await png(symbol.replace("<svg ", `<svg width="${n}" height="${n}" `)),
  )
writeFileSync(
  join(assets, "sw.js"),
  readFileSync("public/sw.js", "utf8").replaceAll("VERSION_ACTUAL", version),
)
for (const file of ["app.css", "icon.svg", "manifest.webmanifest"])
  copyFileSync(join("public", file), join(assets, file))
copyFileSync("LICENSE", join(fn, "LICENSE"))
mkdirSync(join(fn, "licenses"))
for (const name of ["plus-jakarta-sans.txt", "resvg.txt", "origen-resvg.txt"])
  copyFileSync(join("licenses", name), join(fn, "licenses", name))
const fontDir = join("node_modules", "@fontsource-variable", "plus-jakarta-sans")
copyFileSync(
  join(fontDir, "files", "plus-jakarta-sans-latin-wght-normal.woff2"),
  join(assets, "fuente.woff2"),
)
mkdirSync(join(fn, fontDir, "files"), { recursive: true })
copyFileSync(
  join(assets, "fuente.woff2"),
  join(fn, fontDir, "files", "plus-jakarta-sans-latin-wght-normal.woff2"),
)
copyFileSync(join(fontDir, "LICENSE"), join(assets, "fuente.txt"))
const modulePath = join("node_modules", "@resvg", "resvg-wasm")
cpSync(modulePath, join(fn, modulePath), {
  recursive: true,
  filter: (file) => !file.endsWith(".md") && !file.endsWith(".d.ts") && !file.endsWith("index.min.js"),
})
const font = join("node_modules", "dejavu-fonts-ttf")
for (const file of ["DejaVuSans", "DejaVuSansMono", "DejaVuSerif"].flatMap((f) => [
  `${f}.ttf`,
  `${f}-Bold.ttf`,
]))
  copyFileSync(join(font, "ttf", file), join(fn, font, "ttf", file))
copyFileSync(join(font, "LICENSE"), join(fn, font, "LICENSE"))
const names = new Intl.DisplayNames(["es"], { type: "language" })
const locales = ["es", ...languages.filter((x) => x !== "es").sort()]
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
const choices = (keys: readonly string[], labels: string[]) => {
  if (keys.length !== labels.length) throw new Error("Faltan nombres en los controles del editor.")
  return keys.map((key, i) => `<option value="${i ? key : ""}">${labels[i]}</option>`).join("")
}
const iconOptions = choices(marks, [
  "Original",
  "Barras",
  "Llama",
  "Copa",
  "Calendario",
  "Reloj",
  "Cambios",
  "Ramas",
  "Marca",
  "Sol",
  "Luna",
])
const indicators = ["total", "current", "longest"].map((id, i) => {
  const name = ["Total", "Racha", "Mejor"][i]
  return `<div draggable="true" data-id="${i}"><span>⠿ ${name}</span><select name="${id}_icon" aria-label="Icono de ${name}">${iconOptions}</select><button type="button" class="square" aria-label="Subir ${name}">↑</button><button type="button" class="square" aria-label="Bajar ${name}">↓</button></div>`
})
const community = catalogue(JSON.parse(readFileSync("scripts/comunidad.json", "utf8")))
json(join(assets, "comunidad.json"), community)
const cover = community.find((item) => item.options.layout === "ciudad")
if (!cover) throw new Error("Falta el ejemplo de Ciudad 3D para la portada.")
writeFileSync(join(assets, "portada.svg"), cover.image)
const covers = [
  ["ciudad", "portada", "Ciudad 3D"],
  ["solar", "solar", "Solsticio"],
  ["ecualizador", "frecuencia", "Frecuencia"],
]
const selector = covers
  .map(([layout, asset, label], i) => {
    const sample = community.find((item) => item.options.layout === layout)
    if (!sample) throw new Error("Falta el ejemplo " + label)
    if (i) writeFileSync(join(assets, asset + ".svg"), sample.image)
    const query = new URLSearchParams(sample.options).toString().replaceAll("&", "&amp;")
    return `<button type="button" data-image="/${asset}.svg" data-query="${query}" aria-pressed="${i === 0}">${label}</button>`
  })
  .join("")
// Dos ondas de celdas dibujan el marco de las muestras, sin reutilizar los datos del perfil.
const waves = Array.from({ length: 64 }, (_, i) => {
  const h = Math.round(4 + 2 * Math.sin(i / 4) + 1.5 * Math.cos(i / 2))
  return Array.from({ length: h }, (_, j) => `M${10 * i} ${10 * j}h7v7h-7z`).join("")
}).join("")
writeFileSync(
  join(fn, "src", "portada.html"),
  readFileSync("public/portada.html", "utf8")
    .replaceAll("VERSION_ACTUAL", version)
    .replace("DATE_ACTUAL", cover.date)
    .replace("SELECTOR_PORTADA", selector)
    .replaceAll("ONDA_PORTADA", waves)
    .replace(
      "OPCIONES_PORTADA",
      new URLSearchParams({ user: "alvar3zjos3", ...cover.options }).toString().replaceAll("&", "&amp;"),
    )
    .replace(/<!-- i:(\w+) -->/g, (_, name) => icon(name as Icon, 18)),
)
const html = readFileSync("public/index.html", "utf8")
  .replaceAll("VERSION_ACTUAL", version)
  .replace(/<!-- i:(\w+) -->/g, (_, name) => icon(name as Icon, 18))
  .replace("<!-- HISTORIAL -->", () => historyHtml(readFileSync("CHANGELOG.md", "utf8"), version))
  .replace(
    "<!-- ESTILOS -->",
    choices(styles, [
      "Original",
      "Aurora",
      "Nebulosa",
      "Cyberpunk",
      "Cristal",
      "Holograma",
      "Minimalista",
      "Retro Arcade",
      "Plano técnico",
      "Galaxia",
      "Cristal líquido",
      "Espacio profundo",
      "Pixel Art",
    ]),
  )
  .replace("<!-- FUENTES -->", choices(fonts, ["Sans", "Plus Jakarta", "Monoespaciada", "Serif"]))
  .replace(
    "<!-- EFECTOS -->",
    choices(effects, [
      "Del diseño",
      "Neón",
      "Partículas",
      "Contador",
      "Recorrido",
      "Pulso",
      "Degradado",
      "Dibujar gráfico",
      "Por semanas",
      "Profundidad",
      "Luz en movimiento",
      "Transición",
      "Celebrar meta",
      "Lluvia",
      "Nieve",
    ]),
  )
  .replace("<!-- METRICAS -->", indicators.join(""))
  .replace("<!-- ESPECTRO -->", spectrum())
  .replace("NOMBRES_CSS", [...cssColors].join(" "))
  .replace("<!-- DISENOS -->", layouts())
  .replace("<!-- PALETAS -->", paletas.join(""))
  .replace(
    "<!-- TEMAS -->",
    Object.keys(themes)
      .map((k) => {
        const { palette, tones } = themeInfo(k)
        return `<option value="${k}" data-palette="${palette.join(" ")}" data-background="${themes[k].background}" data-tones="${tones.join(" ")}" data-source="${family(themes[k].background)}" data-aliases="${aliases.get(k)?.join(" ") ?? ""}">${themeName(k)}</option>`
      })
      .join(""),
  )
  .replace(
    "<!-- IDIOMAS -->",
    locales.map((k) => `<option value="${k}">${names.of(k)} (${k})</option>`).join(""),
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
writeFileSync(
  join(fn, "src", "estado.html"),
  readFileSync("public/estado.html", "utf8").replaceAll("VERSION_ACTUAL", version),
)
writeFileSync(join(fn, "src", "index.html"), html)
console.log("Paquete de producción generado en .vercel/output.")
