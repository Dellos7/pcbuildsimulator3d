// Encaje físico del 3D: un montaje que la aplicación da por válido no puede
// tener piezas atravesadas, ni montado ni en la vista despiezada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { COMPONENTS } from '../js/data/catalog.js';
import { checkBuild } from '../js/compat.js';
import { MIRROR, planBuild } from '../js/scene/placement.js';
import { VIDEO_PORT_SIZE, rearIoLayout } from '../js/scene/ports.js';

// Las texturas se dibujan en un canvas; aquí sólo interesa la geometría.
const ctx2d = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {}, width: 10, data: new Uint8ClampedArray(4 * 512 * 512) }), set: (t, k, v) => (t[k] = v, true) });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const { arrangeTable, createPart, videoCable } = await import('../js/scene/parts.js');

const TOLERANCE = 0.5;                         // cm: holgura para conectores que sí se insertan
const by = cat => COMPONENTS.filter(c => c.cat === cat);
const items = ids => ids.map(compId => ({ compId }));
const seats = ids => Object.fromEntries(planBuild(items(ids)).parts.map((p, i) => [ids[i] + '#' + i, p.ctx.seat]));

function solids(group) {
  const boxes = [];
  (function walk(o) {
    if (o.userData.isFan) return;              // las palas quedan dentro del marco
    if (o.isMesh && !['TubeGeometry', 'PlaneGeometry'].includes(o.geometry.type)) boxes.push(new THREE.Box3().setFromObject(o));
    o.children.forEach(walk);
  })(group);
  return boxes;
}
// La geometría de una pieza sólo depende de la caja, la placa y su sitio: se
// calcula una vez y se reutiliza entre montajes para que la prueba sea rápida.
const cache = new Map();
function build3d(ids, explode = 0) {
  const { L, parts } = planBuild(items(ids));
  const base = parts.filter(p => ['case', 'motherboard'].includes(p.comp.cat)).map(p => p.comp.id).join();
  const groups = parts.map(({ comp, ctx }) => {
    const key = [base, comp.id, JSON.stringify({ ...ctx, gpuCable: 0, usedSlots: 0 })].join('|');
    if (!cache.has(key)) {
      const g = createPart(comp, L, ctx);
      arrangeTable([g], L);
      g.updateMatrixWorld(true);
      cache.set(key, { boxes: solids(g), dir: g.userData.explode });
    }
    const { boxes, dir } = cache.get(key), move = dir.clone().multiplyScalar(explode * 6);
    const moved = explode ? boxes.map(b => b.clone().translate(move)) : boxes;
    return { id: comp.id, cat: comp.cat, boxes: moved, all: moved.reduce((u, b) => u.union(b), new THREE.Box3()) };
  });
  return { L, groups };
}
function overlaps(groups) {
  const out = [], size = new THREE.Vector3();
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
    if (!groups[i].all.intersectsBox(groups[j].all)) continue;
    let worst = 0;
    for (const a of groups[i].boxes) for (const b of groups[j].boxes) {
      if (!a.intersectsBox(b)) continue;
      a.clone().intersect(b).getSize(size);
      worst = Math.max(worst, Math.min(size.x, size.y, size.z));
    }
    if (worst > TOLERANCE) out.push(groups[i].cat + '×' + groups[j].cat + ' ' + worst.toFixed(2) + ' (' + groups[i].id + ', ' + groups[j].id + ')');
  }
  return out;
}

/** Montajes sin incompatibilidades: cada caja con cada placa y cada refrigeración. */
function* validBuilds() {
  for (const box of by('case')) for (const mb of by('motherboard')) {
    if (!box.specs.formFactors.includes(mb.specs.formFactor)) continue;
    const cpu = by('cpu').find(c => c.specs.socket === mb.specs.socket && c.specs.igpu);
    const ram = by('ram').filter(r => r.specs.memType === mb.specs.memType).sort((a, b) => a.specs.heightMm - b.specs.heightMm)[0];
    const psus = by('psu').filter(p => box.specs.psuForm.includes(p.specs.formFactor) && p.specs.power.eps8 >= mb.specs.eps);
    const coolers = [null, ...by('cooler')];
    const gpus = [null, ...by('gpu')];
    for (const [n, cooler] of coolers.entries()) {
      // Desfase distinto por caja y placa: así pasan todas las gráficas y fuentes.
      const turn = n + by('case').indexOf(box) * 5 + by('motherboard').indexOf(mb) * 7;
      const gpu = gpus[turn % gpus.length], psu = psus[turn % psus.length];
      const fans = Math.max(0, box.specs.fanMounts - (cooler?.specs.radiator ? cooler.specs.fans : 0));
      const ids = [box, mb, cpu, cooler, gpu, psu].filter(Boolean).map(c => c.id)
        .concat(Array(mb.specs.memSlots).fill(ram.id), Array(mb.specs.m2Slots).fill('ssd-sn580-500'),
          Array(Math.min(box.specs.bays35, 2)).fill('hdd-blue-4t'), Array(Math.min(box.specs.bays25, 2)).fill('ssd-a400-480'),
          box.specs.bays525 ? ['odd-dvd'] : [], Array(Math.min(fans, 9)).fill('fan-p12'), ['monitor-hdmi']);
      const wrong = checkBuild({ items: items(ids) }).issues.filter(i => i.level === 'error' && !/potencia|conector|conectores/i.test(i.title));
      if (!wrong.length) yield ids;
    }
  }
}

