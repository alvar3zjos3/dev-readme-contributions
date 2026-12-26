import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import { request } from "node:http"
import { type TestContext, test } from "node:test"
import { handler } from "../src/http.ts"
import { listen } from "./fixture.ts"

const origin = "https://studio.invalid"
const revision = "1".repeat(40)
async function setup(t: TestContext) {
  const issued = randomBytes(26).toString("hex")
  let writes = 0,
    mode = ""
  const api = await listen(
    handler({
      studio: {
        origin,
        client: "id",
        secret: randomBytes(25).toString("hex"),
        session: randomBytes(32).toString("base64url"),
        transport: async (url, params) => {
          const path = new URL(String(url))
          assert.equal(params?.redirect, "error")
          if (mode === "offline") throw Error()
          if (path.origin === "https://github.com") {
            assert.ok(params?.body instanceof URLSearchParams && params.body.get("code_verifier"))
            return Response.json(mode === "rejected" ? {} : { access_token: issued })
          }
          assert.equal(path.origin, "https://api.github.com")
          assert.equal(new Headers(params?.headers).get("authorization"), "Bearer " + issued)
          if (path.pathname === "/user") return Response.json({ login: "ana" })
          if (mode === "expired") return new Response(null, { status: 401 })
          if (mode === "service") return new Response(null, { status: 503 })
          if (mode === "limited") return new Response(null, { status: 429 })
          if (path.pathname === "/repos/ana/ana")
            return Response.json({
              name: "ana",
              default_branch: "perfil",
              owner: { login: "ana" },
              private: mode === "private",
            })
          if (path.pathname === "/repos/ana/ana/commits/perfil") return Response.json({ sha: revision })
          if (path.pathname === "/repos/ana/ana/git/refs") {
            const data = JSON.parse(String(params?.body))
            assert.equal(params?.method, "POST")
            assert.match(data.ref, /^refs\/heads\/studio\/readme-[a-f0-9]{20}$/)
            assert.equal(data.sha, revision)
            return Response.json({})
          }
          if (path.pathname === "/repos/ana/ana/pulls") {
            const data = JSON.parse(String(params?.body))
            assert.equal(params?.method, "POST")
            assert.equal(data.base, "perfil")
            assert.match(data.head, /^studio\/readme-[a-f0-9]{20}$/)
            return mode === "denied" ? new Response(null, { status: 403 }) : Response.json({ number: 7 })
          }
          if (path.search) assert.equal(path.search, "?ref=" + revision)
          if (path.pathname === "/repos/ana/ana/readme")
            return Response.json({
              type: "file",
              path: "README.md",
              encoding: "base64",
              sha: revision,
              size: 6,
              content: Buffer.from("Antes").toString("base64"),
            })
          if (path.pathname === "/repos/ana/ana/contents/README.md" && params?.method === "PUT") {
            if (mode === "conflict") return new Response(null, { status: 409 })
            const data = JSON.parse(String(params.body))
            assert.equal(data.sha, revision)
            if (mode === "proposal" || mode === "denied") assert.match(data.branch, /^studio\/readme-/)
            else assert.equal(data.branch, undefined)
            assert.equal(Buffer.from(data.content, "base64").toString(), "# Perfil")
            writes++
            return Response.json({ content: { sha: revision } })
          }
          const base = "/repos/ana/dev-readme-studio"
          if (path.pathname === base)
            return Response.json({
              name: "dev-readme-studio",
              default_branch: "inicial",
              owner: { login: "ana" },
              private: mode !== "public",
            })
          if (path.pathname === base + "/commits/inicial")
            return new Response(null, { status: mode === "empty" ? 409 : 200 })
          if (path.pathname === base + "/contents/proyectos") {
            assert.equal(params?.method, undefined)
            if (mode === "first") return new Response(null, { status: 404 })
            if (mode === "bad-folder") return Response.json({ type: "file" })
            if (mode === "throttled") return new Response(null, { status: 429 })
            if (mode === "no-access") return new Response(null, { status: 403 })
            if (mode === "timeout") throw Error()
            if (mode === "unavailable") return new Response(null, { status: 503 })
            const item = (name: string) => ({ name, type: "file", path: "proyectos/" + name, url: "privado" })
            if (mode === "many")
              return Response.json(Array.from({ length: 1000 }, (_, i) => item("prueba-" + i + ".json")))
            return Response.json([
              item("perfil-2026.json"),
              item("diseno.json"),
              item("diseno.json"),
              item("../otro.json"),
              item("otro.txt"),
              item("<svg>.json"),
              { ...item("ajeno.json"), path: "otro/ajeno.json" },
              { ...item("carpeta.json"), type: "dir" },
              { ...item("alias.json"), type: "symlink" },
              { ...item("repo.json"), submodule_git_url: "repositorio" },
              null,
            ])
          }
          const file = mode.startsWith("gallery") ? "biblioteca/galeria.json" : "proyectos/uno.json"
          assert.equal(path.pathname, base + "/contents/" + file)
          if (params?.method === "PUT") {
            if (mode === "conflict" || mode === "gallery-conflict") return new Response(null, { status: 409 })
            const data = JSON.parse(String(params.body))
            assert.equal(data.sha, revision)
            assert.equal(JSON.parse(Buffer.from(data.content, "base64").toString()).format, 1)
            writes++
            return Response.json({ content: { sha: revision } })
          }
          if (mode === "absent") return new Response(null, { status: 404 })
          return Response.json({
            path: file,
            sha: revision,
            type: mode === "invalid" ? "dir" : "file",
            encoding: "base64",
            content: Buffer.from('{"format":1}').toString("base64"),
          })
        },
      },
    }),
  )
  t.after(api.close)
  let cookie = ""
  async function send(path: string, body?: object, site = origin) {
    return new Promise<{ status: number; data: Record<string, string>; location?: string }>(
      (resolve, reject) => {
        const call = request(
          api.base + "/api/studio/" + path,
          {
            method: body ? "POST" : "GET",
            headers: {
              Host: "studio.invalid",
              Origin: site,
              Cookie: cookie,
              "Content-Type": "application/json",
              "X-Studio": "1",
            },
          },
          (res) => {
            let text = ""
            res.on("data", (chunk) => {
              text += chunk
            })
            res.on("end", () => {
              const header = res.headers["set-cookie"]?.[0]
              if (header) {
                assert.match(header, /HttpOnly; Secure; SameSite=Lax/)
                cookie = header.split(";")[0]
              }
              assert.ok(!text.includes(issued) && !cookie.includes(issued))
              resolve({
                status: res.statusCode ?? 0,
                data: JSON.parse(text || "{}"),
                location: res.headers.location,
              })
            })
          },
        )
        call.on("error", reject)
        call.end(body ? JSON.stringify(body) : undefined)
      },
    )
  }
  async function start() {
    const url = new URL((await send("connect", {})).data.url)
    assert.equal(url.origin, "https://github.com")
    assert.equal(url.searchParams.get("code_challenge_method"), "S256")
    assert.equal(url.searchParams.get("scope"), null)
    return "callback?code=prueba&state=" + url.searchParams.get("state")
  }
  return {
    send,
    start,
    simulate: (value: string) => {
      mode = value
    },
    writes: () => writes,
  }
}
test("OAuth exige origen, estado y PKCE. Al cerrar sesión el cliente no recibe el token", async (t) => {
  const api = await listen(handler({}))
  t.after(api.close)
  assert.deepEqual(await (await fetch(api.base + "/api/studio/session")).json(), { enabled: false })
  assert.equal((await fetch(api.base + "/api/studio/connect")).status, 503)
  const { send, start, simulate } = await setup(t)
  assert.equal((await send("connect", {}, "https://otro.invalid")).status, 403)
  assert.equal((await send("project", {})).status, 401)
  const redirect = await start()
  assert.equal((await send("callback?code=falso")).status, 403)
  assert.equal((await send(redirect)).location, "/generador#proyectos")
  assert.equal((await send(redirect)).status, 403)
  assert.equal((await send("session")).data.user, "ana")
  assert.equal((await send("otro", {})).status, 404)
  assert.equal((await send("logout", {})).status, 200)
  assert.equal((await send("session")).data.user, undefined)
  simulate("rejected")
  assert.equal((await send(await start())).status, 401)
  simulate("offline")
  assert.equal((await send(await start())).status, 502)
})
test("Solo el propietario confirma la escritura privada con versión y ruta delimitadas", async (t) => {
  const { send, start, simulate, writes } = await setup(t)
  await send(await start())
  const read = { id: "uno", operation: "read" },
    write = { ...read, operation: "write", content: '{"format":1}', revision, confirm: "ana" }
  for (const [mode, status] of [
    ["public", 403],
    ["limited", 429],
    ["invalid", 422],
    ["absent", 200],
    ["", 200],
  ] as const) {
    simulate(mode)
    assert.equal((await send("project", read)).status, status)
  }
  assert.equal((await send("project", read)).data.revision, revision)
  for (const data of [
    { id: "../otro" },
    { revision: "forzada" },
    { confirm: "luz" },
    { content: "{}" },
    { content: "texto" },
  ])
    assert.equal((await send("project", { ...write, ...data })).status, 400)
  simulate("conflict")
  assert.equal((await send("project", write)).status, 409)
  assert.equal(writes(), 0)
  simulate("")
  assert.equal((await send("project", write)).data.revision, revision)
  assert.equal(writes(), 1)
})

