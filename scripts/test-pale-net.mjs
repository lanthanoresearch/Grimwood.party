// A night with the Pale One between pages (docs/work/monsters.md): three copies of the game in Node, their messages passed from one to
// the other. One hosts, one plays the Pale One, one comes in late; the host goes and the next one takes over; then another night.
// A page from before there were two kinds is among them too. Usage: node scripts/test-pale-net.mjs [seed=5]
import {bootNode} from './lib-node-game.mjs';
const seed = +((process.argv.find(a => a.startsWith('seed=')) || '').slice(5) || 5);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
let now = 1e6; const P = [];
async function page(name, k, old) {
  const g = await bootNode({role: 'h', seed: seed + k, day: false, pre: "SET.mon=1;SET.mk='b';SET.wake=0"});
  g.ev(`{const d=document;globalThis.document=new Proxy(d,{get:(t,k)=>k=='hidden'?false:k=='visibilityState'?'visible':k=='hasFocus'?()=>true:d[k],set:()=>true})}globalThis.__TM=new Map();globalThis.__tn=1;globalThis.setTimeout=(f,ms=0)=>{__TM.set(__tn,[__NOW+ms,f]);return __tn++};globalThis.clearTimeout=n=>{__TM.delete(n)};globalThis.__NOW=${now};toMenu();globalThis.__out=[];performance.now=()=>globalThis.__NOW;globalThis.__NOW=${now};Net.id='page${name}xxx';Net.kind='tabs';Net.tr=m=>{__out.push(JSON.stringify(m))};ME.name='${name}';ME.dev='${name}dev';0`);
  g.name = name; g.old = old; g.J = s => JSON.parse(g.ev(`JSON.stringify(${s})`)); P.push(g); return g;
}
/* everything said since the last time, to everybody else (an older page never says that it knows both kinds) */
function post() {
  for (let n = 0; n < 6; n++) {
    let any = 0;
    for (const g of P) { const out = g.ev(`(()=>{const o=__out;__out=[];return o})()`); for (let m of out) { any = 1; if (g.old) { const o = JSON.parse(m); delete o.mk; m = JSON.stringify(o) } for (const h of P) if (h !== g) h.ev(`Net.rx(JSON.parse(${JSON.stringify(m)}));0`) } }
    if (!any) break;
  }
}
const run = (secs, each) => { for (let i = 0; i < secs * 30; i++) { now += 1000 / 30; for (const g of P) { if (each) each(g, i); g.ev(`globalThis.__NOW=${now};for(const [n,[t,f]] of [...__TM])if(t<=__NOW){__TM.delete(n);f()}paused=false;G.howNext=0;T0+=1/30;if(G.phase!='menu'){if(G.phase=='cut')G.ct=CUTL;if(G.me)__aim();logic(1/30)}0`) } post() } };
const mon = g => g.J(`(m=>({k:mtypeOf(m),pale:isPale(m),rig:!!m.rig.pale,p:m.pos,c:!!m.crouch,own:m.own,ml:m.maxLife,s:m.state}))(monsters()[0])`), far = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);

