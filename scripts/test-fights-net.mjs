// The Pale One's way of fighting between pages (46e-kinds-fight.js): one page hosts and is the one it goes for, one plays the
// Pale One, one looks on. Every page shows the same movement at about the same moment, whoever plays it does not jump about, and
// with old=<folder of an older version of the game> the one who looks on is on that version: nothing breaks there, and it shows
// the attack in the way it knows.  Usage: node scripts/test-fights-net.mjs [seed=5] [old=dir] [host=old: the older page hosts]
import {bootNode} from './lib-node-game.mjs';
import {resolve} from 'node:path';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, seed = +arg('seed', 5), OLD = arg('old', ''), HOLD = arg('host', '') == 'old';
const bootOld = OLD ? (await import(resolve(OLD, 'scripts/lib-node-game.mjs'))).bootNode : bootNode;
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
let now = 1e6; const P = [];
async function page(name, k, boot = bootNode) {
  const g = await boot({role: 'h', seed: seed + k, day: false, pre: "SET.mon=1;SET.mk='b';SET.wake=0"});
  g.ev(`{const d=document;globalThis.document=new Proxy(d,{get:(t,k)=>k=='hidden'?false:k=='visibilityState'?'visible':k=='hasFocus'?()=>true:d[k],set:()=>true})}globalThis.__TM=new Map();globalThis.__tn=1;globalThis.setTimeout=(f,ms=0)=>{__TM.set(__tn,[__NOW+ms,f]);return __tn++};globalThis.clearTimeout=n=>{__TM.delete(n)};globalThis.__NOW=${now};toMenu();globalThis.__out=[];performance.now=()=>globalThis.__NOW;Net.id='page${name}xxx';Net.kind='tabs';Net.tr=m=>{__out.push(JSON.stringify(m))};ME.name='${name}';ME.dev='${name}dev';0`);
  g.name = name; g.J = s => JSON.parse(g.ev(`JSON.stringify(${s})`)); P.push(g); return g;
}
function post() { for (let n = 0; n < 6; n++) { let any = 0; for (const g of P) for (const m of g.ev(`(()=>{const o=__out;__out=[];return o})()`)) { any = 1; for (const h of P) if (h !== g) h.ev(`Net.rx(JSON.parse(${JSON.stringify(m)}));0`) } if (!any) break } }
const step = () => { now += 1000 / 30; for (const g of P) g.ev(`globalThis.__NOW=${now};for(const [n,[t,f]] of [...__TM])if(t<=__NOW){__TM.delete(n);f()}paused=false;G.howNext=0;T0+=1/30;if(G.phase=='cut')G.ct=CUTL;__aim();logic(1/30);0`); post() };
const run = (n, each) => { for (let i = 0; i < n; i++) { step(); each && each(i) } };
const A = await page('Ada', 0, HOLD ? bootOld : bootNode), B = await page('Bram', 1), C = await page('Cleo', 2, HOLD ? bootNode : bootOld);
A.ev(`Object.assign(SET,{mon:1,mk:'p',who:'pick',max:6,fill:false,late:true,len:20,mode:'night',wake:0});SET.opt={...SET.opt};hostGame(0);0`);
const code = A.ev('LB.code'); for (const g of [B, C]) { g.ev(`joinCode('${code}');0`); post() }
A.ev(`SET.who='pick';SET.cast=null;SET.pick=[LB.players[1].pid];startNight();0`); post(); run(30);
ok(B.ev(`isPale(G.me)`) && C.ev(`G.phase=='play'&&!G.me.mon`), 'one plays the Pale One, one looks on');
A.ev(`(()=>{const m=monsters()[0];for(const o of G.ents)o.ai=null;let best=null,bs=1e9;for(let i=0;i<500;i++){const x=m.pos[0]+(random()-.5)*300,z=m.pos[2]+(random()-.5)*300;let s=0;for(const[a,b]of[[6,0],[-6,0],[0,6],[0,-6],[0,12]])s+=abs(terrainH(x+a,z+b)-terrainH(x,z));treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<11)s+=3});if(waterAt(x,z)!=null||waterAt(x+6,z)!=null||structAt(x,z))s+=99;if(s<bs){bs=s;best=[x,z]}}window.__O=best;return 0})()`);
const put = (r, js = '') => { A.ev(`(()=>{const m=monsters()[0],H=hunters(),h=window.__h=H.find(o=>o===G.me)||H[0];setState(m,'ok');m.anim=null;m.vic=null;m.cd=0;m.stag=0;m.combo=0;m.qAtk=0;m.life=m.maxLife;m.pain=0;m.tool=null;m.vel=[0,0,0];m.ground=true;m.pos=[__O[0],terrainH(...__O),__O[1]];m.yaw=m.look=0;
    for(const o of H){setState(o,'ok');Object.assign(o,{life:maxLife(o),limb:[1,1,1,1],wound:[0,0,0,0],brk:[0,0,0,0],vel:[0,0,0],by:null,grabT:0,kst:0,headless:0,dz:0,stun:0,anim:null,prone:false});o.rig.rag=null;o.pos=[__O[0]+(o===h?0:9),0,__O[1]+(o===h?${r}:4)];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.yaw=o.look=PI}${js};return 0})()`); B.ev(`IN.d={};IN.e={};IN.yaw=0;IN.pitch=-.12;0`); run(30); B.ev(`NSY.vis=[0,0,0];NSY.pr=null;G.me.pos=${JSON.stringify(A.J('monsters()[0].pos'))};0`)/* (it was put there: nothing to ease away) */; run(6) };