const failuresAt = explode => {
  let n = 0; const failures = new Map(), tried = new Set();
  for (const ids of validBuilds()) {
    n++; ids.forEach(id => tried.add(id));
    for (const [id, seat] of Object.entries(seats(ids))) if (seat !== 'ok') failures.set(ids[0] + ': ' + seat + ' ' + id, ids[1]);
    const { L, groups } = build3d(ids, explode);
    if (!explode) for (const g of groups) {    // y todo cabe dentro de la caja (el enchufe asoma)
      if (['case', 'monitor'].includes(g.cat)) continue;
      if (g.all.max.x > L.right + 0.05 || g.all.min.x < -0.35 || g.all.max.y > L.box.h - 0.1
        || g.all.min.y < 0 || g.all.max.z > L.box.d + 0.15 || g.all.min.z < -0.3) failures.set(ids[0] + ': se sale ' + g.id, ids[1]);
    }
    for (const o of overlaps(groups.filter(g => g.cat !== 'case'))) failures.set(ids[0] + ': ' + o, ids[1]);
  }
  assert.ok(n > 300, 'sólo se han probado ' + n + ' montajes');
  for (const cat of ['case', 'motherboard', 'cooler', 'gpu', 'psu']) {
    assert.deepEqual(by(cat).filter(c => !tried.has(c.id)).map(c => c.id), [], 'sin probar en ' + cat);
  }
  return [...failures].map(f => f.join(' · '));
};
test('Ningún montaje válido tiene piezas atravesadas ni sin sitio', () => assert.deepEqual(failuresAt(0), []));
test('En la vista despiezada tampoco se atraviesan', () => assert.deepEqual(failuresAt(1), []));

test('En la vista despiezada la placa sale por el lado abierto, no detrás de la bandeja', () => {
  const { L, groups } = build3d(['case-4000d', 'mb-b650-tomahawk', 'cpu-7600x'], 1);
  assert.ok(groups[1].all.min.x > L.caseX0 + L.box.w);
  assert.ok(groups[2].all.min.x > groups[1].all.min.x);
});

test('Los elementos de la placa no sobresalen de su circuito', () => {
  for (const mb of by('motherboard')) {
    const { L, groups } = build3d([mb.id]), b = groups[0].all;
    assert.ok(b.min.y > L.mb.bottomY - 0.1, mb.name + ' por abajo');
    assert.ok(b.max.z < L.mb.rearZ + L.mb.d + 0.1, mb.name + ' por el frontal');
    assert.equal(L.m2Spots.length, mb.specs.m2Slots, mb.name + ' ranuras M.2');
  }
});

test('Lo que no coincide queda levantado y lo que no tiene ranura, fuera de la torre', () => {
  const wrong = ['case-h5flow', 'mb-b650m-k', 'cpu-14900k', 'cool-212', 'ram-ddr3-8', 'ram-fury16-5600', 'ram-fury16-5600', 'odd-dvd', 'exp-capture', 'gpu-4060'];
  assert.deepEqual(Object.values(seats(wrong)), ['ok', 'ok', 'loose', 'loose', 'loose', 'ok', 'table', 'table', 'table', 'ok']);
  const { L, groups } = build3d(wrong);
  for (const g of [groups[6], groups[7], groups[8]]) {
    assert.ok(g.all.min.x > L.caseX0 + L.box.w && Math.abs(g.all.min.y) < 0.01, g.id);
  }
  const right = build3d(['mb-z790a', 'cpu-14900k']).groups[1].all, loose = build3d(['mb-b650m-k', 'cpu-14900k']).groups[1].all;
  assert.ok(loose.max.x - right.max.x > 0.5);
});

