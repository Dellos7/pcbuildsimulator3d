# Simulador 3D de montaje de ordenadores

Aplicación web para que el alumnado de ESO y Bachillerato monte un ordenador de
torre pieza a pieza y descubra qué componentes son compatibles entre sí.

## Cómo se ejecuta

La aplicación usa módulos de JavaScript, así que **no funciona haciendo doble clic
en `index.html`**: hace falta servirla desde un servidor web (aunque sea local).

- **Windows:** doble clic en `abrir-simulador.cmd`. Levanta un servidor local y abre
  el navegador. Para cerrarlo, cierra la ventana negra.
- **Visual Studio Code:** abre la carpeta y usa la extensión *Live Server*.
- **Publicarlo para clase:** sube toda la carpeta a cualquier hosting estático
  (GitHub Pages, Netlify, el Moodle del centro…). No necesita servidor con PHP ni
  base de datos, ni conexión a internet una vez cargada.

## Los dos modos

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
- **Derecha:** las piezas montadas. Al pinchar una, se resalta en el 3D; con el 👁 se
  esconde del dibujo sin desmontarla (útil para quitar la caja o la gráfica de en medio
  y ver lo que hay detrás), y con la ✕ se quita del todo.
  **Ver características** despliega la ficha completa de cada pieza montada; se pueden
  dejar varias abiertas para compararlas (por ejemplo, la CPU con la placa base).
  **⤢ Ampliar**, también en el catálogo, muestra la ficha en grande en el centro de la
  pantalla: es cómodo para leerla o para comentarla en el proyector.
  En el 3D también se puede pinchar directamente sobre una pieza aunque esté dentro de
  la torre: la caja no se lleva el clic.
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
  navegador (localStorage). Además, el montaje en curso se recupera al recargar.
- **Monitor:** añade una pantalla y elige la salida (placa o gráfica) y el cable
  en el panel derecho. El cable se dibuja de un puerto al otro, por detrás de la torre; si uno
  de los dos no tiene ese conector, el enchufe queda suelto en la mesa. Se comparan HDMI, DisplayPort, D-SUB/VGA y DVI-D. Las
  salidas de la placa necesitan una CPU con gráfica integrada. Los adaptadores
  y los límites de resolución/Hz no se simulan.
- **Mis decisiones:** el alumno escribe sus explicaciones y ve el historial de sus
  comprobaciones: qué predijo, qué salió y cuántas ayudas pidió. Se conserva con el montaje.
- **Exportar / Importar:** intercambia JSON con piezas, conexión, explicaciones y
  comprobaciones.
  La importación valida el archivo (máximo 128 KB), muestra una vista previa y
  requiere pulsar «Importar y sustituir». Un archivo inválido conserva el montaje
  actual; un archivo estructuralmente válido puede contener incompatibilidades.
- En móvil, la escena, el catálogo y el montaje se organizan en vertical. La cámara
  ajusta el encuadre al monitor, al despiece y al tamaño de la pantalla.

## Archivos y aprendizaje

El JSON usa `format: "pcsim3d"`, `version: 1` y `build` con `items`, `video`,
`notes` y `checks` (las últimas 50 comprobaciones). Sólo acepta IDs del catálogo y límites por categoría. Los UID, precios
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
de pantalla, PCIe, combinaciones CPU/placa/RAM, los síntomas del encendido y el encaje físico: se construyen en 3D
más de 500 montajes válidos y se comprueba que ninguna pieza atraviese a otra ni se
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
no se indica); en los disipadores, `towers: 2` si es de doble torre y `stock: true` si
es el que el fabricante regala con la CPU. Tras añadir una pieza, ejecuta `npm test`: la
prueba de encaje avisa si choca con algo.

Un sistema operativo nuevo necesita además `logo`, con uno de los dibujos de
`js/scene/screen.js`. Las CPU que Windows 11 no admite llevan `win11: false`.

Al revisar los precios, cambia también `PRICE_DATE`. Pon `priceEst: true` en los estimados:
la app los muestra con «≈».

Los kits de RAM están en `RAM_KITS`, al final del mismo archivo. Un kit solo es un atajo del
menú: añade sus dos módulos, que ocupan dos ranuras y se guardan en el JSON por separado.
