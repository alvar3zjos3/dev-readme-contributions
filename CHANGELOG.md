# Historial de cambios

## Pendiente de publicación

- Migración a Node.js 26 LTS, TypeScript y una función para Vercel. Se eliminan PHP, Apache, Inkscape y los archivos de caché.
- Rediseño del generador en violeta con nuevos iconos, buscador de temas, ampliación, prueba sobre fondo oscuro y descarga SVG. El dominio del proyecto abre el perfil real del autor. Las instalaciones propias empiezan vacías.
- El generador abre en modo oscuro. Los títulos se editan por separado de sus colores y la validación indica qué campo corregir. Se conservan el código y la imagen válidos del perfil.
- Animaciones SVG continuas por diseño, compatibles con la preferencia de movimiento reducido. Se añaden Anillo, Horizonte, Terminal y Relieve.
- Se añaden Radar, Fases, Ruta, Ascenso, Billete, Panel, Medallas y Balance. El selector muestra una pista para leer cada tarjeta.
- Se ofrecen 16 diseños con `layout` y 454 temas, incluidos 276 de Dev Readme Stats. Los enlaces sin tema pasan a Órbita. Para conservar la paleta anterior usa `theme=pulso`.
- Actualización condicional, límites de tiempo y recuperación de la última respuesta válida. Salida de la Action mediante sustitución atómica.
- Español predeterminado, validación estricta de opciones y matriz de pruebas para Linux, macOS y Windows.

Antes de actualizar, consulta la [matriz de compatibilidad](docs/auditoria.md) y la [guía de despliegue](docs/arquitectura.md).
