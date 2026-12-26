// El dominio canónico es público y fijo. Nunca se construye a partir del Host de la petición.
export const site = "https://dev-readme-contributions.vercel.app"
// El identificador de Search Console es público y pertenece solo a este dominio.
export const googleVerification = "xHWj-beqRbfax5xdM9zll1G19mpmZRqMU5AGQZUsUwo"
const brand = "Dev Readme Contributions"
export const pages = new Map<string, readonly [string, string]>([
  [
    "/",
    [
      "Tarjetas de contribuciones de GitHub para tu README",
      "Crea tarjetas de GitHub con tu calendario, rachas y estadísticas. Elige un diseño, personaliza sus colores y copia el código para tu perfil.",
    ],
  ],
  [
    "/generador",
    [
      "Editor de tarjetas",
      "Diseña una tarjeta de contribuciones de GitHub, personaliza el periodo y exporta SVG, PNG o Markdown para tu README.",
    ],
  ],
  [
    "/galeria",
    [
      "Galería de tarjetas de GitHub",
      "Compara diseños de la comunidad y abre una plantilla en el editor para adaptarla a tu perfil de GitHub.",
    ],
  ],
  [
    "/panel",
    [
      "Panel de contribuciones de GitHub",
      "Combina varias tarjetas de actividad en una o dos columnas. Descarga el panel como una imagen o añádelo a tu README.",
    ],
  ],
  [
    "/estadisticas",
    [
      "Estadísticas de contribuciones de GitHub",
      "Compara la actividad entre perfiles y periodos, analiza tus días activos y consulta el historial de rachas de GitHub.",
    ],
  ],
  [
    "/temas",
    [
      "Temas para tarjetas de GitHub",
      "Explora paletas claras y oscuras para el calendario, las rachas y los gráficos de tu tarjeta de GitHub.",
    ],
  ],
  [
    "/documentacion",
    [
      "Guía de tarjetas para el README",
      "Aprende a crear una tarjeta de actividad de GitHub, personalizar sus datos y añadirla al README de tu perfil con Markdown.",
    ],
  ],
  [
    "/versiones",
    [
      "Historial de versiones",
      "Consulta las novedades, correcciones y cambios de cada versión de Dev Readme Contributions y localiza las funciones disponibles.",
    ],
  ],
  [
    "/estado",
    [
      "Estado del servicio",
      "Comprueba la disponibilidad del calendario de GitHub y del generador de tarjetas.",
    ],
  ],
])

export function pageHtml(template: string, path: string, host?: string) {
  const data = pages.get(path)
  if (!data) throw Error("Página desconocida.")
  const [name, description] = data
  const title = `${name} · ${brand}`
  const canonical = site + path
  const image = site + "/compartir.png"
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": site + "/#sitio", name: brand, url: site + "/", inLanguage: "es" },
      {
        "@type": "WebPage",
        name: title,
        url: canonical,
        description,
        inLanguage: "es",
        image,
        isPartOf: { "@id": site + "/#sitio" },
      },
      ...(path === "/"
        ? [
            {
              "@type": "WebApplication",
              name: brand,
              url: site + "/generador",
              applicationCategory: "DeveloperApplication",
              operatingSystem: "Web",
              inLanguage: "es",
              description,
              image,
              isAccessibleForFree: true,
            },
          ]
        : []),
    ],
  }).replaceAll("<", "\\u003c")
  const verification =
    path === "/" && host?.toLowerCase() === "dev-readme-contributions.vercel.app"
      ? `<meta name="google-site-verification" content="${googleVerification}">`
      : ""
  const metadata = `<title>${title}</title>
    ${verification}
    <link rel="canonical" href="${canonical}">
    <meta name="description" content="${description}">
    <meta name="robots" content="${path === "/estado" ? "noindex,follow" : "index,follow,max-image-preview:large"}">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="es_ES">
    <meta property="og:site_name" content="${brand}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:image" content="${image}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Dev Readme Contributions · Tarjetas de actividad para GitHub">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${image}">
    <script type="application/ld+json">${schema}</script>`
  return template
    .replace("<!-- META -->", metadata)
    .replaceAll(`<a href="${path}">`, `<a href="${path}" aria-current="page">`)
    .replace("TITULO_PAGINA", name)
    .replace(
      "RESUMEN_PAGINA",
      path === "/generador" ? "Personaliza tu tarjeta y copia el código para tu README." : description,
    )
}
