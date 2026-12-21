// Your fitted resume (or a cover letter) as a PDF or a Word file, made in the browser.
// Plain and readable, so applicant tracking systems can read it too: one column, standard fonts.
import { PDF, textWidth } from './pdf.js';

/** Splits text into blocks: the name at the top, section headings, bullets and plain lines. */
export function blocks(text) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let first = true;
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) { if (out.length && out[out.length - 1].kind !== 'gap') out.push({ kind: 'gap' }); continue; }
    if (first) { out.push({ kind: 'name', text: l }); first = false; continue; }
    const bullet = l.match(/^[•·▪●◦*-]\s+(.*)$/);
    if (bullet) out.push({ kind: 'bullet', text: bullet[1] });
    else if (l.length <= 40 && (l === l.toUpperCase() && /\p{Lu}/u.test(l) || /^(experience|work experience|education|skills|summary|profile|projects|certifications|languages|volunteering|awards)\s*:?$/i.test(l))) out.push({ kind: 'heading', text: l.replace(/:$/, '') });
    else out.push({ kind: 'line', text: l });
  }
  return out;
}

function wrap(text, font, size, width) {
  const words = String(text).split(/\s+/);
  const rows = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (textWidth(next, font, size) > width && cur) { rows.push(cur); cur = w; } else cur = next;
  }
  if (cur) rows.push(cur);
  return rows;
}

/** A PDF of the text on US Letter or A4 pages. */
export function toPdf(text, { title = 'Resume', size = 'letter' } = {}) {
  const [W, H] = size === 'a4' ? [595.28, 841.89] : [612, 792];
  const M = 54, width = W - M * 2;
  const pdf = new PDF({ title, producer: 'Stepladder' });
  let page = pdf.addPage(W, H);
  let y = H - M;
  const need = (h) => { if (y - h < M) { page = pdf.addPage(W, H); y = H - M; } };
  for (const b of blocks(text)) {
    if (b.kind === 'gap') { y -= 6; continue; }
    if (b.kind === 'name') { need(26); page.text(b.text, M, y - 18, { font: 'helvetica-bold', size: 18, color: '#0F2554' }); y -= 28; continue; }
    if (b.kind === 'heading') { need(30); y -= 6; page.text(b.text.toUpperCase(), M, y - 11, { font: 'helvetica-bold', size: 10.5, color: '#0F2554' }); page.line(M, y - 15, W - M, y - 15, { color: '#B9CDE8', width: 0.6 }); y -= 22; continue; }
    const indent = b.kind === 'bullet' ? 14 : 0;
    const rows = wrap(b.text, 'helvetica', 10.5, width - indent);
    rows.forEach((r, i) => {
      need(14);
      if (i === 0 && indent) page.text('•', M + 3, y - 10.5, { size: 10.5, color: '#3A4F75' });
      page.text(r, M + indent, y - 10.5, { size: 10.5, color: '#1C2B45' });
      y -= 14;
    });
  }
  return pdf.toBytes();
}

/* ---------------------------------------------------------------- Word (.docx) */

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
// Word expects these settings in a fixed order: fonts, bold, colour, size; borders, spacing, indent.
const run = (t, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${o.bold ? '<w:b/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}${o.size ? `<w:sz w:val="${o.size}"/>` : ''}</w:rPr><w:t xml:space="preserve">${xml(t)}</w:t></w:r>`;
const para = (inner, o = {}) => `<w:p><w:pPr>${o.border ? '<w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="B9CDE8"/></w:pBdr>' : ''}<w:spacing w:before="${o.before ?? 0}" w:after="${o.after ?? 60}"/>${o.indent ? `<w:ind w:left="${o.indent}" w:hanging="220"/>` : ''}</w:pPr>${inner}</w:p>`;

export function documentXml(text) {
  const body = blocks(text).map((b) => {
    if (b.kind === 'gap') return '';
    if (b.kind === 'name') return para(run(b.text, { bold: true, size: 36, color: '0F2554' }), { after: 120 });
    if (b.kind === 'heading') return para(run(b.text.toUpperCase(), { bold: true, size: 21, color: '0F2554' }), { before: 160, after: 80, border: true });
    if (b.kind === 'bullet') return para(run('•\t' + b.text, { size: 21 }), { indent: 220 });
    return para(run(b.text, { size: 21 }));
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080"/></w:sectPr></w:body></w:document>`;
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(bytes) { let c = 0xffffffff; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

/** A zip file of { name: string or bytes }, stored without compression. */
export function zip(files) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = typeof content === 'string' ? enc.encode(content) : content;
    const nameBytes = enc.encode(name);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true); local.setUint16(8, 0, true);
    local.setUint16(10, 0, true); local.setUint16(12, 0x21, true); local.setUint32(14, crc, true); local.setUint32(18, data.length, true); local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true); local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), nameBytes, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, nameBytes.length, true); c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const size = central.reduce((a, p) => a + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, Object.keys(files).length, true); end.setUint16(10, Object.keys(files).length, true);
  end.setUint32(12, size, true); end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, p) => a + p.length, 0));
  let at = 0;
  for (const p of all) { out.set(p, at); at += p.length; }
  return out;
}

/** A Word file of the text. */
export function toDocx(text) {
  return zip({
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': documentXml(text),
  });
}

/** A file name like "Resume - Example Co.pdf". */
export function fileName(kind, app, ext) {
  const who = [app?.company, app?.title].filter(Boolean)[0] || 'job';
  return `${kind} - ${String(who).replace(/[\\/:*?"<>|]+/g, '').slice(0, 60).trim()}.${ext}`;
}
