// ---------------------------------------------------------------------------
// Textos del Modo Aprendizaje. Todo lo que lee el alumnado está aquí: se puede
// cambiar una explicación o una pregunta sin tocar nada más.
//
// El orden de la lista es el orden de la guía. Cada paso:
//   id        nombre interno, sin repetir; icon y name, lo que se ve arriba
//   cat       categoría del catálogo que se abre (los pasos sin pieza no la llevan)
//   optional  true si se puede seguir sin montar nada
//   why       para qué sirve; byUse añade una frase según el uso elegido
//   ask       pregunta: options = [respuesta, comentario, true si es la correcta]
//   task      qué hay que hacer; look = [dato de la ficha, qué significa]
//   compare   filas de datos para contrastar: [título, [[categoría, dato], …]]
//             '#count', '#total' y '#power' son cálculos (ver js/guide.js)
//   think     qué hay que pensar con esa tabla. Nunca se dice si está bien.
//   parts     true si, con la pieza montada, se pueden ver sus partes (js/data/board-parts.js)
//   link      true si además hay que elegir la conexión de la pantalla
//   final     true sólo en el último paso: comprobar y encender
// ---------------------------------------------------------------------------

export const USES = [
  { id: 'office', name: 'Oficina y estudios', detail: 'Documentos, navegador, videollamadas.' },
  { id: 'games', name: 'Juegos', detail: 'Gráficos en 3D y muchos fotogramas por segundo.' },
  { id: 'create', name: 'Crear', detail: 'Edición de vídeo, diseño 3D o IA en el propio equipo.' }
];

