import { writeFileSync } from "node:fs"
import { icon, icons } from "../src/icons.ts"
import { collection, themes } from "../src/themes.ts"

const catalog = Object.entries(themes)
  .map(
    ([name, p]) =>
      `| \`${name}\` | ${collection.has(name) ? "Dev Readme Stats" : "Contributions"} | \`${p.background}\` | \`${p.ring}\` | \`${p.fire}\` |`,
  )
  .join("\n")
writeFileSync(
  "docs/themes.md",
  `# Catálogo de temas

En el [generador](https://dev-readme-contributions.vercel.app/), abre **Ver todos**. Puedes buscar por nombre o identificador y filtrar por colección. Hay ${Object.keys(themes).length} temas. Si omites el parámetro, se usa Órbita. Para cambiar el tema en un enlace, añade \`&theme=nube\`. Se aceptan guiones bajos en lugar de guiones y se ignoran las mayúsculas.

Las ${collection.size} paletas de [Dev Readme Stats](https://github.com/alvar3zjos3/dev-readme-stats/blob/7b382e626ed39bba0cad5fd22a517b961223e720/themes/index.js) se incluyen localmente con su [licencia MIT](../licenses/dev-readme-stats.txt). Si el identificador ya existía, la versión importada lleva el prefijo \`stats-\`. Así puedes elegir entre \`dracula\` y \`stats-dracula\`. Los colores de título, icono y texto se asignan a cifras, actividad y etiquetas.

| Tema | Colección | Fondo | Icono | Actividad |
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
