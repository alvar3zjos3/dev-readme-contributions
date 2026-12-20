import assert from "node:assert/strict"
import { test } from "node:test"
import { embed } from "../client/embed.ts"

test("Inserción segura, adaptable y compatible con el código anterior", () => {
  const link = "https://sitio.test/?user=ana&layout=ciudad"
  const settings = { alt: "", align: "", width: "", profile: false, adaptive: false }
  assert.equal(embed(link, "Markdown", settings).snippet, "![Racha de ana](" + link + ")")
  const custom = { ...settings, profile: true, alt: 'Mi "año" <📈> ](otro)' }
  const markdown = embed(link, "Markdown", custom)
  assert.ok(markdown.snippet.includes("\\](otro)") && markdown.snippet.endsWith("](https://github.com/ana)"))
  const responsive = { ...custom, align: "center", width: "75%", adaptive: true }
  const html = embed(link, "Markdown", responsive).snippet
  assert.ok(html.includes('width="75%"') && html.includes('align="center"') && html.includes("<picture>"))
  assert.match(html, /&quot;año&quot; &lt;📈&gt;/)
  assert.equal(embed(link, "URL", responsive).snippet, link + "&theme=auto")
  assert.equal(embed(link, "URL", responsive).document, html)
  assert.doesNotMatch(embed(link, "HTML", { ...custom, width: "bad", align: "bad" }).snippet, /bad/)
  assert.throws(() => embed("javascript:alert(1)?user=ana", "HTML", custom))
})
