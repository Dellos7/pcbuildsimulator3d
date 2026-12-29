// Formato y evaluación de los retos, sin nada de pantalla para poder probarlos.
// Los retos incluidos (js/data/challenges.js) y los archivos personalizados usan el
// mismo formato. Está explicado en docs/crear-retos.md: si cambias uno, cambia el otro.
import { BY_ID, CAT, COMPONENTS, SPEC_FIELDS } from './data/catalog.js';
import { checkBuild, totalPrice } from './compat.js';
import { powerOn } from './power.js';
import { MAX_FILE_BYTES, validateBuild } from './build-file.js';

export const CHALLENGE_FORMAT = 'pcsim3d-reto';
export const LEVELS = { 1: 'Fácil', 2: 'Medio', 3: 'Difícil' };
const MAX = { title: 80, student: 60, code: 40, brief: 1500, text: 200, requirements: 12 };

const comps = build => build.items.map(i => BY_ID[i.compId]);
const of = (build, cat) => comps(build).filter(c => c.cat === cat);
const euros = n => n.toLocaleString('es-ES') + ' €';
const catName = cat => CAT[cat].name;
const gb = n => n >= 1000 ? (n / 1000).toLocaleString('es-ES') + ' TB' : n + ' GB';
const field = (cat, key) => SPEC_FIELDS[cat].find(f => f[0] === key);
const isList = (cat, key) => COMPONENTS.some(c => c.cat === cat && Array.isArray(c.specs[key]));
const show = (cat, key, value) => {
  try { return String(field(cat, key)[2](isList(cat, key) ? [value] : value)); } catch { return String(value); }
};
const equal = (a, b) => Array.isArray(a) ? a.includes(b) : a === b;
const OPS = {
  min: { word: 'como mínimo ', test: (a, b) => typeof a === 'number' && a >= b },
  max: { word: 'como máximo ', test: (a, b) => typeof a === 'number' && a <= b },
  is: { word: '', test: equal },
  not: { word: 'que no sea ', test: (a, b) => a != null && !equal(a, b) },
  has: { word: 'sí', test: a => !!a }
};
const TOTALS = {
  ram: { cat: 'ram', name: 'Memoria RAM total', sum: c => c.specs.moduleGb },
  storage: { cat: 'storage', name: 'Almacenamiento total', sum: c => c.specs.capacityGb }
};
const totalOf = (r, build) => of(build, TOTALS[r.of].cat).reduce((n, c) => n + TOTALS[r.of].sum(c), 0);

/** Piezas que sobran y que faltan respecto al equipo de partida. */
function difference(challenge, build) {
  const left = challenge.start.items.map(i => i.compId), added = [];
  for (const { compId } of build.items) {
    const n = left.indexOf(compId);
    if (n < 0) added.push(compId); else left.splice(n, 1);
  }
  return { removed: left, added };
}

const isPrice = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isCount = v => Number.isInteger(v) && v >= 0 && v <= 20;
const knownCat = r => typeof r.cat === 'string' && Object.hasOwn(CAT, r.cat) ? '' : '«cat» debe ser una categoría: ' + Object.keys(CAT).join(', ') + '.';
const knownId = r => typeof r.id === 'string' && Object.hasOwn(BY_ID, r.id) ? '' : 'no existe la pieza «' + r.id + '» en el catálogo.';

