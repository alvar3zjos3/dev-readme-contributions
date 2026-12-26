import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"
import { collectionFile } from "./fields.ts"

export type StudioAuth = {
  origin?: string
  client?: string
  secret?: string
  session?: string
  transport?: typeof fetch
}
const cookie = "__Host-contributions"
const login = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i
const sha = /^[a-f0-9]{40}$/
const random = () => randomBytes(32).toString("base64url")
type State = { until: number; verifier?: string; nonce?: string; user?: string; token?: string }
function unpack(req: IncomingMessage, key: Buffer): State {
  try {
    const part = req.headers.cookie?.split(/;\s*/).find((x) => x.startsWith(cookie + "="))
    const data = Buffer.from(part?.slice(cookie.length + 1) ?? "", "base64url")
    const decrypt = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12))
    decrypt.setAuthTag(data.subarray(12, 28))
    const state = JSON.parse(Buffer.concat([decrypt.update(data.subarray(28)), decrypt.final()]).toString())
    if (state.until > Date.now()) return state
  } catch {
    /* Una sesión caducada o manipulada requiere autenticarse de nuevo. */
  }
  return { until: 0 }
}
function save(res: ServerResponse, key: Buffer, state: Omit<State, "until">, seconds: number) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, iv)
  const data = Buffer.concat([
    cipher.update(JSON.stringify({ ...state, until: Date.now() + seconds * 1000 })),
    cipher.final(),
  ])
  const value = Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url")
  res.setHeader(
    "Set-Cookie",
    `${cookie}=${value}; Max-Age=${seconds}; Path=/; HttpOnly; Secure; SameSite=Lax`,
  )
}
async function body(req: IncomingMessage) {
  const parts: Buffer[] = []
  let bytes = 0
  for await (const part of req) {
    bytes += part.length
    if (bytes > 750000) throw Error()
    parts.push(part)
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8"))
}
export async function account(req: IncomingMessage, res: ServerResponse, config: StudioAuth = {}) {
  const { origin, secret, session, client, transport = fetch } = config
  res.setHeader("Content-Type", "application/json; charset=utf-8")
  const reply = (status: number, result: object) => {
    res.statusCode = status
    res.end(JSON.stringify(result))
  }
  const fail = (status: number, error: string) => reply(status, { error })
  const url = new URL(req.url ?? "/", "https://local.invalid")
  const action = url.pathname.slice("/api/studio/".length)
  const check = action === "session" && req.method === "GET"
  try {
    if (
      !origin ||
      !secret ||
      !session ||
      !client ||
      !/^https:\/\/[a-z0-9.-]+$/.test(origin) ||
      session.length < 43 ||
      new URL(origin).host !== req.headers.host
    ) {
      if (check) return reply(200, { enabled: false })
      return fail(503, "El acceso opcional a GitHub no está configurado en este dominio.")
    }
    const key = createHash("sha256").update(session).digest(),
      state = unpack(req, key)
    if (check) return reply(200, { enabled: true, user: state.user })
    const redirect_uri = origin + "/api/studio/callback"
    const safe = {
      redirect: "error" as const,
      cache: "no-store" as const,
      signal: AbortSignal.timeout(12000),
    }
    const api = (path: string, token: string, body?: object, method = "PUT") =>
      transport("https://api.github.com" + path, {
        ...safe,
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "User-Agent": "Dev-Readme-Contributions",
        },
        ...(body ? { method, body: JSON.stringify(body) } : {}),
      })
    if (action === "callback" && req.method === "GET") {
      const code = url.searchParams.get("code")
      if (
        !code ||
        code.length > 256 ||
        !state.verifier ||
        !state.nonce ||
        url.searchParams.get("state") !== state.nonce
      )
        return fail(403, "La autorización caducó o se canceló. Vuelve al editor.")
      save(res, key, {}, 0)
      const exchange = await transport("https://github.com/login/oauth/access_token", {
        ...safe,
        method: "POST",
        headers: { Accept: "application/json" },
        body: new URLSearchParams({
          client_id: client,
          client_secret: secret,
          code,
          redirect_uri,
          code_verifier: state.verifier,
        }),
      })
      const token = exchange.ok && (await exchange.json()).access_token
      if (typeof token !== "string" || !token || token.length > 1500)
        return fail(401, "GitHub no autorizó el acceso.")
      const profile = await api("/user", token)
      const user = profile.ok && (await profile.json()).login
      if (typeof user !== "string" || !login.test(user)) return fail(401, "No se pudo verificar la cuenta.")
      save(res, key, { user, token }, 1800)
      res.writeHead(303, { Location: "/generador#proyectos" })
      res.end()
      return
    }
    if (
      req.method !== "POST" ||
      req.headers.origin !== origin ||
      req.headers["x-studio"] !== "1" ||
      req.headers["content-type"] !== "application/json"
    )
      return fail(403, "Solicitud no autorizada.")
    if (action === "connect") {
      const nonce = random(),
        verifier = random()
      save(res, key, { nonce, verifier }, 600)
      const query = new URLSearchParams({
        client_id: client,
        redirect_uri,
        state: nonce,
        code_challenge: createHash("sha256").update(verifier).digest("base64url"),
        code_challenge_method: "S256",
      })
      return reply(200, { url: "https://github.com/login/oauth/authorize?" + query })
    }
    if (action === "logout") {
      save(res, key, {}, 0)
      return reply(200, { ok: true })
    }
    const { user, token } = state
    if (!user || !token) return fail(401, "Vuelve a conectar tu cuenta de GitHub.")
    const publication = action === "readme"
    const gallery = action === "gallery"
    if (!publication && !gallery && action !== "project") return fail(404, "Operación desconocida.")
    let input: Record<string, unknown>
    try {
      input = await body(req)
    } catch {
      return fail(400, "Archivo no válido o demasiado grande.")
    }
    const { operation, revision, content, confirm } = input ?? {}
    const id =
      action === "project" && (operation === "check" || operation === "list")
        ? "acceso"
        : publication
          ? "readme"
          : gallery
            ? "galeria"
            : input?.id
    if (typeof id !== "string" || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(id))
      return fail(400, "Revisa el identificador de proyecto.")
    const repo = publication ? user : "dev-readme-studio",
      path = publication ? "README.md" : gallery ? "biblioteca/galeria.json" : "proyectos/" + id + ".json"
    const root = `/repos/${user}/${repo}`
    const info = await api(root, token)
    if (info.status === 429 || info.headers.get("x-ratelimit-remaining") === "0")
      return fail(429, "Límite de GitHub. Espera antes de volver a intentarlo.")
    if (info.status === 401)
      return fail(401, "La autorización caducó. Cierra la sesión y conecta GitHub de nuevo.")
    if (info.status >= 500)
      return fail(502, "GitHub no está disponible. Conserva la copia local y vuelve a intentarlo.")
    const meta = info.ok && (await info.json())
    if (meta?.private !== !publication || meta.owner?.login !== user || meta.name !== repo || meta.fork)
      return fail(
        403,
        publication
          ? "Autoriza la aplicación en el repositorio público de tu perfil."
          : "Instala la aplicación en tu repositorio privado dev-readme-studio, sin bifurcación y con una rama inicial.",
      )
    if (action === "project" && operation === "list") {
      if (confirm !== user) return fail(409, "La sesión cambió. Vuelve a abrir Mis proyectos.")
      // Una sola consulta de directorio. Nunca se envían objetos completos, enlaces ni rutas al cliente.
      const folder = await api(root + "/contents/proyectos", token)
      if (folder.status === 401) return fail(401, "Vuelve a conectar tu cuenta de GitHub.")
      if (folder.status === 429 || folder.headers.get("x-ratelimit-remaining") === "0")
        return fail(429, "Límite de GitHub. Espera antes de actualizar la lista.")
      if (folder.status === 403) return fail(403, "Revisa el permiso de lectura de contenido en GitHub.")
      if (folder.status === 404) return reply(200, { projects: [], partial: false })
      if (!folder.ok) return fail(502, "No se pudo consultar la lista de proyectos.")
      const entries = await folder.json()
      if (!Array.isArray(entries) || entries.length > 1000)
        return fail(502, "La carpeta de proyectos no es válida.")
      const projects = new Set<string>()
      for (const entry of entries) {
        if (
          entry?.type !== "file" ||
          entry.submodule_git_url ||
          entry.target ||
          typeof entry.name !== "string" ||
          entry.path !== "proyectos/" + entry.name ||
          !/^[a-z0-9][a-z0-9-]{0,47}\.json$/.test(entry.name)
        )
          continue
        projects.add(entry.name.slice(0, -5))
      }
      return reply(200, { projects: [...projects].sort(), partial: entries.length === 1000 })
    }
    if (!publication && !gallery && operation === "check") {
      if (input.confirm !== user) return fail(409, "La sesión cambió. Vuelve a abrir Mis proyectos.")
      const branch = meta.default_branch
      if (typeof branch !== "string" || !branch)
        return fail(422, "Inicializa dev-readme-studio con un README.")
      const ref = await api(root + "/commits/" + encodeURIComponent(branch), token)
      if (!ref.ok)
        return fail(
          422,
          "Comprueba que dev-readme-studio tenga un commit y que la aplicación pueda leer el contenido.",
        )
      return reply(200, { readable: true })
    }
    const target = root + "/contents/" + path
    const propose = publication && operation === "propose"
    if (gallery && confirm !== user) return fail(409, "La sesión cambió. Vuelve a conectar tu cuenta.")
    if (action === "project" && operation === "read" && confirm !== undefined && confirm !== user)
      return fail(409, "La sesión cambió. Vuelve a abrir Mis proyectos.")
    if (operation === "read") {
      const file = await api(publication ? root + "/readme" : target, token)
      if (file.status === 404) return reply(200, { revision: null, content: null })
      if (!file.ok) return fail(502, "No se pudo leer el archivo de GitHub.")
      const item = await file.json()
      if (
        item.type !== "file" ||
        item.path !== path ||
        item.encoding !== "base64" ||
        !sha.test(item.sha) ||
        item.size > (publication ? 256000 : 500000) ||
        !item.content
      )
        return fail(422, "El archivo remoto no es compatible.")
      return reply(200, { revision: item.sha, content: Buffer.from(item.content, "base64").toString("utf8") })
    }
    if (
      (!propose && operation !== "write") ||
      confirm !== (publication ? user + "/README.md" : user) ||
      !(revision === null || (typeof revision === "string" && sha.test(revision))) ||
      typeof content !== "string" ||
      !content.trim() ||
      Buffer.byteLength(content) > 500000
    )
      return fail(400, "Revisa la confirmación, el tamaño y la revisión del archivo.")
    if (publication) {
      if (
        content.length > 64000 ||
        content.includes("\0") ||
        /[\p{Bidi_Control}\p{Cs}]/u.test(content) ||
        content.includes("{{tarjeta}}") ||
        content.includes("{{panel}}")
      )
        return fail(400, "Revisa la longitud, los marcadores y los caracteres del README.")
    } else
      try {
        if (gallery) collectionFile(content)
        else if (JSON.parse(content).format !== 1) throw Error()
      } catch {
        return fail(400, gallery ? "Biblioteca no válida." : "Proyecto no válido.")
      }
    let branch = ""
    if (propose) {
      const base = meta.default_branch
      if (typeof base !== "string" || !base || base.length > 255)
        return fail(422, "El perfil necesita una rama inicial.")
      const ref = await api(root + "/commits/" + encodeURIComponent(base), token)
      const commit = ref.ok && (await ref.json()).sha
      if (!sha.test(commit)) return fail(502, "No se pudo verificar la rama de destino.")
      const latest = await api(root + "/readme?ref=" + commit, token)
      if (!latest.ok && latest.status !== 404) return fail(502, "No se pudo comprobar el README.")
      if (latest.ok) {
        const file = await latest.json()
        if (file.type !== "file" || file.path !== path || !revision || file.sha !== revision)
          return fail(409, "Se modificó el README. Vuelve a revisar la publicación.")
        if (
          file.encoding !== "base64" ||
          !file.content ||
          Buffer.from(file.content, "base64").toString("utf8") === content
        )
          return fail(422, "Comprueba que el README sea compatible y tenga cambios.")
      } else if (revision !== null) return fail(409, "El archivo ya no existe. Revisa los cambios.")
      branch = "studio/readme-" + randomBytes(10).toString("hex")
      const created = await api(
        root + "/git/refs",
        token,
        { ref: "refs/heads/" + branch, sha: commit },
        "POST",
      )
      if (!created.ok) return fail(403, "Comprueba el permiso para crear ramas en tu perfil.")
    }
    try {
      const result = await api(target, token, {
        ...(propose ? { branch } : {}),
        message: publication
          ? "Actualizar el README del perfil desde Studio"
          : gallery
            ? "Actualizar colecciones y favoritos"
            : "Actualizar proyecto " + id,
        content: Buffer.from(content).toString("base64"),
        ...(revision ? { sha: revision } : {}),
      })
      if (propose) {
        if (!result.ok) throw Error()
        const submitted = await api(
          root + "/pulls",
          token,
          {
            title: "Actualizar el README del perfil",
            head: branch,
            base: meta.default_branch,
            body: "Propuesta creada desde Dev Readme Contributions. Revisa el archivo completo antes de fusionar.",
          },
          "POST",
        )
        const number = submitted.ok && (await submitted.json()).number
        if (!Number.isSafeInteger(number) || number < 1) throw Error()
        return reply(201, { number })
      }
      if (result.status === 409 || result.status === 422)
        return fail(409, "Otra edición cambió el archivo. Descarga su versión antes de guardar.")
      if (!result.ok)
        return fail(403, "Comprueba que la aplicación pueda escribir en el repositorio elegido.")
      const revisionNew = (await result.json()).content?.sha
      if (!sha.test(revisionNew)) return fail(502, "Comprueba el cambio en GitHub antes de repetirlo.")
      reply(200, { revision: revisionNew })
    } catch (error) {
      if (propose)
        return fail(
          502,
          "No se pudo confirmar el PR. Revisa la rama " +
            branch +
            " y el permiso de solicitudes de incorporación en GitHub.",
        )
      throw error
    }
  } catch {
    fail(502, "No se pudo completar la operación. Verifica el resultado en GitHub.")
  }
}
