// Ventana «Conoce tu placa»: la placa de frente, con sus partes numeradas, y una
// prueba para reconocerlas. La lógica está en js/board-quiz.js y los textos, en
// js/data/board-parts.js.
import { TRIES, answerQuiz, closed, newQuiz, partsOn, quizResult } from './board-quiz.js';
import { fieldOf } from './guide.js';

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
 * @param {object} comp  placa del catálogo
 * @param {{image: string, aspect: number, zones: object[]}} view  lo que devuelve scene.boardView()
 */
export function createBoardView(comp, { image, aspect, zones }) {
  const root = el('div', 'board-view'), figure = el('div', 'board-figure'), side = el('div', 'board-side');
  root.style.setProperty('--ar', aspect);
  const photo = el('img');
  photo.src = image;
  photo.alt = 'Placa base ' + comp.name + ' vista de frente, con los puertos a la izquierda';
  photo.draggable = false;
  root.append(figure, side);

  let extras = false, tab = 'explore', chosen = null, quiz = null, missed = false;
  let parts = partsOn(zones);
  const partOf = id => parts.find(p => p.id === id);

  /** Rectángulo sobre una zona. Sin `onClick` sólo señala. */
  function spot(zone, cls, label, onClick) {
    const s = onClick ? button('board-spot ' + cls, null, onClick) : el('div', 'board-spot ' + cls);
    for (const side of ['left', 'top', 'width', 'height']) s.style[side] = zone[side] * 100 + '%';
    s.style.zIndex = Math.round(100 - zone.width * zone.height * 100);      // las pequeñas, por encima
    if (onClick) s.setAttribute('aria-label', label);
    return s;
  }
  const shown = () => zones.filter(z => partOf(z.id));

  // ----------------------------------------------------------------- explorar
  function explore() {
    for (const z of shown()) {
      const p = partOf(z.id), small = z.height < 0.035 || z.width < 0.035;
      const s = spot(z, (small ? 'small ' : '') + (chosen === p.id ? 'on' : ''), p.n + '. ' + p.name, () => choose(p.id));
      s.title = p.name;
      s.append(el('span', null, p.n));
      figure.append(s);
    }
    const list = el('ol', 'board-list');
    for (const p of parts) {
      const li = el('li'), b = button(chosen === p.id ? 'on' : '', null, () => choose(p.id));
      b.dataset.part = p.id;
      b.setAttribute('aria-pressed', chosen === p.id);
      b.append(el('b', null, p.n), el('span', null, p.name));
      li.append(b); list.append(li);
    }
    const label = el('label', 'board-extras'), box = el('input');
    box.type = 'checkbox';
    box.checked = extras;
    box.addEventListener('change', () => { setExtras(box.checked); render(); side.querySelector('.board-extras input').focus(); });
    label.append(box, 'Ver también las partes de detalle');

    const card = el('div', 'board-card'), p = partOf(chosen);
    card.setAttribute('role', 'status');
    if (p) {
      card.append(el('h4', null, p.n + '. ' + p.name), el('p', null, p.what));
      const dl = el('dl'), row = (name, text) => dl.append(el('dt', null, name), el('dd', null, text));
      row('Se conecta', p.plug);
      row('Conviene saber', p.tip);
      if (p.print) row('En la placa pone', p.print);
      for (const key of p.specs || []) {
        if (comp.specs[key] === undefined) continue;
        const [, name, format] = fieldOf('motherboard', key);
        row('En tu placa', name + ': ' + format(comp.specs[key]));
      }
      card.append(dl);
    } else card.append(el('p', 'guide-note', 'Pulsa un número de la placa o un nombre de la lista.'));
    side.append(list, label, card);
  }
  function choose(id) {
    chosen = id; render();
    const item = side.querySelector('[data-part="' + id + '"]');
    item.focus({ preventScroll: true });
    item.parentNode.parentNode.scrollTop = item.offsetTop - item.parentNode.parentNode.offsetTop - 60;
  }
  function setExtras(on) {
    extras = on; parts = partsOn(zones, on); quiz = null;
    if (!partOf(chosen)) chosen = null;
  }

  // ------------------------------------------------------------------- prueba
  function test() {
    quiz ??= newQuiz(parts);
    if (quiz.at >= quiz.questions.length) return result();
    const q = quiz.questions[quiz.at], target = partOf(q.id), done = closed(q);
    const reply = id => { missed = false; answerQuiz(quiz, id); render(); focusNext(); };

    shown().forEach((z, i) => {
      const cls = z.id === q.id && done ? (q.solved ? 'right' : 'on') : q.wrong.includes(z.id) && q.kind === 'find' ? 'wrong' : z.id === q.id && q.kind === 'name' ? 'on' : '';
      if (q.kind === 'find' && !done) figure.append(spot(z, 'blind ' + cls, 'Zona ' + (i + 1) + ' de la placa', () => reply(z.id)));
      else if (cls) figure.append(spot(z, cls));
    });

    side.append(el('p', 'guide-count', 'Pregunta ' + (quiz.at + 1) + ' de ' + quiz.questions.length),
      el('p', 'board-ask', q.kind === 'find' ? target.find : '¿Qué es la parte señalada?'));
    if (q.kind === 'find') side.append(el('p', 'guide-note', done ? '' : 'Responde pinchando en la placa.'));
    else {
      const list = el('div', 'guide-options');
      for (const id of q.options) {
        const right = done && id === q.id, wrong = q.wrong.includes(id);
        const b = button('guide-option' + (right ? ' right' : wrong ? ' wrong' : ''), (right ? '✅ ' : wrong ? '🤔 ' : '') + partOf(id).name, () => reply(id));
        b.disabled = done && !right || wrong;
        list.append(b);
      }
      side.append(list);
    }

    const note = el('div', 'board-card');
    note.setAttribute('role', 'status');
    if (done) {
      note.append(el('h4', null, (q.solved ? '✅ Eso es: ' : 'Era esta: ') + target.name), el('p', null, target.what), el('p', null, target.tip));
    } else if (missed) note.append(el('p', null, 'Ahí no hay ninguna de las partes de la lista. Prueba en otro sitio: no cuenta como fallo.'));
    else if (q.wrong.length) {
      const other = partOf(q.wrong.at(-1));
      note.append(el('h4', null, q.kind === 'find' ? '🤔 Eso es: ' + other.name : '🤔 No es: ' + other.name), el('p', null, other.what), el('p', null, 'Prueba otra vez.'));
    } else note.append(el('p', 'guide-note', 'Equivocarse no resta: sirve para aprender. Tras ' + TRIES + ' fallos verás la respuesta.'));
    side.append(note);
    if (done) {
      const last = quiz.at === quiz.questions.length - 1;
      side.append(button('btn btn-primary board-next', last ? 'Ver el resultado' : 'Siguiente →', () => { quiz.at++; missed = false; render(); focusNext(); }));
    }
  }
  function result() {
    const { first, total, review } = quizResult(quiz);
    side.append(el('p', 'board-ask', 'Has reconocido ' + first + ' de ' + total + ' partes a la primera.'));
    if (review.length) {
      side.append(el('p', null, 'Repasa estas. Pulsa una para verla en la placa:'));
      const list = el('div', 'guide-options');
      for (const id of review) list.append(button('guide-option', partOf(id).name, () => { tab = 'explore'; choose(id); }));
      side.append(list);
    } else side.append(el('p', null, extras ? 'Ya sabes orientarte en una placa de verdad.' : 'Si quieres más, marca las partes de detalle en «Explora» y repite la prueba.'));
    side.append(button('btn btn-primary board-next', 'Otra ronda', () => { quiz = null; render(); focusNext(); }));
  }
  function focusNext() {
    (side.querySelector('.board-next') || side.querySelector('.guide-option:enabled') || side.querySelector('.board-ask')).focus({ preventScroll: true });
  }

  function render() {
    figure.replaceChildren(photo);
    const tabs = el('div', 'guide-tabs');
    for (const [id, name] of [['explore', 'Explora'], ['test', 'Ponte a prueba']]) {
      const b = button(tab === id ? 'on' : '', name, () => { tab = id; missed = false; render(); side.querySelector('.guide-tabs .on').focus(); });
      b.setAttribute('aria-pressed', tab === id);
      tabs.append(b);
    }
    side.replaceChildren(tabs);
    if (tab === 'explore') explore(); else test();
    const ask = side.querySelector('.board-ask');
    if (ask) ask.tabIndex = -1;
  }
  // Pinchar en la placa fuera de cualquier parte no es un fallo, pero se contesta.
  figure.addEventListener('click', ev => {
    if (tab !== 'test' || ev.target.closest('.board-spot')) return;
    const q = quiz.questions[quiz.at];
    if (q?.kind === 'find' && !closed(q)) { missed = true; render(); }
  });

  render();
  return root;
}
