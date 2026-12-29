// ---------------------------------------------------------------------------
// Construcción de las piezas 3D y colocación dentro de la torre.
//
// El sistema de coordenadas y el sitio de cada pieza están en placement.js.
//
// Las medidas se toman de las especificaciones reales del catálogo, así que
// una gráfica demasiado larga o un disipador demasiado alto SE VEN salir de
// la caja: ése es el objetivo didáctico.
//
// Cada pieza se construye con chapas recortadas, tornillos, conectores y
// etiquetas para que el alumnado reconozca el componente real al verlo.
// ---------------------------------------------------------------------------

import * as THREE from '../../vendor/three.module.min.js';
import * as M from './materials.js';
import { describePorts } from '../data/connectivity.js';
import { MB_PCB_X, fanDepth, psuSize } from './placement.js';
import { drawScreen } from './screen.js';
import { IO_WIDTH, VIDEO_PORT_SIZE, gpuPortLayout, rearIoLayout } from './ports.js';

// Un toque del color de la marca ayuda a distinguir las piezas de un vistazo.
const BRAND_COLOR = {
  NVIDIA: '#76b900', AMD: '#c8102e', Intel: '#0071c5', Corsair: '#ffd400',
  'G.Skill': '#c02b2b', Kingston: '#d43a2f', Crucial: '#1e7fc2', Noctua: '#cc7a52',
  MSI: '#e01f26', ASUS: '#2f6ee0', Gigabyte: '#f26722', NZXT: '#4a90d9',
  ASRock: '#1f8ac0', Samsung: '#2f57c4', 'Western Digital': '#0389d2',
  Seagate: '#6ebe4a', 'Cooler Master': '#7a3fb0', 'be quiet!': '#e07b39',
  Arctic: '#2a9fd6', 'Fractal Design': '#6b7480', 'Lian Li': '#5a626c',
  Seasonic: '#e0a33d', 'TP-Link': '#3fb6c8', Creative: '#e2231a',
  Elgato: '#1c9bd4', LG: '#a50034', Genérica: '#8a8f97'
};
const brandOf = c => BRAND_COLOR[c.brand] || '#7f8a99';

/** Oscurece un color: el interior de una torre nunca es tan claro como el exterior. */
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = i => Math.round(((n >> (16 - i * 8)) & 255) * f);
  return 'rgb(' + ch(0) + ',' + ch(1) + ',' + ch(2) + ')';
}

// ------------------------------------------------------------------ materiales

function mat(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: o.rough ?? 0.6,
    metalness: o.metal ?? 0.1,
    envMapIntensity: o.env ?? 1,
    side: o.side || THREE.FrontSide,
    map: o.map || null,
    roughnessMap: o.roughMap || null,
    alphaMap: o.alphaMap || null
  });
  if (o.opacity !== undefined) { m.transparent = true; m.opacity = o.opacity; }
  if (o.alphaMap) { m.transparent = true; m.alphaTest = 0.5; }
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); }
  return m;
}

const steel   = (c, o = {}) => mat(c, { metal: 0.85, rough: 0.45, roughMap: M.brushedRough(o.rep || 0.4), ...o });
const alu     = (c, o = {}) => mat(c, { metal: 0.95, rough: 0.3, ...o });
const plastic = (c, o = {}) => mat(c, { metal: 0.02, rough: 0.7, roughMap: M.grainRough(2), ...o });
const rubber  = (c, o = {}) => mat(c, { metal: 0, rough: 0.92, ...o });
const gold    = (o = {}) => mat('#d8b468', { metal: 1, rough: 0.3, ...o });
const pcbMat  = (c, o = {}) => mat('#e4e8ec', { map: M.pcbTexture(c), metal: 0.06, rough: 0.78, ...o });
// Metal pintado: refleja bastante menos que el aluminio desnudo, que si no
// sale blanco en cuanto le da la luz (carcasas de gráficas, chapas negras…).
const painted = (c, o = {}) => mat(c, { metal: 0.55, rough: 0.5, ...o });

// ----------------------------------------------------------------- utilidades

/** Caja con los cantos matados, colocada por su esquina inferior trasera. */
function bx(g, x, y, z, w, h, d, material, opts = {}) {
  const m = new THREE.Mesh(M.roundedBox(w, h, d, opts.radius ?? 0.08), material);
  m.position.set(x + w / 2, y + h / 2, z + d / 2);
  m.castShadow = opts.shadow !== false;
  m.receiveShadow = opts.shadow !== false;
  g.add(m);
  return m;
}

/**
 * La escena se dibuja reflejada (MIRROR, en placement.js). Invertir aquí la
 * textura hace que los rótulos se lean al derecho una vez reflejados.
 */
function readable(geometry) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  return geometry;
}

/** Caja recta con coordenadas de textura normales (para piezas texturizadas). */
function tex(g, x, y, z, w, h, d, material, opts = {}) {
  const m = new THREE.Mesh(readable(new THREE.BoxGeometry(w, h, d)), material);
  m.position.set(x + w / 2, y + h / 2, z + d / 2);
  m.castShadow = opts.shadow !== false;
  m.receiveShadow = opts.shadow !== false;
  g.add(m);
  return m;
}

function cyl(r, h, material, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), material);
  m.castShadow = true;
  return m;
}

/**
 * Chapa plana con recortes, colocada en el mundo por su centro.
 * `axis` es el eje de la normal. Los recortes se dan en coordenadas del mundo
 * de los dos ejes del plano, así no hay que pelearse con los signos.
 */
function panel(g, axis, center, uSize, vSize, thick, material, cutouts = [], radius = 0.25) {
  const [cx, cy, cz] = center;
  const local = cutouts.map(c => {
    const o = { round: c.round };
    if (axis === 'z') { o.x = c.x - cx; o.y = c.y - cy; }
    else if (axis === 'x') { o.x = -(c.z - cz); o.y = c.y - cy; }
    else { o.x = c.x - cx; o.y = -(c.z - cz); }
    if (c.r !== undefined) o.r = c.r; else { o.w = c.w; o.h = c.h; }
    return o;
  });
  const m = new THREE.Mesh(M.plate(uSize, vSize, thick, local, radius), material);
  m.position.set(cx, cy, cz);
  if (axis === 'x') m.rotation.y = Math.PI / 2;
  if (axis === 'y') m.rotation.x = -Math.PI / 2;
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
  return m;
}

const FACE = {
  '+x': m => { m.rotation.y = Math.PI / 2; },
  '-x': m => { m.rotation.y = -Math.PI / 2; },
  '+y': m => { m.rotation.x = -Math.PI / 2; },
  '-y': m => { m.rotation.x = Math.PI / 2; },
  '+z': () => {},
  '-z': m => { m.rotation.y = Math.PI; }
};

/** Etiqueta / serigrafía pegada sobre una cara: da escala y "marca" a la pieza. */
function decal(g, face, x, y, z, w, h, texture, opts = {}) {
  const geo = new THREE.PlaneGeometry(w, h);
  if (!opts.upright) readable(geo);
  if (opts.rot) geo.rotateZ(opts.rot);        // el texto sigue el lado largo de la pieza
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: texture, transparent: true, roughness: opts.rough ?? 0.75, metalness: opts.metal ?? 0,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
  }));
  FACE[face](m);
  m.position.set(x, y, z);
  g.add(m);
  return m;
}

/** Tornillo avellanado: cuatro de éstos hacen que una chapa parezca chapa. */
function screw(g, face, x, y, z, r = 0.22) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.12, 10), alu('#8d949e', { rough: 0.35 }));
  if (face === 'x') m.rotation.z = Math.PI / 2;
  if (face === 'z') m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  g.add(m);
  return m;
}

/** Curva suave que no sale del hueco disponible: al llegar a una chapa, se apoya en ella. */
class CableCurve extends THREE.CatmullRomCurve3 {
  constructor(points, room) { super(points); this.room = room; }
  getPoint(t, target) {
    const p = super.getPoint(t, target);
    return this.room ? this.room.clampPoint(p, p) : p;
  }
}

/** Interior de la torre, para que ningún cable la atraviese. */
const insideCase = L => new THREE.Box3(new THREE.Vector3(L.caseX0, 0.15, 0.15),
  new THREE.Vector3(L.right, L.box.h - 0.15, L.box.d - 0.9));

/** Cable trenzado siguiendo una curva suave entre dos puntos. */
function cable(g, points, radius, color, room, segments = 30) {
  const curve = new CableCurve(points.map(p => new THREE.Vector3(p[0], p[1], p[2])),
    room?.clone().expandByScalar(-radius - 0.05));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 8, false),
    rubber(color, { rough: 0.85 }));
  m.castShadow = true;
  m.userData.isCable = true;                   // se esconden en la vista despiezada
  g.add(m);
  return m;
}

/**
 * Conector de vídeo de verdad, reconocible por su forma: HDMI con las esquinas
 * de abajo recortadas, DisplayPort con una sola, y VGA y DVI en «D» con tornillos.
 * Mira hacia la trasera de la torre; `upright` lo pone de pie.
 */
function videoPort(g, type, x, y, z, upright = false) {
  const { w, h } = VIDEO_PORT_SIZE[type], dsub = type === 'VGA' || type === 'DVI-D';
  const port = new THREE.Group();
  const sw = type === 'VGA' ? 1.8 : type === 'DVI-D' ? 2.55 : w, sh = dsub ? h * 0.74 : h;
  const corners = grow => {
    const a = sw / 2 + grow, b = sh / 2 + grow;
    if (type === 'HDMI') return [[-a, b], [a, b], [a, -b * 0.15], [a * 0.76, -b], [-a * 0.76, -b], [-a, -b * 0.15]];
    if (type === 'DisplayPort') return [[-a, b], [a, b], [a, -b], [-a + 0.24, -b], [-a, -b + 0.24]];
    return [[-a, b], [a, b], [a * 0.88, -b], [-a * 0.88, -b]];
  };
  const outline = grow => corners(grow).map(([px, py]) => new THREE.Vector2(px, py));
  const nickel = () => alu('#d3d8df', { rough: 0.3 });
  if (dsub) {                                    // base atornillada
    bx(port, -w / 2, -h / 2, 0, w, h, 0.12, type === 'VGA' ? plastic('#2563b8') : nickel(), { radius: 0.03, shadow: false });
    for (const side of [-1, 1]) screw(port, 'z', side * (w / 2 - 0.27), 0, 0.16, 0.17);
  }
  const shell = new THREE.Shape(outline(0));
  shell.holes.push(new THREE.Path(outline(-0.07).reverse()));
  port.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shell, { depth: 0.24, bevelEnabled: false }), nickel()));
  const face = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline(-0.05))),
    plastic({ VGA: '#2f74cf', 'DVI-D': '#eef1f4' }[type] || '#0c0e12'));
  face.position.z = 0.14;
  port.add(face);
  decal(port, '+z', 0, 0, 0.16, sw * 0.88, sh * 0.8, M.videoPinsTexture(type), { upright: true });
  port.scale.x = -1;                             // la forma de cada conector no puede salir en espejo
  port.rotation.set(0, Math.PI, upright ? Math.PI / 2 : 0);
  port.position.set(x, y, z);
  port.userData.videoPort = type;
  g.add(port);
}

/**
 * Mete todo el contenido de `g` en un grupo que pivota sobre `point`: así se
 * levanta o se inclina una pieza que no llega a entrar en su conector.
 */
function pivotAbout(g, point, lift, rotation) {
  const pivot = new THREE.Group(), holder = new THREE.Group();
  holder.add(...g.children);
  holder.position.set(-point[0], -point[1], -point[2]);
  pivot.add(holder);
  pivot.position.set(point[0] + lift, point[1], point[2]);
  pivot.rotation.set(...rotation);
  g.add(pivot);
}

/** Subgrupo situado en una ranura M.2: el origen es el conector y crece en +Z, hacia los puertos. */
function m2Group(g, spot) {
  const m = new THREE.Group();
  m.position.set(MB_PCB_X + spot.lift, spot.y, spot.z);
  m.rotation.x = Math.PI;
  g.add(m);
  return m;
}

