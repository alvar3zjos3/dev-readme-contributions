import assert from "node:assert/strict"
import { readFileSync, writeFileSync } from "node:fs"
export function nextVersion(old: string, bump: string) {
  assert.match(old, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
  const index = ["major", "minor", "patch"].indexOf(bump)
  assert.ok(index >= 0, "Elige major, minor o patch.")
  const parts = old.split(".").map(Number)
  assert.ok(parts.every((n) => Number.isSafeInteger(n + 1)))
  return parts.map((n, i) => (i === index ? n + 1 : i > index ? 0 : n)).join(".")
}
export function checkVersion(old: string, current: string) {
  assert.ok(
    current === old || ["major", "minor", "patch"].some((bump) => nextVersion(old, bump) === current),
    "La versión debe avanzar un único paso semántico.",
  )
}
if (import.meta.main) {
  const [step, subject, ...notes] = process.argv.slice(2)
  const read = (file: string) => readFileSync(file, "utf8")
  const current: string = JSON.parse(read("package.json")).version
  if (step === "check") {
    checkVersion(subject, current)
  } else {
    const next = nextVersion(current, step)
    assert.ok(
      subject && notes.length && [subject, ...notes].every((s) => s.trim() && !/\p{Cc}/u.test(s)),
      "Indica un título y al menos una novedad en español.",
    )
    const docs = new Map<string, string>()
    for (const name of ["package.json", "package-lock.json", "README.md"]) {
      const content = read(name)
      const marker = name === "README.md" ? "badge/versi%C3%B3n-v" + current + "-" : `"version": "${current}"`
      assert.equal(content.split(marker).length, name === "package-lock.json" ? 3 : 2)
      docs.set(name, content.replaceAll(marker, marker.replace(current, next)))
    }
    const log = read("CHANGELOG.md")
    const header = "# Historial de cambios\n"
    assert.ok(log.startsWith(header) && !log.includes("## v" + next + " · "))
    docs.set(
      "CHANGELOG.md",
      header +
        `\n## v${next} · ${subject}\n\n${notes.map((n) => "- " + n).join("\n")}\n` +
        log.slice(header.length),
    )
    for (const [name, content] of docs) writeFileSync(name, content)
    console.log(`Preparada v${next}. Revisa los cambios antes de abrir el PR.`)
  }
}
