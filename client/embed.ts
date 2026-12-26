type Settings = { alt: string; align: string; width: string; profile: boolean; adaptive: boolean }
const html = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
export function embed(link: string, format: string, settings: Settings) {
  const url = new URL(link)
  const user = url.searchParams.get("user") ?? ""
  if (!["https:", "http:"].includes(url.protocol) || !/^[a-z0-9-]{1,39}$/i.test(user))
    throw new Error("URL de tarjeta no válida.")
  const variant = (theme: string) => {
    const u = new URL(link)
    u.searchParams.set("theme", theme)
    return u.href
  }
  const { profile, adaptive } = settings
  const align = ["left", "center", "right"].includes(settings.align) ? settings.align : ""
  const width = ["50%", "75%", "100%"].includes(settings.width) ? settings.width : ""
  const alt =
    settings.alt
      .replace(/[\p{Cc}\p{Bidi_Control}]/gu, " ")
      .trim()
      .slice(0, 160) || (adaptive ? "Contribuciones de " : "Racha de ") + user
  const target = "https://github.com/" + user
  const direct = adaptive ? variant("auto") : link
  const image =
    '<img src="' +
    html(adaptive ? variant("positivo") : link) +
    '" alt="' +
    html(alt) +
    '"' +
    (width ? ' width="' + width + '"' : "") +
    ">"
  const content = adaptive
    ? '<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="' +
      html(variant("carbon")) +
      '">\n  ' +
      image +
      "\n</picture>"
    : image
  const wrapped = profile ? '<a href="' + target + '">' + content + "</a>" : content
  const tag = align ? '<p align="' + align + '">\n' + wrapped + "\n</p>" : wrapped
  const text = html(alt).replace(/[\\[\]*_~\x60]/g, "\\$&")
  const md = "![" + text + "](" + link.replaceAll("(", "%28").replaceAll(")", "%29") + ")"
  const markdown = adaptive || align || width ? tag : profile ? "[" + md + "](" + target + ")" : md
  return {
    align,
    width,
    alt,
    snippet: format === "URL" ? direct : format === "HTML" ? tag : markdown,
    document: format === "HTML" ? tag : markdown,
  }
}
