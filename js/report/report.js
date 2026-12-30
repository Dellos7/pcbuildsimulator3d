// Contenido del informe con presupuesto, sin nada de formato. js/report/pdf.js y
// js/report/odt.js reciben lo mismo, así que los dos documentos dicen siempre lo mismo.
import { BY_ID, CATEGORIES, CAT, PRICE_DATE, SPEC_FIELDS, shortSummary } from '../data/catalog.js';
import { estimatePower, totalPrice } from '../compat.js';
import { LEVELS, evaluate } from '../challenge.js';

export const VAT = 21;
export const NOTE_TITLES = {
  purpose: 'Uso del equipo y presupuesto disponible',
  reasoning: 'Por qué se han elegido estas piezas',
  correction: 'Problemas encontrados y cómo se han resuelto'
};
/** Fecha y hora del ordenador, «2026-12-30T10:05:00», para los metadatos de los documentos. */
const localStamp = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
export const money = n => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €';
const clean = v => String(v ?? '').trim();

/** Líneas del presupuesto: las piezas iguales van juntas y en el orden del catálogo. */
export function budgetLines(build) {
  const count = new Map();
  for (const { compId } of build.items) count.set(compId, (count.get(compId) || 0) + 1);
  const order = CATEGORIES.map(c => c.id);
  return [...count].map(([id, qty]) => ({ comp: BY_ID[id], qty, amount: BY_ID[id].price * qty }))
    .sort((a, b) => order.indexOf(a.comp.cat) - order.indexOf(b.comp.cat));
}

/**
 * options: title, author, client, labour (€), vat, specs, notes, challenge (qué se incluye) y
 * check: null si no se ha comprobado este montaje, o { errors, warnings }.
 */
export function createReport(build, options = {}, now = new Date()) {
  const { check = null } = options, labour = Math.max(0, Number(options.labour) || 0);
  const lines = budgetLines(build), total = totalPrice(build) + labour, estimated = lines.some(l => l.comp.priceEst);
  const sections = [];

  const c = options.challenge && build.challenge;
  if (c) sections.push({ title: 'El encargo', blocks: [
    { type: 'subtitle', text: c.title + (c.level ? ' (nivel ' + LEVELS[c.level].toLowerCase() + ')' : '') },
    { type: 'text', text: c.brief },
    { type: 'pairs', pairs: evaluate(c, build).map(r => [r.text, !check ? 'Sin comprobar' : (r.ok ? 'Cumplido' : 'Sin cumplir') + ' (' + r.now + ')']) }
  ] });

  const notes = Object.entries(NOTE_TITLES).filter(([key]) => options.notes && clean(build.notes?.[key]));
  if (notes.length) sections.push({ title: 'Decisiones', blocks: notes.flatMap(([key, text]) => [
    { type: 'subtitle', text }, { type: 'text', text: clean(build.notes[key]) }]) });

  if (options.specs) sections.push({ title: 'Características de las piezas', blocks: lines.flatMap(({ comp }) => [
    { type: 'subtitle', text: comp.name, tag: CAT[comp.cat].name },
    { type: 'pairs', compact: true, pairs: SPEC_FIELDS[comp.cat].filter(([key]) => comp.specs[key] !== undefined)
      .map(([key, label, show]) => [label, String(show(comp.specs[key]))]) }]) });

  const pieces = build.items.filter(i => BY_ID[i.compId].cat !== 'os').length;
  return {
    title: clean(options.title) || 'Ordenador a medida',
    kicker: 'Informe y presupuesto',
    date: now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }),
    // No se ven en la página: van en las propiedades del archivo (autor y fecha de creación).
    author: clean(options.author),
    created: localStamp(now),
    people: [['Preparado por', clean(options.author)], ['Para', clean(options.client)]].filter(([, v]) => v),
    tiles: [['Total', money(total)], ['Piezas', String(pieces)], ['Consumo estimado', estimatePower(build).total + ' W'],
      // Sólo lo que ya se sabe al pulsar «Comprobar»: el informe no debe descubrir fallos.
      ['Compatibilidad', !check ? 'Sin comprobar' : check.errors ? 'Con errores' : check.warnings ? 'Con avisos' : 'Correcta']],
    lines: [...lines.map(({ comp, qty, amount }) => ({
      name: comp.name, detail: CAT[comp.cat].name + ' · ' + shortSummary(comp).replace('≤', 'hasta'),
      qty: String(qty), price: money(comp.price) + (comp.priceEst ? ' *' : ''), amount: money(amount) + (comp.priceEst ? ' *' : '')
    })), ...(labour ? [{ name: 'Montaje y configuración', detail: 'Mano de obra', qty: '1', price: money(labour), amount: money(labour) }] : [])],
    subtotals: options.vat ? (() => {
      const base = Math.round(total / (1 + VAT / 100) * 100) / 100;
      return [['Base imponible', money(base)], ['IVA (' + VAT + ' %)', money(total - base)]];
    })() : [],
    total: money(total),
    footnote: (estimated ? '* Precio estimado: no se ha encontrado en tienda. ' : '') + 'Precios orientativos de ' + PRICE_DATE +
      (options.vat ? ', con el IVA incluido' : '') + '. Pueden cambiar según la tienda y la fecha.',
    sections
  };
}
