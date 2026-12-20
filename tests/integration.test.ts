import assert from "node:assert/strict"
import { test } from "node:test"
import { refresh, retryDelay } from "../client/live.ts"
import { fetchCalendar } from "../src/github.ts"
import { handler } from "../src/http.ts"
import { parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import { calculate } from "../src/streak.ts"
import { clock, listen, mock, payload } from "./fixture.ts"

const token = "valor-reservado"
const o = parse(new URLSearchParams("user=Ana"), clock())
test("Ventanas anuales paginadas, dos trabajadores y comparación con el calendario completo", async () => {
  const sizes: number[] = []
  let running = 0,
    peak = 0
  const days = await fetchCalendar(o, token, async (url, init) => {
    assert.equal(url, "https://api.github.com/graphql")
    assert.equal(init?.redirect, "error")
    const body = JSON.parse(String(init?.body))
    assert.equal(body.variables.login, "ana")
    assert.doesNotMatch(body.query, /ana/i)
    sizes.push((body.query.match(/y\d{4}:/g) ?? []).length)
    peak = Math.max(peak, ++running)
    await new Promise((r) => setTimeout(r, 5))
    running--
    return Response.json(payload(body.query, { "2024-02-29": 7 }, 2017))
  })
  assert.equal(peak, 2)
  assert.deepEqual(sizes, [1, 4, 4, 1])
  assert.equal(days.get("2024-02-29"), 7)
  assert.equal(days.has("2026-03-09"), false)
  const current = await fetchCalendar({ ...o, start: 2026 }, token, mock({}, 2009))
  assert.equal(current.size, 67)
})
test("Cambios reales de respuesta, altas y bajas de años anteriores, ETag y 304", async (t) => {
  const counts: Record<string, number> = { "2025-07-01": 2 }
  let now = clock()
  const app = await listen(handler({ clock: () => now, token, transport: mock(counts, 2024) }))
  t.after(app.close)
  const url = `${app.base}/?user=ana&type=json`
  const get = (tag: string) => fetch(url, { headers: { "If-None-Match": tag } })
  const first = await get("")
  assert.equal((await first.json()).totalContributions, 2)
  const tag = String(first.headers.get("etag"))
  assert.match(tag, /^"/)
  now = new Date(+now + 1000)
  const same = await get(`W/${tag}`)
  assert.equal(same.status, 304)
  assert.equal(same.headers.get("x-synced-at"), now.toISOString())
  assert.equal(await same.text(), "")
  for (const n of [4, 0, 9]) {
    counts["2025-07-01"] = n
    const update = await get(tag)
    assert.equal(update.status, 200)
    assert.notEqual(update.headers.get("etag"), tag)
    assert.equal((await update.json()).totalContributions, n)
  }
})
test("Un servidor GraphQL HTTP real con datos controlados entrega SVG, PNG y JSON", async (t) => {
  const upstream = await listen(async (req, res) => {
    let raw = ""
    for await (const chunk of req) raw += chunk
    const { query } = JSON.parse(raw)
    res.end(JSON.stringify(payload(query, { "2026-03-07": 7 })))
  })
  t.after(upstream.close)
  const app = await listen(handler({ token, clock, transport: (_, init) => fetch(upstream.base, init) }))
  t.after(app.close)
  for (const type of ["svg", "png", "json"]) {
    const response = await fetch(`${app.base}/?user=ana&type=${type}`)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get("x-data-status"), "actual")
    assert.match(response.headers.get("cache-control") ?? "", /no-store/)
    assert.match(response.headers.get("content-security-policy") ?? "", /default-src 'none'/)
    assert.equal(response.headers.get("access-control-allow-origin"), null)
    const body = Buffer.from(await response.arrayBuffer())
    assert.ok(!body.includes(token))
    if (type === "png") {
      assert.equal(body.readUInt32BE(), 0x89504e47)
      assert.equal(body.readUInt32BE(16), 495)
    }
    if (type === "svg") assert.match(body.toString(), /Contribuciones: 7/)
    if (type === "json") assert.equal(JSON.parse(body.toString()).totalContributions, 7)
  }
})
for (const [status, expected] of [
  [400, 502],
  [401, 503],
  [403, 503],
  [404, 502],
  [429, 429],
  [500, 502],
  [502, 502],
  [503, 502],
]) {
  test(`HTTP de origen ${status} sin exponer el cuerpo`, async (t) => {
    const app = await listen(
      handler({
        clock,
        token,
        transport: async () =>
          new Response(token, { status, headers: status === 429 ? { "retry-after": "77" } : {} }),
      }),
    )
    t.after(app.close)
    const r = await fetch(`${app.base}/?user=ana`)
    assert.equal(r.status, expected)
    assert.ok(!(await r.text()).includes(token))
    if (status === 429) assert.equal(r.headers.get("retry-after"), "77")
  })
}
test("Desconexión, JSON corrupto, campos nulos, error parcial, límite y plazo total", async () => {
  for (const data of [
    "",
    "{",
    "null",
    JSON.stringify({ data: { user: {} } }),
    JSON.stringify({ data: { user: {} }, errors: [{}] }),
  ]) {
    await assert.rejects(
      fetchCalendar(o, token, async () => new Response(data)),
      { status: 502 },
    )
  }
  for (const values of [null, -3, 1.2, "1"]) {
    const raw = JSON.stringify(payload("y2026:")).replace(
      '"contributionCount":0',
      `"contributionCount":${JSON.stringify(values)}`,
    )
    await assert.rejects(
      fetchCalendar(o, token, async () => new Response(raw)),
      { status: 502 },
    )
  }
  await assert.rejects(
    fetchCalendar(o, token, async () => Response.json({ data: { user: null } })),
    { status: 502 },
  )
  await assert.rejects(
    fetchCalendar(o, token, async () => Response.json({ errors: [{ type: "NOT_FOUND" }] })),
    { status: 404 },
  )
  await assert.rejects(
    fetchCalendar(o, token, async () => Response.json({ errors: [{ type: "RATE_LIMITED" }] })),
    { status: 429 },
  )
  await assert.rejects(
    fetchCalendar(
      o,
      token,
      async () => new Response("", { status: 403, headers: { "x-ratelimit-remaining": "0" } }),
    ),
    { status: 429 },
  )
  await assert.rejects(
    fetchCalendar(o, token, async () => {
      throw new Error(token)
    }),
    { status: 502 },
  )
  await assert.rejects(
    fetchCalendar(o, token, async () => new Response("x".repeat(500001))),
    { status: 502 },
  )
  const delayed = async (_url: unknown, init?: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      const timer = setTimeout(() => resolve(new Response()), 1000)
      init?.signal?.addEventListener("abort", () => {
        clearTimeout(timer)
        reject(new Error())
      })
    })
  await assert.rejects(fetchCalendar(o, token, delayed, 10), { status: 504 })
})
test("Un fallo de paginación jamás reemplaza el último resultado íntegro ni cruza usuarios", async (t) => {
  let fail = false
  let date = clock()
  const app = await listen(
    handler({
      token,
      clock: () => date,
      transport: async (url, init) => {
        if (fail && String(init?.body).includes("y2025:")) return Response.json(payload("y2026:"))
        return mock({ "2025-01-01": 1 }, 2025)(url, init)
      },
    }),
  )
  t.after(app.close)
  const url = `${app.base}/?user=ana`
  const original = await (await fetch(url)).text()
  fail = true
  const saved = await fetch(url)
  assert.equal(saved.headers.get("x-data-status"), "anterior")
  const restored = await saved.text()
  assert.match(restored, /Sin actualizar/)
  assert.match(restored, /2026-03-08 12:00 UTC/)
  assert.ok(
    restored.includes(original.slice(original.indexOf("Contribuciones: 1"), original.indexOf("</desc>"))),
  )
  assert.equal((await fetch(`${app.base}/?user=otro`)).status, 502)
  assert.equal((await fetch(url, { headers: { "X-Actualizacion": "1" } })).status, 502)
  date = new Date(+date + 1800001)
  assert.equal((await fetch(url)).status, 502)
})
test("Coalescencia, permisos, métodos y parámetros repetidos", async (t) => {
  let calls = 0
  const app = await listen(
    handler({
      token,
      users: "ANA",
      clock,
      transport: async (url, init) => {
        calls++
        await new Promise((r) => setTimeout(r, 80))
        return mock()(url, init)
      },
    }),
  )
  t.after(app.close)
  const get = (q: string, method = "GET") => fetch(app.base + q, { method, redirect: "manual" })
  for (const [path, status] of [
    ["/?user=eva", 403],
    ["/?user=ana&user=eva", 400],
    ["/demo/", 404],
    ["/.env", 404],
    ["/?user=ana&theme=__proto__", 400],
    ["/?user=a%0D%0A", 400],
    ["/?user=ana&url=https://example.com", 400],
  ] as const)
    assert.equal((await get(path)).status, status)
  assert.equal((await get("/", "POST")).status, 405)
  assert.equal(calls, 0)
  await Promise.all(["", "&theme=papel", "&type=json"].map((s) => get(`/?user=ana${s}`)))
  assert.equal(calls, 1)
  const head = await get("/?user=ana", "HEAD")
  assert.equal((await head.text()).length, 0)
})
test("Cliente condicional, espera incremental y sincronización sin borrar la imagen", async (t) => {
  const app = await listen(handler({ token, clock, transport: mock() }))
  t.after(app.close)
  const url = `${app.base}/?user=ana`
  const signal = AbortSignal.timeout(10000)
  const first = await refresh(url, undefined, signal)
  const same = await refresh(url, first, signal)
  assert.equal(same.src, first.src)
  await assert.rejects(
    refresh(url, first, signal, async () => new Response(null, { status: 429 })),
    { status: 429 },
  )
  assert.match(await (await fetch(same.src)).text(), /Sin actividad/)
  URL.revokeObjectURL(first.src)
  assert.equal(retryDelay("75", 0), 75000)
  assert.equal(retryDelay(null, 2), 20000)
  assert.equal(retryDelay(null, 30), 120000)
  assert.equal(retryDelay("Thu, 01 Jan 1970 00:01:00 GMT", 1, 0), 60000)
})

