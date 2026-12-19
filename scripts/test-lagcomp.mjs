// Lag compensation and the wire format, in one page (no server): the host judges a player's shot against where the
// target was on that player's screen (their render time), not where it is now; everything is put back afterwards.
// Also: a delta snapshot carries only what changed, and a player's page rebuilds the same state from it.
// Usage: node scripts/test-lagcomp.mjs     (needs node scripts/build.mjs first)
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname);
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const b = await chromium.launch({args: ['--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const p = await b.newPage({viewport: {width: 640, height: 360}});
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"med"') } catch (e) {} });
await p.goto('file://' + root + '/index.html');
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`S.tut=1;SET.fill=true;SET.max=4;SET.mon=1;SET.soloWho='ai';hostGame(1);startNight();G.ct=CUTL;logic(.02);0`);
/* a night hosted for others: one bot becomes a remote player's person with a revolver */
await E(`G.setup.solo=false;window.__m=monsters()[0];__m.ai=null;window.__h=hunters().find(h=>h!==G.me);__h.ai=null;__h.own='remote1';__h.tool={id:99001,k:'revolver',ammo:6};refreshHold(__h);0`);
const place = `(()=>{const g=terrainH(30,0);__h.pos=[30,terrainH(30,0),0];__m.pos=[40,terrainH(40,0),0];__h.vel=[0,0,0];__m.vel=[0,0,0]})()`;
await E(place);
/* the target stands still for half a second (the host keeps where everyone was), then steps 2.5 m aside */
await E(`for(let i=0;i<20;i++){__m.pos=[40,terrainH(40,0),0];__m.vel=[0,0,0];logic(.025)}window.__t0=G.t-.1;0`);
await E(`for(let i=0;i<6;i++){__m.pos=[40,terrainH(40,2.5),2.5];__m.vel=[0,0,0];logic(.025)}0`);
/* the player aims at where they saw it (its old place) */
const aim = `(()=>{const o=add(__h.pos,[0,1.45,0]),t=add(__m.pos0||[40,terrainH(40,0),0],[0,1.6,0]),v=sub(t,o);__h.look=atan2(v[0],v[2]);__h.pitch=atan2(v[1],hypot(v[0],v[2]));__h.yaw=__h.look})()`;
const shoot = async vt => E(`(()=>{${aim};__h.vt=${vt};__h.tool.ammo=6;const l=__m.life,p=[...__m.pos];window.random=Math.random;fire(__h);return JSON.stringify({hit:__m.life<l,back:dist(p,__m.pos)<1e-6})})()`);
let r = JSON.parse(await shoot('__t0'));
ok(r.hit, 'a shot at where the player saw the monster (0.25 s ago) hits it');
ok(r.back, 'and the monster is back where it really is afterwards');
r = JSON.parse(await shoot('null'));
ok(!r.hit, 'the same shot judged without compensation misses (it has moved)');
await E(`__h.own=Net.id`); r = JSON.parse(await shoot('__t0')); await E(`__h.own='remote1'`);
ok(!r.hit, "the host's own shots are never wound back (what it sees is now)");
await E(`G.setup.solo=true`);
/* deltas: a snapshot of everyone, then one with nothing changed, then one where one person moved */
const sz = JSON.parse(await E(`(()=>{G.setup.solo=false;NSY.full=1;let sent=[];const S=Net.send;Net.send=(t,d)=>{if(t=='s')sent.push(JSON.stringify(d))};
  for(const e of G.ents){e.ai=null;e.vel=[0,0,0]}nsSend(.06);for(const e of G.ents){e.vel=[0,0,0]}nsSend(.06);__h.pos[0]+=1;nsSend(.06);Net.send=S;G.setup.solo=true;
  const L=sent.map(s=>JSON.parse(s));return JSON.stringify({sizes:sent.map(s=>s.length),n:L.map(m=>m.E.length),key:L.map(m=>!!m.k),moved:L[2].E.map(d=>d.i),keys:L[2].E[0]&&Object.keys(L[2].E[0])})})()`));
console.log('     snapshot sizes', sz.sizes.join(' / '), 'bytes; people in each', sz.n.join(' / '), '; changed fields', JSON.stringify(sz.keys));
ok(sz.key[0] && !sz.key[1] && !sz.key[2], 'the first is a keyframe, the next ones deltas');
ok(sz.n[2] >= 1 && sz.moved.includes(await E('__h.id')) && sz.sizes[2] < sz.sizes[0] / 4, 'a delta carries only who changed, and is a fraction of a keyframe');
if (errs.length) { console.log('page errors:\n' + [...new Set(errs)].join('\n')); fails++ }
await b.close();
console.log(fails ? fails + ' failed' : 'lagcomp ok');
process.exit(fails ? 1 : 0);
