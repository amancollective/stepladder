import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { demoFiles } from '../scripts/build.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('the extension asks for few permissions, and reads other sites only when you allow it', () => {
  const m = JSON.parse(read('extension/manifest.json'));
  assert.equal(m.manifest_version, 3);
  assert.deepEqual(m.permissions.sort(), ['activeTab', 'alarms', 'scripting', 'sidePanel', 'storage']);
  assert.deepEqual(m.host_permissions, ['https://api.anthropic.com/*', 'https://api.openai.com/*']);
  assert.ok(!m.content_scripts, 'no scripts run on pages by themselves');
  assert.match(m.content_security_policy.extension_pages, /script-src 'self'/);
  for (const p of [...Object.values(m.icons), m.side_panel.default_path, m.background.service_worker]) assert.ok(fs.existsSync(path.join(root, 'extension', p)), p);
});

test('every file the pages load is there, and no page builds HTML from text', () => {
  for (const page of ['panel.html', 'app.html']) {
    for (const [, src] of read(`extension/${page}`).matchAll(/(?:src|href)="([^"#:]+)"/g)) assert.ok(fs.existsSync(path.join(root, 'extension', src)), `${page}: ${src}`);
  }
  for (const f of ['panel.js', 'app.js', 'lib/ui.js', 'lib/fill.js', 'background.js']) assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/.test(read(`extension/${f}`)), f);
  assert.ok(!/\.submit\(|requestSubmit|click\(\)/.test(read('extension/lib/fill.js')), 'filling never submits or clicks');
});

test('the demo on the website is a copy of the extension (run "npm run build" if this fails)', () => {
  for (const [rel, data] of Object.entries(demoFiles())) assert.ok(Buffer.compare(fs.readFileSync(path.join(root, 'site/app', rel)), data) === 0, rel);
});