/** Coloca un ventilador en su hueco: los del techo y el suelo van tumbados. */
function mountFan(fan, { side, x, y, z }) {
  if (side === 'top' || side === 'bottom') fan.rotation.x = Math.PI / 2;
  fan.position.set(x, y, z);
  return fan;
}

// ------------------------------------------------------------- ventiladores

/** Pala de ventilador: perfil barrido y retorcido en hélice, no una tablilla. */
function bladeGeometry(r0, r1, sweep, span, pitch) {
  const shape = new THREE.Shape();
  const pts = [], N = 8;
  for (let i = 0; i <= N; i++) {
    const t = i / N, rr = r0 + (r1 - r0) * t, a = sweep * t;
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  for (let i = N; i >= 0; i--) {
    const t = i / N, rr = r0 + (r1 - r0) * t, a = sweep * t + span * (1 - 0.45 * t);
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false, curveSegments: 1 });
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {                     // torsión helicoidal
    const x = pos.getX(i), y = pos.getY(i), rr = Math.hypot(x, y);
    const t = Math.min(1, Math.max(0, (rr - r0) / (r1 - r0)));
    let rel = Math.atan2(y, x) - sweep * t;
    while (rel < -Math.PI) rel += Math.PI * 2;
    while (rel > Math.PI) rel -= Math.PI * 2;
    pos.setZ(i, pos.getZ(i) + pitch * rel * rr);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Ventilador completo: marco cuadrado con el agujero circular, buje, nueve
 * palas y los brazos traseros. El rotor va en un grupo aparte para que gire
 * él solo y el marco se quede quieto.
 */
function fanMesh(size, opts = {}) {
  const g = new THREE.Group();
  const r = size / 2;
  const depth = fanDepth(size);
  const frameCol = opts.frame || '#24282e';
  const bladeCol = opts.blade || '#31363d';

  const frame = new THREE.Mesh(M.plate(size, size, depth, [{ x: 0, y: 0, r: r * 0.95 }], size * 0.09),
    plastic(frameCol));
  frame.castShadow = true; frame.receiveShadow = true;
  g.add(frame);
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {   // taladros de montaje
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.035, size * 0.035, depth + 0.05, 8),
      plastic('#15181c'));
    hole.rotation.x = Math.PI / 2;
    hole.position.set(sx * r * 0.82, sy * r * 0.82, 0);
    g.add(hole);
  }

  const rotor = new THREE.Group();
  rotor.userData.isFan = true;
  const hub = cyl(r * 0.3, depth * 0.75, plastic(opts.hub || '#1b1e23'), 20);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  const bladeGeo = bladeGeometry(r * 0.3, r * 0.93, 0.5, 0.78, 0.30);
  const bladeMat = plastic(bladeCol, { rough: 0.45, opacity: opts.opacity });
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(bladeGeo, bladeMat);
    b.rotation.z = i / 9 * Math.PI * 2;
    b.position.z = -depth * 0.12;
    rotor.add(b);
  }
  const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.29, 20), plastic(opts.hub || '#14171b', { rough: 0.35 }));
  cap.position.z = depth * 0.38 + 0.01;
  rotor.add(cap);
  if (opts.logo) {
    const l = new THREE.Mesh(new THREE.CircleGeometry(r * 0.18, 16),
      mat(opts.logo, { rough: 0.4, metal: 0.3 }));
    l.position.z = depth * 0.38 + 0.02;
    rotor.add(l);
  }
  g.add(rotor);

  for (let i = 0; i < 4; i++) {                                    // brazos traseros
    const arm = new THREE.Mesh(new THREE.BoxGeometry(r * 0.9, 0.18, 0.3), plastic(frameCol));
    arm.position.set(Math.cos(i / 4 * Math.PI * 2) * r * 0.55, Math.sin(i / 4 * Math.PI * 2) * r * 0.55,
      -depth * 0.36);
    arm.rotation.z = i / 4 * Math.PI * 2;
    g.add(arm);
  }
  if (opts.rgb) {                                                  // anillo difusor
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, 0.16, 8, 40),
      mat('#dfe5ec', { rough: 0.35 }));                            // apagado, es plástico blanco
    ring.position.z = depth * 0.42;
    g.add(ring);
    const glow = litOnly(new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, 0.19, 8, 60),
      new THREE.MeshBasicMaterial({ map: M.rainbowTexture(), toneMapped: false })), 'rgbSpin');
    glow.position.z = depth * 0.42;
    g.add(glow);
    for (const side of [1, -1]) {                                  // el resplandor se ve por las dos caras
      const halo = litOnly(new THREE.Mesh(new THREE.PlaneGeometry(size * 0.98, size * 0.98),
        new THREE.MeshBasicMaterial({ map: M.rgbHaloTexture(), transparent: true, depthWrite: false,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })), 'rgbSpin');
      halo.position.z = side * (depth * 0.5 + 0.04);
      g.add(halo);
    }
  }
  return g;
}

/** Luz que sólo se ve con el equipo encendido (scene.js cambia `visible`). */
function litOnly(mesh, animation) {
  mesh.visible = false;
  mesh.userData.litOnly = true;
  if (animation) mesh.userData[animation] = true;
  return mesh;
}

/** Bloque de aletas de aluminio: láminas finas separadas unos 2 mm. */
function finStack(g, x0, x1, y, z, height, depthZ, color) {
  const count = Math.max(6, Math.floor((x1 - x0) / 0.24));
  const geo = new THREE.BoxGeometry(0.07, height, depthZ);
  const material = alu(color, { rough: 0.32 });
  for (let i = 0; i < count; i++) {
    const fin = new THREE.Mesh(geo, material);
    fin.position.set(x0 + (i + 0.5) * ((x1 - x0) / count), y, z);
    g.add(fin);   // las aletas no proyectan sombra: son cientos y no se nota
  }
}

// --------------------------------------------------------- piezas concretas

const PCIE_Z = 4.2;                            // inicio de las ranuras PCIe desde el borde trasero de la placa

// Aspecto de cada placa, visto en fotos del fabricante. `sink` es el color de los
// disipadores, `chip` el del chipset si es otro, `vrm: 0` indica que las fases van
// al aire y `stripes` es el color de las franjas de la serigrafía.
const BOARD_LOOK = {
  'mb-b650m-k': { sink: '#b4bac1', stripes: '#c9cdd2' },
  'mb-b650m-pro-rs': { sink: '#b4bac1', stripes: '#c9cdd2' },
  'mb-a320m': { chip: '#b4bac1', stripes: '#aeb3b9', vrm: 0 },
  'mb-z790a': { sink: '#b4bac1', stripes: '#7f868e' },
  'mb-z690-ud-ddr4': { sink: '#4a4f56', stripes: '#4b5057' },
  'mb-b760m-p': { vrm: 0 },
  'mb-h610m': { vrm: 0 },
  'mb-h110m': { chip: '#c4ae7c', vrm: 0 }
};

/** Rótulos de la serigrafía, en centímetros desde la esquina de los puertos. */
function boardLabels(c, L) {
  const s = c.specs, { h, d, topY, rearZ } = L.mb, itx = L.itx, big = !itx && h > 25;
  const model = c.name.replace(c.brand, '').replace(/\s*\(.*\)/, '').trim().toUpperCase();
  const cpuZ = L.cpu.z - rearZ, ramZ = i => L.ramZ(i) - rearZ, below = topY - L.ramTopY + L.ramLen + 1.6;
  const at = y => topY - y;
  const dimm = s.memSlots === 4 ? ['A1', 'A2', 'B1', 'B2'] : ['A1', 'B1'];
  const pcie = {};
  return [
    { text: model, z: itx ? 11.9 : 16.7, y: 7.4, size: itx ? 0.6 : 0.85, up: true, room: 11 },
    { text: 'SOCKET ' + s.socket, z: cpuZ, y: itx ? 3 : 3.2, size: 0.28 },
    { text: 'CPU_FAN', z: itx ? 12.5 : 15.3, y: 1.1, size: 0.26 },
    ...dimm.map((name, i) => ({ text: 'DIMM_' + name, z: ramZ(i), y: below, size: 0.26, up: true })),
    { text: 'ATX_PWR', z: d - 1.65, y: itx ? 6.9 : 10.4, size: 0.28, up: itx },
    ...s.pcieSlots.map(({ size, index }) => {
      pcie[size] = (pcie[size] || 0) + 1;
      return { text: 'PCIEX' + size + '_' + pcie[size], z: itx ? 7.6 : 2.9, y: at(L.slotY(index)) + (itx ? 0.95 : 0), size: 0.3 };
    }),
    ...L.m2Spots.slice(0, itx ? 1 : 9).map((m, i) => ({ text: 'M.2_' + (i + 1), z: itx ? 2.9 : 13.6, y: at(m.y), size: 0.3 })),
    ...(itx ? [
      { text: 'F_AUDIO', z: 5.05, y: h - 0.8, size: 0.24 },
      { text: 'F_PANEL', z: 12.05, y: h - 0.8, size: 0.24 }
    ] : [
      { text: 'CPU_PWR', z: 4.7, y: 1.3, size: 0.24 },
      { text: 'BATTERY', z: 14.9, y: 23.05, size: 0.24 },
      { text: 'AUDIO', z: 1.6, y: h - 3.2, size: 0.3 },
      { text: 'F_AUDIO', z: 2.05, y: h - 0.95, size: 0.24 },
      { text: 'F_PANEL', z: 23.5, y: h - 0.95, size: 0.24 },
      { text: 'USB_3', z: 22.9, y: 12.1, size: 0.26, up: true },
      { text: 'SATA6G', z: big ? 22.75 : 19.6, y: big ? 18.0 : h - 0.95, size: 0.28, up: false }
    ])
  ];
}

