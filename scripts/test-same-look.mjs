// One person and one set of loadouts for all devices of a profile, everything else each device's own (owner message 394): a computer and
// a phone on one account, through server/server.js. Usage: node scripts/build.mjs && node scripts/test-same-look.mjs   (about half a minute)
import {createRequire} from 'node:module';
import {mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const {chromium} = createRequire(import.meta.url)('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ }, sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-look-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let sl = ''; srv.stdout.on('data', d => sl += d); srv.stderr.on('data', d => sl += d); for (let i = 0; i < 100 && !sl.includes('server on'); i++) await sleep(100);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
async function device(name, phone, kept = {}) {
  const c = await b.newContext(phone ? {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1} : {viewport: {width: 900, height: 520}}), p = await c.newPage();
  p.on('pageerror', e => ok(false, name + ' page error: ' + e.message));
  await p.addInitScript(k => { window.__T = 1; window.__NOAUDIO = 1; if (!localStorage.getItem('seen')) { localStorage.setItem('seen', 1); for (const x in k) localStorage.setItem('gw_' + x, JSON.stringify(k[x])) }
    const W = WebSocket; window.WebSocket = new Proxy(W, {construct: (T, a) => { if (window.__off) throw new Error('no line'); return window.__ws = new T(...a) }}) }, {q: 'low', warn: 1, name, ...kept});
  const E = s => p.evaluate(s => window.__E(s), s), load = async () => { await p.goto(url); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready); if (await p.isVisible('#wY')) await E(`$('wY').click()`) };
  const until = async (x, what, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await E(x)) return true } catch (e) {} await sleep(60) } ok(false, name + ': ' + what + ' (timed out)'); return false };
  await load(); await until(`Net.kind=='online'&&ACCT.ready`, 'online');
  return {p, E, until, load, c, cut: () => E(`window.__off=1;window.__ws.close();0`), back: () => E(`window.__off=0;0`)};
}
const LOOK = `JSON.stringify([splitAp(ME.saved).p,ME.savedLo.map(l=>[l.name,splitAp(joinAp({},l.ap)).l,l.on||0]),ME.savedLo.findIndex(l=>l.id==ME.savedCur)])`;
const MINE = `JSON.stringify([S.vol,S.keys.jump,S.sens,S.units,S.fp,S.txt,S.gfx||0])`;
/* a change as somebody makes it in Customize and saves */
const body = (D, js) => D.E(`{const a={...ME.ap};${js};ME.ap=cleanAp(a);lookSave();0}`);
const add = (D, n, js = '') => D.E(`{const l={id:'x'+rid(4),name:'${n}',ap:{...splitAp(ME.ap).l}};ME.loadouts.push(l);ME.cur=l.id;{const a={...ME.ap};${js};ME.ap=cleanAp(a)}lookSave();0}`);
const same = async (A, B, what) => { let a, x; for (let i = 0; i < 120; i++) { a = await A.E(LOOK); x = await B.E(LOOK); if (a == x) break; await sleep(70) } ok(a == x, what + (a == x ? '' : '\n   ' + a + '\n   ' + x)) };