test("Solo publica README.md en el perfil propio tras la confirmación y sin pisar cambios posteriores", async (t) => {
  const { send, start, simulate, writes } = await setup(t)
  await send(await start())
  const command = { operation: "write", content: "# Perfil", revision, confirm: "ana/README.md" }
  assert.equal((await send("readme", { operation: "read" })).data.content, "Antes")
  simulate("private")
  assert.equal((await send("readme", command)).status, 403)
  simulate("conflict")
  assert.equal((await send("readme", command)).status, 409)
  for (const data of [
    { confirm: "ana" },
    { content: "{{tarjeta}}" },
    { content: "{{panel}}" },
    { content: "u".repeat(64001) },
  ])
    assert.equal((await send("readme", { ...command, ...data })).status, 400)
  assert.equal(writes(), 0)
  simulate("")
  assert.equal((await send("readme", command)).data.revision, revision)
  assert.equal(writes(), 1)
})

test("El PR verifica la revisión y solo escribe en una rama nueva del perfil", async (t) => {
  const { send, start, simulate, writes } = await setup(t)
  await send(await start())
  const command = { operation: "propose", confirm: "ana/README.md", revision, content: "# Perfil" }
  simulate("proposal")
  assert.equal((await send("project", { ...command, id: "uno", confirm: "ana" })).status, 400)
  assert.equal((await send("readme", { ...command, confirm: "otra/README.md" })).status, 400)
  assert.equal((await send("readme", { ...command, revision: null })).status, 409)
  assert.equal((await send("readme", { ...command, revision: "2".repeat(40) })).status, 409)
  assert.equal((await send("readme", { ...command, content: "Antes" })).status, 422)
  assert.equal(writes(), 0)
  assert.equal((await send("readme", command)).data.number, 7)
  assert.equal(writes(), 1)
  simulate("denied")
  assert.match((await send("readme", command)).data.error, /rama studio\/readme-/)
  assert.equal(writes(), 2)
})

