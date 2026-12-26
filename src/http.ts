import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import { account, type StudioAuth } from "./account.ts"
import { insights } from "./analysis.ts"
import { archive } from "./archive.ts"
import { effectsCss, sequenceCss } from "./art.ts"
import { fetchCalendar } from "./github.ts"
import { languages } from "./language.ts"
import { motionCss } from "./motion.ts"
import { monitor, sharedQuota } from "./operations.ts"
import { authorize, Failure, layoutIds, type Options, parse } from "./options.ts"
import { parsePanel, renderPanel } from "./panel.ts"
import { releases } from "./releases.ts"
import { cardRenderer, render } from "./render.ts"
import { pageHtml, pages } from "./site.ts"
import { storyMotion } from "./stories.ts"
import { type Calendar, calculate } from "./streak.ts"
import { themeName, themes } from "./themes.ts"
import { automaticCss, fontCss } from "./typography.ts"
import { yearMotion } from "./wrapped.ts"

const version: string = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version
type Config = {
  studio?: StudioAuth
  token?: string
  users?: string
  transport?: typeof fetch
  clock?: () => Date
  monitorTransport?: typeof fetch
  quota?: () => Promise<void>
  releaseTransport?: typeof fetch
  timeout?: number
}
// Los fotogramas se compilan desde números validados. Solo su respuesta autoriza ese estilo concreto.
const styleHashes = [
  ...new Set([storyMotion, yearMotion, automaticCss, fontCss, effectsCss, ...layoutIds.map(motionCss)]),
]
  .map((css) => `'sha256-${createHash("sha256").update(css).digest("base64")}'`)
  .join(" ")
