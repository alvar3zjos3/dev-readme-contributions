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
