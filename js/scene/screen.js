// ---------------------------------------------------------------------------
// Lo que se ve en la pantalla del equipo: sin señal, inicio de la placa, aviso
// de que no hay sistema, logotipo… Se dibuja igual en el monitor 3D y en la
// tarjeta de encendido. Los logotipos son versiones simplificadas hechas a mano.
// ---------------------------------------------------------------------------

const TAU = Math.PI * 2;

/** Dibuja el logotipo de un sistema dentro de un cuadrado de lado 1 centrado en (0, 0). */
const LOGOS = {
  windows(x) {
    x.fillStyle = '#2f9bf0';
    for (const a of [-0.46, 0.03]) for (const b of [-0.46, 0.03]) x.fillRect(a, b, 0.43, 0.43);
  },
  ubuntu(x) {
    disc(x, '#e95420');
    x.strokeStyle = '#fff'; x.lineWidth = 0.085;
    for (let i = 0; i < 3; i++) {
      const a = Math.PI + i * TAU / 3;
      x.beginPath(); x.arc(0, 0, 0.23, a + 0.42, a + TAU / 3 - 0.42); x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.075, 0, TAU); x.fill();
    }
  },
  mint(x) {
    disc(x, '#69b53f');
    x.strokeStyle = '#fff'; x.lineWidth = 0.09; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath();                                 // la «L» que abraza a la «m»
    x.moveTo(-0.29, -0.27); x.lineTo(-0.29, 0.08); x.arc(-0.1, 0.08, 0.19, Math.PI, Math.PI / 2, true);
    x.lineTo(0.12, 0.27); x.arc(0.12, 0.08, 0.19, Math.PI / 2, 0, true);
    x.lineTo(0.31, -0.06); x.arc(0.215, -0.06, 0.095, 0, Math.PI, true); x.lineTo(0.12, 0.08);
    x.moveTo(0.12, -0.06); x.arc(0.025, -0.06, 0.095, 0, Math.PI, true); x.lineTo(-0.07, 0.08);
    x.stroke();
  },
  debian(x) {
    x.strokeStyle = '#d70a53'; x.lineCap = 'round';
    const at = t => { const a = -0.5 - t * 9.2, r = 0.44 * (1 - t) ** 0.8 + 0.03; return [Math.cos(a) * r * 0.9, Math.sin(a) * r]; };
    for (let i = 0; i < 90; i++) {                 // espiral de trazo cada vez más fino
      x.lineWidth = 0.02 + 0.075 * Math.sin(Math.min(1, i / 60) * Math.PI);
      x.beginPath(); x.moveTo(...at(i / 90)); x.lineTo(...at((i + 1) / 90)); x.stroke();
    }
  },
  fedora(x) {
    disc(x, '#3c6eb4');
    x.strokeStyle = '#fff'; x.lineWidth = 0.09; x.lineCap = 'round';
    x.beginPath();
    x.arc(0.14, -0.12, 0.14, -0.35, Math.PI, true); x.lineTo(0, 0.13); x.arc(-0.14, 0.13, 0.14, 0, Math.PI * 1.5);
    x.moveTo(-0.13, 0); x.lineTo(0.14, 0);
    x.stroke();
  }
};
function disc(x, color) { x.fillStyle = color; x.beginPath(); x.arc(0, 0, 0.48, 0, TAU); x.fill(); }

export const LOGO_IDS = Object.keys(LOGOS);

export function drawLogo(x, id, cx, cy, size) {
  x.save(); x.translate(cx, cy); x.scale(size, size);
  LOGOS[id]?.(x);
  x.restore();
}

/**
 * @param {CanvasRenderingContext2D} x
 * @param {string} kind off | nosignal | post | noboot | blocked | loading | os
 * @param {{board?: string, os?: object, label?: string}} info
 */
export function drawScreen(x, w, h, kind, { board = '', os = null, label = '' } = {}) {
  const text = (s, y, size, color = '#fff', weight = 'normal', font = '"Segoe UI", Arial, sans-serif') => {
    x.fillStyle = color; x.textAlign = 'center'; x.font = weight + ' ' + Math.round(size * h) + 'px ' + font;
    x.fillText(s, w / 2, y * h, w * 0.94);
  };
  x.fillStyle = kind === 'off' ? '#12161c' : kind === 'blocked' ? '#f4f7fb' : '#05080d';
  x.fillRect(0, 0, w, h);

  if (kind === 'off') { if (label) text(label, 0.11, 0.045, '#66717f'); return; }
  if (kind === 'nosignal') {
    x.fillStyle = '#1f4f9e'; x.fillRect(w * 0.27, h * 0.38, w * 0.46, h * 0.24);
    text('Sin señal', 0.535, 0.1, '#fff', 'bold');
  }
  if (kind === 'post') {
    text(board || 'Placa base', 0.52, 0.17, '#fff', 'bold');
    text('Pulsa SUPR para entrar en la BIOS', 0.88, 0.05, '#a9b4c2');
  }
  if (kind === 'noboot') {
    text('No se encuentra ningún dispositivo de arranque', 0.45, 0.062, '#e6ebf1', 'normal', 'monospace');
    text('Inserta un medio de arranque y pulsa una tecla_', 0.57, 0.055, '#a9b4c2', 'normal', 'monospace');
  }
  if (kind === 'blocked') {
    if (os) drawLogo(x, os.specs.logo, w / 2, h * 0.26, h * 0.26);
    text('Este PC no puede ejecutar ' + (os?.name.replace(/ (Home|Pro).*$/, '') || 'este sistema'), 0.58, 0.075, '#1d2733', 'bold');
    text('No cumple los requisitos mínimos de instalación.', 0.7, 0.055, '#5f6d81');
  }
  if ((kind === 'loading' || kind === 'os') && os) {
    drawLogo(x, os.specs.logo, w / 2, h * 0.4, h * 0.42);
    if (kind === 'os') text(os.name.replace(' (OEM)', ''), 0.8, 0.1, '#fff', 'bold');
    else for (let i = 0; i < 5; i++) {
      x.fillStyle = 'rgba(255,255,255,' + (0.25 + i * 0.18) + ')';
      x.beginPath(); x.arc(w / 2 + (i - 2) * h * 0.06, h * 0.8, h * 0.014, 0, TAU); x.fill();
    }
  }
}
