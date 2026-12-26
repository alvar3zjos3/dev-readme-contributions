import assert from "node:assert/strict"
import { test } from "node:test"
import { imported } from "../client/community.ts"
import { catalogue } from "../scripts/comunidad.ts"
import { collectionFile } from "../src/fields.ts"

test("Los diseños comunitarios se validan antes de generar las miniaturas", () => {
  const design = {
    title: "Altura",
    group: "Ciudad",
    author: "ana",
    options: { layout: "isla", theme: "orbita" },
  }
  assert.match(catalogue([design])[0].image, />@alvar3zjos3</)
  assert.throws(() => catalogue([design, design]))
  assert.throws(() => catalogue([{ ...design, title: "<script>" }]))
  assert.throws(() => catalogue([{ ...design, options: { ...design.options, theme: "inexistente" } }]))
  const settings = { ...design.options, user: "cuenta" }
  assert.throws(() => catalogue([{ ...design, options: settings }]))
})
test("La importación conserva el perfil de destino y nunca sigue el enlace", () => {
  const origin = "https://local.test"
  assert.deepEqual(imported(origin + "/?user=ana&theme=auto&year=2025", origin), {
    adaptive: "true",
    year: "2025",
    period: "year",
  })
  for (const url of [
    "https://local.test.otro.com/?user=a",
    origin + "/?layout=a&layout=b",
    origin + "/estado?user=x",
    "javascript:alert(0)",
    "https://ana@local.test/?user=b",
  ])
    assert.throws(() => imported(url, origin))
})

test("Rechaza bibliotecas con etiquetas de control, duplicados, rutas y tamaños incompatibles", () => {
  const base = {
    format: 1,
    folders: [{ name: "Año 1", items: ["Sur"] }],
    favorites: ["Sur"],
    themes: ["carbon"],
  }
  assert.deepEqual(collectionFile(JSON.stringify(base)), base)
  for (const entry of [
    { themes: [false] },
    { folders: [...base.folders, ...base.folders] },
    { favorites: ["Sur", "Sur"] },
    { favorites: ["<script>"] },
    { themes: ["../config"] },
    { favorites: ["\u202e"] },
    { extra: 1 },
    { format: 2 },
    { folders: Array(21).fill(base.folders[0]) },
  ]) {
    assert.throws(() => collectionFile(JSON.stringify({ ...base, ...entry })))
  }
  assert.throws(() => collectionFile("x".repeat(100001)))
  assert.deepEqual(imported("https://local.test/api/v3/card?user=ana&layout=metro", "https://local.test"), {
    layout: "metro",
  })
})
