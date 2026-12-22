// After a push: waits for https://grimwood.party to serve the expected build, then checks the page,
// the game server (WebSocket list) and a real load in a phone-sized headless browser with no page errors.
// Usage: node scripts/live-check.mjs <build>     (build = the id in version.json after node scripts/build.mjs)
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const want = process.argv[2], site = 'https://grimwood.party';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let v = '';
for (let i = 0; i < 24; i++) {   // the server pulls the branch every 5 minutes
  try { v = (await (await fetch(site + '/version.json', {cache: 'no-store'})).json()).build } catch (e) {}
  if (!want || v == want) break;
  await sleep(30000);
}
let bad = 0;
const say = (ok, what) => { console.log((ok ? '  ok    ' : '  FAIL  ') + what); if (!ok) bad++ };
say(!want || v == want, 'live build ' + v + (want ? ' (want ' + want + ')' : ''));
say((await fetch(site + '/')).status == 200, 'page 200');
const WebSocket = require('../server/node_modules/ws');
const rooms = await new Promise(res => {
  const w = new WebSocket(site.replace('https', 'wss') + '/ws'); const t = setTimeout(() => res(null), 10000);
  w.on('open', () => w.send(JSON.stringify({t: 'list', from: 'livecheck' + Math.floor(Math.random() * 1e6)})));
  w.on('message', m => { const o = JSON.parse(String(m)); if (o.t == 'list') { clearTimeout(t); w.close(); res(o.rooms) } });
  w.on('error', () => res(null));
});
say(Array.isArray(rooms), 'game server answers (' + (rooms ? rooms.length + ' open games' : 'no answer') + ')');
const {chromium} = require('playwright');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu']});
try {
  const p = await b.newPage({viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true});
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const t0 = Date.now();
  await p.goto(site + '/', {waitUntil: 'load', timeout: 120000});
  await p.waitForTimeout(8000);
  say(true, 'loads on a phone-sized screen in ' + (Date.now() - t0) + ' ms');
  say(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  /* the picture is for a person to look at; a busy machine can time out taking it, which says nothing about the site */
  await p.screenshot({path: (process.env.OUT || '.') + '/live-check.png', timeout: 60000}).catch(e => console.log('  (no screenshot: ' + e.message.split('\n')[0] + ')'));
} finally { await b.close() }
console.log(bad ? 'LIVE CHECK FAILED' : 'LIVE CHECK PASSED');
process.exit(bad ? 1 : 0);
