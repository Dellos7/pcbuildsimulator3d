import test from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGES } from '../js/data/challenges.js';
import { COMPONENTS } from '../js/data/catalog.js';
import { validateChallenge } from '../js/challenge.js';
import { budgetLines, createReport } from '../js/report/report.js';
import { printable, reportToPdf, textWidth, wrap } from '../js/report/pdf.js';
import { reportToOdt, zip } from '../js/report/odt.js';

const notes = { purpose: 'Uso <b> & "comillas"\nOtra línea', reasoning: '', correction: '' };
const challenge = validateChallenge(CHALLENGES.find(c => c.start));
const build = { items: ['psu-cx550', 'ram-lpx8-3200', 'ram-lpx8-3200', 'cpu-12100'].map(compId => ({ compId })), video: {}, notes, challenge };
const latin = bytes => Buffer.from(bytes).toString('latin1');
const image = { binary: '\xff\xd8\xff\xd9', width: 20, height: 9 };
const amount = text => Number(text.replace(/[^\d,]/g, '').replace(',', '.'));

test('El presupuesto agrupa piezas iguales y las cuentas cuadran', () => {
  assert.deepEqual(budgetLines(build).map(l => [l.comp.id, l.qty]), [['cpu-12100', 1], ['ram-lpx8-3200', 2], ['psu-cx550', 1]]);
  const r = createReport(build, { labour: '30.5', vat: true });
  const sum = r.lines.reduce((n, l) => n + amount(l.amount), 0);
  assert.equal(sum.toFixed(2), amount(r.total).toFixed(2));
  assert.equal(r.subtotals.reduce((n, [, v]) => n + amount(v), 0).toFixed(2), amount(r.total).toFixed(2));
  assert.deepEqual(createReport(build, { labour: -5 }).subtotals, []);
  assert.equal(createReport(build, { labour: 'x' }).lines.length, 3);
});

test('El informe no desvela nada que no se haya comprobado', () => {
  const all = { specs: true, notes: true, challenge: true };
  const hidden = createReport(build, all), shown = createReport(build, { ...all, check: { errors: 2, warnings: 0 } });
  assert.equal(hidden.tiles.at(-1)[1], 'Sin comprobar');
  assert.ok(hidden.sections[0].blocks.at(-1).pairs.every(([, v]) => v === 'Sin comprobar'));
  assert.equal(shown.tiles.at(-1)[1], 'Con errores');
  assert.deepEqual(hidden.sections.map(s => s.title), ['El encargo', 'Decisiones', 'Características de las piezas']);
  assert.deepEqual(createReport(build).sections, []);
});

test('Todo el catálogo se puede escribir en los dos formatos', () => {
  const everything = createReport({ items: COMPONENTS.map(c => ({ compId: c.id })), notes }, { title: 'Prueba (1) \\ ñ', specs: true, notes: true, vat: true });
  assert.doesNotMatch(JSON.stringify(everything), /undefined|NaN|\[object/);
  const pdf = latin(reportToPdf(everything, image));
  // Cada objeto del PDF empieza donde dice la tabla del final.
  const xref = Number(pdf.match(/startxref\n(\d+)/)[1]);
  pdf.slice(xref).split('\n').filter(l => / 00000 n/.test(l)).forEach((l, i) => assert.ok(pdf.startsWith((i + 1) + ' 0 obj', Number(l.slice(0, 10)))));
  assert.ok(Number(pdf.match(/\/Count (\d+)/)[1]) > 10);
  const odt = Buffer.from(reportToOdt(everything, image)).toString('utf8');
  for (const c of COMPONENTS) assert.ok(odt.includes(c.name.replace(/&/g, '&amp;').replace(/"/g, '&quot;')), c.name);
  assert.ok(odt.includes('Uso &lt;b&gt; &amp; &quot;comillas&quot;</text:p>'));
});

test('Sin imagen, los documentos no la mencionan', () => {
  const r = createReport(build);
  assert.doesNotMatch(latin(reportToPdf(r, null)), /Im1|undefined/);
  assert.doesNotMatch(latin(reportToOdt(r, null)), /montaje\.jpg|undefined/);
});

test('El autor y la fecha van en las propiedades de los dos archivos', () => {
  const r = createReport(build, { author: ' Ana <Núñez> & Co ' }, new Date(2026, 11, 30, 9, 5, 7));
  const odt = Buffer.from(reportToOdt(r, null)).toString('utf8'), pdf = latin(reportToPdf(r, null));
  const name = 'Ana &lt;Núñez&gt; &amp; Co';
  for (const tag of ['meta:initial-creator', 'dc:creator']) assert.ok(odt.includes('<' + tag + '>' + name + '</' + tag + '>'), tag);
  assert.ok(odt.includes('meta:name="Preparado por" meta:value-type="string">' + name + '<'));
  assert.ok(odt.includes('<meta:creation-date>2026-12-30T09:05:07<') && odt.includes('>2026-12-30 09:05:07<'));
  const author = pdf.match(/\/Author <FEFF([0-9a-f]+)>/)[1];
  assert.equal(author.match(/.{4}/g).map(u => String.fromCharCode(parseInt(u, 16))).join(''), 'Ana <Núñez> & Co');
  assert.ok(pdf.includes('/CreationDate (D:20261230090507)'));
  assert.doesNotMatch(latin(reportToPdf(createReport(build), null)) + latin(reportToOdt(createReport(build), null)), /\/Author|initial-creator|undefined/);
});

test('El .odt empieza por su tipo, sin comprimir, como exige el formato', () => {
  assert.equal(latin(reportToOdt(createReport(build), image)).slice(30, 77), 'mimetypeapplication/vnd.oasis.opendocument.text');
  assert.equal(Buffer.from(zip([['a', new TextEncoder().encode('123456789')]])).readUInt32LE(14), 0xCBF43926);
});

test('El PDF parte las líneas sin salirse y quita lo que no puede dibujar', () => {
  const lines = wrap('Una frase normal y ' + 'larguísima'.repeat(20) + '\nfin', 'F1', 10, 120);
  assert.ok(lines.every(l => textWidth(l, 'F1', 10) <= 120));
  assert.equal(lines.at(-1), 'fin');
  assert.equal(printable('≈ 5 € 😀ő'), 'aprox. 5 € o');
});
