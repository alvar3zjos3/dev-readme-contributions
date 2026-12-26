# Arquitectura y operación

## Contrato de la aplicación

El paquete de producción se genera en `.vercel/output`. El servidor local, Heroku y Docker cargan el mismo controlador y los mismos recursos estáticos. La función de Node.js responde a GET y HEAD. El cliente recibe HTML en español y módulos de JavaScript. No hay un proceso permanente por visitante en Vercel.

| Ruta                                                                             | Resultado                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/` sin parámetros                                                               | Portada con una muestra fechada de la galería.                                                                                                                                                                     |
| `/panel`, `/temas`, `/galeria`, `/estadisticas`, `/documentacion` y `/versiones` | Accesos directos al editor.                                                                                                                                                                                        |
| `/generador`                                                                     | Formulario. En `/generador?user=alvar3zjos3` el navegador carga el perfil solicitado.                                                                                                                              |
| `/?user=alvar3zjos3`                                                             | Tarjeta SVG. También se conserva `/index.php?user=alvar3zjos3` como URL compatible.                                                                                                                                |
| `/?user=alvar3zjos3&type=png`                                                    | Imagen PNG generada en memoria mediante WebAssembly con fuentes locales.                                                                                                                                           |
| `/?user=alvar3zjos3&type=json`                                                   | `totalContributions`, `firstContribution`, `currentStreak` y `longestStreak` con inicio, fin y longitud, `mode`, `excludedDays` y `recent` con los 28 recuentos en orden cronológico. Una fecha ausente es `null`. |
| `/api/v1/card`                                                                   | Mismos parámetros y formatos que `/?user=…`. Se requiere usuario. Con periodo definido, JSON añade [el informe estadístico](estudio.md#ejemplos-de-api).                                                           |
| `/estado`, `/api/v1/status`                                                      | Página y JSON con la versión, el estado observado de GitHub, las lecturas, los fallos y la duración media de la instancia que responde.                                                                            |
| `/api/v1/history`                                                                | Disponibilidad, mediana y percentil 95 de los últimos 1, 7 y 21 días.                                                                                                                                              |
| `/api/v1/versions`                                                               | Versión del paquete y publicaciones estables encontradas entre las cien últimas publicaciones de GitHub.                                                                                                           |
| `/health`                                                                        | Estado del proceso y presencia de configuración. No consume cuota ni verifica la validez del token.                                                                                                                |

En [dev-readme-contributions.vercel.app](https://dev-readme-contributions.vercel.app/generador) el formulario consulta el perfil público de `alvar3zjos3` al abrirse. En otros dominios empieza vacío. Para compartir una configuración editable, usa [la ruta del generador](https://dev-readme-contributions.vercel.app/generador?user=alvar3zjos3&layout=mosaico&theme=nube). La imagen del README se solicita desde `/` con esos mismos parámetros. Las capturas de la documentación quedan fuera de la aplicación.

La [referencia de parámetros](../README.md#opciones) recoge colores y formatos. Los errores HTTP incluyen `error` en español y `code` numérico. Un 400 indica parámetros inválidos, un 403 un perfil no permitido, un 404 una ruta o perfil inexistente y un 405 un método no admitido. Los códigos 429, 502, 503 y 504 indican cuota agotada, error de origen, configuración o acceso inválidos y tiempo agotado, respectivamente.

## Versión y estado

La compilación toma la versión de `package.json`. La incrusta en la interfaz y la función y la expone como `X-Project-Version`. Al abrir la lista de versiones, el servidor consulta la API REST pública del repositorio con un plazo de cuatro segundos y un límite de 512 000 bytes. La solicitud es independiente del token de actividad. El campo `archive` contiene las 16 fechas de publicación históricas. El campo `items` identifica las versiones estables del repositorio actual. La web incorpora los títulos y las notas del historial al compilar. La lista se reutiliza un minuto por instancia. Si falla la consulta, se conserva la última lista y se permite reintentar al minuto.

El panel de estado se actualiza cada 30 segundos. Las cifras reflejan las consultas GraphQL de la instancia que respondió desde que se inició. Vercel puede cambiar de instancia en cada consulta. La página no mide la disponibilidad global ni realiza una consulta adicional a GitHub.

## Editor y animaciones

El [formulario](../client/app.ts) y el servidor comparten la [validación de colores y títulos](../src/fields.ts). El editor conserva la última configuración válida del perfil mientras se corrige un campo. Al cambiar de usuario descarta la imagen anterior.

Los diseños incluyen [animaciones CSS](../src/motion.ts) y [efectos configurables](../src/art.ts) en el SVG. La política de seguridad permite las hojas de estilo internas por su huella SHA-256. Los valores del usuario quedan fuera de esas reglas. El SVG consulta `prefers-reduced-motion` y el editor marca la opción de desactivar las animaciones si el sistema lo solicita. Con `disable_animations=true` y en PNG se omiten las reglas de movimiento. La animación es local y no genera peticiones a GitHub.

El [motor de temas](../src/themes.ts) construye las paletas locales al cargar el módulo. El servidor y el editor usan la misma correspondencia de [identificadores anteriores](../src/aliases.ts).

## Del calendario a la tarjeta

El motor convierte cada fecha a un número de día UTC y agrupa los días activos en un conjunto. En modo semanal cada semana se representa por su domingo. Un tramo empieza cuando no hay un periodo anterior contiguo. Gana el más largo y, en caso de empate, el primero en el tiempo. Los 28 días recientes se llenan con las cifras originales, sin sumar contribuciones por descansar.

1. El servidor valida el perfil, las opciones y la lista de acceso antes de consultar la API GraphQL de GitHub. Solo usa el destino fijo de GitHub y rechaza redirecciones.
2. Una consulta recupera el año de la fecha de corte y la lista de años con actividad. Para un intervalo definido se incluyen los años necesarios hasta el inicio del periodo de comparación. El calendario se divide en ventanas anuales, sin cursor. Se solicitan hasta cuatro años por página y dos páginas simultáneas. Se valida cada día, los rangos y la identidad temporal de la cuenta. Cualquier página incompleta invalida el conjunto.
3. Las actualizaciones periódicas, manuales y las consultas directas vuelven a leer también los años anteriores necesarios. Los cambios importan aunque el total sea el mismo. Las peticiones simultáneas con el mismo usuario, corte y año inicial comparten la lectura en curso. El presupuesto total de red es de 10 segundos y cada página admite hasta 500 000 bytes. La función de Vercel declara 20 segundos.
4. La respuesta incluye `ETag` del contenido, `X-Synced-At` en UTC, `X-Data-Status: actual` y `Cache-Control: private, no-store`. El cliente guarda la etiqueta solo en memoria y la envía en `If-None-Match`. En el editor la etiqueta también incluye el resumen, que puede cambiar aunque el SVG sea idéntico. Si Vercel omite las cabeceras personalizadas en una respuesta 304, el cliente verifica que la etiqueta corresponde a la misma URL y conserva la imagen, el resumen y la última hora de sincronización confirmada.
5. Con el perfil abierto se espera 60 segundos tras cada éxito. El formulario espera 350 ms después de escribir y entre 70 y 80 ms en controles rápidos. Se cancelan consultas anteriores y se comprueba la imagen antes de sustituir la visible. Se pausa al ocultar la página o perder la conexión y se reanuda al volver. El plazo del navegador es de 15 segundos.

Durante una edición, `X-Edicion: 1` permite reutilizar durante 20 segundos una lectura validada de la misma cuenta y fecha de corte. Un intervalo corto puede aprovechar un calendario más amplio si incluye tanto su periodo actual como el anterior. Un refresco manual invalida las demás vistas almacenadas para ese perfil. La siguiente edición puede reutilizar la lectura nueva. Se conservan hasta ocho calendarios por instancia. La edición mantiene la hora de la lectura original. Para periodos definidos el cliente recibe un resumen en `X-Resumen` junto a la imagen. Consulta las [fórmulas](estudio.md#cómo-se-calculan-las-cifras).

La espera tras fallos crece de 5 a 120 segundos y respeta plazos superiores de `Retry-After`. No hay garantía sobre la indexación de GitHub, la red ni la caché del proxy de imágenes de GitHub. Una imagen de un README no ejecuta el cliente del generador. El archivo de la Action cambia solo al volver a generarlo.

## Resiliencia y capacidad

El navegador usa `X-Actualizacion: 1` para recibir el fallo real y conservar la imagen anterior del mismo perfil con un aviso. Al cambiar de usuario se descarta la imagen anterior. Para peticiones directas, si falla temporalmente el origen, una instancia caliente puede devolver una representación íntegra previa de la misma consulta con `X-Data-Status: anterior`, `X-Upstream-Status` y la fecha original. En SVG y PNG la cabecera de la copia muestra un aviso y la fecha UTC de la última sincronización válida. Se guardan como máximo 64 respuestas y 8 MiB en memoria por instancia durante 30 minutos. Una instancia fría sin copia responde con un error. No hay almacenamiento persistente compartido.

Cada proceso limita las consultas a 120 por minuto y 12 lecturas simultáneas de calendarios distintos. Un límite de GitHub detiene nuevas lecturas hasta que venza la espera. En una instalación pública configura además el cortafuegos de la plataforma, cuotas por IP y alertas de consumo. Usa `WHITELIST` siempre que puedas. No se confía en cabeceras de IP enviadas por clientes.

## Variables

| Variable       | Dónde y para qué                                                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TOKEN`        | Solo servidor. Token de GitHub con lectura mínima. Nunca debe incluirse en enlaces, archivos versionados o variables de cliente. Las consultas necesitan credenciales. |
| `WHITELIST`    | Lista opcional de usuarios separados por comas. Vacía permite consultas públicas.                                                                                      |
| `PORT`         | Puerto del servidor persistente, 3000 si no se define. Heroku lo asigna.                                                                                               |
| `NODE_ENV`     | En `production` el servidor persistente exige `TOKEN` antes de escuchar.                                                                                               |
| `GITHUB_TOKEN` | Alternativa de la línea de comandos. La Action usa el token del trabajo por defecto.                                                                                   |

