// Right-handed or left-handed (owner message 457, src/js/80e-handed.js): a left-handed person is the mirror of a right-handed one. Every thing that is
// carried, standing, running, crouched, lying and crawling, seen from outside and in your own view, and everything done with the hands;
// broken and lost arms; belt and back; the wire and a page that knows nothing of it. In Node, no drawing. Usage: [-v]
// (test-left.mjs is about somebody who leaves the game; the setting itself, in a browser: test-lefthand-set.mjs)
import {nodeSim} from './lib-node-sim.mjs';
const S = nodeSim({seed: 'HANDS', rand: 5}), V = process.argv.includes('-v'); let bad = 0, n = 0;
const ok = (c, t, v) => { n++; if (!c) bad++; if (!c || V) console.log((c ? 'ok   ' : 'FAIL ') + t + (v === undefined ? '' : ' ' + (typeof v == 'string' ? v : JSON.stringify(v)))) };
S.ev(`window.__cam=dt=>{const e=G.me;IN.yaw=e.look;IN.pitch=e.pitch||0;const [c,D]=camFor(e,dt),a=canvas.clientWidth/canvas.clientHeight;let hy=.74,hx=hy*a;if(a<1){hy=.74*1.18;hx=hy*a}
  const R=norm(cross(D,[0,1,0]));Object.assign(CAMV,{pos:c,D,hx,hy,rt:R,up:cross(R,D)})};S.fp=false;canvas={clientWidth:1280,clientHeight:720};
 window.__p0=[...G.me.pos];
 window.__put=(lh,tool,lt,o={})=>{const e=G.me;__seedR&&__seedR(7);e.ap={...e.ap,lh,gl:0,ol:0};ME.ap.lh=lh;e.rig=new Rig(false);e.pos=[...__p0];e.vel=[0,0,0];e.yaw=e.look=0;e.pitch=o.pitch||0;e.state='ok';e.anim=e.act=e.use=e.fh=null;e.cd=0;e.en=100;e.life=100;e.wound=[0,0,0,0];e.limb=o.limb||[1,1,1,1];e.brk=o.brk||[0,0,0,0];e.seed=3;e.prone=false;e.brb=null;e.wt=e.back=null;e.hip=[];e.tired=false;
   e.tool=tool?{id:71,k:tool,...(GUNS[tool]?{ammo:2}:{}),...(o.tool||{})}:null;e.lt=lt?{id:72,k:lt,fuel:300,lit:1}:null;S.fp=!!o.fp;e.fpv=0;phLit(o.ph?1:0);if(G.phLit)G.phLit={};if(o.ph){G.phLit=G.phLit||{};G.phLit[e.id]={t:G.t,up:1,on:1}}CAMV.hsE=null;CAMV.eo=null;refreshHold(e)};
 /* the two arms in the chest's own frame, the right one turned over when asked: [elbow, wrist, hand, the way the thing points] */
 window.__arm=i=>{const P=G.me.rig.P,inv=m3t(P.Rc),s=i?'R':'L',sg=i?-1:1,f=v=>{const q=m3v(inv,v);return[q[0]*sg,q[1],q[2]]};return[f(sub(P['el'+s],P.che)),f(sub(P['wr'+s],P.che)),f(sub(P['ha'+s],P.che)),P['gr'+s]?f(P['gr'+s]):null]};0`.replace('__seedR&&__seedR(7);', ''));