const imagePolicy = `default-src 'none'; style-src ${styleHashes}; font-src data:; frame-ancestors 'none'; sandbox`
const safeHeaders = {
  "Content-Security-Policy": `default-src 'none'; script-src 'self'; style-src 'self' ${styleHashes}; font-src 'self' data:; img-src 'self' blob:; manifest-src 'self'; worker-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cache-Control": "private, no-store",
  "Vercel-CDN-Cache-Control": "no-store",
}
export function handler(config: Config) {
  const metrics = monitor(config.monitorTransport)
  const history = releases(config.releaseTransport)
  type Snapshot = {
    user: string
    today: string
    first: number
    calendar: Calendar
    synced: string
    at: number
  }
  const pending = new Map<string, Promise<Snapshot>>()
  const snapshots = new Map<string, Snapshot>()
  let reads = 0,
    failures = 0,
    elapsed = 0
  let reused = 0,
    joined = 0,
    fallbacks = 0
  function invalidate(user: string) {
    for (const [id, s] of snapshots) if (s.user === user) snapshots.delete(id)
  }
  let github = "sin muestras"
  function measure(start: number, result: string) {
    reads++
    github = result
    elapsed += performance.now() - start
    if (result !== "disponible") failures++
  }
  const now = config.clock ?? (() => new Date())
  let until = 0
  let quota = 120
  let windowStart = Date.now()
  // Respaldo acotado y separado por opciones. Solo se usa ante fallos transitorios.
  const backup = new Map<
    string,
    { body: string | Uint8Array; type: string; synced: string; policy: string }
  >()
  let bytes = 0
  function forget(key: string) {
    const old = backup.get(key)
    if (old) {
      bytes -= Buffer.byteLength(old.body)
      backup.delete(key)
    }
  }
  async function live(o: Options, editing: boolean) {
    if (until > Date.now())
      throw new Failure(429, "Límite de GitHub alcanzado.", Math.ceil((until - Date.now()) / 1000))
    const key = [
      o.user,
      o.insights,
      o.archive !== "off" || o.story !== "off" || o.badge !== "off",
      o.start,
      o.today,
      o.range?.previousFrom.slice(0, 4),
    ].join(":")
    let task = pending.get(key)
    const first = Number(o.range?.previousFrom.slice(0, 4) ?? o.start ?? 0)
    if (task) joined++
    if (!task && editing) {
      const saved =
        snapshots.get(key) ??
        (o.range &&
          [...snapshots.values()]
            .reverse()
            .find((s) => s.user === o.user && s.today === o.today && s.first <= first))
      if (saved && Date.now() - saved.at < 20000) {
        reused++
        return saved
      }
    }
    if (!task && !editing) invalidate(o.user)
    if (!task) {
      if (pending.size >= 12) throw new Failure(429, "Hay demasiadas consultas simultáneas.", 5)
      const start = performance.now()
      task = fetchCalendar(o, config.token, config.transport, config.timeout)
        .then((calendar) => {
          measure(start, "disponible")
          const snapshot = {
            user: o.user,
            today: o.today,
            first,
            calendar,
            synced: now().toISOString(),
            at: Date.now(),
          }
          snapshots.delete(key)
          if (snapshots.size >= 8) snapshots.delete(snapshots.keys().next().value ?? "")
          snapshots.set(key, snapshot)
          return snapshot
        })
        .catch((error) => {
          invalidate(o.user)
          measure(start, error instanceof Failure && error.status === 404 ? "disponible" : "degradado")
          if (error instanceof Failure && error.status === 429)
            until = Date.now() + (error.retry ?? 60) * 1000
          throw error
        })
        .finally(() => pending.delete(key))
      pending.set(key, task)
    }
    return task
  }
  return async (req: IncomingMessage, res: ServerResponse) => {
    let key = ""
    res.setHeader("X-Project-Version", version)
    for (const [k, v] of Object.entries(safeHeaders)) res.setHeader(k, v)
    res.setHeader("X-Robots-Tag", "noindex")
    function page(path: string, file: "index" | "portada" | "estado") {
      const template = readFileSync(new URL(`./${file}.html`, import.meta.url), "utf8")
      const html = pageHtml(template, path, req.headers.host)
      if (path !== "/estado") res.removeHeader("X-Robots-Tag")
      send(200, "text/html; charset=utf-8", html)
    }
    function send(code: number, type: string, body: string | Uint8Array) {
      res.statusCode = code
      res.setHeader("Content-Type", type)
      res.end(req.method === "HEAD" || code === 304 ? undefined : body)
    }
    const json = "application/json; charset=utf-8"
    try {
      if (req.url?.startsWith("/api/studio/")) {
        if (req.url.length > 2048) throw new Failure(400, "Dirección demasiado larga.")
        return await account(req, res, config.studio)
      }
      if (req.method !== "GET" && req.method !== "HEAD") {
        res.setHeader("Allow", "GET, HEAD")
        throw new Failure(405, "Método no permitido.")
      }
      const raw = req.url ?? "/"
      if (raw.length > 4096 || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\"))
        throw new Failure(400, "Dirección no válida.")
      const { pathname: route, searchParams: q } = new URL(raw, "http://local.invalid")
      const v3 = route.startsWith("/api/v3/")
      const pathname = v3 ? route.replace("/api/v3/", "/api/v2/") : route
      const composite = pathname === "/api/v2/panel.svg"
      const activity = route === "/api/v3/activity"
      if (route.startsWith("/api/v1/")) res.setHeader("X-Api-Version", "1")
      if (v3) res.setHeader("X-Api-Version", "3")
      if (route === "/api/v3/catalog") {
        if (q.size) throw new Failure(400, "El catálogo no admite parámetros.")
        return send(
          200,
          json,
          JSON.stringify({
            schemaVersion: 3,
            version,
            layouts: layoutIds,
            themes: Object.keys(themes).map((id) => ({ id, name: themeName(id) })),
            locales: languages,
          }),
        )
      }
      if (activity) {
        if ([...q.keys()].some((k) => !["user", "goal", "xp_per", "xp_active", "level_step"].includes(k)))
          throw new Failure(400, "Usa el perfil y las reglas de puntuación para pedir el historial.")
        q.set("insights", "true")
        q.set("type", "json")
      }
      const v2 = pathname.startsWith("/api/v2/")
      const dashboard = pathname === "/api/v2/dashboard"
      const card = activity || pathname === "/api/v2/card" || pathname === "/api/v1/card"
      if (v2 && !v3) res.setHeader("X-Api-Version", "2")
      if (pathname === "/api/v1/history" || pathname === "/api/v2/history")
        return send(200, json, JSON.stringify(await metrics()))
      if (pathname === "/api/v1/versions" || pathname === "/api/v2/versions")
        return send(200, json, JSON.stringify({ version, archive, ...(await history()) }))
      if (pathname === "/estado") return page("/estado", "estado")
      if (
        pathname === "/health" ||
        pathname === "/healthz" ||
        pathname === "/api/v1/status" ||
        pathname === "/api/v2/status"
      )
        return send(
          200,
          json,
          JSON.stringify({
            estado: "disponible",
            configurado: Boolean(config.token?.trim()),
            version,
            api: v3 ? "v3" : v2 ? "v2" : "v1",
            disponibles: ["v1", "v2", "v3"],
            github: until > Date.now() ? "en espera" : github,
            consultas: reads,
            reutilizadas: reused,
            agrupadas: joined,
            respaldos: fallbacks,
            esperaSegundos: Math.max(0, Math.ceil((until - Date.now()) / 1000)),
            fallos: failures,
            mediaMs: reads ? Math.round(elapsed / reads) : null,
            fecha: now().toISOString(),
          }),
        )
      if (pathname === "/" && [...q.keys()].every((k) => /^(?:utm_[a-z_]+|gclid|fbclid)$/.test(k)))
        return page("/", "portada")
      const editor = pathname !== "/" && pages.has(pathname)
      if (!card && !dashboard && !composite && !editor && !["/", "/index", "/index.php"].includes(pathname))
        throw new Failure(404, "Ruta no encontrada.")
      if ((!q.size && !card && !dashboard && !composite) || editor) {
        return page(editor ? pathname : "/generador", "index")
      }
      if (q.size > 100) throw new Failure(400, "Demasiados parámetros.")
      const instant = now()
      q.sort()
      const identifier = (v2 ? route + "?" : "") + q.toString()
      const panels: { config: Options; url: string }[] = []
      if (dashboard) {
        if (
          q.has("layout") ||
          q.has("blocks") ||
          q.has("wrapped") ||
          q.has("insights") ||
          q.has("type") ||
          q.getAll("layouts").length > 1
        )
          throw new Failure(400, "Elige diseños mediante layouts y un periodo compartido.")
        const ids = (q.get("layouts") ?? "calendario,logros,resumen").split(",")
        if (ids.length > 6 || new Set(ids).size !== ids.length)
          throw new Failure(400, "Elige entre uno y seis diseños distintos.")
        q.delete("layouts")
        if (!q.has("period") && !q.has("year") && !q.has("from") && !q.has("to")) q.set("period", "365")
        for (const layout of ids) {
          const options = new URLSearchParams(q)
          options.set("layout", layout)
          panels.push({
            config: parse(options, instant),
            url: (v3 ? "/api/v3/card?" : "/api/v2/card?") + options,
          })
        }
        q.set("type", "json")
      }
      const panel = composite ? parsePanel(q, instant) : undefined
      const o = panel?.source ?? parse(q, instant)
      authorize(o.user, config.users, o.peer || o.user)
      key = identifier
      if (Date.now() - windowStart >= 60000) {
        quota = 120
        windowStart = Date.now()
      }
      quota -= o.peer ? 2 : 1
      if (quota < 0)
        throw new Failure(
          429,
          "Límite de consultas alcanzado.",
          Math.max(1, Math.ceil((windowStart + 60000 - Date.now()) / 1000)),
        )
      if (config.quota) await config.quota()
      if (o.peer && config.quota) await config.quota()
      const [primary, other] = await Promise.all([
        live(o, req.headers["x-edicion"] === "1"),
        o.peer ? live({ ...o, user: o.peer }, false) : undefined,
      ])
      const { calendar } = primary
      const synced = other && other.synced < primary.synced ? other.synced : primary.synced
      const stats = calculate(calendar, o)
      if (!panel && stats.report && !o.hidden[0] && req.headers["x-actualizacion"] === "1") {
        const {
          from,
          to,
          record,
          peak,
          bestMonth,
          active,
          inactive,
          average,
          consistency,
          previous,
          change,
          projection,
          progress,
        } = stats.report
        res.setHeader(
          "X-Resumen",
          JSON.stringify({
            ...(o.layout === "calendario"
              ? { values: stats.report.values, height: o.excluded.length ? 214 : 195 }
              : {}),
            from,
            to,
            record,
            peak,
            bestMonth,
            active,
            inactive,
            average,
            consistency,
            previous,
            change,
            projection,
            progress,
            rhythm: stats.report.rhythm,
            previousFrom: stats.report.previousFrom,
            previousTo: stats.report.previousTo,
            goal: stats.report.goal,
            activeAverage: stats.report.activeAverage,
            bestWeek: stats.report.bestWeek,
          }),
        )
      }
      const draw = panel
        ? (stamp?: string) => renderPanel(calendar, panel, stamp)
        : cardRenderer(calendar, stats, o, other?.calendar)
      const svg = o.type === "json" ? "" : draw()
      const data = o.insights ? { ...stats, insights: insights(calendar, o.today, o.goal, o.scoring) } : stats
      const asJson = (stamp?: string) =>
        JSON.stringify(
          v2
            ? {
                schemaVersion: v3 ? 3 : 2,
                ...(v3 ? { version, asOf: o.today } : {}),
                user: o.user,
                period: o.period,
                data,
                ...(dashboard
                  ? {
                      cards: panels.map(({ config, url }) => ({
                        layout: config.layout,
                        url,
                        svg: render(stats, config, stamp),
                      })),
                    }
                  : {}),
              }
            : data,
        )
      const body =
        o.type === "json" ? asJson() : o.type === "png" ? await (await import("./png.ts")).png(svg) : svg
      const type = o.type === "json" ? json : o.type === "png" ? "image/png" : "image/svg+xml; charset=utf-8"
      // Dos SVG idénticos pueden tener resúmenes diferentes en el editor.
      const hash = createHash("sha256").update(body)
      const summary = res.getHeader("X-Resumen")
      if (typeof summary === "string") hash.update("\0").update(summary)
      const tag = `"${hash.digest("base64url")}"`
      res.setHeader("ETag", tag)
      res.setHeader("X-Synced-At", synced)
      res.setHeader("X-Data-Status", "actual")
      forget(key)
      // Marcamos el respaldo sin alterar la representación actual ni su ETag.
      const saved = dashboard ? asJson(synced) : o.type === "json" ? body : draw(synced)
      const sequence = sequenceCss(o)
      const policy = sequence
        ? imagePolicy.replace(
            "style-src ",
            `style-src 'sha256-${createHash("sha256").update(sequence).digest("base64")}' `,
          )
        : imagePolicy
      backup.set(key, { body: saved, type, synced, policy })
      bytes += Buffer.byteLength(saved)
      while (backup.size > 64 || bytes > 8 * 1024 * 1024) {
        const oldest = backup.keys().next()
        if (oldest.done) break
        forget(oldest.value)
      }
      res.setHeader("Content-Security-Policy", policy)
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
        fallbacks++
        res.setHeader("X-Synced-At", prev.synced)
        res.setHeader("X-Data-Status", "anterior")
        res.setHeader("X-Upstream-Status", failure.status)
        res.setHeader("Content-Security-Policy", prev.policy)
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
export default handler({
  studio: {
    origin: process.env.STUDIO_ORIGIN,
    client: process.env.STUDIO_CLIENT_ID,
    secret: process.env.STUDIO_CLIENT_SECRET,
    session: process.env.STUDIO_SESSION_SECRET,
  },
  quota: sharedQuota(process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN),
  token: process.env.TOKEN,
  users: process.env.WHITELIST,
})
