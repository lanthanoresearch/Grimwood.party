// A night with the Shrike between pages (docs/work/shrike.md): three copies of the game in Node, their messages passed from one to
// the other. One hosts, one plays the Shrike, one comes in late while it flies; the host goes and the next one takes over; then another night.
// A page from before it is among them too. Usage: node scripts/test-shrike-net.mjs [seed=5]
import {bootNode} from './lib-node-game.mjs';
const seed = +((process.argv.find(a => a.startsWith('seed=')) || '').slice(5) || 5);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
/* (it begins where its own test has room: where a night really puts it is test-mon-start's) */
let now = 1e6; const P = [];
async function page(name, k, old) {
  const g = await bootNode({role: 'h', seed: seed + k, day: false, pre: "SET.mon=1;SET.mk='b';SET.wake=0;monStart=()=>null"});
  g.ev(`{const d=document;globalThis.document=new Proxy(d,{get:(t,k)=>k=='hidden'?false:k=='visibilityState'?'visible':k=='hasFocus'?()=>true:d[k],set:()=>true})}globalThis.__TM=new Map();globalThis.__tn=1;globalThis.setTimeout=(f,ms=0)=>{__TM.set(__tn,[__NOW+ms,f]);return __tn++};globalThis.clearTimeout=n=>{__TM.delete(n)};globalThis.__NOW=${now};toMenu();globalThis.__out=[];performance.now=()=>globalThis.__NOW;globalThis.__NOW=${now};Net.id='page${name}xxx';Net.kind='tabs';Net.tr=m=>{__out.push(JSON.stringify(m))};ME.name='${name}';ME.dev='${name}dev';0`);
  g.name = name; g.old = old; g.J = s => JSON.parse(g.ev(`JSON.stringify(${s})`)); P.push(g); return g;
}
/* everything said since the last time, to everybody else (an older page says that it knows two kinds, old: 2, or nothing at all) */
function post() {
  for (let n = 0; n < 6; n++) {
    let any = 0;
    for (const g of P) { const out = g.ev(`(()=>{const o=__out;__out=[];return o})()`); for (let m of out) { any = 1; if (g.old) { const o = JSON.parse(m); if (g.old == 2 && o.mk) o.mk = 1; else delete o.mk; m = JSON.stringify(o) } for (const h of P) if (h !== g) h.ev(`Net.rx(JSON.parse(${JSON.stringify(m)}));0`) } }
    if (!any) break;
  }
}
const run = (secs, each) => { for (let i = 0; i < secs * 30; i++) { now += 1000 / 30; for (const g of P) { if (each) each(g, i); g.ev(`globalThis.__NOW=${now};for(const [n,[t,f]] of [...__TM])if(t<=__NOW){__TM.delete(n);f()}paused=false;G.howNext=0;T0+=1/30;if(G.phase!='menu'){if(G.phase=='cut')G.ct=CUTL;if(G.me)__aim();logic(1/30)}0`) } post() } };
const mon = g => g.J(`(m=>({k:mtypeOf(m),air:wingOf(m).air?1:0,perch:wingOf(m).perch||0,dive:wingOf(m).dive?1:0,p:m.pos,s:m.state,vic:m.vic??null,ml:m.maxLife}))(monsters()[0])`), far = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
const high = g => g.ev(`(m=>m.pos[1]-terrainH(m.pos[0],m.pos[2]))(monsters()[0])`);

