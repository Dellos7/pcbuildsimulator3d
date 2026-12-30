// ---------------------------------------------------------------------------
// Interfaz: menú de componentes, lista del montaje, diálogos y conexión con
// la escena 3D.
// ---------------------------------------------------------------------------

import { CATEGORIES, CAT, COMPONENTS, BY_ID, KIT_BY_ID, PRICE_DATE, RAM_KITS, SPEC_FIELDS, formatPrice, shortPower, shortSummary, searchText } from './data/catalog.js';
import { checkBuild, estimatePower, missingMainParts, totalPrice } from './compat.js';
import { powerOn } from './power.js';
import { createGuide } from './guide-view.js';
import { createBoardView } from './board-view.js';
import { LEVELS, describe, evaluate, parseChallengeFile, validateChallenge } from './challenge.js';
import { CHALLENGES } from './data/challenges.js';
import * as store from './store.js';
import { VAT, createReport } from './report/report.js';
import { reportToPdf } from './report/pdf.js';
import { reportToOdt } from './report/odt.js';
import { initScene } from './scene/scene.js';
import { drawScreen } from './scene/screen.js';
import { parseBuildFile, exportBuildFile, MAX_FILE_BYTES, MAX_WHY } from './build-file.js';
import { AIDS, VERDICTS, ZONES, countAids, learningHint, verdictOf, zoneOf } from './learning.js';

const $ = sel => document.querySelector(sel);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

const stage = $('#stage');
let scene;
try { scene = initScene($('#canvas'), {
  onHover: (info, ev) => showTooltip(info, ev),
  onHoverMove: ev => moveTooltip(ev),
  onSelect: uid => selectItem(uid, true)
}); } catch (error) {
  console.error('No se pudo iniciar WebGL:', error);
  $('#canvas').append(el('p', 'webgl-error', 'No se pudo iniciar la vista 3D. Activa la aceleración gráfica o prueba otro navegador. Puedes seguir usando las fichas y la comprobación.'));
  scene = { render() {}, setSelected() {}, setExplode() {}, setHidden() {}, setPower() {}, setVideo() {}, resetCamera() {}, snapshot: () => null, boardView: () => null };
}

let mode = 'free';           // 'learn', 'free' o 'challenge'
let selectedUid = null;
let looked = { cat: null, keys: [] };   // datos de las fichas que resalta el Modo Aprendizaje
const unfolded = new Set();  // uid de las piezas montadas con la ficha desplegada
let flagged = new Set();     // nombres de piezas señaladas por las explicaciones ya abiertas
let lastCheck = null;        // comprobación del montaje tal como está ahora: { result, prediction, problems, levels }

// ==========================================================================
// Menú lateral de componentes
// ==========================================================================
function buildCatalogMenu() {
  const root = $('#catalog');
  root.innerHTML = '';
  for (const cat of CATEGORIES) {
    const items = COMPONENTS.filter(c => c.cat === cat.id);
    const det = el('details', 'cat');
    det.dataset.cat = cat.id;

    const sum = el('summary');
    sum.append(el('span', 'icon', cat.icon), el('span', 'label', cat.name));
    const badge = el('span', 'badge zero', '0');
    badge.dataset.count = cat.id;
    sum.append(badge, el('span', 'chev', '▶'));
    det.append(sum);

    if (cat.id === 'gpu') {                    // la VRAM es lo primero que se mira
      items.sort((a, b) => a.specs.vramGb - b.specs.vramGb || a.price - b.price);
      det.append(vramFilter());
    }
    if (cat.id === 'ram') {
      det.append(el('div', 'cat-sub', 'Kits de dos módulos (doble canal)'));
      for (const kit of RAM_KITS) det.append(makeCard(kit));
      det.append(el('div', 'cat-sub', 'Módulos sueltos'));
    }
    if (cat.id === 'os') det.append(el('p', 'cat-note', 'Opcional. No es una pieza: se instala en la unidad de almacenamiento. Compara la licencia y los requisitos de cada uno: la OEM es más barata, pero ¿a cambio de qué?'));
    for (const comp of items) det.append(makeCard(comp));
    const empty = el('p', 'cat-empty', 'Ninguna pieza cumple el filtro.');
    empty.hidden = true;
    det.append(empty);
    root.append(det);
  }
  document.querySelector('.cat')?.setAttribute('open', '');
}

function vramFilter() {
  const label = el('label', 'vram-filter');
  const select = el('select');
  select.id = 'vram-min';
  for (const gb of [0, 8, 12, 16, 20, 24, 32]) {
    const option = el('option', null, gb ? gb + ' GB o más' : 'Todas');
    option.value = gb;
    select.append(option);
  }
  select.addEventListener('change', filterCatalog);
  label.append(el('span', null, 'VRAM mínima'), select);
  return label;
}

/** Datos clave de una gráfica como etiquetas, sin tener que abrir la ficha. */
function gpuChips({ specs: s }) {
  const chips = el('div', 'chips');
  chips.append(el('span', 'chip vram', s.vramGb + ' GB VRAM'));
  for (const text of [s.lengthMm + ' mm', s.slots + (s.slots === 1 ? ' ranura' : ' ranuras'), s.tdp + ' W', shortPower(s.power)]) {
    chips.append(el('span', 'chip', text));
  }
  return chips;
}

function specList(comp) {
  const specs = el('dl', 'specs');
  for (const [key, label, fmt] of SPEC_FIELDS[comp.cat]) {
    if (comp.specs[key] === undefined) continue;
    const row = el('div', looked.cat === comp.cat && looked.keys.includes(key) ? 'look' : '');
    row.dataset.key = key;
    row.append(el('dt', null, label), el('dd', null, String(fmt(comp.specs[key]))));
    specs.append(row);
  }
  return specs;
}

const priceText = comp => comp.price ? formatPrice(comp.price, comp.priceEst) : comp.cat === 'os' ? 'Gratis' : 'Incluido con la CPU';

/** La misma ficha, en grande y centrada en la pantalla. */
function openSpecs(comp) {
  const cat = CATEGORIES.find(c => c.id === comp.cat), body = el('div', 'spec-popup');
  body.append(el('p', 'spec-popup-sub', cat.icon + ' ' + cat.name + ' · ' + priceText(comp)), specList(comp));
  openModal(comp.name, body, [{ label: 'Cerrar', cls: 'btn-primary', onClick: c => c() }]);
}

/** Las partes de la placa montada, para explorarlas o ponerse a prueba. */
function openBoard() {
  const item = store.getBuild().items.find(i => BY_ID[i.compId].cat === 'motherboard');
  if (!item) return toast('Monta primero una placa base', 'warn');
  const comp = BY_ID[item.compId], view = scene.boardView(comp);
  if (!view) return toast('Para ver las partes hace falta la vista 3D', 'warn');
  openModal('Conoce tu placa: ' + comp.name, createBoardView(comp, view), [], 'wide');
}

/** Botones y lista de características; sirve para el catálogo y para las piezas montadas. */
function specSheet(comp, open = false, onToggle) {
  const bar = el('div', 'card-bar'), more = el('button', 'card-more'), specs = specList(comp);
  const zoom = el('button', 'card-zoom', '⤢ Ampliar');
  zoom.title = 'Ver las características en una ventana grande';
  zoom.setAttribute('aria-label', 'Ampliar características de ' + comp.name);
  zoom.addEventListener('click', () => openSpecs(comp));
  bar.append(more, zoom);
  const show = visible => {
    specs.hidden = !visible;
    more.textContent = (visible ? '▴ Ocultar' : '▾ Ver') + ' características';
    more.setAttribute('aria-expanded', visible);
    more.setAttribute('aria-label', (visible ? 'Ocultar' : 'Ver') + ' características de ' + comp.name);
  };
  more.addEventListener('click', () => { show(specs.hidden); onToggle?.(!specs.hidden); });
  show(open);
  return [bar, specs];
}

