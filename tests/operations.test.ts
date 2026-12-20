import assert from "node:assert/strict"
import { test } from "node:test"
import { monitor, periods, sharedQuota } from "../src/operations.ts"

test("Disponibilidad con fallos y sin muestras, duración mediana y percentil 95", async () => {
  const now = Date.now()
  const data = [
    { time: now, latency: 100, ok: true },
    { time: now - 5, latency: 500, ok: true },
    { time: now - 7, latency: 1, ok: false },
    { time: now - 86400001, latency: 90, ok: true },
  ]
  const p = periods(data, now)
  assert.deepEqual(p[0], { days: 1, samples: 3, availability: 66.67, median: 100, p95: 500 })
  assert.equal(p[1].availability, 75)
  assert.equal(periods([], now)[0].availability, null)
  const good = {
    name: "sonda-ok-415ms",
    created_at: new Date().toISOString(),
    workflow_run: { head_branch: "main" },
  }
  let calls = 0
  const get = monitor(async (url, init) => {
    assert.equal(
      String(url),
      "https://api.github.com/repos/alvar3zjos3/dev-readme-contributions/actions/artifacts?per_page=100",
    )
    assert.equal(new Headers(init?.headers).get("Authorization"), null)
    calls++
    return Response.json({ artifacts: [good, { ...good, expired: true }, { ...good, name: "ajeno" }] })
  })
  assert.equal((await get()).periods[0].median, 415)
  assert.equal((await get()).periods[0].samples, 1)
  assert.equal(calls, 1)
  for (const bad of [new Response("", { status: 500 }), new Response("x".repeat(513000)), Response.json({})])
    assert.equal((await monitor(async () => bad)()).available, false)
})
test("La cuota compartida solo admite un destino Redis válido y falla de forma cerrada", async () => {
  assert.equal(sharedQuota(), undefined)
  const host = "https://perfil.upstash.io"
  let requests = 0
  const send: typeof fetch = async (url, init) => {
    assert.equal(url, host)
    assert.equal(init?.redirect, "error")
    assert.equal(JSON.parse(String(init?.body))[0], "EVAL")
    requests++
    return Response.json({ result: 119 + requests })
  }
  const quota = sharedQuota(host, "prueba", send)
  assert.ok(quota)
  await quota()
  await assert.rejects(quota(), { status: 429 })
  await assert.rejects(sharedQuota(host + ".example.org", "prueba", send)?.() ?? Promise.resolve(), {
    status: 503,
  })
  assert.equal(requests, 2)
  for (const response of [new Response("", { status: 401 }), Response.json({ result: null })]) {
    const failed = sharedQuota(host, "prueba", async () => response)
    assert.ok(failed)
    await assert.rejects(failed(), { status: 503 })
  }
})

test("El historial no convierte ausencias o muestras futuras en éxitos", async () => {
  const { timeline } = await import("../src/operations.ts")
  const now = Date.now()
  const sample = { time: now, latency: 25, ok: false }
  const data = timeline(
    [
      sample,
      { ...sample, time: now + 5, ok: true },
      { ...sample, time: now - 5000, ok: true },
      { ...sample, time: now - 100 },
    ],
    now,
  )
  assert.equal(data.recent.length, 3)
  assert.equal(data.strikes, 2)
  assert.equal(data.lastFailure, now)
  assert.equal(data.stale, false)
  assert.equal(timeline([sample], now + 10 * 3600000).stale, true)
  assert.equal(timeline([], now).lastFailure, null)
})
test("La edición acota el intervalo y el refresco invalida las vistas del mismo perfil", async (t) => {
  const { handler } = await import("../src/http.ts")
  const { clock, listen, mock } = await import("./fixture.ts")
  let count = 0
  const api = await listen(
    handler({
      clock,
      token: "prueba",
      transport: async (url, init) => mock({ "2026-03-08": ++count, "2026-01-01": 33 }, 2024)(url, init),
    }),
  )
  t.after(api.close)
  const url = api.base + "/api/v1/card?user=ana&type=json&period="
  await fetch(url + "365")
  const editing = { headers: { "X-Edicion": "1" } }
  const before = count
  const first = await (await fetch(url + "week", editing)).json()
  assert.equal(count, before)
  assert.equal(first.totalContributions, 1)
  await fetch(url + "day")
  assert.ok(count > before)
  const next = await (await fetch(url + "week", editing)).json()
  assert.ok(next.totalContributions > first.totalContributions)
  const status = await (await fetch(api.base + "/api/v1/status")).json()
  assert.equal(status.reutilizadas, 2)
  assert.equal(status.esperaSegundos, 0)
})
test("Se admiten parches y avances menores o mayores sin saltos ni retrocesos", async () => {
  const { checkVersion, nextVersion } = await import("../scripts/version.ts")
  assert.equal(nextVersion("1.2.3", "major"), "2.0.0")
  assert.equal(nextVersion("1.2.3", "minor"), "1.3.0")
  assert.equal(nextVersion("1.2.3", "patch"), "1.2.4")
  assert.throws(() => nextVersion("1.2.3", "xxx"))
  assert.throws(() => nextVersion("1.2.3-rc0", "major"))
  checkVersion("2.7.0", "3.0.0")
  checkVersion("2.7.0", "2.7.0")
  for (const version of ["2.6.1", "4.0.0", "2.7.3", "3.0.0-rc"])
    assert.throws(() => checkVersion("2.7.0", version))
})
test("El catálogo incluye versiones estables anteriores a las diez más recientes", async () => {
  const { releases } = await import("../src/releases.ts")
  const query = releases(async (url) => {
    assert.equal(new URL(String(url)).searchParams.get("per_page"), "100")
    return Response.json(
      Array.from({ length: 18 }, (_, i) => ({
        draft: false,
        prerelease: false,
        tag_name: `v1.${i}.0`,
        published_at: "2026-01-01",
      })),
    )
  })
  assert.equal((await query()).items.length, 18)
})
