// Finishing moves and bodies in hands between pages (46f, 46g; owner messages 164, 303): one page hosts and is the one it goes for,
// one plays the monster, one looks on. Every page shows the same way to go, tapped or held down, from the side the player took them;
// a body hangs from the same hands on every page, lies in the same place when it is let go or thrown; and nobody is left in the air
// when the monster's player leaves, or the one it holds does. Usage: node scripts/test-kills-net.mjs [seed=5]
import {bootNode} from './lib-node-game.mjs';
const seed = +(process.argv[2] || 5);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
let now = 1e6; const P = [];
async function page(name, k) {
  const g = await bootNode({role: 'h', seed: seed + k, day: false, pre: "SET.mon=1;SET.mk='b';SET.wake=0"});
  g.ev(`{const d=document;globalThis.document=new Proxy(d,{get:(t,k)=>k=='hidden'?false:k=='visibilityState'?'visible':k=='hasFocus'?()=>true:d[k],set:()=>true})}globalThis.__TM=new Map();globalThis.__tn=1;globalThis.setTimeout=(f,ms=0)=>{__TM.set(__tn,[__NOW+ms,f]);return __tn++};globalThis.clearTimeout=n=>{__TM.delete(n)};globalThis.__NOW=${now};toMenu();globalThis.__out=[];performance.now=()=>globalThis.__NOW;Net.id='page${name}xxx';Net.kind='tabs';Net.tr=m=>{__out.push(JSON.stringify(m))};ME.name='${name}';ME.dev='${name}dev';0`);
  g.name = name; g.J = s => JSON.parse(g.ev(`JSON.stringify(${s})`)); P.push(g); return g;
}
function post() { for (let n = 0; n < 6; n++) { let any = 0; for (const g of P) for (const m of g.ev(`(()=>{const o=__out;__out=[];return o})()`)) { any = 1; for (const h of P) if (h !== g) h.ev(`Net.rx(JSON.parse(${JSON.stringify(m)}));0`) } if (!any) break } }
const step = () => { now += 1000 / 30; for (const g of P) g.ev(`globalThis.__NOW=${now};for(const [n,[t,f]] of [...__TM])if(t<=__NOW){__TM.delete(n);f()}paused=false;G.howNext=0;T0+=1/30;if(G.phase=='cut')G.ct=CUTL;__aim();logic(1/30);0`); post() };
const run = (n, each) => { for (let i = 0; i < n; i++) { step(); each && each(i) } };
const A = await page('Ada', 0), B = await page('Bram', 1), C = await page('Cleo', 2);
A.ev(`Object.assign(SET,{mon:1,mk:'b',who:'pick',max:6,fill:false,late:true,len:20,mode:'night',wake:0});SET.opt={...SET.opt};hostGame(0);0`);
const code = A.ev('LB.code'); for (const g of [B, C]) { g.ev(`joinCode('${code}');0`); post() }
A.ev(`SET.who='pick';SET.cast=null;SET.pick=[LB.players[1].pid];startNight();0`); post(); run(30);
ok(B.ev(`G.me.mon&&!mtypeOf(G.me)`) && C.ev(`G.phase=='play'&&!G.me.mon`), 'one plays the Beast, one looks on');
A.ev(`(()=>{const m=monsters()[0];for(const o of G.ents)o.ai=null;let best=null,bs=1e9;for(let i=0;i<500;i++){const x=m.pos[0]+(random()-.5)*300,z=m.pos[2]+(random()-.5)*300;let s=0;for(const[a,b]of[[6,0],[-6,0],[0,6],[0,-6],[0,12]])s+=abs(terrainH(x+a,z+b)-terrainH(x,z));treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<11)s+=3});if(waterAt(x,z)!=null||waterAt(x+6,z)!=null||structAt(x,z))s+=99;if(s<bs){bs=s;best=[x,z]}}window.__O=best;return 0})()`);
const J = (g, s) => g.J(s), all = s => P.map(g => J(g, s));
const put = (yaw, js = '') => { A.ev(`(()=>{const m=monsters()[0],h=window.__h=hunters().find(o=>o!==G.me&&!o.left);window.__hid=h.id;setState(m,'ok');Object.assign(m,{anim:null,vic:null,cd:0,stag:0,combo:0,qAtk:0,life:m.maxLife,pain:0,tool:null,vel:[0,0,0],ground:true,fatal:false,fnT:0,pos:[__O[0],terrainH(...__O),__O[1]],yaw:0,look:0});
    for(const o of hunters()){if(o.left)continue;setState(o,'ok');Object.assign(o,{life:maxLife(o),limb:[1,1,1,1],wound:[0,0,0,0],brk:[0,0,0,0],vel:[0,0,0],by:null,grabT:0,kst:0,headless:0,torn:0,tornG:0,cut:[0,0,0,0],dz:0,stun:0,anim:null,prone:false,scarfT:1,helm:0,how:null,an:null,anH:0});o.rig.rag=null;o.frozen=0;o.pos=[__O[0]+(o===h?0:12),0,__O[1]+(o===h?2.1:4)];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.yaw=o.look=${yaw}}${js};return 0})()`);
  B.ev(`IN.d={};IN.e={};IN.yaw=0;IN.pitch=-.12;0`); C.ev(`IN.yaw=${yaw};0`); run(30); B.ev(`NSY.vis=[0,0,0];NSY.pr=null;G.me.pos=${JSON.stringify(A.J('monsters()[0].pos'))};0`); run(6) };