/** Tipos de requisito. check devuelve un mensaje si está mal escrito; run, si se cumple y qué hay ahora. */
export const REQUIREMENTS = {
  compatible: { keys: [], check: () => '', text: () => 'Todas las piezas son compatibles',
    run: (r, b) => { const n = checkBuild(b).errors; return [!n, n + (n === 1 ? ' incompatibilidad' : ' incompatibilidades')]; } },
  warnings: { keys: ['max'], check: r => isCount(r.max) ? '' : '«max» debe ser un número entero.',
    text: r => r.max ? 'Como máximo, ' + r.max + (r.max === 1 ? ' aviso' : ' avisos') + ' al comprobar' : 'Ningún aviso al comprobar',
    run: (r, b) => { const n = checkBuild(b).warnings; return [n <= r.max, n + (n === 1 ? ' aviso' : ' avisos')]; } },
  boots: { keys: [], check: () => '', text: () => 'El equipo enciende y carga el sistema operativo',
    run: (r, b) => { const s = powerOn(b); return [s.id === 'ok', s.title]; } },
  budget: { keys: ['max'], check: r => isPrice(r.max) ? '' : '«max» debe ser un precio en euros.',
    text: r => 'Precio total: ' + euros(r.max) + ' como máximo',
    run: (r, b) => { const n = totalPrice(b); return [n <= r.max, euros(n)]; } },
  spend: { keys: ['max'], repair: true, check: r => isPrice(r.max) ? '' : '«max» debe ser un precio en euros.',
    text: r => 'Gasto en piezas nuevas: ' + euros(r.max) + ' como máximo',
    run: (r, b, c) => { const n = difference(c, b).added.reduce((s, id) => s + BY_ID[id].price, 0); return [n <= r.max, euros(n)]; } },
  changes: { keys: ['max'], repair: true, check: r => isCount(r.max) ? '' : '«max» debe ser un número entero.',
    text: r => r.max ? 'Cambia, añade o quita como máximo ' + r.max + (r.max === 1 ? ' pieza' : ' piezas') : 'No cambies ninguna pieza',
    run: (r, b, c) => { const d = difference(c, b), n = Math.max(d.removed.length, d.added.length); return [n <= r.max, n + (n === 1 ? ' cambio' : ' cambios')]; } },
  count: { keys: ['cat', 'min', 'max'],
    check: r => knownCat(r) || (r.min === undefined && r.max === undefined ? 'indica «min», «max» o los dos.'
      : [r.min, r.max].some(v => v !== undefined && !isCount(v)) ? '«min» y «max» deben ser números enteros.'
      : (r.min ?? 0) > Math.min(r.max ?? Infinity, CAT[r.cat].max) ? '«min» es mayor de lo posible.' : ''),
    text: r => catName(r.cat) + ': ' + (r.max === 0 ? 'sin ninguna' : r.min === r.max ? r.min + ' exactamente'
      : [r.min !== undefined && r.min + ' como mínimo', r.max !== undefined && r.max + ' como máximo'].filter(Boolean).join(' y ')),
    run: (r, b) => { const n = of(b, r.cat).length; return [n >= (r.min ?? 0) && n <= (r.max ?? Infinity), String(n)]; } },
  total: { keys: ['of', 'min', 'max'],
    check: r => !Object.hasOwn(TOTALS, r.of) ? '«of» debe ser "ram" o "storage".'
      : r.min === undefined && r.max === undefined || [r.min, r.max].some(v => v !== undefined && !isPrice(v)) ? '«min» y «max» deben ser GB, y hace falta al menos uno.' : '',
    text: r => TOTALS[r.of].name + ': ' + [r.min !== undefined && gb(r.min) + ' como mínimo', r.max !== undefined && gb(r.max) + ' como máximo'].filter(Boolean).join(' y '),
    run: (r, b) => { const n = totalOf(r, b); return [n >= (r.min ?? 0) && n <= (r.max ?? Infinity), gb(n)]; } },
  spec: { keys: ['cat', 'key', 'op', 'value', 'all'],
    check: r => knownCat(r) || (!field(r.cat, r.key) ? 'la ficha de «' + catName(r.cat) + '» no tiene el dato «' + r.key + '». Tiene: ' + SPEC_FIELDS[r.cat].map(f => f[0]).join(', ') + '.'
      : !Object.hasOwn(OPS, r.op) ? '«op» debe ser ' + Object.keys(OPS).join(', ') + '.'
      : r.op === 'has' ? '' : !['string', 'number', 'boolean'].includes(typeof r.value) ? 'falta «value».'
      : !COMPONENTS.some(c => c.cat === r.cat && OPS[r.op].test(c.specs[r.key], r.value)) ? 'ninguna pieza del catálogo cumple «' + r.key + ' ' + r.op + ' ' + r.value + '».' : ''),
    text: r => catName(r.cat) + (r.all ? ' (todas las piezas)' : '') + ' · ' + field(r.cat, r.key)[1] + ': ' + OPS[r.op].word + (r.op === 'has' ? '' : show(r.cat, r.key, r.value)),
    run: (r, b) => {
      const list = of(b, r.cat), ok = c => OPS[r.op].test(c.specs[r.key], r.value);
      const now = [...new Set(list.map(c => c.specs[r.key] === undefined ? 'no lo indica' : String(field(r.cat, r.key)[2](c.specs[r.key]))))];
      return [list.length > 0 && (r.all ? list.every(ok) : list.some(ok)), now.join(' y ') || 'sin montar'];
    } },
  use: { keys: ['id'], check: knownId, text: r => 'Usa esta pieza: ' + BY_ID[r.id].name,
    run: (r, b) => { const ok = b.items.some(i => i.compId === r.id); return [ok, ok ? 'montada' : 'sin montar']; } },
  avoid: { keys: ['id'], check: knownId, text: r => 'No uses esta pieza: ' + BY_ID[r.id].name,
    run: (r, b) => { const ok = !b.items.some(i => i.compId === r.id); return [ok, ok ? 'no está' : 'montada']; } }
};