test("El respaldo PNG señala una caída y el JSON conserva las cifras", async (t) => {
  let down = false
  const app = await listen(
    handler({
      clock,
      token,
      transport: async (url, init) =>
        down ? new Response(null, { status: 500 }) : mock({ "2026-03-07": 5 })(url, init),
    }),
  )
  t.after(app.close)
  const png = `${app.base}/?user=ana&type=png`,
    json = `${app.base}/?user=ana&type=json`
  const good = Buffer.from(await (await fetch(png)).arrayBuffer())
  const stats = await (await fetch(json)).json()
  down = true
  const saved = await fetch(png)
  assert.equal(saved.headers.get("x-data-status"), "anterior")
  const next = Buffer.from(await saved.arrayBuffer())
  assert.equal(next.readUInt32BE(), 0x89504e47)
  assert.notDeepEqual(next, good)
  assert.deepEqual(Buffer.from(await (await fetch(png)).arrayBuffer()), next)
  assert.deepEqual(await (await fetch(json)).json(), stats)
})

test("El límite del proceso acota la carga incluso con cabeceras de origen variables", async (t) => {
  let calls = 0
  const app = await listen(
    handler({
      clock,
      token,
      transport: async () => {
        calls++
        return new Response(null, { status: 500 })
      },
    }),
  )
  t.after(app.close)
  for (let i = 0; i < 121; i++) {
    const response = await fetch(`${app.base}/?user=ana`, { headers: { "X-Forwarded-For": `192.0.2.${i}` } })
    assert.equal(response.status, i === 120 ? 429 : 502)
    await response.text()
  }
  assert.equal(calls, 120)
})