const builders = {

  // ------------------------------------------------------------------ CAJA
  case(c, L, ctx) {
    const g = new THREE.Group();
    const { w, h, d } = L.box;
    const x0 = L.caseX0, x1 = x0 + w, cx = x0 + w / 2;
    const col = c.color;
    const inner = shade(col, 0.42);              // interior mate, como en las torres reales
    const chassis = () => steel(inner, { rep: 0.35 });
    const t = 0.15;

    // Suelo con la rejilla de la fuente, y patas de goma.
    panel(g, 'y', [cx, t / 2, d / 2], w, d, t, chassis(),
      L.psuPos === 'bottom' ? [{ x: L.psu.x + 7.5, z: 7.5, w: 13, h: 12 }] : []);
    panel(g, 'y', [cx, 0.1, d / 2], w, d, 0.06, steel('#3b4048', { alphaMap: M.honeycombAlpha(0.3) }),
      [], 0.2);
    for (const [fx, fz] of [[x0 + 2, 3], [x1 - 2, 3], [x0 + 2, d - 3], [x1 - 2, d - 3]]) {
      const foot = cyl(1.1, 1.0, rubber('#23262b'), 12);
      foot.position.set(fx, -0.5, fz);
      g.add(foot);
    }

    // Techo perforado.
    panel(g, 'y', [cx, h - t / 2, d / 2], w, d, t, chassis(),
      [{ x: cx, z: d / 2 + 2, w: w - 5, h: d - 14 }]);
    panel(g, 'y', [cx, h - t - 0.05, d / 2 + 2], w - 5, d - 14, 0.06,
      steel('#454b54', { alphaMap: M.meshAlpha(0.3) }), [], 0.3);

    // Trasera: hueco de puertos, ranuras de expansión y rejilla del ventilador.
    // Todos los recortes se validan dentro de los límites de la chapa y sin
    // solaparse entre sí para garantizar una triangulación limpia.
    // El hueco de puertos va justo de alto: más grande, se comería la primera ranura.
    const ioHoleH = Math.min(L.io.h + 0.1, h - 1.2);
    const ioHoleY = Math.max(ioHoleH / 2 + 0.6, Math.min(h - ioHoleH / 2 - 0.6, L.io.centerY));
    const ioBottom = ioHoleY - ioHoleH / 2;
    const slots = [];
    const slotFloor = L.psuPos === 'bottom' ? L.psu.y + psuSize('ATX').h + 0.1 : 0.5;
    for (let i = 0; i < L.caseSlots; i++) {
      const sy = L.slotY(i) - 0.35;
      if (sy - 0.925 > slotFloor && sy + 0.925 < ioBottom - 0.15) {
        slots.push({ index: i, x: MB_PCB_X + 6.3, y: sy, w: 11.6, h: 1.85, round: 0.2 });
      }
    }
    const rearCutouts = [
      { x: MB_PCB_X + 2.2, y: ioHoleY, w: 4.5, h: ioHoleH, round: 0.3 },
      ...slots
    ];
    // Hueco de la fuente: por él asoman su enchufe y su interruptor.
    if (L.psuPos !== 'front') {
      rearCutouts.push({ x: L.psu.x + 7.5, y: L.psu.y + 4.3, w: 14.4, h: 8.0, round: 0.2 });
    }
    const rf = L.rearFan;
    const fanFits = rf && rf.x - rf.r > MB_PCB_X + 4.7 && rf.x + rf.r < x1 - 0.4
                 && rf.y - rf.r > (slots[0] ? slots[0].y + 1.05 : 0.6)
                 && rf.y + rf.r < h - 0.5;
    if (fanFits) rearCutouts.push({ x: rf.x, y: rf.y, r: rf.r });
    panel(g, 'z', [cx, h / 2, t / 2], w, h, t, chassis(), rearCutouts);
    if (fanFits) {
      const grille = rf.r * 2.02;
      panel(g, 'z', [rf.x, rf.y, t + 0.06], grille, grille, 0.06,
        steel('#454b54', { alphaMap: M.honeycombAlpha(0.32) }), [{ x: rf.x, y: rf.y, r: 0.8 }], 0.4);
    }
    for (const sl of slots) {                         // tapas ciegas de las ranuras libres
      if (ctx.usedSlots?.has(sl.index)) continue;
      bx(g, sl.x - sl.w / 2, sl.y - 0.9, 0.05, sl.w, 1.8, 0.12, steel('#6f7784'), { radius: 0.15 });
    }

    // Lateral de los cables + bandeja de la placa base con pasacables.
    panel(g, 'x', [x0 - t / 2, h / 2, d / 2], d, h, t, steel(shade(col, 0.55), { rep: 0.35 }));
    const trayCy = h / 2 + 1, trayW = d - 3, trayH = h - 4;
    const trayCutouts = [
      { z: L.mb.rearZ + L.mb.d + 2.2, y: L.mb.topY - 6, w: 2.6, h: 14, round: 0.8 },
      { z: L.mb.rearZ + L.mb.d + 2.2, y: L.mb.bottomY - 3.5, w: 2.6, h: 6, round: 0.8 },
      { z: 6, y: L.mb.topY + 2.6, w: 9, h: 2.6, round: 0.8 },
      // Pasacables de la gráfica, si no lo cubre ya alguno de los anteriores.
      ...(L.cardY(0) + 3.3 < L.mb.topY - 13.2 && L.cardY(0) - 0.7 > L.mb.bottomY
        ? [{ z: L.mb.rearZ + L.mb.d + 2.2, y: L.cardY(0) + 1.3, w: 2.6, h: 4, round: 0.8 }] : [])
    ].filter(c => c.z - c.w / 2 > 2.2 && c.z + c.w / 2 < d - 2.2
               && c.y - c.h / 2 > trayCy - trayH / 2 + 0.6
               && c.y + c.h / 2 < trayCy + trayH / 2 - 0.6);
    panel(g, 'x', [-0.2, trayCy, d / 2], trayW, trayH, 0.2, chassis(), trayCutouts, 0.6);

    // Frontal: marco con una gran ventana tapada por chapa perforada. Si la caja
    // tiene bahías de 5,25", la rejilla se interrumpe para dejar salir la unidad.
    const hasBay = c.specs.bays525 > 0, lowBay = hasBay && L.psuPos !== 'top';
    const bayY = L.opticalY + 2.1;
    const bay = { x: cx, y: bayY, w: 15.2, h: 4.4, round: 0.2 };
    const winY0 = lowBay ? bayY + 2.9 : 2.5, winY1 = h - 4.5;
    const winY = (winY0 + winY1) / 2, winH = winY1 - winY0;
    panel(g, 'z', [cx, h / 2, d - 0.4], w, h, 0.5, plastic(shade(col, 0.72)),
      [{ x: cx, y: winY, w: w - 3.4, h: winH, round: 0.8 }, ...(lowBay ? [bay] : [])], 0.6);
    panel(g, 'z', [cx, winY, d - 0.85], w - 3.4, winH, 0.1,
      steel('#3f444c', { alphaMap: M.meshAlpha(0.28) }), hasBay && !lowBay ? [bay] : [], 0.6);
    if (hasBay && !ctx.optical) {   // tapa ciega: sólo si no hay unidad óptica
      bx(g, cx - 7.5, bayY - 2.1, d - 0.7, 15.0, 4.2, 0.3, plastic(shade(col, 0.72)), { radius: 0.15 });
    }

    // Jaula de los discos de 3,5": una balda por bahía y, hacia el cristal, sólo
    // dos montantes para que el disco quede a la vista.
    if (c.specs.bays35 > 0) {
      const dr = L.drive, cageH = c.specs.bays35 * 3.0 - 0.2;
      for (const [sx, sz, sd] of [[dr.x - 0.2, 0.6, 13.4], [dr.x + 10.3, 0.6, 0.8], [dr.x + 10.3, 13.2, 0.8]]) {
        bx(g, sx, dr.y0 - 0.25, dr.z + sz, 0.1, cageH, sd, steel('#555c66'), { radius: 0.03 });
      }
      for (let i = 0; i < c.specs.bays35; i++) {
        bx(g, dr.x - 0.2, dr.y(i) - 0.25, dr.z + 0.6, 10.6, 0.1, 13.4, steel('#555c66'), { radius: 0.03 });
      }
    }

    // Cajas Mini-ITX: la fuente va delante y un alargador saca el enchufe atrás.
    if (L.psuPos === 'front') {
      bx(g, L.right - 3.4, 0.7, -0.15, 2.6, 2.0, 0.5, plastic('#14171b'), { radius: 0.1 });
    }

    // Ventiladores de serie: forman parte de la caja.
    for (const { sizeMm, mount } of ctx.fans || []) {
      const f = new THREE.Group();
      f.add(fanMesh(sizeMm / 10, { frame: '#23272d', blade: '#4a515b', hub: '#1b1e23' }));
      f.userData.caseFan = true;
      g.add(mountFan(f, mount));
    }

    // Frontal de conexiones: botón de encendido, USB y jack.
    const ioY = h - 2.6;
    bx(g, cx - 3.6, ioY, d - 0.2, 7.2, 1.6, 0.3, plastic('#2a2e35'), { radius: 0.2 });
    const pwr = cyl(0.45, 0.25, alu('#c6ccd4'), 16);
    pwr.rotation.x = Math.PI / 2;
    pwr.position.set(cx - 2.6, ioY + 0.8, d + 0.05);
    g.add(pwr);
    const led = litOnly(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#4fb0ff', toneMapped: false })));
    led.position.set(cx - 2.6, ioY + 0.8, d + 0.2);
    g.add(led);
    for (let i = 0; i < 2; i++) {
      bx(g, cx - 0.9 + i * 1.5, ioY + 0.45, d - 0.05, 1.2, 0.6, 0.2, mat('#1a5fa8', { rough: 0.5 }), { radius: 0.05 });
    }
    bx(g, cx + 2.6, ioY + 0.5, d - 0.05, 0.6, 0.6, 0.2, mat('#12161b', { rough: 0.5 }), { radius: 0.05 });

    // Panel lateral de cristal templado con sus cuatro tornillos.
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.4, h - 0.6, d - 0.6),
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#a9b4bd'), transparent: true, opacity: 0.11,
        roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03,
        envMapIntensity: 1.6, side: THREE.DoubleSide
      }));
    glass.position.set(x1 - 0.2, h / 2, d / 2);
    g.add(glass);
    for (const [gy, gz] of [[1.6, 1.6], [h - 1.6, 1.6], [1.6, d - 1.6], [h - 1.6, d - 1.6]]) {
      screw(g, 'x', x1 + 0.05, gy, gz, 0.3);
    }

    g.userData.explode = new THREE.Vector3(0, 0, 0);
    return g;
  },

  // ------------------------------------------------------------ PLACA BASE
  motherboard(c, L) {
    const g = new THREE.Group();
    const s = c.specs;
    const { d: md, h: mh, topY, rearZ } = L.mb;
    const y0 = topY - mh, z1 = rearZ + md;
    const cy = L.cpu.y, cz = L.cpu.z;
    const X = MB_PCB_X, big = !L.itx && mh > 25;
    const look = BOARD_LOOK[c.id] || {};
    // Aluminio visto en los disipadores claros y pintado en los oscuros.
    const sinkMat = color => /^#[2-5]/.test(color) ? painted(color, { rough: 0.55 }) : alu(color, { rough: 0.42 });
    const sinkCol = look.sink || '#343940';
    // Lo dibujado desde la última llamada es la parte `id` de la placa, tal como
    // la nombra js/data/board-parts.js. Sin id, es algo que no se explica.
    let drawn = 0;
    const part = id => {
      const zone = id && { id };
      for (const o of g.children.slice(drawn)) o.userData.zone = zone;
      drawn = g.children.length;
    };

    // Circuito impreso, cara serigrafiada y tornillos de sujeción a la bandeja.
    tex(g, X - 0.22, y0, rearZ, 0.22, mh, md, pcbMat(c.color));
    decal(g, '+x', X + 0.004, topY - mh / 2, rearZ + md / 2, md, mh, M.boardTexture(c.id, {
      w: md, h: mh, base: c.color, stripes: look.stripes, labels: boardLabels(c, L),
      cpu: { y: topY - cy, z: cz - rearZ }, ram: L.ramZ(0) - rearZ
    }), { rough: 0.7 }).receiveShadow = true;
    for (const [sy, sz] of L.itx ? [[y0 + 0.9, rearZ + 0.9], [topY - 0.6, rearZ + 3.3], [y0 + 0.9, z1 - 0.7], [topY - 0.6, z1 - 0.7]]
      : [[topY - 0.6, rearZ + 3.3], [topY - 0.6, rearZ + 16.5], [topY - 16.1, rearZ + 1], [topY - 16.1, rearZ + 16.5],
         [topY - 16.1, z1 - 0.7], [y0 + 0.9, rearZ + 1], [y0 + 0.9, rearZ + 15.9]]) {
      screw(g, 'x', X + 0.02, sy, sz, 0.28);
    }
    part();

    // Panel de puertos: la cara que asoma por la trasera de la caja y, detrás,
    // la carcasa metálica de cada conector, soldada sobre la placa.
    bx(g, X, L.io.topY - L.io.h, 0.18, 4.4, L.io.h, 0.4, plastic('#1b1f26'), { radius: 0.1 });
    decal(g, '-z', X + 2.2, L.io.centerY, 0.17, IO_WIDTH, L.io.h, M.rearIoTexture(s.wifi, s.videoPorts, L.io.h));
    const io = rearIoLayout(s.wifi, s.videoPorts, L.io.h), ioEnd = rearZ + (L.itx ? 1.6 : 2.4);
    for (const row of io.rows) {
      const tall = { wifi: 2.6, video: 3.4, audio: 4.1 }[row.kind] || 3.6;
      const shell = row.kind === 'audio' ? plastic('#23272d') : row.kind === 'wifi' ? plastic('#2c3138') : alu('#c3c9d0', { rough: 0.38 });
      bx(g, X, L.io.topY - row.v - row.h, 0.56, tall, row.h, ioEnd - 0.56 - (row.kind === 'video' ? 0.7 : 0), shell, { radius: 0.06 });
    }
    for (const p of io.video) {
      videoPort(g, p.type, X + p.u, L.io.topY - p.v, 0.13, true);
    }
    part('io');

    // Zócalo. En AM5 y LGA los contactos están aquí, bajo un marco de acero con
    // palanca; en AM4 son agujeros, porque las patillas las lleva el procesador.
    const pga = s.socket === 'AM4', amd = s.socket.startsWith('AM');
    const sockH = amd ? 4.3 : 4.75, sockD = amd ? 4.3 : 4.0;
    bx(g, X, cy - sockH / 2 - 0.2, cz - sockD / 2 - 0.2, 0.42, sockH + 0.4, sockD + 0.4, plastic('#1a1d21'), { radius: 0.08 });
    decal(g, '+x', X + 0.43, cy, cz, sockD - 0.2, sockH - 0.2, M.socketTexture(pga));
    const steelPlate = () => alu('#c8cdd3', { rough: 0.34 });
    const half = pga ? 2.6 : 2.95;
    if (!pga) {
      panel(g, 'x', [X + 0.55, cy, cz], half * 2, 7.2, 0.14, steelPlate(), [{ z: cz, y: cy, w: sockD, h: sockH, round: 0.35 }], 0.3);
      for (const sy of [-3.2, 3.2]) for (const sz of [-2.45, 2.45]) screw(g, 'x', X + 0.64, cy + sy, cz + sz, 0.3);
      bx(g, X + 0.5, cy - 3.95, cz - 0.9, 0.3, 0.5, 1.8, steelPlate(), { radius: 0.08 });         // cierre
    }
    const lever = cyl(0.09, pga ? 5 : 6.6, steelPlate(), 8);                                       // palanca de retención
    lever.position.set(X + 0.55, cy, cz + half + 0.2);
    g.add(lever);
    const grip = cyl(0.09, 0.7, steelPlate(), 8);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(X + 0.55, cy + (pga ? 2.5 : 3.3), cz + half + 0.5);
    g.add(grip);
    part('socket');
    if (amd) for (const sy of [-4.55, 3.75]) {                                                     // anclajes del disipador
      bx(g, X, cy + sy, cz - 2.8, 0.6, 0.8, 5.6, plastic('#17191d'), { radius: 0.1 });
      for (const sz of [-2.4, 2.4]) screw(g, 'x', X + 0.63, cy + sy + 0.4, cz + sz, 0.26);
    }
    part();

    // Fases de alimentación (VRM): entre los puertos y el zócalo. Las placas
    // sencillas las llevan al aire; las demás, bajo uno o dos disipadores.
    const sink = (y, z, h, d, high, name) => {
      bx(g, X, y, z, high, h, d, sinkMat(sinkCol), { radius: 0.12 });
      const along = h > d, n = Math.floor((along ? d : h) / 0.55);
      for (let i = 0; i < n; i++) {                                                                // aletas a lo largo
        const o = (along ? d : h) * (i + 0.5) / n - 0.11;
        bx(g, X + high - 0.05, along ? y + 0.15 : y + o, along ? z + o : z + 0.15, 0.22, along ? h - 0.3 : 0.22, along ? 0.22 : d - 0.3,
          sinkMat(sinkCol), { radius: 0.04, shadow: false });
      }
      if (name) decal(g, '+x', X + high + 0.19, y + h * 0.68, z + d / 2, 3.4, 1.1, M.stickerTexture('sink:' + c.id, 256, 83, null, [
        { text: c.brand.toUpperCase(), size: 0.62, y: 0.72, color: /^#[2-5]/.test(sinkCol) ? 'rgba(235,238,242,0.8)' : 'rgba(35,39,45,0.85)' }
      ]), { rot: -Math.PI / 2 });
    };
    const choke = (y, z) => bx(g, X, y, z, 0.7, 0.9, 0.9, mat('#5d636b', { rough: 0.6, metal: 0.35 }), { radius: 0.1 });
    const capacitor = (y, z, r = 0.3, h = 0.85) => {
      const can = cyl(r, h, alu('#d5d9de', { rough: 0.3 }), 14);
      can.rotation.z = Math.PI / 2;
      can.position.set(X + h / 2, y, z);
      g.add(can);
      const mark = cyl(r * 0.82, 0.02, plastic('#2a2e34'), 14);
      mark.rotation.z = Math.PI / 2;
      mark.scale.z = 0.35;
      mark.position.set(X + h + 0.01, y, z - r * 0.5);
      g.add(mark);
    };
    if (L.itx) {
      sink(topY - 11.4, rearZ + 1.9, 9.6, 2.0, 1.0);
      part('vrm');
      sink(topY - 2.7, rearZ + 4.6, 1.6, 7.4, 1.0);
    } else {
      if (look.vrm !== 0) sink(topY - 12.8, rearZ + 3.0, 11.3, 3.7, 1.5, true);
      for (let i = 0; i < 7; i++) choke(topY - 4.4 - i * 1.15, rearZ + (look.vrm === 0 ? 5.6 : 6.95));
      for (let i = 0; i < 9; i++) capacitor(topY - 3.8 - i * 0.92, rearZ + 8.4);
      if (!look.vrm && look.vrm !== undefined) for (let i = 0; i < 7; i++) {                       // transistores al aire
        bx(g, X, topY - 4.3 - i * 1.15, rearZ + 4.2, 0.14, 0.7, 0.8, mat('#15171a', { rough: 0.5 }), { radius: 0.03 });
      }
      if (big) { part('vrm'); sink(topY - 2.9, rearZ + 7.0, 1.9, 7.6, 1.3); }
    }
    part('vrm');
    // Conectores de ventilador: cuatro patillas.
    const fanHeader = (y, z) => {
      bx(g, X, y, z, 0.35, 0.4, 1.0, plastic('#d9dde2'), { radius: 0.04 });
      for (let i = 0; i < 4; i++) bx(g, X + 0.3, y + 0.14, z + 0.14 + i * 0.23, 0.45, 0.07, 0.07, gold(), { radius: 0.01, shadow: false });
    };
    fanHeader(topY - 0.75, rearZ + (L.itx ? 12.0 : 14.8));
    part('fan');

    // Ranuras de memoria, con sus pestañas de anclaje.
    // La ranura mide algo más que el módulo (133 mm): sobresalen las pestañas.
    const ramBottom = L.ramTopY - L.ramLen;
    for (let i = 0; i < s.memSlots; i++) {
      const z = L.ramZ(i), col = i % 2 ? '#24282e' : '#4a515a';
      bx(g, X, ramBottom - 0.3, z - 0.29, 0.55, L.ramLen + 0.6, 0.58, plastic(col), { radius: 0.06 });
      bx(g, X + 0.5, ramBottom, z - 0.07, 0.07, L.ramLen, 0.14, plastic('#0c0e11'), { radius: 0.02, shadow: false });
      for (const ty of [L.ramTopY + 0.03, ramBottom - 0.63]) {
        bx(g, X, ty, z - 0.32, 1.15, 0.6, 0.64, plastic('#3b4148'), { radius: 0.1 });
      }
    }
    part('ram');

    // ---- Ranuras PCIe -------------------------------------------------------
    // Se distinguen por su largo, como en las placas reales. Sólo la principal
    // de las placas ATX lleva blindaje metálico, para aguantar el peso.
    for (const slot of s.pcieSlots) {
      const i = slot.index, isBig = slot.size === 16;
      const len = isBig ? 8.9 : slot.size === 4 ? 4 : 2.5;
      const y = L.slotY(i) - 0.575;
      bx(g, X, y + 0.2, rearZ + PCIE_Z, 0.7, 0.75, len, plastic('#23272d'), { radius: 0.07 });
      // Canal interior más claro: se ve que es un conector hembra.
      if (isBig && i === 0 && (big || L.itx)) {
        bx(g, X + 0.02, y + 0.1, rearZ + PCIE_Z - 0.1, 0.66, 0.95, len + 0.2,
          alu('#b3b9c1', { rough: 0.3 }), { radius: 0.05 });                                  // blindaje
      }
      bx(g, X + 0.66, y + 0.49, rearZ + PCIE_Z + 0.2, 0.06, 0.17, len - 0.4,
        mat('#07080a', { rough: 0.8 }), { radius: 0.02, shadow: false });
      if (isBig) bx(g, X, y - 0.1, rearZ + PCIE_Z + len, 0.8, 1.3, 0.8, plastic('#2d3239'), { radius: 0.1 });  // pestillo
      part(isBig ? 'pcieLong' : 'pcieShort');
    }

    // ---- Ranuras M.2 --------------------------------------------------------
    for (const spot of L.m2Spots) {
      const m = m2Group(g, spot);
      // Conector y separador roscado a 80 mm.
      tex(m, 0.06 - spot.lift, -0.9, -0.55, 0.45 + spot.lift, 1.8, 0.55,
        mat('#6b727b', { map: M.pinsTexture(16, 1), rough: 0.6 }));
      const post = cyl(0.22, 0.34 + spot.lift, alu('#aeb5be'), 10);
      post.rotation.z = Math.PI / 2;
      post.position.set(0.17 - spot.lift / 2, 0, 8.0);
      m.add(post);
      part('m2');
    }

    // ---- Chipset, pila y conectores -----------------------------------------
    // Todo lo que queda bajo la gráfica tiene que ser plano. En Mini-ITX no hay
    // zona inferior, así que los mismos elementos se reparten por los bordes.
    const chipset = (y, z, h, d) => {
      const color = look.chip || sinkCol, dark = /^#[2-5]/.test(color);
      bx(g, X, y, z, 0.6, h, d, sinkMat(color), { radius: 0.15 });
      decal(g, '+x', X + 0.61, y + h / 2, z + d / 2, d * 0.8, h * 0.5, M.stickerTexture('chip:' + c.id, 256, 110, null, [
        { text: c.brand.toUpperCase(), size: 0.42, y: 0.62, color: dark ? 'rgba(235,238,242,0.8)' : 'rgba(35,39,45,0.85)' }
      ]));
    };
    // Pila de botón del CMOS, la que guarda la hora y la configuración.
    const battery = (y, z) => {
      const coin = cyl(1.0, 0.32, alu('#c5cbd3', { rough: 0.25 }), 20);
      coin.rotation.z = Math.PI / 2;
      coin.position.set(X + 0.4, y, z);
      g.add(coin);
      const holder = cyl(1.12, 0.28, plastic('#1b1e22'), 20);
      holder.rotation.z = Math.PI / 2;
      holder.position.set(X + 0.14, y, z);
      g.add(holder);
    };
    // SATA: tumbados en el borde del frontal o de pie en el de abajo.
    const socketL = (x, y, z, h, d) => bx(g, x, y, z, 0.05, h, d, mat('#050607', { rough: 0.9 }), { radius: 0.01, shadow: false });
    const sataPort = y => {
      bx(g, X, y, z1 - 1.3, 0.75, 1.1, 1.25, plastic('#1d2126'), { radius: 0.05 });
      bx(g, X + 0.3, y + 0.2, z1 - 0.07, 0.15, 0.7, 0.05, mat('#050607', { rough: 0.9 }), { radius: 0.01, shadow: false });
    };
    const header = (y, z, d) => {                                       // patillas para la caja
      bx(g, X, y, z, 0.25, 0.5, d, plastic('#16181c'), { radius: 0.03 });
      for (let i = 0; i < Math.round(d / 0.26); i++) for (const o of [0.12, 0.34]) {
        bx(g, X + 0.2, y + o, z + 0.1 + i * 0.25, 0.35, 0.06, 0.06, gold(), { radius: 0.01, shadow: false });
      }
    };
    const sataCount = Math.min(6, s.sataPorts);

    if (L.itx) {
      chipset(y0 + 0.15, z1 - 3.4, 1.7, 1.7);
      part('chipset');
      battery(y0 + 1.6, rearZ + 1.9);
      part('battery');
      for (let i = 0; i < sataCount; i++) sataPort(topY - 11.0 - i * 1.2);
      part('sata');
      bx(g, X, topY - 3.8, z1 - 1.2, 0.9, 2.2, 1.1, plastic('#1d2126'), { radius: 0.06 });   // USB 3.0
      part('usb');
      header(y0 + 0.1, rearZ + 4.4, 1.3);
      part('audio');
      header(y0 + 0.1, rearZ + 11.4, 1.3);
      part('panel');
      bx(g, X, topY - 12.3, rearZ + 2.4, 0.2, 0.6, 0.8, mat('#16181c', { rough: 0.5 }), { radius: 0.04 });     // BIOS
      part('bios');
    } else {
      if (big) chipset(topY - 22.6, rearZ + 16.9, 5.4, 5.6);
      else chipset(topY - 20.9, rearZ + 17.3, 3.9, 4.8);
      part('chipset');
      battery(topY - 21.6, rearZ + 14.9);
      part('battery');
      bx(g, X, topY - 18.9, rearZ + 14.4, 0.18, 1.5, 1.5, mat('#16181c', { rough: 0.5 }), { radius: 0.05 });   // controlador de E/S
      part();
      bx(g, X, topY - 23.3, rearZ + 16.9, 0.2, 0.6, 0.8, mat('#16181c', { rough: 0.5 }), { radius: 0.04 });    // BIOS
      part('bios');

      // Sección de audio en la esquina trasera, junto a los puertos de sonido.
      for (let i = 0; i < 4; i++) {
        const can = cyl(0.3, 0.7, alu('#c9a55c', { rough: 0.35 }), 12);
        can.rotation.z = Math.PI / 2;
        can.position.set(X + 0.35, y0 + 2.0 + (i % 2) * 0.75, rearZ + 2.6 + (i > 1 ? 0.75 : 0));
        g.add(can);
      }
      bx(g, X, y0 + 1.8, rearZ + 1.0, 0.18, 1.0, 1.0, mat('#15171a', { rough: 0.5 }), { radius: 0.03 });
      part();

      // Borde inferior: audio frontal, USB y, en la esquina, el botón de encendido.
      header(y0 + 0.2, rearZ + 1.4, 1.3);
      part('audio');
      header(y0 + 0.2, rearZ + 23.0, 1.3);
      part('panel');
      header(y0 + 0.2, rearZ + 13.0, 1.3);
      header(y0 + 0.2, rearZ + 14.5, 1.3);
      if (big) for (let i = 0; i < 3; i++) header(y0 + 0.2, rearZ + 16.6 + i * 1.7, 1.3);
      part('usb');
      if (big) for (let i = 0; i < sataCount; i++) sataPort(topY - 18.4 - i * 1.2);
      else for (let i = 0; i < sataCount; i++) {
        bx(g, X, y0 + 0.08, rearZ + 16.4 + i * 1.6, 0.9, 0.62, 1.5, plastic('#1d2126'), { radius: 0.05 });
        socketL(X + 0.87, y0 + 0.3, rearZ + 16.65 + i * 1.6, 0.15, 1.0);
      }
      part('sata');
      bx(g, X, topY - 13.2, z1 - 1.0, 0.9, 2.2, 0.8, plastic('#1d2126'), { radius: 0.06 });      // USB 3.0
      if (['AM5', 'LGA1700'].includes(s.socket)) bx(g, X, topY - 15.0, z1 - 0.9, 0.8, 1.1, 0.5, alu('#9aa1a9', { rough: 0.4 }), { radius: 0.06 });   // USB-C
      part('usb');
    }

    // ---- Conectores de alimentación -----------------------------------------
    tex(g, X, topY - 9.5, z1 - 1.3, 0.9, 5.2, 1.1,
      mat('#767d86', { map: M.pinsTexture(12, 2), rough: 0.6 }));
    part('atx');
    for (let i = 0; i < Math.min(2, s.eps); i++) {
      tex(g, X, topY - 1.1, rearZ + 3.8 + i * 2.0, 0.85, 1.0, 1.8,
        mat('#767d86', { map: M.pinsTexture(4, 2), rough: 0.6 }));
    }
    part('eps');

    g.userData.explode = new THREE.Vector3(3.6, 0, 0);
    return g;
  },

  // ------------------------------------------------------------ PROCESADOR
  cpu(c, L) {
    const g = new THREE.Group();
    const socket = c.specs.socket;
    const intel = socket.startsWith('LGA');
    const subH = intel ? 4.5 : 4.0, subD = intel ? 3.75 : 4.0;   // los LGA son rectangulares
    const y = L.cpu.y - subH / 2, z = L.cpu.z - subD / 2;

    // Sustrato verde/negro con el chaflán y el triángulo dorado de orientación.
    tex(g, MB_PCB_X + 0.45, y, z, 0.12, subH, subD, pcbMat(intel ? '#1d2228' : '#16321f'));

    // Cubierta metálica (IHS): octogonal en AM5, rectangular en Intel.
    const ihsH = subH - 0.55, ihsD = subD - 0.55;
    const shape = socket === 'AM5'
      ? (() => {                                        // esquinas cortadas del AM5
          const sh = new THREE.Shape(), k = 0.9;
          const pts = [[-ihsH / 2 + k, -ihsD / 2], [ihsH / 2 - k, -ihsD / 2], [ihsH / 2, -ihsD / 2 + k],
                       [ihsH / 2, ihsD / 2 - k], [ihsH / 2 - k, ihsD / 2], [-ihsH / 2 + k, ihsD / 2],
                       [-ihsH / 2, ihsD / 2 - k], [-ihsH / 2, -ihsD / 2 + k]];
          sh.moveTo(pts[0][0], pts[0][1]);
          pts.slice(1).forEach(p => sh.lineTo(p[0], p[1]));
          sh.closePath();
          return sh;
        })()
      : M.roundedRectShape(ihsH, ihsD, 0.25);
    const ihsGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1, curveSegments: 4 });
    ihsGeo.center();
    const ihs = new THREE.Mesh(ihsGeo, alu(c.color, { rough: 0.22, metal: 0.98 }));
    ihs.rotation.y = Math.PI / 2;
    ihs.position.set(MB_PCB_X + 0.75, L.cpu.y, L.cpu.z);
    ihs.castShadow = true;
    g.add(ihs);

    // Serigrafía con el nombre del modelo: se lee al acercar la cámara.
    const short = c.name.replace(/\s*\(.*\)/, '');
    decal(g, '+x', MB_PCB_X + 0.91, L.cpu.y, L.cpu.z, ihsD * 0.92, ihsH * 0.92,
      M.stickerTexture('cpu:' + c.id, 256, 256, null, [
        { text: c.brand.toUpperCase(), size: 0.09, y: 0.36, color: 'rgba(30,34,40,0.75)' },
        { text: short.split(' ').slice(-1)[0], size: 0.13, y: 0.55, color: 'rgba(25,28,34,0.8)' },
        { text: socket, size: 0.07, y: 0.7, color: 'rgba(40,45,52,0.6)', weight: 'normal' }
      ]), { metal: 0.6, rough: 0.3 });

    // Triángulo dorado de la esquina (el que indica cómo se coloca).
    const tri = new THREE.Mesh(new THREE.CircleGeometry(0.22, 3), gold());
    tri.rotation.y = Math.PI / 2;
    tri.rotation.x = Math.PI;
    tri.position.set(MB_PCB_X + 0.58, L.cpu.y - subH / 2 + 0.5, L.cpu.z - subD / 2 + 0.5);
    g.add(tri);

    g.userData.explode = new THREE.Vector3(4.5, 0, 0);
    return g;
  },

  // --------------------------------------------------------- REFRIGERACIÓN
  cooler(c, L, ctx) {
    const g = new THREE.Group();
    const s = c.specs;
    const cy = L.cpu.y, cz = L.cpu.z;
    const fanCol = c.brand === 'Noctua' ? { frame: '#5c3a2e', blade: '#d9c2a8', hub: '#5c3a2e' }
                 : c.brand === 'be quiet!' ? { frame: '#1b1d20', blade: '#2b2f34', hub: '#1b1d20' }
                 : { frame: '#23272d', blade: '#33383f', hub: '#1b1e23' };

    if (s.radiator) {
      // --- Refrigeración líquida ------------------------------------------
      bx(g, MB_PCB_X + 0.95, cy - 3.8, cz - 3.8, 1.2, 7.6, 7.6, alu('#9aa2ac', { rough: 0.3 }), { radius: 0.3 });
      bx(g, MB_PCB_X + 2.15, cy - 3.6, cz - 3.6, 3.4, 7.2, 7.2, plastic('#2c3038'), { radius: 0.4 });
      const capR = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.9, 0.5, 32),
        mat('#c9d8f0', { rough: 0.15, metal: 0.1, emissive: '#3f6fd0' }));
      capR.rotation.z = Math.PI / 2;
      capR.position.set(MB_PCB_X + 5.8, cy, cz);
      g.add(capR);
      decal(g, '+x', MB_PCB_X + 6.07, cy, cz, 4.4, 4.4,
        M.stickerTexture('aio:' + c.id, 256, 256, null, [
          { text: c.brand.toUpperCase(), size: 0.11, y: 0.55, color: 'rgba(255,255,255,0.85)' }
        ]));

      // Radiador con sus ventiladores. Se construye de pie, con el grosor en +Z,
      // y se tumba si la caja lo lleva en el techo.
      const R = ctx.radiator, rad = new THREE.Group();
      rad.position.set(R.x, R.y, R.z);
      if (R.top) rad.rotation.x = -Math.PI / 2;
      g.add(rad);
      const bodyW = R.width, y0 = -R.len / 2;
      bx(rad, -bodyW / 2, y0, 0, bodyW, R.len, 0.6, alu('#7e858f', { rough: 0.4 }), { radius: 0.15 });
      bx(rad, -bodyW / 2, y0, 2.4, bodyW, R.len, 0.6, alu('#7e858f', { rough: 0.4 }), { radius: 0.15 });
      const finGeo = new THREE.BoxGeometry(bodyW - 0.8, 0.1, 2.2), finMat = alu('#aab2bc', { rough: 0.45 });
      for (let i = 0; i < Math.floor((R.len - 0.4) / 0.35); i++) {         // panel de aletas
        const fin = new THREE.Mesh(finGeo, finMat);
        fin.position.set(0, y0 + 0.4 + i * 0.35, 1.5);
        rad.add(fin);
      }
      const fanSize = R.len / s.fans;
      for (let i = 0; i < s.fans; i++) {
        const f = fanMesh(fanSize * 0.96, fanCol);
        f.position.set(0, y0 + fanSize * (i + 0.5), -1.5);
        rad.add(f);
      }
      // Tubos flexibles desde el bloque hasta el extremo del radiador.
      for (const off of [-2.4, 2.4]) {
        const end = R.top ? [R.x + off, R.y - 0.4, R.z + R.len / 2 - 0.8]
                          : [R.x + off, R.y + R.len / 2 - 0.8, R.z - 0.2];
        cable(g, [[MB_PCB_X + 4, cy + off, cz + 3.6], [MB_PCB_X + 7, cy + off * 1.4, cz + 8],
                  [end[0], end[1] - (R.top ? 4 : 0), end[2] - (R.top ? 0 : 5)], end], 0.55, '#2f343b')
          .userData.isCable = false;           // forman parte de la pieza
      }
    } else if (s.heightMm / 10 < 8) {
      // --- Disipador de perfil bajo ---------------------------------------
      const hCm = s.heightMm / 10;
      bx(g, MB_PCB_X + 0.45, cy - 2.8, cz - 2.8, 0.9, 5.6, 5.6, alu('#b9c0c9', { rough: 0.25 }), { radius: 0.15 });
      finStack(g, MB_PCB_X + 1.4, MB_PCB_X + hCm * 0.55, cy, cz, 9.2, 9.2, '#aab3c0');
      const f = fanMesh(8.6, fanCol);
      f.rotation.y = Math.PI / 2;
      f.position.set(MB_PCB_X + hCm - 1.0, cy, cz);
      g.add(f);
    } else {
      // --- Torre de aire ---------------------------------------------------
      const hCm = s.heightMm / 10;
      const towers = s.towers || 1;
      const finX0 = MB_PCB_X + 4.3, finX1 = MB_PCB_X + hCm;
      bx(g, MB_PCB_X + 0.45, cy - 2.0, cz - 2.7, 0.55, 4.0, 5.4, alu('#c6ccd4', { rough: 0.2, metal: 1 }), { radius: 0.1 });
      bx(g, MB_PCB_X + 1.0, cy - 2.2, cz - 2.9, 1.6, 4.4, 5.8, alu('#8d949e', { rough: 0.35 }), { radius: 0.15 });
      for (let t = 0; t < towers; t++) {
        const tz = cz + (towers === 2 ? (t ? 3.6 : -3.6) : 0), td = towers === 2 ? 4.6 : 5.4;
        finStack(g, finX0, finX1, cy, tz, 13.0, td, '#aeb6c1');
        bx(g, finX1 - 0.25, cy - 6.6, tz - td / 2 - 0.05, 0.3, 13.2, td + 0.1, alu('#9099a4', { rough: 0.3 }), { radius: 0.1 });
      }
      for (let i = 0; i < 6; i++) {                       // tubos de calor de cobre
        const x = MB_PCB_X + 2.2;
        const zz = cz - 2.2 + (i % 3) * 1.5 + (i > 2 ? 0.35 : 0);
        const hp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
          new THREE.Vector3(x, cy + (i > 2 ? -0.6 : 0.6), zz),
          new THREE.Vector3(x + 1.6, cy + (i > 2 ? -3.2 : 3.2), zz),
          new THREE.Vector3(finX0 + 1.0, cy + (i > 2 ? -4.6 : 4.6), zz),
          new THREE.Vector3(finX1 - 0.8, cy + (i > 2 ? -5.0 : 5.0), zz)
        ]), 20, 0.3, 8, false), alu('#b98a52', { rough: 0.3, metal: 1 }));
        hp.castShadow = true;
        g.add(hp);
      }
      // El ventilador delantero de una doble torre queda sobre las ranuras de RAM:
      // su altura es el hueco libre que declara el fabricante.
      const midX = Math.min((finX0 + finX1) / 2, finX1 - 6);
      const fans = towers === 2 ? [[midX, 0], [Math.min(MB_PCB_X + 0.4 + s.ramClearance / 10 + 6, L.right - 6.1), 7.2]]
                 : s.fans === 2 ? [[midX, 4.0], [midX, -4.0]] : [[midX, 4.0]];
      for (const [x, dz] of fans) {
        const f = fanMesh(12, fanCol);
        f.position.set(x, cy, cz + dz);
        g.add(f);
      }
    }
    g.userData.explode = new THREE.Vector3(6.4, 0, 0);
    return g;
  },

  // ------------------------------------------------------------ MEMORIA RAM
  ram(c, L, ctx) {
    const g = new THREE.Group();
    const hCm = c.specs.heightMm / 10;         // altura real: la que choca con el disipador
    const z = L.ramZ(ctx.slot);
    const rgb = /RGB|Dominator/i.test(c.name);
    const top = L.ramTopY, bottom = top - 13.3;
    const x0 = MB_PCB_X + 0.4;                 // cara del módulo pegada a la placa
    const spreaderH = rgb ? hCm - 0.8 : hCm;   // los kits RGB reservan el difusor arriba

    // Circuito con el peine de contactos dorados en el borde que entra en la ranura.
    tex(g, x0, bottom, z - 0.1, 3.0, 13.3, 0.2, pcbMat('#14322a'));
    for (const dz of [0.11, -0.11]) {
      decal(g, dz > 0 ? '+z' : '-z', x0 + 0.38, (top + bottom) / 2, z + dz, 0.68, 12.2, M.goldFingers());
    }
    // Muesca de posición (la que impide meter una DDR4 en una ranura DDR5).
    bx(g, x0 + 0.05, top - (c.specs.memType === 'DDR5' ? 6.4 : 8.2), z - 0.12, 0.28, 0.5, 0.24,
      plastic('#0d1a15'), { radius: 0.02, shadow: false });

    // Disipador: dos chapas de aluminio y el peine dentado de arriba.
    for (const dz of [-0.30, 0.30]) {                    // un módulo real mide 7,8 mm de grueso
      bx(g, x0 + 0.5, top - 13.1, z + dz - 0.1, spreaderH - 0.58, 12.9, 0.2,
        alu(c.color, { rough: 0.32 }), { radius: 0.15 });
    }
    bx(g, x0 + 0.5, top - 13.1, z - 0.4, spreaderH - 0.58, 0.3, 0.8, alu(c.color, { rough: 0.32 }), { radius: 0.1 });
    for (let i = 0; i < 9; i++) {
      bx(g, x0 + 0.2 + (i % 2) * 0.25, top - 0.85, z - 0.38 + i * 0.086, spreaderH - 0.7, 0.85, 0.06,
        alu(c.color, { rough: 0.3 }), { radius: 0.02, shadow: false });
    }

    // Etiqueta de la marca, leyendo a lo largo del módulo.
    decal(g, '+z', x0 + spreaderH / 2, top - 6.4, z + 0.42, 8.5, spreaderH * 0.75,
      M.stickerTexture('ram:' + c.id, 512, 128, null, [
        { text: c.brand.toUpperCase(), size: 0.3, y: 0.44, color: 'rgba(255,255,255,0.8)' },
        { text: c.specs.memType + '-' + c.specs.speed, size: 0.2, y: 0.72, color: 'rgba(255,255,255,0.55)', weight: 'normal' }
      ]), { rot: Math.PI / 2 });

    if (rgb) {                                 // difusor luminoso del borde superior
      bx(g, x0 + 0.15, top - 0.85, z - 0.38, spreaderH - 0.3, 0.8, 0.76,
        mat('#eef3ff', { rough: 0.25 }), { radius: 0.2 });
      const glow = litOnly(new THREE.Mesh(new THREE.BoxGeometry(spreaderH - 0.28, 0.82, 0.78),
        new THREE.MeshBasicMaterial({ toneMapped: false })), 'rgbHue');
      glow.position.set(x0 + spreaderH / 2, top - 0.45, z);
      g.add(glow);
    }
    g.userData.explode = new THREE.Vector3(5.2, 0, 0);
    return g;
  },

  // -------------------------------------------------------- TARJETA GRÁFICA
  gpu(c, L) {
    const g = new THREE.Group();
    const s = c.specs;
    const len = s.lengthMm / 10;
    const thick = s.slots * 1.9;
    const slotY = L.slotY(0);
    const pcbY = L.cardY(0);                  // el PCB apoya en el borde de la ranura
    const y0 = pcbY - thick;                  // cara inferior (donde van los ventiladores)
    const z0 = 1.0;
    const cardW = 11.0;                       // "alto" real de la tarjeta, aquí en X
    const x0 = MB_PCB_X + 0.9;

    // Circuito impreso.
    tex(g, x0, pcbY - 0.25, z0 + 1.2, cardW, 0.25, len - 1.6, pcbMat('#15181d'));

    // Bloque de aletas del disipador, visible por los laterales.
    const finGeo = new THREE.BoxGeometry(cardW - 1.4, thick - 1.6, 0.08);
    const finMat = alu('#b3bac4', { rough: 0.35 });
    for (let i = 0; i < Math.floor((len - 4) / 0.32); i++) {
      const fin = new THREE.Mesh(finGeo, finMat);
      fin.position.set(x0 + cardW / 2, y0 + (thick - 1.6) / 2 + 0.4, z0 + 2.2 + i * 0.32);
      g.add(fin);
    }

    // Carcasa inferior con los huecos de los ventiladores.
    const nf = len > 28 ? 3 : (len > 19 ? 2 : 1);
    const fanD = Math.min(9.0, (len - 2.4) / nf);
    const holes = [];
    for (let i = 0; i < nf; i++) {
      holes.push({ x: x0 + cardW / 2, z: z0 + 1.6 + (len - 2) / nf * (i + 0.5), r: fanD * 0.46 });
    }
    panel(g, 'y', [x0 + cardW / 2, y0 + 0.15, z0 + len / 2], cardW + 0.4, len, 0.3,
      plastic(c.color), holes, 0.4);
    // Costados y frente de la carcasa.
    bx(g, x0 - 0.2, y0, z0, 0.35, thick - 0.5, len, plastic(c.color), { radius: 0.15 });
    bx(g, x0 + cardW - 0.15, y0, z0, 0.35, thick - 0.5, len, plastic(c.color), { radius: 0.15 });
    bx(g, x0, y0, z0 + len - 0.35, cardW, thick - 0.5, 0.35, plastic(c.color), { radius: 0.15 });

    // Placa trasera (backplate) con el nombre de la marca.
    panel(g, 'y', [x0 + cardW / 2, pcbY + 0.22, z0 + len / 2 + 0.4], cardW + 0.2, len - 1, 0.18,
      painted('#32373e'), [], 0.4);
    decal(g, '+y', x0 + cardW / 2, pcbY + 0.33, z0 + len * 0.55, Math.min(12, len * 0.45), 3.4,
      M.stickerTexture('gpu:' + c.id, 384, 128, null, [
        { text: c.brand.toUpperCase(), size: 0.26, y: 0.62, color: 'rgba(255,255,255,0.5)' }
      ]), { rot: Math.PI / 2 });

    // Ventiladores (miran hacia abajo, como en una torre real).
    for (let i = 0; i < nf; i++) {
      const f = fanMesh(fanD, { frame: '#1d2126', blade: '#2b3037', logo: brandOf(c) });
      f.rotation.x = Math.PI / 2;
      f.position.set(x0 + cardW / 2, y0 + 0.5, z0 + 1.6 + (len - 2) / nf * (i + 0.5));
      g.add(f);
    }

    // Conector de la ranura PCIe y chapa de salidas de vídeo.
    bx(g, x0 - 0.35, slotY - 0.05, L.mb.rearZ + PCIE_Z + 0.2, 0.6, 0.1, 8.4, gold({ rough: 0.35 }), { radius: 0.05 });
    // La chapa tapa justo las ranuras de la caja que ocupa la tarjeta.
    const brW = 12, brH = s.slots > 1 ? 3.92 : 1.9, brX = MB_PCB_X + 6.3, brTop = slotY + 0.6;
    panel(g, 'z', [brX, brTop - brH / 2, 0.3], brW, brH, 0.12, alu('#9aa3ae', { rough: 0.4 }), [], 0.2);
    decal(g, '-z', brX, brTop - brH / 2, 0.23, brW, brH, M.gpuBracketTexture(s, brW, brH), { metal: 0.3, rough: 0.5 });
    for (const p of gpuPortLayout(s, brW)) videoPort(g, p.type, brX - brW / 2 + p.u, brTop - p.v, 0.23);

    // Conector de alimentación.
    if (s.power) {
      const pins = s.power.vhpwr ? M.pinsTexture(8, 2) : M.pinsTexture(4, 2);
      const cw = s.power.vhpwr ? 2.2 : (s.power.pcie8 > 1 ? 4.4 : 2.4);
      tex(g, x0 + cardW - 3.2, pcbY + 0.4, z0 + len - 5.2, 1.5, 0.8, cw,
        mat('#1c2027', { map: pins, rough: 0.6 }));
    }
    g.userData.explode = new THREE.Vector3(5.8, -0.6, 0);
    return g;
  },

  // -------------------------------------------------------- ALMACENAMIENTO
  storage(c, L, ctx) {
    const g = new THREE.Group();
    const s = c.specs;
    const gb = s.capacityGb >= 1000 ? (s.capacityGb / 1000) + ' TB' : s.capacityGb + ' GB';

    if (s.kind === 'nvme') {
      // Se apoya en la ranura M.2 de la placa: entra por el conector y se
      // atornilla al separador de 80 mm que hay al otro extremo.
      const m = m2Group(g, ctx.spot);
      tex(m, 0.12, -1.1, 0, 0.16, 2.2, 8.0, pcbMat('#12312a'));
      for (let i = 0; i < 3; i++) {                      // chips de memoria
        bx(m, 0.28, -0.75, 1.0 + i * 2.1, 0.2, 1.5, 1.7,
          mat('#1b1f25', { rough: 0.45 }), { radius: 0.04 });
      }
      screw(m, 'x', 0.36, 0, 8.0, 0.24);
      decal(m, '+x', 0.49, 0, 3.6, 5.4, 1.9,
        M.stickerTexture('nvme:' + c.id, 512, 180, '#e8ecf1', [
          { text: c.brand, size: 0.22, y: 0.42, color: '#1b2430' },
          { text: gb + ' · ' + s.format, size: 0.16, y: 0.72, color: '#4a5666', weight: 'normal' }
        ]), { rot: Math.PI });
      g.userData.explode = new THREE.Vector3(4.6, 0, 0);

    } else if (s.kind === 'sata-ssd') {
      // Atornillada a la bandeja, por delante de la placa.
      const y = L.ssd.y(ctx.index), z = L.ssd.z, x = 0;
      const sh = L.ssd.upright ? 10.0 : 7.0, sd = L.ssd.upright ? 7.0 : 10.0;
      bx(g, x, y, z, 0.7, sh, sd, painted(c.color, { rough: 0.45 }), { radius: 0.15 });
      decal(g, '+x', x + 0.72, y + sh / 2, z + sd / 2, 6.0, 4.4,
        M.stickerTexture('ssd:' + c.id, 420, 300, '#22282f', [
          { text: c.brand, size: 0.16, y: 0.42, color: '#e7ecf2' },
          { text: gb, size: 0.2, y: 0.68, color: '#9fb4c9' }
        ]));
      // Conectores SATA de datos y alimentación, en uno de los lados cortos.
      if (L.ssd.upright) bx(g, x + 0.1, y - 0.1, z + 0.6, 0.5, 0.5, 4.2, plastic('#15181c'), { radius: 0.05 });
      else bx(g, x + 0.1, y + 0.6, z + sd - 0.4, 0.5, 4.2, 0.5, plastic('#15181c'), { radius: 0.05 });
      g.userData.explode = new THREE.Vector3(3.6, 0, 0);

    } else {
      const y = L.drive.y(ctx.index), x = L.drive.x, z = L.drive.z;
      tex(g, x, y, z, 10.2, 0.35, 14.7, pcbMat('#16281f'));         // electrónica
      bx(g, x, y + 0.35, z, 10.2, 2.25, 14.7, painted('#5f666f', { rough: 0.5 }), { radius: 0.2 });
      bx(g, x + 0.3, y + 2.5, z + 0.3, 9.6, 0.14, 14.1, alu('#aeb5be', { rough: 0.28, metal: 0.95 }), { radius: 0.1 });
      for (const [sx, sz] of [[x + 1, z + 1], [x + 9.2, z + 1], [x + 1, z + 13.7], [x + 9.2, z + 13.7]]) {
        screw(g, 'y', sx, y + 2.62, sz, 0.28);
      }
      decal(g, '+y', x + 5.1, y + 2.66, z + 7.4, 10, 7.6,
        M.stickerTexture('hdd:' + c.id, 500, 380, '#d9dee5', [
          { text: c.brand, size: 0.09, y: 0.26, color: '#1c232c' },
          { text: gb, size: 0.15, y: 0.44, color: '#0f141a' },
          { text: s.speed, size: 0.06, y: 0.58, color: '#4d5865', weight: 'normal' },
          { text: s.interface, size: 0.05, y: 0.68, color: '#6a7482', weight: 'normal' }
        ]), { rot: Math.PI / 2 });
      bx(g, x + 6.4, y + 0.5, z - 0.35, 1.4, 0.9, 0.5, plastic('#15181c'), { radius: 0.05 });
      bx(g, x + 8.2, y + 0.5, z - 0.35, 1.1, 0.9, 0.5, plastic('#15181c'), { radius: 0.05 });
      g.userData.explode = new THREE.Vector3(3.6, 0, 0);
    }
    return g;
  },

  // ------------------------------------------------------------- FUENTE
  psu(c, L, ctx) {
    const g = new THREE.Group();
    const s = c.specs;
    const sfx = s.formFactor === 'SFX';
    const { w, h } = psuSize(s.formFactor), dd = s.depthMm / 10;
    const { x: x0, y: y0, z: z0 } = L.psu;
    const badge = M.efficiencyBadge(s.efficiency);

    // Carcasa de chapa (dejando fuera la cara trasera y el hueco del ventilador).
    bx(g, x0, y0, z0, w, h, dd, steel(c.color, { rep: 0.35 }), { radius: 0.2 });
    panel(g, 'y', [x0 + w / 2, y0 + 0.02, z0 + dd / 2], w - 1.2, dd - 1.2, 0.12,
      steel('#2f343b', { alphaMap: M.honeycombAlpha(0.35) }), [], 0.3);
    const fan = fanMesh(sfx ? 8 : 12, { frame: '#1c1f24', blade: '#2a2f36' });
    fan.rotation.x = Math.PI / 2;
    fan.position.set(x0 + w / 2, y0 + 0.9, z0 + dd / 2);
    g.add(fan);

    // Trasera: rejilla de panal, enchufe y interruptor.
    panel(g, 'z', [x0 + w / 2, y0 + h / 2, z0 - 0.1], w - 0.6, h - 0.6, 0.12,
      steel('#343a42', { alphaMap: M.honeycombAlpha(0.35) }), [], 0.25);
    bx(g, x0 + 0.9, y0 + 1.4, z0 - 0.35, 3.2, 2.6, 0.4, plastic('#14171b'), { radius: 0.1 });
    bx(g, x0 + 4.6, y0 + 1.9, z0 - 0.3, 1.6, 1.2, 0.3, plastic('#2b3038'), { radius: 0.08 });

    // Etiqueta lateral con los vatios reales y el sello de eficiencia.
    decal(g, '+x', x0 + w + 0.02, y0 + h / 2, z0 + dd / 2, dd - 1.6, h - 1.2,
      M.stickerTexture('psu:' + c.id, 480, 300, '#eef1f5', [
        { text: c.brand, size: 0.12, y: 0.26, color: '#1b2029' },
        { text: s.watts + ' W', size: 0.26, y: 0.58, color: '#0e1319' },
        { text: badge.text, size: 0.1, y: 0.82, color: badge.color }
      ], (x, tw, th) => {
        x.strokeStyle = badge.color; x.lineWidth = 6;
        x.strokeRect(tw * 0.18, th * 0.68, tw * 0.64, th * 0.2);
      }));

    // Panel de conectores modulares o manojo de cables fijos.
    const modular = /Sí/i.test(s.modular);
    if (modular) {
      bx(g, x0 + 0.6, y0 + 0.8, z0 + dd - 0.3, w - 1.2, h - 1.6, 0.35, plastic('#1d2127'), { radius: 0.1 });
      for (let i = 0; i < 8; i++) {
        tex(g, x0 + 1.2 + (i % 4) * 3.1, y0 + 1.4 + Math.floor(i / 4) * 2.6, z0 + dd + 0.02,
          2.6, 1.9, 0.12, mat('#dfe5ec', { map: M.pinsTexture(4, 2), rough: 0.6 }));
      }
    }

    // Cables: salen por delante, pasan por detrás de la bandeja y asoman junto a
    // cada conector. Sólo se dibujan los que la fuente tiene y la placa usa.
    const out = [x0 + 2.5, y0 + h / 2, z0 + dd];
    const room = ctx.seat === 'table' ? undefined : insideCase(L);
    const behind = (L.caseX0 - 0.2) / 2, z1 = L.mb.rearZ + L.mb.d;
    if (ctx.mbCables) {
      const y24 = L.mb.topY - 6.9;
      cable(g, [out, [x0 + 1.2, y0 + h / 2, z0 + dd + 2], [behind, (y0 + y24) / 2, z1 + 2.4],
                [behind, y24, z1 + 2.6], [MB_PCB_X + 1.6, y24, z1 + 1.4],
                [MB_PCB_X + 0.9, y24, z1 - 0.7]], 0.42, '#1f2328', room);
      cable(g, [out, [behind, y0 + h / 2, z0 + dd + 1], [behind, L.mb.topY - 4, 8],
                [behind, L.mb.topY + 0.5, 6.3],
                [MB_PCB_X + 0.4, Math.min(L.mb.topY + 1.2, L.box.h - 0.8), 6.3],
                [MB_PCB_X + 1.7, L.mb.topY + 0.2, 6.3],
                [MB_PCB_X + 0.9, L.mb.topY - 0.6, 6.3]], 0.3, '#1f2328', room);
    }
    if (ctx.gpuCable) {
      const gy = L.cardY(0), gz = 1.0 + ctx.gpuCable.specs.lengthMm / 10 - 4.2;
      cable(g, [out, [behind, gy - 1, z1 + 2.2], [MB_PCB_X + 4, gy + 3.0, Math.max(gz, z1 + 1)],
                [MB_PCB_X + 9.4, gy + 3.0, gz], [MB_PCB_X + 9.4, gy + 1.0, gz]], 0.36, '#1f2328', room);
    }
    if (!modular) {                            // los cables que sobran no se pueden quitar
      for (let i = 0; i < 3; i++) {
        cable(g, [[x0 + 6 + i * 2, y0 + h / 2, z0 + dd - 0.3], [x0 + 6.4 + i * 2, y0 + 4.5 + i * 0.4, z0 + dd + 1.6],
                  [x0 + 7 + i * 2, y0 + 1.8, z0 + dd + 2.2], [x0 + 6 + i * 2, y0 + 1.6, z0 + dd + 0.6]], 0.28, '#23272d', room);
      }
    }
    if (L.psuPos === 'front' && ctx.seat !== 'table') {   // alargador hasta el enchufe trasero
      cable(g, [[x0 + 2.5, y0 + 2.7, z0 - 0.4], [L.right - 0.7, y0 - 1, z0 - 4],
                [L.right - 0.7, 3, 6], [L.right - 2.1, 1.7, 0.4]], 0.32, '#1f2328', room);
    }
    g.userData.explode = new THREE.Vector3(0, 0, L.psuPos === 'front' ? 3.2 : -3.2);
    return g;
  },

  // ------------------------------------------------------------ VENTILADORES
  fan(c, L, ctx) {
    const g = new THREE.Group();
    const size = c.specs.sizeMm / 10;
    const col = c.brand === 'Noctua' ? { frame: '#5c3a2e', blade: '#d9c2a8', hub: '#5c3a2e' }
              : { frame: '#23272d', blade: '#343941', hub: '#1b1e23' };
    const f = fanMesh(size, { ...col, rgb: c.specs.rgb, logo: brandOf(c) });
    const { side } = ctx.mount;
    g.add(mountFan(f, ctx.mount));
    g.userData.explode = { rear: new THREE.Vector3(0, 0, -1.6), front: new THREE.Vector3(0, 0, 2),
      top: new THREE.Vector3(0, 2, 0), bottom: new THREE.Vector3(3.6, 0, 0) }[side];
    return g;
  },

  // -------------------------------------------------- TARJETAS DE EXPANSIÓN
  expansion(c, L, ctx) {
    const g = new THREE.Group();
    const y = L.slotY(ctx.slot);
    const pcbY = L.cardY(ctx.slot);
    const len = c.specs.slotType === 'PCIe x4' ? 13 : 10;
    const x0 = MB_PCB_X + 0.9;
    tex(g, x0, pcbY - 0.2, 1.4, 8.0, 0.2, len, pcbMat(c.color));
    bx(g, x0 + 1.2, pcbY - 1.0, 3.0, 4.0, 0.75, 4.0, alu('#7f8792', { rough: 0.4 }), { radius: 0.12 });
    bx(g, x0 - 0.35, y - 0.05, L.mb.rearZ + PCIE_Z + 0.2, 0.6, 0.1, 2.0, gold({ rough: 0.35 }), { radius: 0.05 });
    panel(g, 'z', [x0 + 5.2, pcbY - 0.6, 0.75], 11.0, 1.8, 0.12, alu('#9aa3ae', { rough: 0.4 }), [], 0.2);
    if (/Wi-Fi/i.test(c.specs.kind)) {
      for (const dz of [-0.55, 0.55]) {
        const a = cyl(0.2, 6.5, plastic('#1f2429'), 10);
        a.position.set(x0 + 5 + dz * 4, pcbY + 2.4, -0.6);
        a.rotation.x = -0.12;
        g.add(a);
      }
    }
    g.userData.explode = new THREE.Vector3(5.8, -0.6, 0);
    return g;
  },

  // ------------------------------------------------------------ MONITOR
  monitor(c, L) {
    const g = new THREE.Group();
    const ratio = c.specs.resolution === '1280 × 1024' ? 5 / 4 : 16 / 9;
    const width = c.specs.inches * 2.54 * ratio / Math.sqrt(ratio * ratio + 1);
    const height = width / ratio;
    const x = L.caseCenterX, z = L.box.d + width / 2 + 7, y = 12 + height / 2;
    bx(g, x - 8, 0.4, z - 9, 14, 0.7, 18, plastic('#252c36'), { radius: 0.35 });
    bx(g, x - 2.7, 1.1, z - 1.2, 2, 18, 2.4, painted('#3c4652'), { radius: 0.3 });   // el pie va por detrás
    bx(g, x - 0.7, 12, z - width / 2, 1.6, height, width, plastic(c.color), { radius: 0.35 });
    // Pantalla: se redibuja con cada fase del encendido.
    const canvas = document.createElement('canvas');
    canvas.width = 800; canvas.height = Math.round(800 / ratio);
    const picture = new THREE.CanvasTexture(canvas);
    picture.colorSpace = THREE.SRGBColorSpace;
    const label = c.specs.inches + '" · ' + c.specs.resolution + ' · ' + describePorts(c.specs.videoPorts);
    const screen = new THREE.Mesh(readable(new THREE.PlaneGeometry(width - 1.6, height - 1.6)),
      new THREE.MeshBasicMaterial({ map: picture, toneMapped: false }));
    FACE['+x'](screen);
    screen.position.set(x + 0.95, y, z);
    screen.userData.show = (kind, info) => {
      drawScreen(canvas.getContext('2d'), canvas.width, canvas.height, kind, { ...info, label });
      picture.needsUpdate = true;
    };
    screen.userData.dispose = () => picture.dispose();
    screen.userData.show('off');
    g.add(screen);
    // Entradas de vídeo, detrás y a un lado del pie, mirando hacia atrás (−X).
    const inputs = new THREE.Group();
    inputs.rotation.y = Math.PI / 2;
    inputs.position.set(x - 0.7, 15, z - 4.5);
    c.specs.videoPorts.forEach((p, i) => videoPort(inputs, p, i * 4.4, 0, 0));
    g.add(inputs);
    decal(g, '-x', x - 0.95, y + 2, z, width * 0.7, 6,
      M.stickerTexture('monitor-ports:' + c.id, 600, 100, '#202833', [
        { text: describePorts(c.specs.videoPorts), size: 0.3, y: 0.65, color: '#ffffff' }
      ]));
    g.userData.explode = new THREE.Vector3(0, 0, 5);
    return g;
  },

  // ------------------------------------------------------------ UNIDAD ÓPTICA
  optical(c, L) {
    const g = new THREE.Group();
    const y0 = L.opticalY, z0 = L.box.d - 18.7, x0 = L.caseCenterX - 7.4;
    bx(g, x0, y0, z0, 14.8, 4.2, 18, steel('#4a5059', { rep: 0.4 }), { radius: 0.15 });
    bx(g, x0 - 0.05, y0 + 0.25, z0 + 18, 14.9, 3.7, 0.6, plastic(c.color), { radius: 0.15 });
    bx(g, x0 + 1.0, y0 + 0.9, z0 + 18.6, 11.5, 1.6, 0.15, plastic('#23272d'), { radius: 0.05 });
    bx(g, x0 + 13.2, y0 + 1.3, z0 + 18.6, 0.9, 0.5, 0.2, plastic('#2f353d'), { radius: 0.05 });
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.12, 8), mat('#ffb347', { emissive: '#c46a00' }));
    led.position.set(x0 + 12.2, y0 + 1.5, z0 + 18.72);
    g.add(led);
    g.userData.explode = new THREE.Vector3(0, 0, 3.5);
    return g;
  }
};

