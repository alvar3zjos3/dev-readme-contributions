import { readFileSync, writeFileSync } from "node:fs"
import { icon, icons } from "../src/icons.ts"
import { layoutIds, parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import { calculate, type Stats } from "../src/streak.ts"
import { family, themeCounts, themes } from "../src/themes.ts"
import { gallery } from "./design.ts"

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

En el [generador](https://dev-readme-contributions.vercel.app/generador), abre **Ver todos**. Puedes buscar por nombre o identificador y filtrar por fondo. Hay ${Object.keys(themes).length} temas. El editor empieza con Carbón. Las tarjetas sin tema usan Carbón. Elige \`theme=orbita\` para recuperar la paleta anterior. Para cambiar el tema en un enlace, añade \`&theme=nube\`. Se aceptan guiones bajos en lugar de guiones y se ignoran las mayúsculas.

El [motor de color](../src/themes.ts) combina ${themeCounts.inks} parejas de pigmentos y ${themeCounts.surfaces} acabados. Junto con las ${themeCounts.base} composiciones base hay ${byBackground.oscuro?.length} fondos oscuros, ${byBackground.claro?.length} claros, ${byBackground.degradado?.length} degradados y uno transparente. En este último, comprueba el contraste sobre el fondo de tu perfil.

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
      `<g transform="translate(${44 + 68 * i} 36)" color="${i % 2 ? "#ffffff" : "#ababab"}">${icon(name, 34)}</g>`,
  )
writeFileSync(
  "docs/identidad.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="666" height="106" viewBox="0 0 666 106" role="img"><title>Iconos de Dev Readme Contributions</title><rect width="666" height="106" rx="18" fill="#080808"/>${marks.join("")}</svg>\n`,
)

const profile: { user: string; synced: string; history: Stats; counts: Record<string, number> } = JSON.parse(
  readFileSync("docs/perfil.json", "utf8"),
)
const calendar = new Map(Object.entries(profile.counts))
for (const layout of layoutIds) {
  const options = parse(
    new URLSearchParams({ user: profile.user, layout, theme: gallery[layout] }),
    new Date(profile.synced),
  )
  const name = layout === "panorama" ? "tarjeta" : layout
  writeFileSync(
    `docs/${name}.svg`,
    `${render(options.range ? calculate(calendar, options) : profile.history, options)}\n`,
  )
}

const recap = parse(new URLSearchParams({ user: profile.user, wrapped: "readme" }), new Date(profile.synced))
writeFileSync("docs/anual.svg", render(calculate(calendar, recap), recap) + "\n")
