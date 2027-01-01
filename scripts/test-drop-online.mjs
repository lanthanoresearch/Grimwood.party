// Objectives between two real pages over the game's own server (55f-pieces, 54h 'dp'; owner message 412): the guest, on a phone, has a piece and stands at a
// drop-off; the helicopter comes round by itself, both pages see the box come down in the same place, holding Use puts the piece in, both count it.
// Then the host leaves and the guest's page, now the host, goes on: the helicopter goes on round, the last piece goes in, and the night is won.
// Usage: node scripts/test-drop-online.mjs   (after node scripts/build.mjs; cd server && npm install)
import {createRequire} from 'node:module';
import {mkdtempSync} from 'node:fs'; import {resolve, join} from 'node:path'; import {tmpdir} from 'node:os'; import {spawn} from 'node:child_process';
const {chromium} = createRequire(import.meta.url)('playwright'), root = resolve(new URL('..', import.meta.url).pathname), port = 20000 + Math.floor(Math.random() * 20000), t0 = Date.now(), wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(3), c ? 'ok  ' : 'FAIL', t + (x != null ? '   (' + x + ')' : '')) };
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-drop-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d); for (let i = 0; i < 100 && !log.includes('server on'); i++) await wait(100);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--autoplay-policy=no-user-gesture-required']}), errs = [];
const page = async (name, o) => {
  const p = await (await b.newContext({viewport: {width: 640, height: 320}, serviceWorkers: 'block', ...o})).newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => m.type() == 'error' && /threw/.test(m.text()) && errs.push(name + ': ' + m.text().slice(0, 300)));
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  await p.goto(`http://127.0.0.1:${port}/`, {timeout: 90000}); await p.waitForFunction(() => window.__E, null, {timeout: 90000}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s), J = async s => JSON.parse(await E(`JSON.stringify(${s})`)); if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  const until = async (s, n = 200) => { for (let i = 0; i < n; i++) { if (await E(s)) return true; await wait(100) } return false }; await until(`Net.kind=='online'`);
  /* the logic and the camera by the clock, nothing drawn */
  await E(`S.tut=1;G.howNext=0;renderScene=()=>{};{let l=performance.now();setInterval(()=>{const n=performance.now(),d=min(.1,(n-l)/1000);l=n;if(!/play|over/.test(G.phase)&&G.phase!='cut')return;try{if(G.phase=='cut')G.ct=max(G.ct,CUTL);T0+=d;logic(d);if(G.phase=='play')draw(d)}catch(e){console.error('threw '+e.stack)}},40)}0`);
  return {p, E, J, until};
};
const [A, B] = await Promise.all([page('host'), page('guest', {isMobile: true, hasTouch: true})]);
await A.E(`SET.mode='obj';SET.goals=2;SET.max=3;SET.mon=1;SET.fill=false;SET.who='ai';SET.open=true;hostGame(false,false);0`); ok(await A.until(`!!LB.code`), 'a game with a code'); const code = await A.E('LB.code');
await B.E(`joinCode('${code}');0`).catch(() => {}); ok(await A.until(`LB.players.length==2`), 'the guest is in the lobby');
await A.E(`if(LB.stage)$('bStage').click();0`); await wait(300); await A.E(`startNight();0`);
ok(await A.until(`G.phase=='play'`) && await B.until(`G.phase=='play'&&!!G.me`), 'the night is on, on both pages');
const spots = P => P.J(`pcAir().T.map(x=>heliSite(x).f.map(v=>round(v*100)/100))`); ok(JSON.stringify(await spots(A)) == JSON.stringify(await spots(B)) && (await spots(A)).length == 5, 'five drop-offs, the same on both');
const gid = await B.E('G.me.id'), far = `for(const m of monsters()){m.ai=null;m.pos=[0,terrainH(0,0),0]}`, stand = (who, k) => `{${far}const e=${who},f=heliSite(pcAir().T[${k}]).f;e.ai=null;e.pos=[f[0]+.75,terrainH(f[0]+.75,f[2]),f[2]];e.vel=[0,0,0];e.life=maxLife(e);e.look=e.yaw=-PI/2}0`, her = `G.ents.find(x=>x.id==${gid})`;
await A.E(`pcGot(0,${her});0`); ok(await B.until(`pcLoad(G.me).length==1`), 'the guest has a piece', await B.E(`$('msg').textContent`));
await A.E(stand(her, 2)); let t = Date.now(); ok(await B.until(`!!pcBox()`, 900), 'the helicopter comes round by itself and lets the box down', ((Date.now() - t) / 1000).toFixed(0) + ' s');
const a = await A.J(`{b:pcBox(),r:heliRope(G.t)}`), g = await B.J(`{b:pcBox(),r:heliRope(G.t),s:(interact(G.me)||{}).s,bx:(interact(G.me)||{}).bx}`); ok(a.b && g.b && a.b.i == 2 && g.b.i == 2 && Math.hypot(...[0, 1, 2].map(i => a.r.foot[i] - g.r.foot[i])) < .1, 'both see it stand in the same place'); /* (at the very moment it is down it still moves a little: asked within a second and a half) */
{ const why = await B.E(`pcBox()?pcWhy(G.me,pcBox())+' v '+pcBox().v.toFixed(2)+' d '+dist2(pcBox().p,G.me.pos).toFixed(2):'no box'`); t = Date.now(); ok(g.bx == 1 || await B.until(`!!(interact(G.me)||{}).bx`, 15), 'and the guest is asked', (g.s || 'at first: ' + why) + ', after ' + (Date.now() - t) + ' ms'); }
await B.E(`IN.d.act=1;0`); ok(await A.until(`pcIn()==1`, 80) && await B.until(`pcIn()==1&&!pcLoad(G.me).length`, 60), 'held: it is in, and both pages count it', await A.E(`$('msg').textContent`)); await B.E(`IN.d={};0`);
t = Date.now(); ok(await B.until(`!pcBox()&&G.md.hl.k=='fly'&&G.md.hl.i!=2`, 200), 'up with it, and on to another drop-off', ((Date.now() - t) / 1000).toFixed(0) + ' s');
await A.p.close(); ok(await B.until(`G.host&&!waiting`, 300), 'the host leaves: the guest has the night'); ok(await B.E(`pcIn()==1&&!!G.md.hl&&G.md.hl.dp==1`), '  with what was delivered, and the helicopter');
await B.E(`pcGot(1,G.me);0`); await B.E(stand('G.me', 4)); t = Date.now(); ok(await B.until(`!!(interact(G.me)||{}).bx`, 1000), '  it goes on round', ((Date.now() - t) / 1000).toFixed(0) + ' s'); await B.E(`IN.d.act=1;0`); ok(await B.until(`G.winner=='set'`, 80), 'the last piece in the box: won', await B.E('G.winner'));
ok(!errs.length, 'no errors on either page', [...new Set(errs)].slice(0, 3).join(' | ') || undefined);
await b.close(); srv.kill(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
