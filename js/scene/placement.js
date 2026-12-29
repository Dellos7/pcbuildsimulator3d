// ---------------------------------------------------------------------------
// Colocación: decide DÓNDE va cada pieza y si llega a encajar. No dibuja nada,
// así que las pruebas pueden comprobar que un montaje válido no se atraviesa.
//
// Coordenadas (1 unidad = 1 cm), mirando la torre por el lado del cristal:
//   X → hacia el cristal. Bandeja en X = 0, circuito de la placa en X = 0,8.
//   Y → altura. Y = 0 es el suelo de la caja.
//   Z → profundidad. Z = 0 es la trasera (puertos) y Z = fondo, el frontal.
// Estos tres ejes salen en espejo respecto a un PC real. La escena lo corrige
// reflejando Z (MIRROR): abierta por el lateral izquierdo, como en el taller,
// la torre tiene los puertos a la izquierda y el frontal a la derecha.
//
// Cada pieza acaba en uno de estos tres estados (ctx.seat):
//   'ok'    → en su sitio.
//   'loose' → apoyada donde tocaría, pero levantada: el conector no coincide.
//   'table' → fuera de la torre: no hay ranura, bahía o soporte para ella.
// Es una consecuencia visible, NO un aviso: el alumnado tiene que interpretarla.
// ---------------------------------------------------------------------------

import { BY_ID, adapterCables, keptCaseFans } from '../data/catalog.js';
import { allocateExpansion } from '../data/connectivity.js';

const DEFAULT_CASE = { w: 22, h: 45, d: 45 };
export const MIRROR = [1, 1, -1];     // escala del grupo que contiene todas las piezas
export const MB_PCB_X = 0.8;          // superficie de la placa base
export const MB_REAR_Z = 1.6;         // borde trasero de la placa base
const M2_Z = 12.2;                    // conector M.2, desde el borde trasero de la placa
const IO_RIGHT = 5.3;                 // borde del bloque de puertos traseros

const MB_SIZE = {
  'E-ATX':    { h: 33.0, d: 27.2 },
  'ATX':      { h: 30.5, d: 24.4 },
  'MicroATX': { h: 24.4, d: 24.4 },
  'MiniITX':  { h: 17.0, d: 17.0 }
};
const PSU_SIZE = { ATX: { w: 15, h: 8.6 }, SFX: { w: 12.5, h: 6.35 } };
export const psuSize = form => PSU_SIZE[form] || PSU_SIZE.ATX;
export const fanDepth = size => Math.max(1.6, size * 0.21);

/**
 * Puntos de anclaje del montaje a partir de la caja y la placa.
 *
 * Las alturas siguen el estándar ATX: el panel de puertos ocupa la parte alta
 * del canto trasero y las ranuras de expansión van JUSTO DEBAJO, separadas
 * 20,32 mm. Por eso la gráfica queda por debajo de la memoria. El zócalo, la
 * memoria y las M.2 están medidos sobre fotos de placas reales a escala.
 */
