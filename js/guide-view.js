// Panel del Modo Aprendizaje: dibuja el paso actual encima de la torre.
// La lógica está en js/guide.js y los textos, en js/data/lessons.js.
import { BY_ID } from './data/catalog.js';
import { LESSONS, USES } from './data/lessons.js';
import { PAGES, QUESTIONS, answer, compareRows, fieldOf, firstTries, newState, pagesOf, pending, readState } from './guide.js';

const KEY = 'pcsim3d.guia', LIST = new Intl.ListFormat('es');
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const button = (cls, text, onClick) => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
};

/**
 * @param {HTMLElement} root
 * @param {object} app  getBuild(), focusCategory(cat, datos), showBoard(), check(), power(), finish(resumen)
 */
export function createGuide(root, app) {
  let state = newState(), active = false, folded = false;
  try { state = readState(localStorage.getItem(KEY)); } catch { /* sin almacenamiento: empieza de cero */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* no se conserva */ } };
  const lesson = () => LESSONS[state.step];

  /** Cambia de paso o de página. */
  function go(step, page = 'learn') {
    const moved = step !== state.step;
    state.step = step; state.max = Math.max(state.max, step); state.page = page;
    save(); render();
    if (moved) focusCatalog();
    root.querySelector('.guide-title')?.focus({ preventScroll: true });
  }
  const focusCatalog = () => app.focusCategory(lesson().cat, (lesson().look || []).map(l => l[0]));

  function next() {
    const pages = pagesOf(lesson()), n = pages.indexOf(state.page);
    if (n < pages.length - 1) go(state.step, pages[n + 1]);
    else if (pending(lesson(), app.getBuild(), state).length) render();
    else if (lesson().final) app.finish({ right: firstTries(state), questions: QUESTIONS });
    else go(state.step + 1);
  }
  function back() {
    const pages = pagesOf(lesson()), n = pages.indexOf(state.page);
    if (n > 0) go(state.step, pages[n - 1]);
    else go(state.step - 1, pagesOf(LESSONS[state.step - 1]).at(-1));
  }

  function render() {
    root.hidden = !active;
    if (!active) return;
    const l = lesson(), build = app.getBuild(), pages = pagesOf(l), todo = pending(l, build, state);
    root.classList.toggle('folded', folded);
    root.classList.toggle('final', !!l.final);

    const head = el('div', 'guide-head'), title = el('h2', 'guide-title', l.icon + ' ' + l.name);
    title.tabIndex = -1;
    head.append(title, el('span', 'guide-count', 'Paso ' + (state.step + 1) + ' de ' + LESSONS.length));
    const fold = button('btn btn-ghost btn-small', folded ? '▾ Desplegar' : '▴ Plegar', () => { folded = !folded; render(); });
    fold.setAttribute('aria-expanded', !folded);
    head.append(fold);

    const steps = el('ol', 'guide-steps');
    LESSONS.forEach((s, i) => {
      const done = i <= state.max && !pending(s, build, state).length;
      const li = el('li'), b = button(i === state.step ? 'now' : done ? 'done' : '', s.icon, () => go(i));
      b.disabled = i > state.max;
      b.title = s.name + (done ? ' (hecho)' : '');
      b.setAttribute('aria-label', 'Paso ' + (i + 1) + ': ' + b.title);
      if (i === state.step) b.setAttribute('aria-current', 'step');
      li.append(b); steps.append(li);
    });

    const tabs = el('div', 'guide-tabs');
    for (const p of pages) {
      const b = button(p === state.page ? 'on' : '', l.final && p === 'pick' ? 'Prueba' : PAGES[p], () => go(state.step, p));
      b.setAttribute('aria-pressed', p === state.page);
      tabs.append(b);
    }

    const body = el('div', 'guide-body');
    PAGE[state.page](body, l, build);

    const foot = el('div', 'guide-foot'), last = state.page === pages.at(-1);
    const prev = button('btn btn-small', '← Atrás', back), forward = button('btn btn-primary btn-small', last ? (l.final ? 'Terminar' : 'Siguiente paso →') : PAGES_NEXT(l, pages) + ' →', next);
    prev.disabled = !state.step && state.page === 'learn';
    const why = el('span', 'guide-todo', last && todo.length ? 'Para seguir: ' + LIST.format(todo) + '.' : '');
    why.id = 'guide-todo';
    if (last && todo.length) { forward.disabled = true; forward.setAttribute('aria-describedby', why.id); }
    foot.append(prev, why, forward);
    root.replaceChildren(head, ...(folded ? [] : [steps, tabs, body, foot]));
  }
  const PAGES_NEXT = (l, pages) => { const p = pages[pages.indexOf(state.page) + 1]; return l.final && p === 'pick' ? 'Prueba' : PAGES[p]; };

  const PAGE = {
    learn(body, l) {
      for (const text of l.why) body.append(el('p', null, text));
      const tip = state.use && l.byUse?.[state.use];
      if (tip) {
        const p = el('p', 'guide-tip');
        p.append(el('b', null, USES.find(u => u.id === state.use).name + ': '), tip);
        body.append(p);
      }
    },
    ask(body, l) {
      const given = state.answers[l.id];
      body.append(el('p', 'guide-question', l.ask.text));
      const list = el('div', 'guide-options');
      l.ask.options.forEach(([text], i) => {
        const mark = given?.last === i ? (given.ok ? ' right' : ' wrong') : '';
        const b = button('guide-option' + mark, (mark ? (given.ok ? '✅ ' : '🤔 ') : '') + text, () => {
          answer(state, l, i); save(); render();
          root.querySelector(state.answers[l.id].ok ? '.guide-foot .btn-primary' : '.guide-option.wrong')?.focus({ preventScroll: true });
        });
        b.disabled = !!given?.ok && given.last !== i;
        list.append(b);
      });
      const note = el('p', 'guide-note', given ? l.ask.options[given.last][1] + (given.ok ? '' : ' Prueba otra vez.') : 'Equivocarse no resta: sirve para aprender.');
      note.setAttribute('role', 'status');
      body.append(list, note);
    },
    pick(body, l, build) {
      body.append(el('p', null, l.task));
      if (l.parts) {
        const mounted = build.items.some(i => BY_ID[i.compId].cat === l.cat), row = el('div', 'guide-parts');
        const show = button('btn btn-small', '🔎 Conoce tu placa', app.showBoard);
        show.disabled = !mounted;
        row.append(show, el('span', null, mounted ? 'Mira qué es cada parte y ponte a prueba.' : 'Cuando montes una, podrás ver qué es cada parte.'));
        body.append(row);
      }
      if (l.id === 'use') {
        const list = el('div', 'guide-options uses');
        for (const u of USES) {
          const b = button('guide-option' + (state.use === u.id ? ' chosen' : ''), '', () => { state.use = u.id; save(); render(); });
          b.append(el('b', null, u.name), el('small', null, u.detail));
          b.setAttribute('aria-pressed', state.use === u.id);
          list.append(b);
        }
        body.append(list);
      }
      if (l.look) {
        const dl = el('dl', 'guide-look');
        for (const [key, text] of l.look) {
          const row = el('div');
          row.append(el('dt', null, fieldOf(l.cat, key)[1]), el('dd', null, text));
          dl.append(row);
        }
        body.append(el('p', 'guide-sub', 'Fíjate en estos datos. Están resaltados en las fichas del catálogo:'), dl);
      }
      if (l.final) {
        const row = el('div', 'guide-options uses');
        const mark = ok => ok ? '✅ ' : '';
        row.append(button('btn', mark(state.check && state.check !== 'bad') + 'Comprobar compatibilidad', app.check),
          button('btn', mark(state.powered) + '⏻ Encender', app.power));
        body.append(row);
      }
    },
    compare(body, l, build) {
      const table = el('div', 'guide-compare');
      for (const { title, cells } of compareRows(l, build)) {
        const row = el('div', 'guide-row');
        row.append(el('b', null, title));
        for (const c of cells) {
          const cell = el('div', 'guide-cell' + (c.empty ? ' empty' : ''));
          cell.append(el('small', null, c.owner + ' · ' + c.label), el('span', null, c.value));
          row.append(cell);
        }
        table.append(row);
      }
      body.append(el('p', 'guide-question', l.think), table,
        el('p', 'guide-note', 'La guía no te dirá si has acertado: lo descubrirás al comprobar el equipo.'));
    }
  };

  return {
    setActive(on) { active = on; render(); if (on) focusCatalog(); else app.focusCategory(null, []); },
    /** El montaje ha cambiado: lo que se había probado ya no vale. */
    buildChanged() { state.check = ''; state.powered = false; render(); },
    checked(verdict) { state.check = verdict; render(); },
    /** Si alguna pieza no llega a montarse, no cuenta como encendido. */
    powered(symptom) { state.powered = symptom !== 'assembly'; render(); },
    /** ¿Hay algo empezado que se pueda retomar? */
    started: () => state.max > 0 || !!state.use || Object.keys(state.answers).length > 0,
    restart() { state = newState(); save(); folded = false; render(); if (active) focusCatalog(); }
  };
}
