# Procedencia del código, los temas y los recursos

Dev Readme Contributions se distribuye bajo [MIT](../LICENSE). Esta revisión identifica qué se sustituyó, qué se conserva por compatibilidad y qué licencias siguen vigentes. Complementa la [auditoría funcional](auditoria.md).

## Punto de partida

El árbol de Git de la [importación en Dev Readme Contributions](https://github.com/alvar3zjos3/dev-readme-contributions/tree/63e5560c5243a1f5de0b707ec3bba48bf0d912b0) coincide con los 75 archivos de [github-readme-streak-stats de DenverCoder1](https://github.com/DenverCoder1/github-readme-streak-stats/tree/f7d79a7afc4ed21c0911460494045536d61ee58a). Ambos árboles tienen el identificador `2f65ffc865d50978fe63e422ab4dca5a8235bd0d`.

La [versión revisada antes de esta sustitución](https://github.com/alvar3zjos3/dev-readme-contributions/tree/029b67cfb97eea2f474bd2edcdd4ab46f29a1532) tenía 98 archivos. Se compararon las huellas de los archivos completos sin depender de sus rutas. Solo `LICENSE` permanecía idéntico. La migración anterior ya había sustituido el servidor PHP, las plantillas, los recursos de la web y los flujos de publicación. Quedaban datos coincidentes en otros formatos.

## Hallazgos y sustituciones

| Área        | Evidencia previa                                                                                                                                                                                                                    | Implementación actual                                                                                                                                                                                                                               |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Temas       | Al normalizar los identificadores, las 167 paletas de `src/themes.php` coincidían campo por campo con entradas de `src/themes.json`. Había además 11 temas locales y una copia de 276 paletas de `dev-readme-stats`.                | El [motor de color](../src/themes.ts) combina 26 parejas de pigmentos y 17 acabados. Junto con las 12 composiciones base produce [454 temas](themes.md). Se retiraron los dos archivos de datos.                                                    |
| Idiomas     | Se compararon los cinco títulos principales de cada idioma de `src/labels.json` con los textos del idioma correspondiente de `src/translations.php`. Coincidían los cinco en 62 casos, algunos en otros cinco y ninguno en español. | El [vocabulario](../src/language.ts) separa las unidades diarias y semanales. Se conservaron los títulos españoles del proyecto. Se sustituyeron los otros 335 títulos en sus posiciones respectivas. `Intl` da formato a fechas, números y listas. |
| Colores CSS | `src/colors.json` conservaba las mismas 149 palabras en el mismo orden que `src/colors.php`.                                                                                                                                        | El [validador](../src/colors.ts) construye las palabras de [CSS Color](https://www.w3.org/TR/css-color-4/#named-colors) por familias. Acepta los mismos nombres estándar y `transparent`.                                                           |
| Rachas      | El cálculo en TypeScript recorría todos los días o semanas desde la primera contribución.                                                                                                                                           | El [cálculo por intervalos](../src/streak.ts) agrupa fechas activas, prolonga los descansos y busca el inicio de cada tramo. Conserva el periodo abierto y, en caso de empate, la primera marca.                                                    |

Los identificadores públicos de los parámetros, la ruta `/index.php` y las opciones de la Action siguen siendo válidos. La ruta apunta a la misma función de Node.js que `/`. El paquete de producción se construye sin PHP ni los cuatro catálogos JSON anteriores.

Los [443 alias](../src/aliases.ts) solo traducen nombres antiguos a temas actuales. Los otros 11 identificadores conservan su nombre. Por ejemplo, `stats-github-dark` selecciona `zafiro-carbon` y `white` selecciona `zafiro-porcelana`. **Los enlaces siguen funcionando y los colores cambian.** El editor genera enlaces con los identificadores nuevos. GitHub GraphQL es la única fuente de actividad. La aplicación funciona sin consultar otro generador.

## Comprobaciones y alcance

- Se compararon las 454 paletas anteriores con todas las nuevas, ordenando sus campos e ignorando mayúsculas. Ninguna paleta completa coincidió. Se probaron todos los identificadores anteriores, las 7.264 combinaciones de diseño y tema y, por separado, las 1.088 combinaciones de diseño e idioma.
- Se contrastó el cálculo con el de la versión `029b67c` en 3.048 calendarios generados con semilla fija. Coincidieron todos los resultados en modo diario y semanal, incluidos descansos consecutivos, cambios de año y fechas fuera de orden.
- Las [pruebas del catálogo](../tests/catalog.test.ts) verifican los alias, los colores, las variantes regionales y el contraste de textos y acentos frente a cada color de fondo opaco de las paletas. El contraste con transparencia o colores personalizados depende del fondo elegido. Las [pruebas de empaquetado](../tests/platform.test.ts) revisan los avisos y la ausencia de los antiguos catálogos.
- Para reproducir las comprobaciones del proyecto, ejecuta `npm ci --include=dev --ignore-scripts`, `npm run check` y `npm run docs` con la [versión de Node.js indicada](../.nvmrc). El último comando regenera el catálogo y los 16 ejemplos con una misma instantánea. Las comparaciones con versiones anteriores corresponden a esta auditoría.

La revisión de líneas de texto normalizadas también detectó coincidencias en reglas CSS habituales, ajustes del editor, la referencia al esquema de Vercel y nombres de variables de la Action. Las palabras comunes, los formatos estándar y los contratos públicos pueden coincidir. Las pruebas de los 68 idiomas comprueban su funcionamiento. Queda pendiente su revisión por hablantes nativos y la cobertura de glifos en PNG depende de la fuente disponible.

## Licencias y límites

| Material                              | Aviso y alcance                                                                                                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Código y documentación                | [MIT](../LICENSE). Se conserva el aviso de Jonah Lawrence de 2020. El aviso de Jose Alvarez de 2026 corresponde a sus aportaciones al proyecto.                  |
| Catálogo anterior de Dev Readme Stats | Se conserva su [aviso MIT](../licenses/dev-readme-stats.txt) como referencia histórica. Las paletas de ese catálogo ya no se incluyen en la aplicación.          |
| Plus Jakarta Sans                     | La interfaz utiliza la fuente bajo [SIL Open Font License 1.1](../licenses/plus-jakarta-sans.txt). El paquete sirve el aviso en `/fuente.txt`.                   |
| DejaVu Sans y DejaVu Sans Bold        | La exportación PNG incluye las fuentes con los avisos de Bitstream Vera, DejaVu y Arev. Se copia el archivo `LICENSE` de `dejavu-fonts-ttf` junto a las fuentes. |
| `@resvg/resvg-wasm`                   | El exportador PNG incorpora la versión sin modificar con [MPL 2.0](../licenses/resvg.txt) y una [referencia a su código fuente](../licenses/origen-resvg.txt).   |

Esta es una revisión técnica de una base conocida. Se consultó el historial y se compararon implementaciones. El análisis no acredita autoría exclusiva ni constituye un desarrollo aislado del original. Se mantienen el historial y las atribuciones. MIT permite usar, modificar y distribuir esta versión bajo sus condiciones. Una licencia futura solo puede cubrir el material sobre el que se tengan los derechos necesarios y no retira los permisos ya concedidos. Los componentes externos conservan sus propias licencias.

[Volver al proyecto](../README.md)
