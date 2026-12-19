// The update path: a page of an older build, under its service worker, must pick up a newer build by itself.
// Serves --old (a built checkout, e.g. a worktree of what is live now) over http, opens the game, lets the service
// worker take the page, then swaps the served files for this checkout's build and brings the tab back to the front
// (what a player does). The page must find the new version.json, update and reload into the new build.
// Usage: node scripts/test-update.mjs --old /path/to/old/checkout   (both built with node scripts/build.mjs)
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync, existsSync} from 'node:fs';
import {resolve, join, extname} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const oi = process.argv.indexOf('--old'), oldDir = resolve(oi > 0 ? process.argv[oi + 1] : '.'), newDir = resolve('.');
const buildOf = d => JSON.parse(readFileSync(join(d, 'version.json'), 'utf8')).build;
const oldB = buildOf(oldDir), newB = buildOf(newDir);
if (oldB == newB) { console.error('old and new are the same build ' + oldB); process.exit(1) }
let dir = oldDir;
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ico': 'image/x-icon', '.bin': 'application/octet-stream'};
const srv = createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p == '/') p = '/index.html';
  const f = join(dir, p);
  if (!f.startsWith(dir) || !existsSync(f)) { r.writeHead(404); r.end(); return }
  r.writeHead(200, {'content-type': TYPES[extname(f)] || 'application/octet-stream', 'cache-control': p.endsWith('.html') || p == '/sw.js' || p == '/version.json' ? 'no-cache' : 'max-age=86400'});
  r.end(readFileSync(f));
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu']});
let fail = 0;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fail = 1 };
try {
  const ctx = await b.newContext({viewport: {width: 640, height: 360}});
  /* the lowest quality: this page really runs its frame loop */
  await ctx.addInitScript(() => { try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const build = () => p.evaluate(() => (document.querySelector('meta[name=gw-build]') || {}).content);
  await p.goto(url);
  check(await build() == oldB, `the old build is open (${oldB})`);
  await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, {timeout: 120000}).catch(() => {});
  check(await p.evaluate(() => !!navigator.serviceWorker.controller), 'its service worker controls the page');
  /* a new build goes live */
  dir = newDir;
  const nav = p.waitForNavigation({timeout: 120000}).catch(() => null);
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await nav;
  await p.waitForLoadState('domcontentloaded');
  check(await build() == newB, `the page reloaded into the new build (${await build()}, want ${newB})`);
  await p.waitForFunction(b => navigator.serviceWorker.controller && caches.keys().then(k => k.includes('grimwood-' + b)), newB, {timeout: 60000}).catch(() => {});
  check(await p.evaluate(b => caches.keys().then(k => k.includes('grimwood-' + b) && !k.some(x => x.startsWith('grimwood-') && x != 'grimwood-' + b)), newB), 'the new service worker took over and dropped the old cache');
  /* and a reload stays on the new build (the service worker serves the new page, not a stale one) */
  await p.reload(); check(await build() == newB, 'a plain reload stays on the new build');
  check(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join('; ') : ''));
} finally { await b.close(); srv.close() }
console.log(fail ? 'update: FAIL' : 'update ok');
process.exitCode = fail;
