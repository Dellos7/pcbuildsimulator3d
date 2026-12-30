// Informe en OpenDocument (.odt), editable en LibreOffice, Word y Google Docs. Es un ZIP con XML.
const esc = v => String(v).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = bytes => { let c = 0xFFFFFFFF; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

/** ZIP sin comprimir: [[nombre, bytes]] → bytes. */
export function zip(files) {
  const chunks = [], central = [];
  let at = 0;
  const push = (list, bytes) => { list.push(bytes); return bytes.length; };
  const header = (sig, fields) => {
    const view = new DataView(new ArrayBuffer(4 + fields.reduce((n, [size]) => n + size, 0)));
    view.setUint32(0, sig, true);
    let p = 4;
    for (const [size, value] of fields) { if (size === 2) view.setUint16(p, value, true); else view.setUint32(p, value, true); p += size; }
    return new Uint8Array(view.buffer);
  };
  for (const [name, data] of files) {
    const id = new TextEncoder().encode(name);
    // Versión 2.0, nombres en UTF-8, sin comprimir y con fecha fija (1-1-1980).
    const common = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 33], [4, crc32(data)], [4, data.length], [4, data.length], [2, id.length], [2, 0]];
    central.push(header(0x02014b50, [[2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), id);
    at += push(chunks, header(0x04034b50, common)) + push(chunks, id) + push(chunks, data);
  }
  const size = central.reduce((n, c) => n + c.length, 0);
  const all = [...chunks, ...central, header(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])];
  const out = new Uint8Array(all.reduce((n, c) => n + c.length, 0));
  let p = 0;
  for (const c of all) { out.set(c, p); p += c.length; }
  return out;
}

const NS = ['office', 'style', 'text', 'table', 'drawing:draw'].map(n => {
  const [urn, prefix = urn] = n.split(':');
  return 'xmlns:' + prefix + '="urn:oasis:names:tc:opendocument:xmlns:' + urn + ':1.0"';
}).join(' ') + ' xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/"';
const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';

const font = (size, color, bold) => '<style:text-properties fo:font-size="' + size + 'pt" fo:color="' + color + '" fo:font-weight="' + (bold ? 'bold' : 'normal') + '" style:font-size-asian="' + size + 'pt" style:font-weight-asian="' + (bold ? 'bold' : 'normal') + '"/>';
const pStyle = (name, para, text, parent = 'Standard', extra = '') => '<style:style style:name="' + name + '" style:family="paragraph" style:parent-style-name="' + parent + '"' + extra + '><style:paragraph-properties ' + para + '/>' + text + '</style:style>';
const cell = (name, props) => '<style:style style:name="' + name + '" style:family="table-cell"><style:table-cell-properties style:vertical-align="middle" ' + props + '/></style:style>';
const table = (name, widths) => '<style:style style:name="' + name + '" style:family="table"><style:table-properties style:width="17cm" table:align="margins" fo:margin-bottom="0.35cm"/></style:style>' +
  widths.map((w, i) => '<style:style style:name="' + name + '.' + 'ABCD'[i] + '" style:family="table-column"><style:table-column-properties style:column-width="' + w + 'cm"/></style:style>').join('');

