// Blood only where skin is opened: every way of being hurt or dying, played on the host in Node, with what blood it makes.
//   claws, teeth, tearing, bullets, blades: a lot. A blunt blow: some, from the nose or mouth. A fall: a graze at most, and
//   broken bones. Cold, drowning, fire: none at all, not under the dead, not behind someone who crawls, not in the view.
//   Whoever bleeds already goes on bleeding. The same on a guest's page. Less gore draws less and changes nothing else.
// What is counted: pools (the area of G.blood in cm2), drops thrown (blood particles), the blood on them (gore, nos).
// Usage: node scripts/test-blood-cause.mjs [part of a name] [v=1 for the numbers]
import {bootNode} from './lib-node-game.mjs';
const only = process.argv.slice(2).find(a => !a.includes('=')), V = process.argv.includes('v=1') || process.env.V;
const g = await bootNode({role: 'h', seed: 5, pre: 'SET.mon=1;SET.max=3'}), {ev} = g, J = s => JSON.parse(ev(`JSON.stringify(${s})`));
let fails = 0; const ok = (c, t, x = '') => { if (!c) fails++; if (!c || V) console.log((c ? 'ok   ' : 'FAIL ') + t + (x !== '' && (!c || V) ? '  ' + (typeof x == 'string' ? x : JSON.stringify(x)) : '')) };
ev(`G.ents.forEach(e=>{e.ai=null});S.ff=true;
 {const f=part;part=o=>{if(o.c&&o.c[0]>o.c[1]*8&&o.c[0]<.1&&o.g>5)DR++;return f(o)}}window.DR=0;window.EVS=[];{const f=fxHook;fxHook=e=>{EVS.push(e);return f(e)}}
 window.BSP=(()=>{for(let i=0;i<4000;i++){const x=(random()-.5)*300,z=(random()-.5)*300,h=terrainH(x,z);let k=1;for(let a=0;a<6.2&&k;a+=.4)for(const r of[.8,2,4])if(abs(terrainH(x+cos(a)*r,z+sin(a)*r)-h)>.3||abs(surf(x+cos(a)*r,z+sin(a)*r,h+3)-terrainH(x+cos(a)*r,z+sin(a)*r))>.12)k=0;if(!k||structAt(x,z)||wQ(x,z)||rimDist(x,z)>-40)continue;const c=collide([x,h,z],3);if(!collide.n)return[x,h,z]}})();0`);
if (!ev('BSP')) throw Error('no open place');
/* a fresh person (0 me, 1 another) in the open, everybody else far off */
const fresh = `window.fresh=(o={})=>{WB.fake=null;G.blood=[];G.gibs=[];FX.parts=[];DR=0;EVS=[];for(const e of G.ents)if(e!==G.me)e.pos=[BSP[0]+200+e.id*5,0,BSP[2]+200],e.pos[1]=terrainH(e.pos[0],e.pos[2]);
 const m=monsters()[0];Object.assign(m,{state:'ok',life:m.maxLife||600,gore:0,anim:null,vic:null,vel:[0,0,0],blood:0});
 const q=G.me,ix=G.ents.indexOf(q),n=mkHunter({id:q.id,own:q.own,name:q.name,ap:q.ap});refreshHold(n);G.ents[ix]=n;G.me=n;n.ai=null;n.pos=[...BSP];n.pos[1]=surf(BSP[0],BSP[2],BSP[1]+.3);n.vel=[0,0,0];n.yaw=n.look=.3;n.ground=true;n.tool=n.lt=null;n.pk=n.pk||{};n.rig.update(n,.033,surf);Object.assign(n,o);G.t=60;return n};
 /* coming down from m metres up, the last of it */window.bdrop=(h,m)=>{h.pos[1]+=.6;h.fallY=h.pos[1];h.vel=[.6,-Math.sqrt(34*m),0];h.ground=false};
 window.sum=()=>{const h=G.me,r=x=>Math.round(x*1000)/1000;return{s:h.state,how:h.how||'',gore:r(h.gore),nos:r(h.nos||0),cm2:Math.round(G.blood.reduce((a,b)=>a+PI*b.r*b.r*1e4,0)),n:G.blood.length,drops:DR,brk:h.brk.reduce((a,b)=>a+b,0),wound:h.wound.reduce((a,b)=>a+b,0),snd:[...new Set(EVS.filter(e=>e.type=='snd').map(e=>e.n))].join()}};0`;
