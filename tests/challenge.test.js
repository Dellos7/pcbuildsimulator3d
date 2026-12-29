import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHALLENGES } from '../js/data/challenges.js';
import { CHALLENGE_FORMAT, REQUIREMENTS, evaluate, parseChallengeFile, validateChallenge } from '../js/challenge.js';
import { exportBuildFile, parseBuildFile } from '../js/build-file.js';
import { powerOn } from '../js/power.js';

const make = (ids, source, port) => ({ items: ids.split(' ').map(compId => ({ compId })), video: { source, port } });
const clone = v => JSON.parse(JSON.stringify(v));
const swap = (c, from, to) => ({ ...clone(c.start), items: c.start.items.flatMap(i => i.compId === from ? (to ? [{ compId: to }] : []) : [{ ...i }]) });
const by = title => CHALLENGES.find(c => c.title.includes(title));
const missing = (c, b) => evaluate(validateChallenge(c), b).filter(r => !r.ok).map(r => r.text + ' → ' + r.now);

// Una respuesta posible de cada reto. Si cambian los precios y alguna deja de valer, ajusta el reto.
const SOLUTIONS = {
  'para el aula': make('case-basic mb-h610m cpu-12100 ram-lpx8-3200 ram-lpx8-3200 ssd-a400-480 psu-cx550 fan-basic120 monitor-hdmi os-mint', 'motherboard', 'HDMI'),
  'pantalla antigua': make('case-basic mb-a320m cpu-3200g ram-lpx8-3200 ram-lpx8-3200 ssd-a400-480 psu-sp10-450 fan-basic120 monitor-vga os-ubuntu', 'motherboard', 'VGA'),
  'sin arruinarse': make('case-q300l mb-b760m-p cpu-13400f ram-lpx8-3200 ram-lpx8-3200 ssd-sn580-1t gpu-rx6600 psu-cx550 fan-p12 monitor-dp os-ubuntu', 'gpu', 'DisplayPort'),
  'con Wi-Fi': make('case-nr200 mb-b760i cpu-12100 ram-crucial8-5600 ram-crucial8-5600 ssd-sn580-500 psu-v850sfx fan-p12 monitor-hdmi os-debian', 'motherboard', 'HDMI'),
  'artificial': make('case-lancool216 mb-b760m-p cpu-12400 ram-lpx32-3200 ram-lpx32-3200 ssd-kc3000-2t gpu-3090 psu-a1000g monitor-hdmi os-ubuntu', 'gpu', 'HDMI'),
  'no imagen': swap(by('no imagen'), 'cpu-13400f', 'cpu-14400'),
  'más trabaja': swap(by('más trabaja'), 'psu-sp10-450', 'psu-a750gl'),
  'Windows': swap(by('Windows'), 'os-win11-home-oem', 'os-mint'),
  'no entran': (() => { const b = swap(by('no entran'), 'cool-nhd15', 'cool-pa120se'); b.items = b.items.filter(i => i.compId !== 'ram-lpx16-3200').concat([{ compId: 'ram-crucial8-5600' }, { compId: 'ram-crucial8-5600' }]); return b; })()
};

test('Todos los retos incluidos son válidos y tienen solución', () => {
  assert.equal(Object.keys(SOLUTIONS).length, CHALLENGES.length);
  assert.equal(new Set(CHALLENGES.map(c => c.title)).size, CHALLENGES.length);
  for (const [title, build] of Object.entries(SOLUTIONS)) assert.deepEqual(missing(by(title), build), [], title);
});

test('Una avería lo es de verdad y una lista vacía no resuelve nada', () => {
  for (const c of CHALLENGES) {
    if (c.start) assert.ok(powerOn(c.start).id !== 'ok' && missing(c, c.start).length, c.title);
    assert.ok(missing(c, { items: [], video: { source: '', port: '' } }).length, c.title);
  }
});

test('El ejemplo del archivo se puede leer y resolver', () => {
  const c = parseChallengeFile(readFileSync(new URL('../docs/example-challenge.json', import.meta.url), 'utf8'));
  assert.deepEqual(missing(c, make('case-pop-air mb-b760m-p cpu-14400 cool-freezer36 ram-lpx16-3200 ram-lpx16-3200 ssd-kc3000-2t gpu-gone psu-focus650 fan-p12 monitor-hdmi os-ubuntu'.replace('gpu-gone', 'gpu-arc750'), 'gpu', 'HDMI')), []);
});