export function computeLayout(caseComp, mbComp) {
  const dims = caseComp ? caseComp.specs.dims : [DEFAULT_CASE.w, DEFAULT_CASE.h, DEFAULT_CASE.d];
  const box = { w: dims[0], h: dims[1], d: dims[2] };
  // Dónde lleva la fuente cada caja: abajo (torres modernas), arriba (torres
  // clásicas) o en el frontal (cajas Mini-ITX). Es un dato de la caja.
  const psuPos = caseComp?.specs.psuPos || 'bottom';
  // Lateral por donde van los cables: en Mini-ITX el hueco es mucho menor.
  const caseX0 = psuPos === 'front' ? -1.1 : -2.5;
  const right = caseX0 + box.w - 0.45;                        // cara interior del cristal
  const caseCenterX = caseX0 + box.w / 2;
  const psu = psuPos === 'top' ? { x: 0.1, y: box.h - PSU_SIZE.ATX.h - 0.5, z: 0.2 }
            : psuPos === 'front' ? { x: 0.9, y: 13.2, z: 21 }
            : { x: 0.1, y: 0.45, z: 0.2 };

  const form = mbComp ? mbComp.specs.formFactor : 'MicroATX';
  const mb = MB_SIZE[form];
  const itx = form === 'MiniITX';
  const mbTopY = psuPos === 'top' ? psu.y - 0.95 : box.h - (psuPos === 'front' ? 5.2 : 4.3);

  const ioH = itx ? 12.6 : 15.9;               // apertura de puertos traseros
  const ioTopY = mbTopY - (itx ? 1.5 : 0);
  const slot0 = ioTopY - ioH - 0.95;           // centro de la primera ranura PCIe
  const slotY = i => slot0 - i * 2.03;
  const boardSlots = Math.max(1, Math.min(7, Math.floor((slot0 - (mbTopY - mb.h) - 0.6) / 2.03) + 1));
  // La chapa trasera tiene las ranuras de la CAJA, no las de la placa montada.
  const admits = caseComp?.specs.formFactors || [];
  const caseSlots = Math.max(boardSlots, admits.includes('ATX') ? 7 : admits.includes('MicroATX') ? 4 : 1);

  const rearFan = right - IO_RIGHT >= 12
    ? { x: (IO_RIGHT + right) / 2, y: ioTopY - 6.3, r: 5.6 } : null;

  // Bahía de 5,25": arriba en las torres clásicas; si la fuente va abajo, queda
  // en la parte baja del frontal y los discos se apilan encima.
  const bays525 = caseComp?.specs.bays525 || 0;
  const opticalY = psuPos === 'top' ? box.h - 9.4 : 0.6;
  const driveY0 = bays525 && psuPos !== 'top' ? opticalY + 4.7 : 1.0;
  const front = {
    y0: bays525 && psuPos !== 'top' ? opticalY + 4.8 : 1.2,
    y1: bays525 && psuPos === 'top' ? opticalY - 0.3 : box.h - 1.5
  };

  // Unidades de 2,5": atornilladas a la bandeja, por delante de la placa.
  const ssdZ = MB_REAR_Z + mb.d + 4;
  const upright = box.d - ssdZ < 12;
  const ssdPitch = upright ? 10.4 : 7.2;
  const ssdY0 = Math.max(1.5, Math.min(14, box.h - 2 - ssdPitch * (caseComp?.specs.bays25 || 1)));

  return {
    box, right, caseCenterX, itx, psuPos, psu, opticalY, front, rearFan,
    caseX0,
    drive: { x: 1.1, z: box.d - 4.2 - 14.7, y: i => driveY0 + i * 3.0, y0: driveY0 },
    ssd: { z: ssdZ, upright, y: i => ssdY0 + i * ssdPitch },
    mb: { ...mb, topY: mbTopY, bottomY: mbTopY - mb.h, rearZ: MB_REAR_Z, pcbX: MB_PCB_X },
    io: { h: ioH, topY: ioTopY, centerY: ioTopY - ioH / 2 },
    cpu: { x: MB_PCB_X, y: mbTopY - 7.5, z: MB_REAR_Z + (itx ? 7.0 : 12.5) },
    // Memoria: ranuras por delante del zócalo, con el módulo hacia el cristal.
    ramZ: i => MB_REAR_Z + (itx ? 13.9 + i * 1.02 : (mbComp?.specs.memSlots === 2 ? 19.2 : 18.3) + i * 0.93),
    ramTopY: mbTopY - 0.7,
    ramLen: 13.3,
    slotY,
    cardY: i => slotY(i) + 0.6,                // la carta apoya 6 mm sobre el centro
    caseSlots,
    m2Spots: m2Spots(mbComp, { slotY, boardSlots, itx })
  };
}

/**
 * Sitio de cada ranura M.2: sobre la PCIe principal, en los huecos entre
 * ranuras PCIe o, en Mini-ITX, en dos pisos. `z` es la del conector, que mira
 * a los puertos: la unidad queda tumbada entre él y el borde trasero.
 */
function m2Spots(mbComp, { slotY, boardSlots, itx }) {
  const z = MB_REAR_Z + M2_Z;
  const count = mbComp ? mbComp.specs.m2Slots : 1;
  const used = new Set((mbComp?.specs.pcieSlots || []).map(s => s.index));
  const spots = [{ y: slotY(0) + 1.9, z, lift: 0 }];
  let last = -1;
  for (let i = 1; i < boardSlots; i++) {
    if (!used.has(i) && i - last >= 2) { spots.push({ y: slotY(i), z, lift: 0 }); last = i; }
  }
  if (itx) spots.push({ y: slotY(0) + 1.9, z, lift: 1.1 });
  return spots.slice(0, count);
}

