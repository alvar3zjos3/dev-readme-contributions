import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import themes from "../src/themes.json" with { type: "json" }

const read = (file: string) => readFileSync(file, "utf8")
let count = 0
const files = [
  "README.md",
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
const catalog = read("docs/themes.md")
for (const name of Object.keys(themes)) assert.ok(catalog.includes(`\`${name}\``), name)
console.log(`${files.length} documentos, ${count} enlaces y ${Object.keys(themes).length} temas comprobados.`)
