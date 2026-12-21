import test from 'node:test';
import assert from 'node:assert/strict';
import { toPdf, toDocx, blocks, crc32, fileName } from '../extension/lib/export.js';

const TEXT = 'Sam Rivera\nsam@example.com\n\nEXPERIENCE\nShift lead, Northside Café, 2021 to 2024\n• Led a team of 8 (and more).\n\nSkills:\nScheduling & stock';

test('the resume is read as a name, headings, bullets and lines', () => {
  assert.deepEqual(blocks(TEXT).map((b) => b.kind), ['name', 'line', 'gap', 'heading', 'line', 'bullet', 'gap', 'heading', 'line']);
});

test('the PDF is a real PDF with the text in it', () => {
  const b = toPdf(TEXT, { size: 'a4' });
  const s = Buffer.from(b).toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4'));
  assert.ok(s.trimEnd().endsWith('%%EOF'));
  assert.match(s, /\(Sam Rivera\) Tj/);
  assert.match(s, /\(Led a team of 8 \\\(and more\\\)\.\) Tj/);
  assert.match(s, /MediaBox \[0 0 595\.28 841\.89\]/);
});

test('the Word file is a zip with a document that holds the text', () => {
  const b = Buffer.from(toDocx(TEXT));
  assert.equal(b.readUInt32LE(0), 0x04034b50);
  const s = b.toString('utf8');
  for (const name of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml']) assert.ok(s.includes(name), name);
  assert.match(s, /Scheduling &amp; stock/);
  assert.match(s, /<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"\/><w:b\/><w:color w:val="0F2554"\/><w:sz w:val="36"\/>/);
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  assert.equal(fileName('Resume', { company: 'Northgate / Retail', title: 'Lead' }, 'pdf'), 'Resume - Northgate  Retail.pdf');
});