const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Valida un reto y lo devuelve limpio. Junta todos los fallos en un solo mensaje, uno por línea. */
export function validateChallenge(data) {
  if (!record(data)) throw new Error('El reto debe ser un objeto.');
  const bad = [], out = {};
  const extra = Object.keys(data).filter(k => !['code', 'title', 'student', 'level', 'brief', 'start', 'requirements'].includes(k));
  if (extra.length) bad.push('Sobran estos campos: ' + extra.join(', ') + '. La solución no debe ir en el archivo del reto.');
  for (const key of ['title', 'brief', 'student', 'code']) {
    const v = data[key], needed = key === 'title' || key === 'brief';
    if (v === undefined && !needed) continue;
    if (typeof v !== 'string' || !v.trim() || v.length > MAX[key]) bad.push('«' + key + '» debe ser un texto de 1 a ' + MAX[key] + ' caracteres.');
    else out[key] = v.trim();
  }
  if (data.level !== undefined) { if (Object.hasOwn(LEVELS, data.level)) out.level = Number(data.level); else bad.push('«level» debe ser 1, 2 o 3.'); }
  if (data.start !== undefined) {
    try {
      const { items, video } = validateBuild({ items: data.start?.items, video: data.start?.video });
      if (!items.length) throw new Error('No tiene piezas. En un reto de montaje desde cero, no pongas «start».');
      out.start = { items, video };
    } catch (e) { bad.push('«start»: ' + e.message); }
  }
  if (!Array.isArray(data.requirements) || data.requirements.length > MAX.requirements) bad.push('«requirements» debe ser una lista de hasta ' + MAX.requirements + ' requisitos.');
  else {
    out.requirements = [];
    data.requirements.forEach((r, i) => {
      const where = 'Requisito ' + (i + 1) + ': ';
      if (!record(r) || !Object.hasOwn(REQUIREMENTS, r.type)) return bad.push(where + '«type» debe ser ' + Object.keys(REQUIREMENTS).join(', ') + '.');
      const type = REQUIREMENTS[r.type], other = Object.keys(r).filter(k => !['type', 'text', ...type.keys].includes(k));
      if (other.length) return bad.push(where + 'sobran estos campos: ' + other.join(', ') + '.');
      if (type.repair && data.start === undefined) return bad.push(where + '«' + r.type + '» sólo sirve si hay un equipo de partida («start»).');
      const message = type.check(r);
      if (message) return bad.push(where + message);
      if (r.text !== undefined && (typeof r.text !== 'string' || !r.text.trim() || r.text.length > MAX.text)) return bad.push(where + '«text» debe tener de 1 a ' + MAX.text + ' caracteres.');
      out.requirements.push({ ...r });
    });
    // La compatibilidad se exige siempre, aunque el archivo no la nombre.
    if (!out.requirements.some(r => r.type === 'compatible')) out.requirements.unshift({ type: 'compatible' });
  }
  if (bad.length) throw new Error(bad.join('\n'));
  return out;
}

export function parseChallengeFile(text) {
  if (new TextEncoder().encode(text).length > MAX_FILE_BYTES) throw new Error('El archivo supera los 128 KB.');
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('El archivo no contiene JSON válido.'); }
  if (data?.format === 'pcsim3d') throw new Error('Este archivo es un montaje, no un reto. Ábrelo con «Importar».');
  if (data?.format !== CHALLENGE_FORMAT || data.version !== 1) throw new Error('No es un archivo de reto (' + CHALLENGE_FORMAT + ', versión 1).');
  return validateChallenge(data.challenge);
}

export const describe = r => r.text || REQUIREMENTS[r.type].text(r);
/** Estado de cada requisito: [{ text, ok, now }]. */
export const evaluate = (challenge, build) => challenge.requirements.map(r => {
  const [ok, now] = REQUIREMENTS[r.type].run(r, build, challenge);
  return { text: describe(r), ok, now };
});
