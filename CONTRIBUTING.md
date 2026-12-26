# Cómo contribuir

Usa Node.js 26 LTS, npm y una rama creada desde `main`. Mantén en español las etiquetas, los errores, las instrucciones y las pruebas.

```sh
git clone https://github.com/alvar3zjos3/dev-readme-contributions.git
cd dev-readme-contributions
npm ci --ignore-scripts
npm run build
npm start
```

Abre `http://localhost:3000`. El formulario se abre sin credenciales. Para recompilar y reiniciar al guardar usa `npm run dev`. Para consultar GitHub, copia `.env.example` como `.env` y configura las variables solo en tu equipo. Reinicia el servidor si cambian.

Ejecuta `npm run check` y `npm audit` antes de abrir un PR. Para la prueba del navegador instala Chromium con `npx playwright install chromium` o define `CHROMIUM_PATH` con la ruta del ejecutable. Ejecuta `npm run test:browser`. Las pruebas usan datos simulados y no necesitan secretos.

Para cambiar el catálogo edita `src/themes.ts` y ejecuta `npm run docs`. Conserva los nombres de entrada publicados en `src/aliases.ts` si cambias un identificador. Verifica los permisos de distribución y conserva los avisos exigidos al incorporar un recurso. Comprueba la tarjeta en pantalla estrecha y ancha. Describe qué resolviste, cómo lo probaste y cualquier incompatibilidad. Revisa el [código de conducta](CODE_OF_CONDUCT.md) y la [guía de seguridad](SECURITY.md).

## Integración y versiones

Usa commits convencionales (`feat`, `fix`, `docs`, `test` o `ci`) y explica cualquier cambio incompatible. Actualiza [el historial](CHANGELOG.md). La CI comprueba las ramas propuestas a `main`. Configura los controles de calidad, seguridad y contenedor como obligatorios en las reglas de la rama. Revisa las propuestas de Dependabot y los SHA antes de integrar.

Actualiza la versión en `package.json`, `package-lock.json`, la insignia del README y el encabezado del historial. Añade la entrega con un enlace a su prueba en la [matriz de funciones](docs/hoja-de-ruta.md). `npm run check:docs` comprueba la insignia, el historial y la matriz. La web y la API toman el número del paquete durante la compilación.

Para una publicación, una persona autorizada crea una etiqueta estable `vX.Y.Z` sobre un commit de `main`. El flujo valida de nuevo la matriz y la coincidencia de la etiqueta con la versión del paquete y su relación con la rama antes de crear las notas en GitHub. Protege las etiquetas mediante reglas del repositorio. La publicación no mueve etiquetas mayores ni despliega servicios con credenciales personales.

### Imágenes del perfil

Las 49 tarjetas, el resumen anual y las capturas del editor comparten la [instantánea pública de @alvar3zjos3](docs/perfil.json). Con `npm run docs` puedes regenerar los SVG sin acceder a la red.

Para renovar los datos, instala Chromium con `npx playwright install chromium` o usa `CHROMIUM_PATH`. Ejecuta `npm run docs:perfil`. El comando consulta la API pública del proyecto sin credenciales, comprueba los dos periodos y actualiza la fecha de portada, los recuentos diarios, los SVG y las cuatro capturas. Revisa los cambios antes de renovar las referencias visuales. Los recuentos se publican junto al nombre de usuario. No incluyas datos privados ni credenciales.

### Verificación adicional

Ejecuta `npm run docs` y `npm run test:gallery` para comprobar la galería. El control compara las huellas SHA-256 de las imágenes PNG con `tests/galeria.json` y verifica las combinaciones de diseños con temas e idiomas. Si has cambiado el aspecto a propósito, revisa visualmente los SVG y solo entonces renueva las referencias con `node scripts/gallery.ts --actualizar`. Ejecuta las pruebas otra vez antes de incluir los cambios.

`npm run test:coverage` exige un mínimo del 93 % de líneas, 85 % de ramas y 92 % de funciones en el motor y el cliente de revalidación. El generador se ejercita aparte con Chromium.

Para reproducir el control de Vercel, instala la CLI aislada mediante `npm ci --prefix tools/vercel --ignore-scripts` y ejecuta `npm run test:vercel`. Solo se instala el binario compatible con el sistema. Se utiliza un directorio temporal con ajustes locales equivalentes y sin vincular cuentas ni desplegar. La actualización de sus binarios es independiente del paquete de producción.

## Verificación de la interfaz

Después de compilar, instala los navegadores con `npx playwright install --with-deps chromium firefox webkit` y ejecuta `npm run test:web`. Se prueba el calendario y el selector de temas a 390 y 1280 píxeles. En Chromium también se ejecuta axe-core para WCAG A y AA 2.0 y 2.1 y se comparan capturas completas del editor con movimiento reducido. Si el diseño cambia deliberadamente, revisa las imágenes y genera las referencias con `WEB_ENGINE=chromium node tests/web.ts --actualizar` en Linux. Repite la prueba sin el indicador. Comprueba también el uso manual con teclado y lector de pantalla.

En macOS, ejecuta `npm run test:safari`. El servidor de prueba escucha solo en la interfaz local y añade al módulo servido una comprobación del editor que devuelve su resultado al mismo origen. La CI comprueba directamente Safari en su máquina macOS y WebKit por separado en Linux.

## Compartir un diseño con la comunidad

Abre un PR con una entrada en [scripts/comunidad.json](scripts/comunidad.json). Escoge un título único y breve, una colección, tu usuario de GitHub sin arroba y una combinación original de `layout` y `theme`. Puedes añadir `style`, `font`, `order`, `animation`, `rotation`, `tilt` y `border_radius` como cadenas. Usa los valores canónicos que aparecen en la URL del generador. No incluyas enlaces, scripts ni datos de otras cuentas.

Ejecuta `npm run check` y abre la galería después de compilar. Comprueba la vista móvil, la legibilidad y el movimiento reducido. La revisión verifica la autoría, la accesibilidad y la diferencia visual frente a las combinaciones existentes. Las propuestas aprobadas entran en la siguiente compilación.

## Preparar una versión

Desde la rama de trabajo, ejecuta `npm run version:next -- minor "Título en español" "Primera novedad" "Segunda novedad"`. Usa `patch` para correcciones compatibles, `minor` para funciones compatibles y `major` para una versión mayor. Revisa el manifiesto, el archivo de bloqueo, la insignia y el historial. Completa la matriz de funciones antes de abrir el PR. La integración permite conservar la versión o avanzar un paso. El asistente local deja la publicación pendiente. Al subir una etiqueta estable que coincida con el paquete, GitHub verifica el código y prepara las notas en español con la entrada correspondiente de [CHANGELOG.md](CHANGELOG.md).

Cuando añadas un diseño, revisa sus imágenes antes de ejecutar `node scripts/gallery.ts --actualizar`. Confirma la referencia nueva con `npm run test:gallery`.
