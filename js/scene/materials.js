// ---------------------------------------------------------------------------
// Materiales, texturas y geometrías reutilizables de la escena.
//
// Todas las texturas se DIBUJAN con canvas 2D al arrancar (los circuitos de las
// placas, las rejillas hexagonales, las etiquetas de las fuentes, la chapa
// cepillada…). Así el simulador sigue siendo una carpeta de archivos de texto
// que funciona sin internet: no hay ni una sola imagen que descargar.
//
// Las texturas se guardan en caché porque generarlas es caro. Los materiales,
// en cambio, se crean nuevos para cada pieza: el resaltado al pasar el ratón
// cambia el color emisivo del material y no debe contagiarse a las demás.
// ---------------------------------------------------------------------------

import * as THREE from '../../vendor/three.module.min.js';
import { IO_WIDTH, gpuPortLayout, rearIoLayout } from './ports.js';

const CACHE = new Map();
const cache = (key, make) => {
  let v = CACHE.get(key);
  if (v === undefined) CACHE.set(key, v = make());
  return v;
};

/** Generador pseudoaleatorio con semilla: el dibujo sale igual en cada carga. */
function rng(seed) {
  let s = 7;
  for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeTex(w, h, draw, opts = {}) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = opts.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = opts.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------- texturas base

/** Circuito impreso: máscara de soldadura, pistas de cobre, vías y serigrafía. */
export const pcbTexture = base => cache('pcb:' + base, () => makeTex(512, 512, (x, w, h) => {
  const r = rng('pcb' + base);
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {                       // irregularidades del barniz
    x.fillStyle = 'rgba(255,255,255,' + (0.004 + r() * 0.012).toFixed(3) + ')';
    x.fillRect(r() * w, r() * h, 30 + r() * 140, 20 + r() * 110);
  }
  x.lineCap = 'round'; x.lineJoin = 'round';
  for (let i = 0; i < 260; i++) {                      // pistas en ángulos de 45°
    x.strokeStyle = r() > 0.45 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.30)';
    x.lineWidth = 0.8 + r() * 1.7;
    let px = r() * w, py = r() * h;
    x.beginPath(); x.moveTo(px, py);
    for (let s = 0; s < 3; s++) {
      const len = 14 + r() * 80;
      const dir = Math.floor(r() * 8) * Math.PI / 4;
      px += Math.cos(dir) * len; py += Math.sin(dir) * len;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  for (let i = 0; i < 260; i++) {                      // vías metalizadas
    x.fillStyle = 'rgba(190,156,88,0.38)';
    x.beginPath(); x.arc(r() * w, r() * h, 1.3 + r() * 0.9, 0, 7); x.fill();
  }
  x.strokeStyle = 'rgba(255,255,255,0.16)'; x.lineWidth = 1;
  for (let i = 0; i < 46; i++) x.strokeRect(r() * w, r() * h, 8 + r() * 28, 6 + r() * 16);
  x.fillStyle = 'rgba(255,255,255,0.13)';
  x.font = '10px monospace';
  for (let i = 0; i < 30; i++) x.fillText('J' + (10 + Math.floor(r() * 80)), r() * w, r() * h);
}));

/**
 * Cara de una placa base, dibujada en centímetros desde la esquina de los
 * puertos: pistas, componentes diminutos, franjas decorativas y los rótulos que
 * llevan las de verdad junto a cada conector.
 * `labels`: { text, z, y, size, up } (`up` = girado, se lee de abajo arriba).
 */
export const boardTexture = (id, { w, h, base, stripes, labels, cpu, ram }) => cache('board:' + id, () => {
  const CM = 44;
  return makeTex(Math.round(w * CM), Math.round(h * CM), x => {
    const r = rng('board' + id);
    x.scale(CM, CM);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < 420; i++) {                    // pistas en ángulos de 45°
      x.strokeStyle = r() > 0.4 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.35)';
      x.lineWidth = 0.02 + r() * 0.03;
      let px = r() * w, py = r() * h;
      x.beginPath(); x.moveTo(px, py);
      for (let s = 0; s < 3; s++) {
        const len = 0.3 + r() * 2, dir = Math.floor(r() * 8) * Math.PI / 4;
        px += Math.cos(dir) * len; py += Math.sin(dir) * len;
        x.lineTo(px, py);
      }
      x.stroke();
    }
    x.strokeStyle = 'rgba(255,255,255,0.09)'; x.lineWidth = 0.025;
    for (let i = 0; i < 46; i++) {                     // mazo de pistas del procesador a la memoria
      const y = cpu.y - 3.6 + i * 0.16;
      x.beginPath(); x.moveTo(cpu.z + 2.6, y); x.lineTo(cpu.z + 3.5, y);
      x.lineTo(cpu.z + 4.1, y + (i - 23) * 0.09); x.lineTo(ram, y + (i - 23) * 0.09); x.stroke();
    }
    if (stripes) {                                     // franjas claras en diagonal
      x.strokeStyle = stripes;
      for (const [z, y, len, width] of [[0.9, 17.6, 1.6, 0.34], [5.6, 16.4, 0.9, 0.3], [3.4, 21.6, 2.4, 0.5], [6.6, 19.8, 3.4, 0.55],
        [8.6, 21.4, 2.2, 0.4], [12.2, 23.6, 1.5, 0.45], [16.6, 21.2, 2.4, 0.34], [19.6, 23.2, 3, 0.55], [22, 22.6, 2, 0.4],
        [16.4, 13.6, 1.6, 0.3], [22.4, 11.4, 1.1, 0.3], [7.8, 1.6, 1.3, 0.2], [2.8, 14.2, 1, 0.26], [10.6, 26.6, 3.4, 0.55], [18, 28.6, 3, 0.45]]) {
        x.lineWidth = width;
        x.beginPath(); x.moveTo(z, y); x.lineTo(z + len * 0.7, y - len); x.stroke();
      }
    }
    for (let i = 0; i < w * h * 1.5; i++) {            // resistencias y condensadores diminutos
      const turn = r() > 0.5, a = 0.12 + r() * 0.1, b = a * 0.55, px = r() * w, py = r() * h, n = 1 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) {
        const u = px + (turn ? k * (b + 0.07) : 0), v = py + (turn ? 0 : k * (b + 0.07));
        x.fillStyle = '#767b82'; x.fillRect(u, v, turn ? b : a, turn ? a : b);
        x.fillStyle = r() > 0.45 ? '#66584a' : '#111316';
        x.fillRect(u + (turn ? 0 : a * 0.25), v + (turn ? a * 0.25 : 0), turn ? b : a * 0.5, turn ? a * 0.5 : b);
      }
    }
    for (let i = 0; i < w * h / 14; i++) {             // chips pequeños con sus patillas
      const s = 0.3 + r() * 0.35, px = r() * w, py = r() * h;
      x.fillStyle = '#8f959c';
      for (let k = 0; k < 4; k++) x.fillRect(px - 0.06, py + s * (k + 0.25) / 4, s + 0.12, s * 0.12);
      x.fillStyle = '#101215'; x.fillRect(px, py, s, s);
      x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 0.02; x.strokeRect(px - 0.12, py - 0.1, s + 0.24, s + 0.2);
    }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const { text, z, y, size = 0.3, up, room = 99 } of labels) {
      x.save();
      x.translate(z, y);
      if (up) x.rotate(-Math.PI / 2);
      x.font = 'bold ' + size + 'px "Segoe UI", Arial, sans-serif';
      const wide = Math.min(room, x.measureText(text).width);
      x.fillStyle = base; x.fillRect(-wide / 2 - 0.08, -size * 0.6, wide + 0.16, size * 1.2);
      x.fillStyle = '#e9ecef'; x.fillText(text, 0, 0, room);
      x.restore();
    }
  }, { clamp: true });
});