test("Los días de descanso y la paleta elegida quedan en el SVG", () => {
  const custom = parse(new URLSearchParams("user=ana&exclude_days=Sat,Sun&theme=papel"), clock())
  assert.equal(custom.palette.background, "#f6f9fc")
  assert.deepEqual(custom.excluded, [6, 0])
  const svg = render(calculate(new Map(), custom), custom)
  assert.match(svg, /Descanso: sáb.*dom/)
  assert.match(svg, /#f6f9fc/)
})

test("El 304 de Vercel sin cabeceras personalizadas conserva la última lectura de la misma tarjeta", async () => {
  const url = "/?user=ana"
  const first = {
    url,
    tag: 'W/"abc"',
    src: "blob:tarjeta",
    synced: clock().toISOString(),
    summary: '{"active":4}',
  }
  const read = (headers: HeadersInit, address = url) =>
    refresh(
      address,
      first,
      AbortSignal.timeout(1000),
      async () => new Response(null, { status: 304, headers }),
    )
  assert.deepEqual(await read({ ETag: '"abc"' }), first)
  const synced = new Date(+clock() + 1000).toISOString()
  assert.deepEqual(await read({ ETag: first.tag, "X-Synced-At": synced, "X-Data-Status": "actual" }), {
    ...first,
    synced,
  })
  await assert.rejects(read({ ETag: '"abc"' }, "/?user=eva"))
  await assert.rejects(read({}))
  await assert.rejects(read({ ETag: '"otra"' }))
  await assert.rejects(read({ ETag: first.tag, "X-Data-Status": "anterior" }))
  await assert.rejects(read({ ETag: first.tag, "X-Synced-At": "?" }))
  await assert.rejects(
    refresh(
      url,
      first,
      AbortSignal.timeout(1000),
      async () =>
        new Response("<svg/>", {
          headers: { "Content-Type": "image/svg+xml", ETag: first.tag },
        }),
    ),
  )
})

test("Un cambio del periodo anterior actualiza el resumen aunque el SVG sea idéntico", async (t) => {
  const counts = { "2025-02-01": 1, "2026-03-08": 3 }
  const api = await listen(handler({ token, clock, transport: mock(counts, 2025) }))
  t.after(api.close)
  const url = `${api.base}/api/v2/card?user=ana&year=2026&layout=panorama`
  const signal = AbortSignal.timeout(10000)
  const first = await refresh(url, undefined, signal)
  t.after(() => URL.revokeObjectURL(first.src))
  assert.equal(JSON.parse(first.summary ?? "{}").previous, 1)
  counts["2025-02-01"] = 7
  const next = await refresh(url, first, signal)
  t.after(() => URL.revokeObjectURL(next.src))
  assert.equal(await (await fetch(next.src)).text(), await (await fetch(first.src)).text())
  assert.notEqual(next.tag, first.tag)
  assert.equal(JSON.parse(next.summary ?? "{}").previous, 7)
})
