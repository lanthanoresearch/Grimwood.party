// The rescue helicopter between two real pages over the game's own server (54h-heli, 54j-heli-ride): the guest sees the same helicopter in the
// same place as the host, sees itself drawn up without steering, with no buttons over it, and can skip; the host leaves while the guest
// hangs on the rope (before that it is knocked off twice, and is itself again: owner message 409), and the guest's page, now the host, brings it up and ends the night as an escape.
// Usage: node scripts/test-heli-online.mjs   (after node scripts/build.mjs; cd server && npm install)
import {createRequire} from 'node:module';
import {mkdtempSync} from 'node:fs'; import {resolve, join} from 'node:path'; import {tmpdir} from 'node:os'; import {spawn} from 'node:child_process';
const {chromium} = createRequire(import.meta.url)('playwright'), root = resolve(new URL('..', import.meta.url).pathname), port = 20000 + Math.floor(Math.random() * 20000), t0 = Date.now(), wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(3), c ? 'ok  ' : 'FAIL', t + (x != null ? '   (' + x + ')' : '')) };
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-heli-'))}, stdio: ['ignore', 'pipe', 'pipe']});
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
await A.E(`SET.mode='reach';SET.flares=1;SET.max=3;SET.mon=1;SET.fill=false;SET.who='ai';SET.open=true;hostGame(false,false);0`); ok(await A.until(`!!LB.code`), 'a game with a code'); const code = await A.E('LB.code');
await B.E(`joinCode('${code}');0`).catch(() => {}); ok(await A.until(`LB.players.length==2`), 'the guest is in the lobby');
await A.E(`if(LB.stage)$('bStage').click();0`); await wait(300); await A.E(`startNight();0`);
ok(await A.until(`G.phase=='play'`) && await B.until(`G.phase=='play'&&!!G.me`), 'the night is on, on both pages');
await A.E(`window.__f=heliSite(curStage().T[0]).f;for(const m of monsters()){m.ai=null;m.pos=[-m.pos[0],m.pos[1],-m.pos[2]]}hunters().forEach((h,j)=>{h.ai=null;h.pos=[__f[0]+2+j,__f[1],__f[2]];h.vel=[0,0,0]});heliStep(.01);Object.assign(G.md.hl,{k:'hover',i:0,t:G.t,T:0,rs:G.t+1,r:0,go:0,yb:.4});modeSend({e:'heli'});0`);
/* the guest is drawn up first */
await A.E(`G.me.pos[0]+=30;G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2]);0`);
ok(await B.until(`!!heliUp(G.me)`, 150), 'the guest takes the rope');
const at = async P => P.J(`{t:G.t,hl:heliWire(G.md.hl),p:heliAt(G.t).p}`), a = await at(A), g = await at(B); const same = await B.J(`(()=>{const h=heliTold(${JSON.stringify(a.hl)}),q=heliPose(${g.t},h);return dist(q.p,${JSON.stringify(g.p)})})()`);
ok(same < .05 && Math.abs(a.t - g.t) < 1, 'both see it in the same place', `${(same * 100).toFixed(1)} cm, clocks ${(a.t - g.t).toFixed(2)} s apart`);
await B.E(`IN.d.fwd=1;0`); await wait(2200); await B.until(`G.me.pos[1]-heliSite(curStage().T[0]).f[1]>.85&&!$('bSkip').hidden`, 8);
const v = await B.J(`{up:G.me.pos[1]-heliSite(curStage().T[0]).f[1],hng:G.me.hng,cine:document.body.classList.contains('cine'),rv:RV.id===G.me.id,cam:dist(CAMV.pos,G.me.pos),skip:!$('bSkip').hidden,paused:!!paused,L:specList().length,side:hypot(G.me.pos[0]-heliSite(curStage().T[0]).f[0],G.me.pos[2]-heliSite(curStage().T[0]).f[2])}`);
ok(v.hng == 1 && v.up > .8 && v.side < 1.5, 'and is drawn up, whatever they press', JSON.stringify(v)); ok(v.rv && v.cine && v.cam > 2 && v.cam < 14, 'seen from outside, with no buttons over it'); ok(v.skip, 'with somebody left to watch it can be skipped');
await B.E(`$('bSkip').click();0`); await wait(250); ok(await B.E(`!heliView(.01)&&RV.skip==1&&$('bSkip').hidden`), 'skipped: they watch the others at once');
{ const q = await B.J(`{left:rideLeft(),who:CAMV.who,me:G.me.id,out:!!G.me.out,gone:document.body.classList.contains('gone'),w:watching(),L:specList().some(e=>e===G.me),d:dist(CAMV.pos,(G.ents.find(e=>e.id==CAMV.who)||G.me).pos)}`); ok(q.out || q.left && q.w && q.gone && !q.L && q.who !== q.me && q.d < 16, 'though not up yet: the camera is at somebody else, no buttons of their own, a tap goes on to the next', JSON.stringify(q)) }
/* knocked off it, once after skipping and once in the middle of the ride: their own body, view and buttons again, they can walk, and back at the rope it takes them up again by itself */
const gid = await B.E('G.me.id');
for (const [nm, skip] of [['after skipping', 1], ['in the middle of the ride', 0]]) {
  await B.E(`IN.d={};0`); if (!await B.until(`!!heliUp(G.me)`, 40)) ok(false, nm + ': on the rope'); if (!skip) await B.until(`RV.id===G.me.id&&document.body.classList.contains('cine')&&G.me.pos[1]-RV.f[1]>.6`, 60);
  const hit = await A.J(`(()=>{const e=G.ents.find(x=>x.id==${gid}),x=heliUp(e);if(!x)return null;e.life=maxLife(e);const y=e.pos[1]-__f[1];return{y,off:heliKnock(e,monsters()[0],[6,1,0],.1),up:!!heliUp(e)}})()`);
  ok(hit && hit.off && !hit.up, `${nm}: knocked off the rope`, JSON.stringify(hit));
  /* (they come down a few steps from the rope: put them out of its reach, so that they have the time to walk) */
  /* (they lie where they fell, and get up as one does: the button pressed again and again) */
  const t1 = Date.now(); await A.E(`window.__mv=setInterval(()=>{const e=G.ents.find(x=>x.id==${gid});if(e.state!='ok'||e.fl>.35&&heliUp(e)||!e.ground&&!heliUp(e))return;clearInterval(window.__mv);window.__mv=0;if(heliUp(e))heliLose(e);e.life=maxLife(e);e.pos=[__f[0]+16,terrainH(__f[0]+16,__f[2]),__f[2]];e.vel=[0,0,0];e.ground=true},15);0`);
  for (let i = 0; i < 90 && await A.E(`!!window.__mv`); i++) { await B.E(`if(/down|crawl/.test(G.me.state)){IN.e.jump=1}0`); await wait(120) } console.log('     on their feet after ' + ((Date.now() - t1) / 1000).toFixed(1) + ' s');
  const own = await B.until(`!heliUp(G.me)&&G.me.state=='ok'&&!G.me.hng&&!(G.me.fl>.2)&&dist2(G.me.pos,heliSite(curStage().T[0]).f)>12`, 120), p0 = await B.J('G.me.pos'); await wait(700);
  const u = await B.J(`{st:G.me.state,life:round(G.me.life),out:!!G.me.out,left:rideLeft(),w:watching(),gone:document.body.classList.contains('gone'),cine:document.body.classList.contains('cine'),view:!!heliView(.01),skip:!$('bSkip').hidden,cam:dist(CAMV.pos,G.me.pos)}`);
  ok(own && !u.out && !u.left && !u.w && !u.gone && !u.cine && !u.view && !u.skip && u.cam < 6, `${nm}: back in their own body, with their own view and buttons`, JSON.stringify(u));
  await B.E(`IN.d.fwd=1;0`); await wait(1500); const q0 = await B.J('G.me.pos'), h0 = await A.J(`G.ents.find(x=>x.id==${gid}).pos`), w = Math.hypot(q0[0] - p0[0], q0[2] - p0[2]), w2 = Math.hypot(h0[0] - p0[0], h0[2] - p0[2]); await B.E(`IN.d={};0`); ok(w > 1 && w2 > .8, `${nm}: and they walk`, `${w.toFixed(1)} m here, ${w2.toFixed(1)} m at the host`);
  await A.E(`{const e=G.ents.find(x=>x.id==${gid});e.pos=[__f[0]+2,terrainH(__f[0]+2,__f[2]),__f[2]];e.vel=[0,0,0]}Object.assign(G.md.hl,{rs:G.t+1,T:0,go:0});0`);
  ok(await B.until(`!!heliUp(G.me)&&RV.id===G.me.id&&!RV.skip`, 200), `${nm}: near the rope again, it takes them up by itself`);
}
/* the host goes */
await A.p.close(); ok(await B.until(`G.host&&!waiting`, 300), 'the host leaves: the guest has the night'); ok(await B.until(`!!G.me.out`, 200), 'and is out at the end of the rope');
await B.E(`for(const h of hunters())if(h!==G.me&&!h.out)killH(h,'claw');0`); ok(await B.until(`G.winner=='esc'`, 200), 'the night ends as an escape', await B.E('G.winner'));
ok(!errs.length, 'no errors on either page', [...new Set(errs)].slice(0, 3).join(' | ') || undefined);
await b.close(); srv.kill(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