function makeCard(comp) {
  const card = el('div', 'card');
  card.draggable = true;
  card.dataset.id = comp.id;
  card.dataset.search = searchText(comp);
  if (comp.cat === 'gpu') card.dataset.vram = comp.specs.vramGb;

  const top = el('div', 'card-top');
  const txt = el('div', 'card-txt');
  txt.append(el('div', 'card-name', comp.name),
             comp.cat === 'gpu' ? gpuChips(comp) : el('div', 'card-sum', shortSummary(comp)),
             el('div', 'card-price', priceText(comp)));
  const add = el('button', 'card-add', '+');
  add.title = 'Añadir al montaje';
  add.addEventListener('click', ev => { ev.stopPropagation(); tryAdd(comp.id); });
  top.append(txt, add);
  card.append(top);

  card.append(...specSheet(comp));

  card.addEventListener('dragstart', ev => {
    ev.dataTransfer.setData('text/plain', comp.id);
    ev.dataTransfer.effectAllowed = 'copy';
    card.classList.add('dragging');
  });
  card.addEventListener('dragend', () => card.classList.remove('dragging'));
  return card;
}

/** Combina el buscador con la VRAM mínima, que sólo afecta a las gráficas. */
function filterCatalog() {
  const q = $('#search').value.trim().toLowerCase(), vram = Number($('#vram-min').value);
  for (const det of document.querySelectorAll('.cat')) {
    let found = 0, visible = 0;
    for (const card of det.querySelectorAll('.card')) {
      const match = !q || card.dataset.search.includes(q);
      const show = match && !(Number(card.dataset.vram) < vram);
      card.style.display = show ? '' : 'none';
      found += match; visible += show;
    }
    det.style.display = found ? '' : 'none';
    det.querySelector('.cat-empty').hidden = !found || visible > 0;
    det.querySelectorAll('.cat-sub').forEach(sub => { sub.hidden = !!q; });
    if (q) det.open = true;
  }
}
$('#search').addEventListener('input', filterCatalog);

// ==========================================================================
// Añadir / quitar piezas
// ==========================================================================
function tryAdd(compId) {
  const res = store.add(compId);
  if (!res.ok) return toast(res.reason, 'warn');
  toast((BY_ID[compId] || KIT_BY_ID[compId]).name + ' añadido');
}

stage.addEventListener('dragover', ev => {
  ev.preventDefault();
  ev.dataTransfer.dropEffect = 'copy';
  stage.classList.add('dragover');
});
stage.addEventListener('dragleave', ev => {
  if (!stage.contains(ev.relatedTarget)) stage.classList.remove('dragover');
});
stage.addEventListener('drop', ev => {
  ev.preventDefault();
  stage.classList.remove('dragover');
  const id = ev.dataTransfer.getData('text/plain');
  if (id) tryAdd(id);
});

// ==========================================================================
// Lista del montaje (panel derecho)
// ==========================================================================
function renderBuildList(build) {
  const root = $('#buildlist');
  root.innerHTML = '';
  if (!build.items.length) {
    root.append(el('div', 'empty-list', 'Todavía no has montado ninguna pieza. Arrastra componentes desde el menú de la izquierda.'));
    return;
  }
  for (const cat of CATEGORIES) {
    const items = build.items.filter(i => BY_ID[i.compId].cat === cat.id);
    if (!items.length) continue;
    const title = el('div', 'group-title');
    title.append(el('span', null, cat.icon), el('span', null, cat.name),
                 el('span', null, items.length > 1 ? '(' + items.length + ')' : ''));
    root.append(title);

    for (const item of items) {
      const comp = BY_ID[item.compId];
      const row = el('div', 'bitem');
      row.dataset.uid = item.uid;
      if (item.uid === selectedUid) row.classList.add('selected');
      if (flagged.has(comp.name)) row.classList.add('flagged');
      const txt = el('div', 'bi-txt');
      txt.append(el('div', 'bi-name', comp.name), el('div', 'bi-sum', shortSummary(comp)));
      const oculta = store.isHidden(item.uid);
      const eye = el('button', 'bi-eye', oculta ? '🙈' : '👁');
      eye.title = oculta ? 'Volver a mostrar la pieza en el 3D' : 'Ocultar la pieza en el 3D (sigue montada)';
      if (oculta) eye.classList.add('off');
      eye.addEventListener('click', ev => {
        ev.stopPropagation();
        store.toggleHidden(item.uid);
      });
      const del = el('button', 'bi-del', '✕');
      del.title = 'Quitar del montaje';
      del.addEventListener('click', ev => {
        ev.stopPropagation();
        store.remove(item.uid);
        toast(comp.name + ' retirado');
      });
      const sheet = el('div', 'bi-specs');
      sheet.append(...specSheet(comp, unfolded.has(item.uid), open => {
        if (open) unfolded.add(item.uid); else unfolded.delete(item.uid);
      }));
      // Leer o copiar un dato de la ficha no debe seleccionar la pieza en el 3D.
      sheet.addEventListener('click', ev => ev.stopPropagation());
      row.append(txt);
      if (cat.id !== 'os') row.append(eye);    // el sistema operativo no se dibuja
      row.append(del, sheet);
      if (oculta) row.classList.add('hiddenpart');
      row.addEventListener('click', () => selectItem(item.uid));
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.setAttribute('aria-label', 'Seleccionar ' + comp.name);
      row.addEventListener('keydown', ev => {
        if (ev.target === row && ['Enter', ' '].includes(ev.key)) { ev.preventDefault(); selectItem(item.uid); }
      });
      root.append(row);
    }
  }
}

function selectItem(uid, fromScene = false) {
  selectedUid = (selectedUid === uid && !fromScene) ? null : uid;
  scene.setSelected(selectedUid);
  for (const row of document.querySelectorAll('.bitem')) {
    row.classList.toggle('selected', row.dataset.uid === selectedUid);
    if (fromScene && row.dataset.uid === selectedUid) row.scrollIntoView({ block: 'nearest' });
  }
}

// ==========================================================================
// Etiqueta flotante sobre la pieza señalada con el ratón
// ==========================================================================
const tip = $('#tooltip3d');
function showTooltip(info, ev) {
  if (!info) { tip.hidden = true; return; }
  tip.textContent = info.name;
  tip.hidden = false;
  moveTooltip(ev);
}
function moveTooltip(ev) {
  if (tip.hidden || !ev) return;
  const r = stage.getBoundingClientRect();
  tip.style.left = (ev.clientX - r.left) + 'px';
  tip.style.top = (ev.clientY - r.top) + 'px';
}

// ==========================================================================
// Diálogos
// ==========================================================================
const modal = $('#modal');
function openModal(title, bodyNode, buttons = [], cls = '') {
  modal.className = 'modal ' + cls;
  $('#modal-title').textContent = title;
  const body = $('#modal-body');
  body.innerHTML = '';
  body.append(bodyNode);
  body.scrollTop = 0;
  const foot = $('#modal-foot');
  foot.innerHTML = '';
  for (const b of buttons) {
    const btn = el('button', 'btn ' + (b.cls || ''), b.label);
    btn.addEventListener('click', () => b.onClick?.(close));
    foot.append(btn);
  }
  if (!modal.open) modal.showModal();
  function close() { modal.close(); }
  return close;
}
$('#modal-close').addEventListener('click', () => modal.close());