## Local y producción

Sigue la [guía de contribución](../CONTRIBUTING.md). Para generar un archivo ejecuta `npm run card -- --options="user=alvar3zjos3&theme=papel" --path=profile/contribuciones.svg`. La ruta debe ser relativa, sin enlaces simbólicos ni segmentos ocultos. La Action admite opciones en JSON o en formato de consulta. Si falta el usuario se usa el propietario del repositorio. La escritura temporal y el cambio de nombre ocurren en el mismo directorio.

En producción persistente instala también las herramientas de compilación con `npm ci --include=dev --ignore-scripts`, ejecuta `npm run build` y arranca con `node scripts/serve.ts`. El servidor escucha en todas las interfaces. Pon TLS y límites de tráfico en el proxy frontal. Los registros JSON del proceso omiten consultas, cabeceras y tokens. Al recibir SIGTERM o SIGINT deja de admitir solicitudes y cierra conexiones pendientes en 12 segundos.

## Vercel

Importa el repositorio con los [ajustes del README](../README.md#desplegar-en-vercel). El [contrato de salida v3](https://vercel.com/docs/build-output-api) incluye archivos estáticos y una función Node.js con el renderizador, las familias DejaVu Sans, Mono y Serif y el archivo latino de Plus Jakarta Sans. No exige Docker, extensiones de PHP, escritura local ni un dominio fijo.

- [ ] Configura el token y la lista de usuarios por entorno. No compartas credenciales de producción con ramas externas.
- [ ] Verifica la compilación, el commit y la rama asociados al despliegue. Anota en el registro de operación el dominio de producción de **Settings → Domains**, el SHA, la fecha y el responsable.
- [ ] Comprueba HTTPS, `/health`, el generador y los tres formatos desde una sesión sin autenticar. Un control de acceso de Vercel puede impedir que GitHub muestre la imagen.
- [ ] Comprueba que dos consultas iguales devuelvan 200 y 304 al repetir la etiqueta. Comprueba que se mantiene «Al día» incluso si la respuesta 304 llega sin `X-Synced-At`. Tras una contribución, verifica primero el calendario de GitHub y después el generador.
- [ ] Si cambia el dominio, actualiza los enlaces del README, el catálogo y el dominio del perfil inicial en `client/app.ts` y confirma la imagen desde GitHub. Supervisa los errores 429 y 5xx. Conserva el despliegue anterior para poder restaurarlo.

## Docker

Ejecuta `docker build -t contribuciones .` y `docker run --rm --read-only --cap-drop=ALL --env-file .env -p 3000:3000 contribuciones`. La imagen final usa un usuario sin privilegios y un control de salud HTTP. Para cambiar el puerto usa, por ejemplo, `-e PORT=3400 -p 3400:3400`. La prueba `npm run test:docker` requiere un motor de contenedores Linux, incluido Docker Desktop si usas Windows o macOS.

## Heroku

Crea una aplicación con el paquete de construcción de Node.js. Configura `TOKEN` y `WHITELIST` en las variables de la aplicación y usa `NODE_ENV=production`. Mantén disponibles las dependencias de desarrollo durante la compilación. Heroku ejecuta `heroku-postbuild` y después puede eliminarlas. El [Procfile](../Procfile) inicia el proceso web en `PORT`. Comprueba los registros, el estado del proceso, `/health` y la URL de imagen del dominio asignado. Ante una regresión, restaura la versión anterior de la aplicación.

[Volver al inicio](../README.md)

## Mediciones y límites compartidos

El [flujo de disponibilidad](../.github/workflows/monitor.yml) verifica el calendario público de producción cada seis horas y también permite una ejecución manual. El artefacto conserva durante 22 días la fecha, la latencia y el resultado. La página toma hasta 100 nombres de artefactos de la API pública del repositorio original. No descarga los archivos. El historial puede tardar diez minutos en actualizarse. Un intervalo sin muestras queda sin porcentaje. Los fallos del planificador o de subida pueden dejar huecos. La disponibilidad refleja los intentos registrados y la latencia solo las respuestas válidas.

Para compartir el límite de 120 consultas de tarjetas por minuto entre instancias, configura en el servidor las variables protegidas `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` de una base Redis de Upstash dedicada al despliegue. El contador usa una ventana fija por minuto UTC, sin identificadores personales. Solo requiere ejecutar el incremento y la caducidad mediante EVAL. Si la instalación carece de ambas variables permanece el límite por proceso. Si falta una de ellas o si Redis no responde, se devuelve 503. Verifica los costes de tu proveedor antes de habilitarlo y conserva las reglas por IP del cortafuegos de Vercel.

### Incidencias y actualización de imágenes

[Estado](https://dev-readme-contributions.vercel.app/estado) muestra las últimas 28 sondas por orden temporal, el último fallo y las interrupciones consecutivas observadas. Pasadas nueve horas sin una sonda reciente, se avisa de la falta de datos. Una sonda fallida representa una observación puntual. El tiempo de espera de GitHub, los respaldos servidos, las ediciones reutilizadas y las solicitudes simultáneas agrupadas se cuentan por instancia.

Cada lunes a las 07:41 UTC, el [flujo de galería](../.github/workflows/galeria.yml) obtiene el perfil público de producción, valida las imágenes y genera referencias PNG para las tarjetas, las colecciones y el resumen anual. Guarda un parche durante siete días y propone un PR para revisión si no existe uno abierto. La apertura automática depende del permiso de GitHub Actions para crear PR en el repositorio. Si GitHub rechaza expresamente ese permiso, el flujo emite una advertencia y el resumen enlaza la rama validada para abrir el PR manualmente. Otros errores de creación detienen el flujo. La integración queda en manos de quien revisa el PR.

## API v2 y aplicación instalable

La [tarjeta v2](https://dev-readme-contributions.vercel.app/api/v2/card?user=alvar3zjos3&layout=calendario&type=json) acepta los parámetros de v1. El SVG y el PNG mantienen su formato. La respuesta JSON incluye `schemaVersion`, `user`, `period` y `data` con las estadísticas de v1. La fecha UTC de lectura viaja en `X-Synced-At`, separada del contenido que determina el ETag. Las rutas `status`, `versions` e `history` también existen en v2. Los enlaces v1 siguen activos.

[Panel de ejemplo](https://dev-readme-contributions.vercel.app/api/v2/dashboard?user=alvar3zjos3&layouts=calendario,universo,metro,logros). `GET /api/v2/dashboard` devuelve JSON y añade `cards` con el identificador de diseño, la URL relativa y el SVG de cada tarjeta. Admite de uno a seis diseños distintos separados por comas en `layouts`, una cuenta y un periodo compartido. Por defecto solicita calendario, logros y resumen de los últimos 365 días. Obtiene un único calendario para el grupo. El número de solicitudes GraphQL depende de la paginación. Los parámetros específicos de bloques, resúmenes anuales e informes históricos se reservan para la ruta de tarjeta.

### Panel en una imagen

`GET /api/v2/panel.svg` devuelve un único SVG con una o dos columnas. Cada parámetro `card` es la consulta codificada de una tarjeta. Se conserva el orden de los parámetros repetidos. Ejemplo con JavaScript para un navegador en el dominio del generador

```js
const panel = new URL("/api/v2/panel.svg", location.origin)
panel.searchParams.set("columns", "2")
for (const layout of ["calendario", "logros"]) {
  const card = new URLSearchParams({ user: "alvar3zjos3", layout })
  panel.searchParams.append("card", card.toString())
}
```

El servidor valida entre una y seis consultas antes de contactar con GitHub. Todas deben tener el mismo usuario y fecha de corte. Rechaza `type`, `insights`, `wrapped` y `starting_year` dentro de una tarjeta. La ruta con su consulta admite hasta 4096 caracteres. La configuración que necesita más historial determina qué años se descargan. Cada tarjeta calcula sus rachas sobre el calendario compartido. Los identificadores internos del SVG llevan un prefijo por posición. La respuesta mantiene ETag, fecha de sincronización, aviso de respaldo y controles de cuota de la API. El SVG compuesto es estático y el tema automático usa su variante oscura.

### Editor y almacenamiento local

El editor permite combinar cuentas, fechas y opciones distintas mediante peticiones a `/api/v2/card`. Conserva las vistas previas en memoria, procesa como máximo dos consultas en paralelo y elimina las repetidas. Revalida el panel visible cada minuto y se detiene al cerrar o perder la conexión. La aplicación instalable usa una lista explícita de archivos públicos. El trabajador de servicio solo consulta la caché si falla la red. Excluye las consultas de la API, las imágenes de perfil y las URL con parámetros de usuario.

## Control del rendimiento y publicación

El informe de rendimiento del editor usa `web-vitals` en el dispositivo. Muestra LCP (pintado del contenido principal), INP (respuesta al interactuar) y CLS (inestabilidad visual). Una medición individual no sustituye al percentil 75 de una población real. No se envían mediciones. La biblioteca y su licencia Apache 2.0 se sirven en el mismo dominio, en `/web-vitals.js` y `/web-vitals.txt`.

La primera petición de GitHub descubre los años. Las siguientes omiten ese campo. El editor importa el informe al analizar, el explorador al abrirlo y las herramientas de color, GIF y Markdown al usarlas. Los anillos SVG agrupan los puntos de un mismo año para compartir el color. La protección frente a abuso incluye un máximo de 100 parámetros, el límite de URL, el control de solicitudes simultáneas, la lista opcional de usuarios y la cuota distribuida opcional. En comparaciones se valida a ambos usuarios antes de consultar y se contabilizan ambas lecturas.

Ejecuta `npm run build` y después `npm run test:load`. El [ensayo local](../tests/load.ts) usa 96 peticiones en ocho grupos de doce, GitHub simulado y límites de 24 consultas agrupadas y 5 segundos de p95. Mide un máximo de 8 MB de salida, 145 kB de JavaScript y 80 kB de HTML del editor, los dos últimos con gzip. La galería comprueba el límite de 180 kB por SVG. El ensayo local no predice la latencia de Vercel. El flujo [de disponibilidad](../.github/workflows/monitor.yml) solicita el calendario real cada seis horas y registra salud y latencia.

[Calidad y publicación](../.github/workflows/ci.yml) ejecuta CodeQL con consultas de seguridad ampliadas. Guarda el informe SARIF en los artefactos de la ejecución y bloquea errores y hallazgos de severidad alta o crítica. Las pruebas de navegador comprueban barras, solapamientos, animaciones, regresiones y navegación táctil desde 320 px.

En Linux se empaqueta `.vercel/output` dos veces con orden, permisos y tiempos normalizados y se exige igualdad byte a byte. El inventario SPDX procede del archivo de bloqueo e incluye dependencias de desarrollo. Solo se conceden permisos de identidad y certificación al trabajo que firma los artefactos, y escritura de contenido al de publicación. Para comprobar los archivos descargados de una versión desde la v3.19.0 ejecuta estos comandos en su directorio.

```sh
sha256sum --check SHA256SUMS
gh attestation verify vercel.tar.gz --repo alvar3zjos3/dev-readme-contributions --signer-workflow alvar3zjos3/dev-readme-contributions/.github/workflows/ci.yml
gh attestation verify componentes.spdx.json --repo alvar3zjos3/dev-readme-contributions --signer-workflow alvar3zjos3/dev-readme-contributions/.github/workflows/ci.yml
```

El inventario incluye metadatos de creación. La reproducibilidad se comprueba sobre el paquete de la aplicación. La certificación identifica la compilación en GitHub. El dominio servido por Vercel se valida por separado antes de etiquetar.

## Conexión opcional a GitHub

La lectura de contribuciones sigue usando `TOKEN`. La integración personal se habilita aparte y permanece desactivada si faltan variables o el dominio no coincide. Para habilitarla en Vercel sigue estos pasos.

1. Registra una GitHub App con autorización de usuario mediante OAuth, sin webhooks ni permisos de organización. Elige **Contents** de lectura y escritura y el permiso obligatorio de lectura de metadatos. Para abrir PR desde el editor, añade **Pull requests** de lectura y escritura y aprueba el cambio en la instalación. Cada usuario debe instalarla en los repositorios concretos que decida utilizar.
2. Usa el dominio HTTPS de producción sin barra final en `STUDIO_ORIGIN`. Configura como retorno de la aplicación `https://dev-readme-contributions.vercel.app/api/studio/callback` o la ruta equivalente en el dominio elegido.
3. En las variables de producción del servidor guarda el identificador de cliente `STUDIO_CLIENT_ID`, su secreto `STUDIO_CLIENT_SECRET` y un valor aleatorio independiente de 32 bytes en base64url en `STUDIO_SESSION_SECRET`. Vuelve a desplegar. No los incluyas en el repositorio ni en el cliente.
4. Prueba con un repositorio privado de prueba llamado `dev-readme-studio` que tenga un primer commit. Guarda una versión y comprueba la recuperación desde otro navegador. Sincronizar siempre requiere una acción del usuario. La biblioteca local funciona sin conectar una cuenta.

En el [formulario de GitHub Apps](https://github.com/settings/apps/new), usa la dirección pública de tu instancia en **Homepage URL** y la dirección de retorno completa en **Redirect URI**. Deja marcada la caducidad de tokens de usuario. Desactiva los comodines de la URL, la autorización durante la instalación, el flujo de dispositivo y el webhook. Deja en blanco la URL de configuración. Para una instalación personal selecciona **Only on this account**. Instala la aplicación únicamente en los repositorios que quieras conectar. Los permisos de la aplicación se aplican a todos los repositorios seleccionados.

El botón **Conectar GitHub** inicia OAuth con la misma GitHub App. Usa **Client ID** y **Generate a new client secret** de esa aplicación. No necesitas una OAuth App adicional ni una clave privada. El indicador de configuración solo confirma la presencia de las variables y el dominio. **Comprobar acceso** comprueba la lectura con la cuenta autorizada. Un envío confirmado a tu repositorio privado verifica la escritura. Al cambiar las variables de Vercel, despliega de nuevo en producción.

El flujo comprueba el origen de cada POST, el estado de un solo inicio y PKCE. La cookie cifrada y autenticada es segura, HttpOnly y SameSite=Lax. El inicio caduca a los diez minutos y la sesión a los treinta. El servidor no envía el token a los scripts ni sigue redirecciones de la API. Una escritura solo acepta al propietario autenticado y la revisión leída. Una creación sin revisión falla si el archivo ya existe. Al rotar el secreto de sesión se invalidan las sesiones anteriores. [Pruebas del flujo](../tests/account.test.ts).

## API pública v3

La web usa v3 para las consultas con versión explícita y conserva la URL corta `/?user=…` para insertar imágenes. Las tres rutas comparten cálculo y validación. Cada una identifica su versión en `X-Api-Version`. Los clientes que leían `report` o `insights` en la raíz de la respuesta v1 deben leer `data.report` o `data.insights` al pasar a v3. El editor admite la importación de enlaces de las tres versiones.

La raíz de producción es `https://dev-readme-contributions.vercel.app/api/v3`. Se admiten GET y HEAD sin enviar credenciales. Las rutas anteriores de v1 y v2 conservan sus contratos. La cabecera `X-Api-Version: 3` indica la revisión del contrato y `X-Project-Version` identifica la aplicación.

| Ruta                                                                                                                                                                                                                         | Resultado                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`/catalog`](https://dev-readme-contributions.vercel.app/api/v3/catalog)                                                                                                                                                     | Listas `layouts`, `themes` y `locales`. Incluye la opción de diseño libre. No admite parámetros.                                                                                            |
| [`/card`](https://dev-readme-contributions.vercel.app/api/v3/card?user=alvar3zjos3&layout=atlas)                                                                                                                             | Una tarjeta con los mismos parámetros visuales que en v2. SVG por defecto. Añade `type=png` para imagen fija o `type=json` para datos de una tarjeta estándar.                              |
| [`/activity`](https://dev-readme-contributions.vercel.app/api/v3/activity?user=alvar3zjos3)                                                                                                                                  | JSON histórico. Requiere `user` y acepta `goal`, `xp_per`, `xp_active` y `level_step`. `data.insights.timeline` contiene `from` y `values` diarios consecutivos desde el alta.              |
| [`/dashboard`](https://dev-readme-contributions.vercel.app/api/v3/dashboard?user=alvar3zjos3&layouts=atlas,metro)                                                                                                            | JSON con `cards` de una cuenta, hasta seis diseños distintos en `layouts` y un periodo compartido.                                                                                          |
| `/panel.svg`                                                                                                                                                                                                                 | Imagen única de una cuenta y fecha de corte. Repite `card` con las consultas codificadas de los diseños. Las historias, insignias, trofeos y archivos históricos se solicitan por separado. |
| [`/status`](https://dev-readme-contributions.vercel.app/api/v3/status), [`/history`](https://dev-readme-contributions.vercel.app/api/v3/history), [`/versions`](https://dev-readme-contributions.vercel.app/api/v3/versions) | Salud, muestras de disponibilidad y publicaciones, respectivamente.                                                                                                                         |

En las respuestas JSON de `card`, `activity` y `dashboard` se incluyen `schemaVersion` (3), `version`, `asOf` (fecha de corte), `user`, `period` y `data`. El encabezado `X-Synced-At` informa de la lectura real. Conserva `ETag` y envía `If-None-Match` en la siguiente actualización. Un 304 conserva la respuesta anterior. Si `X-Data-Status` indica `anterior`, muestra el aviso y la fecha. Los errores JSON contienen `code` y `error` en las rutas de actividad. Corrige los parámetros en 400, comprueba los permisos en 403 y el perfil en 404, respeta `Retry-After` en 429 y evita descartar datos válidos ante un 5xx.

```js
const base = "https://dev-readme-contributions.vercel.app/api/v3/"
const query = new URLSearchParams({ user: "alvar3zjos3", layout: "atlas", type: "json" })
const response = await fetch(base + "card?" + query)
if (!response.ok) throw new Error("No se pudo consultar la actividad.")
const { data, asOf } = await response.json()
console.log(asOf, data.totalContributions)
```

### Publicación con consentimiento

Para habilitar la escritura del README sigue la [configuración de la GitHub App](#conexión-opcional-a-github). El usuario debe autorizarla para el repositorio público que lleva su nombre. No hace falta un repositorio privado para esta operación. Se comprueba que la cuenta sea la propietaria y que el repositorio no sea una bifurcación. La única ruta de escritura pública es `README.md` en la raíz. La operación `propose` comprueba el archivo sobre un commit de la rama predeterminada, crea una rama `studio/readme-…`, escribe en ella y solicita un PR a la rama original. Si GitHub rechaza el PR, revisa esa rama antes de reintentar. No se fusiona ni se reintenta como escritura directa. Se exige confirmación y, al editar un archivo existente, su revisión previa. Un conflicto conserva los cambios de GitHub.

Las rutas con sesión bajo `/api/studio/` están separadas de la API de lectura. El navegador no envía el borrador a GitHub al previsualizar. El inicio de sesión, la transferencia de proyectos y la publicación de un README son acciones independientes.

## Visibilidad en buscadores

El servidor entrega títulos, descripciones, URL canónica y datos estructurados de cada página sin depender de JavaScript. El [mapa del sitio](https://dev-readme-contributions.vercel.app/sitemap.xml) incluye las ocho páginas públicas del dominio oficial. [robots.txt](https://dev-readme-contributions.vercel.app/robots.txt) anuncia el mapa. Las respuestas de API, las tarjetas dinámicas y el estado del servicio indican `noindex`. La privacidad de los proyectos se garantiza con autenticación y controles de propietario. El directorio solo expone identificadores de proyectos válidos a la sesión autorizada y el navegador filtra los resultados en memoria.

La portada del dominio oficial incluye la etiqueta pública de Google Search Console en el HTML inicial. Para verificar una dirección de Vercel, selecciona **Prefijo de la URL** con la dirección HTTPS completa y luego **Etiqueta HTML**. El método **Dominio** requiere controlar el DNS. Tras verificar la propiedad, envía `sitemap.xml` e importa la propiedad en Bing Webmaster Tools.

Para otro dominio, modifica `site` en `src/site.ts` y vuelve a compilar. La etiqueta de Google está limitada a `dev-readme-contributions.vercel.app`. Si quieres verificar tu propio despliegue, cambia también el dominio de esa condición y usa tu propio valor de `googleVerification`. Las previsualizaciones de redes sociales usan `/compartir.png`. No se incluyen rastreadores de terceros.
