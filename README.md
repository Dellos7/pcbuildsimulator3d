# Simulador 3D de montaje de ordenadores

Aplicación web para que el alumnado de ESO y Bachillerato monte un ordenador de
torre pieza a pieza y descubra qué componentes son compatibles entre sí.

- **Para dar clase:** [guía docente](docs/teaching-guide.md), con actividades, evaluación y el
  solucionario de los síntomas de encendido.
- **Para crear retos personalizados:** [instrucciones para el docente y para un agente de IA](docs/crear-retos.md).
- **Para usarla:** [modos](#los-tres-modos) · [cómo funciona](#cómo-funciona) ·
  [qué se comprueba](#qué-se-comprueba-y-qué-no). La propia aplicación tiene un resumen en el botón **❓**.
- **Para modificarla:** [archivos](#estructura-de-los-archivos) ·
  [añadir una pieza](#añadir-una-pieza-nueva) · [cambiar la guía](#cambiar-la-guía-del-modo-aprendizaje) ·
  [añadir una regla](#añadir-una-regla-de-compatibilidad).

## Cómo se ejecuta

La aplicación usa módulos de JavaScript, así que **no funciona haciendo doble clic
en `index.html`**: hace falta servirla desde un servidor web (aunque sea local).

- **Windows:** doble clic en `abrir-simulador.cmd`. Levanta un servidor local y abre
  el navegador en `http://localhost:8000/`. Necesita Python o Node.js instalado; con Node.js, la primera vez
  descarga el servidor de internet. Si el navegador se adelanta y no carga, recarga la página. Para
  cerrarlo, cierra la ventana negra.
- **Visual Studio Code:** abre la carpeta y usa la extensión *Live Server*.
- **Publicarlo para clase:** sube toda la carpeta a cualquier hosting estático
  (GitHub Pages, Netlify, el Moodle del centro…). No necesita servidor con PHP ni
  base de datos, ni conexión a internet una vez cargada.

Hace falta un navegador actual con WebGL (aceleración gráfica). Sin él no se ve el 3D, pero
siguen funcionando las fichas y la comprobación.

## Los tres modos

Se cambian arriba, en cualquier momento. La guía empieza con la mesa vacía: si hay un montaje, al
entrar en Aprendizaje se ofrece guardarlo con un nombre antes de quitarlo. Si se sale a Libre a mitad
de la guía y se vuelve con las mismas piezas, continúa donde estaba; si las piezas han cambiado, se puede
elegir entre seguir con ellas o empezar de cero.

- **🎓 Aprendizaje:** una guía de 13 pasos acompaña al alumno: para qué quiere el equipo, una
  pieza por paso y, al final, comprobar y encender. Cada paso explica para qué sirve la pieza
  (*Aprende*), hace una pregunta con respuesta comentada (*Responde*), dice en qué datos de la
  ficha fijarse (*Elige*) y pone juntos los datos que hay que contrastar (*Compara*). La guía
  **no elige piezas ni avisa si algo no encaja**: eso se descubre en el último paso. Para
  avanzar hay que acertar la pregunta, sin límite de intentos, y montar la pieza. En refrigeración,
  gráfica, ventiladores y sistema operativo, decidir si hacen falta es parte del ejercicio.
- **🏆 Retos:** encargos con condiciones (presupuesto, uso, piezas obligatorias) y equipos averiados que hay que reparar.
  Hay 9 en la lista y se pueden abrir otros desde un archivo, para dar uno distinto a cada alumno. Los requisitos se ven siempre,
  pero sólo se sabe si se cumplen al pulsar **Comprobar**. El reto viaja dentro del JSON exportado, así que al
  importar la entrega se ve qué se pedía. **Reiniciar** vuelve al equipo de partida.
- **🔧 Libre:** el alumno monta por su cuenta, sin guía.

El avance de la guía se guarda en el navegador, no en el JSON. En un ordenador compartido, pulsa
**Reiniciar** en Modo Aprendizaje para que el siguiente empiece de cero.

## Cómo funciona

- **Izquierda:** las piezas, agrupadas por tipo de componente. Cada ficha muestra sus
  características reales (socket, tipo de RAM, longitud, vatios…). El buscador filtra
  por cualquier dato: `AM5`, `DDR4`, `ATX`, `Noctua`… Las gráficas
  se pueden filtrar por VRAM mínima, y los kits de RAM añaden sus dos módulos a la vez.
- **Centro:** el montaje en 3D. Se arrastra la pieza al centro o se pulsa **+**.
  Las medidas son proporcionales a las reales, así que una gráfica demasiado larga o
  un disipador demasiado alto se ven salir de la caja. Las piezas se dibujan con el
  detalle suficiente para reconocerlas: la chapa perforada del frontal, el peine de
  contactos dorados de la RAM, las aletas del disipador, la etiqueta de vatios de la
  fuente o los puertos del panel trasero de la placa. Los conectores
  de vídeo de la placa y de la gráfica se distinguen por su forma (HDMI, DisplayPort,
  VGA y DVI-D), además de por el rótulo.
- **Mover la vista:** arrastrar gira, la rueda acerca y el botón derecho desplaza; en pantalla
  táctil, un dedo gira y dos acercan o desplazan. Abajo, **Vista despiezada** separa las piezas para
  ver dónde va cada una y **Centrar vista** vuelve al encuadre inicial.
  **🔎 Conoce tu placa** aparece ahí al montar una, y también en el paso «Placa base» de la guía. La enseña
  sola y de frente con sus partes numeradas: para qué sirve cada una, qué se conecta y qué conviene saber.
  *Ponte a prueba* pide encontrarlas en la placa o reconocerlas. No guarda la puntuación.
- **Derecha:** las piezas montadas. Al pinchar una, se resalta en el 3D; con el 👁 se
  esconde del dibujo sin desmontarla (útil para quitar la caja o la gráfica de en medio
  y ver lo que hay detrás), y con la ✕ se quita del todo.
  **Ver características** despliega la ficha completa de cada pieza montada; se pueden
  dejar varias abiertas para compararlas (por ejemplo, la CPU con la placa base).
  **⤢ Ampliar**, también en el catálogo, muestra la ficha en grande en el centro de la
  pantalla: es cómodo para leerla o para comentarla en el proyector.
  En el 3D también se puede pinchar directamente sobre una pieza aunque esté dentro de
  la torre: la caja no se lleva el clic.
  Arriba se ve el total de piezas, el precio y el consumo estimado. Un «≈» delante del precio indica que
  alguno es estimado.
- **Lo que no encaja se ve, pero no se dice:** una CPU de otro socket o una RAM de otra
  generación quedan levantadas sobre su conector, y lo que no tiene sitio (sin ranura
  libre, sin bahía, una fuente de otro formato…) se queda en la mesa junto a la torre.
  No aparece ningún mensaje: es el alumno quien tiene que fijarse y preguntarse por qué.
- **Comprobar compatibilidad:** el simulador *no avisa* mientras se monta. Al pulsar
  el botón, el alumno predice primero el resultado y, si quiere, la zona del fallo y el
  porqué. Después ve cuántas incompatibilidades y avisos hay, sin decir cuáles. En cada
  uno puede pedir, por este orden, la zona, una pista y la explicación; las piezas sólo se
  marcan en rojo al abrir la explicación. La lista de lo que sí es compatible sale al
  final, porque delataría los fallos por descarte.
  Para poder comprobar hay que haber puesto antes las piezas principales: caja, placa
  base, procesador, RAM, almacenamiento y fuente. Si falta alguna, se dice cuántas, no
  cuáles, y se puede pedir una pista sobre la función que está sin cubrir. La gráfica y
  el disipador no se exigen, para no revelar que ese equipo los necesita.
- **⏻ Encender:** con las piezas principales puestas, se puede encender el equipo. Se ve el
  *síntoma*, nunca la causa: enciende sin imagen, se apaga a los pocos segundos, no encuentra
  sistema operativo… Varias averías distintas dan el mismo síntoma, como en un taller, y
  el alumno debe deducir cuál es la suya. Los ventiladores y la iluminación RGB (ventiladores
  y memorias que la tengan) sólo funcionan con el equipo encendido. Cualquier cambio de piezas lo apaga.
- **Sistema operativo:** se elige como una pieza más, o se deja sin ninguno. Windows 11 suma
  su licencia al total, completa u OEM (más barata, pero ligada a la placa base); las distribuciones de Linux cuestan 0 €. Si todo va bien, al encender
  aparecen su logotipo y su nombre en la pantalla. Windows 11 no se instala en
  procesadores demasiado antiguos; Linux, sí.
- **Guardar / Abrir / Reiniciar:** los montajes se guardan con nombre en el propio
  navegador (localStorage). Además, el montaje en curso se recupera al recargar. Reiniciar borra
  las piezas, «Mis decisiones» y el historial de comprobaciones, pero no los montajes guardados con nombre.
  Lo guardado sólo existe en ese navegador y ese ordenador, y se pierde si se borran los datos de
  navegación: para llevarlo a otro sitio o entregarlo, hay que exportarlo.
- **Monitor:** añade una pantalla y elige la salida (placa o gráfica) y el cable
  en el panel derecho. El cable se dibuja de un puerto al otro, por detrás de la torre; si uno
  de los dos no tiene ese conector, el enchufe queda suelto en la mesa. Se comparan HDMI, DisplayPort, D-SUB/VGA y DVI-D. Las
  salidas de la placa necesitan una CPU con gráfica integrada. Los adaptadores
  y los límites de resolución/Hz no se simulan.
- **Mis decisiones:** el alumno escribe sus explicaciones y ve el historial de sus
  comprobaciones: qué predijo, qué salió y cuántas ayudas pidió. Se conserva con el montaje.
- **📄 Informe y presupuesto:** crea un documento con la imagen del equipo, las piezas con su precio, el total con el IVA
  desglosado y, si se quiere, mano de obra, características, «Mis decisiones» y los requisitos del reto. Hay que escribir quién lo ha preparado: ese nombre y la
  fecha quedan también en las propiedades del archivo ([para qué sirve](docs/teaching-guide.md#preparar-la-clase)). Se descarga en **PDF** o en
  **.odt**, que se edita con LibreOffice, Word o Google Docs. Se genera en el propio navegador, sin enviar nada a internet. No desvela
  fallos: sin comprobar, la compatibilidad figura como «Sin comprobar». No se puede importar: para entregar el montaje, usa **Exportar**.
- **Exportar / Importar:** intercambia JSON con piezas, conexión, explicaciones y
  comprobaciones.
  La importación valida el archivo (máximo 128 KB), muestra una vista previa y
  requiere pulsar «Importar y sustituir». Un archivo inválido conserva el montaje
  actual; un archivo estructuralmente válido puede contener incompatibilidades.
- En móvil, la escena, el catálogo y el montaje se organizan en vertical. La cámara
  ajusta el encuadre al monitor, al despiece y al tamaño de la pantalla.

## Qué se comprueba y qué no

Una **incompatibilidad** impide montar el equipo o que funcione. Un **aviso** señala algo mejorable.

| Zona | Incompatibilidades | Avisos |
|---|---|---|
| Procesador y placa | Socket | Overclock sin chipset adecuado, placa básica con una CPU de mucho consumo |
| Memoria RAM | Generación DDR, mezcla de generaciones, ranuras, capacidad máxima | Velocidad mayor que la admitida, módulos distintos, un solo módulo o número impar, poca capacidad |
| Refrigeración | CPU sin refrigeración, anclaje del disipador, demasiados ventiladores | Disipador insuficiente, módulos de RAM demasiado altos, caja sin ventiladores |
| Espacio en la caja | Formato de placa y de fuente, longitud y grosor de la gráfica, altura del disipador, radiador, bahías | |
| Alimentación | Potencia, conectores PCIe, EPS y SATA | Potencia justa, fuente sin certificar |
| Discos y ranuras | Ranuras M.2 y PCIe, puertos SATA | Ranura con menos líneas que las que usa la tarjeta |
| Pantalla | Nadie genera la imagen, el cable no coincide en los dos extremos | Falta la pantalla o su conexión |
| Sistema operativo | Procesador no admitido por Windows 11 | |

La potencia recomendada es el consumo estimado más un 40 % de margen.

**No se comprueba:** BIOS, TPM ni arranque seguro; RAM y disco mínimos del sistema operativo;
adaptadores; resolución y frecuencia que alcanza cada cable o gráfica; recursos que comparten las
ranuras de una placa. Antes de una compra real hay que consultar la web de cada fabricante.

## Archivos y aprendizaje

El JSON usa `format: "pcsim3d"`, `version: 1` y `build` con `items`, `video`,
`notes`, `checks` (las últimas 50 comprobaciones) y, si responde a un reto, `challenge`. Sólo acepta IDs del catálogo y límites por categoría. Los UID, precios
y especificaciones externos no se importan. Los guardados locales anteriores,
que sólo tenían `items`, siguen siendo compatibles.

[Ejemplo importable](docs/example-build.json) ·
[Guía de actividades, evaluación y uso de IA](docs/teaching-guide.md) ·
[Fuentes y límites del catálogo](docs/catalog-sources.md)

Los archivos y sus explicaciones son editables: no prueban autoría. Para evaluar
aprendizaje, combina el montaje con justificación, diagnóstico de errores y una
modificación o explicación breve en directo.

## Comprobaciones de desarrollo

La web no necesita Node para publicarse. Para las pruebas, usa Node.js 24 o superior:
`npm test` (sin instalar dependencias). Se cubren JSON, persistencia, conexiones
de pantalla, PCIe, combinaciones CPU/placa/RAM, los síntomas del encendido, el Modo Aprendizaje, que todos los retos incluidos tengan solución, las partes señaladas en cada placa, el informe en PDF y .odt y el encaje físico: se construyen en 3D
más de 800 montajes válidos y se comprueba que ninguna pieza atraviese a otra ni se
salga de la caja, tanto montados como en la vista despiezada. GitHub Actions ejecuta las pruebas
en cada push o pull request. La revisión visual WebGL se hace en navegador.

## Estructura de los archivos

| Archivo | Contenido |
|---|---|
| `js/data/catalog.js` | Catálogo de piezas y sus especificaciones. **Aquí se añaden componentes nuevos.** |
| `js/compat.js` | Reglas de compatibilidad y estimación de consumo. |
| `js/power.js` | Prueba de encendido: qué síntoma da cada incompatibilidad. Si añades un error a `js/compat.js`, `npm test` avisa si no tiene síntoma. |
| `js/scene/placement.js` | Sitio de cada pieza dentro de la torre y si llega a encajar, queda levantada o se queda en la mesa. |
| `js/scene/ports.js` | Reparto de los conectores del panel trasero de la placa y de la gráfica. |
| `js/scene/parts.js` | Geometría 3D de cada pieza. |
| `js/scene/screen.js` | Lo que muestra la pantalla del equipo, incluidos los logotipos de los sistemas operativos. |
| `js/scene/materials.js` | Materiales y texturas. Se dibujan con canvas al arrancar (circuitos, rejillas, etiquetas), así que no hay ninguna imagen que descargar. |
| `js/scene/scene.js` | Cámara, luces, reflejos y render. |
| `js/store.js` | Estado del montaje y guardado en localStorage. |
| `js/build-file.js` | Validación y formato JSON portable. |
| `js/data/connectivity.js` | Puertos, ranuras y asignación de tarjetas PCIe. |
| `js/learning.js` | Zonas, pistas y niveles de ayuda. Si añades una regla a `js/compat.js`, `npm test` avisa si su problema no tiene zona o pista. |
| `js/data/lessons.js` | Textos del Modo Aprendizaje: explicaciones, preguntas y datos que se comparan. **Aquí se cambian o se añaden pasos.** |
| `js/guide.js` | Lógica del Modo Aprendizaje: qué falta para avanzar, respuestas y tablas de comparación. |
| `js/guide-view.js` | Panel del Modo Aprendizaje. |
| `js/data/board-parts.js` | Textos de «Conoce tu placa»: qué es cada parte y su pregunta. **Aquí se cambian las explicaciones.** |
| `js/board-quiz.js`, `js/board-view.js` | Lógica y ventana de «Conoce tu placa». |
| `js/data/challenges.js` | Retos incluidos. **Aquí se añaden a la lista**, con una solución en `tests/challenge.test.js`. |
| `js/challenge.js` | Formato de los retos, tipos de requisito y comprobación de cada uno. |
| `tools/check-challenge.js` | Revisa un archivo de reto y su solución: `npm run reto -- reto.json solucion.json`. |
| `js/report/report.js` | Contenido del informe: líneas del presupuesto, IVA y apartados. |
| `js/report/pdf.js`, `js/report/odt.js` | Aspecto del informe en cada formato. Se generan sin bibliotecas. |
| `js/main.js` | Interfaz: menús, lista, diálogos. |
| `vendor/` | Three.js (licencia MIT), incluido para funcionar sin internet. |

### Añadir una pieza nueva

Basta con copiar una entrada de `js/data/catalog.js` y cambiar sus datos: la ficha del
menú, las reglas de compatibilidad y el dibujo en 3D se generan automáticamente a
partir de las especificaciones.

Una nueva placa debe declarar también `videoPorts` y `pcieSlots` en sus
especificaciones o en `js/data/connectivity.js`. Cada ranura indica `size`
(tamaño físico), `lanes` (ancho eléctrico) e `index` (posición aproximada en 3D).

Otros campos opcionales: en las cajas, `psuPos` (`'top'` o `'front'`; si no se pone, la
fuente va abajo), `includedFans` (tamaños en mm de los ventiladores de serie),
`maxGpuLenRad` (longitud de GPU con radiador delante) y `maxGpuSlots` (grosor de GPU); en
las gráficas, `power.adapter` (cables de 8 pines que necesita su adaptador a 12VHPWR; 4 si
no se indica); en los disipadores, `ramClearance` (mm libres sobre las ranuras de RAM), `towers: 2` si es de doble torre y `stock: true` si
es el que el fabricante regala con la CPU. Tras añadir una pieza, ejecuta `npm test`: la
prueba de encaje avisa si choca con algo.

Un sistema operativo nuevo necesita además `logo`, con uno de los dibujos de
`js/scene/screen.js`. Las CPU que Windows 11 no admite llevan `win11: false`.

Al revisar los precios, cambia también `PRICE_DATE` y ejecuta `npm test`: avisa si algún reto incluido ya no cabe en su presupuesto. Pon `priceEst: true` en los estimados:
la app los muestra con «≈».

Los kits de RAM están en `RAM_KITS`, al final del mismo archivo. Un kit solo es un atajo del
menú: añade sus dos módulos, que ocupan dos ranuras y se guardan en el JSON por separado.

### Cambiar la guía del Modo Aprendizaje

Todos los textos están en `js/data/lessons.js`; su cabecera explica cada campo. Se puede retocar una
explicación o una pregunta sin tocar nada más. Para añadir un paso, copia uno, dale un `id` propio y
colócalo donde corresponda: el orden de la lista es el de la guía, y el paso `final` debe quedar el último.
Los avances guardados en el navegador se guían por la posición, así que tras añadir o quitar pasos conviene
**Reiniciar** la guía. `npm test` comprueba que cada pregunta tenga una sola respuesta correcta y que los datos
citados existan en las fichas.

### Cambiar las partes de la placa

Los textos de «Conoce tu placa» están en `js/data/board-parts.js`; su cabecera explica cada campo. El orden de
la lista es el de los números. Una parte marcada con `extra: true` sólo sale al pedir las de detalle: quita o pon
esa marca para ajustar el nivel. Las zonas se miden sobre el dibujo, así que una placa nueva no necesita nada más.
Para explicar algo que aún no se señala, hay que marcarlo también en `js/scene/parts.js` con `part('id')`.

### Añadir una regla de compatibilidad

1. Escribe la regla en `js/compat.js`, con un título, el porqué y las piezas implicadas.
2. En `js/learning.js`, comprueba que el título tenga zona (`zoneOf`) y una pista (`learningHint`).
3. Si es una incompatibilidad, añade su título al síntoma que provoca en `CAUSES`, en `js/power.js`.

Los pasos 2 y 3 se apoyan en el título: si lo cambias, revisa los tres archivos. `npm test` avisa de los olvidos.
Si la regla afecta al uso, actualiza también la tabla «Qué se comprueba y qué no», la ayuda del botón ❓
(`js/main.js`) y el solucionario de la guía docente.
