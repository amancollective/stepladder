// Makes dist/stepladder.zip from extension/, ready for the Chrome Web Store or to share.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zip } from '../extension/lib/export.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = {};
const walk = (dir) => {
  for (const name of fs.readdirSync(path.join(root, 'extension', dir)).sort()) {
    const rel = dir ? `${dir}/${name}` : name;
    const full = path.join(root, 'extension', rel);
    if (fs.statSync(full).isDirectory()) walk(rel); else files[rel] = new Uint8Array(fs.readFileSync(full));
  }
};
walk('');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/stepladder.zip'), zip(files));
console.log(`dist/stepladder.zip (${Object.keys(files).length} files)`);
