// Ayudas progresivas: se piden de una en una, después de predecir y comprobar.

/** Zonas del equipo. Sirven para predecir dónde falla y como primera ayuda. */
export const ZONES = [
  { id: 'cpu', name: 'Procesador y placa base' },
  { id: 'ram', name: 'Memoria RAM' },
  { id: 'cooling', name: 'Refrigeración y ventilación' },
  { id: 'space', name: 'Medidas y espacio en la caja' },
  { id: 'power', name: 'Alimentación eléctrica' },
  { id: 'slots', name: 'Discos y ranuras de expansión' },
  { id: 'video', name: 'Imagen y conexión de la pantalla' },
  { id: 'software', name: 'Sistema operativo' }
];

/** Zona a la que pertenece un problema, según su título. Gana la primera que coincide. */
export function zoneOf(title) {
  const rules = [
    ['software', /sistema operativo/],
    ['power', /potencia|80 Plus|conector(es)? .*(EPS|PCIe|SATA|alimentación)/],
    ['space', /cabe|demasiado (alto|gruesa)|choca con|encaja en la caja|admite ese radiador|bahía|huecos/],
    ['cooling', /disipador|refrigeración|ventiladores/],
    ['ram', /RAM|memoria/],
    ['video', /pantalla|vídeo/],
    ['slots', /M\.2|SATA|PCIe|ancho de banda/],
    ['cpu', /procesador|overclock/]
  ];
  return rules.find(([, pattern]) => pattern.test(title))?.[0] || null;
}

/** Niveles de ayuda de cada problema, de menos a más. El 0 es no haber pedido ninguna. */
export const AIDS = [
  { id: 'zone', ask: 'Dime la zona' },
  { id: 'hint', ask: 'Dame una pista' },
  { id: 'explanation', ask: 'Explícamelo' }
];
/** Cuántos problemas han llegado a cada nivel: [2, 1, 0] → { zone: 2, hint: 1, explanation: 0 }… */
export const countAids = levels => Object.fromEntries(AIDS.map((a, i) => [a.id, levels.filter(n => n > i).length]));

/** Lo que el alumnado puede predecir y lo que resulta de la comprobación. */
export const VERDICTS = [
  { id: 'good', name: 'Todo es compatible', detail: 'Encaja, funciona y no hay nada que mejorar.' },
  { id: 'mid', name: 'Funcionará, pero hay algo mejorable', detail: 'Ninguna pieza es incompatible, aunque alguna decisión no es la mejor.' },
  { id: 'bad', name: 'Hay alguna incompatibilidad', detail: 'Alguna pieza no encaja o el equipo no funcionaría.' }
];
export const verdictOf = ({ errors, warnings }) => errors ? 'bad' : warnings ? 'mid' : 'good';

export function learningHint(title) {
  // De lo más concreto a lo más general: gana la primera que coincide.
  const hints = [
    [/sistema operativo/, 'El software también tiene requisitos. Compara los que pide el sistema en su ficha con el procesador, la RAM y el disco que has montado. ¿Cambiarías la pieza o el sistema?'],
    [/choca con los módulos/, 'Es un problema de espacio, no de tipo de memoria. Compara la altura del módulo con el hueco que deja el disipador sobre las ranuras. ¿Qué cambiarías: la RAM por una de perfil bajo o el disipador?'],
    [/fuente no encaja/, 'Aquí no importan los vatios, sino el tamaño. Las fuentes tienen formatos (ATX, SFX…) igual que las placas. ¿Qué formato admite la caja y cuál tiene tu fuente?'],
    [/conectores PCIe para la gráfica|conector de alimentación de la gráfica/, 'La ranura de la placa sólo da una parte de la energía: el resto llega por cables desde la fuente. Compara los conectores que pide la gráfica con los que ofrece la fuente, en tipo y en cantidad.'],
    [/disipador se queda corto|no tiene refrigeración/, 'Compara el calor que genera la CPU (sus vatios) con lo que puede disipar el refrigerador. Mira también si esa CPU trae disipador de serie.'],
    [/módulos de RAM no son iguales/, 'Compara capacidad, velocidad y latencia de los módulos. ¿A qué velocidad trabajarán juntos? ¿Qué tendrías que cambiar para que fueran una pareja idéntica?'],
    [/socket|anclaje/, 'Busca el socket de la CPU en su ficha. La placa y el anclaje del disipador deben admitir ese mismo socket. ¿Qué pieza cambiarías para mantener el resto del equipo?'],
    [/RAM|memoria|módulo/, 'Compara la generación DDR, el número de módulos y la capacidad total con la placa y la CPU. ¿Cambiarías los módulos o la placa? Para doble canal, busca dos módulos iguales.'],
    [/pantalla|vídeo|puertos de la placa/, 'Sigue el recorrido: CPU con gráfica integrada → placa → cable → pantalla, o tarjeta gráfica → cable → pantalla. ¿Qué eslabón falta o qué conectores no coinciden?'],
    [/PCIe|ancho de banda/, 'Compara el tamaño del conector de la tarjeta con las ranuras libres. Una tarjeta pequeña puede entrar en una ranura mayor. Comprueba también las líneas eléctricas y las ranuras tapadas por la gráfica.'],
    [/80 Plus|certificación/, 'Revisa la certificación de eficiencia en la ficha de la fuente. Una fuente 80 PLUS Bronze o Gold ofrece mejor rendimiento eléctrico y más protecciones que una genérica sin certificar.'],
    [/potencia|fuente|EPS|alimentación/, 'Separa dos preguntas: ¿hay vatios suficientes con margen? ¿hay conectores del tipo y cantidad necesarios? Una fuente potente puede carecer del enchufe que necesitas.'],
    [/alto|gruesa|cabe|radiador|bahía|huecos/, 'Compara las medidas o el número de huecos, no sólo la marca. Cambia la pieza que excede el límite o busca una caja con espacio suficiente. ¿Qué alternativa conserva mejor tu presupuesto?'],
    [/SATA|M\.2/, 'Cada unidad necesita su conexión de datos; los discos SATA también necesitan alimentación. Cuenta puertos y conectores por separado antes de elegir otra placa o fuente.'],
    [/incompleto|Falta/, 'Revisa qué función cumple cada pieza que falta. Añádela y vuelve a comprobar: un montaje completo aún puede tener incompatibilidades.'],
    [/ventiladores/, 'Piensa por dónde entra el aire frío y por dónde sale el caliente. Añade ventilación sin superar los anclajes disponibles de la caja.'],
    [/overclock|gama baja/, 'El socket permite encajar la CPU, pero el chipset y la alimentación condicionan lo que puedes hacer. ¿Necesitas esa función para el uso que has elegido?']
  ];
  return hints.find(([pattern]) => pattern.test(title))?.[1] || 'Revisa las características de las piezas señaladas. Propón un cambio, explica por qué solucionaría el aviso y vuelve a comprobar.';
}