// Las piezas que van contra la placa o la bandeja se dejan tumbadas en la mesa.
const lieFlat = c => ['cpu', 'ram'].includes(c.cat) || (c.cat === 'cooler' && !c.specs.radiator)
  || ['nvme', 'sata-ssd'].includes(c.specs.kind);

/**
 * Crea el grupo 3D de una pieza en su sitio.
 * @param {object} comp componente del catálogo
 * @param {object} L    anclajes devueltos por planBuild
 * @param {object} ctx  posición y estado de la pieza, también de planBuild
 */
export function createPart(comp, L, ctx) {
  const g = builders[comp.cat](comp, L, ctx);
  if (ctx.seat === 'loose') {
    if (comp.cat === 'ram') pivotAbout(g, [MB_PCB_X + 0.4, L.ramTopY, L.ramZ(ctx.slot)], 0.5, [0, 0, 0.07]);
    else if (comp.cat === 'cpu') pivotAbout(g, [L.cpu.x, L.cpu.y, L.cpu.z], 0.75, [0, 0.16, 0.14]);
    else pivotAbout(g, [L.cpu.x, L.cpu.y, L.cpu.z], ctx.lift, comp.specs.radiator ? [0, 0, 0] : [0, 0, 0.07]);
  }
  if (ctx.seat === 'table') {
    if (lieFlat(comp)) pivotAbout(g, [0, 0, 0], 0, [0, 0, Math.PI / 2]);
    g.userData.explode = new THREE.Vector3();
  }
  g.userData.seat = ctx.seat;
  g.userData.base = new THREE.Vector3();
  return g;
}