const run = (k, I) => { S.step(k, I); S.ev('__cam(1/30);0') };
/* the arms over some time, averaged: [helping hand, working hand] */
const take = (lh, c) => {
  S.rand(7); S.ev(`__put(${lh},'${c.t || ''}','${c.l || ''}',${JSON.stringify(c.o || {})});0`);
  const tot = [0, 1].map(() => [[0, 0, 0], [0, 0, 0], [0, 0, 0]]); let N = 0; const I = {...(c.I || {})};
  for (let i = 0; i < (c.pre ?? 36); i++) run(1, I); if (c.go) S.ev(`{const e=G.me;${c.go}}0`);
  const path = []; for (let i = 0; i < (c.n || 40); i++) { run(1, I); const q = S.json(`[__arm(1-handI0(${lh})),__arm(handI0(${lh}))]`); for (let h = 0; h < 2; h++) for (let j = 0; j < 3; j++) for (let a = 0; a < 3; a++) tot[h][j][a] += q[h][j][a]; N++; path.push(q) }
  return {m: tot.map(h => h.map(p => p.map(v => v / N))), path, hold: S.json(`G.me.hold.map(h=>h?h.r:'')`)};
};
S.ev(`window.handI0=lh=>lh?0:1;0`);
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), out = [];
const case_ = (name, c, lim = .07) => {
  const R = take(0, c), L = take(1, c); let w = 0, at = ''; for (let h = 0; h < 2; h++) for (let j = 0; j < 3; j++) { const d = far(R.m[h][j], L.m[h][j]); if (d > w) { w = d; at = (h ? 'working ' : 'helping ') + ['elbow', 'wrist', 'hand'][j] } }
  const same = JSON.stringify(R.hold) == JSON.stringify([...L.hold].reverse());
  out.push([name, w]); ok(same && w < lim, name + ': the mirror of a right-handed person', `${(w * 100).toFixed(1)} cm off at the ${at}, hands ${R.hold} | ${L.hold}`);
};
const KIT = [['pistol', {t: 'revolver'}], ['shotgun', {t: 'shotgun'}], ['rifle', {t: 'rifle'}], ['Gatling gun', {t: 'lmg'}], ['knife', {t: 'knife'}], ['axe', {t: 'axe'}], ['spear', {t: 'spear'}], ['stone', {t: 'rock'}], ['torch', {l: 'torch'}], ['flashlight', {l: 'flash'}], ['pistol and flashlight', {t: 'revolver', l: 'flash'}], ['shotgun and torch', {t: 'shotgun', l: 'torch'}], ['map', {t: 'map', o: {tool: {open: 1}}}], ['map and flashlight', {t: 'map', l: 'flash', o: {tool: {open: 1}}}], ['phone', {o: {ph: 1}}], ['empty hands', {}]];
const MOVE = [['standing', {}], ['running', {mz: 1, run: 1}], ['crouched', {stance: 1}], ['lying', {stance: 2}], ['crawling', {stance: 2, mz: 1}]];
for (const fp of [0, 1]) for (const [kn, k] of KIT) for (const [mn, I] of MOVE) if (!/crouched|lying/.test(mn) || !fp && /shotgun|torch|pistol$/.test(kn)) case_(`${fp ? 'own view' : 'outside'}, ${kn}, ${mn}`, {...k, I, n: 54, o: {...(k.o || {}), fp}}, fp || /lying|crawling/.test(mn) ? .14 : .07);
for (const fp of [0, 1]) for (const g of ['revolver', 'shotgun', 'rifle', 'lmg']) { case_(`${fp ? 'own view' : 'outside'}, ${g}, aiming`, {t: g, I: {aim: 1}, o: {fp}}); case_(`${fp ? 'own view' : 'outside'}, ${g}, the shot`, {t: g, I: {aim: 1}, o: {fp}, n: 14, go: `e.cd=0;attack(e,{})`}) }
/* everything done with one hand or both */
const DO = [['a blow with the axe', 'axe', '', 'e.cd=0;attack(e,{})', 16], ['a stab with the knife', 'knife', '', 'e.cd=0;attack(e,{})', 14], ['a fist', '', '', 'e.cd=0;attack(e,{})', 14], ['a throw', 'rock', '', 'throwTool(e)', 20], ['reloading the shotgun', 'shotgun', '', `e.anim={n:'load',t:0,len:1.4}`, 40], ['taking something', '', '', `e.act={k:'take',t:0,len:.6,y:.2,p:add(e.pos,[0,.2,.5]),w:workI(e)}`, 16], ['dropping the axe', 'axe', '', `miscKeys(e,{g:1})`, 9],
  ['something from the back', 'knife', '', `e.back={id:75,k:'axe'};slotStart(e,0)`, 16], ['something from the belt', '', '', `e.hip=[{id:75,k:'knife'}];slotStart(e,'knife')`, 12], ['putting a torch out', '', 'torch', `miscKeys(e,{f:1})`, 26], ['treating a leg', '', '', `e.wound=[0,0,.6,0];e.use={k:'self',t:0,len:4,limb:2}`, 60]];