const [A, B] = await Promise.all([device('Ash', 0), device('Fern', 1)]);
await body(A, 'a.hair=3;a.h=1.1;a.sk=2;a.hat=0;a.coat=0'/* (never by chance the clothes of a loadout made below) */); await add(A, 'Winter', 'a.coat=2'); await A.E(`ME.loadouts[1].on=['sea1'];lookSave();0`); await add(A, 'Hunt', 'a.hat=3');
await B.E(`S.vol=.3;S.sens=1.7;S.txt=1.5;setBind('kb','jump',0,'KeyJ');saveAll();0`); await A.E(`S.vol=.8;S.units='met';S.fp=true;setBind('kb','jump',0,'KeyP');saveAll();0`);
const a0 = await A.E(MINE), b0 = await B.E(MINE);
/* the phone signs in with the computer's recovery code */
await B.E(`acct('login',{rc:'${await A.E('ME.rc')}'});0`); await B.until(`ME.id=='${await A.E('ME.id')}'`, 'signed in');
await same(A, B, 'signed in on the phone: the same body, all three loadouts, and the one worn'); ok(await B.E('ME.savedLo.length') == 3, 'three of them');
ok(await B.E(MINE) == b0, 'the phone keeps its own sound, keys and the rest'); ok(await A.E(MINE) == a0, 'and so does the computer');
/* both open: a change on one is on the other at once */
await body(A, 'a.hair=5;a.b=.4'); await same(A, B, 'changed on the computer: on the phone too, while it is open');
await add(B, 'Rain'); await same(B, A, 'a loadout made on the phone: on the computer too'); await B.E(`loadoutUse(ME.savedLo[0].id);0`); await same(B, A, 'the one worn is the same'); ok(await A.E(MINE) == a0 && await B.E(MINE) == b0, 'no setting went along');
/* the phone away with an older body, and something else changed on it meanwhile */
await B.cut(); await B.until(`Net.kind!='online'`, 'cut off'); await body(A, 'a.hair=1;a.h=.95;a.sk=4'); const now = await A.E(LOOK); await sleep(1100); await B.E(`S.vol=.1;saveAll();0`); await sleep(50);
await B.back(); await B.until(`Net.kind=='online'&&ACCT.ready`, 'back', 30000); await same(A, B, 'back after turning its sound down with an older body: the newer body counts'); ok(await A.E(LOOK) == now, 'the computer kept it'); ok(await B.E('S.vol') == .1 && await A.E('S.vol') == .8, 'the sound is down on the phone only');
/* away, and changed there: that is the newest */
await B.cut(); await B.until(`Net.kind!='online'`, 'cut off'); await body(B, 'a.hair=6'); await B.back(); await B.until(`Net.kind=='online'&&ACCT.ready`, 'back', 30000); await same(B, A, 'changed without a connection: goes to the computer when it is back'); ok(await A.E('ME.ap.hair') == await B.E('ME.ap.hair'), 'with the hair of the phone');
/* never under somebody's hands */
await B.E(`openCust();ME.ap=cleanAp({...ME.ap,sk:0});0`); await body(A, 'a.sk=5;a.hair=2'); await sleep(1600); ok(await B.E('ME.ap.sk') == 0, 'in the middle of changing it on the phone: nothing is taken away'); await B.E(`lookRestore();refreshDraftView();0`); await same(A, B, 'thrown away: the one from the computer is there');
await B.E(`closeCustNow();{const r=castNight();G.pids=r.pids;startMatch(r.setup)}0`); await body(A, 'a.hair=4'); await sleep(1300); ok(await B.E(`G.phase!='menu'&&ME.ap.hair!=ME.loWait?.p?.hair&&!!ME.loWait`), 'in a night it waits'); await B.load(); await B.until(`Net.kind=='online'&&ACCT.ready`, 'online'); await same(A, B, 'and is there after it');
/* two devices that had loadouts of their own from before all this */
await A.E(`ME.loadouts=ME.loadouts.slice(0,2);ME.cur=ME.loadouts[0].id;lookSave();0`); await same(A, B, 'two taken away: gone on both');
await B.cut(); await B.until(`Net.kind!='online'`, 'cut off'); await add(B, 'Winter', 'a.hat=1;a.coat=1'); await B.E(`ME.lat=0;store.del('lat');ME.at=1;store.set('at',1);0`); await B.back(); await B.until(`Net.kind=='online'&&ACCT.ready`, 'back', 30000);
await same(A, B, 'loadouts from before, different on each: together on both'); ok(await A.E(`ME.savedLo.map(l=>l.name).join()`) == await A.E(`ME.savedLo[0].name`) + ',Winter,Winter 2', 'none is lost ' + await A.E(`ME.savedLo.map(l=>l.name).join()`));
/* the first start of a device since all this, and something is changed on it at once, before the account has answered: still none is lost */
await A.E(`ME.loadouts=ME.loadouts.slice(0,2);ME.cur=ME.loadouts[0].id;lookSave();0`); await same(A, B, 'two again'); await sleep(1100); const lo2 = await A.E(`ME.savedLo.map(l=>l.name).join()`);
await B.cut(); await B.until(`Net.kind!='online'`, 'cut off'); await add(A, 'Fog', 'a.coat=3;a.hat=0'); await sleep(1300); await B.E(`ME.lat=0;store.del('lat');0`); await add(B, 'Storm', 'a.hat=2;a.coat=1'); await B.E(`{const f=acctHello;window.__hi=f;acctHello=a=>{acctSave();f(a)}}0`); ok(await B.E('ME.lat') === 0, 'not told of the account\'s yet'); await B.back(); await B.until(`Net.kind=='online'&&ACCT.ready`, 'back', 30000); await B.E(`acctHello=window.__hi;0`);
await same(A, B, 'changed before the account had answered: together on both'); ok(await A.E(`ME.savedLo.map(l=>l.name).join()`) == lo2 + ',Fog,Storm', 'none is lost ' + await A.E(`ME.savedLo.map(l=>l.name).join()`));
/* a page from before: it sends only what it wears */
const nLo = await A.E('ME.savedLo.length'); await sleep(1500);   // (what the two still had to save is saved)
await B.E(`acct('save',{name:ME.name,ap:{...outAp(ME.ap),sk:1},set:S,at:Date.now()});0`); await sleep(400); await A.load(); await A.until(`Net.kind=='online'&&ACCT.ready&&ME.ap.sk==1`, 'an older page changed the skin: it comes along'); ok(await A.E('ME.savedLo.length') == nLo, 'and no loadout goes');
await same(A, B, 'and the two are one again');
/* looks as they are kept: no nonsense gets in */
await B.E(`acct('save',{lo:{at:9e15,p:5,L:[{id:{},name:7,ap:'x'}],cur:null},at:Date.now()});0`); await sleep(500); ok(await A.E(`ME.savedLo.length>0&&!!ME.ap&&isFinite(ME.ap.h)&&ME.lat<=Date.now()+5000`), 'rubbish does no harm');
await b.close(); srv.kill(); console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