test('Cada tipo de requisito distingue cuándo se cumple', () => {
  const start = make('cpu-7600 fan-p12 os-ubuntu', '', ''), build = make('cpu-7600 fan-p12 fan-p12-argb ram-lpx8-3200 ram-lpx8-3200', '', '');
  const cases = [
    [{ type: 'budget', max: 1000 }, true], [{ type: 'budget', max: 10 }, false],
    [{ type: 'spend', max: 200 }, true], [{ type: 'spend', max: 20 }, false],
    [{ type: 'changes', max: 3 }, true], [{ type: 'changes', max: 2 }, false],
    [{ type: 'count', cat: 'fan', min: 2, max: 2 }, true], [{ type: 'count', cat: 'fan', max: 1 }, false],
    [{ type: 'total', of: 'ram', min: 16 }, true], [{ type: 'total', of: 'ram', max: 8 }, false],
    [{ type: 'spec', cat: 'cpu', key: 'igpu', op: 'has' }, true], [{ type: 'spec', cat: 'cpu', key: 'memTypes', op: 'is', value: 'DDR4' }, false],
    [{ type: 'spec', cat: 'cpu', key: 'socket', op: 'not', value: 'AM4' }, true], [{ type: 'spec', cat: 'cpu', key: 'tdp', op: 'max', value: 64 }, false],
    [{ type: 'spec', cat: 'fan', key: 'rgb', op: 'is', value: true }, true], [{ type: 'spec', cat: 'fan', key: 'rgb', op: 'is', value: true, all: true }, false],
    [{ type: 'spec', cat: 'gpu', key: 'vramGb', op: 'min', value: 8 }, false],
    [{ type: 'use', id: 'cpu-7600' }, true], [{ type: 'avoid', id: 'cpu-7600' }, false],
    [{ type: 'warnings', max: 20 }, true], [{ type: 'boots' }, false]
  ];
  for (const [r, ok] of cases) {
    const c = validateChallenge({ title: 'x', brief: 'y', start, requirements: [r] }), got = evaluate(c, build).at(-1);
    assert.equal(got.ok, ok, JSON.stringify(r));
    assert.doesNotMatch(got.text + got.now, /undefined|NaN|null|false/);
  }
  assert.deepEqual(Object.keys(REQUIREMENTS).filter(t => t !== 'compatible' && !cases.some(([r]) => r.type === t)), []);
});

test('Los errores del archivo se explican todos a la vez', () => {
  const file = c => JSON.stringify({ format: CHALLENGE_FORMAT, version: 1, challenge: c });
  assert.throws(() => parseChallengeFile(file({ title: '', brief: 'x', solution: [], requirements: [
    { type: 'use', id: 'no-existe' }, { type: 'spec', cat: 'gpu', key: 'vram', op: 'min', value: 8 }, { type: 'spec', cat: 'gpu', key: 'vramGb', op: 'min', value: 999 }, { type: 'changes', max: 1 }
  ] })), e => ['solution', '«title»', 'Requisito 1', 'Requisito 2', 'Requisito 3', 'Requisito 4'].every(t => e.message.includes(t)));
  for (const bad of ['', '[]', 'null', '{"format":"pcsim3d","version":1}', file(null), file({ title: 'x', brief: 'y' }), file({ title: 'x', brief: 'y', start: { items: [] }, requirements: [] })]) assert.throws(() => parseChallengeFile(bad));
  assert.throws(() => parseBuildFile(file({})), /Retos/);
});

test('La compatibilidad se exige siempre y el reto viaja con la entrega', () => {
  const c = validateChallenge({ title: 'x', brief: 'y', student: 'Equipo 1', requirements: [] });
  assert.deepEqual(c.requirements, [{ type: 'compatible' }]);
  const build = parseBuildFile(exportBuildFile({ ...make('cpu-7600', '', ''), challenge: c }));
  assert.deepEqual(build.challenge, c);
  assert.equal('challenge' in parseBuildFile(exportBuildFile(make('cpu-7600', '', ''))), false);
});
