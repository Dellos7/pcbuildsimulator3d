// Piezas para equipos de IA local: kits de RAM, conectores de gráfica,
// ventiladores de serie y dos montajes completos de referencia (A1 y A2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BY_ID, COMPONENTS, RAM_KITS, adapterCables, formatPrice, keptCaseFans, shortPower } from '../js/data/catalog.js';
import { checkBuild } from '../js/compat.js';
import { planBuild } from '../js/scene/placement.js';
import * as store from '../js/store.js';

const video = { source: 'gpu', port: 'DisplayPort' };
const issues = ids => checkBuild({ items: ids.map(compId => ({ compId })), video }).issues;
const titles = (ids, level) => issues(ids).filter(i => i.level === level).map(i => i.title);

test('No hay identificadores repetidos y toda gráfica indica VRAM, medidas y consumo', () => {
  assert.equal(new Set(COMPONENTS.map(c => c.id)).size, COMPONENTS.length);
  for (const { cat, name, specs: s } of COMPONENTS) {
    if (cat === 'gpu') assert.ok(s.vramGb && s.lengthMm && s.slots && s.tdp && 'power' in s && s.videoPorts.length, name);
  }
});

test('Todo tiene precio y los estimados se distinguen de los de tienda', () => {
  for (const c of COMPONENTS) assert.ok(Number.isInteger(c.price) && (c.price > 0 || c.specs.stock || c.specs.family === 'Linux'), c.name);
  assert.equal(formatPrice(10000), '10.000 €');
  assert.equal(formatPrice(40, true), '≈ 40 €');
  assert.equal(RAM_KITS.find(k => k.id === 'kit-ddr4-64').priceEst, true);
});

test('Un kit añade sus dos módulos de una vez y se guarda como piezas normales', () => {
  store.clear();
  for (const kit of RAM_KITS) assert.equal(kit.price, BY_ID[kit.specs.kit.compId].price * 2);
  assert.equal(store.add('kit-ddr5-64').ok, true);
  assert.deepEqual(store.getBuild().items.map(i => i.compId), ['ram-veng32-6000', 'ram-veng32-6000']);
  for (let i = 0; i < 5; i++) store.add('ram-veng32-6000');
  assert.equal(store.add('kit-ddr5-64').ok, false, 'no cabe un kit donde solo queda un hueco');
  assert.equal(store.getBuild().items.length, 7);
  store.clear();
});

test('El adaptador a 12VHPWR pide los cables de 8 pines que necesita cada gráfica', () => {
  assert.equal(shortPower(BY_ID['gpu-4070s'].specs.power), '12VHPWR');
  assert.equal(adapterCables(BY_ID['gpu-4070s'].specs.power), 2);
  assert.equal(adapterCables(BY_ID['gpu-4070tis'].specs.power), 2);
  assert.equal(adapterCables(BY_ID['gpu-5090'].specs.power), 4);
  assert.equal(shortPower(BY_ID['gpu-5090'].specs.power), '12VHPWR');
  assert.equal(shortPower(BY_ID['gpu-3090'].specs.power), '2 × 8-pin');
  assert.ok(titles(['psu-rm750e', 'gpu-4070s'], 'ok').includes('La fuente puede alimentar la gráfica'));
  const rest = ['mb-b650-plus', 'cpu-7900', 'psu-cx550'];
  assert.ok(titles([...rest, 'gpu-4070tis'], 'warning').includes('Falta el conector de alimentación de la gráfica'));
  assert.ok(titles([...rest, 'gpu-5090'], 'error').includes('Falta el conector de alimentación de la gráfica'));
});

test('Los ventiladores de serie cuentan y ceden su hueco a los que añade el alumnado', () => {
  const box = BY_ID['case-lancool216'], aio = BY_ID['cool-kraken360'];
  assert.equal(keptCaseFans(box, null, 0).length, 3);
  assert.equal(keptCaseFans(box, aio, 3).length, 1);
  assert.equal(keptCaseFans(box, aio, 4).length, 0);
  assert.equal(keptCaseFans(BY_ID['case-basic'], null, 0).length, 0);
  assert.ok(!titles(['case-lancool216', 'mb-b650-plus', 'cpu-7900'], 'warning').some(t => /ventiladores/.test(t)));
  const plan = planBuild(['case-lancool216', ...Array(6).fill('fan-p12')].map(compId => ({ compId })));
  assert.equal(plan.parts[0].ctx.fans.length, 1);
  assert.ok(plan.parts.every(p => p.ctx.seat !== 'table'));
});

test('Una gráfica puede no caber por grosor o por el radiador, no solo por longitud', () => {
  assert.ok(titles(['case-nr200', 'gpu-5090'], 'error').includes('La tarjeta gráfica es demasiado gruesa'));
  assert.ok(titles(['case-q300l', 'cool-h100i', 'gpu-4070tis'], 'error').includes('La tarjeta gráfica choca con el radiador'));
  assert.ok(!titles(['case-q300l', 'gpu-4070tis'], 'error').some(t => /gráfica (choca|no cabe)/.test(t)));
});

const raid = ['hdd-ironwolf-8t', 'hdd-ironwolf-8t'];
const builds = {
  'A1 económico, LGA1700 DDR4': ['case-4000d', 'mb-b760-plus-d4', 'cpu-14500', 'cool-pa120se', 'ram-lpx16-3200', 'ram-lpx16-3200', 'gpu-3060-12', 'ssd-kc3000-2t', 'psu-a750gl'],
  'A1 ideal, AM5': ['case-lancool216', 'mb-b650-plus', 'cpu-9700x', 'cool-pa120se', 'ram-fury16-5600', 'ram-fury16-5600', 'gpu-4070tis', 'ssd-990pro-2t', 'psu-a750gl'],
  'A2 sin CUDA': ['case-lancool216', 'mb-b650-tomahawk', 'cpu-7900', 'cool-pa120se', 'ram-veng32-6000', 'ram-veng32-6000', 'gpu-7900xt', 'ssd-990pro-2t', ...raid, 'psu-a850gl'],
  'A2 estándar': ['case-lancool216', 'mb-b760-plus', 'cpu-14700', 'cool-kraken360', 'ram-veng32-6000', 'ram-veng32-6000', 'gpu-3090', 'ssd-kc3000-2t', ...raid, 'psu-rm1000x'],
  'A2 tope de gama': ['case-lancool216', 'mb-b650-plus', 'cpu-7900', 'cool-kraken360', 'ram-veng32-6000', 'ram-veng32-6000', 'gpu-5090', 'ssd-990pro-2t', ...raid, 'psu-pp12m-1200'],
  'A2 estación de trabajo': ['case-4000d', 'mb-b760-plus-d4', 'cpu-14500', 'cool-pa120se', 'ram-lpx32-3200', 'ram-lpx32-3200', 'gpu-a5000', 'ssd-kc3000-2t', 'hdd-redplus-2t', 'hdd-redplus-2t', 'psu-a750gl']
};
for (let [name, ids] of Object.entries(builds)) {
  test('Montaje de referencia sin errores ni avisos: ' + name, () => {
    ids = [...ids, 'monitor-dp'];
    assert.deepEqual(issues(ids).filter(i => ['error', 'warning'].includes(i.level)).map(i => i.title + ' — ' + i.detail), []);
    assert.ok(planBuild(ids.map(compId => ({ compId }))).parts.every(p => p.ctx.seat === 'ok'));
  });
}