/** Contactos de un zócalo vacío: dos campos de patillas con el hueco central. */
export const socketTexture = pga => cache('socket:' + pga, () => makeTex(256, 256, (x, w, h) => {
  x.fillStyle = pga ? '#23262b' : '#2b2a26'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) {
    if (i > 14 && i < 25 && j > 14 && j < 25) continue;
    x.fillStyle = pga ? '#07080a' : (i + j) % 2 ? '#a98f55' : '#6d5f3e';
    x.fillRect(6 + i * 6.1, 6 + j * 6.1, 3.4, 3.4);
  }
  x.fillStyle = pga ? '#1b1e22' : '#1f1e1c'; x.fillRect(98, 98, 60, 60);
}, { clamp: true }));

/** Mapa de rugosidad de chapa cepillada: rayas finas en una dirección. */
export const brushedRough = (rep = 3) => cache('brushed:' + rep, () => makeTex(256, 256, (x, w, h) => {
  const r = rng('brushed');
  x.fillStyle = '#6e6e6e'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 4000; i++) {
    const g = 70 + Math.floor(r() * 110);
    x.strokeStyle = 'rgb(' + g + ',' + g + ',' + g + ')';
    x.lineWidth = 0.7;
    const y = r() * h, x0 = r() * w;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + 10 + r() * 70, y); x.stroke();
  }
}, { data: true, repeat: [rep, rep] }));

