import { writeFileSync } from "node:fs"
import { icon, icons } from "../src/icons.ts"
import { layoutIds, parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import type { Stats } from "../src/streak.ts"
import { family, themes } from "../src/themes.ts"

const byBackground = Object.groupBy(Object.values(themes), (p) => family(p.background))
const catalog = Object.entries(themes)
  .map(
    ([name, p]) =>
      `| \`${name}\` | ${family(p.background)} | \`${p.background}\` | \`${p.ring}\` | \`${p.fire}\` |`,
  )
  .join("\n")
writeFileSync(
  "docs/themes.md",
  `# Catálogo de temas

En el [generador](https://dev-readme-contributions.vercel.app/), abre **Ver todos**. Puedes buscar por nombre o identificador y filtrar por fondo. Hay ${Object.keys(themes).length} temas. Si omites el parámetro, se usa Órbita. Para cambiar el tema en un enlace, añade \`&theme=nube\`. Se aceptan guiones bajos en lugar de guiones y se ignoran las mayúsculas.

El [motor de color](../src/themes.ts) combina 26 parejas de pigmentos y 17 acabados. Junto con las 12 composiciones base hay ${byBackground.oscuro?.length} fondos oscuros, ${byBackground.claro?.length} claros, ${byBackground.degradado?.length} degradados y uno transparente. En este último, comprueba el contraste sobre el fondo de tu perfil.

Los enlaces antiguos se resuelven mediante [alias de entrada](../src/aliases.ts). Por ejemplo, la tarjeta de perfil que pide \`stats-github-dark\` ahora usa \`zafiro-carbon\` y \`white\` usa \`zafiro-porcelana\`. Los colores cambian. Busca el identificador anterior en el editor para ver su sustituto y copiar la URL actualizada.

| Tema | Tipo de fondo | Fondo | Icono | Actividad |
| --- | --- | --- | --- | --- |
${catalog}

[Volver al inicio](../README.md)
`,
)
const marks = icons
  .slice(0, 9)
  .map(
    (name, i) =>
      `<g transform="translate(${44 + 68 * i} 36)" color="${i % 2 ? "#ffaf95" : "#b9afff"}">${icon(name, 34)}</g>`,
  )
writeFileSync(
  "docs/identidad.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="666" height="106" viewBox="0 0 666 106" role="img"><title>Iconos de Dev Readme Contributions</title><rect width="666" height="106" rx="18" fill="#1c1937"/>${marks.join("")}</svg>\n`,
)

// Misma instantánea pública para todos los ejemplos. No se consulta GitHub al regenerar la guía.
const snapshot: Stats = {
  recent: [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 9],
  mode: "daily",
  totalContributions: 587,
  firstContribution: "2025-07-30",
  currentStreak: { start: "2026-12-17", end: "2026-12-18", length: 2 },
  longestStreak: { start: "2026-06-15", end: "2026-06-25", length: 11 },
  excludedDays: [],
}
const gallery: Record<(typeof layoutIds)[number], string> = {
  panorama: "orbita",
  mosaico: "nube",
  lista: "ocaso",
  compacta: "violeta-grafito",
  anillo: "lirio",
  horizonte: "cobalto",
  terminal: "tinta",
  relieve: "orbita",
  radar: "cobalto",
  fases: "orbita",
  ruta: "nube",
  ascenso: "ocaso",
  billete: "cobre",
  panel: "tinta",
  medallas: "lirio",
  balance: "violeta-grafito",
}
for (const layout of layoutIds) {
  const options = parse(
    new URLSearchParams({ user: "alvar3zjos3", layout, theme: gallery[layout] }),
    new Date("2026-12-18T12:00Z"),
  )
  const name = layout === "panorama" ? "tarjeta" : layout
  writeFileSync(`docs/${name}.svg`, `${render(snapshot, options)}\n`)
}
