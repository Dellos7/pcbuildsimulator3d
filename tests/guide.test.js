import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, COMPONENTS, SPEC_FIELDS } from '../js/data/catalog.js';
import { LESSONS, USES } from '../js/data/lessons.js';
import { checkBuild, MAIN_PARTS } from '../js/compat.js';
import { PAGES, answer, compareRows, firstTries, newState, pagesOf, pending, readState } from '../js/guide.js';

const make = (ids, video = { source: '', port: '' }) => ({ items: ids.map(compId => ({ compId })), video });
const by = id => LESSONS.find(l => l.id === id);
const right = l => l.ask.options.findIndex(o => o[2]);

test('Cada paso está completo y sus datos existen en las fichas', () => {
  assert.equal(new Set(LESSONS.map(l => l.id)).size, LESSONS.length);
  for (const l of LESSONS) {
    assert.ok(l.icon && l.name && l.why.length && l.task, l.id);
    if (l.ask) {
      assert.equal(l.ask.options.filter(o => o[2]).length, 1, l.id + ': una sola respuesta correcta');
      assert.ok(l.ask.options.every(o => o[0] && o[1]), l.id + ': cada respuesta lleva su comentario');
    }
    if (l.byUse) assert.deepEqual(Object.keys(l.byUse).sort(), USES.map(u => u.id).sort(), l.id);
    if (l.cat) assert.ok(CATEGORIES.some(c => c.id === l.cat), l.id);
    for (const [key, text] of l.look || []) {
      assert.ok(text && SPEC_FIELDS[l.cat].some(f => f[0] === key), l.id + ': ' + key);
      assert.ok(COMPONENTS.some(c => c.cat === l.cat && c.specs[key] !== undefined), l.id + ': ninguna ficha muestra ' + key);
    }
    if (l.compare) assert.ok(l.think, l.id);
  }
});

test('La respuesta correcta no está siempre en el mismo sitio', () => {
  const places = LESSONS.filter(l => l.ask).map(right);
  for (const n of [0, 1, 2]) assert.ok(places.filter(p => p === n).length >= 2);
});

test('Las piezas principales son obligatorias y la guía no delata las demás', () => {
  for (const { cat } of MAIN_PARTS) assert.ok(LESSONS.some(l => l.cat === cat && !l.optional), cat);
  for (const id of ['cooler', 'gpu']) assert.equal(by(id).optional, true);
});

test('Las tablas de comparación se pueden dibujar con cualquier pieza', () => {
  for (const l of LESSONS) {
    for (const { cells } of compareRows(l, make([]))) assert.ok(cells.every(c => c.owner && c.label && c.value));
    if (!l.cat) continue;
    for (const c of COMPONENTS.filter(x => x.cat === l.cat)) for (const { cells } of compareRows(l, make([c.id]))) {
      for (const cell of cells) assert.doesNotMatch(cell.value, /undefined|null|NaN|\[object/, c.id + ' · ' + cell.label);
    }
  }
});

test('Comparar pone los datos juntos sin decir si coinciden', () => {
  const [socket] = compareRows(by('motherboard'), make(['cpu-7600', 'mb-h610m']));
  assert.deepEqual(socket.cells.map(c => c.value), ['AM5', 'LGA1700']);
  assert.deepEqual(Object.keys(socket.cells[0]).sort(), ['label', 'owner', 'value']);
});

test('Una pieza incompatible no bloquea la guía hasta comprobar', () => {
  const build = make(['cpu-7600', 'mb-h610m']), state = newState(), l = by('motherboard');
  assert.ok(checkBuild(build).errors > 0);
  answer(state, l, right(l));
  assert.deepEqual(pending(l, build, state), []);
});

test('Los pasos piden hacer algo, salvo los opcionales', () => {
  const state = newState(), empty = make([]);
  assert.equal(pending(by('use'), empty, state).length, 2);
  assert.deepEqual(pending(by('cpu'), empty, state), ['acierta la pregunta', 'monta la pieza']);
  assert.deepEqual(pending(by('gpu'), empty, state), ['acierta la pregunta']);
  const monitor = COMPONENTS.find(c => c.cat === 'monitor').id;
  answer(state, by('monitor'), right(by('monitor')));
  assert.equal(pending(by('monitor'), make([monitor]), state).length, 1);
  assert.equal(pending(by('monitor'), make([monitor], { source: 'motherboard', port: 'VGA' }), state).length, 0);
  assert.equal(pending(by('final'), empty, state).length, 2);
  state.check = 'bad'; state.powered = true;
  assert.deepEqual(pending(by('final'), empty, state), ['corrige las incompatibilidades', 'vuelve a comprobar']);
  state.check = 'mid';
  assert.equal(pending(by('final'), empty, state).length, 0);
});

test('Se puede repetir la respuesta y sólo cuenta el acierto a la primera', () => {
  const state = newState(), cpu = by('cpu'), ram = by('ram');
  answer(state, cpu, (right(cpu) + 1) % 3); answer(state, cpu, right(cpu));
  answer(state, ram, right(ram)); answer(state, ram, (right(ram) + 1) % 3);
  assert.deepEqual(state.answers.cpu, { tries: 2, last: right(cpu), ok: true });
  assert.equal(state.answers.ram.ok, true);
  assert.equal(firstTries(state), 1);
});

test('El avance se recupera y lo inválido se descarta', () => {
  const state = { ...newState(), step: 3, max: 5, page: 'compare', use: 'games' };
  answer(state, by('cpu'), right(by('cpu')));
  assert.deepEqual(readState(JSON.stringify(state)), state);
  for (const bad of [null, '', '{', '[]', '7', '{"step":99,"max":-1,"page":"x","use":"x","answers":{"cpu":{"tries":1,"last":9}}}']) {
    assert.deepEqual(readState(bad), newState());
  }
  assert.equal(readState('{"step":4,"max":2}').step, 2);
  for (const l of LESSONS) assert.ok(pagesOf(l).every(p => PAGES[p]));
});