function toast(msg, kind = '') {
  const t = el('div', 'toast ' + kind, msg);
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 2600);
}

// -------------------------------------------------- comprobar compatibilidad
// Hasta tener las piezas principales no se comprueba nada: así se razona el
// equipo entero en lugar de ir probando pieza a pieza. No se dice cuáles faltan.
function openIncomplete(missing, title = 'Aún no se puede comprobar') {
  const n = missing.length, body = el('div');
  body.append(el('p', null, n === 1 ? 'Todavía falta 1 pieza principal para tener un ordenador completo.'
                                    : 'Todavía faltan ' + n + ' piezas principales para tener un ordenador completo.'));
  body.append(el('p', null, 'Repasa tu montaje: ¿qué función del ordenador está sin cubrir?'));
  const help = el('details', 'learning-hint'), list = el('ul');
  missing.forEach(p => list.append(el('li', null, p.clue)));
  help.append(el('summary', null, 'Necesito una pista'), list);
  body.append(help);
  openModal(title, body, [{ label: 'Seguir montando', cls: 'btn-primary', onClick: c => c() }]);
}

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const zoneName = id => ZONES.find(z => z.id === id).name;
const verdictName = id => VERDICTS.find(v => v.id === id).name;

$('#btn-check').addEventListener('click', () => {
  const build = store.getBuild();
  if (!build.items.length) return toast('Monta algunas piezas antes de comprobar', 'warn');
  const missing = missingMainParts(build);
  if (missing.length) return openIncomplete(missing);
  // Si no ha cambiado nada, se vuelve al mismo resultado con las ayudas ya abiertas.
  if (lastCheck) openResult(); else openPrediction();
});

// Primero se predice: comparar lo que se esperaba con lo que sale es lo que enseña.
function openPrediction() {
  const body = el('div', 'predict');
  body.append(el('p', null, 'Antes de ver el resultado, repasa las fichas y decide: ¿qué crees que va a salir?'));
  let verdict = '';
  const options = el('fieldset');
  options.append(el('legend', null, 'Mi predicción'));
  const where = el('fieldset');
  where.hidden = true;
  where.append(el('legend', null, '¿En qué zona? (opcional, puedes marcar varias)'));
  for (const v of VERDICTS) {
    const label = el('label', 'choice'), input = el('input'), txt = el('span');
    input.type = 'radio'; input.name = 'verdict'; input.value = v.id;
    txt.append(el('b', null, v.name), el('small', null, v.detail));
    label.append(input, txt); options.append(label);
    input.addEventListener('change', () => {
      verdict = v.id; where.hidden = verdict === 'good'; $('#modal-foot').lastChild.disabled = false;
    });
  }
  for (const z of ZONES) {
    const label = el('label', 'choice small'), input = el('input');
    input.type = 'checkbox'; input.value = z.id;
    label.append(input, el('span', null, z.name)); where.append(label);
  }
  const field = el('label', 'note-field', '¿Por qué lo crees? (opcional)'), why = el('textarea');
  why.rows = 2; why.maxLength = MAX_WHY;
  field.append(why);
  body.append(options, where, field);
  openModal('Tu predicción', body, [
    { label: 'Seguir montando', onClick: c => c() },
    { label: 'Ver el resultado', cls: 'btn-primary', onClick: () => {
      const zones = verdict === 'good' ? [] : [...where.querySelectorAll('input:checked')].map(i => i.value);
      runCheck({ verdict, zones, why: why.value.trim() });
    } }
  ]);
  $('#modal-foot').lastChild.disabled = true;
}

function runCheck(prediction) {
  const result = checkBuild(store.getBuild());
  const problems = ['error', 'warning'].flatMap(level => result.issues.filter(i => i.level === level));
  lastCheck = { result, prediction, problems, levels: problems.map(() => 0) };
  store.addCheck({ at: new Date().toISOString(), prediction, errors: result.errors, warnings: result.warnings, aids: countAids(lastCheck.levels) });
  guide.checked(verdictOf(result));
  renderChallenge();
  renderCheckSummary(result);
  openResult();
}

function openResult() {
  const { result, prediction, problems, levels } = lastCheck;
  const actual = verdictOf(result), hit = prediction.verdict === actual;
  const body = el('div');

  const v = el('div', 'verdict ' + actual);
  if (result.errors) {
    v.append('❌ Hay ' + plural(result.errors, 'incompatibilidad', 'incompatibilidades') +
      (result.warnings ? ' y ' + plural(result.warnings, 'aviso', 'avisos') : '') + '.');
  } else if (result.warnings) {
    v.append('⚠️ No hay incompatibilidades, pero sí ' + plural(result.warnings, 'aviso', 'avisos') + '.');
  } else v.append('✅ ¡Montaje compatible! Todas las piezas encajan entre sí.');
  v.append(el('small', null, (hit ? '🎯 Has acertado. ' : '🤔 No es lo que esperabas. ') + 'Tu predicción: «' + verdictName(prediction.verdict) + '».' +
    (hit || !problems.length ? '' : ' ¿Qué se te pudo pasar por alto?')));
  body.append(v);

  const { challenge } = store.getBuild();
  if (mode === 'challenge' && challenge) {
    const results = evaluate(challenge, store.getBuild()), met = results.filter(r => r.ok).length, box = el('div', 'challenge-result');
    box.append(el('h4', null, met === results.length ? '🏆 ¡Reto superado! Explica en «Mis decisiones» cómo lo has resuelto.' : 'El reto: cumples ' + met + ' de ' + results.length + ' requisitos'),
      requirementList(challenge, results));
    body.append(box);
  }

  const report = el('div');
  if (problems.length) {
    body.append(el('p', 'aid-intro', 'Intenta encontrar cada problema en las fichas y en el 3D. Si te atascas, pide solo la ayuda que necesites: queda anotada en «Mis decisiones».'));
    problems.forEach((_, n) => body.append(problemCard(n, showReport)));
  }
  body.append(report);
  showReport();

  // Lo que está bien delataría por descarte lo que está mal: se enseña al final.
  function showReport() {
    report.innerHTML = '';
    if (levels.some(n => n < AIDS.length)) {
      report.append(el('p', 'hint-power', 'La lista de lo que sí es compatible aparecerá cuando resuelvas los problemas o abras todas las explicaciones.'));
    } else report.append(fullReport(result));
  }
  openModal('Resultado de la comprobación', body, [{ label: 'Volver al montaje', cls: 'btn-primary', onClick: c => c() }]);
}

