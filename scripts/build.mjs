// Assembles src/ into the single-file index.html that is served, plus sw.js and version.json.
// Usage: node scripts/build.mjs            (writes index.html, sw.js, version.json)
//        node scripts/build.mjs --check    (exits 1 if index.html is stale)
import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = p => readFileSync(join(root, p), 'utf8');
const strip = s => s.replace(/\n$/, '');
const js = readdirSync(join(root, 'src/js')).filter(f => f.endsWith('.js')).sort()
  .map(f => strip(rd('src/js/' + f))).join('\n');
// The JS files share one block scope. Two top-level functions with the same name do not
// throw there: the later file silently replaces the earlier one (this once broke the
// monster's tree climb). Refuse to build when a name is declared at the start of a line twice.
{ const seen = new Map(), dups = [];
  for (const f of readdirSync(join(root, 'src/js')).filter(f => f.endsWith('.js')).sort())
    for (const m of rd('src/js/' + f).matchAll(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^(?:let|const|var|class)\s+([A-Za-z_$][\w$]*)/gm)) {
      const n = m[1] || m[2]; if (seen.has(n)) dups.push(n + ' (' + seen.get(n) + ', ' + f + ')'); else seen.set(n, f); }
  if (dups.length) { console.error('duplicate top-level names: ' + dups.join('; ')); process.exit(1); } }
const css = readdirSync(join(root, 'src/css')).filter(f => f.endsWith('.css')).sort((a, b) => a == 'fonts.css' ? -1 : b == 'fonts.css' ? 1 : a.localeCompare(b))
  .map(f => strip(rd('src/css/' + f))).join('\n');
const raw = [strip(rd('src/html/head.html')), '<style>', css, '</style></head><body>', strip(rd('src/html/body.html')),
  '<script>', '{', js, '}', '</script></body></html>'].join('\n') + '\n';
// The build id is a hash of the page and the assets. The page carries it (<meta name="gw-build">), version.json
// publishes it, and the service worker's cache is named after it, so a running game can tell when a newer one is out.
let assetsSig = '', hashes = '';
try { const walk = d => readdirSync(join(root, d), {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
  const H = walk('assets').sort().map(f => [f, createHash('sha256').update(readFileSync(join(root, f))).digest('hex').slice(0, 10)]);
  assetsSig = H.join(); hashes = H.filter(([f]) => /\.(webp|bin)$/.test(f)).map(([f, h]) => `'${f}': '${h}'`).join(', '); } catch (e) {}   // (the service worker's: src/sw.js)
// Icons keep their file names, so every reference to them carries ?v=<hash of the icon files>. When the icons
// change, the addresses change, and browsers, the service worker and installed apps fetch the new ones.
const iconFiles = readdirSync(join(root, 'icons')).filter(f => f.endsWith('.png')).sort();
const iconV = createHash('sha256').update(Buffer.concat(iconFiles.map(f => readFileSync(join(root, 'icons', f))))).digest('hex').slice(0, 8);
const withIconV = s => s.replace(/(icons\/[\w.-]+\.png)(\?v=\w+)?/g, `$1?v=${iconV}`);
const build = createHash('sha256').update(raw + assetsSig + iconV).digest('hex').slice(0, 12);
const out = withIconV(raw.replace('__BUILD__', build));
// the service worker shows friends' names in notifications through the game's own family-friendly filter
const sw = withIconV(rd('src/sw.js').replace('__VERSION__', build).replace('/*__HASH__*/', hashes).replace('/*__FILTER__*/', () => strip(rd('src/js/71-filter.js'))));
const manifest = withIconV(rd('manifest.webmanifest'));
// favicon.ico (browsers ask for it on their own): an ICO holding the 32 and 64 px PNGs
const ico = (() => { const pngs = ['favicon-32.png', 'favicon-64.png'].map(f => readFileSync(join(root, 'icons', f)));
  const h = Buffer.alloc(6 + 16 * pngs.length); h.writeUInt16LE(0, 0); h.writeUInt16LE(1, 2); h.writeUInt16LE(pngs.length, 4);
  let off = h.length; pngs.forEach((b, i) => { const e = 6 + 16 * i, sz = b.readUInt32BE(16);
    h.writeUInt8(sz >= 256 ? 0 : sz, e); h.writeUInt8(sz >= 256 ? 0 : sz, e + 1); h.writeUInt16LE(1, e + 4); h.writeUInt16LE(32, e + 6);
    h.writeUInt32LE(b.length, e + 8); h.writeUInt32LE(off, e + 12); off += b.length });
  return Buffer.concat([h, ...pngs]) })();
const version = JSON.stringify({build}) + '\n';
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = rd('index.html') } catch (e) {}
  if (cur !== out) { console.error('index.html is out of date: run node scripts/build.mjs'); process.exit(1) }
  console.log('index.html is up to date');
} else {
  /* the id of a news entry decides who sees the pop-up: used twice, somebody misses one */
  { const ids = [...readFileSync(join(root, 'src/js/96d-news.js'), 'utf8').matchAll(/^\s*\{id: '([^']+)'/gm)].map(m => m[1]), two = ids.find((x, i) => ids.indexOf(x) != i); if (two) { console.error('two news entries have the id ' + two); process.exit(1) } }
  writeFileSync(join(root, 'index.html'), out); writeFileSync(join(root, 'sw.js'), sw); writeFileSync(join(root, 'version.json'), version);
  writeFileSync(join(root, 'manifest.webmanifest'), manifest); writeFileSync(join(root, 'favicon.ico'), ico);
  console.log('built index.html', out.length, 'bytes, sw.js and version.json, build', build);
}
