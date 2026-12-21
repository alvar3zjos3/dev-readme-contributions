import { Failure, type Options } from "./options.ts"
import { type Calendar, shift } from "./streak.ts"

type Day = { date: string; contributionCount: number }
type Collection = {
  commits: number
  issues: number
  pullRequests: number
  reviews: number
  contributionYears?: number[]
  contributionCalendar: { weeks: { contributionDays: Day[] }[] }
}
type User = { createdAt: string } & Record<string, Collection>
const partial = () => new Failure(502, "GitHub devolvió datos incompletos. Se volverá a intentar.")
const limited = (h: Headers) => {
  const raw = h.get("retry-after")
  const delay = raw
    ? Number(raw) || Math.ceil((Date.parse(raw) - Date.now()) / 1000)
    : Number(h.get("x-ratelimit-reset")) - Math.floor(Date.now() / 1000)
  return new Failure(
    429,
    "Límite de GitHub alcanzado.",
    Number.isFinite(delay) && delay > 0 ? Math.ceil(delay) : 60,
  )
}
async function request(
  user: string,
  years: number[],
  token: string,
  signal: AbortSignal,
  transport: typeof fetch,
  insights: boolean,
  discovery: boolean,
) {
  // Los alias agrupan hasta cuatro ventanas anuales. El nombre viaja como variable.
  const fields = years
    .map(
      (y) => `y${y}: contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){
    ${insights ? "commits: totalCommitContributions issues: totalIssueContributions pullRequests: totalPullRequestContributions reviews: totalPullRequestReviewContributions" : ""}
    ${discovery ? "contributionYears" : ""} contributionCalendar { weeks { contributionDays {date contributionCount} } }
  }`,
    )
    .join(" ")
  const query = `query Calendario($login:String!){user(login:$login){createdAt ${fields}}}`
  const res = await transport("https://api.github.com/graphql", {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "dev-readme-contributions",
    },
    body: JSON.stringify({ query, variables: { login: user } }),
  })
  if (
    res.status === 429 ||
    (res.status === 403 &&
      (res.headers.has("retry-after") || res.headers.get("x-ratelimit-remaining") === "0"))
  )
    throw limited(res.headers)
  if (res.status === 401 || res.status === 403)
    throw new Failure(503, "Revisa el acceso a GitHub en el servidor.")
  if (!res.ok) throw new Failure(502, "GitHub no está disponible en este momento.")
  if (Number(res.headers.get("content-length")) > 500000) throw partial()
  const reader = res.body?.getReader()
  if (!reader) throw partial()
  const bytes: Uint8Array[] = []
  let size = 0
  while (true) {
    const chunk = await reader.read()
    if (chunk.done) break
    size += chunk.value.byteLength
    if (size > 500000) {
      await reader.cancel()
      throw partial()
    }
    bytes.push(chunk.value)
  }
  const payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(bytes))) as {
    data?: { user: User | null }
    errors?: { type?: string }[]
  }
  const errors = payload?.errors
  if (errors && !Array.isArray(errors)) throw partial()
  if (errors?.some((e) => e?.type === "RATE_LIMITED")) throw limited(res.headers)
  if (errors?.some((e) => e?.type === "NOT_FOUND"))
    throw new Failure(404, "No se encontró el perfil de GitHub.")
  if (errors?.length || !payload?.data?.user) throw partial()
  return payload.data.user
}
function append(days: Calendar, user: User, year: number, today: string) {
  if (days.breakdown) {
    const { commits, issues, pullRequests, reviews } = user[`y${year}`] ?? {}
    if (![commits, issues, pullRequests, reviews].every((v) => Number.isSafeInteger(v) && v >= 0))
      throw partial()
    days.breakdown[year] = { commits, issues, pullRequests, reviews }
  }
  const weeks = user[`y${year}`]?.contributionCalendar?.weeks
  if (!Array.isArray(weeks) || !weeks.length || weeks.length > 54) throw partial()
  const start = `${year}-01-01`,
    end = year === Number(today.slice(0, 4)) ? today : `${year}-12-31`
  for (const w of weeks) {
    if (!Array.isArray(w?.contributionDays) || !w.contributionDays.length || w.contributionDays.length > 7)
      throw partial()
    for (const d of w.contributionDays) {
      if (
        !d ||
        typeof d.date !== "string" ||
        !/^\d{4}-\d\d-\d\d$/.test(d.date) ||
        !Number.isSafeInteger(d.contributionCount) ||
        d.contributionCount < 0 ||
        d.contributionCount > 2147483647
      )
        throw partial()
      if (d.date < start || d.date > end) continue
      if (days.has(d.date) || shift(d.date, 0) !== d.date) throw partial()
      days.set(d.date, d.contributionCount)
    }
  }
  for (let date = start; date <= end; date = shift(date, 1)) if (!days.has(date)) throw partial()
}
export async function fetchCalendar(
  o: Options,
  token: string | undefined,
  transport = fetch,
  budget = 10000,
) {
  if (!token?.trim()) throw new Failure(503, "Falta configurar el acceso a GitHub en el servidor.")
  const timeout = AbortSignal.timeout(budget)
  const controller = new AbortController()
  const signal = AbortSignal.any([timeout, controller.signal])
  const current = Number(o.today.slice(0, 4)),
    days: Calendar = new Map()
  if (o.insights) days.breakdown = {}
  const page = (years: number[], first = false) =>
    request(o.user, years, token, signal, transport, o.insights, first)
  try {
    const account = await page([current], true)
    append(days, account, current, o.today)
    const created = new Date(account.createdAt).getUTCFullYear()
    const active = account[`y${current}`].contributionYears
    if (
      typeof account.createdAt !== "string" ||
      !Number.isInteger(created) ||
      created < 2005 ||
      created > Number(o.actual.slice(0, 4)) + 1 ||
      !Array.isArray(active) ||
      active.length > Number(o.actual.slice(0, 4)) - 1968 ||
      new Set(active).size !== active.length ||
      !active.every((y) => Number.isInteger(y) && y >= 1970 && y <= Number(o.actual.slice(0, 4)) + 1)
    )
      throw partial()
    if (o.insights || o.archive !== "off" || o.story !== "off" || o.badge !== "off")
      days.created = new Date(account.createdAt).toISOString().slice(0, 10)
    const first = o.range
      ? Number(o.range.previousFrom.slice(0, 4))
      : (o.start ?? Math.min(created, ...active))
    const years = Array.from({ length: Math.max(0, current - first) }, (_, i) => current - i - 1)
    // Dos lectores comparten la cola y un único plazo de red.
    async function read() {
      while (years.length) {
        const group = years.splice(0, 4)
        const user = await page(group)
        if (user.createdAt !== account.createdAt) throw partial()
        for (const y of group) append(days, user, y, o.today)
      }
    }
    await Promise.all([read(), read()])
    return days
  } catch (error) {
    controller.abort()
    if (timeout.aborted) throw new Failure(504, "GitHub tardó demasiado en responder.")
    if (error instanceof Failure) throw error
    throw partial()
  }
}