/** Tarjeta de un problema: empieza cerrada y se abre nivel a nivel. */
function problemCard(n, onChange) {
  const { result, prediction, problems, levels } = lastCheck, own = lastCheck;
  const i = problems[n], isError = i.level === 'error', level = levels[n];
  const card = el('div', 'issue ' + i.level);
  const label = isError ? 'Incompatibilidad ' + (n + 1) : 'Aviso ' + (n + 1 - result.errors);
  const h = el('h4');
  h.append(el('span', null, isError ? '❌' : '⚠️'), el('span', null, label + (level >= 3 ? ': ' + i.title : '')));
  card.append(h);

  const zone = zoneOf(i.title);
  if (level >= 1) card.append(el('p', null, 'Zona: ' + zoneName(zone) + '.' + (prediction.zones.includes(zone) ? ' 🎯 La habías señalado.' : '')));
  if (level >= 2) card.append(el('p', 'aid-hint', 'Pista: ' + learningHint(i.title)));
  if (level >= 3) {
    card.append(el('p', 'aid-why', i.detail));
    if (i.parts.length) {
      const p = el('div', 'parts');
      [...new Set(i.parts)].forEach(name => p.append(el('span', null, name)));
      card.append(p);
    }
  }
  if (level < AIDS.length) {
    const ask = el('button', 'btn btn-small aid-ask', AIDS[level].ask);
    ask.setAttribute('aria-label', AIDS[level].ask + ': ' + label);
    ask.addEventListener('click', () => {
      if (own !== lastCheck) return;
      levels[n]++;
      store.setLastAids(countAids(levels));
      flagExplained();
      const next = problemCard(n, onChange);
      card.replaceWith(next);
      next.tabIndex = -1;
      (next.querySelector('.aid-ask') || next).focus();
      onChange();
    });
    card.append(ask);
  }
  return card;
}

/** Marca en rojo solo las piezas de las incompatibilidades ya explicadas. */
function flagExplained() {
  flagged = new Set(lastCheck.problems.flatMap((i, n) => i.level === 'error' && lastCheck.levels[n] >= AIDS.length ? i.parts : []));
  renderBuildList(store.getBuild());
}

function fullReport(result) {
  const body = el('div');
  for (const [level, title, icon] of [['info', 'Información', 'ℹ️'], ['ok', 'Comprobaciones correctas', '✅']]) {
    const list = result.issues.filter(i => i.level === level);
    if (list.length) body.append(el('div', 'section-title', title));
    for (const i of list) {
      const card = el('div', 'issue ' + level), h = el('h4');
      h.append(el('span', null, icon), el('span', null, i.title));
      card.append(h, el('p', null, i.detail));
      body.append(card);
    }
  }
  body.append(el('div', 'section-title', 'Consumo estimado'));
  const table = el('table', 'power');
  for (const [name, w] of result.power.rows) {
    const tr = el('tr');
    tr.append(el('td', null, name), el('td', null, w + ' W'));
    table.append(tr);
  }
  const tr = el('tr', 'total');
  tr.append(el('td', null, 'Total estimado (se recomienda una fuente de ' + result.power.recommended + ' W)'),
            el('td', null, result.power.total + ' W'));
  table.append(tr);
  body.append(table);
  body.append(el('p', 'hint-power', 'La potencia de la torre es una estimación didáctica, no una medición: el TDP y los límites de potencia no equivalen al consumo en todo momento.'));
  if (result.power.external) body.append(el('p', null, 'Pantalla: unos ' + result.power.external + ' W adicionales en el enchufe, fuera de la fuente de la torre.'));
  return body;
}

/** Historial de comprobaciones, para que alumnado y docente vean la evolución. */
function checkHistory(checks) {
  const box = el('div');
  box.append(el('div', 'section-title', 'Mis comprobaciones'));
  if (!checks.length) { box.append(el('p', 'hint-power', 'Todavía no has comprobado este montaje.')); return box; }
  const list = el('ol', 'check-log');
  for (const c of checks) {
    const li = el('li'), { prediction: p, aids } = c, actual = verdictOf(c);
    const used = [plural(aids.zone, 'zona', 'zonas'), plural(aids.hint, 'pista', 'pistas'), plural(aids.explanation, 'explicación', 'explicaciones')];
    li.append(el('b', null, (p.verdict === actual ? '🎯 Predicción acertada' : '🤔 Predicción fallida') + ' · ' + new Date(c.at).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })),
      el('div', null, 'Esperaba: ' + verdictName(p.verdict) + (p.zones.length ? ' (' + p.zones.map(zoneName).join(', ') + ')' : '') + '.'));
    if (p.why) li.append(el('div', null, '«' + p.why + '»'));
    li.append(el('div', null, 'Resultado: ' + plural(c.errors, 'incompatibilidad', 'incompatibilidades') + ' y ' + plural(c.warnings, 'aviso', 'avisos') + '.' +
      (c.errors + c.warnings ? ' Ayudas: ' + used.join(', ') + '.' : '')));
    list.append(li);
  }
  box.append(list);
  return box;
}

function renderCheckSummary(result) {
  const box = $('#check-summary');
  box.hidden = false;
  box.innerHTML = '';
  const mk = (cls, txt) => { const s = el('span', 'pill ' + cls, txt); box.append(s); };
  if (result.errors) mk('err', result.errors + ' incompatibilidad' + (result.errors > 1 ? 'es' : ''));
  if (result.warnings) mk('warn', result.warnings + ' aviso' + (result.warnings > 1 ? 's' : ''));
  if (!result.errors && !result.warnings) mk('ok', 'Todo compatible');
}

// -------------------------------------------------------- prueba de encendido
// Enseña el síntoma, no la causa: el diagnóstico es cosa del alumnado.
let powerTimers = [];
function powerStep({ on, screen }, { info, hasScreen }) {
  scene.setPower(on, screen, info);
  $('#btn-power').textContent = on ? '⏻ Apagar' : '⏻ Encender';
  $('#btn-power').setAttribute('aria-pressed', on);
  const view = $('#power-screen');
  view.hidden = !hasScreen;
  drawScreen(view.getContext('2d'), view.width, view.height, screen, info);
}
function powerOff() {
  powerTimers.forEach(clearTimeout); powerTimers = [];
  if ($('#power-card').hidden) return;
  $('#power-card').hidden = true;
  powerStep({ on: false, screen: 'off' }, { info: {}, hasScreen: false });
}
$('#btn-power').addEventListener('click', () => {
  if ($('#btn-power').getAttribute('aria-pressed') === 'true') return powerOff();
  const build = store.getBuild();
  if (!build.items.length) return toast('Monta algunas piezas antes de encender', 'warn');
  const missing = missingMainParts(build);
  if (missing.length) return openIncomplete(missing, 'Aún no se puede encender');
  powerOff();
  const result = powerOn(build), text = $('#power-text');
  $('#power-card').hidden = false;
  text.replaceChildren(el('h3', null, 'Encendiendo…'));
  result.steps.forEach((s, n) => powerTimers.push(setTimeout(() => {
    powerStep(s, result);
    if (n < result.steps.length - 1) return;
    text.replaceChildren(el('h3', null, result.title), el('p', null, result.text), el('p', 'power-ask', result.ask));
    guide.powered(result.id);
  }, s.ms)));
});
$('#power-close').addEventListener('click', powerOff);

// ------------------------------------------------------------- guardar/abrir
function nameInput() {
  const input = el('input');
  input.type = 'text';
  input.value = 'Montaje ' + new Date().toLocaleDateString('es-ES');
  input.maxLength = 120;
  input.setAttribute('aria-label', 'Nombre del montaje');
  input.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') { ev.preventDefault(); $('#modal-foot').lastChild.click(); }
  });
  return input;
}