/** image: { binary, width, height } con un JPEG como cadena de bytes, o null. */
export function reportToOdt(report, image) {
  const p = (style, text) => String(text).split(/\r?\n/).map(l => '<text:p text:style-name="' + style + '">' + esc(l) + '</text:p>').join('');
  const h = (level, text) => '<text:h text:style-name="Heading_20_' + level + '" text:outline-level="' + level + '">' + esc(text) + '</text:h>';
  const td = (style, content, span) => '<table:table-cell table:style-name="' + style + '" office:value-type="string"' + (span ? ' table:number-columns-spanned="' + span + '"' : '') + '>' + content + '</table:table-cell>' +
    '<table:covered-table-cell/>'.repeat(span ? span - 1 : 0);
  const tr = cells => '<table:table-row table:style-name="Row">' + cells.join('') + '</table:table-row>';
  const tbl = (name, columns, rows) => '<table:table table:name="' + name + '" table:style-name="' + name.replace(/\d+$/, '') + '">' +
    [...Array(columns).keys()].map(i => '<table:table-column table:style-name="' + name.replace(/\d+$/, '') + '.' + 'ABCD'[i] + '"/>').join('') + rows + '</table:table>';

  let body = tbl('Banner', 1, tr([td('CellBanner', p('Kicker', report.kicker.toUpperCase() + '  ·  ' + report.date) +
    '<text:p text:style-name="Title">' + esc(report.title) + '</text:p>')]));
  for (const [label, value] of report.people) body += '<text:p text:style-name="Standard"><text:span text:style-name="Muted">' + esc(label) + ': </text:span><text:span text:style-name="Strong">' + esc(value) + '</text:span></text:p>';
  if (image) body += '<text:p text:style-name="Picture"><draw:frame draw:style-name="Frame" draw:name="Montaje" text:anchor-type="as-char" svg:width="17cm" svg:height="' + (17 * image.height / image.width).toFixed(2) +
    'cm"><draw:image xlink:href="Pictures/montaje.jpg" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/><svg:title>Imagen del ordenador montado</svg:title></draw:frame></text:p>';
  body += tbl('Tiles', 4, tr(report.tiles.map(([k, v]) => td('CellTile', p('Small', k) + p('Tile', v)))));

  const head = [['Pieza', 'HeadLeft'], ['Cant.', 'HeadRight'], ['Precio', 'HeadRight'], ['Importe', 'HeadRight']];
  body += h(1, 'Presupuesto') + tbl('Budget', 4,
    '<table:table-header-rows>' + tr(head.map(([t, s]) => td('CellHead', p(s, t)))) + '</table:table-header-rows>' +
    report.lines.map((l, i) => { const s = i % 2 ? 'CellAlt' : 'CellLine'; return tr([td(s, p('Name', l.name) + p('Small', l.detail)), td(s, p('Right', l.qty)), td(s, p('Right', l.price)), td(s, p('RightBold', l.amount))]); }).join('') +
    report.subtotals.map(([k, v]) => tr([td('CellPlain', p('Right', k), 3), td('CellPlain', p('Right', v))])).join('') +
    tr([td('CellTotal', p('Total', 'TOTAL'), 2), td('CellTotal', p('Total', report.total), 2)]));
  body += p('Small', report.footnote);

  let n = 0;
  for (const section of report.sections) {
    body += h(1, section.title);
    for (const b of section.blocks) {
      if (b.type === 'subtitle') body += (b.tag ? p('Tag', b.tag.toUpperCase()) : '') + h(2, b.text);
      else if (b.type === 'text') body += p('Standard', b.text);
      else {
        // Las fichas van en dos columnas de datos; los requisitos, en una.
        const cols = b.compact ? 2 : 1, rows = [];
        for (let i = 0; i < b.pairs.length; i += cols) rows.push(tr(Array.from({ length: cols }, (_, j) => b.pairs[i + j] || ['', ''])
          .flatMap(([k, v]) => [td('CellPair', p('PairKey', k)), td('CellPair', p('PairValue', v))])));
        body += tbl((b.compact ? 'Specs' : 'Pairs') + ++n, cols * 2, rows.join(''));
      }
    }
  }

  const line = 'fo:border-bottom="0.5pt solid #d5dde9" fo:padding="0.12cm"';
  const content = XML + '<office:document-content ' + NS + ' office:version="1.3"><office:automatic-styles>' +
    table('Banner', [17]) + table('Tiles', [4.25, 4.25, 4.25, 4.25]) + table('Budget', [9.2, 1.6, 3.1, 3.1]) + table('Pairs', [8, 9]) + table('Specs', [4.1, 4.4, 4.1, 4.4]) +
    '<style:style style:name="Row" style:family="table-row"><style:table-row-properties fo:keep-together="always"/></style:style>' +
    cell('CellBanner', 'fo:background-color="#1d5fc4" fo:border-bottom="3pt solid #17386e" fo:padding="0.45cm"') +
    cell('CellTile', 'fo:background-color="#f1f5fb" fo:border-left="3pt solid #1d5fc4" fo:border-right="4pt solid #ffffff" fo:padding="0.2cm"') +
    cell('CellHead', 'fo:background-color="#17386e" fo:padding="0.15cm"') + cell('CellLine', line) + cell('CellAlt', 'fo:background-color="#f1f5fb" ' + line) +
    cell('CellPlain', 'fo:padding="0.1cm"') + cell('CellTotal', 'fo:background-color="#1d5fc4" fo:padding="0.2cm"') + cell('CellPair', 'fo:border-bottom="0.5pt solid #d5dde9" fo:padding="0.07cm"') +
    '<style:style style:name="Muted" style:family="text"><style:text-properties fo:color="#5b6779"/></style:style><style:style style:name="Strong" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style>' +
    '<style:style style:name="Frame" style:family="graphic"><style:graphic-properties style:vertical-pos="top" style:vertical-rel="baseline"/></style:style>' +
    '</office:automatic-styles><office:body><office:text>' + body + '</office:text></office:body></office:document-content>';

  const none = 'fo:margin-top="0cm" fo:margin-bottom="0cm"', next = ' style:next-style-name="Standard"';
  const styles = XML + '<office:document-styles ' + NS + ' office:version="1.3"><office:styles>' +
    '<style:default-style style:family="paragraph"><style:text-properties fo:font-family="Arial, \'Liberation Sans\', sans-serif" fo:font-size="10pt" fo:language="es" fo:country="ES" fo:color="#1f2937"/></style:default-style>' +
    '<style:style style:name="Standard" style:family="paragraph" style:class="text"><style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0.12cm" fo:line-height="120%"/></style:style>' +
    pStyle('Title', none, font(22, '#ffffff', true)) + pStyle('Kicker', 'fo:margin-top="0cm" fo:margin-bottom="0.15cm"', font(9.5, '#dbe8fc', true)) +
    pStyle('Heading_20_1', 'fo:margin-top="0.6cm" fo:margin-bottom="0.25cm" fo:keep-with-next="always"', font(15, '#17386e', true), 'Standard', ' style:display-name="Heading 1" style:default-outline-level="1"' + next) +
    pStyle('Heading_20_2', 'fo:margin-top="0.1cm" fo:margin-bottom="0.12cm" fo:keep-with-next="always"', font(11, '#1f2937', true), 'Standard', ' style:display-name="Heading 2" style:default-outline-level="2"' + next) +
    pStyle('Picture', 'fo:margin-top="0.25cm" fo:margin-bottom="0.25cm"', '') + pStyle('Small', none, font(8.5, '#5b6779')) + pStyle('Tile', none, font(12, '#17386e', true)) +
    pStyle('Tag', 'fo:margin-top="0.25cm" fo:margin-bottom="0cm" fo:keep-with-next="always"', font(7.5, '#1d5fc4', true)) +
    pStyle('Name', none, font(10, '#1f2937', true)) + pStyle('Right', none + ' fo:text-align="end"', font(10, '#1f2937')) + pStyle('RightBold', none + ' fo:text-align="end"', font(10, '#1f2937', true)) +
    pStyle('HeadLeft', none, font(9, '#ffffff', true)) + pStyle('HeadRight', none + ' fo:text-align="end"', font(9, '#ffffff', true)) + pStyle('Total', none + ' fo:text-align="end"', font(13, '#ffffff', true)) +
    pStyle('PairKey', none, font(9, '#5b6779')) + pStyle('PairValue', none, font(9, '#1f2937', true)) + pStyle('Footer', none + ' fo:text-align="end"', font(8.5, '#5b6779')) +
    '</office:styles><office:automatic-styles><style:page-layout style:name="A4"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" style:print-orientation="portrait" fo:margin-top="1.6cm" fo:margin-bottom="1.3cm" fo:margin-left="2cm" fo:margin-right="2cm"/>' +
    '<style:footer-style><style:header-footer-properties fo:min-height="0.8cm" fo:margin-top="0.4cm"/></style:footer-style></style:page-layout></office:automatic-styles>' +
    '<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="A4"><style:footer><text:p text:style-name="Footer">' + esc(report.title) + '  ·  Página <text:page-number text:select-page="current">1</text:page-number> de <text:page-count>1</text:page-count></text:p></style:footer></style:master-page></office:master-styles></office:document-styles>';
  // Word cambia la fecha de creación al guardar, y el autor se puede sustituir desde el programa.
  // Los campos propios (user-defined) sobreviven en Word y en LibreOffice, así que los datos van en los dos sitios.
  const own = (name, value) => '<meta:user-defined meta:name="' + name + '" meta:value-type="string">' + esc(value) + '</meta:user-defined>';
  const meta = XML + '<office:document-meta ' + NS + ' office:version="1.3"><office:meta><dc:title>' + esc(report.title) + '</dc:title><dc:language>es-ES</dc:language><meta:creation-date>' + report.created + '</meta:creation-date>' +
    (report.author ? '<meta:initial-creator>' + esc(report.author) + '</meta:initial-creator><dc:creator>' + esc(report.author) + '</dc:creator>' + own('Preparado por', report.author) : '') +
    own('Informe creado', report.created.replace('T', ' ')) + '</office:meta></office:document-meta>';
  const entries = [['/', 'application/vnd.oasis.opendocument.text'], ['content.xml', 'text/xml'], ['styles.xml', 'text/xml'], ['meta.xml', 'text/xml'], ...(image ? [['Pictures/montaje.jpg', 'image/jpeg']] : [])];
  const manifest = XML + '<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">' +
    entries.map(([path, type]) => '<manifest:file-entry manifest:full-path="' + path + '" manifest:media-type="' + type + '"/>').join('') + '</manifest:manifest>';
  const utf8 = s => new TextEncoder().encode(s);
  // «mimetype» tiene que ir el primero y sin comprimir: así se reconoce el tipo de archivo.
  return zip([['mimetype', utf8(entries[0][1])], ['content.xml', utf8(content)], ['styles.xml', utf8(styles)], ['meta.xml', utf8(meta)],
    ...(image ? [['Pictures/montaje.jpg', Uint8Array.from(image.binary, ch => ch.charCodeAt(0))]] : []), ['META-INF/manifest.xml', utf8(manifest)]]);
}
