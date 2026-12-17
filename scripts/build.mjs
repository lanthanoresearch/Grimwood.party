// Assembles src/ into the single-file index.html that is served.
// Usage: node scripts/build.mjs            (writes index.html)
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
const css = readdirSync(join(root, 'src/css')).filter(f => f.endsWith('.css')).sort((a, b) => a == 'fonts.css' ? -1 : b == 'fonts.css' ? 1 : a.localeCompare(b))
  .map(f => strip(rd('src/css/' + f))).join('\n');
const out = [strip(rd('src/html/head.html')), '<style>', css, '</style></head><body>', strip(rd('src/html/body.html')),
  '<script>', '{', js, '}', '</script></body></html>'].join('\n') + '\n';
// the service worker carries a hash of everything it caches, so a new build replaces the old cache
let assetsSig = '';
try { const walk = d => readdirSync(join(root, d), {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
  assetsSig = walk('assets').sort().map(f => f + readFileSync(join(root, f)).length).join(); } catch (e) {}
const sw = rd('src/sw.js').replace('__VERSION__', createHash('sha256').update(out + assetsSig).digest('hex').slice(0, 12));
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = rd('index.html') } catch (e) {}
  if (cur !== out) { console.error('index.html is out of date: run node scripts/build.mjs'); process.exit(1) }
  console.log('index.html is up to date');
} else { writeFileSync(join(root, 'index.html'), out); writeFileSync(join(root, 'sw.js'), sw); console.log('built index.html', out.length, 'bytes, and sw.js') }
