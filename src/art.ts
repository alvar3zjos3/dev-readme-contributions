import type { Options } from "./options.ts"

export const families = {
  sans: "DejaVu Sans, Arial, sans-serif",
  serif: "DejaVu Serif,Georgia,serif",
  mono: "DejaVu Sans Mono,ui-monospace,monospace",
  jakarta: "Plus Jakarta Sans,DejaVu Sans,Arial,sans-serif",
}
const repeat = (n: number, make: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => make(i)).join("")
function surface({ style, palette: p }: Options, h: number) {
  const stars = () =>
    repeat(
      72,
      (i) =>
        `<circle cx="${12 + ((i * 73) % 470)}" cy="${10 + ((i * 37 + i * i) % (h - 20))}" r="${i % 4 === 0 ? 1.5 : 0.7}"/>`,
    )
  const gradient = `<defs><linearGradient id="tinte" x2="1" y2="1"><stop stop-color="${p.ring}"/><stop offset="1" stop-color="${p.fire}"/></linearGradient></defs>`
  switch (style) {
    case "base":
      return ""
    case "aurora":
      return (
        gradient +
        repeat(
          4,
          (i) =>
            `<path fill="url(#tinte)" opacity=".06" d="M0 ${h - i * 14}Q110 50 240 ${h - i * 10}T495 10V${h}H0Z"/>`,
        )
      )
    case "nebulosa":
      return `<defs><radialGradient id="nube"><stop stop-color="${p.fire}" stop-opacity=".24"/><stop offset="1" stop-color="${p.ring}" stop-opacity="0"/></radialGradient></defs><ellipse cx="371" cy="33" rx="162" ry="99" fill="url(#nube)"/>`
    case "cyberpunk":
      return `<path d="M4 35V16L17 4H145M350 ${h - 4}H478l13-13v-24" stroke="${p.fire}" stroke-width="2" fill="none"/><path d="M161 5h37" stroke="${p.ring}" stroke-width="4" stroke-dasharray="4 3"/>`
    case "glass":
      return `<rect x="7" y="7" width="481" height="${h - 14}" rx="14" stroke="${p.sideLabels}" stroke-opacity=".23" fill="${p.sideLabels}" fill-opacity=".055"/><path d="M22 8H326L134 ${h - 8}H22Q8 ${h - 8} 8 ${h - 22}V22Q8 8 22 8" fill="#fff" opacity=".045"/>`
    case "holograma":
      return (
        gradient +
        `<path stroke="url(#tinte)" opacity=".18" stroke-width="495" stroke-dasharray="1 3" d="M247 0V${h}"/>`
      )
    case "minimalista":
      return `<path stroke="${p.fire}" stroke-width="4" d="M5 19V${h - 19}"/>`
    case "arcade":
      return repeat(
        2,
        (i) =>
          `<path stroke="${i ? p.ring : p.fire}" stroke-width="4" stroke-dasharray="8 4" d="M18 ${i ? h - 5 : 5}h460"/>`,
      )
    case "blueprint":
      return `<defs><pattern id="grid" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M15 0H0V15" stroke="${p.dates}" stroke-opacity=".18" fill="none"/></pattern></defs><rect width="495" height="${h}" rx="14" fill="url(#grid)"/>`
    case "galaxia":
      return `<g fill="${p.ring}" opacity=".28">${stars()}</g>`
    case "liquido":
      return (
        gradient +
        repeat(
          7,
          (i) =>
            `<ellipse fill="none" stroke="url(#tinte)" stroke-width="2" opacity=".14" cx="87" cy="${h + 12}" rx="${115 + i * 11}" ry="${44 + i * 7}"/>`,
        )
      )
    case "espacio":
      return `<g transform="translate(327 21) rotate(-23)" opacity=".36"><circle r="13" fill="${p.fire}"/><ellipse rx="25" ry="5" fill="none" stroke="${p.ring}" stroke-width="2"/></g>`
    case "pixel":
      return repeat(
        50,
        (i) =>
          `<rect x="${20 + ((i * 73) % 450)}" y="${9 + ((i * 71) % (h - 20))}" width="6" height="6" fill="${p.fire}" opacity=".11"/>`,
      )
  }
}

