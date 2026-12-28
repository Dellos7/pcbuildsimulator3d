// Lógica del Modo Aprendizaje, sin nada de pantalla para poder probarla.
// Los textos están en js/data/lessons.js y el panel, en js/guide-view.js.
import { BY_ID, CAT, SPEC_FIELDS } from './data/catalog.js';
import { portLabel } from './data/connectivity.js';
import { LESSONS, USES } from './data/lessons.js';
import { estimatePower } from './compat.js';

export const PAGES = { learn: 'Aprende', ask: 'Responde', pick: 'Elige', compare: 'Compara' };
/** Páginas de un paso: sólo las que tienen contenido. */
export const pagesOf = lesson => ['learn', ...(lesson.ask ? ['ask'] : []), 'pick', ...(lesson.compare ? ['compare'] : [])];

export const newState = () => ({ step: 0, max: 0, page: 'learn', use: '', answers: {}, check: '', powered: false });

/** Lee el avance guardado. Lo que no se entienda se descarta. */
export function readState(raw) {
  const s = newState();
  let d;
  try { d = JSON.parse(raw); } catch { return s; }
  if (!d || typeof d !== 'object') return s;
  const index = n => Number.isInteger(n) && n >= 0 && n < LESSONS.length ? n : 0;
  s.max = index(d.max);
  s.step = Math.min(index(d.step), s.max);
  if (pagesOf(LESSONS[s.step]).includes(d.page)) s.page = d.page;
  if (USES.some(u => u.id === d.use)) s.use = d.use;
  for (const { id, ask } of LESSONS) {
    const a = d.answers?.[id];
    if (ask && Number.isInteger(a?.tries) && a.tries > 0 && ask.options[a.last]) s.answers[id] = { tries: a.tries, last: a.last, ok: !!ask.options[a.last][2] };
  }
  return s;
}

/** Anota una respuesta. Se puede repetir hasta acertar; después ya no cambia. */
export function answer(state, lesson, option) {
  const before = state.answers[lesson.id];
  if (before?.ok) return;
  state.answers[lesson.id] = { tries: (before?.tries || 0) + 1, last: option, ok: !!lesson.ask.options[option][2] };
}
export const firstTries = state => Object.values(state.answers).filter(a => a.ok && a.tries === 1).length;
export const QUESTIONS = LESSONS.filter(l => l.ask).length;

const mounted = (build, cat) => build.items.map(i => BY_ID[i.compId]).filter(c => c.cat === cat);

/**
 * Lo que falta para dar un paso por hecho. Sólo mira si se ha hecho, nunca si las
 * piezas son compatibles: eso se descubre al comprobar.
 */
export function pending(lesson, build, state) {
  const out = [];
  if (lesson.id === 'use' && !state.use) out.push('elige para qué será el equipo');
  if (lesson.ask && !state.answers[lesson.id]?.ok) out.push('acierta la pregunta');
  if (lesson.cat && !lesson.optional && !mounted(build, lesson.cat).length) out.push('monta la pieza');
  if (lesson.link && !(build.video.source && build.video.port)) out.push('elige la salida y el cable de la pantalla');
  if (lesson.final) {
    if (!state.check) out.push('comprueba la compatibilidad');
    else if (state.check === 'bad') out.push('corrige las incompatibilidades', 'vuelve a comprobar');
    if (!state.powered) out.push('enciende el equipo');
  }
  return out;
}

const SOURCES = { motherboard: 'Placa base', gpu: 'Tarjeta gráfica' };
const calculated = {
  '#count': (build, parts) => ['Cantidad', parts.length],
  '#total': (build, parts) => ['Capacidad total', parts.reduce((n, c) => n + c.specs.moduleGb, 0) + ' GB'],
  '#power': build => ['Consumo máximo estimado', estimatePower(build).total + ' W'],
  '#link': ({ video }) => ['Salida y cable', video.source && video.port ? SOURCES[video.source] + ', cable ' + portLabel(video.port) : 'Sin conectar']
};

/** Datos de las piezas montadas, puestos juntos. No dice si coinciden. */
export function compareRows(lesson, build) {
  return (lesson.compare || []).map(([title, cells]) => ({
    title,
    cells: cells.map(([cat, key]) => {
      const parts = cat === 'build' ? [] : mounted(build, cat), owner = cat === 'build' ? 'Tu equipo' : CAT[cat].name;
      if (cat !== 'build' && !parts.length) {
        const label = calculated[key] ? calculated[key](build, [])[0] : fieldOf(cat, key)[1];
        return { owner, label, value: 'Sin montar', empty: true };
      }
      if (calculated[key]) { const [label, value] = calculated[key](build, parts); return { owner, label, value: String(value) }; }
      const [, label, format] = fieldOf(cat, key);
      // null es un dato («no tiene»); undefined, que la ficha no lo menciona.
      const values = parts.map(c => c.specs[key] === undefined ? (key === 'includedFans' ? 'Ninguno' : 'No lo indica') : String(format(c.specs[key])));
      return { owner, label, value: [...new Set(values)].join(' y ') };
    })
  }));
}
export const fieldOf = (cat, key) => SPEC_FIELDS[cat].find(f => f[0] === key);
