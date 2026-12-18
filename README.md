<div align="center">

# Dev Readme Contributions

**Tu actividad en GitHub, de un vistazo.**

Muestra tus contribuciones, tu racha actual y tu mejor marca en el README de tu perfil.

[![Pruebas](https://github.com/alvar3zjos3/dev-readme-contributions/actions/workflows/ci.yml/badge.svg)](https://github.com/alvar3zjos3/dev-readme-contributions/actions/workflows/ci.yml)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-00866a)](LICENSE)

![Tarjeta de actividad de alvar3zjos3](docs/tarjeta.svg)

<sub>Captura real del 18 de diciembre de 2026. Abre tu generador para consultar los datos actuales.</sub>

[Usar la tarjeta](#usar-la-tarjeta) · [Temas](docs/themes.md) · [Vercel](#desplegar-en-vercel) · [Preguntas frecuentes](docs/faq.md)

</div>

## Usar la tarjeta

Abre el generador en la raíz de tu despliegue. Escribe tu usuario, elige uno de los **170 temas** y copia el Markdown. El generador usa el dominio que tienes abierto. Sustituye el dominio y el usuario de este ejemplo.

```md
![Mi racha en GitHub](https://tu-dominio.vercel.app/?user=alvar3zjos3&theme=papel)
```

El español es el idioma predeterminado. Puedes indicar `locale=es` si ya lo usas en tus enlaces. La tarjeta SVG se puede abrir directamente. Para consultar las cifras, añade `&type=json`. También puedes exportar a PNG con `&type=png`.

### Personaliza el diseño

**Pulso** combina un fondo oscuro con detalles verdes y turquesa. **Papel** prioriza la lectura en fondos claros y **Contraste** separa las cifras con amarillo y cian sobre negro. También puedes combinar los colores del [catálogo completo](docs/themes.md).

![Sistema de iconos de contribuciones, cambios, propuestas, repositorio, actividad, marca, sincronización, error y estado vacío](docs/identidad.svg)

### Opciones

| Parámetro                                                                                 | Uso                                                                                                                           |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `user`                                                                                    | Usuario de GitHub, sin arroba. Sin usuario se abre el generador en `/`.                                                       |
| `mode`                                                                                    | `daily` por días o `weekly` por semanas desde el domingo.                                                                     |
| `starting_year`                                                                           | Primer año incluido desde 2005 hasta el año en curso. Por defecto se usa todo el historial disponible.                        |
| `timezone`                                                                                | Zona IANA que determina el día actual. Por defecto se usa UTC. Ejemplo `Europe/Madrid`.                                       |
| `exclude_days`                                                                            | En modo diario, separa con comas los días de descanso, por ejemplo `sáb,dom` o `Sat,Sun`.                                     |
| `theme`                                                                                   | Identificador del [catálogo](docs/themes.md). Por defecto se usa `pulso`.                                                     |
| `background`                                                                              | Color o degradado de dos a cinco colores con ángulo en grados, por ejemplo `45,112233,334455`.                                |
| `border`, `stroke`, `ring`, `fire`                                                        | Borde, separadores, iconos principales y gráfico de actividad.                                                                |
| `currStreakNum`, `sideNums`, `currStreakLabel`, `sideLabels`, `dates`, `excludeDaysLabel` | Colores de cifras, títulos, fechas y descansos. Se admiten nombres CSS y hexadecimales de 3, 4, 6 u 8 cifras sin almohadilla. |
| `card_width`, `card_height`, `border_radius`                                              | Ancho 300–1200, alto 150–500 y radio 0–248 en píxeles.                                                                        |
| `hide_border`, `disable_animations`, `short_numbers`                                      | Usa `true` o `false` para ocultar el borde, desactivar la animación o abreviar las cifras.                                    |
| `hide_total_contributions`, `hide_current_streak`, `hide_longest_streak`                  | Ocultan bloques de métricas. Deja uno visible como mínimo.                                                                    |
| `date_format`                                                                             | Por ejemplo `d/m/Y` o `j M[ Y]`. Se omite la parte entre corchetes para el año actual. [Más detalles](docs/faq.md).           |

## Desplegar en Vercel

1. Importa tu copia del repositorio en [Vercel](https://vercel.com/new). Selecciona la rama de producción `master` tras integrar los cambios. Usa el directorio raíz, el ajuste **Other** y Node.js 26.x. Deja que `vercel.json` seleccione los comandos. No fuerces un directorio de salida.
2. En la configuración del proyecto, añade `TOKEN` como variable sensible de servidor. Usa un token de GitHub dedicado con lectura de datos públicos y sin permisos de escritura. Restringe `WHITELIST` a tus usuarios, separados por comas. Si la omites, cualquier persona puede consumir tu cuota consultando perfiles. Aplica límites por IP en el cortafuegos de Vercel para una instancia abierta.
3. Despliega y abre **Deployments → Visit**. En **Settings → Domains**, comprueba el dominio de producción y su certificado. Abre `/`, luego `/?user=TU_USUARIO&type=json` y la URL de imagen desde una ventana privada. El README necesita una URL pública y estable. Nunca incluyas el token en la URL.
4. Si cambias una variable, vuelve a desplegar. Para recuperar una versión anterior, promueve el último despliegue verificado.

El generador consulta cada 60 segundos mientras está visible. Muestra cuándo se sincronizó y conserva la última tarjeta válida ante errores transitorios. GitHub decide cuándo actualiza sus datos y puede almacenar imágenes de un README en su propio proxy. [Consulta los límites y la arquitectura](docs/arquitectura.md).

## Otros entornos

Consulta la [guía de operación](docs/arquitectura.md) para arrancar en Linux, macOS y Windows, construir la imagen de Docker o configurar Heroku. [La matriz de paridad](docs/auditoria.md) explica qué cambió en cada parámetro.

## Generar un archivo con GitHub Actions

La Action de este repositorio escribe un SVG en el espacio de trabajo. Una imagen guardada representa el momento en que se ejecutó el flujo. Para probarla desde una copia local en Actions, descarga primero el repositorio y usa este paso.

```yaml
- name: Generar mi tarjeta
  id: tarjeta
  uses: ./
  with:
    options: user=alvar3zjos3&theme=radical
    path: profile/racha.svg
    token: ${{ github.token }}
```

Desde otro repositorio sustituye `./` por `alvar3zjos3/dev-readme-contributions@SHA_REVISADO` con un commit completo de 40 caracteres. La salida `steps.tarjeta.outputs.path` indica la ruta. El paso no publica ni confirma cambios por sí solo.

## Desarrollo

[Guía de contribución](CONTRIBUTING.md) · [Conducta](CODE_OF_CONDUCT.md) · [Seguridad](SECURITY.md)

La aplicación funciona de forma independiente. La [licencia MIT](LICENSE) conserva la atribución de los datos de compatibilidad a Jonah Lawrence.
