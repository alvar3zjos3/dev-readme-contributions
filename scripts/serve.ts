import { readFileSync } from "node:fs"
import { createServer, type RequestListener } from "node:http"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const output = resolve(".vercel", "output")
const assets = new Map([
  ["/app.css", "text/css"],
  ["/fuente.woff2", "font/woff2"],
  ["/fuente.txt", "text/plain"],
  ["/icon.svg", "image/svg+xml"],
  ["/app.js", "text/javascript"],
  ["/src/fields.js", "text/javascript"],
  ["/live.js", "text/javascript"],
])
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
    const type = assets.get(path)
    if (type && (req.method === "GET" || req.method === "HEAD")) {
      res.writeHead(200, {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-cache",
        "Content-Security-Policy": "default-src 'none'",
      })
      res.end(req.method === "HEAD" ? undefined : readFileSync(join(output, "static", path.slice(1))))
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