for (const [nm, t, l, go, k] of DO) case_(nm, {t, l, go, n: k}, .12);
/* arms: with the working one broken or gone the other one does it, whichever it is; the helping one gone: nothing changes for a one-handed thing */
const HB = {}; for (const lh of [0, 1]) for (const [w, nm] of [[1, 'working'], [0, 'helping']]) for (const how of ['brk', 'limb']) for (const [t, l] of [['revolver', ''], ['', 'torch'], ['revolver', 'torch'], ['rifle', '']]) {
  const i = w ? 1 - lh : lh, o = {[how]: [0, 1, 2, 3].map(j => how == 'brk' ? +(j == i) : +(j != i))}; S.ev(`__put(${lh},'${t}','${l}',${JSON.stringify(o)});0`); const h = S.json(`G.me.hold.map(h=>h?h.r:'')`), m = lh ? [...h].reverse() : h;
  if (t && l) { HB[lh + ' ' + w + how] = m.join(); continue } const want = w ? [t ? 'tool' : l ? 'light' : '', ''] : ['', t ? 'tool' : l ? 'light' : '']; ok(JSON.stringify(m) == JSON.stringify(want), `${lh ? 'left' : 'right'}-handed, ${nm} arm ${how == 'brk' ? 'broken' : 'gone'}, ${t} ${l}`, m);
}
for (const k of ['1brk', '1limb', '0brk', '0limb']) ok(HB['0 ' + k] == HB['1 ' + k], 'a pistol and a torch with one arm: the same for both, ' + k, HB['1 ' + k]);
/* the numbers of the two are the same: what an arm is worth, how far they reach and hit, how long things take */
const nums = lh => { S.ev(`__put(${lh},'axe','');0`); return S.json(`[heroStatsOf(G.me),reachOf(G.me),strOf(G.me),arms(G.me),ptsUsed(G.me.ap),ptsOf(G.me.ap),viewStats(cleanAp({...AP0,lh:${lh}}),'detailed')]`) };
ok(JSON.stringify(nums(0)) == JSON.stringify(nums(1)), 'every number of a person is the same for both');
/* belt, back and chest: the mirror, place by place */
const worn = lh => { S.ev(`for(const k of ['revolver','knife','fholster','flaregun','med','walkie','axe','shotgun','tqr','rounds','flare','fgs3'])MS[k]=MS[k]||{bb:{lo:[-.03,-.05,-.4],hi:[.03,.05,.6]}};__put(${lh},'','');{const e=G.me;e.hip=[{k:'knife'},{k:'revolver'}];e.back={k:'shotgun'};e.pk={fg:3,hf:0,med:1,walkie:1,rv:6};e.wkOn=1}0`); run(30); return S.json(`(()=>{const o=[],e=G.me,C=CAMV.hide;CAMV.hide=null;carriedProps(e,e.rig.w,o);CAMV.hide=C;const P=e.rig.w,l=norm([P.hiL[0]-P.hiR[0],0,P.hiL[2]-P.hiR[2]]);return o.map(q=>[q.m,+dot(sub(q.p,P.pel),l).toFixed(3),+q.p[1].toFixed(3)])})()`) };
{ const R = worn(0), L = worn(1); let w = 0; const T = []; for (const [m, x, y] of R) { const q = L.find(q => q[0] == m); if (!q) { w = 9; continue } w = Math.max(w, Math.abs(x + q[1]), Math.abs(y - q[2])); T.push(`${m} ${x} | ${q[1]}`) } ok(R.length > 5 && w < .05, 'what hangs at the belt, the back and the chest changes side', T.join(', ')) }
/* the look and the wire */
ok(S.ev(`cleanAp({}).lh`) === 0 && S.ev(`cleanAp({lh:1}).lh`) === 1 && S.ev(`cleanAp({lh:'x'}).lh`) === 0 && S.ev(`cleanAp({lh:7}).lh`) === 1, 'right-handed unless the look says otherwise');
ok(S.ev(`splitAp({...AP0,lh:1}).p.lh`) === 1 && S.ev(`splitAp({...AP0,lh:1}).l.lh`) === undefined, 'it belongs to the person, not to a loadout');
S.ev(`__put(1,'revolver','');0`); const wire = S.json(`packEnt(G.me)`); ok(wire.lh === 1, 'a left-handed person is sent as one');
S.ev(`__put(0,'revolver','');0`); ok(!('lh' in S.json(`packEnt(G.me)`)), 'nothing is sent for a right-handed one');
S.ev(`unpack(${JSON.stringify({...wire, p: [0, 0, 0]})});0`); ok(S.ev(`G.me.hold[0].r`) == 'tool' && S.ev(`G.me.ap.lh`) === 1, 'and is one on the other page');
{ const o = {...wire, p: [0, 0, 0]}; delete o.lh; S.ev(`unpack(${JSON.stringify(o)});0`); ok(S.ev(`G.me.hold[1].r`) == 'tool' && S.ev(`G.me.ap.lh`) === 0, 'from a page that knows nothing of it: right-handed, as that page has it') }
/* changed in the middle of a night: the input asks for it, the host does it between two things */
S.ev(`__put(0,'revolver','');ME.ap.lh=1;window.__i={};handSay(G.me,__i);0`); ok(S.ev(`__i.lh`) === 1, 'the input says it while it is not yet so'); S.ev(`G.me.act={k:'take',t:0,len:.5,y:.2,p:[0,0,0],w:1};0`); S.step(2, {lh: 1}); ok(S.ev(`G.me.ap.lh`) === 0, 'not in the middle of something'); S.step(30, {lh: 1}); ok(S.ev(`G.me.ap.lh`) === 1 && S.ev(`G.me.hold[0].r`) == 'tool', 'and then it is so'); S.ev(`window.__i={};handSay(G.me,__i);0`); ok(S.ev(`__i.lh`) === undefined, 'after that nothing is said of it');
S.step(3, {}); ok(S.ev(`G.me.ap.lh`) === 1, 'an input without it changes nothing');
/* your own gun points where you look, and no arm crosses the other */
for (const lh of [0, 1]) for (const g of ['shotgun', 'rifle']) { S.ev(`__put(${lh},'${g}','');0`); run(60, {aim: 1}); const q = S.json(`(()=>{const P=G.me.rig.P,l=m3v(P.Rc,[1,0,0]);return[dot(sub(P.haL,P.haR),l),dot(norm(P['gr'+(${lh}?'L':'R')]),aimDir(G.me))]})()`); ok(q[1] > .97, `${lh ? 'left' : 'right'}-handed, ${g}: it points where they aim`, q) }
out.sort((a, b) => b[1] - a[1]); console.log(`${n} checks; the farthest from a mirror: ` + out.slice(0, 5).map(([k, v]) => `${k} ${(v * 100).toFixed(1)} cm`).join('; '));
if (bad) { console.log(bad + ' FAILED'); process.exit(1) } console.log('left and right hands ok');
