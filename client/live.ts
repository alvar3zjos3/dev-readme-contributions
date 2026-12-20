export function retryDelay(raw: string | null, failures: number, now = Date.now()) {
  const hint = raw && /^\d+$/.test(raw) ? Number(raw) * 1000 : Date.parse(raw ?? "") - now
  const backoff = Math.min(120000, 5000 * 2 ** Math.min(failures, 5))
  return Math.min(2147483647, Math.max(backoff, Number.isFinite(hint) ? hint : 0))
}
export type State = { url: string; tag: string; src: string; synced: string; summary?: string }
export async function refresh(
  url: string,
  last: State | undefined,
  signal: AbortSignal,
  transport = fetch,
  editing = false,
) {
  const prev = last?.url === url ? last : undefined
  const response = await transport(url, {
    signal,
    cache: "no-store",
    redirect: "error",
    headers: {
      "X-Actualizacion": "1",
      ...(editing ? { "X-Edicion": "1" } : {}),
      ...(prev?.tag ? { "If-None-Match": prev.tag } : {}),
    },
  })
  const synced = response.headers.get("X-Synced-At")
  const status = response.headers.get("X-Data-Status")
  const summary = response.headers.get("X-Resumen") ?? undefined
  const tag = response.headers.get("ETag") ?? ""
  if (response.status === 304) {
    // Vercel puede omitir las cabeceras personalizadas y cambiar la etiqueta débil por la fuerte.
    if (!prev?.tag || !tag || tag.replace(/^W\//, "") !== prev.tag.replace(/^W\//, "")) throw new Error()
    if (status !== null && status !== "actual") throw new Error()
    if (synced !== null && !Number.isFinite(Date.parse(synced))) throw new Error()
    return { ...prev, synced: synced ?? prev.synced, summary: summary ?? prev.summary }
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const message = typeof body?.error === "string" ? body.error : "No se pudo actualizar la tarjeta."
    throw new UpdateError(message, response.status, response.headers.get("Retry-After"))
  }
  if (response.headers.get("Content-Type")?.split(";")[0] !== "image/svg+xml") throw new Error()
  if (!synced || !Number.isFinite(Date.parse(synced)) || status !== "actual") throw new Error()
  const blob = await response.blob()
  if (!blob.size) throw new Error()
  return { url, tag, src: URL.createObjectURL(blob), synced, summary }
}
export class UpdateError extends Error {
  status: number
  retry: string | null
  constructor(message: string, status: number, retry: string | null) {
    super(message)
    this.status = status
    this.retry = retry
  }
}
