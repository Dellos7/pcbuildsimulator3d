// ---------------------------------------------------------------------------
// Prueba de encendido: qué se VE al pulsar el botón, nunca por qué ocurre.
//
// Parte de los mismos problemas que js/compat.js, pero los traduce a síntomas,
// como en un taller: varias averías distintas dan el mismo síntoma y es el
// alumnado quien tiene que deducir la causa.
// ---------------------------------------------------------------------------

import { BY_ID } from './data/catalog.js';
import { checkBuild } from './compat.js';

/**
 * Síntoma que provoca cada incompatibilidad. Gana el primero de la lista: un
 * equipo que no se puede montar no llega a encender, y sin imagen no se ve nada
 * de lo que pase después.
 */
export const CAUSES = [
  ['assembly', [
    'El procesador no encaja en el socket de la placa', 'Has mezclado tipos de memoria distintos',
    'La RAM no es del tipo que admite la placa', 'No hay ranuras de RAM suficientes', 'La placa base no cabe en la caja',
    'El disipador no tiene anclaje para ese socket', 'El disipador es demasiado alto para la caja', 'La caja no admite ese radiador',
    'La tarjeta gráfica no cabe en la caja', 'La tarjeta gráfica choca con el radiador', 'La tarjeta gráfica es demasiado gruesa',
    'La placa no tiene ranura PCIe x16', 'La fuente no encaja en la caja', 'No hay ranuras M.2 suficientes',
    'No hay bahías de 3,5" suficientes', 'No hay bahías de 2,5" suficientes', 'La caja no tiene bahía de 5,25"',
    'No hay ranuras PCIe suficientes', 'No hay huecos suficientes para tantos ventiladores'
  ]],
  ['noimage', ['Faltan conectores EPS para la placa base']],      // la CPU no llega a trabajar
  ['overheat', ['La CPU no tiene refrigeración']],
  ['noscreen', ['Falta una pantalla para utilizar el equipo']],
  ['noimage', [
    'Demasiada memoria para esta placa', 'El procesador no soporta ese tipo de memoria',
    'Falta el conector de alimentación de la gráfica', 'Faltan conectores PCIe para la gráfica',
    'No hay salida de vídeo', 'La pantalla está conectada a una pieza que falta', 'Elige la conexión de la pantalla',
    'Los puertos de la placa base no generan vídeo por sí solos', 'El cable de vídeo no coincide con los puertos'
  ]],
  ['noos', ['Sin sistema operativo']],
  ['blocked', ['El sistema operativo no admite ese procesador']],
  ['shutdown', ['La fuente no da la potencia necesaria']],
  ['partial', ['Faltan conectores SATA de alimentación', 'No hay puertos SATA suficientes en la placa']]
];

/** Avisos que, pese a no ser incompatibilidades, cambian lo que se ve. */
const VISIBLE_WARNINGS = ['Falta una pantalla para utilizar el equipo', 'Elige la conexión de la pantalla'];

// Cada paso: cuándo ocurre (ms), si hay corriente y qué muestra la pantalla.
const step = (ms, on, screen) => ({ ms, on, screen });
const POST = step(700, true, 'post');
export const SYMPTOMS = {
  assembly: {
    title: 'No puedes llegar a encenderlo',
    text: 'Alguna pieza no ha quedado bien montada: no entra en su conector o no cabe en su sitio.',
    ask: 'Gira el montaje en 3D. ¿Qué pieza está levantada, asoma o se ha quedado en la mesa?',
    steps: [step(0, false, 'off')]
  },
  noimage: {
    title: 'Enciende, pero no hay imagen',
    text: 'Los ventiladores giran y la luz de la torre está encendida, pero en la pantalla pone «Sin señal».',
    ask: 'Sigue el camino de la imagen y piensa qué piezas necesitan corriente. ¿Dónde se corta?',
    steps: [step(0, true, 'off'), step(1500, true, 'nosignal')]
  },
  noscreen: {
    title: 'Enciende, pero no puedes ver nada',
    text: 'Los ventiladores giran y la luz de la torre está encendida. No sabes si el equipo arranca.',
    ask: '¿Qué necesitas para ver lo que hace el ordenador?',
    steps: [step(0, true, 'off')]
  },
  overheat: {
    title: 'Se apaga a los pocos segundos',
    text: 'Enciende, pero se corta solo antes de cargar nada. Si lo intentas otra vez, ocurre lo mismo.',
    ask: '¿Qué protección apaga un ordenador tan deprisa? ¿Qué pieza intenta salvar?',
    steps: [step(0, true, 'off'), POST, step(3600, false, 'off')]
  },
  shutdown: {
    title: 'Arranca y se apaga de golpe',
    text: 'Empieza a cargar con normalidad y, justo cuando más trabaja, se apaga como si tiraran del enchufe.',
    ask: '¿Qué cambia cuando el equipo empieza a trabajar de verdad?',
    steps: [step(0, true, 'off'), POST, step(2200, true, 'loading'), step(4800, false, 'off')]
  },
  noos: {
    title: 'Enciende, pero no carga nada',
    text: 'La placa se inicia bien y hay imagen, pero aparece un mensaje: no encuentra nada desde lo que arrancar.',
    ask: 'El hardware responde. ¿Qué más necesita un ordenador para poder usarse?',
    steps: [step(0, true, 'off'), POST, step(2400, true, 'noboot')]
  },
  blocked: {
    title: 'El sistema operativo se niega a instalarse',
    text: 'La placa se inicia bien y hay imagen, pero el instalador dice que este PC no cumple los requisitos.',
    ask: 'Compara los requisitos del sistema con las fichas de tus piezas. ¿Cuál no los cumple?',
    steps: [step(0, true, 'off'), POST, step(2400, true, 'blocked')]
  },
  partial: {
    title: 'Arranca, pero falta algo',
    text: 'El sistema operativo carga, aunque no reconoce todas las unidades que has montado.',
    ask: 'Cada unidad necesita datos y corriente. ¿Hay conexiones para todas?',
    steps: [step(0, true, 'off'), POST, step(2200, true, 'loading'), step(4400, true, 'os')]
  },
  ok: {
    title: '¡Arranca!',
    text: 'Los ventiladores giran, hay imagen y el sistema operativo carga con normalidad.',
    ask: 'Que arranque no significa que sea el mejor montaje: contrástalo con «Comprobar compatibilidad».',
    steps: [step(0, true, 'off'), POST, step(2200, true, 'loading'), step(4400, true, 'os')]
  }
};

/** Enciende el equipo: devuelve el síntoma y lo que hace falta para dibujarlo. */
export function powerOn(build) {
  const found = cat => build.items.map(i => BY_ID[i.compId]).find(c => c.cat === cat) || null;
  const os = found('os'), titles = new Set(checkBuild(build).issues
    .filter(i => i.level === 'error' || VISIBLE_WARNINGS.includes(i.title)).map(i => i.title));
  if (!os) titles.add('Sin sistema operativo');
  const id = CAUSES.find(([, causes]) => causes.some(t => titles.has(t)))?.[0] || 'ok';
  return { id, ...SYMPTOMS[id], hasScreen: !!found('monitor'), info: { board: found('motherboard')?.brand || '', os } };
}