/** Guarda con ese nombre, pregunta antes de sustituir otro y, si todo va bien, sigue con done(). */
function saveBuildAs(text, done) {
  const name = text.trim();
  if (!name) return toast('Escribe un nombre para el montaje', 'warn');
  const save = () => {
    const result = store.saveNamed(name);
    if (!result.ok) return toast(result.reason, 'warn');
    modal.close(); toast('Guardado como "' + name + '"');
    done?.();
  };
  if (!store.listSaved().some(s => s.name === name)) return save();
  const warning = el('p', null, 'Ya existe «' + name + '». ¿Quieres sustituirlo por el montaje actual?');
  openModal('Sustituir montaje guardado', warning, [{ label: 'Cancelar', onClick: close => close() }, { label: 'Sustituir', cls: 'btn-primary', onClick: save }]);
}

$('#btn-save').addEventListener('click', () => {
  if (!store.getBuild().items.length) return toast('El montaje está vacío', 'warn');
  const body = el('div'), input = nameInput();
  body.append(el('p', null, 'Ponle un nombre a este montaje para guardarlo en este ordenador:'), input);
  openModal('Guardar montaje', body, [
    { label: 'Cancelar', onClick: c => c() },
    { label: 'Guardar', cls: 'btn-primary', onClick: () => saveBuildAs(input.value) }
  ]);
  input.select();
});

$('#btn-open').addEventListener('click', () => {
  const saved = store.listSaved();
  const body = el('div');
  if (!saved.length) {
    body.append(el('p', null, 'Todavía no hay montajes guardados en este navegador.'));
  }
  for (const s of saved) {
    const row = el('div', 'saved-row');
    const txt = el('div', 'sr-txt');
    const parts = s.items.length;
    txt.append(el('div', 'sr-name', s.name),
               el('div', 'sr-meta', parts + ' pieza' + (parts === 1 ? '' : 's') + ' · ' +
                  new Date(s.date).toLocaleString('es-ES')));
    const load = el('button', 'btn btn-primary btn-small', 'Abrir');
    load.addEventListener('click', () => {
      if (!store.loadNamed(s.name)) return toast('No se pudo abrir ese montaje.', 'warn');
      modal.close(); followChallenge();
      toast('Montaje "' + s.name + '" cargado');
    });
    const del = el('button', 'btn btn-danger btn-small', 'Borrar');
    del.addEventListener('click', () => {
      const result = store.deleteNamed(s.name);
      if (!result.ok) return toast(result.reason, 'warn');
      row.remove();
      toast('Montaje "' + s.name + '" borrado');
    });
    row.append(txt, load, del);
    body.append(row);
  }
  openModal('Montajes guardados', body, [{ label: 'Cerrar', onClick: c => c() }]);
});

// -------------------------------------------------- archivos y reflexión
$('#btn-export').addEventListener('click', () => {
  if (!store.getBuild().items.length) return toast('El montaje está vacío', 'warn');
  download(exportBuildFile(store.getBuild()), 'application/json', 'montaje-pc-' + new Date().toISOString().slice(0, 10) + '.json');
  toast('Montaje exportado. Incluye «Mis decisiones» y tus comprobaciones.');
});

function download(data, type, name) {
  const url = URL.createObjectURL(new Blob([data], { type })), link = el('a');
  link.href = url; link.download = name;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Los nombres se recuerdan sólo hasta cerrar la página: el ordenador puede ser compartido.
const reportNames = { author: '', client: '' };
const PHOTO = { width: 1500, height: 675 };

$('#btn-report').addEventListener('click', () => {
  const build = store.getBuild();
  if (!build.items.length) return toast('El montaje está vacío', 'warn');
  const challenge = mode === 'challenge' && build.challenge, body = el('div');
  let photo = null;
  try { photo = scene.snapshot(PHOTO.width, PHOTO.height); } catch (error) { console.error('No se pudo hacer la foto del montaje:', error); }
  if (photo) { const img = el('img', 'report-photo'); img.src = photo; img.alt = 'Imagen del montaje que aparecerá en el informe'; body.append(img); }

  const fields = el('div', 'report-fields');
  const field = (label, value, props = {}) => {
    const box = el('label', 'note-field', label), input = el('input');
    Object.assign(input, { type: 'text', maxLength: 80, value }, props);
    box.append(input); fields.append(box); return input;
  };
  const title = field('Título', challenge ? challenge.title : 'Ordenador a medida');
  const author = field('Preparado por (obligatorio)', reportNames.author || challenge?.student || '', { required: true, placeholder: 'Tu nombre y apellidos' });
  const client = field('Para (opcional)', reportNames.client, { placeholder: 'Cliente o destinatario' });
  const labour = field('Mano de obra, en € (opcional)', '', { type: 'number', min: 0, max: 9999, step: '0.01', placeholder: '0' });
  body.append(fields, el('div', 'section-title', 'Qué incluye'), el('p', null, 'La imagen y el presupuesto van siempre. Además:'));
  const check = (label, checked) => {
    const box = el('label', 'report-check'), input = el('input');
    input.type = 'checkbox'; input.checked = checked;
    box.append(input, el('span', null, label)); body.append(box); return input;
  };
  const specs = check('Características de cada pieza', true);
  const notes = check('«Mis decisiones»' + (Object.values(build.notes).some(t => t.trim()) ? '' : ' (todavía no has escrito nada)'), true);
  const vat = check('Desglose del IVA (' + VAT + ' %), ya incluido en los precios', true);
  const brief = challenge ? check('El encargo y sus requisitos', true) : null;
  if (!lastCheck) body.append(el('p', 'hint-power', 'No has comprobado este montaje. En el informe constará como «Sin comprobar».'));

  const save = (extension, type, make) => {
    author.value = author.value.trim();    // sólo espacios no vale como nombre
    const wrong = [author, labour].find(input => !input.checkValidity());
    if (wrong) return wrong.reportValidity();
    reportNames.author = author.value; reportNames.client = client.value;
    try {
      const report = createReport(build, { title: title.value, author: author.value, client: client.value, labour: labour.value,
        specs: specs.checked, notes: notes.checked, vat: vat.checked, challenge: !!brief?.checked, check: lastCheck?.result || null });
      const name = report.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 60);
      download(make(report, photo && { ...PHOTO, binary: atob(photo.split(',')[1]) }), type, 'informe-' + (name || 'montaje') + extension);
      toast('Informe descargado (' + extension + ')');
    } catch (error) { console.error(error); toast('No se pudo crear el informe.', 'warn'); }
  };
  openModal('Informe y presupuesto', body, [
    { label: 'Cerrar', onClick: close => close() },
    { label: 'Descargar .odt (editable)', onClick: () => save('.odt', 'application/vnd.oasis.opendocument.text', reportToOdt) },
    { label: 'Descargar PDF', cls: 'btn-primary', onClick: () => save('.pdf', 'application/pdf', reportToPdf) }
  ]);
});

