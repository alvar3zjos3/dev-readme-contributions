import { appendFileSync, writeFileSync } from "node:fs"

const start = performance.now()
let ok = false
try {
  const res = await fetch(
    "https://dev-readme-contributions.vercel.app/api/v3/card?user=alvar3zjos3&layout=calendario&type=json",
    { redirect: "error", signal: AbortSignal.timeout(18000) },
  )
  ok =
    res.ok &&
    res.headers.get("x-data-status") === "actual" &&
    (await res.json()).data?.report?.values?.length === 365
} catch {
  ok = false
}
const latency = Math.round(performance.now() - start)
const summary = `sonda-${ok ? "ok" : "error"}-${latency}ms`
writeFileSync("medicion.json", JSON.stringify({ ok, latency, time: new Date().toISOString() }))
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `name=${summary}\n`)
console.log(summary)
if (!ok) process.exitCode = 1
