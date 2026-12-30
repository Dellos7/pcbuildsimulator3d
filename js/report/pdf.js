// PDF del informe, escrito a mano para no depender de ninguna biblioteca. Usa Helvetica,
// que está en todos los lectores: sólo hay que saber lo que ocupa cada letra.
const digits = '556 '.repeat(10);
const table = text => text.trim().split(/\s+/).map(Number);
const WIDTHS = {
  F1: table('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 ' + digits + '278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'),
  F2: table('278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 ' + digits + '333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584')
};
const SPECIAL = { '€': [0x80, 556], '…': [0x85, 1000], '‘': [0x91, 222], '’': [0x92, 222], '“': [0x93, 333], '”': [0x94, 333], '•': [0x95, 350], '–': [0x96, 556], '—': [0x97, 1000], '™': [0x99, 1000] };
const OTHER = { '\u00a0': 278, '·': 278, '×': 584, '±': 584, '¿': 611, '¡': 333, '®': 737, '©': 737, 'º': 365, 'ª': 370, '°': 400, '²': 333, '³': 333, '¹': 333, 'ß': 611, 'Æ': 1000, 'æ': 889, 'ø': 611, 'Ø': 778 };

/** Deja sólo lo que la fuente puede dibujar. Cambia lo que tiene equivalente y quita los emojis. */
export function printable(text) {
  let out = '';
  for (const ch of String(text).normalize('NFC').replace(/≈ ?/g, 'aprox. ').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/\t/g, ' ').replace(/[\u202f\u2009]/g, '\u00a0')) {
    const code = ch.codePointAt(0);
    if (SPECIAL[ch] || code >= 32 && code <= 126 || code >= 160 && code <= 255) out += ch;
    else out += [...ch.normalize('NFD')].filter(c => /[A-Za-z]/.test(c)).join('');
  }
  return out;
}
const charWidth = (ch, font) => {
  if (SPECIAL[ch]) return SPECIAL[ch][1];
  const w = WIDTHS[font][ch.charCodeAt(0) - 32];
  return w ?? OTHER[ch] ?? WIDTHS[font][ch.normalize('NFD').charCodeAt(0) - 32] ?? 556;
};
export const textWidth = (text, font, size) => [...text].reduce((n, ch) => n + charWidth(ch, font), 0) * size / 1000;
const encode = text => [...text].map(ch => {
  const s = SPECIAL[ch] ? String.fromCharCode(SPECIAL[ch][0]) : ch;
  return '()\\'.includes(s) ? '\\' + s : s;
}).join('');

/** Parte un texto en líneas que caben en ese ancho; también las palabras demasiado largas. */
export function wrap(text, font, size, width) {
  const lines = [];
  for (const paragraph of String(text).split(/\r?\n/)) {
    let line = '';
    for (let word of printable(paragraph).split(' ')) {
      const joined = line ? line + ' ' + word : word;
      if (textWidth(joined, font, size) <= width) { line = joined; continue; }
      if (line) lines.push(line);
      while (textWidth(word, font, size) > width) {
        let n = 1;
        while (textWidth(word.slice(0, n + 1), font, size) <= width) n++;
        lines.push(word.slice(0, n)); word = word.slice(n);
      }
      line = word;
    }
    lines.push(line);
  }
  return lines;
}

const C = { blue: '#1d5fc4', deep: '#17386e', text: '#1f2937', muted: '#5b6779', line: '#d5dde9', soft: '#f1f5fb', white: '#ffffff', pale: '#dbe8fc' };
const rgb = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
const PAGE = { w: 595.28, h: 841.89, m: 42, bottom: 790 };
const INNER = PAGE.w - PAGE.m * 2;