$('#btn-import').addEventListener('click', () => {
  const body = el('div');
  body.append(el('p', null, 'Selecciona un montaje JSON. Podrás revisar sus piezas antes de sustituir el montaje actual.'));
  const input = el('input'); input.type = 'file'; input.accept = '.json,application/json';
  input.setAttribute('aria-label', 'Archivo de montaje JSON');
  body.append(input);
  const status = el('p'); status.setAttribute('role', 'status'); body.append(status);
  let draft = null;
  let readId = 0;
  openModal('Importar montaje', body, [
    { label: 'Cancelar', onClick: close => close() },
    { label: 'Importar y sustituir', cls: 'btn-primary', onClick: close => {
      if (!draft) return;
      store.replaceBuild(draft); close(); followChallenge(); toast('Montaje importado. Revisa sus decisiones y comprueba la compatibilidad.');
    } }
  ]);
  const importButton = $('#modal-foot').lastChild; importButton.disabled = true;
  input.addEventListener('change', async () => {
    const currentRead = ++readId;
    draft = null; importButton.disabled = true;
    body.querySelector('.import-preview')?.remove();
    const file = input.files[0]; if (!file) { status.textContent = ''; return; }
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error('El archivo supera los 128 KB.');
      const candidate = parseBuildFile(await file.text());
      if (currentRead !== readId || !modal.open || !input.isConnected) return;
      draft = candidate;
      status.textContent = candidate.items.length + ' elementos · ' + totalPrice(candidate).toLocaleString('es-ES') + ' €. Se conservarán las elecciones de vídeo, las explicaciones y ' + plural(candidate.checks.length, 'comprobación registrada', 'comprobaciones registradas') + '.';
      if (candidate.challenge) status.textContent += ' Responde al reto «' + candidate.challenge.title + '»' + (candidate.challenge.student ? ', de ' + candidate.challenge.student : '') + '.';
      const preview = el('div', 'import-preview');
      const list = el('ul');
      candidate.items.forEach(i => list.append(el('li', null, BY_ID[i.compId].name)));
      preview.append(list, el('p', null, 'Un archivo válido puede contener un montaje incompatible: tendrás que comprobarlo y explicar las correcciones.'));
      body.append(preview); importButton.disabled = false;
    } catch (error) { if (currentRead === readId) status.textContent = error.message; }
  });
});

$('#btn-notes').addEventListener('click', () => {
  const body = el('div');
  body.append(el('p', null, 'Explica tus elecciones con tus palabras. Estos textos se guardan y viajan con el JSON; puedes completarlos durante el ejercicio.'));
  const inputs = {};
  for (const [key, label] of [
    ['purpose', '¿Para qué se utilizará el equipo y qué presupuesto tienes?'],
    ['reasoning', '¿Por qué elegiste estas piezas? Justifica socket, RAM y conexión de pantalla.'],
    ['correction', '¿Qué error encontraste, por qué ocurría y cómo lo resolviste?']
  ]) {
    const field = el('label', 'note-field', label), input = el('textarea');
    input.rows = 3; input.maxLength = 2000; input.value = store.getBuild().notes[key];
    field.append(input); body.append(field); inputs[key] = input;
  }
  body.append(checkHistory(store.getBuild().checks));
  openModal('Mis decisiones', body, [{ label: 'Cancelar', onClick: close => close() }, {
    label: 'Guardar explicaciones', cls: 'btn-primary', onClick: close => {
      store.setNotes(Object.fromEntries(Object.entries(inputs).map(([k, input]) => [k, input.value])));
      close(); toast('Explicaciones incorporadas al montaje.');
    }
  }]);
});

for (const id of ['video-source', 'video-port']) $('#' + id).addEventListener('change', () => {
  store.setVideo({ source: $('#video-source').value, port: $('#video-port').value });
});

$('#btn-reset').addEventListener('click', () => {
  if (mode === 'challenge') return askChallengeReset();
  if (!store.getBuild().items.length && mode !== 'learn') return toast('El montaje ya está vacío', 'warn');
  const body = el('div');
  body.append(el('p', null, '¿Seguro que quieres quitar todas las piezas y empezar de nuevo? También se borran «Mis decisiones» y tus comprobaciones. ' +
    'Los montajes que hayas guardado con un nombre no se borran.' + (mode === 'learn' ? ' La guía también volverá al primer paso.' : '')));
  openModal('Reiniciar el montaje', body, [
    { label: 'Cancelar', onClick: c => c() },
    { label: 'Sí, reiniciar', cls: 'btn-danger', onClick: c => { store.clear(); if (mode === 'learn') guide.restart(); c(); toast('Montaje vacío'); } }
  ]);
});

$('#btn-help').addEventListener('click', () => {
  const body = el('div');
  body.innerHTML = `
    <p><b>Objetivo:</b> montar un ordenador de sobremesa eligiendo piezas que sean compatibles entre sí.</p>
    <div class="section-title">Modos</div>
    <ul>
      <li><b>🎓 Aprendizaje:</b> una guía te acompaña pieza a pieza. Explica para qué sirve cada una, te hace una pregunta y pone juntos los datos que tienes que comparar. Las piezas las eliges tú.</li>
      <li><b>🏆 Retos:</b> encargos con condiciones y equipos averiados. Elige uno de la lista o abre el archivo que te den en clase. Si cumples los requisitos lo sabrás al comprobar; para entregarlo, pulsa <b>Exportar</b>.</li>
      <li><b>🔧 Libre:</b> montas por tu cuenta. Si pasas a Aprendizaje con un montaje a medias, podrás guardarlo antes de empezar la guía.</li>
    </ul>
    <div class="section-title">Cómo se usa</div>
    <ul>
      <li>Abre una categoría del menú de la izquierda y pulsa <b>Ver características</b> para leer las especificaciones de cada pieza.</li>
      <li><b>Arrastra</b> la pieza al centro (o pulsa <b>+</b>) para montarla.</li>
      <li>Gira la vista arrastrando con el ratón, acerca con la rueda y mueve con el botón derecho. En pantalla táctil, gira con un dedo y acerca con dos. <b>Centrar vista</b> vuelve al principio.</li>
      <li>Pincha una pieza en el 3D o en la lista de la derecha para resaltarla; con la <b>✕</b> la quitas.</li>
      <li>En la lista de la derecha también tienes <b>Ver características</b>: abre varias fichas a la vez para comparar las piezas que has montado.</li>
      <li>Con <b>⤢ Ampliar</b> ves la ficha en grande, en el centro de la pantalla.</li>
      <li>Con <b>🔎 Conoce tu placa</b>, debajo del 3D, ves qué es cada parte de la placa que has montado y puedes ponerte a prueba.</li>
      <li>Con <b>👁</b> escondes una pieza del 3D sin desmontarla, para ver lo que tapa.</li>
      <li>Usa el control <b>Vista despiezada</b> para separar las piezas y ver dónde va cada una.</li>
      <li>Cuando creas que el montaje está bien, pulsa <b>Comprobar compatibilidad</b>. Sólo funciona cuando ya están todas las piezas principales.</li>
      <li>Primero <b>predices</b> el resultado. Después sabrás cuántos problemas hay, y en cada uno puedes pedir la <b>zona</b>, una <b>pista</b> o la <b>explicación</b>.</li>
      <li>Pulsa <b>⏻ Encender</b> para ver qué haría el ordenador. Te enseña el síntoma, como en un taller: la causa la buscas tú.</li>
      <li>Si montas una pantalla, elige debajo de la lista dónde la enchufas y con qué cable.</li>
      <li>El <b>sistema operativo</b> es opcional y suma al precio si la licencia es de pago. Sin él, el equipo enciende pero no carga nada.</li>
      <li>Fíjate en el 3D: una pieza que queda levantada o sobre la mesa te está diciendo algo.</li>
    </ul>
    <div class="section-title">Qué se comprueba</div>
    <ul>
      <li>Socket del procesador y de la placa base.</li>
      <li>Tipo de memoria (DDR3/DDR4/DDR5), número de ranuras y velocidad máxima.</li>
      <li>Formato de la placa (ATX, MicroATX, Mini-ITX) y de la fuente frente a la caja.</li>
      <li>Tamaño de la tarjeta gráfica, del disipador y del radiador frente al espacio de la caja.</li>
      <li>Que el procesador tenga refrigeración, que se pueda sujetar a la placa y que sea suficiente.</li>
      <li>Potencia y conectores de la fuente de alimentación.</li>
      <li>Ranuras M.2 y PCIe, puertos SATA, bahías de disco y de 5,25", huecos de ventilador…</li>
      <li>Si el equipo tendrá salida de vídeo (gráfica dedicada o integrada en la CPU).</li>
      <li>Si el cable elegido coincide con la salida de vídeo y con la entrada de la pantalla. Las salidas de la placa necesitan una CPU con gráfica integrada.</li>
      <li>Si el sistema operativo admite el procesador.</li>
    </ul>
    <p><b>Importante:</b> el simulador <u>no avisa</u> mientras montas. Primero razona tú si las piezas
    encajan y después comprueba el resultado. Equivocarse al predecir no resta: sirve para ver qué te faltaba por mirar.</p>
    <p>Usa <b>Mis decisiones</b> para justificar lo que haces. <b>Exportar</b> e <b>Importar</b> permiten llevar piezas, conexión, explicaciones y comprobaciones en un archivo JSON.</p>
    <p><b>📄 Informe y presupuesto</b>, encima de la lista de piezas, crea un documento con la imagen del equipo, los precios y las características. Puedes descargarlo en PDF o en .odt, que se puede editar con LibreOffice o Word.</p>
    <p><b>Guardar</b> conserva el montaje sólo en este navegador: si vas a cambiar de ordenador o a entregarlo, expórtalo.
    <b>Reiniciar</b> borra las piezas, tus decisiones y las comprobaciones, pero no lo que hayas guardado con un nombre.</p>`;
  openModal('Cómo funciona el simulador', body, [{ label: 'Entendido', cls: 'btn-primary', onClick: c => c() }]);
});

