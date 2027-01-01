// A graphics card that cannot keep up is helped everywhere, in the lobby too (owner message 387: the game froze with about five people in it):
// the resolution goes down while pictures take too long and comes back when they are quick again, people in the lobby are drawn lighter when that
// is not enough, one long moment changes nothing, and nothing is drawn more often than it helps while people wait.
// Usage: node scripts/test-keep-up.mjs
import {bootNode} from './lib-node-game.mjs';
let fails = 0; const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (!c && x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++ };
const g = await bootNode({role: 'h', seed: 3}), J = s => JSON.parse(g.ev(`JSON.stringify((()=>{${s}})())`));
g.ev(`window.__t=1e6;window.__go=(ms,secs,fk=1)=>{const n=Math.ceil(secs*1000/ms);for(let i=0;i<n;i++){__t+=ms;pace(ms,fk,__t)}return {s:+dynScale.toFixed(2),lite:PACE.lite,a:+PACE.a.toFixed(1)}};
  window.__new=(ph,dyn=true)=>{G.phase=ph;GFX.dyn=dyn;dynScale=1;Object.assign(PACE,{a:16,n:0,t:__t,hid:0,lite:0,wait:8000,okT:__t,upT:-1e9});G.slowMsg=0};Q=QUAL.high;0`);
for (const ph of ['menu', 'play']) {
  let r = J(`__new('${ph}');return __go(16.7,20)`); ok(r.s == 1 && !r.lite, ph + ': quick enough: nothing changes', r);
  r = J(`__new('${ph}');return __go(50,8)`); ok(r.s <= .6, ph + ': 20 pictures a second: the resolution goes down', r);
  r = J(`__new('${ph}');return __go(250,7)`); ok(r.s == .5, ph + ': 4 pictures a second: down at once, within seven seconds', r);
  if (ph == 'menu') ok(r.lite == 1, 'and the people in the lobby are drawn lighter', r); else ok(!r.lite, 'in a night nobody is drawn lighter than they were', r);
  r = J(`__new('${ph}');__go(16.7,5);__go(1400,1.4);return __go(16.7,10)`); ok(r.s == 1 && !r.lite, ph + ': one long moment is no slow card', r);
  r = J(`__new('${ph}');__go(60,8);return __go(16.7,75)`); ok(r.s == 1, ph + ': quick again on a 60 Hz screen: back to the full resolution', r);
  r = J(`__new('${ph}',false);return __go(100,8)`); ok(r.s == 1, ph + ': "Keep it smooth" off: the resolution stays', r);
}
/* a card that manages 60 only at the lower resolution: it is not turned up and down all the time */
let r = J(`__new('menu');let n=0,was=1;for(let i=0;i<300;i++){__go(dynScale>.75?45:16.7,1);if(dynScale!=was){n++;was=dynScale}}return n`); ok(r <= 22, 'at the edge of what it can do it settles, in five minutes ' + r + ' changes');
r = J(`__new('menu');PACE.hid=1;__t+=90000;pace(90000,1,__t);return __go(16.7,3)`); ok(r.s == 1 && !r.lite, 'back from another tab: nothing changes', r);
/* how often a picture is drawn */
r = J(`const q=(p,f,o)=>{G.phase=p;GFX.fps=f;return paceLim(!!o)};const a=[q('menu',0,0),q('menu',0,1),q('menu',30,0),q('play',0,0),q('play',60,0),q('play',0,1)];GFX.fps=0;G.phase='menu';return a`);
ok(r.join() == '60,30,30,0,60,0', 'at most 60 a second while people wait, 30 under the settings, in a night as Settings says', r);
/* who is drawn lighter in the lobby */
g.ev(`G.phase='menu';lobSceneActive=()=>true;lobStageBox=()=>({left:356,top:70,width:910,height:540,bottom:610});menuScene();hostGame(0);LB.stage=0;LB.locked=1;LB.code='KP7Q';LB.players=[0,1,2,3,4].map(i=>({id:i?'x'+i:Net.id,pid:'y'+i,name:'P'+i,ap:randAp(),role:'h',st:{},po:0}));S.calm=true;lobSceneSync();0`);
r = J(`const f=l=>{PACE.lite=l;for(let i=0;i<3;i++){T0+=.03;lobCamTick(.03);for(const e of G.ents)if(e._w){e.rig.update(e,.03,surf);e.rig.first=0}}return G.ents.filter(e=>e._w).map(e=>[e===G.ents[1]?1:0,e.show])};return [f(0),f(1)]`);
ok(r[0].length == 5 && r[0].every(x => x[1] == 1), 'five people in the lobby, a card that keeps up: everybody as from close by', r[0]);
ok(r[1].filter(x => !x[0]).every(x => !x[1]) && r[1].find(x => x[0])[1] == 1, 'a card that does not: you as from close by, the others as in the woods', r[1]);
/* what is kept about a page that stood still */
r = J(`const K={},g=store.get,q=store.set;store.get=(k,d)=>k in K?K[k]:d;store.set=(k,v)=>{K[k]=v};LB.in=1;LB.players.length=5;PACE.a=250;beatNow();const b=K.beat;beatStart('ANGLE (NVIDIA, GeForce GTX 1050)');const l=frozeLine(),c=K.beat;K.froze=null;beatStart('x');const n=frozeLine();store.get=g;store.set=q;return {b,l,c,n}`);
ok(r.b && r.b.ph == 'lobby' && r.b.n == 5 && /lobby of 5/.test(r.l) && /4 pictures a second/.test(r.l) && /GTX 1050/.test(r.l) && !r.c && !r.n, 'a page that stood still is told about once, one that was closed is not', r);
console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
