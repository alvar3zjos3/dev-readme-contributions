import type { layoutIds } from "./options.ts"

// Solo reglas constantes. El navegador puede comprobar su huella incluso al abrir el SVG por separado.
const waves = Array.from({ length: 10 }, (_, i) => `.d${i}{animation-delay:-${(10 - i) * 180}ms}`).join("")
const sparkle = `{transform-box:fill-box;transform-origin:center;animation:centellear 3.2s ease-in-out infinite}
 @keyframes centellear{0%,100%{opacity:.42;transform:scale(.88)}50%{opacity:1;transform:scale(1.14)}}${waves}`
const glow = `.luz{animation:brillar 2.6s ease-in-out infinite}@keyframes brillar{0%,100%{opacity:.35}50%{opacity:1}}${waves}`
const trail = `.recorrido{animation:deslizar 5.4s ease-in-out infinite alternate}
 @keyframes deslizar{from{transform:translateX(0)}to{transform:translateX(402px)}}
 ${glow}`
const roofs = `.techo{animation:reflejar 3.8s ease-in-out infinite}
 @keyframes reflejar{0%,44%,100%{opacity:.22}22%{opacity:var(--power,.7)}}${trail}`
function gesture(seconds: number, pose: string) {
  return `.luz{transform-box:fill-box;transform-origin:center;animation:gesto ${seconds}s ease-in-out infinite}
 @keyframes gesto{0%,100%{opacity:.52}50%{opacity:1;transform:${pose}}}${waves}`
}
const rules: Record<(typeof layoutIds)[number], string> = {
  atlas: gesture(2.4, "scale(.958)"),
  neon: gesture(2.63, "scaleY(1.09)"),
  vinilo: gesture(2.86, "scale(1.024)"),
  pasaporte: gesture(3.09, "rotate(-7deg)"),
  polaroid: gesture(3.32, "translateY(-7px)"),
  tinta: gesture(3.55, "skewX(-6deg)"),
  nave: gesture(3.78, "translateY(3px)"),
  bonsai: gesture(4.01, "rotate(4deg) translateX(1px)"),
  futbol: gesture(4.24, "scaleY(.75)"),
  arcade: gesture(4.47, "translateX(5px)"),
  "reloj-arena": gesture(4.7, "translateY(5px) scaleY(.65)"),
  cristal: gesture(2.4, "translateY(-4px) scaleY(1.04)"),
  periodico: gesture(2.63, "scaleY(.67)"),
  mariposa: gesture(2.86, "scaleX(.82)"),
  expedicion: gesture(3.09, "scale(1.32)"),
  museo: gesture(3.32, "scaleX(.76)"),
  universo: gesture(3.55, "rotate(20deg) scale(1.17)"),
  adn: gesture(3.78, "scaleY(.68)"),
  oceano: gesture(4.01, "translateY(-3px)"),
  arquitectura: gesture(4.24, "scaleY(.92)"),
  circuito: gesture(4.47, "scale(1.42)"),
  vitral: gesture(4.7, "scale(.91)"),
  aurora: gesture(2.4, "translateY(-5px)"),
  metro: gesture(2.63, "scale(1.2)"),
  espiral: gesture(2.86, "rotate(5deg)"),
  isla: gesture(3.09, "translateY(-2px)"),
  constelaciones: gesture(3.32, "scale(1.35)"),
  ecualizador: gesture(3.55, "scaleY(.81)"),
  cascada: gesture(3.78, "translateY(4px)"),
  prisma: gesture(4.01, "scaleX(.9)"),
  velocimetro: gesture(4.24, "rotate(-2deg)"),
  "pixel-city": gesture(4.47, "translateX(-1px)"),
  libre: `.latido,.brillo,.flotar{transform-box:fill-box;transform-origin:center}
  .latido{animation:pulsar 3.2s ease-in-out infinite}
  .brillo{animation:resaltar 3.6s ease-in-out infinite}
  .flotar{animation:elevar 4s ease-in-out infinite}
  @keyframes pulsar{50%{transform:scale(.92)}}@keyframes resaltar{50%{opacity:.62}}@keyframes elevar{50%{transform:translateY(-3px)}}`,
  calendario: trail.replace("5.4s", "3.0s"),
  ciudad: roofs.replace("5.4s", "3.3s"),
  circular: trail.replace("5.4s", "3.6s"),
  solar: gesture(4.7, "scale(1.11)"),
  montanas: trail.replace("5.4s", "3.9s"),
  pixeles: trail.replace("5.4s", "4.2s"),
  torres: roofs.replace("5.4s", "4.5s"),
  objetivos: gesture(2.4, "scale(1.21)"),
  evolucion: trail.replace("5.4s", "4.8s"),
  logros: gesture(2.63, "rotate(4deg)"),
  galaxia: gesture(2.86, "translateX(1.5px)"),
  ondas: gesture(3.09, "scaleY(.74)"),
  reloj: trail.replace("5.4s", "5.1s"),
  resumen: trail.replace("5.4s", "5.4s"),
  bosque: gesture(3.32, "skewX(-5deg)"),
  historial: trail.replace("5.4s", "5.7s"),
  radar: `.barrido{opacity:1;transform-origin:0 0;animation:explorar 5s linear infinite}
 @keyframes explorar{to{transform:rotate(360deg)}}`,
  fases: `.aura{animation:iluminar 3.2s ease-in-out infinite}
 @keyframes iluminar{0%,100%{opacity:.18;stroke-width:1}50%{opacity:.75;stroke-width:2.5}}
 .destello${sparkle}`,
  ruta: `.viaje{opacity:1;animation:viajar 5s linear infinite}
 @keyframes viajar{from{stroke-dashoffset:10}to{stroke-dashoffset:-100}}`,
  ascenso: `.eco{transform-box:fill-box;transform-origin:center;animation:expandir 1.9s ease-out infinite}
 @keyframes expandir{from{transform:scale(.8);opacity:1}to{transform:scale(2.4);opacity:0}}`,
  billete: `.lector{opacity:1;animation:leer 3s ease-in-out infinite alternate}
 @keyframes leer{to{transform:translateX(257px)}}
 .sello{transform-box:fill-box;transform-origin:center;animation:imprimir 3s ease-in-out infinite}
 @keyframes imprimir{50%{transform:rotate(-10deg) scale(1.13)}}`,
  panel: `.solapa{transform-box:fill-box;transform-origin:bottom;animation:voltear 3.4s ease-in-out infinite}
 @keyframes voltear{0%,46%,100%{transform:scaleY(1);opacity:.18}23%{transform:scaleY(-1);opacity:.38}}${waves}`,
  medallas: `.brillo${sparkle}`,
  balance: `.reflejo{animation:avanzar 1.6s linear infinite}
 @keyframes avanzar{to{stroke-dashoffset:-30}}`,
  panorama: `.rastro{animation:recorrer 3.8s linear infinite}
 @keyframes recorrer{from{stroke-dashoffset:14}to{stroke-dashoffset:-100}}`,
  mosaico: `.celda{transform-box:fill-box;transform-origin:center;animation:onda 3s ease-in-out infinite}
 @keyframes onda{0%,52%,100%{transform:scale(1)}25%{transform:scale(.6);opacity:.55}}${waves}`,
  lista: `.fila{animation:marcar 4.5s ease-in-out infinite}.f1{animation-delay:-3s}.f2{animation-delay:-1.5s}
 @keyframes marcar{0%,35%,100%{opacity:0}15%{opacity:.17}}`,
  compacta: `.guia{animation:recorrer 3.6s ease-in-out infinite}
 @keyframes recorrer{from{stroke-dashoffset:24}to{stroke-dashoffset:-100}}`,
  anillo: `.orbita{transform-box:fill-box;transform-origin:center;animation:girar 6s linear infinite}
 @keyframes girar{to{transform:rotate(360deg)}}`,
  horizonte: `.barra{transform-box:fill-box;transform-origin:bottom;animation:luz 3.6s ease-in-out infinite}
 @keyframes luz{0%,45%,100%{opacity:.12}22%{opacity:1}}${waves}`,
  terminal: `.cursor{animation:escribir 1.35s ease-in-out infinite}
 @keyframes escribir{0%,100%{opacity:1}50%{opacity:.15}}`,
  relieve: `.pieza{animation:flotar 3.8s ease-in-out infinite}
 @keyframes flotar{0%,52%,100%{transform:translateY(0)}26%{transform:translateY(-7px)}}${waves}`,
}
export function motionCss(layout: keyof typeof rules) {
  return `@media (prefers-reduced-motion:no-preference){
 .emblema{animation:respirar 3s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
 @keyframes respirar{0%,100%{transform:scale(.91)}50%{transform:scale(1.13)}}
 ${rules[layout]}
}`
}