/** Rugosidad de plástico mate con grano fino (carcasas, ventiladores). */
export const grainRough = (rep = 6) => cache('grain:' + rep, () => makeTex(128, 128, (x, w, h) => {
  const r = rng('grain');
  const img = x.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const g = 155 + Math.floor(r() * 55);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g;
    img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
}, { data: true, repeat: [rep, rep] }));

/** Rejilla de panal: blanco = chapa, negro = agujero (se usa como alphaMap). */
export const honeycombAlpha = (rep = 0.25) => cache('honey:' + rep, () => makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#000';
  const R = 20, dx = R * Math.sqrt(3), dy = R * 1.5;
  for (let row = -1; row * dy < h + R; row++) {
    for (let col = -1; col * dx < w + dx; col++) {
      const cx = col * dx + (Math.abs(row % 2) ? dx / 2 : 0), cy = row * dy;
      x.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + Math.PI / 6;
        x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84);
      }
      x.closePath(); x.fill();
    }
  }
}, { data: true, repeat: [rep, rep] }));

/** Chapa perforada del frontal de las cajas (agujeros redondos al tresbolillo). */
export const meshAlpha = (rep = 0.25) => cache('meshalpha:' + rep, () => makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#000';
  const step = 16;
  for (let iy = 0; iy * step < h + step; iy++) {
    for (let ix = 0; ix * step < w + step; ix++) {
      const cx = ix * step + (iy % 2 ? step / 2 : 0), cy = iy * step;
      x.beginPath(); x.arc(cx, cy, step * 0.33, 0, 7); x.fill();
    }
  }
}, { data: true, repeat: [rep, rep] }));

/** Peine de contactos dorados (bordes de RAM, gráficas y tarjetas). */
export const goldFingers = () => cache('fingers', () => makeTex(256, 64, (x, w, h) => {
  x.fillStyle = '#8a6c30'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#e8c874';
  for (let i = 0; i < 40; i++) x.fillRect(i * (w / 40) + 1, 0, w / 40 - 2.5, h);
}, { clamp: true }));

/** Panel de pines de un conector (ATX de 24, EPS, PCIe…). */
export const pinsTexture = (cols, rows) => cache('pins:' + cols + 'x' + rows, () =>
  makeTex(256, 128, (x, w, h) => {
    x.fillStyle = '#e9edf2'; x.fillRect(0, 0, w, h);
    const cw = w / cols, ch = h / rows;
    for (let c = 0; c < cols; c++) {
      for (let rr = 0; rr < rows; rr++) {
        x.fillStyle = '#23272e';
        x.fillRect(c * cw + cw * 0.14, rr * ch + ch * 0.14, cw * 0.72, ch * 0.72);
        x.fillStyle = '#c8b06a';
        x.fillRect(c * cw + cw * 0.3, rr * ch + ch * 0.3, cw * 0.4, ch * 0.4);
      }
    }
  }, { clamp: true }));

