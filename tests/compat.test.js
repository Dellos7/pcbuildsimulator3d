import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkBuild, estimatePower, missingMainParts, totalPrice } from '../js/compat.js';
import { readFileSync } from 'node:fs';
import { ZONES, countAids, learningHint, verdictOf, zoneOf } from '../js/learning.js';
import { COMPONENTS, BY_ID } from '../js/data/catalog.js';
import { allocateExpansion } from '../js/data/connectivity.js';
const build = (ids, video = { source: 'motherboard', port: 'HDMI' }) => ({ items: ids.map(compId => ({ compId })), video });
const has = (b, title, level) => checkBuild(b).issues.some(i => i.title === title && (!level || i.level === level));
const base = ['case-h5flow', 'mb-b650m-k', 'cpu-7600x', 'cool-212', 'ram-fury16-5600', 'ram-fury16-5600', 'ssd-990pro-1t', 'psu-focus650', 'fan-p12', 'monitor-hdmi'];
test('Montaje completo con monitor y gráfica integrada es compatible', () => {
  const result = checkBuild(build(base)); assert.equal(result.errors, 0); assert.equal(result.warnings, 0);
  assert.equal(has(build(base), 'Conexión de pantalla compatible', 'ok'), true);
});
test('Tener HDMI en la placa no genera vídeo si la CPU carece de gráfica, incluso con GPU', () => {
  const b = build(['cpu-13400f', 'mb-h610m', 'gpu-4060', 'monitor-hdmi']);
  assert.equal(has(b, 'Los puertos de la placa base no generan vídeo por sí solos', 'error'), true);
  assert.equal(has(b, 'Conexión de pantalla compatible', 'ok'), false);
  b.video.source = 'gpu'; assert.equal(has(b, 'Conexión de pantalla compatible', 'ok'), true);
});
test('Detecta cable incorrecto, VGA frente a digital, fuente ausente y conexión sin elegir', () => {
  assert.equal(has(build(['mb-b650m-k', 'cpu-7600x', 'monitor-dp'], { source: 'motherboard', port: 'DisplayPort' }), 'El cable de vídeo no coincide con los puertos', 'error'), true);
  assert.equal(has(build(['gpu-4060', 'monitor-vga'], { source: 'gpu', port: 'VGA' }), 'El cable de vídeo no coincide con los puertos', 'error'), true);
  assert.equal(has(build(['monitor-hdmi'], { source: 'gpu', port: 'HDMI' }), 'La pantalla está conectada a una pieza que falta', 'error'), true);
  assert.equal(has(build(['monitor-hdmi'], { source: '', port: '' }), 'Elige la conexión de la pantalla', 'warning'), true);
  assert.equal(has(build(['mb-h110m', 'cpu-i3-6100', 'monitor-dvi'], { source: 'motherboard', port: 'DVI-D' }), 'Conexión de pantalla compatible', 'ok'), true);
});
test('El monitor cuenta en precio y enchufe, pero no en la fuente; cuenta el disipador de serie', () => {
  const b = build(['cpu-12400']); const m = build(['cpu-12400', 'monitor-hdmi']);
  assert.equal(estimatePower(b).total, 120);
  assert.equal(estimatePower(m).total, estimatePower(b).total);
  assert.equal(estimatePower(m).external, 25);
  assert.equal(totalPrice(m) - totalPrice(b), 110);
});
test('PCIe x4 no entra en x1, x1 entra en x16 libre y una GPU bloquea ranuras contiguas', () => {
  assert.equal(has(build(['mb-b650m-k', 'gpu-4060', 'exp-capture']), 'No hay ranuras PCIe suficientes', 'error'), true);
  assert.equal(has(build(['mb-b760i', 'exp-wifi6']), 'No hay ranuras PCIe suficientes', 'error'), false);
  assert.equal(has(build(['mb-b760i', 'gpu-4060', 'exp-wifi6']), 'No hay ranuras PCIe suficientes', 'error'), true);
  const assigned = allocateExpansion(BY_ID['mb-z690-ud-ddr4'], BY_ID['gpu-4060'], [BY_ID['exp-wifi6'], BY_ID['exp-capture']]);
  assert.equal(assigned.unplaced.length, 0); assert.equal(assigned.assignments.get(1).lanes, 4);
});
test('Ranura físicamente x16 con líneas x2 avisa de limitación, no de incompatibilidad física', () => {
  const b = build(['mb-b650-tomahawk', 'gpu-4060', 'exp-capture']);
  assert.equal(has(b, 'La ranura limita el ancho de banda', 'warning'), true);
  assert.equal(has(b, 'No hay ranuras PCIe suficientes', 'error'), false);
});
test('Una unidad óptica necesita SATA aunque no haya otros discos', () => {
  const mb = BY_ID['mb-h110m']; const original = mb.specs.sataPorts;
  try { mb.specs.sataPorts = 0; assert.equal(has(build(['mb-h110m', 'odd-dvd']), 'No hay puertos SATA suficientes en la placa', 'error'), true); }
  finally { mb.specs.sataPorts = original; }
});
test('El catálogo y todas las combinaciones CPU/placa/RAM siguen evaluándose sin excepciones', () => {
  assert.equal(new Set(COMPONENTS.map(c => c.id)).size, COMPONENTS.length);
  for (const mb of COMPONENTS.filter(c => c.cat === 'motherboard')) assert.equal(typeof mb.specs.lan, 'string');
  for (const cpu of COMPONENTS.filter(c => c.cat === 'cpu')) for (const mb of COMPONENTS.filter(c => c.cat === 'motherboard')) for (const ram of COMPONENTS.filter(c => c.cat === 'ram')) assert.doesNotThrow(() => checkBuild(build([cpu.id, mb.id, ram.id])));
});
test('Avisa de fuente sin certificar, detecta discos iguales para RAID 1 y valida perfiles de oficina y servidor', () => {
  const uncertified = build(['case-q300l', 'mb-b760m-p', 'cpu-12100', 'ram-lpx8-3200', 'ram-lpx8-3200', 'ssd-sn580-500', 'psu-generic400', 'fan-p12', 'monitor-hdmi']);
  assert.equal(has(uncertified, 'Fuente sin certificación 80 Plus', 'warning'), true);
  const server = build(['case-purebase500', 'mb-b760m-p', 'cpu-14400', 'ram-lpx16-3200', 'ram-lpx16-3200', 'ssd-sn580-500', 'hdd-ironwolf-4t', 'hdd-ironwolf-4t', 'psu-pp12m-550', 'fan-p12', 'fan-p12', 'monitor-vga'], { source: 'motherboard', port: 'VGA' });
  const srvRes = checkBuild(server);
  assert.equal(srvRes.errors, 0); assert.equal(srvRes.warnings, 0);
  assert.equal(has(server, 'Unidades iguales aptas para RAID 1', 'info'), true);
  const oversized = build(['case-q300l', 'mb-b550m-pro', 'cpu-5600g', 'ram-lpx8-3200', 'ram-lpx8-3200', 'ssd-sn580-500', 'psu-a1000g', 'fan-p12', 'monitor-hdmi']);
  assert.equal(has(oversized, 'Fuente sobredimensionada para este equipo', 'info'), true);
});
test('La comprobación exige las piezas principales, pero no revela que falten gráfica o disipador', () => {
  const main = ['case-h5flow', 'mb-h610m', 'cpu-13400f', 'ram-lpx8-3200', 'ssd-mx500-1t', 'psu-cx550'];
  assert.equal(missingMainParts(build([])).length, 6);
  main.forEach((_, i) => assert.equal(missingMainParts(build(main.filter((_, n) => n !== i))).length, 1));
  assert.deepEqual(missingMainParts(build(main)), []);
  assert.equal(has(build(main), 'No hay salida de vídeo', 'error'), true);
  for (const p of missingMainParts(build([]))) assert.doesNotMatch(p.clue, /\b(caja|torre|placa|procesador|CPU|RAM|discos?|SSD|fuente)\b/i);
});
test('Una CPU sin disipador de serie y sin refrigeración es un error', () => {
  assert.equal(has(build(['cpu-7600x']), 'La CPU no tiene refrigeración', 'error'), true);
  assert.equal(has(build(['cpu-7600']), 'La CPU no tiene refrigeración'), false);
});
test('El disipador de serie basta para su CPU, pero no para una que se vende sin él', () => {
  const short = 'El disipador se queda corto para esta CPU';
  for (const cpu of ['cpu-12100', 'cpu-12400', 'cpu-13400f', 'cpu-14400']) assert.equal(has(build([cpu, 'cool-laminar']), short), false, cpu);
  assert.equal(has(build(['cpu-14900k', 'cool-laminar']), short, 'warning'), true);
});
test('Avisa de módulos de RAM distintos sin repetirlo si ya mezclan generaciones', () => {
  const title = 'Los módulos de RAM no son iguales';
  assert.equal(has(build(['ram-lpx8-3200', 'ram-tz16-3600']), title, 'warning'), true);
  assert.equal(has(build(['ram-lpx8-3200', 'ram-lpx8-3200']), title), false);
  assert.equal(has(build(['ram-lpx8-3200', 'ram-ddr3-8']), title), false);
});
test('El consejo de overclock sólo aparece si la CPU entra en la placa', () => {
  assert.equal(has(build(['cpu-14900k', 'mb-b650m-k']), 'No podrás hacer overclock'), false);
  assert.equal(has(build(['cpu-14900k', 'mb-b760m-p']), 'No podrás hacer overclock', 'warning'), true);
});
test('Cada pista habla del problema que acompaña', () => {
  for (const [title, expected] of [
    ['El disipador choca con los módulos de RAM', /altura/], ['La fuente no encaja en la caja', /formato/],
    ['Faltan conectores PCIe para la gráfica', /cables desde la fuente/], ['Falta el conector de alimentación de la gráfica', /cables desde la fuente/],
    ['El disipador se queda corto para esta CPU', /disipar/], ['La CPU no tiene refrigeración', /disipador de serie/],
    ['No hay ranuras PCIe suficientes', /ranuras libres/], ['La RAM no es del tipo que admite la placa', /generación DDR/],
    ['El procesador no encaja en el socket de la placa', /mismo socket/], ['La fuente no da la potencia necesaria', /vatios suficientes/]
  ]) assert.match(learningHint(title), expected, title);
});
test('Cada problema tiene su zona y una pista propia, sin caer en la genérica', () => {
  const source = readFileSync(new URL('../js/compat.js', import.meta.url), 'utf8');
  const titles = [...source.matchAll(/issue\((?:equiv \? 'warning' : )?'(?:error|warning)', '([^']+)'/g)].map(m => m[1]).filter(t => t !== 'El montaje está incompleto');
  assert.ok(titles.length >= 45, 'solo se han leído ' + titles.length + ' títulos');
  const generic = learningHint('');
  for (const t of titles) {
    assert.ok(ZONES.some(z => z.id === zoneOf(t)), 'sin zona: ' + t);
    assert.notEqual(learningHint(t), generic, 'sin pista: ' + t);
  }
  const expected = {
    'El procesador no encaja en el socket de la placa': 'cpu', 'No podrás hacer overclock': 'cpu', 'Placa de gama baja para un procesador potente': 'cpu',
    'El procesador no soporta ese tipo de memoria': 'ram', 'No hay ranuras de RAM suficientes': 'ram',
    'El disipador no tiene anclaje para ese socket': 'cooling', 'No has puesto ventiladores de caja': 'cooling',
    'La fuente no encaja en la caja': 'space', 'El disipador choca con los módulos de RAM': 'space', 'La placa base no cabe en la caja': 'space',
    'Falta el conector de alimentación de la gráfica': 'power', 'Faltan conectores PCIe para la gráfica': 'power', 'Faltan conectores SATA de alimentación': 'power', 'Faltan conectores EPS para la placa base': 'power',
    'No hay puertos SATA suficientes en la placa': 'slots', 'La placa no tiene ranura PCIe x16': 'slots', 'No hay ranuras M.2 suficientes': 'slots',
    'No hay salida de vídeo': 'video', 'Falta una pantalla para utilizar el equipo': 'video', 'El cable de vídeo no coincide con los puertos': 'video'
  };
  for (const [t, zone] of Object.entries(expected)) { assert.ok(titles.includes(t), t); assert.equal(zoneOf(t), zone, t); }
});
test('El veredicto y el recuento de ayudas salen del resultado y de los niveles abiertos', () => {
  assert.deepEqual([{ errors: 1, warnings: 2 }, { errors: 0, warnings: 2 }, { errors: 0, warnings: 0 }].map(verdictOf), ['bad', 'mid', 'good']);
  assert.deepEqual(countAids([0, 1, 3]), { zone: 2, hint: 1, explanation: 1 });
});
