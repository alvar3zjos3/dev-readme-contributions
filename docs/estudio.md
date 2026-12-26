# Editor de tarjetas y estadísticas

[Abre el calendario](https://dev-readme-contributions.vercel.app/generador?user=alvar3zjos3&layout=calendario) y escribe tu usuario sin arroba. El editor consulta el calendario de GitHub. Las capturas muestran la actividad pública de [@alvar3zjos3](https://github.com/alvar3zjos3) en la misma fecha que la [galería del README](../README.md). Las vistas anuales y el constructor usan por defecto los últimos 365 días. Las tarjetas clásicas incluyen todo el historial.

![Editor con el calendario de actividad y el informe de @alvar3zjos3](generador.png)

## Encuentra un ajuste y recupera tu trabajo

La [guía rápida](https://dev-readme-contributions.vercel.app/documentacion) te lleva desde el nombre de usuario hasta el código para tu README. En **Personalizar**, busca «titulo de la racha actual» con o sin tildes. Pulsa Intro para abrir el primer resultado disponible. Los ajustes modificados llevan una marca violeta. **Pantalla completa** oculta la cabecera y el pie. Pulsa de nuevo el botón o usa Escape para salir.

Cada cambio válido del formulario guarda un único borrador en este navegador, incluido el nombre de usuario. Al volver, pulsa **Recuperar borrador** antes de editar. Abrir un enlace conserva el borrador hasta que hagas un cambio. En un equipo compartido, pulsa **Borrar borrador** al terminar. Las configuraciones con nombre y el panel se guardan por separado.

Pulsa el nombre del diseño bajo la imagen para abrir la lista completa sin salir de la vista previa. Las flechas bajo la tarjeta recorren los diseños del grupo actual. Al llegar al último vuelves al primero. La leyenda indica el diseño elegido y su posición. En móvil, la barra inferior te lleva a la vista previa, los ajustes, el panel y el código. También puedes abrir la [galería](https://dev-readme-contributions.vercel.app/galeria), los [temas](https://dev-readme-contributions.vercel.app/temas) o el [análisis](https://dev-readme-contributions.vercel.app/estadisticas) desde la portada.

## Explora tu actividad

1. En **Anuales y 3D**, elige **Calendario**. Cada columna empieza en lunes. El tono se intensifica con la actividad de ese día respecto al máximo del periodo. Los días fuera del periodo se dejan en blanco.
2. Selecciona **Año natural** para revisar desde enero o indica un año anterior para verlo completo. **Comparar** fija la primera tarjeta. Cambia el diseño o los colores y pulsa **Fijar actual** hasta reunir tres capturas junto a la vista en edición. Pulsa el nombre de una captura para recuperar sus ajustes. **Quitar** libera un espacio. **Terminar** o cambiar de usuario vacía la comparación. Prueba **Ciudad 3D** o cambia de año. Vuelve a pulsar el botón para soltarla.
3. En **Objetivos** o **Logros**, elige una meta. Los hitos se activan al alcanzar un aporte, siete días activos, cien aportes, treinta días activos y la meta. Los días activos pueden estar separados.
4. Consulta las estadísticas bajo la tarjeta. Prueba **Perfil** para hacerte una idea del resultado. Copia el código en tu README o descarga la tarjeta. Una imagen descargada conserva los datos de ese momento.

| Ciudad 3D                                  | Torres 3D                                   |
| ------------------------------------------ | ------------------------------------------- |
| ![Vista diaria en perspectiva](ciudad.svg) | ![Vista mensual en perspectiva](torres.svg) |

Ciudad divide el intervalo de izquierda a derecha en grupos de hasta 14 semanas. Una torre representa un día activo. La altura es proporcional a las contribuciones. Torres agrupa por mes. Son proyecciones en SVG que se pueden incluir en un README sin ejecutar JavaScript. Consulta los [32 diseños y sus leyendas](../README.md#personaliza-el-diseño).

### Calendario mensual

En la plantilla **Calendario**, pulsa **Ver mes** y elige una fecha para ver sus aportes. Las flechas del teclado mueven la selección un día o una semana. Inicio y Fin saltan a los extremos y Re Pág y Av Pág cambian de mes. **Ir al récord** busca el primer máximo de todo el periodo. Los días atenuados quedan fuera de la consulta. La selección y las cifras mensuales se calculan en UTC con la última lectura válida.

## Cómo se calculan las cifras

- **Periodo**. Las 32 plantillas de Anuales y 3D y Escenas muestran por defecto los últimos 365 días, incluido hoy. Los otros 16 empiezan con todo el historial. Al elegir un intervalo, el total y las rachas solo cuentan actividad dentro de sus límites. Los gráficos clásicos mantienen 28 posiciones y rellenan con cero las que preceden al intervalo.
- **Constancia**. Días con al menos un aporte divididos entre todos los días del intervalo. La media diaria incluye los días a cero. Los descansos configurados afectan a la racha diaria, sin añadir actividad.
- **Récords**. En un empate se muestra el primer día o mes que alcanzó el máximo. Los meses de los extremos pueden ser parciales. Historial calcula la mejor secuencia de días con aportes dentro de cada mes.
- **Comparación**. Hoy, 7, 30 y 365 días se comparan con el bloque anterior de igual duración. Un año natural se compara con el anterior hasta la misma fecha, ajustando el 29 de febrero al día 28 cuando corresponde. Si el total anterior es cero, la variación se muestra como «Sin base». En Evolución se alinean los meses por orden dentro de cada periodo.
- **Proyección anual**. El total desde el 1 de enero hasta la fecha final se divide por los días transcurridos y se multiplica por 365 o 366. Es una estimación a ritmo constante. En un año cerrado coincide con el total real.

### Ritmo semanal

Elige una tarjeta con periodo y abre **Actividad → Más estadísticas**. La tabla compara cada día de la semana en los dos intervalos. La media divide los aportes por todas las veces que aparece ese día en el periodo, incluidos los ceros. El porcentaje de actividad mide cuántas de esas fechas tuvieron aportes. Un guion indica que el intervalo no incluye ese día.

**CSV** descarga catorce filas en UTF-8 con separador de punto y coma y coma decimal. **JSON** conserva la precisión de ambos periodos. La descarga se genera en el dispositivo y utiliza las mismas cifras que la vista previa. La API ofrece los recuentos en `report.rhythm.current` y `report.rhythm.previous`, desde el lunes hasta el domingo.

### Intervalos y tendencias

En **Periodo → Entre fechas**, elige hasta 366 días incluidos. Se compara con los mismos días inmediatamente anteriores y las rachas se calculan hasta el último día elegido. La tarjeta admite `from=2026-04-01&to=2026-06-30`. Para cambiar de objetivo, elige hoy, 7 o 30 días y ajusta la meta de aportes.

**Más estadísticas** muestra el promedio por día con aportes y la semana de mayor actividad. La semana va de lunes a domingo y se limita a las fechas elegidas. **Analizar perfiles** compara los últimos 7 y 30 días con los periodos anteriores, indica la variación de aportes y los días activos. La distribución se calcula sobre la suma de las cuatro categorías disponibles en GitHub. Cuando el periodo anterior suma cero, el porcentaje no tiene base de comparación.

### Ejemplos de API

Sustituye el usuario de cada enlace por el tuyo. La [respuesta JSON](https://dev-readme-contributions.vercel.app/api/v1/card?user=alvar3zjos3&year=2024&type=json) añade `report` cuando hay un periodo definido. `values` contiene un valor por día desde `from` hasta `to`, `weekdays` empieza en lunes y `months` agrupa por mes. `previous` y `previousMonths` describen el periodo anterior. `change` es un porcentaje o `null`. Las opciones de visibilidad solo afectan a la presentación de las imágenes.

```md
![Mi año en perspectiva](https://dev-readme-contributions.vercel.app/api/v1/card?user=alvar3zjos3&layout=ciudad&theme=iris-prisma)
![Progreso anual](https://dev-readme-contributions.vercel.app/api/v1/card?user=alvar3zjos3&layout=objetivos&period=year&goal=1500)
```

## Personaliza y guarda

- **Ver todos** busca por nombre y filtra por fondo. La estrella guarda los temas favoritos en este navegador. **Aleatorio** combina diseño, estilo y tema.
- **Orden e iconos** permite arrastrar cada métrica o usar las flechas. Algunos diseños reservan un lugar para la métrica principal o prescinden de iconos. Ocultar el total oculta también el gráfico en las vistas anuales.
- **Colores y diseño** separa los títulos de sus colores. Para un degradado selecciona dos colores y un ángulo. En el campo de fondo puedes combinar hasta cinco colores.
- **Deshacer** y **Rehacer** recorren hasta 60 estados durante la sesión. En **Guardar y recuperar**, exporta o importa un archivo JSON de ajustes de hasta 12 000 bytes. Incluye el nombre de usuario. Los favoritos se guardan por separado. El archivo usa el esquema `version: 1` y no contiene credenciales ni el historial de contribuciones.
- **Adaptar al tema claro u oscuro de GitHub** genera un bloque HTML `<picture>` para pegar en Markdown o HTML. Alterna entre Carbón y Positivo. Puedes revisar ambas variantes cambiando el fondo de la vista previa. Los colores personalizados pueden afectar al contraste.

### Paleta a medida

En **Colores y diseño**, elige un color base y una superficie. La muestra cambia antes de aplicar la paleta. **Aplicar paleta** asigna once colores y desactiva el tema automático. **Mejorar contraste** busca el menor cambio en pasos de un punto porcentual hacia blanco o negro que alcance 4,5∶1 para cada texto. Puedes deshacer todo el ajuste de una vez.

Se evalúan los extremos del fondo y quince puntos interiores por tramo del degradado. Es una estimación. Una transparencia, una ilustración superpuesta o el fondo del perfil pueden alterar el resultado. Si las muestras no admiten un único color legible, el editor conserva el diseño y avisa.

## Parámetros del editor

Usa los siguientes valores junto a las [opciones generales](../README.md#opciones). Omite los parámetros que no necesites.

| Parámetro                                    | Valores y comportamiento                                                                                                                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `period`                                     | `day`, `week`, `month` y `365` para 1, 7, 30 y 365 días. `year` para año natural. `all` para todo el historial en los 16 diseños anteriores.                                                                                                     |
| `year`                                       | Año de 2005 al actual. Implica `period=year`. Usa `starting_year` solo con todo el historial.                                                                                                                                                    |
| `goal`                                       | Entero de 1 a 1 000 000 000. Por defecto 5, 25, 100 o 1000 aportes para hoy, semana, mes o año.                                                                                                                                                  |
| `style`                                      | `base`, `aurora`, `nebulosa`, `cyberpunk`, `glass`, `holograma`, `minimalista`, `arcade`, `blueprint`, `galaxia`, `liquido`, `espacio` o `pixel`.                                                                                                |
| `font`                                       | `sans`, `jakarta`, `mono` o `serif`. Plus Jakarta Sans se incrusta en SVG cuando está instalada. El PNG y las instalaciones sin esa fuente usan DejaVu Sans para `jakarta`.                                                                      |
| `order`                                      | Permutación de `012`. El 0 representa el total, el 1 la racha actual y el 2 la mejor racha.                                                                                                                                                      |
| `total_icon`, `current_icon`, `longest_icon` | `default`, `aportes`, `actividad`, `marca`, `calendario`, `reloj`, `cambios`, `propuestas`, `bien`, `sol` o `luna`.                                                                                                                              |
| `animation`                                  | `auto`, `neon`, `particles`, `counter`, `flow`, `pulse`, `gradient`, `draw`, `weeks`, `depth`, `light`, `transition`, `celebrate`, `rain` o `snow`. El contador anima cifras enteras. PNG y `disable_animations=true` conservan el estado final. |
| `animation_speed`                            | `0.5`, `1`, `1.5` o `2`. El valor predeterminado es `1`.                                                                                                                                                                                         |
| `animation_duration`                         | `auto` o `2`, `4`, `6` y `8` segundos antes de aplicar la velocidad.                                                                                                                                                                             |
| `animation_intensity`                        | `low`, `normal` o `high`. Modula el énfasis del movimiento.                                                                                                                                                                                      |
| `theme=auto`                                 | Enlace SVG con detección del esquema de color del visor. En PNG utiliza Carbón. Para GitHub se recomienda el bloque adaptable del editor.                                                                                                        |

## Versiones y servicio

En el historial busca una palabra como «calendario» o el número de una versión. Despliega cada título para consultar sus novedades. Las entradas del archivo incluyen la fecha original y funcionan sin red tras instalar el editor. Los enlaces con flecha llevan a las publicaciones actuales.

Pulsa la [versión de la cabecera](https://dev-readme-contributions.vercel.app/versiones) para ver la compilación y las versiones estables publicadas en GitHub. Consulta el [historial](../CHANGELOG.md) y el [estado del servicio](https://dev-readme-contributions.vercel.app/estado). Durante la edición el servidor puede reutilizar la lectura de GitHub durante 20 segundos. **Actualizar datos** solicita una nueva lectura. El proxy de imágenes de GitHub puede tardar en reflejar los cambios.

[Vista móvil](movil.png) · [Arquitectura](arquitectura.md) · [Inicio](../README.md)

## Edición y biblioteca

En Calendario puedes señalar o tocar una casilla y recorrer los días con el deslizador o las flechas. La lectura interactiva está en el editor. GitHub muestra la imagen. En escritorio aparece una miniatura cuando la tarjeta sale de la pantalla. En móvil pulsa **Vista** para volver a la tarjeta, **Personalizar** para cambiar los ajustes y **Código** para copiar el resultado. Si tu navegador ofrece **Instalar aplicación**, encontrarás el botón debajo de la introducción.

En **Guardar y recuperar** asigna un nombre a cada configuración. Se guardan hasta 20 diseños con el usuario en este navegador. **Copiar enlace editable** comparte los parámetros visibles con el dominio actual. **Probar README** procesa hasta 64 000 caracteres de Markdown en tu navegador. Coloca `{{tarjeta}}` donde quieras y descarga el archivo. La simulación omite HTML activo y recursos externos. El texto original se conserva en la descarga, así que revísalo antes de publicarlo.

También se admiten `speed`, `duration` e `intensity` como nombres cortos. Usa un solo nombre por control. `delay` retrasa el comienzo de 0 a 10 segundos enteros. `loop=true` repite, `false` o `1` reproduce una vez y `2`, `3` o `5` limitan los ciclos. `easing` acepta `auto`, `linear`, `ease`, `ease-in`, `ease-out` y `ease-in-out`. `animation_seed` (0–999999) reproduce la distribución de lluvia, nieve, partículas y confeti. La celebración requiere alcanzar `goal` con el total visible.

En **Estilo y animación → Línea de tiempo** elige Balanceo o Acercamiento. Selecciona un fotograma y ajusta la posición, la escala, el giro y la opacidad. Mueve el cursor a un punto libre y pulsa **Añadir aquí** para duplicar el fotograma seleccionado. La muestra reproduce un ciclo sobre una captura. La tarjeta final combina ese movimiento con los efectos, el retraso y las repeticiones. **Quitar secuencia** conserva el efecto del diseño.

`keyframes` recibe de dos a ocho grupos separados por punto y coma. El primero empieza en 0 y el último en 100. Cada grupo contiene seis enteros separados por comas en este orden. El tiempo crece de 0 a 100, X va de −30 a 30, Y de −20 a 20, la escala del 75 al 110 %, el giro de −10 a 10 grados y la opacidad del 25 al 100 %. [Abrir una secuencia](https://dev-readme-contributions.vercel.app/generador?user=alvar3zjos3&keyframes=0,0,0,100,0,100%3B50,0,-5,96,1,95%3B100,0,0,100,0,100). Los paneles y PNG son estáticos. Los SVG respetan la preferencia de movimiento reducido.

Prueba el [calendario por semanas](https://dev-readme-contributions.vercel.app/?user=alvar3zjos3&layout=calendario&animation=weeks&duration=6) o el [trazado progresivo](https://dev-readme-contributions.vercel.app/?user=alvar3zjos3&animation=draw). El dibujo sigue los trazos del gráfico. En los diseños sin líneas aparece la composición de izquierda a derecha. Las animaciones funcionan en imágenes SVG sin JavaScript. Un lector que omita las animaciones CSS muestra el resultado estático. El editor respeta el movimiento reducido del dispositivo. Algunos navegadores no trasladan esta preferencia a las imágenes incrustadas en un README. Para garantizar una tarjeta inmóvil en GitHub usa `disable_animations=true` o PNG.

Las muestras de movimiento respetan la preferencia del dispositivo. La ayuda de contraste compara los colores de texto con cada parada opaca del fondo seleccionado. No evalúa efectos superpuestos ni sustituye una revisión de accesibilidad.

## Análisis histórico

En **Análisis histórico y comparación** pulsa **Analizar perfiles**. El segundo usuario es opcional. Se incluyen años sin actividad desde el alta y los años anteriores que GitHub indique. El año en curso es parcial y se usa UTC. La comparación respeta la lista de acceso. Los commits, incidencias, propuestas de cambios y revisiones proceden de los totales anuales de GraphQL. GitHub aplica reglas de visibilidad y atribución distintas para el calendario, por lo que su suma puede diferir.

### Historia y explorador 3D

Abre [Estadísticas](https://dev-readme-contributions.vercel.app/estadisticas), analiza el perfil y despliega **Historia y explorador 3D**. El calendario muestra una fila por año con semanas de lunes a domingo. Cada anillo corresponde a un año, desde el más antiguo dentro hasta el más reciente fuera. Cada punto agrupa la actividad de una semana.

- [Calendario completo en SVG](https://dev-readme-contributions.vercel.app/api/v2/card?user=alvar3zjos3&archive=calendario)
- [Anillos en PNG](https://dev-readme-contributions.vercel.app/api/v2/card?user=alvar3zjos3&archive=anillos&type=png)

Las escenas interactivas usan WebGL. Arrastra para girar o selecciona el lienzo y usa las flechas. La superficie, la ciudad y el jardín recorren un año por vez. El globo y la galaxia reúnen toda la cuenta. Las posiciones del globo ordenan días, sin significado geográfico. Puedes pausar, cambiar la fecha, ajustar la velocidad o guardar la vista 3D en PNG. En ausencia de WebGL se mantiene el calendario. La consulta `insights=true` incluye `timeline.from` y `timeline.values` con un valor por fecha UTC desde el alta.

### Informe personal

En [Estadísticas](https://dev-readme-contributions.vercel.app/estadisticas) pulsa **Analizar perfiles** para consultar `insights.analysis`. La constancia expresa el porcentaje de días con actividad en los últimos 30 días disponibles desde el alta. El historial anterior excluye esa ventana. La diferencia entre meses, trimestres y semestres usa la media diaria para que se puedan comparar periodos de distinta duración. Se indican las fechas observadas en UTC y los periodos parciales.

La previsión suma a los aportes actuales la media diaria del año multiplicada por los días restantes. Para una cuenta nueva se toma la fecha de creación. La fecha estimada redondea hacia arriba los días necesarios. El intervalo de escenarios aplica los percentiles 10 y 90 de las medias de hasta 52 bloques consecutivos de siete días completos, desde la fecha de corte hacia atrás. Con menos de cuatro semanas se omite. Es un análisis de sensibilidad al ritmo semanal. No representa una probabilidad de acierto, puede excluir la estimación central y no anticipa vacaciones o cambios futuros. Sin actividad se omite el trimestre destacado y no se calcula fecha de meta.

[Consulta ampliada](https://dev-readme-contributions.vercel.app/api/v1/card?user=alvar3zjos3&type=json&insights=true&goal=1000) con `type=json&insights=true` y todo el historial. El índice de día comienza en lunes con 0. La fecha estimada divide los aportes que faltan por el promedio diario de este año y redondea hacia arriba. Se omite si ya se alcanzó la meta, el promedio es cero o la fecha supera diciembre.

Por defecto, cada aporte suma un punto y cada día activo cinco adicionales. El nivel es uno más la parte entera de la raíz cuadrada de los puntos divididos entre cien. Los logros reconocen 1, 30, 100 y 365 días activos y la meta anual. Son indicadores del perfil para este proyecto.

## Perspectiva y archivos de imagen

En **Ciudad 3D**, arrastra la vista o mueve los controles de rotación e inclinación. Al detenerte se vuelve a proyectar cada parcela con la cámara elegida. Los enlaces guardan `rotation` entre 0 y 360 grados y `tilt` entre 10 y 75. Los valores iniciales son 45 y 30. El README conserva la orientación elegida.

**Circular** agrupa los días por mes en sentido horario y muestra los días activos en el centro. **Sistema solar** numera los meses y escala los planetas por total de aportes. **Montañas** contrasta los bloques de siete días con el periodo anterior. **Píxeles** agrupa cada mes en filas de cinco días.

El editor ofrece descargas locales de WebP estático en navegadores compatibles y GIF de 24 fotogramas con un reflejo animado y fondo oscuro. El navegador puede congelar las animaciones internas del SVG al dibujar el GIF. Si desactivas las animaciones o prefieres movimiento reducido, el GIF tiene un único fotograma. SVG y PNG siguen disponibles mediante la API.

## Constructor libre

Abre [el lienzo](https://dev-readme-contributions.vercel.app/generador?user=alvar3zjos3&layout=libre#constructor) o pulsa **Constructor libre** después de escribir tu usuario. La cabecera indica siempre la cuenta y el intervalo de datos. El espacio de trabajo tiene 24 columnas y 8 filas.

![Vista del constructor con el calendario y las rachas de @alvar3zjos3](constructor.png)

1. Puedes partir de la plantilla o elegir **Lienzo vacío**. Pulsa un elemento para añadirlo o arrástralo desde el panel de elementos. Se admiten 12 bloques, con un máximo de dos calendarios.
2. Para mover el bloque, arrástralo en el lienzo o selecciónalo en **Capas** y edita su columna y su fila. Con el foco en el lienzo, usa las flechas para mover y Mayús con flechas para redimensionar. Las coordenadas visibles empiezan en 1.
3. En **Propiedades**, ajusta el tamaño, escribe hasta 32 caracteres o elige un icono. Un bloque de texto que contenga una variable admite hasta 100 caracteres. Cada bloque admite color propio, latido, brillo o flotación. **Al fondo** y **Al frente** permiten superponer paneles, gráficos y textos. Usa **Deshacer** para recuperar lo eliminado durante la sesión.
4. Pulsa **Listo** para volver al editor. Elige el tema, la meta, la tipografía, el fondo y el periodo. Puedes reabrir el lienzo, guardar la composición en la biblioteca, descargarla o copiar su enlace editable. El texto y el nombre de usuario forman parte del enlace. Evita incluir datos privados.

El calendario se lee por semanas de lunes a domingo. El gráfico acumula aportes en hasta 48 bloques cronológicos de tamaño similar. La insignia sin texto propio muestra los logros desbloqueados sobre cinco. Los indicadores y la barra de meta se recalculan al consultar la tarjeta. «Ocultar total y gráfico» retira los bloques de total, calendario, gráfico y objetivo. Las etiquetas personalizadas son texto plano.

### Controles táctiles y capas

Amplía el lienzo con dos dedos o con los botones de escala. Arrastra el espacio vacío para desplazarte. Pulsa el porcentaje para volver al 100 %. **Pantalla completa** expande el editor. Arrastra una esquina de la selección para ajustar el tamaño. Las guías aparecen cuando coinciden los centros o bordes. Los botones de centrado respetan la cuadrícula.

Asigna el mismo grupo A, B, C o D a varias capas para moverlas juntas. Un grupo se detiene al llegar a un borde o si una capa está bloqueada. Puedes ocultar un elemento y recuperarlo desde **Capas**. El texto de un bloque oculto sigue en el enlace. Con el foco en el lienzo, usa Ctrl o ⌘ con D para duplicar, Z para deshacer y Mayús + Z para rehacer. Supr elimina la selección.

**Edición de precisión.** Usa Alt con las flechas para desplazar un cuarto de celda. Durante el arrastre las guías atraen bordes y centros cercanos. Mantén Alt para desactivar el ajuste. Activa **Seleccionar área** y arrastra sobre las capas. Puedes moverlas juntas o repartir el espacio entre al menos tres bloques. Los bloqueados y ocultos se excluyen.

**Forma y acabado** permite girar de −180° a 180°, recortar hasta un 40 % por lado, aplicar una máscara, añadir un borde y superponer luz radial al degradado lineal. La plantilla adaptable elige una distribución según el ancho disponible y el formato. En **Componentes y vista previa** puedes guardar hasta 24 selecciones y ver las proporciones relativas de 320, 495 y 720 píxeles en paralelo. Se ajustan al espacio disponible.

En un bloque de texto puedes escribir `Hola, soy {{username}}`, `Este año he realizado {{contributions}} contribuciones.`, `Mi mejor racha es de {{longest_streak}} días.` o `He completado el {{goal_percentage}} % de mi objetivo.`. Los datos corresponden al periodo elegido. Elige el año natural y el modo diario para estos ejemplos. Una métrica oculta se muestra con una raya.

**Guardar y recuperar** conserva hasta 60 estados del borrador en este navegador. Al recuperar el borrador se recuperan sus cambios si el estado coincide. Borrar el borrador elimina ese historial. Descarga el proyecto completo si deseas mover también el historial y los componentes. **Importar JSON** valida el archivo antes de sustituir el historial y combinar las bibliotecas. El JSON simple sigue siendo compatible.

Cada bloque acepta un noveno campo opcional. Por ejemplo, `[80,true,"ffb5a3",1,false,false]` indica 80 % de opacidad, sombra, segundo color del degradado, grupo A, sin bloqueo y visible. Las composiciones anteriores siguen siendo válidas.

### Formato de composición

Para la API, combina `layout=libre` con `blocks`, un arreglo JSON codificado con `URLSearchParams`. Cada bloque contiene en orden tipo, columna y fila desde cero, ancho, alto, color hexadecimal de seis cifras sin almohadilla o cadena vacía, movimiento y texto o identificador de icono. Se rechazan coordenadas fuera del lienzo. Sin `blocks` se usa la plantilla inicial y con `[]` un lienzo vacío.

```js
const options = new URLSearchParams({
  user: "alvar3zjos3",
  layout: "libre",
  blocks: JSON.stringify([
    ["calendario", 0, 0, 24, 4, "", "", ""],
    ["total", 0, 4, 8, 4, "", "", ""],
    ["racha", 8, 4, 8, 4, "", "latido", ""],
    ["mejor", 16, 4, 8, 4, "ffb5a3", "", "Récord"],
  ]),
})
const enlace = "https://dev-readme-contributions.vercel.app/api/v1/card?" + options
```

También se admiten `activos`, `grafico`, `meta`, `fondo`, `texto`, `icono` e `insignia`. Los movimientos posibles son `latido`, `brillo` y `flotar`. El campo vacío conserva el bloque estático. Para `icono` usa un identificador de icono de la tabla de parámetros distinto de `default`. Los bloques admiten en conjunto hasta 1500 caracteres y 2600 posiciones codificadas en la URL. La consulta completa admite hasta 3700 posiciones con `blocks`.

## Escenas

Elige **Escenas** para ver estas 16 composiciones. Cuando una ilustración combina días en tramos, se suman los aportes de cada tramo y se comparan con el mayor del mismo periodo. Los relieves y puntos usan una escala de raíz cuadrada para que también se distingan los días con poca actividad.

- **Universo** (`universo`). Cada día ocupa un lugar en los brazos de una galaxia. Los puntos crecen con los aportes.
- **ADN** (`adn`). Doble hélice con una conexión por intervalo y más intensidad en los tramos activos.
- **Océano** (`oceano`). Tres olas siguen los aportes de los tramos recientes.
- **Arquitectura** (`arquitectura`). Cada torre representa un tramo. Su altura refleja la actividad.
- **Circuito** (`circuito`). La actividad ilumina las pistas hacia el procesador.
- **Vitral** (`vitral`). Facetas coloreadas según el volumen de cada tramo.
- **Aurora** (`aurora`). Cortinas de luz que siguen la evolución de las contribuciones.
- **Metro** (`metro`). Una estación por mes. Las estaciones con mayor actividad son más grandes.
- **Espiral** (`espiral`). Desde el centro hacia fuera, cada punto representa un día.
- **Isla** (`isla`). El relieve de la isla muestra la actividad por intervalos.
- **Constelaciones** (`constelaciones`). Las estrellas de los días consecutivos con actividad se unen por trazos.
- **Ecualizador** (`ecualizador`). Cada barra muestra la intensidad relativa de un intervalo.
- **Cascada** (`cascada`). Los caudales verticales crecen según los aportes por tramo.
- **Prisma** (`prisma`). Los prismas muestran los totales de cada mes.
- **Velocímetro** (`velocimetro`). La aguja indica el porcentaje alcanzado de tu objetivo.
- **Pixel City** (`pixel-city`). Cada edificio de píxeles resume un tramo de actividad.

## Puntos y retos

En **Puntos y niveles** puedes cambiar `xp_per` (1 a 100 por aporte), `xp_active` (0 a 500 por día activo) y `level_step` (1 a 10 000, por defecto 100). El nivel siguiente requiere tantos puntos como la base multiplicada por el cuadrado del nivel actual. La [tarjeta Logros](https://dev-readme-contributions.vercel.app/api/v1/card?user=alvar3zjos3&layout=logros&period=year&xp_per=2&goal=1000) usa solo el periodo visible. Las cinco insignias señalan el primer aporte, 7 días activos, 100 aportes, 30 días activos y la meta de aportes.

En **Análisis histórico y comparación** se puede fijar la misión de aportes y días activos de la semana en curso desde el lunes UTC. Si eliges dos cuentas públicas distintas se suman sus aportes semanales para la meta de equipo. Una contribución de cada cuenta al mismo proyecto cuenta para ambas. El resultado depende de la actividad que GitHub haga visible. Los objetivos se calculan al consultar y no conceden permisos ni publican cambios.

Las temporadas muestran el nivel de cada año por separado. Los rangos empiezan en Aprendiz (1), Explorador (10), Constructor (20), Especialista (30), Arquitecto (40), Maestro (50), Leyenda (75) y Élite (100). Indican actividad y constancia con tu configuración de puntos. No califican la calidad del código ni la experiencia profesional.

La colección enlaza las tarjetas `award=estreno`, `semana`, `mes`, `centena`, `constancia` y `milenio` por 1, 7, 30, 100, 365 y 1000 días activos acumulados, además de `objetivo` para la meta del año. Por ejemplo, [trofeo de cien días](https://dev-readme-contributions.vercel.app/api/v2/card?user=alvar3zjos3&award=centena). Admite `theme`, `goal` y `type=png`. Las fechas se reconstruyen con el calendario disponible y pueden variar al editar la actividad. La rareza es una categoría del diseño.

El análisis histórico calcula el nivel durante toda la vida del perfil. Desde el primer día de cada mes en UTC, `insights.challenges` cuenta aportes y días activos. Ajusta `monthly_goal` (1 a mil millones, 100 por defecto) y `active_goal` (1 a 31, 15 por defecto). Este último se limita a la duración real del mes. Los trofeos se obtienen al superar el mejor mes previo en aportes, días activos o días consecutivos dentro del mes, en ese orden. Un empate o la falta de una marca previa dejan el trofeo pendiente.

## Galería de la comunidad

Usa **Fijar** en hasta cuatro tarjetas para compararlas. La selección se mantiene al filtrar y mientras la página siga abierta. En móvil se apilan para que las cifras sean legibles. **Papel** reúne composiciones claras y **Luz** explora transparencias, auroras y prismas. El comparador usa las mismas imágenes de muestra y no solicita datos a GitHub.

Busca por título, autor, diseño o tema. Filtra por colección o pulsa la estrella para crear una selección local de favoritos. Elige **Usar con mi usuario** para conservar tu cuenta al cambiar el diseño. La fecha de las miniaturas corresponde a la muestra pública del proyecto. La tarjeta aplicada solicita la actividad de la cuenta que escribiste.

Para intercambiar diseños pulsa **Compartir** en el generador. Quien lo recibe puede pegar el enlace en la galería y pulsar **Importar con mi usuario**. Solo se aceptan rutas de tarjetas o del generador en el dominio actual o en el oficial. El navegador lee los parámetros sin visitar el enlace. También puedes [proponer una plantilla](../CONTRIBUTING.md).

## Mi año en GitHub

Abre el [resumen](https://dev-readme-contributions.vercel.app/generador?user=alvar3zjos3#anual), selecciona un año y elige una lámina horizontal o una historia vertical. Se usan el tema del editor y la meta de aportes si está activa. Cada pareja de barras muestra primero el mes del año anterior y después el del año elegido. La figura radial representa los doce totales mensuales. El porcentaje compara la suma del año hasta el día de corte en UTC con la del mismo periodo anterior. Al 29 de febrero le corresponde el 28 si el año anterior fue más corto.

En **Trayectoria por año**, cada barra se compara con el año de mayor actividad. Pulsa una cifra para abrir el resumen de ese año. El historial se solicita una vez al desplegar la sección.

El parámetro `wrapped=readme` genera la lámina de 900 × 508 y `wrapped=social` genera la historia de 1080 × 1920. Ambas están en español y admiten `user`, `year`, `theme`, `goal`, `disable_animations` y `type`. El SVG se actualiza al consultar la URL. El PNG descargado es una imagen fija. El enlace de Markdown conserva el año que seleccionaste. Elimina `year` para que siga el año actual.

## Mi panel

1. Escribe tu cuenta en **Personalizar** y elige una plantilla. Puedes partir de una composición del constructor libre. Pulsa **Añadir al panel** cuando la vista previa esté lista.
2. En un panel vacío, elige **Panorámica**, **En breve**, **Órbita** o **Paisaje** y pulsa **Crear con mi usuario**. Panorámica combina Calendario, Universo, Metro y Logros. Elige una o dos columnas. En móvil el editor muestra una tarjeta por fila para facilitar la edición. El código respeta la distribución elegida.
3. Añade encabezados o notas de hasta 180 caracteres. Reordena con las flechas o arrastra. **Editar** devuelve la tarjeta al generador. Cambia su aspecto y pulsa **Actualizar en el panel** para conservar la posición. Puedes cancelar la edición.
4. **Guardar** copia un componente a la biblioteca del panel. Usa **Insertar** para reutilizarlo. Cada panel admite doce componentes y la biblioteca guarda hasta veinticuatro. Las composiciones de tarjetas de **Guardar y recuperar** siguen disponibles aparte.
5. Pulsa **Copiar panel** y pega el HTML en tu README. El texto se escapa y las imágenes apuntan a la URL de tu instancia. Las horas y los controles solo aparecen durante la edición. GitHub decide cuándo renueva su copia de cada imagen.

Usa las flechas de la cabecera de **Mi panel** para deshacer y rehacer hasta 30 ediciones de la sesión. Al importar o recibir otra copia por sincronización, empieza un historial nuevo. Recargar la página conserva el panel guardado y borra su historial.

### Una sola imagen SVG

Abre **Una sola imagen SVG** en **Mi panel**. Comprueba el resultado en **Abrir SVG** y pulsa **Copiar Markdown**. Se respetan la distribución, el orden, los textos de las tarjetas y sus periodos. Cada petición a la imagen vuelve a consultar el calendario. GitHub puede guardar temporalmente una copia.

Usa de una a seis tarjetas de la misma cuenta. Para combinar periodos elige una fecha de cierre común. El editor agrupa tarjetas con el mismo año, la misma fecha final explícita o sin esas dos opciones. El panel SVG omite el título exterior, pausa el movimiento y usa la variante oscura del tema automático. Si añades notas, encabezados, un año inicial o más de seis tarjetas, utiliza **Copiar panel** para conservar la composición en HTML.

### Guardar y sincronizar

Los ajustes, textos y usuarios permanecen en el almacenamiento local de este navegador. Exporta una copia JSON antes de borrar los datos del sitio. El archivo incluye la biblioteca del panel. No escribas información privada que no quieras compartir en el README.

Si el navegador admite acceso a archivos, exporta el JSON a tu propia carpeta sincronizada. En cada dispositivo abre **Guardar y sincronizar** y selecciona **Vincular archivo**. El navegador leerá la copia externa al abrir el panel o volver a la ventana. Pulsa **Sincronizar ahora** para escribir los cambios locales. Si ambas copias han cambiado, se detiene la escritura. Exporta la versión local con otro nombre, compara los archivos y vuelve a vincular el que quieras conservar.

El vínculo dura la sesión. La transferencia depende de tu proveedor de archivos. Evita editar desde dos dispositivos a la vez. En navegadores sin selector compatible puedes usar **Exportar JSON** e **Importar JSON**.

### Instalación y uso sin conexión

Abre el generador por HTTPS y espera a que cargue una vez. Pulsa **Instalar** cuando esté disponible o utiliza la opción de instalación del navegador. En iOS puedes añadirlo a la pantalla de inicio desde Compartir. Sin red puedes abrir **Mi panel**, modificar textos, reorganizar elementos, recuperar diseños y exportar el código. Los datos de GitHub y las imágenes personalizadas requieren conexión. La caché de la aplicación contiene solo la interfaz, las dependencias y las muestras públicas.

## Probar una tarjeta en la portada

Elige Ciudad 3D, Solsticio o Frecuencia. La portada muestra una captura de datos de @alvar3zjos3 con fecha UTC. Puedes abrir el ejemplo pulsando la imagen o introducir tu usuario y pulsar **Usar diseño**. Solo al abrir el generador se solicita la actividad de la cuenta.

## Presentación en el README

En **Añadir al README**, abre **Presentación en el README** para describir la imagen, enlazar a la cuenta de GitHub o ajustar su posición. La alineación y el ancho se aplican al insertar el código HTML o Markdown. El modo URL entrega solo la dirección de la imagen. **Probar README** muestra la composición sin activar enlaces y la descarga de Markdown incluye tus ajustes. Estos ajustes pertenecen al documento actual y no se guardan en la tarjeta ni en el enlace editable.

## Laboratorio de color

Abre **Colores y diseño → Laboratorio de color**. Elige un PNG, JPEG o WebP de hasta 5 MB. Se reduce en tu navegador y se agrupan los tonos similares en cinco muestras como máximo. Pulsa una muestra y luego **Aplicar paleta**. Utiliza **Mejorar contraste** para acercar la legibilidad del texto a 4,5∶1.

El simulador ofrece una aproximación estática de protanopia, deuteranopia y tritanopia sobre la vista previa. Compara tres alternativas de fondo según el contraste del gráfico, los títulos o los acentos del diseño. Puedes guardar hasta 16 combinaciones en este navegador o transferirlas como JSON de versión 1 con sus once tonos y un máximo de 2 KiB. Las combinaciones explícitas sustituyen al modo adaptativo.

## Relatos e insignias

En **Análisis histórico y comparación** pulsa **Analizar perfiles** y abre **Tarjetas, insignias y datos** en cada perfil. Los enlaces se pueden insertar directamente en Markdown. Por ejemplo, `![Mi evolución](https://dev-readme-contributions.vercel.app/api/v2/card?user=alvar3zjos3&story=evolucion)`.

| Parámetro de imagen                         | Contenido                                                                                                                                                                                                       |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `story=comparacion&peer=octocat`            | Dos perfiles distintos. Muestra los últimos 28 días en la misma escala, totales históricos, días activos desde el alta y rachas diarias. Ambas cuentas deben estar autorizadas y cada una consume una consulta. |
| `story=evolucion`                           | Acumulado mensual desde el alta. Usa `disable_animations=true` para fijar la curva.                                                                                                                             |
| `story=mes`                                 | Mes en curso y mejor día. Cambia al solicitarla tras el inicio del mes en UTC.                                                                                                                                  |
| `story=aniversario`                         | Antigüedad, total, días activos y mejor racha.                                                                                                                                                                  |
| `badge=racha`, `record`, `activos`, `nivel` | Racha actual, récord, días activos o nivel histórico con puntuación predeterminada.                                                                                                                             |
| `badge=meta&goal=1000`                      | Porcentaje de la meta anual, incluso si supera el 100 %.                                                                                                                                                        |
| `badge=crecimiento`                         | Cambio frente al mes anterior hasta el mismo número de día o su último día si es más corto. Sin base si el periodo anterior suma cero.                                                                          |

Cada petición admite solo una tarjeta o insignia, `user`, `theme` y `type=png` o SVG por defecto. Los siete temas de temporada son `navidad`, `noche-de-halloween`, `primavera`, `verano`, `otono`, `invierno` y `aniversario-de-github`. No cambian por sí solos. El proxy de imágenes de GitHub puede demorar la actualización.

Descarga los recuentos diarios completos en CSV o JSON desde el informe. Para el diseño actual usa SVG o PNG en la vista previa, o WebP, GIF o PDF en **Añadir al README**. El PDF contiene una imagen estática sobre blanco a la medida de la tarjeta.

## Mis proyectos

Guarda la tarjeta, el historial de edición, los componentes, el panel y el borrador de README juntos. Da un nombre al proyecto y pulsa **Guardar versión** en cada punto que quieras conservar. Admite 20 proyectos y hasta 12 versiones por proyecto en este navegador, sujetas al espacio disponible. Al alcanzar la duodécima se pide permiso antes de sustituir la más antigua. Abrir una versión sustituye el trabajo en pantalla y agrega sus componentes a la biblioteca local. Descarga una copia JSON de hasta 500 kB antes de cambiar de equipo o borrar datos del navegador.

Para llevar una versión a otro dispositivo sin descargar archivos, abre **Sincronizar con GitHub** si tu instalación tiene [acceso opcional](arquitectura.md#conexión-opcional-a-github). Usa un repositorio privado propio llamado `dev-readme-studio`, sin bifurcación y con una rama inicial. Instala la GitHub App solo en él, guarda el trabajo local y conecta la cuenta. Envía la versión tras revisar el destino. En el segundo dispositivo abre [Mis proyectos](https://dev-readme-contributions.vercel.app/generador#proyectos). Al conectar GitHub se carga el listado de copias privadas. Filtra por parte del nombre, con o sin tildes, y pulsa una fila. Si hay una sola coincidencia también puedes pulsar Intro. Confirma la apertura antes de sustituir tu trabajo. **Actualizar lista** recoge cambios de otros dispositivos sin sobrescribir el editor. GitHub devuelve hasta 1000 entradas en la carpeta. Si la lista es parcial, escribe el nombre completo y pulsa **Recuperar copia**. Guarda el resultado localmente para añadirlo al historial de ese navegador. La sincronización es manual.

El archivo `proyectos/nombre.json` conserva el historial de la tarjeta y el texto del borrador. El nombre pasa a minúsculas sin tildes y los espacios se convierten en guiones. Dos nombres con la misma forma normalizada identifican el mismo archivo. Las revisiones remotas quedan en los commits. Si hay un conflicto, descarga tu versión local, recupera la remota y concilia los cambios antes de volver a enviar. Cerrar sesión elimina la cookie local. Para revocar el permiso retira el acceso de la aplicación en GitHub.

## Constructor del README

1. Diseña tu tarjeta y abre **Añadir al README → Probar README**. Elige una sección, edita el contenido Markdown o importa tu archivo `.md` en UTF-8. Puedes dar formato al texto seleccionado y añadir títulos, tablas, citas, listas o enlaces.
2. Usa **Insertar tarjeta** o **Insertar panel**. Cada aparición de `{{tarjeta}}` usa la presentación configurada. `{{panel}}` requiere un panel compatible con una sola imagen. La vista previa muestra los dos tipos de tarjeta y trata el HTML ajeno como texto. Las imágenes externas quedan representadas por sus descripciones.
3. Copia el documento o descarga **README.md**. La salida completa admite 64 000 caracteres. Guarda una versión en **Mis proyectos** para conservar el borrador, el panel y el diseño juntos.
4. Si la instalación permite [publicar con GitHub](arquitectura.md#publicación-con-consentimiento), conecta tu cuenta desde **Mis proyectos**. Autoriza el repositorio de tu perfil. Vuelve a abrir la versión y pulsa **Revisar publicación en GitHub**. Compara los dos textos completos y revisa el repositorio de destino. El resumen delimita el bloque entre la primera y la última diferencia, incluidas las líneas intermedias. **Abrir PR en GitHub** permite revisar y fusionar allí los cambios en una rama pública. **Publicar directamente** pide otra confirmación y reemplaza todo el archivo. Si lo has cambiado desde otro dispositivo, revisa de nuevo la copia remota. También puedes cancelar y descargar una copia.

### Compartir e instalar

Selecciona una versión guardada y pulsa **Compartir versión por enlace**. Confirma la inclusión del proyecto completo. El navegador lo comprime y añade al fragmento del enlace, sin subirlo a un servicio de almacenamiento. **Cualquier persona con el enlace puede leer el borrador, los componentes y el historial**. Revisa antes el contenido. Si supera 9 kB comprimidos, usa el archivo JSON. Al abrir el enlace se valida el proyecto y se pide confirmación antes de cargarlo.

Cuando el navegador permita instalar Studio, usa **Instalar aplicación**. Los accesos directos del sistema abren el editor, los proyectos, las estadísticas y el panel en los dispositivos compatibles. La aplicación conserva los recursos públicos para editar sin conexión. Las tarjetas actualizadas, la sincronización y la publicación requieren red. Al aparecer **Actualizar aplicación**, guarda el trabajo antes de recargar.

## Colecciones personales

Abre **Galería de la comunidad → Mis colecciones**. Crea una colección, fija entre uno y cuatro diseños de cualquier grupo y pulsa **Añadir fijados**. Puedes repetirlo sin duplicarlos. **Ver colección** filtra la galería y permite quitar diseños. Puedes cambiar el nombre o eliminar una de tus 20 colecciones. Los diseños originales siguen disponibles.

**Descargar JSON** incluye tus colecciones y los favoritos de la galería y del selector de temas. **Importar JSON** valida el archivo y pide confirmación antes de reemplazar la biblioteca local. Los proyectos, el borrador del README y las paletas personalizadas se gestionan por separado.

### Sincronizar la biblioteca

1. [Configura la GitHub App](arquitectura.md#conexión-opcional-a-github). Conecta tu cuenta en **Mis proyectos → Sincronizar con GitHub** y pulsa **Comprobar acceso**. Esta prueba consulta la rama inicial del repositorio privado sin escribir en él.
2. En **Mis colecciones**, pulsa **Enviar a GitHub** para guardar la primera versión en `dev-readme-studio/biblioteca/galeria.json`. Confirma la cuenta de destino. El envío es manual.
3. En otro navegador descarga primero tu copia local en JSON y pulsa **Recuperar de GitHub**. Confirma para reemplazar la biblioteca local. La copia recuperada conserva la revisión necesaria para el próximo envío.
4. Si hay cambios simultáneos se detiene el envío. Guarda tu JSON local, recupera la revisión remota y descarga también esa copia. Puedes importar la que quieras conservar y confirmar el siguiente envío. Si no has recuperado la revisión vigente, el servidor rechaza la sustitución.