const V = `G.ents.find(e=>e.id==${A.ev('(window.__hid=hunters().find(o=>o!==G.me).id)')})`;
/* how far the body is from the hands that hold it, on each page */
const hang = `(()=>{const m=monsters()[0],v=${V},W=m.rig.w;return bodyHeld(m)===v&&v.rig.rag?dist(v.rig.w.che,mix3(W.haL,W.haR,.5)):99})()`, mid = `bodyMid(${V})`;
const apart = () => { const L = all(mid); return Math.max(...L.map(p => Math.hypot(p[0] - L[0][0], p[2] - L[0][2]))) };
/* a body: taken up, carried, thrown */
put('PI', `;killH(h,'claw')`); run(75); { const b = A.J(mid), m = A.J('monsters()[0].pos'); B.ev(`IN.yaw=${Math.atan2(b[0] - m[0], b[2] - m[2])};0`) } run(5); B.ev('IN.e.grab=1;0'); run(45);
{ const d = all(hang); ok(d.every(x => x < .7), `a body in its hands on every page (${d.map(x => x.toFixed(2))} m)`, d); const p0 = A.J('monsters()[0].pos'); let worst = 0; run(60, i => { if (i == 0) B.ev('IN.d.fwd=1;0'); if (i > 8) worst = Math.max(worst, ...all(hang)) }); B.ev('IN.d.fwd=0;0'); const p1 = A.J('monsters()[0].pos');
  ok(Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > 2 && worst < 1, `carried ${Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(1)} m, never further than ${worst.toFixed(2)} m from the hands`); run(10);
  B.ev('IN.e.thr=1;0'); let gap = 0; run(200, i => { if (i > 60) gap = Math.max(gap, apart()) }); const st = all('monsters()[0].state'); ok(st.every(s => s == 'ok') && all(`${V}.state`).every(s => s == 'dead'), 'thrown: out of its hands on every page', st); const p2 = A.J(mid); ok(Math.hypot(p2[0] - p1[0], p2[2] - p1[2]) > 4, `it flew ${Math.hypot(p2[0] - p1[0], p2[2] - p1[2]).toFixed(1)} m`); ok(gap < 1.2 && apart() < .5, `and comes down in the same place on every page (${gap.toFixed(2)} m apart at most once it is down, ${apart().toFixed(2)} m in the end)`);
  ok(all(`dist2(${V}.pos,${mid})`).every(x => x < .9), 'which is where the results will show it', all(`dist2(${V}.pos,${mid})`)) }
