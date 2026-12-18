# Preguntas frecuentes

## ¿Qué cuenta GitHub?

Se suma el calendario de contribuciones que devuelve GitHub para el usuario. Incluye la actividad que GitHub considera válida, como confirmaciones de cambios, incidencias, propuestas de cambios y revisiones. Consulta las [reglas de GitHub](https://docs.github.com/es/account-and-profile/how-tos/contribution-settings/troubleshooting-missing-contributions). La visibilidad de la actividad privada depende del perfil y de los permisos. Trata todos los totales servidos como públicos.

## ¿Cómo leo el gráfico?

Panorama y Mosaico representan 28 días consecutivos, también cuando eliges una racha semanal. El número junto a «Últimos 28 días» es la suma del periodo. En Mosaico se lee de izquierda a derecha y de arriba abajo. El último día está abajo a la derecha. La altura de la curva y la intensidad de las casillas usan la raíz cuadrada del recuento relativo al máximo para que se distingan los días con poca actividad. Consulta `type=json` para ver cada recuento exacto en `recent`.

## ¿Cuándo termina una racha?

El día de hoy sigue abierto. Si ayer contribuiste y hoy aún no, mantienes la racha. Un día de descanso sin actividad prolonga una racha ya iniciada. No crea una racha por sí solo. Una semana empieza el domingo y cuenta una vez si contiene actividad. Los descansos diarios no se aplican al modo semanal. El total incluye todas las contribuciones del intervalo, también las de los días de descanso.

## ¿Qué ocurre si edito o elimino actividad?

En cuanto GitHub recalcule su calendario, la siguiente consulta correcta recogerá los cambios, incluso en años anteriores. El generador muestra la última comprobación. En un README, el proxy de imágenes de GitHub puede conservar una versión anterior. Una tarjeta generada como archivo necesita otra ejecución de la Action.

## ¿Por qué no aparece mi tarjeta?

En el dominio del proyecto se abre el perfil de `alvar3zjos3`. Sustitúyelo por tu usuario. En otras instalaciones el formulario empieza vacío. Con cero contribuciones verás ceros. Si falla la red o GitHub entrega solo una parte del calendario, se indica el problema y se conserva la última imagen válida del mismo perfil. Si aparece el límite de consultas, espera al reintento. Un error de configuración requiere revisar las variables en Vercel.

## ¿Cómo elijo la fecha?

Usa `d` o `j` para el día con o sin cero, `m` o `n` para el mes numérico, `M` o `F` para el nombre corto o completo del mes y `Y` o `y` para el año con cuatro o dos cifras. Prueba `d/m/Y`, `j M[ Y]` o `Y-m-d`. Los corchetes omiten el año actual. Los días proceden del calendario de GitHub. Cambiar la zona horaria solo ajusta el corte de hoy. Si eliges descansos, se aplican al modo diario.

[Volver al inicio](../README.md)
