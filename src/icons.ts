// Siluetas de dos tonos para métricas y líneas redondeadas para controles.
const solid = {
  aportes:
    "M2 14a2 2 0 0 1 4 0v5a2 2 0 0 1-4 0ZM10 5a2 2 0 0 1 4 0v14a2 2 0 0 1-4 0ZM18 10a2 2 0 0 1 4 0v9a2 2 0 0 1-4 0Z",
  actividad:
    "M13.5 1.5C15 7 9 8.3 10.1 12.2c-2.2-1.3-2.6-3-2.4-5.1C2.8 11 2.2 17 6.7 20.5c2.8 2.3 8 2.7 11.6-.6 4.7-4.3 2.7-11.9-4.8-18.4ZM12 20c-4-.4-4.5-4-1.2-6.8.2 1.2.8 1.7 1.4 2 .3-1.2 1.3-2 1.3-3.5 3.8 4 2.3 8-1.5 8.3Z",
  marca:
    "M6 3h12v2h4v3c0 3-2.7 5.2-5.6 5.3a6 6 0 0 1-3.1 2.1v2.5H16a2 2 0 0 1 2 2v1H6v-1a2 2 0 0 1 2-2h2.7v-2.5a6 6 0 0 1-3.1-2.1C4.7 13.2 2 11 2 8V5h4ZM4 7v1q0 2.3 2.6 3.1Q6 9 6 7Zm16 0h-2q0 2-.6 4.1Q20 10.3 20 8Z",
}
const lines = {
  cambios: "M2 12h5m10 0h5M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0",
  propuestas:
    "M5 8v9M3 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 17V9q0-4-4-4h-3m3-3-3 3 3 3",
  repositorio: "M4 19V5q0-2 2-2h13v14H6a2 2 0 0 0 0 4h13M9 3v8l2.5-2 2.5 2V3",
  sincronizar: "M3 10A9 9 0 0 1 18 5l2 2m.5-5v6h-6M21 14A9 9 0 0 1 6 19l-2-2m-.5 5v-6h6",
  error: "M12 3 2 21H2L12 3Zm0 6v5m0 3v.2",
  vacio: "M4 8h16l2 7v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4l2-7Zm-2 7h6l2 2h4l2-2h6M12 2v2M5 3l1 1m13-1-1 1",
  reloj: "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0ZM12 7v5l3 2",
  ajustes: "M3 6h12m4 0h2M3 18h3m4 0h11M15 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM6 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z",
  usuario: "M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM4 21q0-6 8-6t8 6",
  limpiar: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  ojo: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm7 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z",
  codigo: "m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16",
  copiar: "M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM15 5q0-2-2-2H5q-2 0-2 2v8q0 2 2 2",
  buscar: "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0Zm12 5 6 6",
  flecha: "m6 9 6 6 6-6",
  salir: "M6 18 18 6M7 6h11v11",
  cerrar: "m6 6 12 12M6 18 18 6",
  bien: "m4 12 5 5L20 6",
  descarga: "M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3",
  calendario:
    "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4M17 3v4M3 10h18M8 15h.1m3.9 0h.1M16 15h.1",
  paleta:
    "M12 3a9 9 0 1 0 0 18c2 0 3-1.4 2-3-1.2-2-.5-3 1-3h2c7 0 5-12-5-12ZM7 12h.2M9 8h.2M14 7h.2M17 10h.2",
  luna: "M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z",
  sol: "M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  ampliar: "M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
  aleatorio: "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3",
  comparar: "M4 4h6v16H4q-1 0-1-1V5q0-1 1-1ZM14 4h6q1 0 1 1v14q0 1-1 1h-6Z",
  guia: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
}
const paths = { ...solid, ...lines }
export type Icon = keyof typeof paths
export const icons = Object.keys(paths) as Icon[]
export function icon(name: Icon, size = 20) {
  if (!Object.hasOwn(paths, name) || !Number.isInteger(size) || size < 12 || size > 96)
    throw new Error("Icono no válido.")
  const paint = Object.hasOwn(solid, name)
    ? 'fill="currentColor" fill-rule="evenodd" stroke="none"'
    : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${paint} aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