export const effectsCss = `@media (prefers-reduced-motion:no-preference){
 .lento{--speed:0.5}.rapido{--speed:1.5}.doble{--speed:2}
 .t2{--length:2s}.t4{--length:4s}.t6{--length:6s}.t8{--length:8s}
 .ritmo *{animation-duration:calc(var(--length,4s) / var(--speed,1))!important}
 .low{--power:.3;--min:.97;--max:1.04}.high{--power:1;--min:.8;--max:1.25}
 .low .emblema,.high .emblema{animation-name:enfatizar}
 @keyframes enfatizar{0%,100%{transform:scale(var(--min))}50%{transform:scale(var(--max))}}
 .destellos{animation:subir 4s ease-in-out infinite alternate}
 .halo{animation:halo 3s ease-in-out infinite}
 .flujo{animation:fluir 4s linear infinite}

 .pulso{animation:latir 3s ease-out infinite;transform-origin:center;transform-box:fill-box}
 @keyframes subir{from{transform:translateY(14px);opacity:.1}to{transform:translateY(-8px);opacity:var(--power,.65)}}
 @keyframes halo{0%,100%{opacity:.12}50%{opacity:var(--power,.65)}}
 @keyframes fluir{to{stroke-dashoffset:-120}}
 ${repeat(5, (i) => `.paso${i}{animation:n${i} 4s steps(1) infinite}@keyframes n${i}{0%{visibility:hidden}${i * 8}%{visibility:visible}${i === 4 ? 100 : (i + 1) * 8}%{visibility:hidden}}`)}
 @keyframes latir{0%{transform:scale(.88);opacity:var(--power,.65)}100%{transform:scale(1.09);opacity:0}}
}`

function accent(o: Options, h: number) {
  const p = o.palette
  switch (o.effect) {
    case "auto":
    case "counter":
      return ""
    case "particles":
      return `<g class="destellos" opacity=".2" fill="${p.ring}">${repeat(34, (i) => `<circle r="${1 + (i % 3)}" cx="${10 + ((i * 67) % 470)}" cy="${15 + ((i * 39) % (h - 33))}"/>`)}</g>`
    case "gradient":
      return `<defs><linearGradient id="velo"><stop stop-color="${p.ring}" stop-opacity=".26"/><stop offset=".5" stop-color="${p.ring}" stop-opacity="0"/><stop offset="1" stop-color="${p.fire}" stop-opacity=".35"/></linearGradient></defs><rect class="halo" x="2" y="2" rx="12" width="491" height="${h - 4}" fill="url(#velo)"/>`
    case "flow":
      return `<rect class="flujo" x="3" y="3" width="489" height="${h - 6}" rx="13" fill="none" stroke="${p.fire}" stroke-width="3" pathLength="120" stroke-dasharray="17 103"/>`
    case "pulse":
    case "neon":
      return `<g class="${o.effect === "pulse" ? "pulso" : "halo"}" fill="none" stroke="${p.ring}">${repeat(4, (i) => `<rect x="6" y="6" width="483" height="${h - 12}" rx="12" opacity="${1 / (i + 1)}" stroke-width="${1 + i * 3}"/>`)}</g>`
  }
}
export function decorate(body: string, o: Options, h: number, moving: boolean, width = 495) {
  const fit = (s: string) => (width === 495 || !s ? s : `<g transform="scale(${width / 495} 1)">${s}</g>`)
  const base = fit(surface(o, h))
  if (
    !moving ||
    (o.effect === "auto" && o.duration === "auto" && o.speed === "1" && o.intensity === "normal")
  )
    return base + body
  const tempo = o.speed === "1" && o.duration === "auto" ? "" : "ritmo"
  const speed = { "0.5": "lento", "1": "", "1.5": "rapido", "2": "doble" }[o.speed]
  // Las cifras finales son el contenido estático. Solo la animación muestra pasos intermedios.
  if (o.effect === "counter") {
    const integers = new Intl.NumberFormat(o.locale)
    const group = integers.formatToParts(123456).find((part) => part.type === "group")?.value
    body = body.replace(
      /(<text [^>]+font-size="(?:1[6-9]|[2-9]\d)(?:\.\d+)?"[^>]*>)([\d.,\u00a0\u202f’]{1,22})<\/text>/g,
      (_, tag: string, digits: string) => {
        const n = Number(group ? digits.replaceAll(group, "") : digits)
        if (!n || !Number.isSafeInteger(n) || integers.format(n) !== digits) return `${tag + digits}</text>`
        return repeat(
          5,
          (i) =>
            tag.replace("<text ", `<text class="paso${i}" ${i < 4 ? 'visibility="hidden"' : ""} `) +
            integers.format(Math.round((n * i) / 4)) +
            "</text>",
        )
      },
    )
  }
  return `<style>${effectsCss}</style><g class="${tempo} ${speed} t${o.duration} ${o.intensity}">${base}${fit(accent(o, h))}${body}</g>`
}
