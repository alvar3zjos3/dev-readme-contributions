import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import { fetchCalendar } from "./github.ts"
import { motionCss } from "./motion.ts"
import { authorize, Failure, layoutIds, type Options, parse } from "./options.ts"
import { render } from "./render.ts"
import { type Calendar, calculate } from "./streak.ts"

type Config = {
  token?: string
  users?: string
  transport?: typeof fetch
  clock?: () => Date
  timeout?: number
}
// La CSP solo admite las animaciones constantes, nunca estilos procedentes de la consulta.
const styleHashes = layoutIds
  .map((layout) => `'sha256-${createHash("sha256").update(motionCss(layout)).digest("base64")}'`)
  .join(" ")
const imagePolicy = `default-src 'none'; style-src ${styleHashes}; frame-ancestors 'none'; sandbox`
const safeHeaders = {
  "Content-Security-Policy": `default-src 'none'; script-src 'self'; style-src 'self' ${styleHashes}; font-src 'self'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cache-Control": "private, no-store",
  "Vercel-CDN-Cache-Control": "no-store",
}
export function handler(config: Config) {
  const pending = new Map<string, Promise<Calendar>>()
  const now = config.clock ?? (() => new Date())
  let until = 0
  let quota = 120
  let windowStart = Date.now()
  // Respaldo acotado y separado por opciones. Solo se usa ante fallos transitorios.
  const backup = new Map<string, { body: string | Uint8Array; type: string; synced: string }>()
  let bytes = 0
  function forget(key: string) {
    const old = backup.get(key)
    if (old) {
      bytes -= Buffer.byteLength(old.body)
      backup.delete(key)
    }
  }
  async function live(o: Options) {
    if (until > Date.now())
      throw new Failure(429, "Límite de GitHub alcanzado.", Math.ceil((until - Date.now()) / 1000))
    const key = [o.user, o.start, o.today].join(":")
    let task = pending.get(key)
    if (!task) {
      if (pending.size >= 12) throw new Failure(429, "Hay demasiadas consultas simultáneas.", 5)
      task = fetchCalendar(o, config.token, config.transport, config.timeout)
        .catch((error) => {
          if (error instanceof Failure && error.status === 429)
            until = Date.now() + (error.retry ?? 60) * 1000
          throw error
        })
        .finally(() => pending.delete(key))
      pending.set(key, task)
    }
    return calculate(await task, o)
  }
  return async (req: IncomingMessage, res: ServerResponse) => {
    let key = ""
    for (const [k, v] of Object.entries(safeHeaders)) res.setHeader(k, v)
    function send(code: number, type: string, body: string | Uint8Array) {
      res.statusCode = code
      res.setHeader("Content-Type", type)
      res.end(req.method === "HEAD" || code === 304 ? undefined : body)
    }
    const json = "application/json; charset=utf-8"
    try {
      if (req.method !== "GET" && req.method !== "HEAD") {
        res.setHeader("Allow", "GET, HEAD")
        throw new Failure(405, "Método no permitido.")
      }
      const raw = req.url ?? "/"
      if (raw.length > 4096 || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\"))
        throw new Failure(400, "Dirección no válida.")
      const { pathname, searchParams: q } = new URL(raw, "http://local.invalid")
      if (pathname === "/health" || pathname === "/healthz")
        return send(
          200,
          json,
          JSON.stringify({ estado: "disponible", configurado: Boolean(config.token?.trim()) }),
        )
      if (!["/", "/index", "/index.php", "/generador"].includes(pathname))
        throw new Failure(404, "Ruta no encontrada.")
      if (!q.size || pathname === "/generador") {
        return send(200, "text/html; charset=utf-8", readFileSync(new URL("./index.html", import.meta.url)))
      }
      const o = parse(q, now())
      authorize(o.user, config.users)
      q.sort()
      key = q.toString()
      if (Date.now() - windowStart >= 60000) {
        quota = 120
        windowStart = Date.now()
      }
      if (--quota < 0)
        throw new Failure(
          429,
          "Límite de consultas alcanzado.",
          Math.max(1, Math.ceil((windowStart + 60000 - Date.now()) / 1000)),
        )
      const stats = await live(o)
      const synced = now().toISOString()
      const svg = o.type === "json" ? "" : render(stats, o)
      const body =
        o.type === "json"
          ? JSON.stringify(stats)
          : o.type === "png"
            ? await (await import("./png.ts")).png(svg)
            : svg
      const type = o.type === "json" ? json : o.type === "png" ? "image/png" : "image/svg+xml; charset=utf-8"
      const tag = `"${createHash("sha256").update(body).digest("base64url")}"`
      res.setHeader("ETag", tag)
      res.setHeader("X-Synced-At", synced)
      res.setHeader("X-Data-Status", "actual")
      forget(key)
      // Marcamos el respaldo sin alterar la representación actual ni su ETag.
      const saved = o.type === "json" ? body : render(stats, o, synced)
      backup.set(key, { body: saved, type, synced })
      bytes += Buffer.byteLength(saved)
      while (backup.size > 64 || bytes > 8 * 1024 * 1024) {
        const oldest = backup.keys().next()
        if (oldest.done) break
        forget(oldest.value)
      }
      res.setHeader("Content-Security-Policy", imagePolicy)
      const match = req.headers["if-none-match"]
        ?.split(",")
        .some((s) => s.trim().replace(/^W\//, "") === tag || s.trim() === "*")
      send(match ? 304 : 200, type, body)
    } catch (error) {
      const failure = error instanceof Failure ? error : new Failure(500, "No se pudo generar la tarjeta.")
      if (failure.retry) res.setHeader("Retry-After", failure.retry)
      const prev = backup.get(key)
      if (failure.status === 404 || failure.status === 403) forget(key)
      if (
        prev &&
        (failure.status === 429 || failure.status === 502 || failure.status === 504) &&
        now().getTime() - Date.parse(prev.synced) < 1800000 &&
        req.headers["x-actualizacion"] !== "1"
      ) {
        res.setHeader("X-Synced-At", prev.synced)
        res.setHeader("X-Data-Status", "anterior")
        res.setHeader("X-Upstream-Status", failure.status)
        res.setHeader("Content-Security-Policy", imagePolicy)
        if (prev.type === "image/png" && typeof prev.body === "string") {
          try {
            const png = await (await import("./png.ts")).png(prev.body)
            if (
              backup.get(key) === prev &&
              bytes + png.byteLength <= 8 * 1024 * 1024 &&
              typeof prev.body === "string"
            ) {
              bytes += png.byteLength - Buffer.byteLength(prev.body)
              prev.body = png
            }
            return send(200, prev.type, png)
          } catch {
            return send(
              failure.status,
              json,
              JSON.stringify({ error: failure.message, code: failure.status }),
            )
          }
        }
        return send(200, prev.type, prev.body)
      }
      send(failure.status, json, JSON.stringify({ error: failure.message, code: failure.status }))
    }
  }
}
export default handler({ token: process.env.TOKEN, users: process.env.WHITELIST })