/**
 * Dónde está cada parte de una placa, medido sobre lo que se ha dibujado. Las
 * zonas van en tanto por uno del encuadre, con los puertos a la izquierda.
 */
export function boardZones(board) {
  board.updateMatrixWorld(true);
  const frame = new THREE.Box3().setFromObject(board).expandByScalar(0.5), found = new Map();
  for (const o of board.children) {
    const zone = o.userData.zone;
    if (!zone) continue;
    if (!found.has(zone)) found.set(zone, new THREE.Box3());
    found.get(zone).expandByObject(o);
  }
  const { y: h, z: w } = frame.getSize(new THREE.Vector3()), zones = [];
  for (const [{ id }, b] of found) {
    const at = { id, left: (b.min.z - frame.min.z) / w, top: (frame.max.y - b.max.y) / h, width: (b.max.z - b.min.z) / w, height: (b.max.y - b.min.y) / h };
    // En Mini-ITX hay dos M.2, uno encima del otro: de frente se ven como uno.
    if (!zones.some(z => z.id === id && Math.abs(z.left - at.left) + Math.abs(z.top - at.top) < 0.04)) zones.push(at);
  }
  return { zones, width: w, height: h, center: frame.getCenter(new THREE.Vector3()) };
}

/** Alinea sobre la mesa, junto al lado abierto, las piezas que no tienen sitio. */
export function arrangeTable(groups, L) {
  let x = L.caseX0 + L.box.w + 5, z = 0, column = 0;
  for (const g of groups) {
    if (g.userData.seat !== 'table') continue;
    g.position.set(0, 0, 0);
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g), size = b.getSize(new THREE.Vector3());
    if (z > 0 && z + size.z > L.box.d) { x += column + 2; z = 0; column = 0; }
    g.userData.base.set(x - b.min.x, -b.min.y, z - b.min.z);
    g.position.copy(g.userData.base);
    z += size.z + 2;
    column = Math.max(column, size.x);
  }
}

