// Pictures that are there at once, and names on one line (owner message 353).
//   1. The service worker keeps the files of the game from one version to the next: only what changed is fetched again.
//   2. The page asks for the sheet of pictures before any big file; it is unpacked before Customize is opened; while it is not
//      there each picture is a quiet tile of the same size.
//      Portraits stay on the device: the next visit shows them without drawing; after an update they are shown and made again.
//   3. A long name gets smaller letters instead of a second line, on every page that shows one, at every size, with large
//      text, and again when the name, the window or the text size changes. Under 11 px it ends in dots, never before.
// Usage: node scripts/build.mjs && node scripts/test-one-line.mjs [outDir] [size=desk,up,...]   (server: npm install)
import {createRequire} from 'node:module'; import {mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync, mkdirSync, rmSync} from 'node:fs';
import {createHash} from 'node:crypto'; import {join, dirname} from 'node:path'; import {tmpdir} from 'node:os'; import {spawn} from 'node:child_process'; import {fileURLToPath} from 'node:url'; import {navInit} from './lib-nav.mjs';
const root = dirname(dirname(fileURLToPath(import.meta.url))), WebSocket = createRequire(join(root, 'server/package.json'))('ws'), {chromium} = createRequire(import.meta.url)('playwright');
const out = process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '', only = (process.argv.find(a => a.startsWith('size=')) || '').slice(5).split(',').filter(Boolean), sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, t) => { console.log((c ? '  ok   ' : '  FAIL ') + t); if (!c) bad++ };

/* ---------- 1: the service worker, with a stand-in for the browser's caches ---------- */
{
  const O = 'https://x.test', full = q => typeof q == 'string' ? new URL(q, O + '/').href : q.url, stores = new Map(), sum = s => createHash('sha256').update(s).digest('hex').slice(0, 10); let net = [], disk = {}, old = {};
  class Store { m = new Map(); async match(q) { const r = this.m.get(full(q)); return r && r.clone() } async put(q, r) { this.m.set(full(q), r) } async delete(q) { return this.m.delete(full(q)) } async keys() { return [...this.m.keys()].map(url => ({url})) } async addAll() {} }
  const caches = {open: async n => stores.get(n) || (stores.set(n, new Store()), stores.get(n)), keys: async () => [...stores.keys()], delete: async n => stores.delete(n), match: async q => { for (const s of stores.values()) { const r = await s.match(q); if (r) return r } }};
  /* (disk: what is on the server; old: what the browser's own cache still holds; F: what this version of the game was built with) */
  const fetch = async (q, o) => { const p = new URL(full(q)).pathname.slice(1), mine = o && o.cache == 'only-if-cached'; if (!mine) net.push(p); return new Response((mine && old[p]) || disk[p] || '') };
  const worker = async (v, F) => {
    disk = F; const on = {}, src = readFileSync(join(root, 'src/sw.js'), 'utf8').replace('__VERSION__', v).replace('/*__HASH__*/', Object.entries(F).map(([k, s]) => `'${k}': '${sum(s)}'`).join(', ')).replace('/*__FILTER__*/', '');
    new Function('self', 'caches', 'fetch', 'location', 'Request', src)({addEventListener: (k, f) => on[k] = f, skipWaiting() {}, clients: {claim() {}}, registration: {scope: O + '/'}}, caches, fetch, {origin: O}, class { constructor(u) { this.url = full(u) } });
    let p; on.activate({waitUntil: q => p = q}); await p;
    const get = async u => { net = []; const L = []; let p; on.fetch({request: {url: O + u, method: 'GET', mode: 'cors'}, respondWith: q => p = q, waitUntil: q => L.push(q)}); const r = await p; get.got = await r.text(); await Promise.all(L); return net.length };
    get.keep = async L => { let p; on.message({data: {gw: 'keep', L: L.map(u => O + u)}, waitUntil: q => p = q}); await p }; return get;
  };
  const P = '/assets/ui/things.webp?v=1', M = '/assets/models/human.bin?v=5', F = '/assets/models/feet.bin?v=5', a = await worker('one', {'assets/ui/things.webp': 'aa', 'assets/models/human.bin': 'bb'}); await a(P); await a(M);
  ok(await a(P) == 0 && a.got == 'aa', 'the second time the pictures come from the device');
  const b = await worker('two', {'assets/ui/things.webp': 'aa', 'assets/models/human.bin': 'cc', 'assets/models/feet.bin': 'dd'});
  ok(await b(P) == 0 && b.got == 'aa', 'and after an update too, when they are the same'); old = {'assets/models/human.bin': 'bb'}; await b.keep([M]); ok(await b(M) == 1 && b.got == 'cc', 'a file that did change is fetched again, whatever its address says and whatever the browser still has'); ok(await b(M) == 0 && b.got == 'cc', 'and is kept from then on');
  await b.keep([F]); ok(await b(F) == 0 && b.got == 'dd', 'what the page fetched on the first visit, before it was there, is kept too');
  disk = {...disk, 'assets/models/human.bin': 'ee'}; const c = await worker('three', {'assets/ui/things.webp': 'aa', 'assets/models/human.bin': 'ee'}); const K = (await (await caches.open('grimwood-kept')).keys()).map(q => q.url);
  ok(K.length == 1 && K[0].includes('things'), 'an update throws out what changed and what is no longer used, and nothing else'); disk = {'assets/models/human.bin': 'ff'}; await c(M); ok(await c(M) == 1, 'a file of the next version is not kept for this one');
  const built = readFileSync(join(root, 'sw.js'), 'utf8'); ok(/'assets\/ui\/things\.webp': '\w{10}'/.test(built), 'the built service worker knows what is in each file');
}

