import imported from "./stats-palettes.json" with { type: "json" }
import original from "./themes.json" with { type: "json" }

export type Palette = typeof original.orbita
export const themes: Record<string, Palette> = { ...original }
export const collection = new Set<string>()
// Instantánea local de dev-readme-stats, 7b382e62. Licencia en licenses/dev-readme-stats.txt.
for (const [raw, p] of Object.entries(imported)) {
  const slug = raw.toLowerCase().replaceAll("_", "-")
  const id = Object.hasOwn(original, slug) ? `stats-${slug}` : slug
  if (Object.hasOwn(themes, id)) throw new Error("Identificador de tema repetido")
  const title = `#${p.title_color}`,
    accent = `#${p.icon_color}`,
    text = `#${p.text_color}`
  const border = "border_color" in p ? `#${p.border_color}` : text
  themes[id] = {
    background: p.bg_color.includes(",") ? p.bg_color : `#${p.bg_color}`,
    border,
    stroke: border,
    ring: title,
    fire: accent,
    currStreakNum: title,
    sideNums: title,
    currStreakLabel: text,
    sideLabels: text,
    dates: text,
    excludeDaysLabel: text,
  }
  collection.add(id)
}
export const names: Record<string, string> = {
  orbita: "Órbita",
  nube: "Nube",
  ocaso: "Ocaso",
  tinta: "Tinta",
  cobalto: "Cobalto",
  cobre: "Cobre",
  lirio: "Lirio",
  rosa: "Rosa",
}
export function themeName(id: string) {
  return (
    names[id] ??
    id
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  )
}
