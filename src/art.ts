import { pose } from "./fields.ts"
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
 .caida{animation:caer 2.4s linear infinite}.nieve{animation:nevar 5s ease-in-out infinite}
 .confeti{animation:fiesta 3s ease-out infinite;transform-box:fill-box;transform-origin:center}
 .profundo{transform-origin:center;animation:acercar 5s ease-in-out infinite}
 .foco{animation:enfocar 5s ease-in-out infinite alternate}
 .relevo{animation:turno 5s ease-out infinite}
 .progresivo{animation:trazar 4s ease-in-out infinite}
 .dibujo{stroke-dasharray:100;animation:dibujar 4s ease-out infinite}
 .semana{animation:aparecer 4s ease-out infinite both}
 @keyframes aparecer{0%{opacity:0;transform:translateY(4px)}10%,100%{opacity:1;transform:none}}
 @keyframes caer{from{transform:translate(6px,-55px);opacity:0}40%{opacity:var(--power,.65)}to{transform:translate(-9px,68px);opacity:0}}
 @keyframes nevar{from{transform:translate(0,-29px);opacity:0}50%{transform:translate(13px,0);opacity:var(--power,.85)}to{transform:translate(-2px,41px);opacity:0}}
 @keyframes fiesta{0%{opacity:0;transform:translateY(32px)}30%{opacity:1;transform:translateY(-28px) rotate(140deg)}100%{opacity:0;transform:translateY(66px) rotate(420deg)}}
 @keyframes trazar{0%{clip-path:inset(0 100% 0 0)}50%,100%{clip-path:inset(0)}}
 @keyframes dibujar{0%{stroke-dashoffset:100}55%,100%{stroke-dashoffset:0}}
 @keyframes acercar{50%{transform:scale(var(--zoom,1.016))}}
 @keyframes enfocar{0%{transform:translateX(-130px)}100%{transform:translateX(630px)}}
 @keyframes turno{0%,100%{opacity:1}12%{opacity:.25;transform:translateY(-2px)}27%{opacity:1;transform:none}}
 .low{--zoom:1.008}.high{--zoom:1.03}
 ${repeat(54, (i) => `.s${i}{--offset:calc(var(--length,4s) * ${(i * 0.013).toFixed(3)})}`)}
 ${repeat(10, (i) => `.p${i}{--offset:${i * 125}ms;animation-duration:${1.8 + i * 0.35}s}`)}
 ${repeat(11, (i) => `.espera${i}{--wait:${i}s}`)}
 .control .semana,.control .mota,.control .relevo,.espera *{animation-delay:calc(var(--wait,0s) + var(--offset,0s) / var(--speed,1))!important}
 ${[1, 2, 3, 5].map((n) => `.veces${n} *{animation-iteration-count:${n}!important;animation-fill-mode:forwards}`).join("")}
 ${["ease", "ease-in", "ease-out", "ease-in-out", "linear"].map((curve) => `.curva-${curve} :not([class^="paso"]){animation-timing-function:${curve}!important}`).join("")}
 .halo{animation:halo 3s ease-in-out infinite}
 .flujo{animation:fluir 4s linear infinite}

 .pulso{animation:latir 3s ease-out infinite;transform-origin:center;transform-box:fill-box}
 @keyframes subir{from{transform:translateY(14px);opacity:.1}to{transform:translateY(-8px);opacity:var(--power,.65)}}
 @keyframes halo{0%,100%{opacity:.12}50%{opacity:var(--power,.65)}}
 @keyframes fluir{to{stroke-dashoffset:-120}}
 ${repeat(5, (i) => `.paso${i}{animation:n${i} 4s steps(1) infinite}@keyframes n${i}{0%{visibility:hidden}${i * 8}%{visibility:visible}${i === 4 ? 100 : (i + 1) * 8}%{visibility:hidden}}`)}
 @keyframes latir{0%{transform:scale(.88);opacity:var(--power,.65)}100%{transform:scale(1.09);opacity:0}}
}`

function motes(o: Options, h: number) {
  let state = o.seed
  const random = (max: number) => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * max)
  }
  return `<g opacity=".65">${repeat(o.intensity === "low" ? 14 : o.intensity === "high" ? 52 : 32, (i) => {
    const x = 8 + random(477),
      y = 8 + random(h - 16),
      size = 1 + random(3),
      color = i % 2 ? o.palette.ring : o.palette.fire
    const particle =
      o.effect === "rain"
        ? lineDrop(x, y, color)
        : o.effect === "celebrate"
          ? `<rect x="${x}" y="${y}" width="${size + 1}" height="6" fill="${color}"/>`
          : `<circle cx="${x}" cy="${y}" r="${size}" fill="${o.effect === "snow" ? o.palette.sideLabels : color}"/>`
    const kind =
      o.effect === "rain"
        ? "caida"
        : o.effect === "snow"
          ? "nieve"
          : o.effect === "celebrate"
            ? "confeti"
            : "destellos"
    return `<g class="mota ${kind} p${random(10)}">${particle}</g>`
  })}</g>`
}
const lineDrop = (x: number, y: number, color: string) =>
  `<path d="M${x} ${y}l-2 8" stroke="${color}" stroke-width="1.5"/>`
function accent(o: Options, h: number, won: boolean) {
  const p = o.palette
  switch (o.effect) {
    case "auto":
    case "counter":
      return ""
    case "celebrate":
      return won ? motes(o, h) : ""
    case "particles":
    case "rain":
    case "snow":
      return motes(o, h)
    case "light":
      return `<defs><radialGradient id="luz-movil"><stop stop-color="${p.ring}" stop-opacity=".42"/><stop offset="1" stop-color="${p.fire}" stop-opacity="0"/></radialGradient></defs><circle class="foco" cx="0" cy="${h / 2}" r="147" fill="url(#luz-movil)"/>`
    case "transition":
    case "weeks":
    case "depth":
    case "draw":
      return ""
    case "gradient":
      return `<defs><linearGradient id="velo"><stop stop-color="${p.ring}" stop-opacity=".26"/><stop offset=".5" stop-color="${p.ring}" stop-opacity="0"/><stop offset="1" stop-color="${p.fire}" stop-opacity=".35"/></linearGradient></defs><rect class="halo" x="2" y="2" rx="12" width="491" height="${h - 4}" fill="url(#velo)"/>`
    case "flow":
      return `<rect class="flujo" x="3" y="3" width="489" height="${h - 6}" rx="13" fill="none" stroke="${p.fire}" stroke-width="3" pathLength="120" stroke-dasharray="17 103"/>`
    case "pulse":
    case "neon":
      return `<g class="${o.effect === "pulse" ? "pulso" : "halo"}" fill="none" stroke="${p.ring}">${repeat(4, (i) => `<rect x="6" y="6" width="483" height="${h - 12}" rx="12" opacity="${1 / (i + 1)}" stroke-width="${1 + i * 3}"/>`)}</g>`
  }
}
export function sequenceCss(o: Options) {
  if (!o.sequence.length || !o.animate || o.type !== "svg") return ""
  const duration = (o.duration === "auto" ? 4 : Number(o.duration)) / Number(o.speed)
  const loop = o.loop === "true" ? "infinite" : o.loop === "false" ? "1" : o.loop
  const easing = o.easing === "auto" ? "ease-in-out" : o.easing
  const steps = o.sequence
    .map((row) => {
      const { transform, opacity } = pose(row)
      return `${row[0]}%{transform:${transform};opacity:${opacity}}`
    })
    .join("")
  return `@media (prefers-reduced-motion:no-preference){.trayecto{transform-origin:center;animation:trayectoStudio ${duration}s ${easing} ${o.delay}s ${loop} both}@keyframes trayectoStudio{${steps}}}`
}
export function decorate(body: string, o: Options, h: number, moving: boolean, width = 495, won = false) {
  const fit = (s: string) => (width === 495 || !s ? s : `<g transform="scale(${width / 495} 1)">${s}</g>`)
  const base = fit(surface(o, h))
  const css = moving ? sequenceCss(o) : ""
  const wrap = (content: string) =>
    css ? `<style>${css}</style><g class="trayecto">${content}</g>` : content
  if (
    !moving ||
    (o.effect === "auto" &&
      o.duration === "auto" &&
      o.speed === "1" &&
      o.intensity === "normal" &&
      o.loop === "true" &&
      o.delay === 0 &&
      o.easing === "auto")
  )
    return base + wrap(body)
  const tempo = o.speed === "1" && o.duration === "auto" ? "" : "ritmo"
  const speed = { "0.5": "lento", "1": "", "1.5": "rapido", "2": "doble" }[o.speed]
  const control = `control ${o.delay ? "espera" : ""} espera${o.delay} veces${o.loop === "false" ? 1 : o.loop} curva-${o.easing}`
  if (o.effect === "draw" || (o.effect === "weeks" && o.layout !== "calendario")) {
    let lines = 0
    body = body.replace(/<path ([^>]+)\/>/g, (original, props: string) => {
      if (
        !props.includes('stroke="') ||
        !props.includes('fill="none"') ||
        /pathLength|class=|dasharray/.test(props)
      )
        return original
      lines++
      return `<path class="dibujo" pathLength="100" ${props}/>`
    })
    if (!lines) body = `<g class="progresivo">${body}</g>`
  }
  if (o.effect === "depth") body = `<g class="profundo">${body}</g>`
  if (o.effect === "transition") {
    let i = 0
    body = body.replace(
      /<text [^>]+font-size="(?:1[6-9]|[2-9]\d)(?:\.\d+)?"[^>]*>[^<]+<\/text>/g,
      (tag) => `<g class="relevo s${(i++ % 3) * 17}">${tag}</g>`,
    )
  }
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
  return `<style>${effectsCss}</style><g class="${tempo} ${speed} t${o.duration} ${o.intensity} ${control}">${base}${fit(accent(o, h, won))}${wrap(body)}</g>`
}
