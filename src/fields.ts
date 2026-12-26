// Reglas compartidas entre el formulario y los puntos de entrada HTTP y CLI.
export function colorValue(value: string, names: ReadonlySet<string>, gradient = false): string | null {
  if (gradient && value.includes(",")) {
    const [angle, ...stops] = value.split(",").map((part) => part.trim())
    if (!/^\d{1,3}$/.test(angle) || Number(angle) > 360 || stops.length < 2 || stops.length > 5) return null
    const values = stops.map((stop) => colorValue(stop, names))
    return values.includes(null) ? null : [angle, ...values].join(",")
  }
  if (/^#?(?:[a-f0-9]{3,4}|[a-f0-9]{6}|[a-f0-9]{8})$/i.test(value)) return `#${value.replace("#", "")}`
  return names.has(value.toLowerCase()) ? value.toLowerCase() : null
}
export function validTitle(value: string) {
  return (
    value.trim().length > 0 &&
    value.length <= 32 &&
    !/[\p{Cc}\p{Cs}\p{Bidi_Control}\uFFFE\uFFFF]/u.test(value)
  )
}

// El selector y la tarjeta buscan primero la variante regional y luego el idioma base.
const defaults: Record<string, string> = { sr: "sr-cyrl", zh: "zh-hans", ur: "ur-pk", sd: "sd-pk" }
export function localeKey(locale: string, available: ReadonlySet<string>) {
  const normalized = locale.replace(/^mal(?=-|$)/, "ml")
  const [base, script] = normalized.split("-")
  return [normalized, `${base}-${script}`, base, defaults[base]].find((id) => available.has(id))
}

// Porcentaje del ciclo, posición X e Y, escala, giro y opacidad. Solo enteros acotados.
export function frames(value: string) {
  if (!value) return []
  if (value.length > 192) throw Error()
  const items = value.split(";")
  if (items.length < 2 || items.length > 8) throw Error()
  const ranges = [
    [0, 100],
    [-30, 30],
    [-20, 20],
    [75, 110],
    [-10, 10],
    [25, 100],
  ]
  let last = -1
  const rows = items.map((item, i) => {
    const parts = item.split(",")
    if (parts.length !== 6) throw Error()
    const row = parts.map((n, k) => {
      if (!/^-?\d{1,3}$/.test(n) || Number(n) < ranges[k][0] || Number(n) > ranges[k][1]) throw Error()
      return Number(n)
    })
    if (row[0] <= last || (!i && row[0] !== 0)) throw Error()
    last = row[0]
    return row
  })
  if (last !== 100) throw Error()
  return rows
}
export function pose([, x, y, scale, rotate, opacity]: number[]) {
  return {
    transform: `translate(${x}px,${y}px) scale(${scale / 100}) rotate(${rotate}deg)`,
    opacity: opacity / 100,
  }
}
