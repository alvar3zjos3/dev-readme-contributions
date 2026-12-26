// La lista solo incluye la aplicación pública. Las consultas y las tarjetas nunca se escriben en la caché.
const prefix = "contributions-editor-"
const store = prefix + "VERSION_ACTUAL"
const shell = [
  "/generador",
  "/guide.js",
  "/embed.js",
  "/palette.js",
  "/rhythm.js",
  "/calendar.js",
  "/app.js",
  "/live.js",
  "/studio.js",
  "/builder.js",
  "/community.js",
  "/year.js",
  "/dashboard.js",
  "/workspace.js",
  "/editor.js",
  "/media.js",
  "/insights.js",
  "/projects.js",
  "/assist.js",
  "/space.js",
  "/src/blocks.js",
  "/src/fields.js",
  "/app.css",
  "/icon.svg",
  "/muestras.png",
  "/icon-192.png",
  "/icon-512.png",
  "/manifest.webmanifest",
  "/fuente.woff2",
  "/comunidad.json",
  "/marked.js",
  "/web-vitals.js",
  "/gifenc.js",
]
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(store).then((cache) => cache.addAll(shell))),
)
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const id of await caches.keys()) if (id.startsWith(prefix) && id !== store) await caches.delete(id)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url)
  if (req.method !== "GET" || url.origin !== self.location.origin) return
  const editor =
    req.mode === "navigate" &&
    (["/generador", "/panel", "/galeria", "/temas", "/documentacion", "/estadisticas", "/versiones"].includes(
      url.pathname,
    ) ||
      (url.pathname === "/" && !url.search))
  if (!editor && (url.search || !shell.includes(url.pathname) || url.pathname === "/generador")) return
  event.respondWith(
    (async () => {
      try {
        return await fetch(req)
      } catch {
        const cached = await (await caches.open(store)).match(editor ? "/generador" : url.pathname)
        return cached ?? Response.error()
      }
    })(),
  )
})

self.addEventListener("message", (event) => {
  if (event.origin !== self.location.origin || event.source?.type !== "window") return
  if (event.data === "actualizar") event.waitUntil(self.skipWaiting())
})
