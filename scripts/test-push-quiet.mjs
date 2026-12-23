// Notifications never come up on a device while the game is on its screen (owner msg 135). A real service worker gets push
// messages (through the browser's own test door) with the game page showing, and with no game page open.
// Usage: node scripts/test-push-quiet.mjs
import http from 'node:http'; import {readFile} from 'node:fs/promises'; import {createRequire} from 'node:module'; import {extname, join} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const ROOT = new URL('..', import.meta.url).pathname, T = {'.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};
/* a light page in place of the game: what counts is the worker, and a page of its site showing */
const srv = http.createServer(async (q, r) => { const u = new URL(q.url, 'http://x').pathname; if (u == '/' || u == '/index.html') { r.setHeader('content-type', 'text/html'); return r.end('<title>g</title>') }
  try { const b = await readFile(join(ROOT, u)); r.setHeader('content-type', T[extname(u)] || 'application/octet-stream'); r.end(b) } catch (e) { r.statusCode = 404; r.end() } });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = 'http://127.0.0.1:' + srv.address().port;
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c ? '' : ' :: ' + JSON.stringify(x))); if (!c) fails++ };
const b = await chromium.launch({args: ['--no-sandbox']}); const cx = await b.newContext(); await cx.grantPermissions(['notifications'], {origin: U});
const p = await cx.newPage(); await p.goto(U + '/');
await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => { navigator.serviceWorker.addEventListener('controllerchange', r); setTimeout(r, 3000) }) });
const cdp = await cx.newCDPSession(p); let reg = '';
cdp.on('ServiceWorker.workerRegistrationUpdated', e => { for (const r of e.registrations) if (!r.isDeleted && r.scopeURL.startsWith(U)) reg = r.registrationId }); await cdp.send('ServiceWorker.enable'); await p.waitForTimeout(500);
const sw = cx.serviceWorkers()[0] || await cx.waitForEvent('serviceworker');
/* what the worker shows, counted where it asks for it */
await sw.evaluate(() => { self.__n = []; ServiceWorkerRegistration.prototype.showNotification = async t => { self.__n.push(t) } });
const push = async d => { await cdp.send('ServiceWorker.deliverPushMessage', {origin: U, registrationId: reg, data: JSON.stringify(d)}); await p.waitForTimeout(400); return sw.evaluate(() => self.__n.splice(0)) };
ok(reg, 'the service worker is in place');
for (const k of ['inv', 'req', 'play', 'on']) { const n = await push({k, n: 'Ada', c: 'ABCD', id: 'u1', g: 'night'}); ok(!n.length, k + ': nothing with the game on the screen', n) }
{ const n = await push({k: 'test'}); ok(n.length == 1, 'the test from Settings still shows', n) }
await p.goto('about:blank');
for (const k of ['inv', 'req', 'play', 'on']) { const n = await push({k, n: 'Ada', c: 'ABCD', id: 'u1', g: 'night'}); ok(n.length == 1, k + ': shows when the game is not open', n) }
await b.close(); srv.close(); console.log(fails ? fails + ' failed' : 'all ok'); process.exit(fails ? 1 : 0);
