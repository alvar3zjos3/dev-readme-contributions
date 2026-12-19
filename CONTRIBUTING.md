# Cómo contribuir

Usa Node.js 26 LTS, npm y una rama creada desde `master`. Mantén en español las etiquetas, los errores, las instrucciones y las pruebas.

```sh
git clone https://github.com/alvar3zjos3/dev-readme-contributions.git
cd dev-readme-contributions
npm ci --ignore-scripts
npm run build
npm start
```

Abre `http://localhost:3000`. El formulario se abre sin credenciales. Para recompilar y reiniciar al guardar usa `npm run dev`. Para consultar GitHub, copia `.env.example` como `.env` y configura las variables solo en tu equipo. Reinicia el servidor si cambian.

Ejecuta `npm run check` y `npm audit` antes de abrir un PR. Para la prueba del navegador instala Chromium con `npx playwright install chromium` o define `CHROMIUM_PATH` con la ruta del ejecutable. Ejecuta `npm run test:browser`. Las pruebas usan datos simulados y no necesitan secretos.

Para cambiar el catálogo edita `src/themes.ts` y ejecuta `npm run docs`. Conserva los nombres de entrada publicados en `src/aliases.ts` si cambias un identificador. Consulta el [informe de procedencia](docs/procedencia.md) antes de incorporar material externo. Comprueba la tarjeta en pantalla estrecha y ancha. Describe qué resolviste, cómo lo probaste y cualquier incompatibilidad. Revisa el [código de conducta](CODE_OF_CONDUCT.md) y la [guía de seguridad](SECURITY.md).

## Integración y versiones

Usa commits convencionales (`feat`, `fix`, `docs`, `test` o `ci`) y explica cualquier cambio incompatible. Actualiza [el historial](CHANGELOG.md). La CI comprueba las ramas propuestas a `master`. Configura los controles de calidad, seguridad y contenedor como obligatorios en las reglas de la rama. Revisa las propuestas de Dependabot y los SHA antes de integrar.

Para una publicación, una persona autorizada crea una etiqueta estable `vX.Y.Z` sobre un commit de `master`. El flujo valida de nuevo la matriz y la relación de la etiqueta con la rama antes de crear las notas en GitHub. Protege las etiquetas mediante reglas del repositorio. La publicación no mueve etiquetas mayores ni despliega servicios con credenciales personales.

### Verificación adicional

`npm run test:coverage` exige un mínimo del 93 % de líneas, 85 % de ramas y 92 % de funciones en el motor y el cliente de revalidación. El generador se ejercita aparte con Chromium.

Para reproducir el control de Vercel, instala la CLI aislada mediante `npm ci --prefix tools/vercel --ignore-scripts` y ejecuta `npm run test:vercel`. Solo se instala el binario compatible con el sistema. Se utiliza un directorio temporal con ajustes locales equivalentes y sin vincular cuentas ni desplegar. La actualización de sus binarios es independiente del paquete de producción.