/* ---------- the page: the real server, the game without its 3D (so a page takes no time) ---------- */
const port = 30000 + Math.floor(Math.random() * 20000), tmp = mkdtempSync(join(tmpdir(), 'gw-one-')), dir = join(tmp, 'g'); mkdirSync(dir);
for (const f of readdirSync(root)) if (f != 'index.html' && f != '.git') symlinkSync(join(root, f), join(dir, f));
/* (a big file still asked for, to see what comes first) */
writeFileSync(join(dir, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace('await buildAssets(tick)', 'await gearFetch()'));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: dir, DATA_DIR: join(tmp, 'd')}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; for (const s of [srv.stdout, srv.stderr]) s.on('data', d => slog += d); for (let i = 0; i < 100 && !slog.includes('server on'); i++) await sleep(100);
const url = `http://127.0.0.1:${port}/`, b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), errs = [];
const W = 'WWWWWWWWWWWWWW', SIZE = {desk: [1440, 810, 0], tab: [820, 1180, 1], up: [390, 844, 1], tiny: [360, 640, 1], side: [844, 390, 1], small: [667, 375, 1]};
async function open(w, h, touch, name, hold) {
  const ctx = await b.newContext({viewport: {width: w, height: h}, hasTouch: !!touch, isMobile: !!touch, serviceWorkers: 'block'}), p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(navInit, {store: {name}, warned: true, ps: false}); await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_age', '{"v":"a"}') } catch (e) {} });
  const net = []; p.on('request', r => /assets\//.test(r.url()) && net.push(r.url().split('assets/')[1])); if (hold) await p.route('**/things.webp*', async r => { await hold; await r.continue() });
  await p.goto(url, {waitUntil: 'commit'}); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready); const E = s => p.evaluate(s => window.__E(s), s); await E('PR.te||={p:{},u:new Proxy({},{get:()=>({})})};0'); return {ctx, p, E, net};
}
try {
  /* ---------- 2: the pictures ---------- */
  {
    let go; const g = await open(1280, 720, 0, 'Ada', new Promise(r => go = r)), tile = () => g.p.evaluate(() => { const e = document.querySelector('#cbody .tpc:not(.non)'), r = e.getBoundingClientRect(), c = getComputedStyle(e); return [r.width, r.height, c.backgroundImage.includes('blob:'), c.backgroundColor] });
    ok(/^ui\/things/.test(g.net[0]), 'the pictures are asked for first of all files (' + g.net.slice(0, 3).join(', ') + ')');
    await g.E(`openCust('head');0`); await sleep(300); const t0 = await tile(); ok(!t0[2] && t0[0] > 40 && t0[1] > 30 && t0[3] != 'rgba(0, 0, 0, 0)', 'while they are on their way there is a quiet tile in each place ' + t0.slice(0, 2));
    if (out) { mkdirSync(out, {recursive: true}); await g.p.screenshot({path: `${out}/wait.png`}) }
    go(); await g.p.waitForFunction(() => document.documentElement.classList.contains('pics')); const t1 = await tile(); ok(t1[2] && Math.abs(t1[0] - t0[0]) < .1 && Math.abs(t1[1] - t0[1]) < .1, 'then the picture, in the same place at the same size ' + t1.slice(0, 3)); if (out) { await sleep(300); await g.p.screenshot({path: `${out}/there.png`}) } await g.ctx.close();
  }
  { const g = await open(1280, 720, 0, 'Ada'); await g.p.waitForFunction(() => document.documentElement.classList.contains('pics')); ok(await g.E(`$('cust').hidden&&!document.querySelector('.tpc')`), 'and they are unpacked before Customize is ever opened'); await g.ctx.close() }

  {
    const ctx = await b.newContext({serviceWorkers: 'block'}), one = async v => {
      const p = await ctx.newPage(); await p.addInitScript(navInit, {store: {name: 'Ada'}, warned: true, ps: false}); await p.addInitScript(() => { window.__T = window.__PKEEP = window.__NOAUDIO = 1; try { localStorage.setItem('gw_age', '{"v":"a"}') } catch (e) {} });
      await p.goto(url, {waitUntil: 'commit'}); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
      const n = await p.evaluate(v => window.__E(`(async()=>{let n=0;PKEEP.v='${v}';PKEEP.wait=3e4;PKEEP.db=null;PKEEP.off=false;HUM={};PR.ch=1;portDraw=()=>{n++;const c=document.createElement('canvas');c.width=c.height=92;c.getContext('2d').fillRect(9,9,60,60);return c};const e=portEl(AP0,{w:46,h:46,frame:'bust'},'av');document.body.append(e);for(let i=0;i<60&&!e.classList.contains('in');i++)await new Promise(r=>setTimeout(r,25));const in1=e.classList.contains('in'),q=e.querySelectorAll('canvas').length;for(let i=0;i<200;i++){const k=await portKept('bust46x46'+portKey(AP0));if(k&&!k.old)break;await new Promise(r=>setTimeout(r,50))}return[in1,n,q,e.querySelectorAll('canvas').length]})()`), v); await p.close(); return n.join();
    };
    const a = [await one('1'), await one('1'), await one('2'), await one('2')]; ok(a.join(' ') == 'true,1,1,1 true,0,1,1 true,1,1,1 true,0,1,1', 'a portrait is drawn once and kept; after an update it is shown and made again ' + a.join(' ')); await ctx.close();
  }

  /* ---------- 3: the names ---------- */
  const bots = []; for (const [i, n] of [[0, W], [1, 'Night Stalker'], [2, 'MMMMMMMMMMMMMM'], [3, 'Bo']]) {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = []; await new Promise(r => ws.on('open', r)); ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
    const send = (t, o = {}) => ws.send(JSON.stringify({t, from: 'bot' + i, ...o})), wait = async f => { for (let k = 0; k < 200; k++) { const m = got.find(f); if (m) return m; await sleep(15) } return {} };
    send('ping', {c: 1}); await wait(m => m.t == 'pong'); send('acct', {op: 'hello', name: n}); const h = await wait(m => m.t == 'acct' && m.op == 'hello'); bots.push({ws, send, me: h.me, n});
  }
  for (const [sz, [w, h, touch]] of Object.entries(SIZE)) {
    if (only.length && !only.includes(sz)) continue;
    const {ctx, p, E} = await open(w, h, touch, 'Ada'), seen = new Set(), until = async x => { for (let i = 0; i < 300; i++) { if (await E(x).catch(() => 0)) return true; await sleep(100) } console.log('  (never: ' + x + ')') };
    await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`); const fc = await E('ME.fc'); for (const q of bots) q.send('fr', {op: 'add', fc}); await until('FR.rin.length==4'); await E(`(async()=>{for(const r of [...FR.rin])frAnswer(r,true)})();0`); await until('FR.fr.length==4');
    await p.addStyleTag({content: '#nc,#achT,#toast{visibility:hidden!important}'});
    /* every name in sight: how many lines, whether it fits, how big */
    const look = () => p.evaluate(sel => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r([...document.querySelectorAll(sel)].filter(e => e.getClientRects().length && e.checkVisibility({visibilityProperty: true}) && e.textContent.trim()).map(e => {
      const g = document.createRange(), t = [...e.childNodes].find(n => n.nodeType == 3 && n.data.trim()); if (!t) return null; g.selectNode(t); const R = [...g.getClientRects()], c = getComputedStyle(e), b = e.getBoundingClientRect(), pr = parseFloat(c.paddingRight) || 0;
      return {id: sel.split(',').find(s => e.matches(s)), n: e.textContent.trim(), lines: new Set(R.map(q => Math.round(q.top / 6))).size, over: Math.max(...R.map(q => q.right)) - (b.right - pr), z: parseFloat(c.fontSize), off: b.right > innerWidth + 1};
    }).filter(Boolean))))), ONE);
    const ONE = await E('ONEL.sel');
    const check = async (what, need) => {
      const L = await look(), F = L.filter(q => q.lines > 1 || q.over > .6 && q.z > 11.01 || q.z < 10.99 || q.off); for (const q of L) seen.add(q.id);
      if (out) await p.screenshot({path: `${out}/${sz}-${what.replace(/\W+/g, '-')}.png`});
      ok(!F.length && (!need || L.some(q => q.id.includes(need))), `${sz}, ${what}: ${L.length} names on one line` + (need && !L.some(q => q.id.includes(need)) ? ' (no ' + need + ' in sight: ' + L.map(q => q.id) + ')' : '') + F.slice(0, 4).map(q => ' ' + JSON.stringify(q)).join(''));
      return L;
    };
    for (const tx of [1, 2]) {
      const T = tx == 2 ? ' large' : '', nm = n => E(`ME.name=${JSON.stringify(n)};nameUIUpdate();0`); await E(`S.txt=${tx};accApply();show('menu');0`); await nm('Bo'); await E(`openCust('name');0`); await sleep(200);
      const z0 = (await check('short' + T, '#nm')).find(q => q.id == '.nmbig').z; await nm(W); const L = await check('customize' + T, '#nm'); await nm('Night Stalker'); await check('customize usual' + T, '.nmbig');
      if (sz == 'up' && tx == 1) { ok(L.find(q => q.id == '.nmbig').z < z0, 'the letters of a long name are smaller'); await nm('Bo'); ok((await look()).find(q => q.id == '.nmbig').z == z0, 'and as big as before when the name is short again') }
      await E(`openCust('head');loPopOpen();0`); await sleep(250); await E(`document.querySelectorAll('.loPickN,.loBtnN').forEach(e=>e.textContent='WWWWWWWWWWWW');0`); await check('loadouts' + T, 'loPickN'); await E(`loPopClose();closeCust();0`);
      await E(`DLG.on&&dlgClose();show('menu');$('mloPick').hidden=false;$('mloName').textContent='WWWWWWWWWWWW';0`); await sleep(150); await check('home' + T, '#mloName');
      await nm(W); await E(`createGame(false);LB.stage=1;lobbyUI();$('bStage').click();0`); await sleep(300);
      await E(`LB.players=LB.players.filter(p=>p.id==Net.id);LB.players.push(...['${W}','Night Stalker','Marabelle Quin'].map((name,i)=>({id:'x'+i,pid:'x'+i,name,ap:null,role:'ehe'[i],fc:i?'':FR.fr[0].fc})));lobbyUI();0`); await sleep(200); await check('lobby' + T, '#soloH');
      await E(`$('bLobLoad').click();0`); await sleep(200); await E(`document.querySelectorAll('.lobcn,.lobloadn,#lobLoDT').forEach(e=>e.textContent='WWWWWWWWWWWW');0`); await check('lobby loadouts' + T); await E(`$('bLobLoX').click();lobbyLeave();toMenu();0`); await sleep(150);
      await E(`frOpen();0`); await sleep(500); await check('friends' + T, '.frt b'); await E(`$('frTD').click();0`); await until('PROF.dir&&PROF.dir.L.length>0'); await sleep(250); await check('find players' + T, '.frt b');
      await E(`profOpen({id:${JSON.stringify(bots[0].me.id)}});0`); await until('PROF.p&&!PROF.p.stub'); await sleep(250); await check('profile' + T, '.pfn'); await E(`frClose(true);chpShow('dm',FR.fr[0].id);0`); await sleep(300); await check('chat' + T); await E(`chpClose();0`).catch(() => 0);
      /* a name in a sentence (a card, the title of a pop-up, a game you go into, the list of games): the sentence may take two lines, the name does not */
      await E(`show('menu');const k='${W} wants to be friends';ncCard({id:'q1',k:'req',ttl:60,title:k,acts:[['Accept','sm go',()=>{}]]});0`); await sleep(250);
      await until(`document.querySelector('#nc .nct>b').getClientRects().length`);   // (a phone shows one piece of small news at a time: its turn may be next)
      const said = async (what, sel) => { const q = await p.evaluate(([sel, W]) => { const e = document.querySelector(sel), t = e && [...e.childNodes].find(n => n.nodeType == 3), i = t ? t.data.indexOf(W) : -1; if (i < 0) return null; const g = document.createRange(); g.setStart(t, i); g.setEnd(t, i + W.length); const R = [...g.getClientRects()]; return {lines: new Set(R.map(q => Math.round(q.top / 6))).size, over: Math.max(...R.map(q => q.right)) - e.getBoundingClientRect().right, z: parseFloat(getComputedStyle(e).fontSize)} }, [sel, W]); ok(q && q.lines == 1 && q.over < .6 && q.z >= 11, `${sz}, ${what}${T}: the name is not broken ` + JSON.stringify(q)) };
      await said('a card', '#nc .nct>b'); await E(`dlgOpen({title:'Remove ${W}?',buttons:[['Keep','txt']]});0`); await sleep(250); await said('a pop-up', '#dlgT'); await E(`dlgClose();ncDrop('q1');openPlay();playView('open');0`); await sleep(400); await E(`openList([{code:'AAAA',name:'',host:'${W}',n:1,max:8,cap:7,ph:'lobby',mode:'classic',map:0,mon:1,len:20,at:Date.now()}]);0`); await sleep(80); await said('the list of games', '#olist .og:last-child .ogn>b');
      if (sz == 'tiny') { await E(`openList([{code:'AAAB',name:'WWWWWWWWWWWWWWWWWWWWWWWW',host:'Bo',n:1,max:8,cap:7,ph:'lobby',mode:'classic',map:0,mon:1,len:20,at:Date.now()}]);0`); await sleep(80); ok(await E(`parseFloat(getComputedStyle(document.querySelector('#olist .og:last-child .ogn>b')).fontSize)>=18`), 'a game\'s name too long for one line in any size keeps its size') }
      await E(`playView('go');GOV.title="${W}'s game";goHead();0`); await sleep(150); await said('going into a game', '#goT'); await E(`playView('choose');toMenu();0`); await sleep(100);
      await E(`G.phase='menu';$('spName').hidden=false;$('spName').textContent='${W}';0`); await check('watching' + T, '#spName'); await E(`$('spName').hidden=true;$('menu').hidden=true;$('end').hidden=$('enL').hidden=false;$('enW').textContent='${W} (you)';0`); await check('end of the night' + T, '#enW'); await E(`$('end').hidden=$('enL').hidden=true;0`);
    }
    if (sz == 'desk') { await E(`S.txt=1;accApply();show('menu');openCust('name');ME.name='${W}';nameUIUpdate();0`); await sleep(200); for (const [a, c] of [[844, 390], [390, 844], [1100, 700]]) { await p.setViewportSize({width: a, height: c}); await sleep(250); await check(`turned to ${a}x${c}`, '#nm') } }
    console.log('  shown at ' + sz + ': ' + [...seen].join(' ')); await ctx.close();
  }
  for (const q of bots) q.ws.close();
} catch (e) { ok(false, e.stack.split('\n').slice(0, 4).join(' ')) }
ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | ')); await b.close(); srv.kill(); await new Promise(r => srv.exitCode == null ? srv.on('exit', r) : r()); rmSync(tmp, {recursive: true, force: true, maxRetries: 3});
console.log(bad ? `FAILED (${bad})` : 'all ok'); process.exit(bad ? 1 : 0);
