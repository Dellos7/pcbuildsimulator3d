// Retos incluidos. Cada uno tiene el mismo formato que un archivo personalizado
// (docs/crear-retos.md). Al añadir uno, pon una solución en tests/challenge.test.js:
// así se comprueba que se puede resolver con las piezas y los precios actuales.
const parts = (...ids) => ids.map(compId => ({ compId }));

export const CHALLENGES = [
  {
    title: 'Un ordenador para el aula', level: 1,
    brief: 'El instituto quiere renovar un aula de informática. Los equipos se usarán para documentos, navegar y programar. Hay poco dinero y se van a comprar muchos iguales, así que cada euro cuenta.\n\nPropón un equipo completo, con su pantalla.',
    requirements: [
      { type: 'budget', max: 720 },
      { type: 'total', of: 'ram', min: 16 },
      { type: 'count', cat: 'gpu', max: 0 },
      { type: 'count', cat: 'monitor', min: 1 },
      { type: 'spec', cat: 'os', key: 'family', op: 'is', value: 'Linux' },
      { type: 'boots' }
    ]
  },
  {
    title: 'Aprovecha la pantalla antigua', level: 1,
    brief: 'Una asociación de vecinos necesita un ordenador para la secretaría. Ya tienen una pantalla que funciona y no quieren tirarla, aunque solo tiene una entrada VGA. No admiten adaptadores.\n\nEl precio de la pantalla cuenta en el total.',
    requirements: [
      { type: 'use', id: 'monitor-vga' },
      { type: 'budget', max: 620 },
      { type: 'total', of: 'ram', min: 8 },
      { type: 'total', of: 'storage', min: 480 },
      { type: 'boots' }
    ]
  },
  {
    title: 'Jugar sin arruinarse', level: 2,
    brief: 'Álex quiere jugar con fluidez en una pantalla de 144 Hz y guardar varios juegos grandes. Ha ahorrado durante un año y no puede pasarse ni un euro.\n\nPiensa en qué pieza conviene gastar más y en cuáles se puede ahorrar sin riesgo.',
    requirements: [
      { type: 'budget', max: 1500 },
      { type: 'spec', cat: 'gpu', key: 'vramGb', op: 'min', value: 8 },
      { type: 'total', of: 'ram', min: 16 },
      { type: 'total', of: 'storage', min: 1000 },
      { type: 'spec', cat: 'monitor', key: 'refreshHz', op: 'min', value: 144 },
      { type: 'boots' }
    ]
  },
  {
    title: 'Pequeño y con Wi-Fi', level: 3,
    brief: 'Una tienda quiere un equipo en el mostrador, donde casi no hay sitio y no llega el cable de red. Tiene que ser una torre Mini-ITX.\n\nCuidado: en una caja pequeña, casi todas las piezas tienen condiciones.',
    requirements: [
      { type: 'use', id: 'case-nr200' },
      { type: 'spec', cat: 'motherboard', key: 'wifi', op: 'is', value: true },
      { type: 'total', of: 'ram', min: 16 },
      { type: 'budget', max: 1250 },
      { type: 'count', cat: 'monitor', min: 1 },
      { type: 'boots' }
    ]
  },
  {
    title: 'Inteligencia artificial en casa', level: 3,
    brief: 'Un estudio quiere ejecutar modelos de IA en su propio equipo para no enviar datos de sus clientes a internet. El modelo tiene que caber entero en la memoria de la tarjeta gráfica.\n\nEl equipo trabajará muchas horas seguidas: la alimentación y la refrigeración importan.',
    requirements: [
      { type: 'spec', cat: 'gpu', key: 'vramGb', op: 'min', value: 24 },
      { type: 'total', of: 'ram', min: 64 },
      { type: 'total', of: 'storage', min: 2000 },
      { type: 'spec', cat: 'storage', key: 'kind', op: 'is', value: 'nvme' },
      { type: 'budget', max: 2900 },
      { type: 'warnings', max: 0 },
      { type: 'boots' }
    ]
  },
  {
    title: 'Avería: hay luz, pero no imagen', level: 1,
    brief: 'Una clienta trae el ordenador que montó su primo. Dice que se encienden los ventiladores, pero la pantalla está en negro. «El cable está bien, lo he cambiado dos veces».\n\nEnciéndelo, encuentra la causa y repáralo con el menor cambio posible.',
    start: { items: parts('case-basic', 'mb-h610m', 'cpu-13400f', 'ram-lpx8-3200', 'ram-lpx8-3200', 'ssd-a400-480', 'psu-cx550', 'fan-p12', 'monitor-hdmi', 'os-mint'), video: { source: 'motherboard', port: 'HDMI' } },
    requirements: [{ type: 'changes', max: 1 }, { type: 'spend', max: 250 }, { type: 'boots' }]
  },
  {
    title: 'Avería: se apaga cuando más trabaja', level: 2,
    brief: 'Este equipo arranca, pero al abrir un programa exigente se corta de golpe, como si tiraran del enchufe. El dueño ya ha reinstalado el sistema dos veces y no ha servido de nada.\n\nCambia solo lo necesario. Quiere conservar la potencia del equipo.',
    start: { items: parts('case-4000d', 'mb-b760m-p', 'cpu-14700', 'cool-freezer36', 'ram-lpx16-3200', 'ram-lpx16-3200', 'gpu-4060ti-16', 'ssd-sn580-1t', 'psu-sp10-450', 'monitor-hdmi', 'os-ubuntu'), video: { source: 'gpu', port: 'HDMI' } },
    requirements: [{ type: 'changes', max: 1 }, { type: 'use', id: 'cpu-14700' }, { type: 'use', id: 'gpu-4060ti-16' }, { type: 'spend', max: 120 }, { type: 'warnings', max: 0 }, { type: 'boots' }]
  },
  {
    title: 'Avería: el equipo no quiere Windows', level: 2,
    brief: 'Alguien ha heredado un ordenador de 2016 y ha comprado una licencia nueva, pero la instalación se detiene con un mensaje de error. Solo quiere navegar y escribir, y no puede gastar nada más.\n\nDale una segunda vida.',
    start: { items: parts('case-basic', 'mb-h110m', 'cpu-i3-6100', 'ram-value8-2666', 'ram-value8-2666', 'ssd-a400-480', 'psu-sp10-450', 'fan-p12', 'monitor-dvi', 'os-win11-home-oem'), video: { source: 'motherboard', port: 'VGA' } },
    requirements: [{ type: 'changes', max: 1 }, { type: 'spend', max: 0 }, { type: 'boots' }]
  },
  {
    title: 'Avería: las piezas no entran', level: 3,
    brief: 'Un cliente compró las piezas por internet, mirando solo las opiniones, y ahora no consigue cerrar la caja. Quiere conservar la caja, la placa y el procesador, que ya no puede devolver.\n\nHay más de un problema. Encuéntralos todos antes de cambiar nada.',
    start: { items: parts('case-q300l', 'mb-b650m-k', 'cpu-7600x', 'cool-nhd15', 'ram-lpx16-3200', 'ram-lpx16-3200', 'ssd-sn580-1t', 'psu-cx550', 'fan-p12', 'monitor-hdmi', 'os-fedora'), video: { source: 'motherboard', port: 'HDMI' } },
    requirements: [{ type: 'use', id: 'case-q300l' }, { type: 'use', id: 'mb-b650m-k' }, { type: 'use', id: 'cpu-7600x' }, { type: 'changes', max: 3 }, { type: 'spend', max: 450 }, { type: 'total', of: 'ram', min: 16 }, { type: 'boots' }]
  }
];
