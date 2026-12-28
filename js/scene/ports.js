// ---------------------------------------------------------------------------
// Dónde va cada conector del panel trasero de la placa y de la gráfica.
//
// Lo usan a la vez la textura (rótulos, USB, red, audio) y las piezas 3D
// (conectores de vídeo), para que rótulo y conector siempre coincidan.
// Medidas en centímetros desde la esquina superior izquierda, vista desde atrás.
// ---------------------------------------------------------------------------

/** Tamaño de cada conector de vídeo, con su embellecedor, tumbado. */
export const VIDEO_PORT_SIZE = {
  HDMI: { w: 1.5, h: 0.6 },
  DisplayPort: { w: 1.65, h: 0.6 },
  VGA: { w: 3.1, h: 1.25 },
  'DVI-D': { w: 3.7, h: 1.3 }
};
export const IO_WIDTH = 4.4;
const LABEL = 0.55;                      // hueco del rótulo, debajo del conector
const spread = (n, width) => Array.from({ length: n }, (_, i) => width * (i + 0.5) / n);

/**
 * Panel de la placa base. En una torre la placa está de pie, así que sus
 * conectores quedan en vertical, igual que en un ordenador real.
 */
export function rearIoLayout(wifi, ports, height) {
  const small = ports.filter(p => VIDEO_PORT_SIZE[p].w < 2), big = ports.filter(p => VIDEO_PORT_SIZE[p].w >= 2);
  const videoRow = list => ({ kind: 'video', ports: list, h: Math.max(...list.map(p => VIDEO_PORT_SIZE[p].w)) + LABEL });
  const rows = [
    ...(wifi ? [{ kind: 'wifi', h: 1.0 }] : []),
    { kind: 'ps2', h: 1.4 },
    ...(small.length ? [videoRow(small)] : []),
    ...(big.length ? [videoRow(big)] : []),
    { kind: 'usb', h: 1.35 },
    { kind: 'lan', h: 1.4 },
    { kind: 'audio', h: 1.0 }
  ];
  const gap = (height - rows.reduce((a, r) => a + r.h, 0)) / (rows.length + 1);
  let v = gap;
  const video = [];
  for (const r of rows) {
    r.v = v;
    if (r.kind === 'video') spread(r.ports.length, IO_WIDTH).forEach((u, i) => {
      video.push({ type: r.ports[i], u, v: v + (r.h - LABEL) / 2, labelV: v + r.h - 0.12 });
    });
    v += r.h + gap;
  }
  return { rows, video, gap };
}

/**
 * Chapa de la gráfica: las salidas van en la ranura de arriba y la segunda, si
 * la hay, es la rejilla del aire. Con más de una DisplayPort, como es habitual.
 */
export function gpuPortLayout({ videoPorts, power }, width) {
  const dp = !videoPorts.includes('DisplayPort') ? 0 : !videoPorts.includes('HDMI') ? 4 : power ? 3 : 1;
  const list = [...videoPorts.filter(p => p !== 'DisplayPort'), ...Array(dp).fill('DisplayPort')];
  return list.map((type, i) => ({ type, u: width / 2 + (i - (list.length - 1) / 2) * 2.5, v: 0.72, labelV: 1.6 }));
}
