// Prueba de encendido y sistema operativo: cada montaje da su síntoma, sin
// revelar la causa, y el sistema cuenta en el precio pero no en la torre.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkBuild, missingMainParts, totalPrice } from '../js/compat.js';
import { COMPONENTS } from '../js/data/catalog.js';
import { exportBuildFile, parseBuildFile } from '../js/build-file.js';
import { CAUSES, SYMPTOMS, powerOn } from '../js/power.js';
import { planBuild } from '../js/scene/placement.js';
import { LOGO_IDS } from '../js/scene/screen.js';

const build = (ids, video = { source: 'motherboard', port: 'HDMI' }) => ({ items: ids.map(compId => ({ compId })), video });
const good = ['case-h5flow', 'mb-b650m-k', 'cpu-7600x', 'cool-212', 'ram-fury16-5600', 'ram-fury16-5600', 'ssd-990pro-1t', 'psu-focus650', 'fan-p12', 'monitor-hdmi', 'os-ubuntu'];
const without = (...ids) => good.filter(id => !ids.includes(id));
const systems = COMPONENTS.filter(c => c.cat === 'os');

test('Un montaje correcto arranca y muestra su sistema operativo', () => {
  for (const os of systems) {
    const r = powerOn(build([...without('os-ubuntu'), os.id]));
    assert.equal(r.id, 'ok', os.name);
    assert.equal(r.steps.at(-1).screen, 'os');
    assert.equal(r.info.os.name, os.name);
    assert.ok(LOGO_IDS.includes(os.specs.logo), 'sin logotipo: ' + os.name);
  }
});

test('Cada avería da su síntoma', () => {
  const symptom = (ids, video) => powerOn(build(ids, video)).id;
  assert.equal(symptom(without('os-ubuntu')), 'noos');
  assert.equal(symptom(without('monitor-hdmi')), 'noscreen');
  assert.equal(symptom(without('cool-212')), 'overheat');
  assert.equal(symptom(good, { source: '', port: '' }), 'noimage');
  assert.equal(symptom([...without('cpu-7600x'), 'cpu-14700k']), 'assembly');
  assert.equal(symptom([...without('psu-focus650'), 'psu-generic400', 'gpu-5090']), 'noimage');
  const old = ['case-h5flow', 'mb-h110m', 'cpu-i3-6100', 'ram-lpx8-3200', 'ssd-mx500-1t', 'psu-focus650', 'monitor-dvi'], dvi = { source: 'motherboard', port: 'DVI-D' };
  assert.equal(symptom([...old, 'os-win11-home'], dvi), 'blocked');
  assert.equal(symptom([...old, 'os-mint'], dvi), 'ok');
});

test('Toda incompatibilidad se nota al encender y ningún síntoma delata la causa', () => {
  const source = readFileSync(new URL('../js/compat.js', import.meta.url), 'utf8');
  const errors = [...source.matchAll(/issue\((?:equiv \? 'warning' : )?'error', '([^']+)'/g)].map(m => m[1]);
  const listed = CAUSES.flatMap(([, titles]) => titles);
  assert.ok(errors.length > 25);
  for (const t of errors) assert.ok(listed.includes(t), 'sin síntoma: ' + t);
  for (const t of listed) assert.ok(source.includes("'" + t + "'"), 'ya no existe: ' + t);
  for (const [id, s] of Object.entries(SYMPTOMS)) {
    assert.ok(s.title && s.text && s.ask && s.steps.length, id);
    if (id !== 'partial') assert.doesNotMatch(s.title + s.text + s.ask, /socket|disipador|DDR|HDMI|vatios|SATA|PCIe|EPS/i, id);
  }
});

test('El sistema operativo suma al precio, se guarda en el archivo y no ocupa sitio en la torre', () => {
  const base = without('os-ubuntu');
  assert.equal(totalPrice(build(good)), totalPrice(build(base)));
  assert.equal(totalPrice(build([...base, 'os-win11-home'])) - totalPrice(build(base)), 145);
  for (const id of ['os-win11-home', 'os-win11-pro']) {
    const full = systems.find(c => c.id === id), oem = systems.find(c => c.id === id + '-oem');
    assert.ok(oem.price < full.price && oem.specs.oem && !full.specs.oem, id);
    const ok = checkBuild(build([...base, oem.id])).issues.find(i => i.title === 'Sistema operativo compatible');
    assert.match(ok.detail, /ligada a esta placa base/);
  }
  assert.equal(planBuild(build(good).items).parts.length, base.length);
  assert.equal(parseBuildFile(exportBuildFile(build(good))).items.at(-1).compId, 'os-ubuntu');
  assert.throws(() => parseBuildFile(JSON.stringify({ format: 'pcsim3d', version: 1, build: build(['os-ubuntu', 'os-mint']) })));
  assert.deepEqual(missingMainParts(build(base)), [], 'es opcional: no impide comprobar');
  assert.equal(checkBuild(build(base)).errors, 0);
});
