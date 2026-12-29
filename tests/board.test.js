// «Conoce tu placa»: que las partes señaladas sean las que hay dibujadas y que
// la prueba cuente bien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPONENTS, SPEC_FIELDS } from '../js/data/catalog.js';
import { BOARD_PARTS } from '../js/data/board-parts.js';
import { ROUND, TRIES, answerQuiz, closed, newQuiz, partsOn, quizResult } from '../js/board-quiz.js';
import { planBuild } from '../js/scene/placement.js';

// Las texturas se dibujan en un canvas; aquí sólo interesa la geometría.
const ctx2d = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {}, width: 10, data: new Uint8ClampedArray(4 * 512 * 512) }), set: (t, k, v) => (t[k] = v, true) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const { boardZones, createPart } = await import('../js/scene/parts.js');

const boards = COMPONENTS.filter(c => c.cat === 'motherboard').map(comp => {
  const { L, parts: [{ ctx }] } = planBuild([{ compId: comp.id }]);
  return { comp, s: comp.specs, zones: boardZones(createPart(comp, L, ctx)).zones };
});

test('Los textos de cada parte están completos y citan datos que existen', () => {
  assert.equal(new Set(BOARD_PARTS.map(p => p.id)).size, BOARD_PARTS.length);
  for (const p of BOARD_PARTS) {
    assert.ok(p.name && p.what && p.plug && p.tip && p.find, p.id);
    for (const key of p.specs || []) assert.ok(SPEC_FIELDS.motherboard.some(f => f[0] === key), p.id + ': ' + key);
  }
});

test('Cada placa señala lo que dice su ficha, y todo lo señalado tiene explicación', () => {
  for (const { comp, s, zones } of boards) {
    const count = id => zones.filter(z => z.id === id).length;
    for (const z of zones) assert.ok(BOARD_PARTS.some(p => p.id === z.id), comp.name + ': ' + z.id);
    for (const p of BOARD_PARTS) if (!['m2', 'pcieShort'].includes(p.id)) assert.ok(count(p.id), comp.name + ': falta ' + p.id);
    assert.equal(count('pcieLong'), s.pcieSlots.filter(x => x.size === 16).length, comp.name);
    assert.equal(count('pcieShort'), s.pcieSlots.filter(x => x.size < 16).length, comp.name);
    assert.equal(count('m2'), s.formFactor === 'MiniITX' ? 1 : s.m2Slots, comp.name);      // en Mini-ITX van apilados
    for (const id of ['socket', 'ram', 'chipset', 'sata', 'atx', 'eps', 'battery', 'io']) assert.equal(count(id), 1, comp.name + ': ' + id);
  }
});

test('Se puede pinchar en todas las partes: ninguna se sale ni queda tapada', () => {
  for (const { comp, zones } of boards) for (const z of zones) {
    const x = z.left + z.width / 2, y = z.top + z.height / 2, area = z.width * z.height;
    assert.ok(z.left >= 0 && z.top >= 0 && z.left + z.width <= 1 && z.top + z.height <= 1, comp.name + ': ' + z.id);
    const over = zones.find(o => o.id !== z.id && o.width * o.height < area && x > o.left && x < o.left + o.width && y > o.top && y < o.top + o.height);
    assert.equal(over?.id, undefined, comp.name + ': ' + z.id + ' tapada');
  }
});

test('Los puertos quedan a la izquierda y la memoria a la derecha del zócalo, como en las fotos', () => {
  for (const { comp, zones } of boards) {
    const at = id => zones.find(z => z.id === id).left;
    assert.ok(at('io') < at('socket') && at('socket') < at('ram') && at('ram') < at('atx'), comp.name);
  }
});

test('Las partes de detalle sólo salen si se piden, y los números son seguidos', () => {
  const { zones } = boards[0], main = partsOn(zones), all = partsOn(zones, true);
  assert.ok(main.length < all.length && main.every(p => !p.extra));
  assert.deepEqual(all.map(p => p.n), all.map((_, i) => i + 1));
});

test('Una ronda no repite partes y cada pregunta lleva la respuesta entre sus opciones', () => {
  for (const { zones } of boards) {
    const parts = partsOn(zones), { questions } = newQuiz(parts);
    assert.equal(questions.length, ROUND);
    assert.equal(new Set(questions.map(q => q.id)).size, ROUND);
    for (const q of questions.filter(q => q.kind === 'name')) {
      assert.equal(new Set(q.options).size, 4);
      assert.ok(q.options.includes(q.id) && q.options.every(id => parts.some(p => p.id === id)));
    }
  }
});

test('Se puede fallar y corregir; tras los intentos se enseña la respuesta y queda para repasar', () => {
  const quiz = newQuiz(partsOn(boards[0].zones)), [a, b, c] = quiz.questions;
  const others = q => quiz.questions.filter(o => o !== q).map(o => o.id);
  answerQuiz(quiz, a.id);
  assert.ok(a.solved && closed(a));
  quiz.at = 1;
  answerQuiz(quiz, others(b)[0]);
  answerQuiz(quiz, others(b)[0]);                       // repetir el mismo fallo no cuenta
  assert.ok(!closed(b));
  answerQuiz(quiz, b.id);
  assert.ok(b.solved);
  quiz.at = 2;
  for (const id of others(c).slice(0, TRIES)) answerQuiz(quiz, id);
  answerQuiz(quiz, c.id);                               // ya se ha enseñado: no puntúa
  assert.ok(closed(c) && !c.solved);
  const { first, total, review } = quizResult(quiz);
  assert.equal(first, 1);
  assert.equal(total, ROUND);
  assert.ok(!review.includes(a.id) && review.includes(b.id) && review.includes(c.id));
});