// ---------------------------------------------------------- modos de trabajo
const MODE_KEY = 'pcsim3d.modo';
const guide = createGuide($('#guide'), {
  getBuild: store.getBuild,
  focusCategory,
  showBoard: openBoard,
  check: () => $('#btn-check').click(),
  power: () => { if ($('#btn-power').getAttribute('aria-pressed') !== 'true') $('#btn-power').click(); },
  finish: openGuideEnd
});

/** Abre una categoría del catálogo y resalta los datos que interesan ahora. */
function focusCategory(cat, keys) {
  looked = { cat, keys };
  const root = $('#catalog');
  for (const det of root.querySelectorAll('.cat')) {
    if (cat) det.open = det.dataset.cat === cat;
    det.classList.toggle('current', det.dataset.cat === cat);
    for (const row of det.querySelectorAll('.specs > div')) row.classList.toggle('look', det.dataset.cat === cat && keys.includes(row.dataset.key));
  }
  const open = cat && root.querySelector('.cat.current');
  if (open) root.scrollTop += open.getBoundingClientRect().top - root.getBoundingClientRect().top;
  renderBuildList(store.getBuild());
}

function setMode(id) {
  mode = id;
  try { localStorage.setItem(MODE_KEY, id); } catch { /* se elegirá otra vez la próxima vez */ }
  for (const m of ['learn', 'free', 'challenge']) $('#mode-' + m).setAttribute('aria-pressed', id === m);
  $('#stage').classList.toggle('guided', id !== 'free');
  guide.setActive(id === 'learn');
  renderChallenge();
}
// Piezas que había al salir de la guía: si al volver son las mismas, se sigue sin preguntar.
let leftWith = null;
const partList = () => store.getBuild().items.map(i => i.compId).join();

function startGuide() { guide.restart(); store.clear(); setMode('learn'); }

/** Antes de quitar lo que hay en la mesa, se ofrece guardarlo. */
function askGuideStart(canContinue) {
  askReplace('Empezar el Modo Aprendizaje', 'La guía empieza desde cero', startGuide,
    canContinue && { label: 'Seguir la guía con este montaje', onClick: c => { c(); if (store.getBuild().challenge) store.dropChallenge(); setMode('learn'); } });
}
function askReplace(title, reason, start, other) {
  const body = el('div'), input = nameInput();
  body.append(el('p', null, reason + ', y ahora tienes un montaje de ' + plural(store.getBuild().items.length, 'elemento', 'elementos') + '. Ponle un nombre si quieres guardarlo:'),
    input,
    el('p', 'hint-power', 'Se guardan también «Mis decisiones» y tus comprobaciones. Lo recuperas con «Abrir». Si empiezas sin guardar, se pierde.'));
  openModal(title, body, [
    { label: 'Cancelar', onClick: c => c() },
    ...(other ? [other] : []),
    { label: 'Empezar sin guardar', cls: 'btn-danger', onClick: c => { c(); start(); } },
    { label: 'Guardar y empezar', cls: 'btn-primary', onClick: () => saveBuildAs(input.value, start) }
  ]);
  input.select();
}

$('#mode-learn').addEventListener('click', () => {
  if (mode === 'learn') return;
  const build = store.getBuild();
  if (build.items.length && (build.challenge || partList() !== leftWith)) return askGuideStart(guide.started());
  if (build.challenge) store.dropChallenge();
  setMode('learn');
});
$('#mode-free').addEventListener('click', () => {
  if (mode === 'learn') leftWith = partList();
  if (mode !== 'free') setMode('free');
});
$('#mode-challenge').addEventListener('click', () => {
  if (mode === 'learn') leftWith = partList();
  if (mode !== 'challenge' && store.getBuild().challenge) setMode('challenge'); else if (mode !== 'challenge') openChallenges();
});
$('#btn-first').addEventListener('click', () => $('#mode-learn').click());

// -------------------------------------------------------------------- retos
let challengeFolded = false;

/** Un montaje abierto o importado trae su reto, o ninguno. */
function followChallenge() {
  if (store.getBuild().challenge) setMode('challenge'); else if (mode === 'challenge') setMode('free');
}

/** Lista de requisitos. Sin resultados, sólo se leen: si se cumplen se sabe al comprobar. */
function requirementList(challenge, results) {
  const list = el('ul', 'challenge-list');
  challenge.requirements.forEach((r, i) => {
    const got = results?.[i], li = el('li', got ? (got.ok ? 'met' : 'unmet') : '', describe(r));
    if (got) li.append(el('small', null, (got.ok ? 'Cumplido' : 'Sin cumplir') + '. Ahora: ' + got.now));
    list.append(li);
  });
  return list;
}

const challengeInfo = c => [c.start ? '🔧 Avería' : '🛒 Montaje desde cero', c.level && LEVELS[c.level], c.student && 'Para: ' + c.student, c.code && 'Código: ' + c.code].filter(Boolean).join(' · ');

