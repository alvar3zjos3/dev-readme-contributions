// Palabras clave del estándar CSS Color 4, agrupadas por raíz.
// https://www.w3.org/TR/css-color-4/#named-colors
const compound: Record<string, string> = {
  blue: "alice cadet cornflower dark deepSky dodger light lightSky lightSteel medium midnight powder royal sky slate mediumSlate darkSlate steel",
  green:
    "dark darkOlive darkSea forest lawn light lightSea lime mediumSea mediumSpring pale sea spring yellow",
  red: "dark indian mediumViolet orange paleViolet",
  pink: "deep hot light",
  violet: "blue dark",
  yellow: "green light lightGoldenrod",
  orange: "dark",
  purple: "medium rebecca",
  salmon: "dark light",
  cyan: "dark light",
  turquoise: "dark medium pale",
  khaki: "dark",
  coral: "light",
  magenta: "dark",
  orchid: "dark medium",
  aquamarine: "medium",
  goldenrod: "dark pale",
}
const simple = `transparent aqua azure beige bisque black blanchedalmond brown burlywood
  chartreuse chocolate cornsilk crimson firebrick floralwhite fuchsia gainsboro ghostwhite
  gold honeydew indigo ivory lavender lavenderblush lemonchiffon
  lime linen maroon mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab
  papayawhip peachpuff peru plum rosybrown saddlebrown sandybrown seashell sienna silver
  snow tan teal thistle tomato wheat white whitesmoke antiquewhite`
export const cssColors = new Set(simple.split(/\s+/))
for (const [root, prefixes] of Object.entries(compound)) {
  cssColors.add(root)
  for (const prefix of prefixes.split(" ")) cssColors.add(prefix.toLowerCase() + root)
}
for (const tone of ["", "dark", "light", "dim", "slate", "lightslate", "darkslate"]) {
  cssColors.add(`${tone}gray`)
  cssColors.add(`${tone}grey`)
}
