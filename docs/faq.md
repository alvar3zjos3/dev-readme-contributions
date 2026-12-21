# Preguntas frecuentes

## ¿Qué cuenta GitHub?

Se suma el calendario de contribuciones que devuelve GitHub para el usuario. Incluye la actividad que GitHub considera válida, como confirmaciones de cambios, incidencias, propuestas de cambios y revisiones. Consulta las [reglas de GitHub](https://docs.github.com/es/account-and-profile/how-tos/contribution-settings/troubleshooting-missing-contributions). La visibilidad de la actividad privada depende del perfil y de los permisos. Trata todos los totales servidos como públicos.

## ¿Cómo comparo años?

Selecciona **Anuales y 3D**, elige **Año natural** y escribe el año. Pulsa **Comparar** antes de cambiarlo. La [guía del editor](estudio.md) explica los 16 diseños anuales, la diferencia con los últimos 365 días y el cálculo de las estadísticas.

## ¿Cómo leo el gráfico?

Panorama, Mosaico, Horizonte y Relieve representan 28 días consecutivos, también cuando eliges una racha semanal. El número junto a «Últimos 28 días» es la suma del periodo. En Mosaico se lee de izquierda a derecha y de arriba abajo. El último día está abajo a la derecha. La altura de la curva, las barras y los bloques y la intensidad de las casillas usan la raíz cuadrada del recuento relativo al máximo para que se distingan los días con poca actividad. Consulta `type=json` para ver cada recuento exacto en `recent`.

Estos otros seis diseños también usan los últimos 28 días, incluido hoy. El modo semanal solo cambia las rachas.

| Diseño    | Cómo leerlo                                                                                                                                                                                                          |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `radar`   | Cada eje suma los aportes de un día de la semana, empezando por el lunes arriba y siguiendo en sentido horario. El día con más aportes llega al borde. El barrido es decorativo.                                     |
| `fases`   | Cada luna representa siete días seguidos. Se leen de izquierda a derecha, del bloque más antiguo al más reciente. Una luna con 3/7 indica actividad en tres días, aunque en uno de ellos hayas hecho muchos aportes. |
| `ruta`    | Sigue la flecha de izquierda a derecha y vuelve por la segunda fila. El tamaño de cada punto refleja los aportes de ese día. El círculo del final marca hoy.                                                         |
| `ascenso` | La altura indica la suma acumulada desde el inicio del periodo. Un tramo horizontal indica que el total se mantuvo. La cifra junto al gráfico es la suma de esos 28 días.                                            |
| `billete` | El código de barras se lee de izquierda a derecha. Las líneas finas indican días sin aportes. Cuanto más ancha es la barra, mayor fue la actividad.                                                                  |
| `balance` | La barra superior suma los primeros 14 días y la inferior los 14 más recientes. Ambas usan la misma escala y muestran sus fechas y cifras exactas por defecto.                                                       |

**Panel** presenta las cifras en un marcador mecánico y **Medallas** muestra una insignia por métrica. Los efectos de movimiento dejan los valores intactos. Con **Ocultar total y gráfico** se retira también el historial reciente.

En Anillo, el arco interior indica cuánto representa la racha actual respecto a la mejor. Si ocultas una de esas métricas o aún no hay una marca, el arco de progreso desaparece. El borde exterior es decorativo.

## ¿Dónde escribo «La mejor racha»?

En **Colores y diseño → Textos de la tarjeta**, cambia **Título de la mejor racha**. Si quieres modificar la etiqueta de la racha en curso, usa **Título de la racha actual**. Al editar el enlace, usa `longest_label` y `current_label` respectivamente. El parámetro histórico `currStreakLabel` controla el color de la etiqueta actual. Usa, por ejemplo, `current_label=Mi+racha&currStreakLabel=FFA277`.

Si el color o tamaño están incompletos, el editor muestra una pista junto al campo. La imagen y el código que puedes copiar corresponden a la última configuración válida de ese perfil.

## ¿Por qué la tarjeta no se mueve?

El movimiento se ve en SVG cuando el visor admite animaciones CSS. Comprueba que **Desactivar animaciones** esté desmarcado, que la URL no incluya `disable_animations=true` y que el dispositivo permita el movimiento. Algunos visores externos generan una imagen fija. Abre el SVG en el navegador para comprobarlo. Un PNG siempre es estático.

## ¿Puedo usar un solo enlace para varias tarjetas?

Sí. En **Mi panel**, abre **Una sola imagen SVG** y copia el Markdown. Puedes combinar hasta seis tarjetas de una misma cuenta con una fecha de corte común. Para mezclar cuentas o añadir texto y animaciones, elige **Copiar panel**. [Consulta las condiciones del panel](estudio.md#una-sola-imagen-svg).

## ¿Cuándo termina una racha?

El día de hoy sigue abierto. Si ayer contribuiste y hoy aún no, mantienes la racha. Un día de descanso sin actividad prolonga una racha ya iniciada. No crea una racha por sí solo. Una semana empieza el domingo y cuenta una vez si contiene actividad. Los descansos diarios no se aplican al modo semanal. El total incluye todas las contribuciones del intervalo, también las de los días de descanso.

## ¿Qué ocurre si edito o elimino actividad?

En cuanto GitHub recalcule su calendario, la siguiente consulta correcta recogerá los cambios, incluso en años anteriores. El generador muestra la última comprobación. En un README, el proxy de imágenes de GitHub puede conservar una versión anterior. Una tarjeta generada como archivo necesita otra ejecución de la Action.

## ¿Por qué no aparece mi tarjeta?

En el dominio del proyecto se abre el perfil de `alvar3zjos3`. Sustitúyelo por tu usuario. En otras instalaciones el formulario empieza vacío. Con cero contribuciones verás ceros. Si falla la red o GitHub entrega solo una parte del calendario, se indica el problema y se conserva la última imagen válida del mismo perfil. Si aparece el límite de consultas, espera al reintento. Un error de configuración requiere revisar las variables en Vercel.

## ¿Cómo elijo la fecha?

Usa `d` o `j` para el día con o sin cero, `m` o `n` para el mes numérico, `M` o `F` para el nombre corto o completo del mes y `Y` o `y` para el año con cuatro o dos cifras. Prueba `d/m/Y`, `j M[ Y]` o `Y-m-d`. Los corchetes omiten el año actual. Los días proceden del calendario de GitHub. Cambiar la zona horaria solo ajusta el corte de hoy. Si eliges descansos, se aplican al modo diario.

[Volver al inicio](../README.md)