test("Diagnóstico de solo lectura y biblioteca privada con revisión y ruta fijas", async (t) => {
  const { send, start, simulate, writes } = await setup(t)
  await send(await start())
  const check = { operation: "check", confirm: "ana" }
  assert.equal((await send("project", check)).data.readable, true)
  assert.equal((await send("project", { ...check, confirm: "otro" })).status, 409)
  simulate("expired")
  assert.equal((await send("project", check)).status, 401)
  simulate("service")
  assert.equal((await send("project", check)).status, 502)
  simulate("empty")
  assert.equal((await send("project", check)).status, 422)
  simulate("public")
  assert.equal((await send("gallery", { operation: "read", confirm: "ana" })).status, 403)
  simulate("gallery")
  assert.equal((await send("gallery", { operation: "read", confirm: "otro" })).status, 409)
  assert.equal((await send("gallery", { operation: "read", confirm: "ana" })).data.revision, revision)
  const write = {
    operation: "write",
    id: "../README.md",
    revision,
    confirm: "ana",
    content: JSON.stringify({
      format: 1,
      folders: [{ name: "Código", items: ["Luz"] }],
      favorites: [],
      themes: ["carbon"],
    }),
  }
  assert.equal((await send("gallery", { ...write, content: '{"format":1}' })).status, 400)
  simulate("gallery-conflict")
  assert.equal((await send("gallery", write)).status, 409)
  assert.equal(writes(), 0)
  simulate("gallery")
  assert.equal((await send("gallery", write)).data.revision, revision)
  assert.equal(writes(), 1)
})

test("El índice de proyectos exige la cuenta correcta y devuelve solo identificadores seguros", async (t) => {
  const { send, start, simulate, writes } = await setup(t)
  const list = { operation: "list", confirm: "ana" }
  assert.equal((await send("project", list)).status, 401)
  await send(await start())
  assert.equal((await send("project", { ...list, confirm: "otra" })).status, 409)
  assert.deepEqual((await send("project", list)).data, {
    projects: ["diseno", "perfil-2026"],
    partial: false,
  })
  simulate("first")
  assert.deepEqual((await send("project", list)).data, { projects: [], partial: false })
  simulate("many")
  const data = (await send("project", list)).data
  assert.ok(data.partial && data.projects.length === 1000)
  for (const [mode, status] of [
    ["public", 403],
    ["no-access", 403],
    ["throttled", 429],
    ["bad-folder", 502],
    ["timeout", 502],
    ["unavailable", 502],
  ] as const) {
    simulate(mode)
    assert.equal((await send("project", list)).status, status)
  }
  assert.equal(writes(), 0)
})