test('Sin placa base, sus componentes esperan en la mesa; una fuente ATX no entra en Mini-ITX', () => {
  assert.deepEqual(Object.values(seats(['cpu-7600x', 'ram-fury16-5600', 'gpu-4060', 'ssd-980-500'])), Array(4).fill('table'));
  assert.equal(seats(['case-nr200', 'psu-cx550'])['psu-cx550#1'], 'table');
  assert.equal(seats(['case-nr200', 'psu-v850sfx'])['psu-v850sfx#1'], 'ok');
});

test('La placa guarda las proporciones reales: módulos de 133 mm, zócalo centrado y memoria hacia el frontal', () => {
  for (const mb of by('motherboard')) {
    const { L, parts } = planBuild(items([mb.id])), g = createPart(parts[0].comp, L, parts[0].ctx);
    assert.equal(L.ramLen, 13.3);
    assert.ok(solids(g).every(b => b.max.y < L.mb.topY + 0.1), mb.name + ' por arriba');
    if (mb.specs.formFactor === 'MiniITX') continue;
    const from = z => z - L.mb.rearZ;          // medido en fotos a escala: 133 mm y de 186 a 214 mm
    assert.ok(from(L.cpu.z) > 12 && from(L.cpu.z) < 13.5, mb.name);
    assert.ok(from(L.ramZ(0)) > 18 && from(L.ramZ(mb.specs.memSlots - 1)) < 21.5, mb.name);
  }
});

test('Dos módulos de RAM van en las ranuras 2 y 4 de una placa con cuatro', () => {
  const slots = planBuild(items(['mb-b650-tomahawk', 'ram-fury16-5600', 'ram-fury16-5600'])).parts.map(p => p.ctx.slot);
  assert.deepEqual(slots.slice(1), [1, 3]);
});

test('Ningún cable ni tubo atraviesa las chapas de la caja', () => {
  const out = new Map();
  for (const ids of validBuilds()) {
    const { L, parts } = planBuild(items(ids));
    for (const { comp, ctx } of parts.filter(p => ['psu', 'cooler'].includes(p.comp.cat))) {
      const g = createPart(comp, L, ctx);
      g.updateMatrixWorld(true);
      g.traverse(o => {
        if (o.geometry?.type !== 'TubeGeometry') return;
        const b = new THREE.Box3().setFromObject(o);
        const over = Math.max(L.caseX0 - b.min.x, b.max.x - L.right, 0.1 - b.min.y, b.max.y - L.box.h + 0.1, 0.1 - b.min.z, b.max.z - L.box.d + 0.85);
        if (over > 0) out.set(ids[0] + ' · ' + comp.id, over.toFixed(2) + ' cm con ' + ids[1]);
      });
    }
  }
  assert.deepEqual([...out], []);
});

test('Placa y gráfica llevan modelados los conectores de vídeo que dice su ficha', () => {
  const ports = id => {
    const { L, parts: [{ comp, ctx }] } = planBuild(items([id])), found = [];
    createPart(comp, L, ctx).traverse(o => { if (o.userData.videoPort) found.push(o.userData.videoPort); });
    return found;
  };
  for (const c of [...by('motherboard'), ...by('gpu')]) {
    assert.deepEqual([...new Set(ports(c.id))].sort(), [...c.specs.videoPorts].sort(), c.name);
  }
  for (const mb of by('motherboard')) {
    const { L } = planBuild(items([mb.id])), { gap, video } = rearIoLayout(mb.specs.wifi, mb.specs.videoPorts, L.io.h);
    assert.ok(gap > 0.1, mb.name + ': los puertos no caben en el panel');
    for (const p of video) assert.ok(p.v + VIDEO_PORT_SIZE[p.type].w / 2 < L.io.h, mb.name);
  }
});

test('Desde atrás se ven todas las salidas de vídeo: la caja no tapa ninguna', () => {
  const hidden = [], ray = new THREE.Raycaster(), at = new THREE.Vector3();
  for (const box of by('case')) for (const mb of by('motherboard')) {
    if (!box.specs.formFactors.includes(mb.specs.formFactor)) continue;
    const { L, parts } = planBuild(items([box.id, mb.id, 'gpu-4060']));
    const [shell, ...others] = parts.map(({ comp, ctx }) => createPart(comp, L, ctx));
    shell.updateMatrixWorld(true);
    for (const g of others) {
      g.updateMatrixWorld(true);
      g.traverse(o => {
        if (!o.userData.videoPort) return;
        o.getWorldPosition(at);
        ray.set(new THREE.Vector3(at.x, at.y, -20), new THREE.Vector3(0, 0, 1));
        ray.far = at.z + 20;
        if (ray.intersectObject(shell, true).length) hidden.push(box.id + ' · ' + mb.id + ' · ' + o.userData.videoPort);
      });
    }
  }
  assert.deepEqual(hidden, []);
});