/** Radiador de la refrigeración líquida: frontal en torres, techo en Mini-ITX. */
function radiatorSpot(L, cooler) {
  const len = cooler.specs.radiator / 10;
  const width = len / cooler.specs.fans + 0.4;
  if (L.psuPos === 'front') {
    return { top: true, len, width, x: L.right - width / 2, y: L.box.h - 4, z: 4 + len / 2 };
  }
  // Pegado arriba: debajo quedan libres los discos y, si cabe, otro ventilador.
  const y0 = Math.max(0.4, L.box.h - len - 0.7);
  return { top: false, len, width, x: L.caseCenterX, y: y0 + len / 2, y0, z: L.box.d - 5.6 };
}

/**
 * Reparte los ventiladores por los huecos de la caja, en el orden habitual:
 * salida trasera, entrada frontal y techo. Devuelve null si ya no quedan huecos.
 */
function allocateFans(L, caseComp, cooler, fans) {
  const rad = cooler?.specs.radiator ? cooler : null;
  const free = caseComp.specs.fanMounts - (rad ? rad.specs.fans : 0);
  const itx = L.psuPos === 'front';
  const topLimit = rad && !itx ? L.box.d - 8.6 : L.box.d - 4.3;
  const columns = L.right - 1.7 >= 23.8 ? [7.7, L.right - 6] : [L.caseCenterX];
  let rearUsed = !L.rearFan, frontY = itx ? Infinity : L.front.y0, bottomZ = itx ? 1 : Infinity;
  const frontEnd = rad && !itx ? Math.min(L.front.y1, radiatorSpot(L, rad).y0 - 0.1) : L.front.y1;
  const topZ = columns.map(() => (L.psuPos === 'top' || (rad && itx)) ? Infinity : 1);
  let outZ = 1;
  return fans.map((f, i) => {
    if (i >= free) return null;
    const s = f.specs.sizeMm / 10, t = fanDepth(s);
    if (!rearUsed && L.right - IO_RIGHT >= s) {
      rearUsed = true;
      return { side: 'rear', x: L.rearFan.x, y: L.rearFan.y, z: 0.25 + t / 2 };
    }
    if (frontY + s <= frontEnd) {
      const y = frontY + s / 2; frontY += s + 0.2;
      return { side: 'front', x: L.caseCenterX, y, z: L.box.d - 2.6 };
    }
    const col = s > 12 && columns.length > 1 ? -1 : topZ.findIndex(z => z + s <= topLimit);
    if (col >= 0) {
      const z = topZ[col] + s / 2; topZ[col] += s + 0.2;
      return { side: 'top', x: columns[col], y: L.box.h - 2.4, z };
    }
    if (bottomZ + s <= topLimit) {
      const z = bottomZ + s / 2; bottomZ += s + 0.2;
      return { side: 'bottom', x: L.caseCenterX, y: 0.3 + t / 2, z };
    }
    const z = outZ + s / 2; outZ += s + 0.2;           // sobre el techo, por fuera
    return { side: 'top', x: L.caseCenterX, y: L.box.h + 0.1 + t / 2, z };
  });
}

/** Cables que la fuente puede llevar de verdad hasta la gráfica. */
function canPowerGpu(psu, gpu) {
  const need = gpu?.specs.power, has = psu.specs.power || {};
  if (!need) return false;
  if (need.vhpwr) return !!has.vhpwr || (has.pcie8 || 0) >= adapterCables(need);
  return (has.pcie8 || 0) >= (need.pcie8 || 0);
}

/**
 * Plan completo del montaje.
 * @param {Array<{uid?:string, compId:string}>} items
 * @returns {{L: object, parts: Array<{item: object, comp: object, ctx: object}>}}
 */
