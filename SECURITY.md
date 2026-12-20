# Seguridad

Comunica vulnerabilidades mediante el canal privado de seguridad del repositorio si está habilitado o contacta en privado con la persona responsable. Indica el commit y una reproducción mínima con datos ficticios. Evita publicar tokens, cabeceras, archivos de entorno o capturas con información privada.

Si un token queda expuesto, revócalo de inmediato, reemplázalo en Vercel y vuelve a desplegar. Usa credenciales diferentes en producción y pruebas. No proporciones secretos a propuestas de cambios externas. Limita los usuarios permitidos mediante `WHITELIST`. La tarjeta y los datos agregados que devuelve la API son públicos.
