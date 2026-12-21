import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { once } from "node:events"
import { readFileSync } from "node:fs"
import { createServer } from "node:http"
import { server } from "../scripts/serve.ts"

if (process.platform !== "darwin") throw new Error("Safari requiere macOS.")
// La página de prueba llama al editor compilado, dentro del mismo origen local.
// La instalación de producción no contiene el código de comprobación.
const service = await server()
const [serve] = service.listeners("request")
const signal = AbortSignal.timeout(60000)
const { promise, resolve, reject } = Promise.withResolvers<void>()
signal.onabort = () => reject(new Error("Safari no envió el resultado de la comprobación."))
const app = createServer((req, res) => {
  if (!/Version\/[0-9.]{1,32} Safari\//.test(req.headers["user-agent"] ?? "")) {
    res.writeHead(403).end()
    return
  }
  const route = req.url?.split("?")[0]
  if (route === "/prueba" && req.method === "POST") {
    res.writeHead(204).end()
    if (req.headers["x-resultado"] === "ok") resolve()
    else reject(new Error("El estado de la interfaz en Safari no coincide con lo esperado."))
    return
  }
  if (route === "/app.js") {
    console.log("Safari solicitó el editor.")
    res.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-store" })
    res.end(`${readFileSync(".vercel/output/static/app.js", "utf8")}
   document.querySelector("#browse").click()
   const loaded=document.documentElement.lang==="es" &&
      document.querySelector("[name=layout]:checked").value==="ciudad" &&
      document.querySelectorAll("dialog[open] #choices button").length>=529
   document.querySelector("dialog[open]").close()
   document.querySelector("#open-builder").click()
   document.querySelector("#blank").click()
   document.querySelector("#pieces button[value=texto]").click()
   const parts=JSON.parse(document.querySelector("#composition").value)
   const ok=loaded && document.querySelector("#builder").open && parts.length===1 && parts[0][0]==="texto"
   await fetch("/prueba",{method:"POST",headers:{"X-Resultado":ok?"ok":"error"}})`)
    return
  }
  serve.call(service, req, res)
})
app.listen(0, "127.0.0.1")
await once(app, "listening")
try {
  const address = app.address()
  assert.ok(address && typeof address !== "string")
  execFileSync("/usr/bin/open", ["-a", "Safari", `http://127.0.0.1:${address.port}/generador?layout=ciudad`])
  await promise
  console.log("Safari abrió el editor y el catálogo.")
} finally {
  app.closeAllConnections()
  app.close()
}
