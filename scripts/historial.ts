import { archive } from "../src/archive.ts"

function escapeText(s: string) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
}
export function historyHtml(log: string, current: string) {
  const dates = new Map<string, string>(archive.map((r) => [r.tag, r.date]))
  const seen = new Set<string>()
  const rows: string[] = []
  for (const part of log.split(/^## /m)) {
    const [heading, ...lines] = part.split(/\r?\n/)
    const match = /^(v\d+\.\d+\.\d+) · (.+)$/.exec(heading)
    if (!match) continue
    const [, tag, title] = match
    if (seen.has(tag)) throw new Error("Versión duplicada en el historial.")
    seen.add(tag)
    const date = dates.get(tag)
    const notes = lines
      .filter((line) => line.startsWith("- "))
      .map((line) =>
        escapeText(
          line
            .slice(2)
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
            .replaceAll("**", "")
            .replaceAll("\u0060", ""),
        ),
      )
    const mark = date ? "Archivo · " + date : tag === "v" + current ? "Instalada" : "Historial"
    rows.push(
      '<li data-tag="' +
        tag +
        '"><details' +
        (tag === "v" + current ? " open" : "") +
        "><summary><strong>" +
        tag +
        "</strong><span>" +
        escapeText(title) +
        "</span></summary><ul>" +
        notes.map((n) => "<li>" + n + "</li>").join("") +
        '</ul></details><div class="source">' +
        mark +
        "</div></li>",
    )
  }
  if (!seen.has("v" + current) || archive.some((r) => !seen.has(r.tag)))
    throw new Error("Faltan versiones en el historial.")
  return rows.join("")
}
