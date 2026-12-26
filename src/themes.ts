// Catálogo propio. Los tonos de cada pareja se mezclan en sRGB con el soporte elegido.
type Ink = readonly [string, string]
type Surface = readonly [string, number, number, boolean, number?]
type Swatch = readonly [string, string, string, string, string]

export type Palette = {
  background: string
  border: string
  stroke: string
  ring: string
  fire: string
  currStreakNum: string
  sideNums: string
  currStreakLabel: string
  sideLabels: string
  dates: string
  excludeDaysLabel: string
}

// Fondo, acento, gráfico, texto y fecha. Las composiciones base se dibujan a mano.
const signatures: Record<string, Swatch> = {
  Carbón: ["#080808", "#ffffff", "#bcbcbc", "#f4f4f4", "#ababab"],
  Negativo: ["#000000", "#cecece", "#ffffff", "#ffffff", "#b3b3b3"],
  Plata: ["#1c1c1c", "#e7e7e7", "#a9a9a9", "#ffffff", "#bdbdbd"],
  Acero: ["35,#050505,#222222,#101010", "#ffffff", "#b8b8b8", "#f7f7f7", "#bcbcbc"],
  Positivo: ["#f8f8f8", "#161616", "#424242", "#101010", "#575757"],
  Órbita: ["32,#131329,#1d1b3d,#2b2250", "#c1adff", "#9f8cff", "#f7f5ff", "#c7c3e6"],
  Nube: ["#f3f6fe", "#354697", "#245ec0", "#141d3b", "#4a587c"],
  Ocaso: ["#31182a", "#ffbd91", "#ff8796", "#fff1f6", "#efbed3"],
  Tinta: ["#10121d", "#cfdaff", "#91b7e5", "#f3f6ff", "#b9c3d9"],
  Cobalto: ["#0d203d", "#96c6ff", "#5db3ff", "#f0f7ff", "#b5cde5"],
  Cobre: ["#301d1a", "#ffd199", "#ff956c", "#fff6e8", "#e2bfaf"],
  Lirio: ["#f7f2ff", "#6720a8", "#9040c4", "#301748", "#614c80"],
  Rosa: ["#fff3f9", "#a21759", "#ca3066", "#461429", "#81476a"],
  Pulso: ["136,#170d30,#3b1237", "#ff9fca", "#c89bff", "#fff0ff", "#dcbde4"],
  Papel: ["#f6f9fc", "#214c87", "#a64235", "#1b283d", "#495b73"],
  Contraste: ["#070712", "#ffe88d", "#97e7fd", "#fffdf7", "#dbe1fa"],
  Navidad: ["35,#360e20,#5a1223", "#ffe2a1", "#ff98a0", "#fff7ef", "#fcd3be"],
  "Noche de Halloween": ["#1e0f25", "#ffad45", "#cb9eff", "#fff4d8", "#dec6f8"],
  Primavera: ["#fff2eb", "#a50f56", "#673398", "#331033", "#732853"],
  Verano: ["30,#0b2150,#10335c", "#ffe569", "#65ddff", "#fffaf2", "#b5e7ff"],
  Otoño: ["#311916", "#ffb368", "#ed9d9a", "#fff1d3", "#f1b294"],
  Invierno: ["#e8f5fe", "#1a4274", "#14528b", "#081d34", "#364969"],
  "Aniversario de GitHub": ["135,#150e34,#352358", "#ffda82", "#dc92ff", "#fffbec", "#e2cbfd"],
  Transparente: ["#00000000", "#7e66dd", "#357fd8", "#817faa", "#807f96"],
}