const portName = p => p === 'DisplayPort' ? 'DP' : p;
const CM = 48;                                   // píxeles por centímetro en los paneles de puertos

/** Panel trasero de la placa: todo salvo los conectores de vídeo, que son piezas 3D. */
export const rearIoTexture = (wifi, ports, height) => cache('io:' + [wifi, ports, height].join(), () =>
  makeTex(Math.round(IO_WIDTH * CM), Math.round(height * CM), (x) => {
    x.scale(CM, CM);
    x.fillStyle = '#1b1f26'; x.fillRect(0, 0, IO_WIDTH, height);
    const box = (u, v, w, h, col) => { x.fillStyle = col; x.fillRect(u - w / 2, v, w, h); };
    const ring = (u, v, r, col, hole) => {
      x.fillStyle = col; x.beginPath(); x.arc(u, v, r, 0, 7); x.fill();
      x.fillStyle = '#05070a'; x.beginPath(); x.arc(u, v, hole, 0, 7); x.fill();
    };
    const usb = (u, v, col) => {                 // marco metálico, hueco y lengüeta de color
      box(u, v, 0.66, 1.35, '#aab2bc'); box(u, v + 0.08, 0.5, 1.19, '#0b0d11'); box(u + 0.09, v + 0.12, 0.22, 1.11, col);
    };
    const { rows, video } = rearIoLayout(wifi, ports, height);
    for (const { kind, v } of rows) {
      if (kind === 'wifi') for (const u of [1.3, 3.1]) ring(u, v + 0.5, 0.42, '#c9a227', 0.12);
      if (kind === 'ps2') {
        ring(1.15, v + 0.7, 0.66, '#7d6bb0', 0.45);
        x.fillStyle = '#d9dee5';
        for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.27, 0.05], [0.27, 0.05], [-0.12, 0.25], [0.12, 0.25]]) {
          x.beginPath(); x.arc(1.15 + a, v + 0.7 + b, 0.05, 0, 7); x.fill();
        }
        usb(2.65, v, '#d9dee5'); usb(3.55, v, '#d9dee5');              // USB 2.0
      }
      if (kind === 'usb') for (const u of [0.85, 1.75, 2.65, 3.55]) usb(u, v, '#2f7fdc');
      if (kind === 'lan') {                      // RJ-45 y, a su lado, dos USB
        box(1.3, v, 1.5, 1.4, '#aab2bc'); box(1.35, v + 0.12, 1.1, 1.16, '#0b0d11'); box(0.72, v + 0.45, 0.2, 0.5, '#0b0d11');
        x.fillStyle = '#d8b468';
        for (let i = 0; i < 8; i++) x.fillRect(1.6, v + 0.22 + i * 0.125, 0.28, 0.06);
        usb(2.65, v, '#2f7fdc'); usb(3.55, v, '#2f7fdc');
      }
      if (kind === 'audio') ['#3fae4a', '#e05a5a', '#5a8fe0'].forEach((col, i) => ring(0.9 + i * 1.3, v + 0.5, 0.45, col, 0.2));
    }
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = 'bold 0.42px "Segoe UI", Arial, sans-serif';
    for (const p of video) x.fillText(portName(p.type), p.u, p.labelV);
  }, { clamp: true }));

/** Chapa de la gráfica: rótulos de las salidas y, en la segunda ranura, rejilla de aire. */
export const gpuBracketTexture = (specs, width, height) => cache('bracket:' + [specs.videoPorts, !!specs.power, height].join(), () =>
  makeTex(Math.round(width * CM), Math.round(height * CM), (x) => {
    x.scale(CM, CM);
    x.fillStyle = '#9aa3ae'; x.fillRect(0, 0, width, height);
    x.fillStyle = '#23282f';
    if (height > 3) for (let u = 0.9; u < width - 0.9; u += 0.42) x.fillRect(u, 2.3, 0.22, 1.3);
    x.fillStyle = '#12161c'; x.textAlign = 'center'; x.font = 'bold 0.44px "Segoe UI", Arial, sans-serif';
    for (const p of gpuPortLayout(specs, width)) x.fillText(portName(p.type), p.u, p.labelV);
  }, { clamp: true }));

