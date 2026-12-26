# Auditoría técnica y matriz de paridad

## Alcance

Esta revisión abarca la web, la función de Vercel, la Action y las opciones de la API. Para consultar las pruebas y reproducir la compilación, sigue la [guía de contribución](../CONTRIBUTING.md).

## Verificación del estudio monocromo

La interfaz utiliza negro, blanco y grises. El selector muestra las 64 composiciones y la plantilla libre con sus temas sugeridos. La compilación genera una sola lámina estática a partir del [perfil de muestra](perfil.json). Cambiar el diseño conserva el tema elegido. El botón **Usar tema de la muestra** aplica la sugerencia y desactiva el tema automático. Los colores manuales siguen teniendo prioridad.

| Comprobación           | Alcance                                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run test:gallery` | Compara los PNG de referencia y genera los SVG con cada tema y cada idioma por separado.                                             |
| `npm run test:browser` | Recorre el editor, prueba el cambio de tema, la exportación, el panel, el trabajo sin conexión y el movimiento reducido en Chromium. |
| `npm run test:web`     | Comprueba referencias móviles y de escritorio, accesibilidad y navegación en Chromium, Firefox y WebKit.                             |
| `npm run test:load`    | Mide el paquete de producción y la concurrencia con datos locales.                                                                   |

Las pruebas de escritura en GitHub usan respuestas simuladas. El [estado del servicio](https://dev-readme-contributions.vercel.app/estado) indica si está habilitada la integración opcional. Guardar y exportar proyectos en el dispositivo funciona sin ella. Para activar la sincronización remota, consulta la [configuración de la aplicación de GitHub](arquitectura.md#conexión-opcional-a-github).

## Inventario de archivos y vinculación

En la raíz del clon, ejecuta `npm run build` y después `npm run check:files`. El [inventario](../scripts/inventario.ts) enumera los archivos registrados por Git, comprueba los nombres entre sistemas de archivos, detecta referencias locales sin destino y revisa el contenido según el formato. Para cada recurso estático generado coteja las cabeceras de Vercel y los bytes devueltos por el servidor local. El flujo de calidad repite la comprobación dentro de `npm run check`. El inventario estructural complementa las pruebas funcionales y visuales.

`git remote get-url origin` identifica la copia remota. `git ls-remote --symref origin HEAD` permite comprobar la rama predeterminada. Para la producción oficial, la rama es `main` del [repositorio](https://github.com/alvar3zjos3/dev-readme-contributions). Tras cada integración compara el commit de GitHub con el despliegue de Vercel, la versión de [estado](https://dev-readme-contributions.vercel.app/api/v3/status) y la etiqueta publicada. El acceso personal por OAuth se valida por separado desde **Mis proyectos**.

## Revisión desde la primera versión

La [matriz por versión](hoja-de-ruta.md) cubre el historial funcional desde la v1.0.0. Cada fila remite a una prueba, flujo o guía reproducible. Se contrasta el estado actual con las notas, sin ejecutar de nuevo los binarios antiguos.

- **Datos y disponibilidad.** La [integración HTTP](../tests/integration.test.ts) cubre cambios, años retirados, paginación, desconexiones, respuestas parciales, errores de cuota, 304 y recuperación. En producción, [la prueba del dominio](../scripts/produccion.ts) verifica el servicio desplegado. La actualización del editor y la caché de imágenes de GitHub tienen ritmos distintos.
- **Interfaz.** El recorrido móvil prueba las cuatro vistas, la revisión del README, las cuatro tarjetas, la edición de fotogramas, las colecciones y la recuperación de copias. Las comparaciones visuales y las pruebas de navegación se complementan. Las experiencias WebGL dependen del dispositivo.
- **GitHub.** La [prueba del servidor](../tests/account.test.ts) simula OAuth, la instalación, las revisiones y el permiso para abrir PR. La [prueba de navegador](../tests/browser.ts) intercepta las solicitudes de escritura. Para validar una instalación real sigue el [procedimiento de conexión](arquitectura.md#conexión-opcional-a-github). La sincronización privada y la publicación pública tienen destinos diferentes y requieren consentimiento independiente.
- **Publicación.** Las comprobaciones del PR preceden a la integración. Tras verificar la versión de producción y las pruebas de la rama principal se crea la etiqueta. El flujo valida el paquete y adjunta el inventario y los resúmenes SHA-256. El [monitor](../.github/workflows/monitor.yml) consulta el calendario cada seis horas según la programación de GitHub.

## Compatibilidad funcional

| Elemento                                                                                                        | Estado y decisión                                                                                                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`, `starting_year`, `timezone`                                                                             | Mejorado. Perfil validado, año desde 2005 y corte local con UTC por defecto. Considera el historial comunicado por GitHub, incluso anterior a la creación de la cuenta.                                                                         |
| `mode=daily`, `mode=weekly`, `exclude_days`                                                                     | Refactorizado con paridad en el cálculo. Periodo abierto, semana desde el domingo y descansos diarios. Acepta abreviaturas españolas e inglesas. Se rechazan combinaciones contradictorias.                                                     |
| Total, primera fecha, longitud y fechas de rachas actual y máxima                                               | Refactorizado con paridad. Se conserva la primera marca en empates. Las fechas sin actividad son nulas. Se añaden los últimos 28 días.                                                                                                          |
| `theme`                                                                                                         | 534 temas de generación local. Los identificadores anteriores siguen siendo entradas válidas, con paletas nuevas.                                                                                                                               |
| `layout`                                                                                                        | Hay 16 [diseños por periodo](estudio.md). Diez diseños representan los últimos 28 días. Anillo compara las rachas. Lista, Compacta, Terminal, Panel y Medallas presentan las cifras. Consulta la [guía de lectura](faq.md#cómo-leo-el-gráfico). |
| `background`, `border`, `stroke`, `ring`, `fire`                                                                | Refactorizados. Colores CSS, hexadecimal con transparencia y degradados acotados. Los dos últimos identificadores se aplican ahora a iconos y barras.                                                                                           |
| `total_label`, `current_label`, `longest_label`                                                                 | Textos independientes de los colores. Longitud limitada, controles rechazados y escape XML al presentar el texto.                                                                                                                               |
| `currStreakNum`, `sideNums`, `currStreakLabel`, `sideLabels`, `dates`, `excludeDaysLabel`                       | Preservados como parámetros de compatibilidad. Ahora se aplican a filas, fechas y descansos.                                                                                                                                                    |
| `hide_border`, `border_radius`, `card_width`, `card_height`                                                     | Mejorados con límites para evitar consumos arbitrarios al rasterizar. 495 × 195 por defecto, 495 × 112 en Compacta.                                                                                                                             |
| `hide_total_contributions`, `hide_current_streak`, `hide_longest_streak`, `short_numbers`, `disable_animations` | Refactorizados. La actividad reciente se oculta junto al total. Se rechaza ocultarlo todo. PNG estático.                                                                                                                                        |
| `locale` y `date_format`                                                                                        | Español predeterminado, 76 opciones regionales y alias `mal`, `zh` y `sr` bajo petición. Los formatos usan un subconjunto documentado. Se rechazan idiomas desconocidos. La cobertura de caracteres en PNG depende de DejaVu Sans.              |
| `type=svg`, `type=png`, `type=json`                                                                             | Preservados los tres formatos de éxito. Los fallos devuelven un estado HTTP y JSON en español salvo recuperación explícita de una copia válida.                                                                                                 |
| Formulario, vista previa, copia, enlace e inserción                                                             | Refactorizados con datos reales. Se conservan Markdown, HTML, URL, personalización y reinicio. Se usa el dominio del navegador y el selector de color nativo. El editor valida los campos antes de consultar la API.                            |
| Action y CLI                                                                                                    | Opciones en JSON o consulta, ruta SVG, usuario por defecto, token y salida `path`. Escritura atómica en el espacio de trabajo. Se sustituyó la invocación directa del antiguo archivo PHP.                                                      |
| `TOKEN` y `WHITELIST`                                                                                           | Se mantienen. La lista se compara sin distinguir mayúsculas. Se retiró la rotación aleatoria de tokens numerados para respetar la cuota y evitar mezclar identidades.                                                                           |
| `DISABLE_CACHE` y caché de archivos                                                                             | Eliminados. Se revalida el origen en cada lectura. No se usa un volumen persistente.                                                                                                                                                            |
| Contenedores, servidor local, Vercel y Heroku                                                                   | Sustituidos por una salida compartida y un servidor portable. Sin dependencia de paquetes del sistema para la generación de PNG.                                                                                                                |
| Traducción automática, publicación duplicada y actualización forzada de etiquetas                               | Eliminadas. El catálogo es versionado, se valida en CI y la publicación exige una etiqueta estable ya creada.                                                                                                                                   |

## Identidad y seguridad

Las 64 plantillas y el [constructor libre](estudio.md#constructor-libre) distribuyen la firma y las métricas según el espacio del gráfico. La vista inicial destaca el total sobre un fondo índigo y representa los últimos 28 días con una curva. Los [iconos](../src/icons.ts) comparten un área de 24 × 24 unidades, siluetas para métricas, trazo de 1,8 para controles, remates redondeados y tamaños entre 12 y 96. Se aceptan solo identificadores internos. Las rutas vectoriales son constantes y las etiquetas se escapan como XML. Los símbolos de cambios y propuestas son parte de la identidad visual. No representan métricas adicionales.

| Severidad inicial | Evidencia y respuesta                                                                                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Crítica           | No se confirmó un hallazgo crítico en el alcance revisado.                                                                                                                             |
| Alta              | El generador de archivos aceptaba destinos arbitrarios y escribía directamente. Se validan segmentos, extensión y enlaces simbólicos antes de sustituir el archivo.                    |
| Alta              | Años concurrentes sin plazo total y dimensiones sin máximo podían agotar recursos. Se limitan solicitudes, concurrencia, tiempo, tamaño de respuesta y píxeles.                        |
| Media             | La caché diaria podía ocultar correcciones o mezclar estados parciales. Se verifica el calendario completo antes de calcular y se identifica cualquier respuesta anterior.             |
| Media             | Acciones antiguas y permisos implícitos en flujos que podían escribir. Se fijan SHA, se eliminan confirmaciones automáticas y se aísla la publicación de etiquetas.                    |
| Media             | Dependencias externas de interfaz, cabeceras permisivas y errores internos visibles. Se sirven recursos locales, se restringe la política de contenido y se devuelven errores propios. |
| Baja              | Enlaces, instrucciones de despliegue y nombres de ramas obsoletos. Se validan los enlaces internos y el catálogo.                                                                      |

## Documentación y versiones

Se actualizaron `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `docs/faq.md`, `docs/themes.md`, las cuatro plantillas de incidencias y la plantilla de PR. Se añadieron `CHANGELOG.md`, `SECURITY.md`, esta auditoría y la [guía de operación](arquitectura.md). La licencia mantiene su aviso original.

| Antes                                                                    | Ahora                                                                                          |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| PHP 8.2 en CI y 8.3 en contenedores, Composer, PHPUnit 11                | Node.js 26 LTS, TypeScript, pruebas nativas y Playwright                                       |
| Node.js 22 para formato, Prettier y complemento de PHP                   | Biome, npm y bloqueo con integridad                                                            |
| Inkscape y ejecución de comandos                                         | resvg en WebAssembly con fuentes empaquetadas                                                  |
| Acciones con etiquetas mutables, instalación de PHP y escritura en ramas | Checkout y Setup Node con hash completo, CI para `main`, validación y publicación por etiqueta |

Consulta las versiones en [package.json](../package.json), el [bloqueo](../package-lock.json), [.nvmrc](../.nvmrc) y el [flujo de calidad](../.github/workflows/ci.yml). Los resultados de cada ejecución quedan asociados al commit en GitHub. Las pruebas de navegador y de HTTP utilizan datos aislados. El trabajo programado llama a GitHub con la Action real.

[Volver al inicio](../README.md)
