// Cuadrícula de 24 unidades. Solo se admiten trazos propios e identificadores del catálogo.
const paths = {
  aportes: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17.5h7M17.5 14v7",
  cambios: "M2 12h5m10 0h5M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0",
  propuestas:
    "M5 8v9M3 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 17V9q0-4-4-4h-3m3-3-3 3 3 3",
  repositorio: "M5 19V5q0-2 2-2h12v14H7a2 2 0 0 0 0 4h12M9 7h6",
  actividad: "M2 13h5l3-9 4 16 3-10 2 3h3",
  marca: "m2 19 7-11 3 5 4-9 6 15H2Zm7-11 2 4",
  sincronizar: "M4 10a8 8 0 0 1 14-3l2 2m0-5v5h-5m5 5a8 8 0 0 1-14 3l-2-2m0 5v-5h5",
  error: "M12 3 2 21h20L12 3Zm0 6v5m0 3v.2",
  vacio: "M4 5h16v14H4zM8 12h8",
}
export type Icon = keyof typeof paths
export function icon(name: Icon, size = 20) {
  if (!Object.hasOwn(paths, name) || !Number.isInteger(size) || size < 12 || size > 96)
    throw new Error("Icono no válido.")
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="inherit" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
export const icons = Object.keys(paths) as Icon[]
