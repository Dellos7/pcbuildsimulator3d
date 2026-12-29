// Revisa un archivo de reto y, si se da una solución, comprueba que lo resuelve.
//   node tools/check-challenge.js reto.json [solucion.json]
// La solución es un montaje exportado desde la aplicación, o un archivo con
// { "items": [{ "compId": "…" }], "video": { "source": "…", "port": "…" } }
import { readFileSync } from 'node:fs';
import { parseChallengeFile, evaluate, describe } from '../js/challenge.js';
import { validateBuild } from '../js/build-file.js';
import { powerOn } from '../js/power.js';
import { checkBuild, totalPrice } from '../js/compat.js';

const [file, solutionFile] = process.argv.slice(2);
if (!file) { console.error('Uso: node tools/check-challenge.js reto.json [solucion.json]'); process.exit(2); }
try {
  const challenge = parseChallengeFile(readFileSync(file, 'utf8'));
  console.log('✔ Formato correcto: ' + challenge.title);
  challenge.requirements.forEach(r => console.log('  · ' + describe(r)));
  if (challenge.start) {
    console.log('  Equipo de partida: «' + powerOn(challenge.start).title + '»');
    checkBuild(challenge.start).issues.filter(i => i.level === 'error').forEach(i => console.log('    ' + i.title));
    if (evaluate(challenge, challenge.start).every(r => r.ok)) throw new Error('El equipo de partida ya cumple todo: no hay nada que resolver.');
  }
  if (!solutionFile) console.log('⚠ Sin solución no se puede asegurar que el reto tenga respuesta.');
  else {
    const data = JSON.parse(readFileSync(solutionFile, 'utf8')), { items, video } = validateBuild(data.build || data);
    const results = evaluate(challenge, { items, video });
    console.log('Solución (' + totalPrice({ items }) + ' €):');
    results.forEach(r => console.log('  ' + (r.ok ? '✔ ' : '✖ ') + r.text + ' → ' + r.now));
    if (!results.every(r => r.ok)) {
      checkBuild({ items, video }).issues.filter(i => ['error', 'warning'].includes(i.level)).forEach(i => console.log('    ' + i.title + ': ' + i.detail));
      throw new Error('La solución no cumple todos los requisitos.');
    }
    console.log('✔ El reto se puede resolver.');
  }
} catch (error) { console.error('✖ ' + error.message); process.exit(1); }
