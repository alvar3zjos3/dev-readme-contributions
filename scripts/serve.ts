import { readFileSync } from "node:fs"
import { createServer, type RequestListener } from "node:http"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const output = resolve(".vercel", "output")
const assets = new Map([
  ["/robots.txt", "text/plain; charset=utf-8"],
  ["/sitemap.xml", "application/xml; charset=utf-8"],
  ["/compartir.png", "image/png"],
  ["/comunidad.json", "application/json"],
  ["/sw.js", "text/javascript"],
  ["/manifest.webmanifest", "application/manifest+json"],
  ["/muestras.png", "image/png"],
  ["/icon-192.png", "image/png"],
  ["/icon-512.png", "image/png"],
  ["/app.css", "text/css"],
  ["/fuente.woff2", "font/woff2"],
  ["/fuente.txt", "text/plain"],
  ["/icon.svg", "image/svg+xml"],
  ["/marked.js", "text/javascript"],
  ["/marked.txt", "text/plain"],
  ["/insights.js", "text/javascript"],
  ["/projects.js", "text/javascript"],
  ["/assist.js", "text/javascript"],
  ["/space.js", "text/javascript"],
  ["/media.js", "text/javascript"],
  ["/gifenc.js", "text/javascript"],
  ["/web-vitals.txt", "text/plain"],
  ["/web-vitals.js", "text/javascript"],
  ["/gifenc.txt", "text/plain"],
  ["/editor.js", "text/javascript"],
  ["/builder.js", "text/javascript"],
  ["/src/blocks.js", "text/javascript"],
  ["/community.js", "text/javascript"],
  ["/year.js", "text/javascript"],
  ["/dashboard.js", "text/javascript"],
  ["/workspace.js", "text/javascript"],
  ["/portada.svg", "image/svg+xml"],
  ["/solar.svg", "image/svg+xml"],
  ["/frecuencia.svg", "image/svg+xml"],
  ["/portada.js", "text/javascript"],
  ["/guide.js", "text/javascript"],
  ["/embed.js", "text/javascript"],
  ["/palette.js", "text/javascript"],
  ["/rhythm.js", "text/javascript"],
  ["/calendar.js", "text/javascript"],
  ["/app.js", "text/javascript"],
  ["/src/fields.js", "text/javascript"],
  ["/studio.js", "text/javascript"],
  ["/status.js", "text/javascript"],
  ["/live.js", "text/javascript"],
])
// Las rutas de disco se obtienen del catálogo estático durante el arranque.
const files = new Map(
  Array.from(assets, ([name, type]) => [name, { type, file: join(output, "static", name.slice(1)) }]),
)
const log = (evento: string, info: Record<string, string | number> = {}) =>
  console.log(JSON.stringify({ fecha: new Date().toISOString(), evento, ...info }))
export async function server() {
  const url = pathToFileURL(join(output, "functions", "index.func", "src", "http.js"))
  const app: RequestListener = (await import(url.href)).default
  return createServer({ requestTimeout: 15000, headersTimeout: 10000 }, (req, res) => {
    const start = Date.now()
    res.on("finish", () => {
      if (res.statusCode >= 400)
        log("Solicitud rechazada", { estado: res.statusCode, ms: Date.now() - start })
    })
    const path = req.url?.split("?")[0] ?? ""
    const asset = files.get(path)
    if (asset && (req.method === "GET" || req.method === "HEAD")) {
      res.writeHead(200, {
        "Content-Type": asset.type,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-cache",
        "Content-Security-Policy":
          path === "/sw.js"
            ? "default-src 'none'; script-src 'self'; connect-src 'self'"
            : "default-src 'none'",
      })
      res.end(req.method === "HEAD" ? undefined : readFileSync(asset.file))
    } else app(req, res)
  })
}
if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Puerto no válido.")
  if (process.env.NODE_ENV === "production" && !process.env.TOKEN?.trim())
    throw new Error("Falta configurar TOKEN en producción.")
  const app = await server()
  app.listen(port, "0.0.0.0", () => log("Servidor disponible", { puerto: port }))
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => {
      log("Cerrando servidor")
      app.close()
      setTimeout(() => app.closeAllConnections(), 12000).unref()
    })
}
