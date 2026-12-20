import { once } from "node:events"
import { createServer, type RequestListener } from "node:http"
import { shift } from "../src/streak.ts"
export const clock = () => new Date("2026-03-08T12:00:00Z")
export function payload(query: string, counts: Record<string, number> = {}, from = 2026) {
  const years = Array.from(query.matchAll(/y(\d{4}):/g), (m) => Number(m[1]))
  const user: Record<string, unknown> = { createdAt: `${from}-01-01T00:00:00Z` }
  for (const year of years) {
    const weeks: { contributionDays: { date: string; contributionCount: number }[] }[] = []
    for (let d = `${year}-01-01`; d.startsWith(String(year)); d = shift(d, 1)) {
      if (!weeks.length || weeks[weeks.length - 1].contributionDays.length === 7)
        weeks.push({ contributionDays: [] })
      weeks[weeks.length - 1].contributionDays.push({ date: d, contributionCount: counts[d] ?? 0 })
    }
    user[`y${year}`] = {
      ...(query.includes("totalCommitContributions")
        ? { commits: 12, issues: 4, pullRequests: 3, reviews: 1 }
        : {}),
      contributionYears: [year],
      contributionCalendar: { weeks },
    }
  }
  return { data: { user } }
}
export function mock(counts: Record<string, number> = {}, from = 2026): typeof fetch {
  return async (_url, init) => Response.json(payload(JSON.parse(String(init?.body)).query, counts, from))
}
export async function listen(app: RequestListener) {
  const s = createServer(app)
  s.listen(0, "127.0.0.1")
  await once(s, "listening")
  const addr = s.address()
  if (!addr || typeof addr === "string") throw new Error()
  return {
    base: `http://127.0.0.1:${addr.port}`,
    close: () => {
      s.close()
      s.closeAllConnections()
    },
  }
}
