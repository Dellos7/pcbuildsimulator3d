// ---------------------------------------------------------------------------
// Textos de «Conoce tu placa». Todo lo que lee el alumnado sobre cada parte está
// aquí: se puede cambiar una explicación sin tocar nada más.
//
// El orden de la lista es el de los números que se ven sobre la placa. Cada parte:
//   id     nombre interno; es el que usa js/scene/parts.js al dibujar la placa
//   name   nombre que se ve
//   extra  true si sólo aparece al marcar «Ver también las partes de detalle»
//   what   para qué sirve
//   plug   qué se conecta ahí
//   tip    algo que conviene saber al montar o al elegir
//   print  cómo suele venir escrito en la placa (opcional)
//   specs  datos de la ficha que se enseñan debajo (opcional)
//   find   pregunta de la prueba; se responde pinchando en la placa. Mejor si
//          obliga a pensar para qué sirve la parte.
// ---------------------------------------------------------------------------

export const BOARD_PARTS = [
  {
    id: 'socket', name: 'Zócalo del procesador (socket)', print: 'SOCKET', specs: ['socket'],
    what: 'Sujeta el procesador y lo comunica con el resto de la placa a través de cientos de contactos.',
    plug: 'El procesador. Encima va el disipador.',
    tip: 'El procesador se posa sin apretar, en la única posición en la que encaja. Después se cierra la palanca.',
    find: '¿Dónde se coloca el procesador?'
  },
  {
    id: 'vrm', name: 'Reguladores de tensión (VRM)',
    what: 'Convierten los 12 V que llegan de la fuente en la tensión que usa el procesador, de alrededor de 1 V, y la mantienen estable.',
    plug: 'Nada: vienen soldados. Se calientan, y por eso muchas placas los cubren con un disipador.',
    tip: 'Un procesador que consume mucho necesita un VRM capaz de seguirle. Es una de las diferencias entre una placa barata y una cara.',
    find: '¿Qué zona adapta la corriente de la fuente a lo que necesita el procesador?'
  },
  {
    id: 'ram', name: 'Ranuras de memoria (DIMM)', print: 'DIMM', specs: ['memType', 'memSlots'],
    what: 'Unen la memoria RAM con el procesador. Están muy cerca de él para que los datos lleguen antes.',
    plug: 'Los módulos de memoria RAM.',
    tip: 'Cada módulo tiene una muesca que no está en el centro: impide ponerlo al revés y también meter otro tipo de DDR.',
    find: '¿Dónde se guarda lo que el ordenador está usando en este momento?'
  },
  {
    id: 'chipset', name: 'Chipset', specs: ['chipset'],
    what: 'Es un chip que organiza el tráfico entre el procesador y los discos, los USB y parte de las ranuras.',
    plug: 'Nada: viene soldado, normalmente bajo un disipador con la marca de la placa.',
    tip: 'Influye en cuántas conexiones tiene la placa y en si permite hacer overclock. Dos placas con el mismo zócalo pueden llevar chipsets distintos.',
    find: '¿Qué chip reparte el tráfico de los discos y los USB?'
  },
  {
    id: 'pcieLong', name: 'Ranura PCIe x16', print: 'PCIEX16', specs: ['pcieX16', 'pcieVer'],
    what: 'Es la ranura larga, para tarjetas que mueven muchísimos datos.',
    plug: 'La tarjeta gráfica, sobre todo.',
    tip: 'La más cercana al procesador suele ser la más rápida. Otras igual de largas pueden tener menos conexiones por dentro.',
    find: '¿Dónde se pone la tarjeta gráfica?'
  },
  {
    id: 'pcieShort', name: 'Ranura PCIe corta (x1 o x4)', print: 'PCIEX1 o PCIEX4', specs: ['pcieSlots'],
    what: 'Funciona como la larga, pero con menos conexiones, porque es para tarjetas que mueven menos datos.',
    plug: 'Tarjetas de ampliación: de sonido, de red, Wi-Fi…',
    tip: 'Una tarjeta corta también cabe en una ranura larga. Al revés, normalmente no.',
    find: '¿Dónde pondrías una tarjeta de sonido pequeña, sin ocupar una ranura larga?'
  },
  {
    id: 'm2', name: 'Ranura M.2', print: 'M.2', specs: ['m2Slots'],
    what: 'Conecta un disco SSD con forma de barrita directamente a la placa, sin cables.',
    plug: 'Un SSD M.2.',
    tip: 'Se mete inclinado, se tumba y se sujeta con un tornillo muy pequeño en el otro extremo.',
    find: '¿Dónde va un SSD con forma de barrita, que no usa cables?'
  },
  {
    id: 'sata', name: 'Puertos SATA', print: 'SATA', specs: ['sataPorts'],
    what: 'Llevan los datos de los discos que van sujetos a la caja.',
    plug: 'Un cable de datos por cada disco duro, SSD de 2,5" o lectora de DVD.',
    tip: 'Este cable sólo lleva datos: el disco necesita otro, que viene de la fuente, para recibir corriente.',
    find: '¿Dónde se enchufa el cable de datos de un disco duro?'
  },
  {
    id: 'atx', name: 'Alimentación de la placa (ATX de 24 pines)', print: 'ATX_PWR',
    what: 'Recibe de la fuente la corriente para la placa y para lo que va conectado a ella.',
    plug: 'El cable más ancho de la fuente, de 24 pines.',
    tip: 'Lleva un gancho para que no se suelte. Hay que apretar hasta oírlo encajar.',
    find: '¿Dónde se enchufa el cable más ancho de la fuente?'
  },
  {
    id: 'eps', name: 'Alimentación del procesador (EPS)', print: 'CPU_PWR', specs: ['eps'],
    what: 'Trae de la fuente la corriente que es sólo para el procesador.',
    plug: 'El cable de la fuente marcado como CPU, de 8 pines o de 4 + 4.',
    tip: 'Olvidarlo es un fallo clásico: los ventiladores pueden girar, pero no sale imagen. Se parece al de la gráfica, pero no es el mismo.',
    find: '¿Dónde se enchufa el cable de la fuente que alimenta sólo al procesador?'
  },
  {
    id: 'battery', name: 'Pila', print: 'BATTERY',
    what: 'Mantiene el reloj en hora, y en muchas placas también los ajustes de la BIOS, cuando el equipo está desenchufado.',
    plug: 'Una pila de botón, casi siempre del modelo CR2032.',
    tip: 'Si un ordenador viejo olvida la fecha cada vez que se desenchufa, es probable que esté gastada.',
    find: 'El ordenador olvida la fecha cada vez que lo desenchufas. ¿Qué cambiarías?'
  },
  {
    id: 'io', name: 'Puertos traseros', specs: ['videoPorts', 'lan', 'wifi'],
    what: 'Son los conectores que quedan a la vista por detrás de la torre.',
    plug: 'Teclado, ratón, red, altavoces y, a veces, la pantalla.',
    tip: 'Las salidas de vídeo de esta zona necesitan un procesador con gráfica integrada.',
    find: '¿Dónde se enchufan el teclado y el ratón?'
  },
  {
    id: 'bios', name: 'Chip de la BIOS (UEFI)', extra: true,
    what: 'Guarda el primer programa que se ejecuta al encender: revisa las piezas y arranca el sistema operativo.',
    plug: 'Nada: es un chip muy pequeño, soldado en casi todas las placas.',
    tip: 'Ese programa se puede actualizar. A veces hace falta para que la placa reconozca un procesador más nuevo que ella.',
    find: '¿Dónde está guardado el primer programa que se ejecuta al encender?'
  },
  {
    id: 'fan', name: 'Conector de ventilador', print: 'CPU_FAN', extra: true,
    what: 'Da corriente a un ventilador y controla a qué velocidad gira.',
    plug: 'El ventilador del disipador. Las placas reales llevan más, para los ventiladores de la caja.',
    tip: 'Con 4 pines, la placa sube o baja la velocidad según la temperatura.',
    find: '¿Dónde se enchufa el ventilador del disipador?'
  },
  {
    id: 'usb', name: 'Conectores USB internos', print: 'USB', extra: true,
    what: 'Llevan la señal hasta los USB que están en el frontal de la caja.',
    plug: 'Los cables USB que salen de la caja.',
    tip: 'Si se olvidan, los USB de delante no funcionan y los de detrás sí.',
    find: 'Los USB de delante no funcionan y los de detrás sí. ¿Qué conexión revisarías?'
  },
  {
    id: 'audio', name: 'Conector de audio frontal', print: 'F_AUDIO', extra: true,
    what: 'Lleva el sonido a la toma de auriculares del frontal de la caja.',
    plug: 'El cable de la caja marcado como HD AUDIO.',
    tip: 'Está junto a la zona del sonido, en la esquina de los puertos, para que la señal recorra poco camino.',
    find: 'Los auriculares no suenan al conectarlos delante. ¿Qué conexión revisarías?'
  },
  {
    id: 'panel', name: 'Conectores del panel frontal', print: 'F_PANEL', extra: true,
    what: 'Unen la placa con los botones de encendido y reinicio, y con las luces de la caja.',
    plug: 'Los cables finos de la caja: POWER SW, RESET SW, POWER LED…',
    tip: 'Las luces tienen positivo y negativo, así que importa el sentido. En los botones da igual.',
    find: 'Pulsas el botón de la caja y no pasa nada. ¿Dónde va conectado ese botón?'
  }
];
