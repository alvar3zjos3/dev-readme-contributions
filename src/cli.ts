import { randomUUID } from "node:crypto"
import { appendFile, lstat, mkdir, rename, unlink, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import { parseArgs } from "node:util"
import { fetchCalendar } from "./github.ts"
import { authorize, Failure, parse } from "./options.ts"
import { cardRenderer } from "./render.ts"
import { calculate } from "./streak.ts"

export function parameters(input: string) {
  const raw = input.trim()
  if (!raw.startsWith("{")) return new URLSearchParams(raw)
  const object: unknown = JSON.parse(raw)
  if (!object || typeof object !== "object" || Array.isArray(object)) throw new Error()
  const values = new URLSearchParams()
  for (const [key, value] of Object.entries(object)) {
    if (value === null) continue
    const items: unknown[] = Array.isArray(value) ? value : [value]
    if (!items.every((item) => ["string", "boolean", "number"].includes(typeof item))) throw new Error()
    values.set(key, items.join(","))
  }
  return values
}
export async function save(root: string, path: string, svg: string) {
  const parts = path.split(/[\\/]/)
  if (
    !/\.svg$/i.test(path) ||
    parts.some(
      (p) =>
        !/^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(p) ||
        p.endsWith(".") ||
        /^(?:con|nul|prn|aux|com\d|lpt\d)(?:\.|$)/i.test(p),
    )
  )
    throw new Failure(400, "Elige una ruta SVG relativa y segura.")
  let dir = resolve(root)
  for (const part of parts.slice(0, -1)) {
    dir = join(dir, part)
    try {
      await mkdir(dir)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error
    }
    const info = await lstat(dir)
    if (!info.isDirectory() || info.isSymbolicLink())
      throw new Failure(400, "Directorio de salida no permitido.")
  }
  const file = join(dir, parts[parts.length - 1])
  const prev = await lstat(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error
    return null
  })
  if (prev && (!prev.isFile() || prev.isSymbolicLink())) throw new Failure(400, "Destino no permitido.")
  const temp = join(dir, `.${randomUUID()}.tmp`)
  try {
    await writeFile(temp, svg, { flag: "wx", mode: 0o644 })
    await rename(temp, file)
  } finally {
    await unlink(temp).catch(() => {})
  }
  return parts.join("/")
}
export async function generate(env: NodeJS.ProcessEnv, transport = fetch) {
  const q = parameters(env.INPUT_OPTIONS ?? "")
  if (!q.has("user") && env.GITHUB_REPOSITORY_OWNER) q.set("user", env.GITHUB_REPOSITORY_OWNER)
  const o = parse(q, new Date())
  authorize(o.user, env.WHITELIST, o.peer || o.user)
  if (o.type !== "svg") throw new Failure(400, "La Action genera únicamente SVG.")
  const token = env.TOKEN || env.GITHUB_TOKEN
  const [days, other] = await Promise.all([
    fetchCalendar(o, token, transport),
    o.peer ? fetchCalendar({ ...o, user: o.peer }, token, transport) : undefined,
  ])
  const body = cardRenderer(days, calculate(days, o), o, other)()
  const path = await save(env.GITHUB_WORKSPACE ?? process.cwd(), env.INPUT_PATH ?? "profile/streak.svg", body)
  if (env.GITHUB_OUTPUT) await appendFile(env.GITHUB_OUTPUT, `path=${path}\n`)
  return path
}
if (import.meta.main) {
  try {
    const { values } = parseArgs({ options: { options: { type: "string" }, path: { type: "string" } } })
    const path = await generate({
      ...process.env,
      INPUT_OPTIONS: values.options ?? process.env.INPUT_OPTIONS,
      INPUT_PATH: values.path ?? process.env.INPUT_PATH,
    })
    console.log(JSON.stringify({ evento: "Tarjeta guardada", ruta: path }))
  } catch (error) {
    console.error(
      JSON.stringify({
        error:
          error instanceof Failure
            ? error.message
            : "No se pudo guardar la tarjeta. Revisa las opciones y la ruta.",
      }),
    )
    process.exitCode = 1
  }
}