// Primer plano y actividad. No se consultan paletas de otros proyectos.
const pigments: Record<string, Ink> = {
  Zafiro: ["#266fea", "#4d94ed"],
  Iris: ["#8054ec", "#4788fc"],
  Magnolia: ["#bd4eb1", "#8054d6"],
  Arcilla: ["#cb6349", "#c24567"],
  Mandarina: ["#ee7831", "#e54760"],
  Granate: ["#b12d55", "#f78a42"],
  Coral: ["#ef596d", "#e2a04b"],
  Miel: ["#de9d21", "#c55029"],
  Trigo: ["#c89650", "#8965bc"],
  Cereza: ["#d9316d", "#ad4cb8"],
  Ciruela: ["#833da4", "#ff7476"],
  Índigo: ["#494fe0", "#c64adf"],
  Estela: ["#54a9dd", "#6857d3"],
  Glaciar: ["#3198bf", "#4881fa"],
  Marea: ["#127fa5", "#e97756"],
  Arrecife: ["#f46570", "#2694c0"],
  Cristal: ["#47b3d2", "#b06bfa"],
  Ópalo: ["#bb61e1", "#58a5c9"],
  Cometa: ["#ffa235", "#8866f3"],
  Azafrán: ["#edb120", "#397ad0"],
  Lava: ["#ea4f30", "#f69246"],
  Duna: ["#b78060", "#4581b1"],
  Titanio: ["#667696", "#69abc6"],
  Pizarra: ["#516c91", "#d08f47"],
  Algodón: ["#ed80bf", "#7090f1"],
  Violeta: ["#996aff", "#ea5789"],
  Buganvilla: ["#bc3588", "#ec7745"],
  Lavanda: ["#996cc5", "#6174c7"],
  Albaricoque: ["#e19553", "#a65390"],
  Acero: ["#487da6", "#a87754"],
}
// Base, tinte del fondo, mezcla del acento con blanco o negro, intercambio de tintas y ángulo opcional.
const surfaces: Record<string, Surface> = {
  Carbón: ["#0b1018", 0.025, 0.42, false],
  Noche: ["#101125", 0.08, 0.54, true],
  Sombra: ["#070711", 0.13, 0.53, false],
  Grafito: ["#20212b", 0.04, 0.59, true],
  Eclipse: ["#070814", 0.01, 0.67, false],
  Terciopelo: ["#1a0d26", 0.11, 0.61, true],
  Porcelana: ["#fcfdff", 0.015, 0.43, false],
  Nieve: ["#f3f6ff", 0.04, 0.49, true],
  Marfil: ["#fff9e9", 0.05, 0.46, false],
  Lino: ["#faf3f6", 0.09, 0.55, true],
  Niebla: ["#f3f4fa", 0.12, 0.52, false],
  Prisma: ["#111026", 0.12, 0.56, false, 35],
  Aurora: ["#10121a", 0.15, 0.62, true, 132],
  Nebulosa: ["#210f25", 0.08, 0.54, false, 68],
  Tormenta: ["#07182b", 0.11, 0.58, true, 167],
  Seda: ["#fff9fc", 0.1, 0.51, false, 41],
  Alba: ["#f4fcff", 0.07, 0.46, true, 115],
}

function blend(a: string, b: string, ratio: number) {
  let color = "#"
  for (const pos of [1, 3, 5]) {
    const from = Number.parseInt(a.slice(pos, pos + 2), 16)
    const to = Number.parseInt(b.slice(pos, pos + 2), 16)
    color += Math.round(from + (to - from) * ratio)
      .toString(16)
      .padStart(2, "0")
  }
  return color
}
function compose(pair: Ink, [base, tint, shade, reverse, angle]: Surface): Swatch {
  const [ink, accent] = reverse ? [pair[1], pair[0]] : pair
  const light = family(base) === "claro"
  const target = light ? "#090e25" : "#ffffff"
  const first = blend(base, ink, tint)
  const background = angle ? `${angle},${first},${base},${blend(base, accent, tint + 0.035)}` : first
  return [
    background,
    blend(ink, target, shade),
    blend(accent, target, light ? shade + 0.01 : shade - 0.06),
    blend(target, ink, 0.08),
    blend(target, accent, 0.24),
  ]
}

export const themeCounts = {
  inks: Object.keys(pigments).length,
  surfaces: Object.keys(surfaces).length,
  base: Object.keys(signatures).length,
}
export const themes: Record<string, Palette> = {}
export const names: Record<string, string> = {}
const titles = new Map<string, string>()
export function themeName(id: string) {
  return titles.get(id) ?? id
}
export function family(background: string) {
  if (background.includes(",")) return "degradado"
  if (background.endsWith("00") && background.length === 9) return "transparente"
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(background.slice(i, i + 2), 16))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 128 ? "claro" : "oscuro"
}
function register(title: string, [background, ring, fire, ink, muted]: Swatch) {
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll(" ", "-")
  if (titles.has(slug)) throw new Error("Se ha repetido un tema.")
  const surface = background.split(",")[1] ?? background
  const transparent = family(background) === "transparente"
  themes[slug] = {
    background,
    ring,
    fire,
    border: transparent ? "#8283a652" : blend(surface, ring, 0.32),
    stroke: transparent ? "#8384a556" : blend(surface, ink, 0.18),
    sideLabels: ink,
    sideNums: ink,
    currStreakNum: ring,
    currStreakLabel: ink,
    dates: muted,
    excludeDaysLabel: muted,
  }
  titles.set(slug, title)
  if (["carbon", "negativo", "plata", "acero", "positivo"].includes(slug)) names[slug] = title
}
for (const [title, swatch] of Object.entries(signatures)) register(title, swatch)
for (const [pigment, pair] of Object.entries(pigments))
  for (const [surface, recipe] of Object.entries(surfaces))
    register(`${pigment} ${surface}`, compose(pair, recipe))