export const LESSONS = [
  {
    id: 'use', icon: '🎯', name: 'Para qué lo quieres',
    why: ['Un ordenador se empieza a diseñar por el final: por lo que vas a hacer con él.',
      'No existe «el mejor ordenador», sino el que responde a un uso y a un presupuesto. Gastar mucho en una pieza que no vas a aprovechar es tan mala decisión como quedarse corto.'],
    ask: {
      text: 'Una oficina solo usa documentos y navegador. ¿Qué equipo le conviene?',
      options: [
        ['El más caro que permita el presupuesto', 'Pagaría por una potencia que no usaría nunca.'],
        ['Uno con una tarjeta gráfica muy potente', 'Esa gráfica estaría casi siempre parada: los documentos apenas la usan.'],
        ['Uno equilibrado, ajustado a ese uso', 'Eso es. El dinero que sobra puede ir a más memoria, mejor pantalla o quedarse sin gastar.', true]
      ]
    },
    task: 'Decide para qué será tu equipo. La guía te dará consejos según lo que elijas.'
  },
  {
    id: 'cpu', cat: 'cpu', icon: '🧠', name: 'Procesador',
    why: ['Es quien ejecuta las instrucciones de los programas: calcula, decide y reparte el trabajo.',
      'Se elige pronto porque condiciona casi todo lo demás: la placa base, el tipo de memoria y la refrigeración.'],
    byUse: {
      office: 'Para oficina basta un procesador sencillo. Si lleva gráfica integrada, puedes ahorrarte la tarjeta.',
      games: 'Para jugar suele rendir más gastar en la gráfica que en un procesador de muchísimos núcleos.',
      create: 'Editar vídeo o diseñar en 3D reparte el trabajo entre muchos núcleos: aquí sí se notan.'
    },
    ask: {
      text: '¿Qué es el socket de un procesador?',
      options: [
        ['La velocidad a la que trabaja', 'Eso es la frecuencia, y se mide en GHz.'],
        ['El tipo de conector con el que se une a la placa', 'Exacto. Si el socket no coincide, no se puede montar, por bueno que sea el procesador.', true],
        ['El ventilador que lo enfría', 'Eso es el disipador. El socket es otra cosa: tiene que ver con cómo se conecta.']
      ]
    },
    task: 'Compara varios procesadores y monta uno. Se quedará en la mesa hasta que haya placa base.',
    look: [['socket', 'La forma del conector. Apúntalo: lo necesitarás en el próximo paso.'],
      ['cores', 'Cuántas tareas puede hacer a la vez.'],
      ['tdp', 'El calor que hay que evacuar y, más o menos, lo que consume.'],
      ['igpu', 'Si puede generar imagen sin tarjeta gráfica.']]
  },
  {
    id: 'motherboard', cat: 'motherboard', icon: '🧩', name: 'Placa base', parts: true,
    why: ['Es el tablero donde se conecta todo. Reparte la corriente y comunica unas piezas con otras.',
      'No hace el ordenador más rápido por sí sola, pero decide qué piezas podrás poner ahora y cuáles podrás añadir más adelante.'],
    ask: {
      text: 'Un procesador AM5 y una placa LGA1700 son muy buenos. ¿Se pueden montar juntos?',
      options: [
        ['Sí, si los dos son modernos', 'La antigüedad no importa: son conectores con formas distintas.'],
        ['Sí, con un adaptador', 'No existen adaptadores de socket: hay que cambiar una de las dos piezas.'],
        ['No: el socket es diferente', 'Correcto. Es lo primero que hay que mirar en la ficha de una placa.', true]
      ]
    },
    task: 'Busca una placa para tu procesador y móntala.',
    look: [['socket', 'Con qué procesadores encaja.'],
      ['memType', 'La generación de memoria que acepta. Solo una.'],
      ['formFactor', 'Su tamaño. De mayor a menor: ATX, MicroATX y Mini-ITX.'],
      ['m2Slots', 'Cuántos SSD M.2 caben directamente en la placa.']],
    compare: [['Conector del procesador', [['cpu', 'socket'], ['motherboard', 'socket']]],
      ['Tipo de memoria', [['cpu', 'memTypes'], ['motherboard', 'memType']]]],
    think: '¿Se pueden unir estas dos piezas? ¿Aceptan las dos un mismo tipo de memoria?'
  },
  {
    id: 'ram', cat: 'ram', icon: '💾', name: 'Memoria RAM',
    why: ['Guarda lo que los programas están usando en este momento. Es rapidísima, pero se vacía al apagar.',
      'Piensa en la mesa de trabajo: cuanto más grande, más cosas puedes tener abiertas sin levantarte a buscarlas.'],
    byUse: {
      office: 'Con 16 GB, un equipo de oficina o de clase va holgado.',
      games: 'Lo habitual para jugar es partir de 16 GB, y 32 GB si quieres margen.',
      create: 'Editar vídeo o usar IA llena la memoria enseguida: valora 32 GB o más.'
    },
    ask: {
      text: '¿Se puede poner un módulo DDR4 en una ranura DDR5?',
      options: [
        ['No: la muesca está en otro sitio y no entra', 'Eso es. Además, trabajan de forma distinta: no hay adaptador que valga.', true],
        ['Sí, pero irá más lento', 'Eso pasa con módulos de la misma generación y distinta velocidad. Aquí ni siquiera entra.'],
        ['Sí, si tiene la misma capacidad', 'La capacidad no cambia la forma del conector.']
      ]
    },
    task: 'Monta la memoria. Dos módulos iguales funcionan mejor que uno solo, porque la placa los usa a la vez (doble canal).',
    look: [['memType', 'La generación: DDR3, DDR4 o DDR5.'],
      ['moduleGb', 'Lo que cabe en cada módulo.'],
      ['speed', 'Cuántos datos mueve por segundo.'],
      ['heightMm', 'Un módulo alto puede chocar con un disipador grande.']],
    compare: [['Generación', [['ram', 'memType'], ['motherboard', 'memType'], ['cpu', 'memTypes']]],
      ['Cuántos módulos', [['ram', '#count'], ['motherboard', 'memSlots']]],
      ['Capacidad total', [['ram', '#total'], ['motherboard', 'memMaxGb']]],
      ['Velocidad', [['ram', 'speed'], ['motherboard', 'memMaxSpeed']]]],
    think: '¿Coincide la generación en todas? ¿Caben los módulos y podrán ir a su velocidad?'
  },
  {
    id: 'cooler', cat: 'cooler', icon: '❄️', name: 'Refrigeración', optional: true,
    why: ['El procesador convierte en calor casi toda la electricidad que gasta, en una superficie más pequeña que una galleta.',
      'El disipador reparte ese calor por muchas láminas de metal y un ventilador se lo lleva. Algunos procesadores ya lo traen en la caja; otros no.'],
    ask: {
      text: '¿Qué hace un procesador cuando se calienta demasiado?',
      options: [
        ['Se quema enseguida', 'Antes ocurría. Hoy lleva protecciones para evitarlo.'],
        ['Baja su velocidad y, si no basta, apaga el equipo', 'Correcto. Se protege. Por eso un equipo mal refrigerado va lento o se apaga solo.', true],
        ['Nada: aguanta cualquier temperatura', 'Tiene un límite, normalmente entre 90 y 100 °C.']
      ]
    },
    task: 'Mira en la ficha de tu procesador si trae disipador y decide si necesitas otro. Es decisión tuya: puedes seguir sin montar nada.',
    look: [['sockets', 'A qué placas se puede sujetar.'],
      ['tdpMax', 'Cuánto calor es capaz de evacuar.'],
      ['heightMm', 'Tiene que caber entre la placa y la tapa de la caja.'],
      ['type', 'Por aire, con láminas y ventilador, o líquida, con un radiador.']],
    compare: [['Disipador de serie', [['cpu', 'includedCooler']]],
      ['Anclaje', [['cooler', 'sockets'], ['cpu', 'socket']]],
      ['Calor', [['cpu', 'tdp'], ['cooler', 'tdpMax']]]],
    think: '¿Tiene tu procesador algo que lo enfríe? ¿Se puede sujetar y le basta?'
  },
  {
    id: 'storage', cat: 'storage', icon: '🗃️', name: 'Almacenamiento',
    why: ['Guarda el sistema operativo, los programas y tus archivos, también con el equipo apagado.',
      'Un SSD no tiene piezas móviles y es muchísimo más rápido. Un disco duro (HDD) gira: es lento, pero sale barato para guardar mucho.'],
    byUse: {
      office: 'Un solo SSD mediano es suficiente y hace que todo arranque deprisa.',
      games: 'Los juegos ocupan mucho, a veces más de 100 GB cada uno: piensa en 1 TB o más.',
      create: 'Es habitual combinar un SSD rápido para trabajar y un disco grande para archivar.'
    },
    ask: {
      text: 'Apagas el ordenador. ¿Dónde siguen tus archivos guardados?',
      options: [
        ['En la memoria RAM', 'La RAM se vacía al cortar la corriente. Por eso hay que guardar los cambios.'],
        ['En el procesador', 'El procesador trabaja con los datos, pero no los conserva.'],
        ['En la unidad de almacenamiento', 'Eso es. Memoria y almacenamiento se miden los dos en GB, pero no hacen lo mismo.', true]
      ]
    },
    task: 'Elige al menos una unidad y móntala.',
    look: [['kind', 'SSD NVMe (el más rápido), SSD SATA o disco duro.'],
      ['capacityGb', 'Cuánto cabe. 1 TB son unos 1.000 GB.'],
      ['interface', 'Por dónde viajan los datos: PCIe o SATA.'],
      ['format', 'Su forma: M.2 va en la placa; 2,5" y 3,5" van en bahías de la caja.']],
    compare: [['Dónde se conecta', [['storage', 'format'], ['storage', 'interface'], ['motherboard', 'm2Slots'], ['motherboard', 'sataPorts']]]],
    think: '¿Tiene la placa una conexión libre para cada unidad que has montado?'
  },
  {
    id: 'gpu', cat: 'gpu', icon: '🎮', name: 'Tarjeta gráfica', optional: true,
    why: ['Calcula la imagen que ves en la pantalla. Tiene miles de núcleos sencillos que trabajan a la vez, y su propia memoria (VRAM).',
      'Muchos procesadores llevan una gráfica integrada, suficiente para el día a día. Si el tuyo no la lleva, algo tendrá que generar la imagen.'],
    byUse: {
      office: 'Si tu procesador ya tiene gráfica integrada, es probable que no necesites más.',
      games: 'Para jugar es la pieza que más se nota: suele llevarse la mayor parte del presupuesto.',
      create: 'Mira la VRAM: en 3D y en IA, si el trabajo no cabe en ella, el rendimiento se hunde.'
    },
    ask: {
      text: 'El procesador no tiene gráfica integrada y no hay tarjeta gráfica. ¿Qué se verá en la pantalla?',
      options: [
        ['La imagen, pero peor', 'No hay nadie que la calcule: ni bien ni mal.'],
        ['Nada: no hay quien genere la imagen', 'Correcto. Los puertos de vídeo de la placa solo sacan la imagen que crea el procesador.', true],
        ['La imagen, si la placa tiene HDMI', 'El HDMI de la placa es solo la salida. Necesita un procesador con gráfica integrada.']
      ]
    },
    task: 'Decide si tu equipo necesita una tarjeta gráfica. Es decisión tuya: puedes seguir sin montar nada.',
    look: [['vramGb', 'Lo que cabe en ella: texturas, escenas 3D o modelos de IA.'],
      ['lengthMm', 'Las hay muy largas. Tendrás que buscar una caja donde quepa.'],
      ['tdp', 'Suele ser la pieza que más consume.'],
      ['power', 'Los cables que necesitará de la fuente.']],
    compare: [['Quién genera la imagen', [['cpu', 'igpu'], ['gpu', 'vramGb']]],
      ['Dónde se conecta', [['gpu', 'pcieVer'], ['motherboard', 'pcieX16']]]],
    think: '¿Quién se va a encargar de la imagen en tu equipo?'
  },
  {
    id: 'case', cat: 'case', icon: '🗄️', name: 'Caja',
    why: ['Sujeta y protege las piezas, y deja pasar el aire que las enfría.',
      'Se elige ahora y no al principio porque ya sabes lo que tiene que caber dentro.'],
    ask: {
      text: '¿Qué hay que mirar para saber si una caja sirve?',
      options: [
        ['Que admita la placa y que quepan la gráfica y el disipador', 'Eso es: formato y medidas. Los milímetros importan.', true],
        ['Que sea de la misma marca que la placa', 'Las medidas son estándar: la marca da igual.'],
        ['Que sea lo más grande posible', 'Suele caber todo, pero ocupa y pesa más. Basta con comprobar las medidas.']
      ]
    },
    task: 'Busca una caja donde quepa lo que llevas montado.',
    look: [['formFactors', 'Los tamaños de placa que se pueden atornillar.'],
      ['maxGpuLen', 'La gráfica más larga que cabe.'],
      ['maxCoolerHeight', 'El disipador más alto con la tapa puesta.'],
      ['psuForm', 'El tamaño de la fuente: ATX es el normal; SFX, el pequeño.']],
    compare: [['Tamaño de la placa', [['motherboard', 'formFactor'], ['case', 'formFactors']]],
      ['Largo de la gráfica', [['gpu', 'lengthMm'], ['case', 'maxGpuLen']]],
      ['Alto del disipador', [['cooler', 'heightMm'], ['case', 'maxCoolerHeight']]],
      ['Sitio para discos', [['storage', 'format'], ['case', 'bays25'], ['case', 'bays35']]]],
    think: '¿Cabe todo? Gira también el 3D: ¿hay algo levantado, que asome o que esté fuera?'
  },
  {
    id: 'psu', cat: 'psu', icon: '🔌', name: 'Fuente de alimentación',
    why: ['Convierte los 230 V del enchufe en los voltajes bajos que usan las piezas (12, 5 y 3,3 V).',
      'Es una mala pieza para ahorrar: si falla, puede llevarse otras por delante. Hay que mirar dos cosas distintas: los vatios y los conectores.'],
    ask: {
      text: 'Un equipo consume como máximo unos 400 W. ¿Qué fuente elegirías?',
      options: [
        ['Una de 400 W justos', 'Iría siempre al límite, y hay picos de consumo que no podría dar.'],
        ['Una de unos 600 W, con los conectores necesarios', 'Correcto. Un margen de alrededor del 40 % cubre los picos y permite alguna ampliación.', true],
        ['Una de 1.500 W, por si acaso', 'Funcionaría, porque el equipo solo toma lo que necesita, pero pagarías mucho para nada.']
      ]
    },
    task: 'Calcula cuántos vatios necesitas, dejando margen, y monta la fuente.',
    look: [['watts', 'La potencia máxima que puede dar.'],
      ['power', 'Los cables para el procesador (EPS) y la gráfica (PCIe).'],
      ['efficiency', '80 PLUS: cuánta electricidad se aprovecha y cuánta se pierde en calor.'],
      ['formFactor', 'Su tamaño. Debe ser uno de los que admite la caja.']],
    compare: [['Vatios', [['build', '#power'], ['psu', 'watts']]],
      ['Cables para la gráfica y el procesador', [['gpu', 'power'], ['motherboard', 'eps'], ['psu', 'power']]],
      ['Tamaño', [['psu', 'formFactor'], ['case', 'psuForm']]],
      ['Corriente para los discos', [['storage', 'interface'], ['psu', 'sata']]]],
    think: '¿Hay margen de potencia? ¿Tiene la fuente todos los cables que piden las piezas?'
  },
  {
    id: 'fan', cat: 'fan', icon: '🌀', name: 'Ventiladores de caja', optional: true,
    why: ['El disipador saca el calor del procesador, pero ese calor se queda dentro de la caja. Los ventiladores lo renuevan por aire fresco.',
      'Algunas cajas ya traen ventiladores. En otras hay que añadirlos.'],
    ask: {
      text: '¿Cómo conviene mover el aire dentro de la torre?',
      options: [
        ['Que entre por delante y salga por detrás y por arriba', 'Eso es: una corriente que atraviesa la caja, y el aire caliente, además, tiende a subir.', true],
        ['Todos los ventiladores metiendo aire', 'Sin una salida clara, el aire caliente se queda dentro más tiempo.'],
        ['Da igual, mientras giren', 'Si unos y otros se estorban, el aire da vueltas dentro sin salir.']
      ]
    },
    task: 'Decide si añades ventiladores. Puedes seguir sin montar nada. En la vista despiezada verás dónde va cada uno.',
    look: [['sizeMm', 'Uno grande mueve el mismo aire girando más despacio, con menos ruido.'],
      ['rpm', 'Las vueltas por minuto: más aire, pero más ruido.'],
      ['rgb', 'Luces de colores. No enfrían más.']],
    compare: [['Huecos', [['fan', '#count'], ['case', 'fanMounts'], ['case', 'includedFans']]]],
    think: '¿Entra y sale aire de tu caja? ¿Caben los ventiladores que has añadido?'
  },
  {
    id: 'monitor', cat: 'monitor', icon: '🖥️', name: 'Pantalla y cable', link: true,
    why: ['La imagen hace un recorrido: quien la genera, una salida de vídeo, un cable y la entrada de la pantalla. Si falla un eslabón, no se ve nada.',
      'HDMI y DisplayPort son los conectores actuales. VGA y DVI son más antiguos, pero en muchas aulas siguen en uso.'],
    byUse: {
      office: 'Para leer y escribir se agradece más un buen tamaño que muchos hercios.',
      games: 'En juegos rápidos se nota la frecuencia: 144 Hz es más fluido que 60 Hz, si la gráfica llega.',
      create: 'Para editar importa la resolución: más detalle y más espacio para las herramientas.'
    },
    ask: {
      text: 'Tu equipo tiene tarjeta gráfica. ¿Dónde conectas la pantalla?',
      options: [
        ['En la placa base, que tiene más puertos', 'No aprovecharías la tarjeta. Y sin gráfica integrada, no habría imagen.'],
        ['En la tarjeta gráfica', 'Correcto. Es un despiste muy habitual: el cable en la placa y la gráfica parada.', true],
        ['Da igual, la imagen sale por todos', 'Cada puerto saca la imagen de quien lo controla: el de la placa, la del procesador.']
      ]
    },
    task: 'Monta una pantalla. Después, en «Conexión de pantalla» (panel derecho), elige dónde la enchufas y con qué cable.',
    look: [['videoPorts', 'Las entradas. El cable debe coincidir en los dos extremos.'],
      ['resolution', 'Cuántos puntos tiene la imagen, a lo ancho y a lo alto.'],
      ['refreshHz', 'Cuántas veces por segundo se renueva.']],
    compare: [['Conectores', [['gpu', 'videoPorts'], ['motherboard', 'videoPorts'], ['monitor', 'videoPorts']]],
      ['Tu conexión', [['build', '#link'], ['cpu', 'igpu']]]],
    think: 'Gira la torre y sigue el cable. ¿Está enchufado en los dos extremos? ¿Sale de quien genera la imagen?'
  },
  {
    id: 'os', cat: 'os', icon: '💽', name: 'Sistema operativo', optional: true,
    why: ['Es el programa que gobierna el equipo: reparte la memoria, maneja los discos y permite abrir otros programas. Se instala en la unidad de almacenamiento.',
      'Windows necesita una licencia. Las distribuciones de Linux son gratuitas y de código abierto.'],
    ask: {
      text: '¿Qué pasa si enciendes un ordenador sin sistema operativo?',
      options: [
        ['No se enciende', 'El hardware funciona igual: giran los ventiladores y hay imagen.'],
        ['Funciona con normalidad', 'Le falta quien gobierne el equipo: no podrías abrir ningún programa.'],
        ['Arranca y avisa de que no encuentra nada que cargar', 'Correcto. Puedes comprobarlo después con el botón «Encender».', true]
      ]
    },
    task: 'Elige un sistema operativo o sigue sin ninguno. Fíjate en cuánto cambia el precio total.',
    look: [['license', 'De pago, completa u OEM, o gratuita.'],
      ['transfer', 'Si podrás llevártelo a otro ordenador.'],
      ['minRamGb', 'Menos de esto y no funcionará bien.'],
      ['cpu', 'Qué procesadores admite.']],
    compare: [['Procesador', [['os', 'cpu'], ['cpu', 'win11']]],
      ['Memoria', [['os', 'minRamGb'], ['ram', '#total']]],
      ['Disco', [['os', 'minDiskGb'], ['storage', 'capacityGb']]]],
    think: '¿Cumple tu equipo los requisitos? ¿Merece la pena lo que cuesta la licencia para el uso que le darás?'
  },
  {
    id: 'final', icon: '🏁', name: 'Comprueba y enciende', final: true,
    why: ['Ya tienes un equipo completo. Falta lo que hace cualquier técnico: probarlo.',
      'Antes de comprobar tendrás que predecir el resultado. Repasa las páginas «Compara» de los pasos anteriores: pulsa su icono, aquí arriba. Si algo falla, no pasa nada: es donde más se aprende.'],
    task: 'Comprueba el equipo y enciéndelo. Si hay incompatibilidades, corrígelas y vuelve a probar.'
  }
];
