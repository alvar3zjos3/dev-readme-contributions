import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { layoutIds } from "../src/options.ts"
import { themes } from "../src/themes.ts"

const read = (file: string) => readFileSync(file, "utf8")
let count = 0
const files = [
  "README.md",
  "LICENCIA.md",
  "CONTRIBUTING.md",
  "CODE_OF_CONDUCT.md",
  "SECURITY.md",
  "CHANGELOG.md",
  ...[".github", "docs"].flatMap((root) =>
    readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((path) => path.endsWith(".md"))
      .map((path) => join(root, path)),
  ),
]
for (const file of files) {
  const text = read(file).replace(/```[\s\S]*?```/g, "")
  assert.ok(text.trim().length > 80, file)
  for (const [, href] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    count++
    if (/^https:\/\//.test(href)) {
      const url = new URL(href)
      assert.ok(!url.username && !url.password)
      if (url.hostname === "github.com" && url.pathname.startsWith("/alvar3zjos3/dev-readme-contributions")) {
        const [, , repo, kind, ref] = url.pathname.split("/")
        assert.equal(repo, "dev-readme-contributions", href)
        if (kind === "tree" || kind === "blob") assert.equal(ref, "main", href)
      }
      continue
    }
    const [name, anchor] = href.split("#")
    const path = name ? resolve(dirname(file), decodeURIComponent(name)) : file
    assert.ok(statSync(path).isFile(), href)
    if (anchor) {
      const headings = [...read(path).matchAll(/^#+ (.*)$/gm)].map((m) =>
        m[1]
          .toLowerCase()
          .replace(/[^\p{L}\d -]/gu, "")
          .trim()
          .replaceAll(" ", "-"),
      )
      assert.ok(headings.includes(anchor), href)
    }
  }
}
const readme = read("README.md")
const { user, synced, captures } = JSON.parse(read("docs/perfil.json"))
assert.equal(user, "alvar3zjos3")
assert.ok(
  readme.includes(`@${user} · ${new Date(synced).toISOString().slice(0, 10)} (UTC)`),
  "Revisa la fecha de la galería.",
)
for (const name of ["constructor", "generador", "movil", "panel-editor"]) {
  const file = `docs/${name}.png`
  assert.equal(
    createHash("sha256").update(readFileSync(file)).digest("hex"),
    captures[file],
    `Renueva ${file} con npm run docs:perfil.`,
  )
}
for (const file of files) {
  const guide = read(file)
  assert.doesNotMatch(guide, /@ejemplo\b/i, file)
  for (const [href] of guide.matchAll(/https:\/\/dev-readme-contributions\.vercel\.app\/[^)\s`]+/g)) {
    const login = new URL(href).searchParams.get("user")
    if (login) assert.equal(login, user, href)
  }
}
const version: string = JSON.parse(read("package.json")).version
assert.ok(readme.includes(`badge/versi%C3%B3n-v${version}-`), "Actualiza la insignia del README.")
assert.ok(
  read("CHANGELOG.md")
    .split(/\r?\n/)
    .some((line) => line.split(" · ")[0] === `## v${version}`),
  "Falta la versión del proyecto en el historial.",
)
const milestones = [...read("CHANGELOG.md").matchAll(/^## v(\d+\.\d+\.\d+) · /gm)].map((m) => m[1])
const matrix = [...read("docs/hoja-de-ruta.md").matchAll(/^\| (\d+\.\d+(?:\.\d+)?)\s*\| (.+)$/gm)]
const covered = matrix.map(([, label, evidence]) => {
  assert.match(evidence, /\]\(\S+\)/, `Añade una comprobación para la versión ${label}.`)
  return label.split(".").length === 2 ? label + ".0" : label
})
assert.deepEqual(covered, milestones.reverse(), "Actualiza la matriz de funciones y pruebas por versión.")
const notices = (file: string) => read(file).match(/^Copyright .+$/gm)
assert.deepEqual(notices("LICENCIA.md"), notices("LICENSE"), "Los avisos de autoría deben coincidir.")
for (const id of layoutIds) {
  const example = `docs/${id === "panorama" ? "tarjeta" : id}.svg`
  const svg = read(example)
  assert.ok(svg.includes(`@${user}</title>`) && svg.includes(`>@${user}</text>`), example)
  assert.ok(readme.includes(`](${example})`), example)
  if (id !== "panorama") assert.ok(readme.includes(`&layout=${id}`), id)
}
const catalog = read("docs/themes.md")
for (const name of Object.keys(themes)) assert.ok(catalog.includes(`\`${name}\``), name)
console.log(
  `${files.length} documentos, ${count} enlaces, ${layoutIds.length} diseños y ${Object.keys(themes).length} temas comprobados.`,
)
