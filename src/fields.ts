// Reglas compartidas entre el formulario y los puntos de entrada HTTP y CLI.
export function colorValue(value: string, names: readonly string[], gradient = false): string | null {
  if (gradient && value.includes(",")) {
    const [angle, ...stops] = value.split(",").map((part) => part.trim())
    if (!/^\d{1,3}$/.test(angle) || Number(angle) > 360 || stops.length < 2 || stops.length > 5) return null
    const values = stops.map((stop) => colorValue(stop, names))
    return values.includes(null) ? null : [angle, ...values].join(",")
  }
  if (/^#?(?:[a-f0-9]{3,4}|[a-f0-9]{6}|[a-f0-9]{8})$/i.test(value)) return `#${value.replace("#", "")}`
  return names.includes(value.toLowerCase()) ? value.toLowerCase() : null
}
export function validTitle(value: string) {
  return (
    value.trim().length > 0 &&
    value.length <= 32 &&
    !/[\p{Cc}\p{Cs}\p{Bidi_Control}\uFFFE\uFFFF]/u.test(value)
  )
}