function renderChallenge() {
  const root = $('#challenge'), build = store.getBuild(), c = build.challenge;
  root.hidden = mode !== 'challenge' || !c;
  if (root.hidden) return;
  root.classList.toggle('folded', challengeFolded);
  const button = (cls, text, onClick) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', onClick); return b; };
  const head = el('div', 'guide-head');
  const fold = button('btn btn-ghost btn-small', challengeFolded ? '▾ Desplegar' : '▴ Plegar', () => { challengeFolded = !challengeFolded; renderChallenge(); });
  fold.setAttribute('aria-expanded', !challengeFolded);
  head.append(el('h2', 'guide-title', '🏆 ' + c.title), el('span', 'guide-count', challengeInfo(c)), fold);
  const body = el('div', 'guide-body');
  body.append(el('p', 'challenge-brief', c.brief), el('p', 'guide-sub', lastCheck ? 'Resultado de tu última comprobación:' : 'Requisitos. Sabrás si los cumples al comprobar el equipo:'),
    requirementList(c, lastCheck && evaluate(c, build)));
  const foot = el('div', 'guide-foot');
  foot.append(button('btn btn-small', 'Cambiar de reto', openChallenges), el('span', 'guide-todo', 'Para entregarlo: «Exportar»'),
    button('btn btn-primary btn-small', 'Comprobar', () => $('#btn-check').click()));
  root.replaceChildren(head, ...(challengeFolded ? [] : [body, foot]));
}

function openChallenges() {
  const body = el('div');
  const list = el('div');
  list.append(el('div', 'section-title', 'O elige uno de la lista'), el('p', null, 'Encargos y equipos averiados. Casi todos admiten más de una solución.'));
  for (const c of CHALLENGES) {
    const b = el('button', 'challenge-pick');
    b.type = 'button';
    b.append(el('b', null, c.title), el('br'), el('small', null, challengeInfo(c)));
    b.addEventListener('click', () => openChallenge(validateChallenge(c)));
    list.append(b);
  }
  const field = el('label', 'note-field', '¿Te han dado un archivo de reto? Ábrelo aquí:'), input = el('input'), error = el('p', 'challenge-error');
  input.type = 'file'; input.accept = '.json,application/json';
  error.setAttribute('role', 'alert');
  input.addEventListener('change', async () => {
    error.textContent = '';
    const file = input.files[0]; if (!file) return;
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error('El archivo supera los 128 KB.');
      const challenge = parseChallengeFile(await file.text());
      if (input.isConnected && modal.open) openChallenge(challenge);
    } catch (e) { error.textContent = e.message; }
  });
  field.append(el('br'), input);
  body.append(field, error, list);
  openModal('🏆 Retos', body, [{ label: 'Cancelar', onClick: c => c() }]);
}

function openChallenge(c) {
  const body = el('div');
  body.append(el('p', 'spec-popup-sub', challengeInfo(c)), el('p', 'challenge-brief', c.brief), el('div', 'section-title', 'Requisitos'), requirementList(c));
  if (c.start) body.append(el('p', 'hint-power', 'El equipo averiado aparecerá ya montado.'));
  const start = () => { challengeFolded = false; store.startChallenge(c); setMode('challenge'); };
  openModal(c.title, body, [
    { label: '← Ver otros retos', onClick: openChallenges },
    { label: 'Aceptar el reto', cls: 'btn-primary', onClick: close => {
      if (store.getBuild().items.length) askReplace('Empezar el reto', c.start ? 'El reto trae su propio equipo' : 'El reto empieza desde cero', start); else { close(); start(); }
    } }
  ]);
}

function askChallengeReset() {
  const c = store.getBuild().challenge;
  openModal('Reiniciar el reto', el('p', null, (c.start ? '¿Volver al equipo averiado del principio?' : '¿Quitar todas las piezas y empezar el reto de nuevo?') + ' También se borran «Mis decisiones» y tus comprobaciones.'), [
    { label: 'Cancelar', onClick: close => close() },
    { label: 'Sí, reiniciar', cls: 'btn-danger', onClick: close => { store.startChallenge(c); close(); toast('Reto reiniciado'); } }
  ]);
}

function openGuideEnd({ right, questions }) {
  const body = el('div'), list = el('ul');
  body.append(el('p', null, 'Has elegido las piezas de un ordenador completo, lo has comprobado y lo has encendido.'),
    el('p', null, 'Has acertado a la primera ' + right + ' de ' + questions + ' preguntas.'),
    el('p', null, 'Antes de terminar, piénsalo un momento:'), list);
  for (const q of ['¿Qué decisión te costó más y qué dato te ayudó a tomarla?', '¿Qué cambiarías si tuvieras la mitad de presupuesto?', '¿Responde el equipo al uso que elegiste al principio?']) list.append(el('li', null, q));
  openModal('🎉 Has terminado la guía', body, [
    { label: 'Empezar la guía otra vez', onClick: () => askGuideStart(false) },
    { label: 'Seguir en modo Libre', onClick: c => { $('#mode-free').click(); c(); } },
    { label: 'Escribir mis decisiones', cls: 'btn-primary', onClick: () => $('#btn-notes').click() }
  ]);
}

// -------------------------------------------------------------- vista 3D
$('#explode').addEventListener('input', ev => scene.setExplode(parseFloat(ev.target.value)));
$('#btn-camera').addEventListener('click', () => scene.resetCamera());
$('#btn-board').addEventListener('click', openBoard);

// ==========================================================================
// Arranque
// ==========================================================================
buildCatalogMenu();
$('#price-note').textContent = 'Precios de ' + PRICE_DATE + '. «≈»: estimado, sin precio en tienda.';

let storageWarningShown = false;
store.subscribe((build, change) => {
  if (!change.persisted && !storageWarningShown) {
    storageWarningShown = true; toast('El navegador no puede conservar los cambios. Exporta tu montaje a JSON.', 'warn');
  }
  if (change.kind === 'notes' || change.kind === 'checks') return;
  if (change.kind === 'visibility') {
    renderBuildList(build); scene.setHidden(store.getHidden()); return;
  }
  // Toda modificación de piezas o conexiones invalida el resultado anterior. Y se
  // hace con el equipo apagado, como en la realidad.
  powerOff();
  flagged = new Set(); lastCheck = null; $('#check-summary').hidden = true;
  $('#video-settings').hidden = !build.items.some(i => BY_ID[i.compId].cat === 'monitor');
  $('#video-source').value = build.video.source;
  $('#video-port').value = build.video.port;
  guide.buildChanged();
  renderChallenge();
  if (change.kind === 'video') { renderBuildList(build); scene.setVideo(build.video); return; }
  // Contadores del menú lateral
  for (const cat of CATEGORIES) {
    const n = build.items.filter(i => BY_ID[i.compId].cat === cat.id).length;
    const badge = document.querySelector('.badge[data-count="' + cat.id + '"]');
    if (badge) { badge.textContent = n; badge.classList.toggle('zero', n === 0); }
  }
  // Totales
  $('#total-parts').textContent = build.items.filter(i => BY_ID[i.compId].cat !== 'os').length;
  $('#total-price').textContent = formatPrice(totalPrice(build), build.items.some(i => BY_ID[i.compId].priceEst));
  $('#total-watts').textContent = estimatePower(build).total + ' W';
  $('#empty-hint').hidden = build.items.length > 0;
  $('#btn-board').hidden = !build.items.some(i => BY_ID[i.compId].cat === 'motherboard');

  if (selectedUid && !build.items.some(i => i.uid === selectedUid)) selectedUid = null;
  if (!build.items.length) { flagged = new Set(); $('#check-summary').hidden = true; }

  renderBuildList(build);
  scene.render(build);
  scene.setHidden(store.getHidden());
  scene.setSelected(selectedUid);
});

const restored = store.restoreCurrent();
if (!restored.ok) toast(restored.reason, 'warn');
try {
  const last = localStorage.getItem(MODE_KEY);
  if (last === 'learn' || last === 'challenge' && store.getBuild().challenge) setMode(last);
} catch { /* modo Libre */ }
