// La lista es pública. Nunca se reenvían el token del calendario, consultas ni cabeceras del visitante.
type Release = { tag: string; date: string }
async function published(transport: typeof fetch) {
  const response = await transport(
    "https://api.github.com/repos/alvar3zjos3/dev-readme-contributions/releases?per_page=100",
    {
      signal: AbortSignal.timeout(4000),
      redirect: "error",
      headers: { Accept: "application/vnd.github+json", "User-Agent": "dev-readme-contributions" },
    },
  )
  if (!response.ok || !response.body) throw new Error()
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let length = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    length += value.byteLength
    if (length > 512000) {
      await reader.cancel()
      throw new Error()
    }
    chunks.push(value)
  }
  const list = JSON.parse(Buffer.concat(chunks).toString("utf8"))
  if (!Array.isArray(list)) throw new Error()
  const releases: Release[] = []
  for (const item of list.slice(0, 100)) {
    if (
      item?.prerelease !== false ||
      item.draft !== false ||
      typeof item.tag_name !== "string" ||
      !/^v\d{1,8}\.\d{1,8}\.\d{1,8}$/.test(item.tag_name) ||
      !Number.isFinite(Date.parse(item.published_at))
    )
      continue
    releases.push({ tag: item.tag_name, date: new Date(item.published_at).toISOString().slice(0, 10) })
  }
  return releases
}
export function releases(transport = fetch) {
  let next = 0
  let last: Release[] = []
  let task: Promise<{ available: boolean; items: Release[] }> | undefined
  return () => {
    if (task && Date.now() < next) return task
    next = Date.now() + 60000
    task = published(transport)
      .then((items) => {
        last = items
        return { items, available: true }
      })
      .catch(() => {
        next = Date.now() + 60000
        return { items: last, available: false }
      })
    return task
  }
}
