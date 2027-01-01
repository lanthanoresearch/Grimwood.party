// A night with the Skinwalker between pages (docs/work/skinwalker.md): three copies of the game in Node, their messages passed from one to
// the other. One hosts, one plays the Skinwalker, one comes in late; the host goes and the next one takes over; then another night.
// A page from before it is among them too. Usage: node scripts/test-skin-net.mjs [seed=5]
import {bootNode} from './lib-node-game.mjs';
const seed = +((process.argv.find(a => a.startsWith('seed=')) || '').slice(5) || 5);
let fails = 0; const ok = (c, w, more) => { console.log((c ? 'ok   ' : 'FAIL ') + w + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
let now = 1e6; const P = [];
async function page(name, k, old) {
  const g = await bootNode({role: 'h', seed: seed + k, day: false, pre: "SET.mon=1;SET.mk='b';SET.wake=0"});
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
const mon = g => g.J(`(m=>({k:mtypeOf(m),fo:m.form||0,fm:+(m.fm||0).toFixed(2),as:skinIs(m),dis:m.dis?JSON.stringify(m.dis):'',p:m.pos,ml:m.maxLife,s:m.state,h:+monHeat(m).toFixed(2)}))(monsters()[0])`), far = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);

const A = await page('Ada', 0), B = await page('Bram', 1);
A.ev(`Object.assign(SET,{sec:false,mon:1,mk:'s',who:'pick',max:6,fill:false,late:true,len:20,mode:'hunt',wake:0});SET.opt={...SET.opt};hostGame(0);0`);
const code = A.ev('LB.code'); B.ev(`joinCode('${code}');0`); post();
ok(A.ev(`LB.players.length`) == 2 && B.ev(`mkOf(LB.cfg)`) == 's', 'the other page is in the lobby and is told which monster it will be');
A.ev(`SET.who='pick';SET.pick=[LB.players[1].pid];startNight();0`); post(); run(1);
let a = mon(A), b = mon(B);
ok(a.k == 2 && b.k == 2 && B.ev(`isSkin(G.me)`), 'who was picked plays the Skinwalker, and both pages have it', [a, b]);
ok(a.ml == b.ml, `the same life on both (${a.ml})`);
A.ev(`for(const o of G.ents)o.ai=null;0`);
/* it changes on its own page: the same on the host's, at the same pace, into the same person */
B.ev(`IN.e.q=1;0`); run(1.3); a = mon(A); b = mon(B); ok(a.fo && b.fo && a.fm > .3 && Math.abs(a.fm - b.fm) < .15, `the change runs on both pages alike (${a.fm}, ${b.fm})`, [a, b]);
run(1.6); a = mon(A); b = mon(B); ok(a.as && b.as && a.fm == 1 && b.fm == 1 && a.dis && a.dis == b.dis, 'and it is the same person on both', [a, b]);
let worst = 0; B.ev(`{/* (the way that nothing stands in) */const p=G.me.pos,o=[p[0],p[1]+1,p[2]];let b=-1,y=G.me.yaw;for(let k=0;k<32;k++){const w=k/32*TAU;let v=1e9;for(const s of [-.5,0,.5])v=min(v,solidRay([o[0]+cos(w)*s,o[1],o[2]-sin(w)*s],[sin(w),0,cos(w)],16)??16);v-=abs(terrainH(p[0]+sin(w)*10,p[2]+cos(w)*10)-p[1])*2;if(v>b){b=v;y=w}}IN.d={fwd:1,run:1};IN.yaw=y}0`);
run(3, (g, i) => { if (g === B && i > 20) worst = Math.max(worst, far(mon(A), mon(B))) }); const sp = B.ev(`hypot(G.me.vel[0],G.me.vel[2])`), snaps = B.ev(`NSY.st.snap`);
ok(sp > 2.2 && sp < 4.4 && worst < 1.6 && !snaps, `as a person it runs where its player runs it (${sp.toFixed(1)} m/s, at most ${worst.toFixed(2)} m between the pages, ${snaps} jumps)`);
/* nothing on another page says so: no name, no mark, no beat, no eye */
const tell = g => g.J(`(m=>({shown:monShown(m),name:m.name&&typeof headName=='function'?1:0,heat:monHeat(m)}))(monsters()[0])`); ok(!tell(A).shown && tell(A).heat == .15, 'the other page counts it as nobody\'s fright, and as cold', tell(A));
/* somebody new comes in while it is a person */
const C = await page('Cleo', 2); C.ev(`joinCode('${code}');0`); post(); run(1);
let c = mon(C); a = mon(A); ok(C.ev(`G.phase`) == 'play' && c.k == 2 && c.as && c.fm == 1 && c.dis == a.dis && Math.abs(c.ml - a.ml) <= 1, 'somebody who comes in late sees the person too, the same one', [a, c]);
/* back to itself, begun on one page */
B.ev(`IN.d={};0`); run(.5); B.ev(`IN.e.q=1;0`); run(3); ok([A, B, C].every(g => !mon(g).fm && !mon(g).fo), 'and changes back for everybody', [A, B, C].map(mon));
/* the host goes in the middle of a change: the one who plays it takes over */
run(1); B.ev(`IN.e.q=1;0`); run(1.2); A.ev(`Net.tr=()=>{};0`); P.splice(P.indexOf(A), 1); const half = mon(B);
B.ev(`becomeHost('pageAdaxxx',{});0`); post(); run(2.5);
b = mon(B); c = mon(C); ok(half.fm > .2 && half.fm < 1 && B.ev(`LB.host&&G.host&&isSkin(G.me)&&G.phase=='play'`) && b.as && c.as && b.fm == 1 && b.dis == c.dis && b.dis == half.dis && far(b, c) < 2, 'the host leaves half way through a change: it goes on, still the same person on both pages', [half, b, c]);
worst = 0; let top = 0; B.ev(`IN.d={fwd:1};IN.yaw+=PI;0`); run(2, (g, i) => { if (g === B) { top = Math.max(top, B.ev(`hypot(G.me.vel[0],G.me.vel[2])`)); worst = Math.max(worst, far(mon(B), mon(C))) } });
ok(top > 1 && worst < 2.5, `and it still walks, seen by the other (${top.toFixed(1)} m/s, at most ${worst.toFixed(1)} m behind)`);
/* another night: a page from before knows no Skinwalker. Whoever plays on one is the Beast (the first kind it knows) */
const D = await page('Dov', 3, 1), F = await page('Fien', 4, 2);
B.ev(`IN.d={};Object.assign(SET,{who:'pick',mk:'s'});G.phase='menu';0`); C.ev(`G.phase='menu';0`); B.ev(`pushLobby();0`); post(); for (const g of [D, F]) { g.ev(`joinCode('${code}');0`); post() }
const cast = w => B.J(`(()=>{SET.pick=[(LB.players.find(p=>p.name=='${w}')||{}).pid];const d=castNight().setup.ents.find(d=>d.mon);return [d.name,d.mtype||0]})()`);
const cc = cast('Cleo'), cd = cast('Dov'), cf = cast('Fien'); ok(cc[0] == 'Cleo' && cc[1] == 2, 'after the host changed, the next night can still make anybody the Skinwalker', cc);
ok(cd[0] == 'Dov' && cd[1] == 0 && cf[0] == 'Fien' && cf[1] == 0, 'but somebody on an older page is the Beast', [cd, cf]);
/* what an older page makes of what is sent: a monster of a kind it does not know, with a few words more */
ok(B.J(`(()=>{const o=packEnt(Object.assign(mkMonster({id:77,mtype:2}),{pos:[1,2,3]}));return [typeof o.p,o.fo??-1]})()`)[1] == -1, 'nothing more is sent while it is itself');
const e = P.concat(A).flatMap(g => [...new Set(g.errs)].map(x => g.name + ': ' + x)); ok(!e.length, 'no errors on any page', e.slice(0, 5));
for (const g of P.concat(A)) ok(g.ev(`[...OOPS.keys()].join()`) == '', g.name + ': nothing went wrong inside', g.ev(`[...OOPS.keys()].join()`));
console.log(fails ? fails + ' failed' : 'skinwalker between pages ok'); process.exit(fails ? 1 : 0);