const at = g => g.J(`(m=>({k:m.rig.F&&!m.rig.F.end?m.rig.F.k:null,a:m.anim&&m.anim.n,p:m.pos,s:m.state,n:['haL','haR','hea','pel'].every(q=>m.rig.w[q].every(isFinite)),h:m.rig.w.hea[1]-m.pos[1]}))(monsters()[0])`);
const SC = {'quick blows': [2.5, {0: 'IN.e.atk=1', 10: 'IN.e.atk=1', 22: 'IN.e.atk=1'}, 55, ['rise', 'face']], 'attack at a run': [11, {0: 'IN.d={fwd:1,run:1}', at: [4.6, 'IN.e.atk=1', 'IN.d={}']}, 80, ['spring0', 'spring']], 'somebody lying': [2, {0: 'IN.e.atk=1'}, 45, ['maul'], `setState(h,'down');h.stun=9`],
  'held attack': [2.4, {0: 'IN.e.atk=1;IN.d.atkh=1', 25: 'IN.d.atkh=0'}, 60, ['rear', 'fold']], 'a grab, off with them by a leg': [2.3, {0: 'IN.e.grab=1', 32: 'IN.d={fwd:1}', 70: 'IN.d={}'}, 80, ['snatch', 'cling', 'haul']], 'a grab, and shaken': [2.3, {0: 'IN.e.grab=1', 36: 'IN.e.atk=1'}, 75, ['cling', 'shake']], 'a grab, and the end': [2.3, {0: 'IN.e.grab=1', 36: 'G.me.kvWant=2;IN.e.grab=1'}, 130, ['cling']]};
for (const nm in SC) {
  const [r, I, n, want, js] = SC[nm]; put(r, js); const l0 = A.ev(`window.__h.life`), s0 = B.ev(`NSY.st.snap`), T = {A: {}, B: {}, C: {}}; let far = 0, bad = 0, hop = 0, last = null, off = 0;
  let hit = null; run(n, i => { if (I[i]) B.ev(I[i] + ';0'); /* (when it is near enough, not at a fixed moment: now and then it stumbles on its way) */ if (I.at && hit == null && A.ev(`dist2(__h.pos,monsters()[0].pos)`) < I.at[0]) { hit = i; B.ev(I.at[1] + ';0') } if (I.at && hit != null && i == hit + 5) B.ev(I.at[2] + ';0'); const a = at(A), b = at(B), c = at(C); for (const [q, x] of [['A', a], ['B', b], ['C', c]]) { if (x.k && !(x.k in T[q])) T[q][x.k] = i; if (!x.n) bad++ } far = Math.max(far, Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2])); if (last) hop = Math.max(hop, Math.hypot(b.p[0] - last[0], b.p[2] - last[2])); last = b.p });
  const l1 = A.ev(`window.__h.life`), gap = k => Math.max(...['A', 'B', 'C'].filter(q => T[q][k] != null).map(q => T[q][k])) - Math.min(...['A', 'B', 'C'].filter(q => T[q][k] != null).map(q => T[q][k]));
  const pages = HOLD ? ['B', 'C'] : OLD ? ['A', 'B'] : ['A', 'B', 'C'], miss = (HOLD ? want.slice(0, 1) : want)/* (an older host decides in the old way: no chain, no ride) */.filter(k => pages.some(q => T[q][k] == null)), late = Math.max(...want.map(gap).filter(isFinite));
  ok(!miss.length && !bad && late <= 9, `${nm}: ${want.join(', ')} on every page that knows them, at most ${(late / 30).toFixed(2)} s apart`, {T, miss, bad});
  ok(hop < .75 && far < 1.6 && B.ev(`NSY.st.snap`) == s0, `  whoever plays it moves smoothly (${hop.toFixed(2)} m in a frame at most, ${far.toFixed(2)} m between the pages)`);
  if (!/leg/.test(nm) && !HOLD) ok(l1 < l0, `  and it hurts (${(l0 - l1).toFixed(0)})`);
}
for (const g of P) ok(g.ev(`[...OOPS.keys()].join()`) == '' && !g.errs.length, g.name + ': nothing went wrong inside', [g.ev(`[...OOPS.keys()].join()`), ...new Set(g.errs)].slice(0, 4));
console.log(fails ? fails + ' failed' : 'fights between pages ok'); process.exit(fails ? 1 : 0);