ev(fresh);
const run = (s, keep = '') => ev(`for(let i=0;i<${Math.round(s * 30)};i++){G.phase='play';G.winner=null;${keep};T0+=1/30;logic(1/30)}0`);
const M = 'monsters()[0]', at = 'add(h.pos,[0,1.2,0])', hit = (how, d = 30, kn = .5) => `monHitH(${M},h,${d},[1,0,0],${kn},'${how}',${at})`;
/* name, what happens to h, how much blood: 'none', 'graze', 'some', 'lots'; o: how they start, s: seconds after, keep: each step */
const LOTS = 'lots', SOME = 'some', GRAZE = 'graze', NONE = 'none';
const CASES = [
  ['clawed', hit('claw'), LOTS], ['clawed to death', hit('claw', 300, 1.1), LOTS], ['a limb torn off', `h.lastMon=${M}.id;wound(h,1)`, LOTS],
  ['shot in the body', `shotPerson(h,'torso',78,G.ents.find(e=>!e.mon&&e!==h),0)`, LOTS], ['shot dead', `shotPerson(h,'head',78,G.ents.find(e=>!e.mon&&e!==h),0)`, LOTS],
  ...['axe', 'knife', 'machete', 'spear', 'fork'].map(k => ['cut with ' + k, `blowTo(h,40,null,'m_${k}')`, LOTS]), ['a thrown axe', `blowTo(h,46,null,'t_axe')`, LOTS], ['killed by an axe', `blowTo(h,400,null,'m_axe')`, LOTS],
  ...['head', 'half', 'neck'].map(k => ['killed: ' + k, `h.gore=1;emit('burst',{p:h.pos,n:1.4});killH(h,'${k}',-1)`, LOTS]), ['head stamped on', `killH(h,'stomp')`, LOTS], ['bled out', `h.wound[1]=1;h.limb[1]=0;h.cut[1]=1;h.gore=.5;h.life=.5`, LOTS],
  ...['bar', 'bat', 'rock', 'stick'].map(k => ['hit with ' + k, `blowTo(h,25,null,'m_${k}')`, SOME]), ['beaten to death', `blowTo(h,300,null,'m_bar')`, SOME], ['punched', `blowTo(h,6,null,'m_none')`, SOME], ['a thrown rock', `blowTo(h,26,null,'t_rock')`, SOME],
  ['trampled', hit('trample', 20, .2), SOME], ['slammed down', hit('slam', 34, .3), SOME], ['slammed to death', hit('slam', 300, .3), SOME], ['bowled over', hit('bowled', 14, 1.1), SOME], ['clubbed by it', hit('mb_bar', 35, 1), SOME], ['thrown at a tree, dead', `killH(h,'thrownTree')`, SOME],
  ['a branch in the face', `h.life-=4;emit('bonk',{id:h.id,s:.8,l:1});fall(h,'limb')`, NONE], ['into a trunk', `h.life-=4;noseBleed(h,.4)`, GRAZE],
  ['tripped', `fall(h,'trip')`, NONE], ['staggered', `fall(h,'stagger')`, NONE], ['a leg broken', `breakLimb(h,2)`, NONE], ['a twisted ankle', `h.ank=30`, NONE],
  ['a fall of 3.5 m', `bdrop(h,3.5)`, GRAZE], ['a fall of 7 m', `bdrop(h,7)`, GRAZE], ['a deadly fall', `bdrop(h,14)`, GRAZE], ['fell, said the host', `killH(h,'fell')`, GRAZE],
  ['froze to death', `h.life=.3;h.cold=1.1`, NONE, {keep: `if(G.me.state!='dead'){G.me.life-=.45/30;if(G.me.life<=0)killH(G.me,'cold')}`, s: 6}], ['drowned', `h.life=6;h.lastHow='drowned';h.drown=1`, NONE, {keep: `if(G.me.state!='dead'){G.me.life-=4.5/30;G.me.lastHow='drowned';if(G.me.life<=0)killH(G.me,'drowned')}`, s: 6}],
  ['burned by a flare', `blowTo(h,20,null,'burn')`, NONE], ['burned to death', `blowTo(h,300,null,'burn')`, NONE], ['nearly dead of cold, crawling', `h.life=6;h.cold=1.1;h.brk[2]=1;setState(h,'crawl')`, NONE, {s: 5, keep: `G.me.life=6;G.me.vel=[.3,0,0]`}],
  ['nearly dead of a fall, crawling', `h.life=6;h.brk[2]=h.brk[3]=1;setState(h,'crawl')`, NONE, {s: 5, keep: `G.me.life=6;G.me.vel=[.3,0,0]`}],
];
const LIM = {   /* cm2 on the ground, drops in the air, gore on the clothes, nose */
  lots: r => r.cm2 + r.drops * 40 > 700 && r.gore >= .2, some: r => r.gore <= .75 && r.gore > .005 && r.cm2 + r.drops * 40 > 0 && r.cm2 < 12000 && r.drops <= 14,
  graze: r => r.cm2 <= 700 && r.drops <= 1 && r.gore <= .13, none: r => r.cm2 == 0 && r.n == 0 && r.drops == 0 && r.gore == 0 && r.nos == 0,
};
const T = {}; for (const [n, act, want, o = {}] of CASES) {
  if (only && !n.includes(only)) continue;
  ev(`{const h=fresh();${act}}0`); run(o.s || 4, o.keep || '0'); const r = T[n] = J('sum()'); ok(LIM[want](r), `${n}: ${want}`, r);
}
if (!only) {
  ok(T['clawed to death'].cm2 > 20 * T['fell, said the host'].cm2 && T['clawed to death'].cm2 > 4 * T['beaten to death'].cm2, 'claws leave far more than a blunt weapon, and that more than a fall', [T['clawed to death'].cm2, T['beaten to death'].cm2, T['fell, said the host'].cm2]);
  /* bones: a long fall breaks something nearly every time */
  let b = 0, bl = 0; for (let i = 0; i < 12; i++) { ev(`{const h=fresh();bdrop(h,5.5);h.life=100}0`); run(2.5); const r = J('sum()'); b += r.brk > 0 || r.s == 'dead' ? 1 : 0; bl += r.cm2 > 0 ? 1 : 0 } ok(b >= 7 && bl <= 8, `twelve falls of 5.5 m: ${b} broke something, ${bl} left a drop of blood`);
  /* bleeding already: the cold, the water or a fall does not close the wound */
  for (const how of ['cold', 'drowned', 'fell']) { ev(`{const h=fresh();h.lastMon=${M}.id;wound(h,1);G.blood=[];DR=0}0`); run(3); const a = J('sum()'); ev(`killH(G.me,'${how}');0`); run(3); const r = J('sum()'); ok(a.cm2 > 0 && a.drops > 0 && r.gore >= a.gore && (how == 'cold' ? r.cm2 >= a.cm2 : r.cm2 > a.cm2 + 2000)/* (the cold adds none: 55e coldDie) */, `bleeding, then ${how}: still bleeding${how == 'cold' ? ', what was there stays' : ', blood under the body'}`, [a, r]) }
  { ev(`{const h=fresh();h.lastMon=${M}.id;wound(h,2);setState(h,'crawl');G.blood=[];DR=0}0`); run(5, 'G.me.vel=[.3,0,0];G.me.life=max(G.me.life,30)'); const r = J('sum()'); ok(r.n >= 1 && r.drops > 5, 'a leg torn off, crawling: a trail', r) }
  /* clawed and close to death still drips, as before */
  { ev(`{const h=fresh();h.gore=.6;h.life=20}0`); run(6, 'G.me.life=20'); const r = J('sum()'); ok(r.drops > 1, 'clawed and nearly dead: drips', r) }
  /* the view: red only with blood */
  const red = (s, o = '0') => ev(`{const h=fresh();${s}}bloodView(G.me)`);
  ok(red(`h.cold=1.1;h.life=20`) == 0 && red(`h.drown=1;h.life=20`) == 0 && red(`h.life=20;h.brk[2]=1`) == 0 && red(`h.gore=.4;h.life=20`) == 1 && red(`h.wound[0]=1;h.cold=1.2;h.drown=1`) == 1, 'the edges of the view go red only from blood');
  /* the creature: blades and bullets open it, fists and fire do not */
  const mon = s => { ev(`{fresh();const m=${M};m.gore=0;m.life=m.maxLife||600;DR=0;${s}}0`); return [ev(`${M}.gore`), ev('DR')] };
  { const a = mon(`hurtMon(m,140,null,'revolver')`), x = mon(`hurtMon(m,60,null,'axe',bloodOf('m_axe'))`), c = mon(`hurtMon(m,40,null,'fire')`), d = mon(`hurtMon(m,12,null,'throw',bloodOf('t_rock'))`), f = mon(`hurtMon(m,60,null,'fell')`); ok(a[0] > .1 && a[1] > 10 && x[1] > 8 && c[0] == 0 && c[1] == 0 && f[1] == 0 && d[1] < 4, 'the creature bleeds from bullets and blades, not from fire or a fall', [a, x, c, d, f]) }
  /* blows on somebody dead already */
  { const D = s => { ev(`{const h=fresh();killH(h,'cold');h.deadT=3;DR=0;G.blood=[];${s}}0`); return ev('DR') }; const c = D(`bodyStruck(${M},h,34,[1,0,0],[...h.pos],1,bloodOf('claw'))`), s = D(`bodyStruck(${M},h,34,[1,0,0],[...h.pos],1,bloodOf('mb_bar'))`); ok(c > 3 && s < c, 'a body bleeds from claws, less from a club', [c, s]) }
  /* what is said at the end */
  const words = J(`Object.fromEntries(['cold','drowned','fell','burn','limb','claw','neck','shot','m_bar','m_axe','t_rock','bled','thrownTree','slam'].map(k=>[k,dieTxt({how:k})]))`);
  ok(Object.entries(words).every(([k, t]) => t && t != 'Killed' && /blood|bled/i.test(t) == (k == 'bled')), 'the end screen says what it was, and bled only of those who did', words);
  ok(ev(`fate({ok:1,lb:[1,1,1,1],bk:[0,0,0,0],lf:40,g:0},{w:'dawn'})`) == 'Survived, bruised and worn out' && ev(`fate({ok:1,lb:[1,1,1,1],bk:[0,0,0,0],lf:40,g:.6},{w:'dawn'})`) == 'Survived, badly cut up' && /broken/.test(ev(`fate({ok:1,lb:[1,1,1,1],bk:[0,0,1,0],lf:40,g:.03},{w:'dawn'})`)), 'who lived through it: cut up only when cut');
  ok(ev(`riseHead({w:'people',M:[{g:.8}]})`) == 'It bled out' && ev(`riseHead({w:'people',M:[{g:0}]})`) == 'It is dead' && ev(`riseHead({w:'people',M:[{g:.5},{g:0}]})`) == 'The monsters bled out', 'the creature bled out only if it bled');
  /* on a guest's page: the same person and the same blows */
  { ev(`{const h=fresh();h.gore=.31;h.nos=.4;window.W1=JSON.parse(JSON.stringify(packEnt(h)));h.gore=0;h.nos=0;unpack(W1,1)}0`); const r = J('sum()'); ok(r.gore == .31 && r.nos == .4, 'a guest sees the same blood on them', r);
    ev(`fresh();${hit('slam', 34, .3).replace(/\bh\b/g, 'G.me')};window.E1=JSON.parse(JSON.stringify(EVS.find(e=>e.type=='mhit')));0`); const n = ev('DR'); ev('DR=0;fxHook(E1);0'); ok(n == ev('DR') && n < 5, 'and the same drops from the same blow', [n, ev('DR')]) }
  /* the red in your own view: also as the creature, which has no wounds of a person's kind */
  { const r = J(`(()=>{const m=monsters()[0],g=m.gore;m.gore=0;const a=bloodView(m);m.gore=.5;const b=bloodView(m);m.gore=g;const h=fresh();const c=bloodView(h);h.wound=[1,0,0,0];return[a,b,c,bloodView(h)]})()`); ok(r.join() == '0,1,0,1', 'the red of your own view, for the creature too', r) }
  /* less gore: only what is drawn */
  { const pic = l => { ev(`S.less=${l};__seed(9);{const h=fresh();blowTo(h,40,null,'m_axe')}0`); run(3); const r = J('sum()'); return [JSON.stringify([r.gore, r.cm2]), ev(`goreK('skin')`), ev(`goreK('stain')`)] }, a = pic('false'), b = pic('true'); ev('S.less=false;0'); ok(a[0] == b[0] && a[1] == 1 && b[1] < .5 && b[2] < .5, 'less gore: the same blood, drawn less', [a, b]) }
}
console.log(fails ? fails + ' FAILED' : 'blood ok, ' + Object.keys(T).length + ' ways of being hurt'); await g.close(); process.exit(fails || process.exitCode ? 1 : 0);