const A = await page('Ada', 0), B = await page('Bram', 1);
A.ev(`Object.assign(SET,{sec:false,mon:1,mk:'p',who:'pick',max:6,fill:false,late:true,len:20,mode:'hunt',wake:0});SET.opt={...SET.opt};hostGame(0);0`);
const code = A.ev('LB.code'); B.ev(`joinCode('${code}');0`); post();
ok(A.ev(`LB.players.length`) == 2 && B.ev(`mkOf(LB.cfg)`) == 'p', 'the other page is in the lobby and is told which monster it will be');
A.ev(`SET.who='pick';SET.pick=[LB.players[1].pid];startNight();0`); post(); run(1);
let a = mon(A), b = mon(B);
ok(a.pale && b.pale && b.rig && B.ev(`isPale(G.me)`), 'who was picked plays the Pale One, and both pages have it', [a, b]);
ok(a.ml == b.ml, `the same life on both (${a.ml})`);
/* it runs, leaps and creeps on its own page: the host has it where its player sees it */
A.ev(`for(const o of G.ents)o.ai=null;0`);
let worst = 0; B.ev(`IN.d={fwd:1,run:1};IN.yaw=G.me.yaw;0`);
run(3, (g, i) => { if (g === B && i > 20) worst = Math.max(worst, far(mon(A), mon(B))) }); const sp = B.ev(`hypot(G.me.vel[0],G.me.vel[2])`), snaps = B.ev(`NSY.st.snap`);
ok(sp > 5 && worst < 2.2 && !snaps, `it runs where its player runs it (${sp.toFixed(1)} m/s, at most ${worst.toFixed(2)} m between the pages, ${snaps} jumps)`);
B.ev(`IN.d={fwd:1,crouch:1};0`); run(1.2); a = mon(A); b = mon(B); ok(a.c && b.c, 'creeping: low on both pages', [a.c, b.c]);
B.ev(`IN.d={};0`); run(1); ok(!mon(A).c && !mon(B).c, 'and up again on both');
const p0 = A.ev(`monsters()[0].pow>0`); B.ev(`IN.e.q=1;0`); run(.6); if (p0) { B.ev(`IN.e.q=1;0`); run(.6) } ok(A.ev(`monsters()[0].pow>0`) && B.ev(`echoOn()`), 'its sight comes on for both');
/* a click at will, sent by its player (owner message 363): once, loud, at the same place on both pages; with the sight off the white comes for one wave */
for (const g of [A, B]) g.ev(`window.__ck=[];{const f=fxHook;fxHook=e=>{if(clickHard(e))__ck.push([...e.p,e.v,e.id]);f(e)}};0`);
B.ev(`IN.e.roar=1;0`); run(1.5); const k1 = A.J('__ck'), k2 = B.J('__ck');
ok(k1.length == 1 && k2.length == 1 && Math.hypot(k1[0][0] - k2[0][0], k1[0][2] - k2[0][2]) < .1 && !B.ev(`callWait(G.me)`), 'a click at will is one loud click on both pages, at the same place, and its button is ready again', [k1, k2]);
/* as fast as it is pressed (message 378); a page that presses thirty times a second gets no more than four */
for (const g of [A, B]) g.ev('__ck.length=0;0'); for (let i = 0; i < 6; i++) { B.ev(`IN.e.roar=1;0`); run(.33) } run(1); const q1 = A.J('__ck.map(c=>c[3])'), q2 = B.J('__ck.map(c=>c[3])');
ok(q1.length == 6 && q2.length == 6 && q1.join() == q2.join() && q1[0] > q1[5], 'six quick presses are six clicks on both pages, each knows its place in the row', [q1, q2]);
for (const g of [A, B]) g.ev('__ck.length=0;0'); run(2, g => { if (g === B) B.ev(`IN.e.roar=1;0`) }); run(1); const f1 = A.ev('__ck.length'), f2 = B.ev('__ck.length'); ok(f1 >= 6 && f1 <= 9 && f1 == f2, `the host never sends more than four a second (${f1} in two seconds)`);
B.ev(`IN.e.q=1;0`); run(5); B.ev(`IN.e.roar=1;0`); let up = 0, last = 1; run(4.5, (g, i) => { if (g === B) { last = g.ev(`echoEase(G.me,1/30);ECHO.k`); up = Math.max(up, last) } });
ok(!(A.ev(`monsters()[0].pow`) > 0) && up > .97 && last < .01, 'with the sight off its own page is white for the one wave and then as it was', [up, last]);
B.ev(`IN.e.q=1;0`); run(.6);
/* somebody new comes in */
const C = await page('Cleo', 2); C.ev(`joinCode('${code}');0`); post(); run(1);
const c = mon(C); a = mon(A); b = mon(B); ok(C.ev(`G.phase`) == 'play' && c.pale && c.rig && c.ml == a.ml && Math.abs(b.ml - a.ml) <= 1, 'somebody who comes in late sees the Pale One, with the same life', [a, b, c]);
/* the host goes: the one who plays the Pale One takes over */
A.ev(`Net.tr=()=>{};0`); P.splice(P.indexOf(A), 1);
B.ev(`becomeHost('pageAdaxxx',{});0`); post(); run(1.5);
b = mon(B); const c2 = mon(C); ok(B.ev(`LB.host&&G.host&&isPale(G.me)&&G.phase=='play'`) && c2.pale && far(b, c2) < 2, 'the host leaves: whoever plays it hosts on, still the Pale One on both pages', [b, c2]);
let top = 0; worst = 0; B.ev(`IN.d={fwd:1,run:1};IN.yaw+=PI;0`); run(2, (g, i) => { if (g === B) { top = Math.max(top, B.ev(`hypot(G.me.vel[0],G.me.vel[2])`)); worst = Math.max(worst, far(mon(B), mon(C))) } });
ok(top > 5 && worst < 3.5, `and it still runs, seen by the other (${top.toFixed(1)} m/s, at most ${worst.toFixed(1)} m behind)`);
/* another night from the new host: the one it knows only from the old host's list can be the Pale One too */
const D = await page('Dov', 3, 1);
B.ev(`IN.d={};toMenu=toMenu;Object.assign(SET,{who:'pick',mk:'p'});G.phase='menu';0`); C.ev(`G.phase='menu';0`); B.ev(`pushLobby();0`); post(); D.ev(`joinCode('${code}');0`); post();
const cast = w => B.J(`(()=>{SET.pick=[(LB.players.find(p=>p.name=='${w}')||{}).pid];const d=castNight().setup.ents.find(d=>d.mon);return [d.name,d.mtype?1:0]})()`);
const cc = cast('Cleo'), cd = cast('Dov'); ok(cc[0] == 'Cleo' && cc[1] == 1, 'after the host changed, the next night can still make anybody the Pale One', cc);
ok(cd[0] == 'Dov' && cd[1] == 0, 'but somebody on an older page is the Beast', cd);
const e = P.concat(A).flatMap(g => [...new Set(g.errs)].map(x => g.name + ': ' + x)); ok(!e.length, 'no errors on any page', e.slice(0, 5));
for (const g of P.concat(A)) ok(g.ev(`[...OOPS.keys()].join()`) == '', g.name + ': nothing went wrong inside', g.ev(`[...OOPS.keys()].join()`));
console.log(fails ? fails + ' failed' : 'pale one between pages ok'); process.exit(fails ? 1 : 0);