const A = await page('Ada', 0), B = await page('Bram', 1);
A.ev(`Object.assign(SET,{mon:1,mk:'f',who:'pick',max:6,fill:false,late:true,len:20,mode:'hunt',wake:0});SET.opt={...SET.opt};hostGame(0);0`);
const code = A.ev('LB.code'); B.ev(`joinCode('${code}');0`); post();
A.ev(`SET.who='pick';SET.pick=[LB.players[1].pid];startNight();0`); post(); run(1);
let a = mon(A), b = mon(B); ok(a.k == 3 && b.k == 3 && B.ev(`isShrike(G.me)`) && a.ml == b.ml, `who was picked plays the Shrike, and both pages have it, with the same life (${a.ml})`, [a, b]);
/* an open place, told by the host */
A.ev(`for(const o of G.ents)o.ai=null;globalThis.__q=(()=>{const m=monsters()[0];for(let i=0;i<4000;i++){const a=i*2.4,r=12+i*.12,x=m.pos[0]*.4+sin(a)*r,z=m.pos[2]*.4+cos(a)*r,p=[x,terrainH(x,z),z];if(rimDist(x,z)>-70||deepAt(p)||coverOver(p))continue;let f=1;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<9)f=0});if(!f||structNear(x,z,14)||propHit(add(p,[0,1,0]),1))continue;return p}return null})();{const m=monsters()[0];m.pos=[...__q];m.pos[1]+=.05;m.vel=[0,0,0];forceOwn&&0}0`.replace('forceOwn&&0', '0'));
const Q = A.J('__q'); B.ev(`G.me.pos=${JSON.stringify(Q)};G.me.vel=[0,0,0];0`); run(1); B.ev(`IN.yaw=0;IN.pitch=0;0`);
/* up on its own page, up on the host's */
B.ev(`IN.e.q=1;0`); run(1.2); a = mon(A); b = mon(B); ok(a.air && b.air, 'it takes off on both pages', [a, b]);
let worst = 0, dy = 0; const cmp = k => (g, i) => { if (g === B && i > 12) { const x = mon(A), y = mon(B); worst = Math.max(worst, far(x, y)); dy = Math.max(dy, Math.abs(x.p[1] - y.p[1])) } };
B.ev(`IN.pitch=.9;IN.d={jump:1};0`); run(2.5, cmp()); b = high(B); B.ev(`IN.d={};IN.pitch=0;0`); run(1); ok(b > 9 && Math.abs(high(A) - high(B)) < .6, `its wings take it up where it looks, on both (${high(A).toFixed(1)} and ${high(B).toFixed(1)} m), at most ${dy.toFixed(2)} m apart on the way`);
const s0 = B.ev(`NSY.st.snap`); worst = 0; B.ev(`IN.d={fwd:1,run:1};0`); run(1.5, cmp()); const sp = B.ev(`hypot(G.me.vel[0],G.me.vel[2])`); B.ev(`IN.d={};0`); const p0 = B.J('G.me.pos'); run(1); const dr = B.ev(`dist(G.me.pos,${JSON.stringify(p0)})`), s1 = B.ev(`NSY.st.snap`) - s0;
ok(sp > 9.5 && worst < 2.2 && !s1, `flying it goes where its player goes (${sp.toFixed(1)} m/s, at most ${worst.toFixed(2)} m between the pages, ${s1} jumps)`); ok(dr < 9 && B.ev(`len(G.me.vel)`) < 1.5, `and it swings out softly (${dr.toFixed(2)} m on)`);
/* somebody new comes in while it is up there */
const C = await page('Cleo', 2); C.ev(`joinCode('${code}');0`); post(); run(1);
let c = mon(C); a = mon(A); ok(C.ev(`G.phase`) == 'play' && c.k == 3 && c.air && far(a, c) < 1.5, 'somebody who comes in late sees it in the air, in the same place', [a, c]);
/* it falls on somebody: the same fall on every page */
A.ev(`{const m=monsters()[0],h=hunters().find(alive);globalThis.__v=h.id;__put=(x,z)=>{h.pos=[x,terrainH(x,z),z];h.vel=[0,0,0];h.life=100;setState(h,'ok')};__put(m.pos[0]+1,m.pos[2]+1)}0`); const vid = A.ev('__v'), hf = high(A);
for (const g of [A, B, C]) if (g.ev(`G.me.id`) == vid) g.ev(`G.me.pos=${JSON.stringify(A.J(`hunters().find(h=>h.id==__v).pos`))};G.me.vel=[0,0,0];0`);
B.ev(`G.me.pos=[${Q[0]},G.me.pos[1],${Q[2]}];0`); A.ev(`{const m=monsters()[0];m.pos=[${Q[0]},m.pos[1],${Q[2]}];const h=hunters().find(h=>h.id==__v);h.pos=[...__q];h.pos[0]+=.6}0`); run(.6); const inp = B.ev(`(()=>{const h=G.ents.find(e=>e.id==${vid}),d=sub(add(h.pos,[0,.9,0]),add(G.me.pos,[0,flyMid,0]));IN.yaw=atan2(d[0],d[2]);IN.pitch=atan2(d[1],hypot(d[0],d[2]));return IN.pitch})()`); run(.5); B.ev(`IN.e.atk=1;0`);
let fell = 0; run(1.6, g => { if (g === C && mon(C).dive) fell = 1 }); const vl = A.J(`(h=>[h.state,round(h.life),h.how])(G.ents.find(e=>e.id==${vid}))`), vc = C.ev(`G.ents.find(e=>e.id==${vid}).state`); a = mon(A); b = mon(B);
ok(fell && (vl[0] == 'dead' || vl[1] < 70) && !a.air && !b.air && far(a, b) < 1 && vc == vl[0], `it falls ${hf.toFixed(0)} m on somebody: seen on the third page, and the same end everywhere`, [vl, vc, a, b, inp, fell]);
/* up again; the host goes, and who plays it takes over in the air */
run(2.5); B.ev(`IN.e.q=1;0`); run(1); B.ev(`IN.pitch=.9;IN.d={jump:1};0`); run(1.5); B.ev(`IN.d={};IN.pitch=0;0`); run(.5); b = mon(B); const h0 = high(B); A.ev(`Net.tr=()=>{};0`); P.splice(P.indexOf(A), 1);
B.ev(`becomeHost('pageAdaxxx',{});0`); post(); run(2.5); b = mon(B); c = mon(C); ok(B.ev(`LB.host&&G.host&&isShrike(G.me)&&G.phase=='play'`) && b.air && c.air && Math.abs(high(B) - h0) < 3 && far(b, c) < 2, `the host leaves while it flies: it hangs where it was (${h0.toFixed(1)}, ${high(B).toFixed(1)} m), on both pages`, [b, c]);
B.ev(`IN.d={fwd:1};0`); const p1 = B.J('G.me.pos'); run(2); ok(B.ev(`dist(G.me.pos,${JSON.stringify(p1)})`) > 5 && far(mon(B), mon(C)) < 3, 'and it still flies, seen by the other', [mon(B), mon(C)]);
B.ev(`IN.pitch=-.9;IN.d={fwd:1};0`); for (let i = 0; i < 12 && mon(B).air; i++) run(1); run(.5); b = mon(B); c = mon(C); ok(!b.air && !c.air && far(b, c) < 1.5, 'flown into the ground it lands, on both pages', [b, c]);
/* whoever played it goes away while it flies: the AI has it, or it stands there; nobody is left hanging by an error */
B.ev(`{const o=packEnt(monsters()[0]);globalThis.__w=o.wg??-1}0`); ok(B.ev('__w') == -1 || !(B.ev('__w') & 1), 'nothing says that it flies when it does not', B.ev('__w'));
/* a page from before */
const D = await page('Dov', 3, 1), F = await page('Fien', 4, 2);
B.ev(`IN.d={};Object.assign(SET,{who:'pick',mk:'f'});G.phase='menu';0`); C.ev(`G.phase='menu';0`); B.ev(`pushLobby();0`); post(); for (const g of [D, F]) { g.ev(`joinCode('${code}');0`); post() }
const cast = w => B.J(`(()=>{SET.pick=[(LB.players.find(p=>p.name=='${w}')||{}).pid];const d=castNight().setup.ents.find(d=>d.mon);return [d.name,d.mtype||0]})()`), cc = cast('Cleo'), cd = cast('Dov'), cf = cast('Fien');
ok(cc[0] == 'Cleo' && cc[1] == 3, 'the next night can make anybody the Shrike', cc); ok(cd[1] == 0 && cf[1] == 0, 'but somebody on an older page is the Beast', [cd, cf]);
const e = P.concat(A).flatMap(g => [...new Set(g.errs)].map(x => g.name + ': ' + x)); ok(!e.length, 'no errors on any page', e.slice(0, 5));
for (const g of P.concat(A)) ok(g.ev(`[...OOPS.keys()].join()`) == '', g.name + ': nothing went wrong inside', g.ev(`[...OOPS.keys()].join()`));
console.log(fails ? fails + ' failed' : 'shrike between pages ok'); process.exit(fails ? 1 : 0);