/** Enchufe y grosor del cable de cada tipo de vídeo. */
const VIDEO_PLUG = {
  HDMI: { w: 2, h: 1.1, len: 2.4, r: 0.27, color: '#1a1d23' },
  DisplayPort: { w: 2.1, h: 1.15, len: 2.6, r: 0.27, color: '#2b2f37' },
  VGA: { w: 3.2, h: 1.45, len: 3, r: 0.36, color: '#2563b8' },
  'DVI-D': { w: 3.8, h: 1.5, len: 3, r: 0.38, color: '#e6e9ed' }
};

/**
 * Cable de la pantalla, del puerto elegido en la torre a la entrada del monitor.
 * Si un extremo no tiene ese conector (o falta la pieza), el enchufe se queda
 * suelto en la mesa: se ve, pero no se avisa.
 * @param {THREE.Group|null} source  placa base o gráfica elegida
 * @param {THREE.Group} monitor
 * @param {string} type  HDMI, DisplayPort, VGA o DVI-D
 */
export function videoCable(source, monitor, type, L) {
  const g = new THREE.Group(), plug = VIDEO_PLUG[type];
  const socketOf = part => {
    let port = null;
    if (!part || part.userData.seat === 'table') return null;
    part.updateMatrixWorld(true);
    part.traverse(o => { if (!port && o.userData.videoPort === type) port = o; });
    return port && { at: port.getWorldPosition(new THREE.Vector3()), turn: port.getWorldQuaternion(new THREE.Quaternion()) };
  };
  const lying = (x, z, angle) => ({ at: new THREE.Vector3(x, plug.h / 2 + 0.02, z),
    turn: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle) });
  const mx = L.caseCenterX, back = L.box.d + 14, floor = plug.r + 0.02, side = L.caseX0 - 6;
  const out = socketOf(source), into = socketOf(monitor);
  // Eje +Z del enchufe: por donde sale el cable.
  const a = out || lying(L.caseX0 + 9, -7, -Math.PI / 2), b = into || lying(mx - 13, back, Math.PI);
  g.userData.plugged = [!!out, !!into];

  const end = ({ at, turn }) => {
    const p = new THREE.Group(), dsub = type === 'VGA' || type === 'DVI-D', port = VIDEO_PORT_SIZE[type];
    const tw = dsub ? port.w * 0.6 : port.w * 0.86, th = dsub ? port.h * 0.62 : port.h * 0.7;
    bx(p, -tw / 2, -th / 2, -0.55, tw, th, 0.9, alu('#cfd4db', { rough: 0.3 }), { radius: 0.05 });
    bx(p, -plug.w / 2, -plug.h / 2, 0.28, plug.w, plug.h, plug.len, plastic(plug.color), { radius: 0.18 });
    const neck = cyl(plug.r * 1.5, 1.2, plastic(plug.color), 12);
    neck.rotation.x = Math.PI / 2;
    neck.position.z = 0.28 + plug.len + 0.5;
    p.add(neck);
    if (dsub) for (const s of [-1, 1]) {                     // tornillos de sujeción
      const knob = cyl(0.24, 1.1, plastic('#22262d'), 10);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(s * (plug.w / 2 - 0.05), 0, 0.28 + plug.len);
      p.add(knob);
    }
    p.position.copy(at);
    p.quaternion.copy(turn);
    g.add(p);
    const along = d => new THREE.Vector3(0, 0, 0.28 + plug.len + d).applyQuaternion(turn).add(at).toArray();
    return [along(0.6), along(2.6)];
  };
  const [a0, a1] = end(a), [b0, b1] = end(b);
  // Baja por detrás de la torre, la rodea por el lado de los cables y sube al monitor.
  const path = [a0, a1,
    ...(out ? [[a1[0] - 0.5, a1[1] * 0.45, a1[2] - 2.2], [a1[0] - 3, floor, a1[2] - 1.5]] : []),
    [side + 2, floor, -6.5], [side, floor, 0], [side - 0.6, floor, L.box.d * 0.5], [side, floor, L.box.d],
    ...(into ? [[mx - 12, floor, b1[2] - 3], [mx - 9.5, b1[1] * 0.45, b1[2]]] : []),
    b1, b0];
  const table = new THREE.Box3(new THREE.Vector3(-Infinity, 0, -Infinity), new THREE.Vector3(Infinity, Infinity, Infinity));
  cable(g, path, plug.r, type === 'DVI-D' ? '#8b929c' : '#23272f', table, 220);
  return g;
}
