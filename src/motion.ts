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
const rules: Record<(typeof layoutIds)[number], string> = {
  atlas: glow,
  neon: glow,
  vinilo: glow,
  pasaporte: glow,
  polaroid: glow,
  tinta: glow,
  nave: glow,
  bonsai: glow,
  futbol: glow,
  arcade: glow,
  "reloj-arena": glow,
  cristal: glow,
  periodico: glow,
  mariposa: glow,
  expedicion: glow,
  museo: glow,
  universo: `.luz${sparkle}`,
  adn: glow,
  oceano: glow,
  arquitectura: `.luz${sparkle}`,
  circuito: glow,
  vitral: glow,
  aurora: `.luz${sparkle}`,
  metro: glow,
  espiral: glow,
  isla: `.luz${sparkle}`,
  constelaciones: glow,
  ecualizador: glow,
  cascada: `.luz${sparkle}`,
  prisma: glow,
  velocimetro: glow,
  "pixel-city": `.luz${sparkle}`,
  libre: `.latido,.brillo,.flotar{transform-box:fill-box;transform-origin:center}
  .latido{animation:pulsar 3.2s ease-in-out infinite}
  .brillo{animation:resaltar 3.6s ease-in-out infinite}
  .flotar{animation:elevar 4s ease-in-out infinite}
  @keyframes pulsar{50%{transform:scale(.92)}}@keyframes resaltar{50%{opacity:.62}}@keyframes elevar{50%{transform:translateY(-3px)}}`,
  calendario: trail,
  ciudad: roofs,
  circular: trail,
  solar: glow,
  montanas: trail,
  pixeles: trail,
  torres: roofs,
  objetivos: glow,
  evolucion: trail,
  logros: glow,
  galaxia: glow,
  ondas: glow,
  reloj: trail,
  resumen: trail,
  bosque: glow,
  historial: trail,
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
