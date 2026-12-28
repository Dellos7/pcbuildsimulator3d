import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { exportBuildFile, parseBuildFile, validateBuild, MAX_CHECKS, MAX_FILE_BYTES, MAX_WHY } from '../js/build-file.js';
import * as store from '../js/store.js';

const items = (...ids) => ids.map(compId => ({ compId }));
let memory;
beforeEach(() => {
  memory = new Map();
  globalThis.localStorage = { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
  store.clear();
});
test('JSON conserva piezas repetidas, conexión y explicaciones; omite UID y datos externos', () => {
  const build = { items: items('ram-lpx8-3200', 'ram-lpx8-3200', 'monitor-vga'), video: { source: 'motherboard', port: 'VGA' }, notes: { purpose: 'Aula', reasoning: 'Comparé puertos', correction: 'Cambié el cable' } };
  build.items[0].uid = 'externo'; build.items[0].price = -500;
  const restored = parseBuildFile(exportBuildFile(build));
  assert.deepEqual(restored, validateBuild(build));
  assert.equal(restored.items[0].uid, undefined);
  assert.equal(restored.items[0].price, undefined);
});
test('Rechaza archivos corruptos, versiones ajenas, exceso de tamaño y datos mal formados', () => {
  for (const input of ['null', '[]', '{', '{}', JSON.stringify({ format: 'pcsim3d', version: 2, build: { items: [] } })]) assert.throws(() => parseBuildFile(input));
  assert.throws(() => parseBuildFile(' '.repeat(MAX_FILE_BYTES + 1)), /128 KB/);
  for (const build of [{ items: [null] }, { items: items('__proto__') }, { items: items('cpu-7600x', 'cpu-7600x') }, { items: [], video: { source: 'gpu', port: 'USB' } }, { items: [], notes: { purpose: 'x'.repeat(2001) } }]) assert.throws(() => validateBuild(build));
});
test('Una carga inválida conserva el montaje y la visibilidad', () => {
  store.add('cpu-7600x'); const original = structuredClone(store.getBuild());
  store.toggleHidden(original.items[0].uid);
  assert.throws(() => store.replaceBuild({ items: items('cpu-7600x', 'cpu-7600x') }));
  assert.deepEqual(store.getBuild(), original);
  assert.equal(store.isHidden(original.items[0].uid), true);
});
test('Restaura el formato local antiguo y admite __proto__ como nombre', () => {
  memory.set('pcsim3d.actual', JSON.stringify({ items: items('cpu-12400') }));
  assert.equal(store.restoreCurrent().ok, true);
  assert.equal(store.countOf('cpu'), 1);
  assert.equal(store.saveNamed('__proto__').ok, true);
  store.clear(); assert.equal(store.loadNamed('__proto__'), true);
  assert.equal(store.countOf('cpu'), 1);
});
test('Datos corruptos no bloquean la lista y fallos de escritura se devuelven a la interfaz', () => {
  for (const raw of ['null', '[]', '{', '{"mal":{"items":null}}']) {
    memory.set('pcsim3d.guardados', raw); assert.deepEqual(store.listSaved(), []);
  }
  localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.equal(store.saveNamed('Prueba').ok, false);
  assert.equal(store.deleteNamed('Prueba').ok, false);
  assert.doesNotThrow(() => store.add('cpu-12400'));
});
test('Visibilidad y notas emiten eventos distintos a cambios de piezas o cable', () => {
  const kinds = []; const unsubscribe = store.subscribe((build, change) => kinds.push(change.kind));
  store.add('cpu-12400'); store.toggleHidden(store.getBuild().items[0].uid);
  store.setVideo({ source: 'motherboard', port: 'HDMI' }); store.setNotes({ purpose: 'Aula' });
  unsubscribe(); assert.deepEqual(kinds, ['init', 'build', 'visibility', 'video', 'notes']);
});
const check = (extra = {}) => ({ at: '2026-12-28T10:00:00.000Z', prediction: { verdict: 'bad', zones: ['ram'], why: 'DDR4 en placa DDR5' }, errors: 2, warnings: 1, aids: { zone: 1, hint: 0, explanation: 0 }, ...extra });
test('Predicciones y ayudas se guardan, se exportan y se vacían al reiniciar', () => {
  const kinds = []; const unsubscribe = store.subscribe((build, change) => kinds.push(change.kind));
  store.add('cpu-12400'); store.addCheck(check()); store.setLastAids({ zone: 3, hint: 2, explanation: 1 }); unsubscribe();
  assert.deepEqual(kinds, ['init', 'build', 'checks', 'checks']);
  const { checks } = parseBuildFile(exportBuildFile(store.getBuild()));
  assert.deepEqual(checks, [check({ aids: { zone: 3, hint: 2, explanation: 1 } })]);
  store.restoreCurrent(); assert.deepEqual(store.getBuild().checks, checks);
  store.add('mb-h610m'); assert.equal(store.getBuild().checks.length, 1);
  store.clear(); assert.deepEqual(store.getBuild().checks, []);
});
test('El registro lleno descarta lo más antiguo y sigue cabiendo en el archivo', () => {
  for (let i = 0; i < MAX_CHECKS + 3; i++) store.addCheck(check({ errors: i, prediction: { verdict: 'bad', zones: ['cpu', 'ram', 'cooling', 'space', 'power', 'slots', 'video'], why: '€'.repeat(MAX_WHY) } }));
  assert.equal(store.getBuild().checks.length, MAX_CHECKS); assert.equal(store.getBuild().checks[0].errors, 3);
  store.setNotes({ purpose: '€'.repeat(2000), reasoning: '€'.repeat(2000), correction: '€'.repeat(2000) });
  assert.doesNotThrow(() => parseBuildFile(exportBuildFile(store.getBuild())));
});
test('Rechaza registros de comprobación mal formados', () => {
  for (const bad of [null, check({ at: 'ayer' }), check({ errors: -1 }), check({ aids: {} }), check({ prediction: { verdict: 'x', zones: [], why: '' } }), check({ prediction: { verdict: 'bad', zones: ['otra'], why: '' } })]) assert.throws(() => validateBuild({ items: [], checks: [bad] }), /registro/);
  assert.throws(() => validateBuild({ items: [], checks: Array(MAX_CHECKS + 1).fill(check()) }), /registro/);
  assert.deepEqual(validateBuild({ items: [] }).checks, []);
});