export function planBuild(allItems) {
  const items = allItems.filter(i => BY_ID[i.compId].cat !== 'os');   // el software no ocupa sitio
  const comps = items.map(i => BY_ID[i.compId]);
  const of = cat => comps.filter(c => c.cat === cat);
  const [box, mb, gpu, cpu, cooler] = ['case', 'motherboard', 'gpu', 'cpu', 'cooler'].map(c => of(c)[0] || null);
  const L = computeLayout(box, mb);

  const gpuSeated = !!(gpu && mb && mb.specs.pcieX16 > 0);
  const allocation = allocateExpansion(mb, gpu, of('expansion'));
  // Primero los ventiladores que trae la caja; los añadidos usan lo que queda.
  const caseFans = keptCaseFans(box, cooler, of('fan').length);
  const allSpots = box ? allocateFans(L, box, cooler, [...caseFans.map(sizeMm => ({ specs: { sizeMm } })), ...of('fan')]) : [];
  const fanSpots = allSpots.slice(caseFans.length);
  const cpuLoose = !!(cpu && mb && cpu.specs.socket !== mb.specs.socket);
  // Dos módulos van en las ranuras 2 y 4 (una por canal), como indican los manuales.
  const dimmOrder = mb?.specs.memSlots === 4 ? [1, 3, 0, 2] : [0, 1, 2, 3];

  const usedSlots = new Set();
  // La chapa de la gráfica ocupa dos ranuras aunque el disipador tape más.
  if (gpuSeated) for (let i = 0; i < Math.min(2, gpu.specs.slots); i++) usedSlots.add(i);
  for (const s of allocation.assignments.values()) usedSlots.add(s.index);

  const nth = {};
  const parts = items.map((item, n) => {
    const comp = comps[n], s = comp.specs;
    const key = comp.cat === 'storage' ? s.kind : comp.cat;
    const index = (nth[key] = (nth[key] ?? -1) + 1);
    const ctx = { seat: 'ok', index };
    const seat = (ok, loose) => { ctx.seat = !ok ? 'table' : loose ? 'loose' : 'ok'; };

    switch (comp.cat) {
      case 'case':
        ctx.usedSlots = usedSlots;
        ctx.optical = of('optical').length > 0;
        ctx.fans = caseFans.map((sizeMm, i) => ({ sizeMm, mount: allSpots[i] })).filter(x => x.mount);
        break;
      case 'cpu': seat(!!mb, cpuLoose); break;
      case 'cooler':
        // Sin CPU no hay nada que refrigerar: el disipador se apoya sobre ella.
        seat(!!mb && !!cpu, cpuLoose || (cpu && !s.sockets.includes(cpu.specs.socket)));
        ctx.lift = cpuLoose ? 1.6 : 0.8;
        if (s.radiator) ctx.radiator = radiatorSpot(L, comp);
        break;
      case 'ram':
        seat(!!mb && index < mb.specs.memSlots, mb && s.memType !== mb.specs.memType);
        ctx.slot = ctx.seat === 'table' ? 0 : dimmOrder[index];
        break;
      case 'gpu': seat(gpuSeated); break;
      case 'expansion': {
        const slot = allocation.assignments.get(index);
        seat(!!mb && !!slot);
        ctx.slot = slot?.index ?? 0;
        break;
      }
      case 'storage':
        if (s.kind === 'nvme') {
          seat(!!mb && index < L.m2Spots.length);
          ctx.spot = L.m2Spots[index] || { y: L.slotY(0) + 1.9, z: MB_REAR_Z + M2_Z, lift: 0 };
        } else seat(!!box && index < (s.kind === 'hdd' ? box.specs.bays35 : box.specs.bays25));
        if (ctx.seat === 'table') ctx.index = 0;
        break;
      case 'optical': seat(!!box && box.specs.bays525 > 0); break;
      case 'fan':
        ctx.mount = fanSpots[index] || { side: 'top', x: 0, y: 0, z: 0 };
        seat(!!fanSpots[index]);
        break;
      case 'psu':
        // El soporte Mini-ITX es más pequeño: una fuente ATX no entra.
        seat(L.psuPos !== 'front' || s.formFactor === 'SFX');
        ctx.mbCables = ctx.seat === 'ok' && !!mb;
        ctx.gpuCable = ctx.mbCables && gpuSeated && canPowerGpu(comp, gpu) ? gpu : null;
        break;
    }
    return { item, comp, ctx };
  });
  return { L, parts };
}
