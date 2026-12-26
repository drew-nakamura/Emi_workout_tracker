// Writes a hash of the app's files into sw.js, so phones notice each new version.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const root = new URL('../public/', import.meta.url), sw = new URL('sw.js', root);
const line = /const VERSION = '[^']*'/;
export function version() {
  const h = createHash('sha256');
  const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`).sort();
  for (const f of files) h.update(f.endsWith('/sw.js') ? readFileSync(f, 'utf8').replace(line, '') : readFileSync(f));
  return h.digest('hex').slice(0, 10);
}
export const stamped = () => readFileSync(sw, 'utf8').match(line)[0].split("'")[1];
if (process.argv[2] === '--write') {
  writeFileSync(sw, readFileSync(sw, 'utf8').replace(line, `const VERSION = '${version()}'`));
  console.log('Version', stamped());
}
