import { Failure } from "./options.ts"

const day = 86400000
type Sample = { time: number; latency: number; ok: boolean }
export function periods(items: Sample[], now: number) {
  return [1, 7, 21].map((days) => {
    const data = items.filter((s) => s.time <= now && now - s.time < day * days)
    const values = data
      .filter((s) => s.ok)
      .map((s) => s.latency)
      .sort((a, b) => a - b)
    return {
      days,
      samples: data.length,
      availability: data.length ? Math.round((values.length * 10000) / data.length) / 100 : null,
      median: values[Math.ceil(values.length / 2) - 1] ?? null,
      p95: values[Math.ceil(values.length * 0.95) - 1] ?? null,
    }
  })
}
export function timeline(samples: Sample[], now: number) {
  const last = samples.filter((s) => s.time <= now && now - s.time < 21 * day).sort((a, b) => b.time - a.time)
  const recent = last.slice(0, 28)
  let strikes = 0
  for (const s of last) {
    if (s.ok) break
    strikes++
  }
  return {
    recent: recent.reverse(),
    strikes,
    stale: !last.length || now - last[0].time > 9 * 3600000,
    lastFailure: last.find((s) => !s.ok)?.time ?? null,
  }
}
// Los artefactos solo aportan su nombre y su fecha. No se descargan archivos.
export function monitor(transport = fetch) {
  let next = 0,
    items: Sample[] = []
  let task: Promise<boolean> | undefined
  async function read() {
    const r = await transport(
      "https://api.github.com/repos/alvar3zjos3/dev-readme-contributions/actions/artifacts?per_page=100",
      {
        signal: AbortSignal.timeout(4500),
        redirect: "error",
        headers: { Accept: "application/vnd.github+json", "User-Agent": "dev-readme-contributions" },
      },
    )
    if (!r.ok || !r.body) throw new Error()
    const reader = r.body.getReader(),
      blocks: Uint8Array[] = []
    let total = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > 512000) {
        await reader.cancel()
        throw new Error()
      }
      blocks.push(value)
    }
    const { artifacts } = JSON.parse(Buffer.concat(blocks).toString())
    if (!Array.isArray(artifacts)) throw new Error()
    const valid: Sample[] = []
    for (const a of artifacts.slice(0, 100)) {
      const m = /^sonda-(ok|error)-(\d{1,6})ms$/.exec(a?.name)
      const time = Date.parse(a?.created_at)
      if (m && a.workflow_run?.head_branch === "main" && !a.expired && Number.isFinite(time))
        valid.push({ time, ok: m[1] === "ok", latency: Number(m[2]) })
    }
    items = valid.sort((a, b) => b.time - a.time)
    return true
  }
  return async () => {
    if (!task || Date.now() > next) {
      next = Date.now() + 600000
      task = read().catch(() => {
        next = Date.now() + 60000
        return false
      })
    }
    const available = await task
    const now = Date.now()
    return {
      available,
      latest: items[0]?.time ?? null,
      periods: periods(items, now),
      ...timeline(items, now),
    }
  }
}
// Una sola operación atómica por solicitud. La clave no contiene direcciones, tokens ni perfiles.
export function sharedQuota(url?: string, token?: string, transport = fetch) {
  if (!url && !token) return
  return async () => {
    try {
      if (!url || !token || !/^https:\/\/[a-z\d-]+\.upstash\.io\/?$/.test(url)) throw new Error()
      const now = Date.now()
      const r = await transport(url, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(1500),
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([
          "EVAL",
          "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],120) end; return n",
          1,
          `contributions:minute:${Math.floor(now / 60000)}`,
        ]),
      })
      if (!r.ok) throw new Error()
      const { result } = await r.json()
      if (!Number.isSafeInteger(result) || result < 1) throw new Error()
      if (result > 120)
        throw new Failure(
          429,
          "Límite compartido de consultas alcanzado.",
          60 - (Math.floor(now / 1000) % 60),
        )
    } catch (error) {
      if (error instanceof Failure) throw error
      throw new Failure(503, "El control de cuota compartida no está disponible.")
    }
  }
}