/** Contactos de un conector de vídeo, vistos de frente (fondo transparente). */
export const videoPinsTexture = type => cache('vpins:' + type, () => makeTex(256, 96, (x, w, h) => {
  const dot = (px, py, r) => { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  if (type === 'VGA') {                          // 15 agujeros en tres filas
    x.fillStyle = '#071a33';
    for (let f = 0; f < 3; f++) for (let i = 0; i < 5; i++) dot(48 + i * 38 + (f === 1 ? -14 : 0) + 4, 20 + f * 28, 8);
  } else if (type === 'DVI-D') {                 // 24 contactos y la pala plana
    x.fillStyle = '#20252c';
    for (let f = 0; f < 3; f++) for (let i = 0; i < 8; i++) x.fillRect(74 + i * 22, 13 + f * 27, 12, 14);
    x.fillRect(14, 42, 42, 9);
  } else {                                       // lengüeta con contactos dorados
    x.fillStyle = '#4a515c'; x.fillRect(38, 36, w - 76, 26);
    x.fillStyle = '#e0bd6d';
    for (let i = 0; i < 10; i++) x.fillRect(46 + i * 17, 40, 9, 18);
  }
}, { clamp: true }));

/** Halo de un ventilador RGB: rueda de color que se desvanece hacia dentro y hacia fuera. */
export const rgbHaloTexture = () => cache('rgbhalo', () => makeTex(256, 256, (x, w) => {
  const c = w / 2;
  for (let i = 0; i < 120; i++) {
    x.fillStyle = 'hsl(' + i * 3 + ',100%,55%)';
    x.beginPath(); x.moveTo(c, c); x.arc(c, c, c, i / 120 * Math.PI * 2, (i + 1.4) / 120 * Math.PI * 2); x.fill();
  }
  const fade = x.createRadialGradient(c, c, 0, c, c, c);
  for (const [at, a] of [[0, 0.1], [0.3, 0.12], [0.8, 0.65], [0.9, 0.5], [1, 0]]) fade.addColorStop(at, 'rgba(0,0,0,' + a + ')');
  x.globalCompositeOperation = 'destination-in';
  x.fillStyle = fade; x.fillRect(0, 0, w, w);
}, { clamp: true }));

/** Arcoíris continuo a lo largo de un anillo. */
export const rainbowTexture = () => cache('rainbow', () => makeTex(256, 4, (x, w, h) => {
  for (let i = 0; i < w; i++) { x.fillStyle = 'hsl(' + i / w * 360 + ',100%,58%)'; x.fillRect(i, 0, 1, h); }
}));

/**
 * Etiqueta adhesiva genérica. `lines` es una lista de
 * { text, size, y, x, color, weight, mono } en proporción (0-1) del lienzo.
 */
export function stickerTexture(key, w, h, bg, lines, extra) {
  return cache('sticker:' + key, () => makeTex(w, h, (x) => {
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }   // sin fondo = serigrafía
    if (extra) extra(x, w, h);
    x.textAlign = 'center';
    for (const l of lines) {
      x.fillStyle = l.color || '#12161c';
      x.font = (l.weight || 'bold') + ' ' + Math.round(l.size * h) + 'px ' +
               (l.mono ? 'monospace' : '"Segoe UI", Arial, sans-serif');
      x.fillText(l.text, (l.x ?? 0.5) * w, l.y * h);
    }
  }, { clamp: true }));
}