test('El cable de la pantalla llega a su puerto sin atravesar la torre, o se queda suelto', () => {
  const wire = (ids, source, type) => {
    const { L, parts } = planBuild(items(ids)), groups = parts.map(({ comp, ctx }) => createPart(comp, L, ctx));
    const of = cat => groups[parts.findIndex(p => p.comp.cat === cat)] || null;
    const g = videoCable(of(source), of('monitor'), type, L);
    g.updateMatrixWorld(true);
    return { L, g, plugged: g.userData.plugged };
  };
  const bad = new Set(), p = new THREE.Vector3();
  for (const box of by('case')) for (const mb of by('motherboard')) {
    if (!box.specs.formFactors.includes(mb.specs.formFactor)) continue;
    for (const [source, comp] of [['motherboard', mb], ['gpu', by('gpu')[0]]]) for (const type of comp.specs.videoPorts) {
      const screen = by('monitor').find(m => m.specs.videoPorts.includes(type));
      const { L, g, plugged } = wire([box.id, mb.id, by('gpu')[0].id, screen.id], source, type);
      if (!plugged.every(Boolean)) bad.add('sin enchufar: ' + comp.id + ' ' + type);
      g.traverse(o => {
        if (o.geometry?.type !== 'TubeGeometry') return;
        const v = o.geometry.attributes.position;
        for (let i = 0; i < v.count; i++) {
          p.fromBufferAttribute(v, i);
          const inTower = p.x > L.caseX0 - 0.2 && p.x < L.caseX0 + L.box.w && p.y < L.box.h && p.z > -0.2 && p.z < L.box.d + 0.2;
          const inBase = p.y < 1.1 && p.x > L.caseCenterX - 8 && p.z > L.box.d + 2;
          if (inTower || inBase || p.y < -0.01) bad.add([box.id, mb.id, source, type, inTower ? 'torre' : inBase ? 'peana' : 'suelo'].join(' · '));
        }
      });
    }
  }
  assert.deepEqual([...bad], []);
  const base = ['case-h5flow', 'mb-b650m-k', 'monitor-hdmi'];
  assert.deepEqual(wire(base, 'motherboard', 'HDMI').plugged, [true, true]);
  assert.deepEqual(wire(base, 'motherboard', 'VGA').plugged, [true, false], 'la pantalla no tiene VGA');
  assert.deepEqual(wire(base, 'motherboard', 'DVI-D').plugged, [false, false]);
  assert.deepEqual(wire(base, 'gpu', 'HDMI').plugged, [false, true], 'no hay gráfica');
});

test('La torre no sale en espejo: puertos a la izquierda, memoria a la derecha y rótulos legibles', () => {
  const ids = ['case-h5flow', 'mb-b650-tomahawk', 'cpu', 'ram', 'gpu-4060', 'monitor-hdmi']
    .map(id => id.length > 3 ? id : by(id)[0].id);
  const { L, parts } = planBuild(items(ids)), rig = new THREE.Group();
  rig.scale.fromArray(MIRROR);
  rig.add(...parts.map(({ comp, ctx }) => createPart(comp, L, ctx)));
  rig.updateMatrixWorld(true);
  // Mirando por el cristal, hacia −X y con Y arriba, la derecha es −Z.
  const right = cat => {
    const g = rig.children[parts.findIndex(p => p.comp.cat === cat)];
    return -new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()).z;
  };
  let io = 0;
  rig.children[1].traverse(o => { if (o.userData.videoPort) io = -o.getWorldPosition(new THREE.Vector3()).z; });
  assert.ok(io < right('cpu') && right('cpu') < right('ram') && right('ram') < right('monitor'));

  // Un rótulo se lee si, visto de frente, su textura avanza a la derecha y hacia arriba.
  const reversed = [], corner = new THREE.Vector3();
  let checked = 0;
  rig.traverse(o => {
    if (o.geometry?.type !== 'PlaneGeometry' || !o.material.map) return;
    const { position, uv, normal } = o.geometry.attributes;
    const at = i => corner.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).clone();
    const a = at(1).sub(at(0)), b = at(2).sub(at(0));
    const du = i => uv.getX(i) - uv.getX(0), dv = i => uv.getY(i) - uv.getY(0);
    const facing = new THREE.Vector3().fromBufferAttribute(normal, 0)
      .applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(o.matrixWorld));
    checked++;
    if (a.cross(b).dot(facing) * (du(1) * dv(2) - du(2) * dv(1)) <= 0) reversed.push(o.parent.userData.videoPort || o.id);
  });
  assert.ok(checked > 8);
  assert.deepEqual(reversed, []);
});
