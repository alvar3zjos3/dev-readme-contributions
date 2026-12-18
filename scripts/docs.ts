import { writeFileSync } from "node:fs"
import { icon, icons } from "../src/icons.ts"
import themes from "../src/themes.json" with { type: "json" }

const catalog = Object.entries(themes)
  .map(([name, p]) => `| \`${name}\` | \`${p.background}\` | \`${p.ring}\` | \`${p.fire}\` |`)
  .join("\n")
writeFileSync(
  "docs/themes.md",
  `# Catálogo de temas

Elige el tema en el generador o añade \`&theme=papel\` al enlace. Se aceptan guiones bajos en lugar de guiones y se ignoran las mayúsculas. Los tres diseños propios son \`pulso\`, \`papel\` y \`contraste\`. Los demás mantienen los identificadores compatibles.

| Tema | Fondo | Icono | Actividad |
| --- | --- | --- | --- |
${catalog}

[Volver al inicio](../README.md)
`,
)
const marks = icons.map(
  (name, i) =>
    `<g transform="translate(${44 + 68 * i} 36)" stroke="${i % 2 ? "#84e1d5" : "#bcfa77"}">${icon(name, 34)}</g>`,
)
writeFileSync(
  "docs/identidad.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="666" height="106" viewBox="0 0 666 106" role="img"><title>Iconos de Dev Readme Contributions</title><rect width="666" height="106" rx="18" fill="#111f26"/>${marks.join("")}</svg>\n`,
)