/** Color y texto del sello 80 PLUS según la certificación de la fuente. */
export function efficiencyBadge(level) {
  const col = { Bronze: '#a97142', Gold: '#d4a017', Platinum: '#9aa7b4', Titanium: '#7f8ea0' };
  const key = Object.keys(col).find(k => (level || '').includes(k));
  return { color: key ? col[key] : '#5b6472', text: key ? '80 PLUS ' + key.toUpperCase() : 'SIN CERTIFICAR' };
}

// -------------------------------------------------------------- iluminación

/**
 * Mapa de entorno tipo "estudio fotográfico": es lo que hace que el aluminio
 * parezca aluminio y no plástico gris. Se genera una sola vez.
 */
export function studioEnvironment(renderer) {
  return cache('env', () => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new THREE.Scene();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#aeb7c4'), side: THREE.BackSide }));
    room.add(shell);
    const panel = (color, pos, scale) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color) }));
      m.position.set(pos[0], pos[1], pos[2]);
      m.scale.set(scale[0], scale[1], scale[2]);
      room.add(m);
    };
    panel('#ffffff', [0, 5.6, 0], [14, 0.2, 14]);        // techo luminoso
    panel('#fff4e2', [-6, 2.5, 3], [0.2, 6, 8]);         // foco cálido
    panel('#e6f0ff', [6, 2.0, -2], [0.2, 5, 7]);         // foco frío
    panel('#f2f5fa', [0, -5.8, 0], [16, 0.2, 16]);       // rebote del suelo
    const tex = pmrem.fromScene(room, 0.03).texture;
    pmrem.dispose();
    return tex;
  });
}

// --------------------------------------------------------------- geometrías

export function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x0 = -w / 2, y0 = -h / 2;
  r = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001));
  s.moveTo(x0 + r, y0);
  s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

/**
 * Caja con los cantos matados. El bisel es lo que hace que una pieza deje de
 * parecer un cubo de videojuego antiguo: recoge un brillo en cada arista.
 */
export function roundedBox(w, h, d, radius = 0.12) {
  const bev = Math.min(0.05, w / 5, h / 5, d / 5);
  const shape = roundedRectShape(Math.max(0.02, w - 2 * bev), Math.max(0.02, h - 2 * bev),
                                 Math.max(0.005, radius - bev));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, d - 2 * bev), bevelEnabled: true,
    bevelSize: bev, bevelThickness: bev, bevelSegments: 1, curveSegments: 4
  });
  g.center();
  return g;
}

/** Camino rectangular en sentido horario (agujero para recortar en una chapa). */
function rectPath(cx, cy, w, h, r) {
  const p = new THREE.Path();
  r = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001));
  const x0 = cx - w / 2, y0 = cy - h / 2;
  p.moveTo(x0 + r, y0);
  p.quadraticCurveTo(x0, y0, x0, y0 + r);
  p.lineTo(x0, y0 + h - r); p.quadraticCurveTo(x0, y0 + h, x0 + r, y0 + h);
  p.lineTo(x0 + w - r, y0 + h); p.quadraticCurveTo(x0 + w, y0 + h, x0 + w, y0 + h - r);
  p.lineTo(x0 + w, y0 + r); p.quadraticCurveTo(x0 + w, y0, x0 + w - r, y0);
  p.lineTo(x0 + r, y0);
  return p;
}

/**
 * Chapa/placa con recortes: es lo que permite que un frontal tenga ventanas,
 * que la carcasa de una gráfica tenga los huecos de los ventiladores o que el
 * panel trasero tenga el hueco de los puertos.
 * Cada recorte es { x, y, r } (círculo) o { x, y, w, h, round } (rectángulo).
 * Las coordenadas UV de las caras grandes van en centímetros, así que los mapas
 * de rejilla se repiten a escala real.
 */
export function plate(w, h, d, cutouts = [], radius = 0.25) {
  const shape = roundedRectShape(w, h, radius);
  for (const c of cutouts) {
    shape.holes.push(c.w === undefined
      ? new THREE.Path().absarc(c.x, c.y, c.r, 0, Math.PI * 2, true)
      : rectPath(c.x, c.y, c.w, c.h, c.round ?? 0.15));
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 16 });
  g.center();
  return g;
}