/** image: { binary, width, height } con un JPEG como cadena de bytes, o null. */
export function reportToPdf(report, image) {
  const pages = [];
  let page, y;
  const newPage = () => { pages.push(page = []); y = PAGE.m; };
  // La y se mide desde arriba; el PDF la mide desde abajo.
  const rect = (x, top, w, h, color) => page.push(rgb(color) + ' rg ' + [x, PAGE.h - top - h, w, h].map(n => n.toFixed(2)).join(' ') + ' re f');
  const put = (text, x, base, { font = 'F1', size = 10, color = C.text, right = false } = {}) => {
    const s = printable(text);
    if (right) x -= textWidth(s, font, size);
    page.push('BT ' + rgb(color) + ' rg /' + font + ' ' + size + ' Tf ' + x.toFixed(2) + ' ' + (PAGE.h - base).toFixed(2) + ' Td (' + encode(s) + ') Tj ET');
  };
  const room = h => { if (y + h > PAGE.bottom) { newPage(); return true; } return false; };

  // ------------------------------------------------------------ cabecera
  newPage();
  const titleLines = wrap(report.title, 'F2', 22, INNER);
  const head = 62 + titleLines.length * 26;
  rect(0, 0, PAGE.w, head, C.blue);
  rect(0, head, PAGE.w, 4, C.deep);
  put(report.kicker.toUpperCase(), PAGE.m, 34, { font: 'F2', size: 9.5, color: C.pale });
  put(report.date, PAGE.w - PAGE.m, 34, { size: 9.5, color: C.pale, right: true });
  titleLines.forEach((l, i) => put(l, PAGE.m, 62 + i * 26, { font: 'F2', size: 22, color: C.white }));
  y = head + 22;
  for (const [label, value] of report.people) {
    wrap(value, 'F2', 10, INNER - 85).forEach((l, i) => {
      if (!i) put(label, PAGE.m, y, { color: C.muted });
      put(l, PAGE.m + 85, y, { font: 'F2' });
      y += 15;
    });
  }
  y += report.people.length ? 0 : -6;

  if (image) {
    const h = INNER * image.height / image.width;
    page.push('q ' + INNER.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' ' + PAGE.m + ' ' + (PAGE.h - y - h).toFixed(2) + ' cm /Im1 Do Q');
    y += h + 12;
  }
  const gap = 8, tw = (INNER - gap * (report.tiles.length - 1)) / report.tiles.length;
  report.tiles.forEach(([label, value], i) => {
    const x = PAGE.m + i * (tw + gap);
    rect(x, y, tw, 44, C.soft); rect(x, y, 3, 44, C.blue);
    put(label, x + 11, y + 16, { size: 8.5, color: C.muted });
    put(value, x + 11, y + 33, { font: 'F2', size: 13, color: C.deep });
  });
  y += 44 + 26;

  // ------------------------------------------------------------ presupuesto
  const heading = text => { room(70); put(text, PAGE.m, y + 4, { font: 'F2', size: 15, color: C.deep }); rect(PAGE.m, y + 11, 34, 2.5, C.blue); y += 26; };
  const right = PAGE.w - PAGE.m - 8, col = { qty: right - 165, price: right - 85, amount: right }, nameW = col.qty - 35 - PAGE.m - 8;
  const tableHead = () => {
    rect(PAGE.m, y, INNER, 20, C.deep);
    const s = { font: 'F2', size: 9, color: C.white };
    put('Pieza', PAGE.m + 8, y + 13.5, s);
    put('Cant.', col.qty, y + 13.5, { ...s, right: true });
    put('Precio', col.price, y + 13.5, { ...s, right: true });
    put('Importe', col.amount, y + 13.5, { ...s, right: true });
    y += 20;
  };
  heading('Presupuesto');
  tableHead();
  report.lines.forEach((l, i) => {
    const names = wrap(l.name, 'F2', 10, nameW), details = wrap(l.detail, 'F1', 8.5, nameW), h = 11 + names.length * 12 + details.length * 11;
    if (room(h)) tableHead();
    if (i % 2) rect(PAGE.m, y, INNER, h, C.soft);
    names.forEach((t, n) => put(t, PAGE.m + 8, y + 15 + n * 12, { font: 'F2' }));
    details.forEach((t, n) => put(t, PAGE.m + 8, y + 15 + names.length * 12 + n * 11 - 1, { size: 8.5, color: C.muted }));
    put(l.qty, col.qty, y + 15, { right: true });
    put(l.price, col.price, y + 15, { right: true });
    put(l.amount, col.amount, y + 15, { font: 'F2', right: true });
    y += h;
    rect(PAGE.m, y - 0.5, INNER, 0.5, C.line);
  });
  room(report.subtotals.length * 16 + 60);
  y += 6;
  for (const [label, value] of report.subtotals) {
    put(label, col.price, y + 11, { color: C.muted, right: true }); put(value, col.amount, y + 11, { right: true });
    y += 16;
  }
  y += 4;
  rect(col.qty - 40, y, PAGE.w - PAGE.m - col.qty + 40, 28, C.blue);
  put('TOTAL', col.qty - 28, y + 18.5, { font: 'F2', size: 11, color: C.white });
  put(report.total, col.amount, y + 19, { font: 'F2', size: 14, color: C.white, right: true });
  y += 44;
  for (const l of wrap(report.footnote, 'F1', 8.5, INNER)) { room(12); put(l, PAGE.m, y, { size: 8.5, color: C.muted }); y += 12; }

  // ------------------------------------------------------------ resto
  const paragraph = (text, x, width, style, step) => { for (const l of wrap(text, style.font || 'F1', style.size || 10, width)) { room(step); put(l, x, y + 9, style); y += step; } };
  for (const section of report.sections) {
    y += 22;
    heading(section.title);
    for (const b of section.blocks) {
      if (b.type === 'subtitle') {
        room(48); y += 4;
        if (b.tag) paragraph(b.tag.toUpperCase(), PAGE.m, INNER, { font: 'F2', size: 7.5, color: C.blue }, 14);
        paragraph(b.text, PAGE.m, INNER, { font: 'F2', size: 11 }, 15);
        y += 2;
      } else if (b.type === 'text') { paragraph(b.text, PAGE.m, INNER, {}, 14); y += 6; }
      else {
        // Las fichas van en dos columnas; los requisitos, a todo el ancho.
        const cols = b.compact ? 2 : 1, w = (INNER - (cols - 1) * 20) / cols, size = b.compact ? 9 : 9.5;
        for (let i = 0; i < b.pairs.length; i += cols) {
          const row = b.pairs.slice(i, i + cols).map(([k, v]) => [wrap(k, 'F1', size, w * 0.52 - 8), wrap(v, 'F2', size, w * 0.48)]);
          const h = Math.max(...row.flat().map(l => l.length)) * 12 + 4;
          room(h);
          row.forEach(([k, v], n) => {
            const x = PAGE.m + n * (w + 20);
            k.forEach((l, j) => put(l, x, y + 10 + j * 12, { size, color: C.muted }));
            v.forEach((l, j) => put(l, x + w * 0.52, y + 10 + j * 12, { size, font: 'F2' }));
            rect(x, y + h - 0.5, w, 0.5, C.line);
          });
          y += h;
        }
        y += 8;
      }
    }
  }
  pages.forEach((p, i) => {
    page = p;
    rect(PAGE.m, 806, INNER, 0.5, C.line);
    put(wrap(report.title, 'F1', 8.5, INNER - 90)[0], PAGE.m, 820, { size: 8.5, color: C.muted });
    put('Página ' + (i + 1) + ' de ' + pages.length, PAGE.w - PAGE.m, 820, { size: 8.5, color: C.muted, right: true });
  });

  // ------------------------------------------------------------ archivo
  const objects = [];
  const add = body => objects.push(body);                      // devuelve su número
  const stream = (dict, data) => '<< ' + dict + ' /Length ' + data.length + ' >>\nstream\n' + data + '\nendstream';
  const hex = text => '<FEFF' + [...text].flatMap(ch => ch.split('')).map(u => u.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>';
  add('<< /Type /Catalog /Pages 2 0 R /Lang (es-ES) /ViewerPreferences << /DisplayDocTitle true >> >>');
  add('');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  add('<< /Title ' + hex(report.title) + (report.author ? ' /Author ' + hex(report.author) : '') +
    ' /CreationDate (D:' + report.created.replace(/\D/g, '') + ') /Creator (Simulador de montaje de PC) >>');
  const im = image && add(stream('/Type /XObject /Subtype /Image /Width ' + image.width + ' /Height ' + image.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', image.binary));
  const kids = pages.map(p => {
    const content = add(stream('', p.join('\n')));
    return add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PAGE.w + ' ' + PAGE.h + '] /Contents ' + content + ' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' +
      (im ? ' /XObject << /Im1 ' + im + ' 0 R >>' : '') + ' >> >>') + ' 0 R';
  });
  objects[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets = objects.map((body, i) => { const at = out.length; out += (i + 1) + ' 0 obj\n' + body + '\nendobj\n'; return at; });
  const xref = out.length;
  out += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n' + offsets.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') +
    'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Uint8Array.from(out, ch => ch.charCodeAt(0));
}
