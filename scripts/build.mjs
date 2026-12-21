// Copies the extension's pages into site/app/ for the demo on the website, adding demo.js, which
// stands in for the browser and the AI. Run it after changing anything in extension/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['manifest.json', 'background.js']);
const TAG = '<script src="demo.js"></script>\n';

/** Every file the demo needs from extension/, as { path: contents }. */
export function demoFiles() {
  const out = {};
  const walk = (dir) => {
    for (const name of fs.readdirSync(path.join(root, 'extension', dir)).sort()) {
      const rel = dir ? `${dir}/${name}` : name;
      if (SKIP.has(rel)) continue;
      const full = path.join(root, 'extension', rel);
      if (fs.statSync(full).isDirectory()) { walk(rel); continue; }
      let data = fs.readFileSync(full);
      if (rel.endsWith('.html')) data = Buffer.from(data.toString('utf8').replace('<script type="module"', `${TAG}<script type="module"`));
      out[rel] = data;
    }
  };
  walk('');
  out['index.html'] = out['app.html'];
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [rel, data] of Object.entries(demoFiles())) {
    const to = path.join(root, 'site/app', rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, data);
  }
  console.log('site/app/');
}