put('0'); run(30);/* (on their feet again: their own page has to have noticed) */
/* a tap (3 frames down) or held down (15), from the front and from behind */
for (const [yaw, side] of [['0', 'b'], ['PI', 'f']]) for (const big of [0, 1]) {
  put(yaw); const w = J(A, 'END_BY')[0][side][big], seen = [new Set(), new Set(), new Set()], gs = new Set(); let line = '', far = 0;
  run(150, i => { if (i == 0) B.ev('IN.e.grab=1;0'); if (i == 34) B.ev('IN.e.grab=1;IN.d.grab=1;0'); if (i == 34 + (big ? 15 : 3)) B.ev('IN.d.grab=0;0'); if (i == 30) { line = B.ev('holdLine(G.me)') }
    P.forEach((g, q) => { const x = g.ev(`(m=>m.state=='kill'&&m.anim?m.anim.way||['bite','half','throat'][m.kv]:'')(monsters()[0])`); if (x) seen[q].add(x) }) });
  ok(seen.every(s => s.size == 1 && s.has(w)), `${side == 'b' ? 'from behind' : 'from the front'}, ${big ? 'held down' : 'tapped'}: ${w} on every page`, seen.map(s => [...s]));
  const say = J(A, 'END_SAY')[w]; ok(line.includes(say), '  and the one who plays it was told so', line);
  const how = all(`[${V}.state,${V}.how]`); ok(how.every(h => h[0] == 'dead' && h[1] == how[0][1]), `  dead of the same on every page (${how[0][1]})`, how);
  if (w != 'half') { run(20); const d = all(hang); ok(d.every(x => x < .7), `  and still in its hands on every page (${d.map(x => x.toFixed(2))} m)`, d); B.ev('IN.e.drop=1;IN.e.g=1;0'); run(8); const s = all(`monsters()[0].state`); if (!s.every(x => x == 'ok')) { A.ev(`monRelease(monsters()[0],${V},'drop');0`); run(5) } }
}
/* the one in its hands is given a new life meanwhile (Hunt): they are somewhere else, on their feet, and its hands are empty */
put('PI', `;killH(h,'claw')`); run(75); A.ev(`bodySeize(monsters()[0],${V});0`); run(30); ok(A.ev(`monsters()[0].state`) == 'hold', 'a body in its hands again'); A.ev(`respawnH(${V});0`); run(20);
{ const q = all(`[${V}.state,monsters()[0].state,dist2(${V}.pos,monsters()[0].pos)]`); ok(q.every(x => x[0] == 'ok' && x[1] == 'ok' && x[2] > 15), 'a new life while their old body is in its hands: on their feet somewhere else', q) }
/* its player leaves with a body in its hands, in the middle of it */
put('0'); B.ev('IN.e.grab=1;0'); run(34); B.ev('IN.e.grab=1;IN.d.grab=1;0'); run(12); ok(A.ev(`monsters()[0].state`) == 'kill', 'in the middle of a finishing move');
A.ev(`Net.on.bye({from:'pageBramxxx',code:LB.code,t:'bye'});0`); P.splice(P.indexOf(B), 1); run(150);
{ const q = all(`[monsters()[0].state,${V}.state,${mid}[1]-terrainH(${mid}[0],${mid}[2])]`); ok(q.every(x => x[0] == 'dead' && x[1] != 'held' && x[2] < 1.3), 'its player leaves: it drops, and whoever it held is free', q) }
for (const g of [...P, B]) ok(g.ev(`[...OOPS.keys()].join()`) == '' && !g.errs.length, g.name + ': nothing went wrong inside', [g.ev(`[...OOPS.keys()].join()`), ...new Set(g.errs)].slice(0, 4));
console.log(fails ? fails + ' failed' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
