import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { layoutIds, parse } from "../src/options.ts"
import { render } from "../src/render.ts"
import { calculate, type Stats } from "../src/streak.ts"

type Entry = { title: string; group: string; author: string; options: Record<string, string> }
export function catalogue(list: Entry[]) {
  const profile: { synced: string; counts: Record<string, number>; history: Stats; user: string } =
    JSON.parse(readFileSync("docs/perfil.json", "utf8"))
  const date = new Date(profile.synced)
  const used = new Set<string>()
  const designs = new Set<string>()
  assert.ok(Array.isArray(list) && list.length > 0 && list.length <= layoutIds.length)
  const calendar = new Map(Object.entries(profile.counts))
  return list.map((entry) => {
    assert.deepEqual(Object.keys(entry).sort(), ["author", "group", "options", "title"])
    const { author, title, group, options } = entry
    for (const text of [title, group])
      assert.ok(typeof text === "string" && /^[\p{L}\p{N}][\p{L}\p{N} .-]{0,39}$/u.test(text))
    assert.ok(typeof author === "string" && /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(author))
    assert.ok(!used.has(title.toLowerCase()), "Nombre repetido")
    used.add(title.toLowerCase())
    assert.ok(options.layout && options.theme)
    for (const [key, val] of Object.entries(options)) {
      assert.ok(
        [
          "layout",
          "theme",
          "style",
          "font",
          "order",
          "animation",
          "rotation",
          "tilt",
          "border_radius",
        ].includes(key) && typeof val === "string",
      )
    }
    const id = new URLSearchParams(options)
    id.sort()
    assert.ok(!designs.has(id.toString()), "Diseño repetido")
    designs.add(id.toString())
    const parsed = parse(
      new URLSearchParams({ ...options, user: profile.user, disable_animations: "true" }),
      date,
    )
    const image = render(parsed.range ? calculate(calendar, parsed) : profile.history, parsed)
    return { ...entry, date: profile.synced.slice(0, 10), image }
  })
}
