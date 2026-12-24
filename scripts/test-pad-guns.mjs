// Guns on a controller, with the real buttons (owner message 252): the left trigger brings a loaded gun up to aim and never throws
// it, the right one fires; out of ammunition the left one winds up a throw and lets go on release, the right one hits with it.
// The same for the right and left mouse button.   node scripts/test-pad-guns.mjs
import {nodeNight} from './lib-node-sim.mjs';
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x) };
const N = nodeNight({role: 'h', seed: 'PADG'}), E = N.E;
E(`for(const e of G.ents)e.ai=null;for(const m of monsters())m.pos=[G.me.pos[0]+300,0,G.me.pos[2]];window.__b=Array.from({length:17},()=>({pressed:false,value:0}));window.__gp={buttons:__b,axes:[0,0,0,0],mapping:'standard',connected:true,index:0,id:'x'};Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[__gp],userAgent:'x'}});paused=false;waiting=false;0`);
const step = (n = 1) => E(`for(let i=0;i<${n};i++){T0+=1/30;padPoll(1/30);logic(1/30)}0`);
const press = (i, d) => { E(`__b[${i}].pressed=${!!d};__b[${i}].value=${d ? 1 : 0};0`); step(2) };
const give = (k, ammo) => { E(`{const e=G.me;e.lt=null;e.fh=null;e.back=null;e.anim=null;e.act=null;e.cd=0;e.en=100;e.state='ok';e.tool={id:G.nid++,k:'${k}',ammo:${ammo}};refreshHold(e);IN.e={};IN.d={};IN.rmb=0;IN.thw=0}0`); step(20) };
E(`setDev('pad');0`); step(3); ok('the controller is in charge', E('DEV') == 'pad', E('DEV'));
const M = JSON.parse(E('JSON.stringify(padMap())')); ok('left trigger aims, right one uses', M.aim == 6 && M.use == 7, `${M.aim} ${M.use}`);
for (const [k, n] of [['revolver', 6], ['shotgun', 2], ['lmg', 60]]) {
  give(k, n); press(6, 1); step(12);
  ok(`${k}: loaded, the left trigger does not throw it`, E(`!!G.me.tool&&G.me.tool.k=='${k}'&&!(G.me.anim&&G.me.anim.n=='throw')&&!IN.thw`));
  ok(`${k}: it comes up to aim`, E('!!G.me.aim'));
  const a0 = E('G.me.tool.ammo'); press(7, 1); step(k == 'lmg' ? 60 : 3); press(7, 0); step(3); ok(`${k}: the right trigger fires while aiming`, E('G.me.tool&&G.me.tool.ammo') < a0, a0 + ' -> ' + E('G.me.tool&&G.me.tool.ammo'));
  press(6, 0); step(15); ok(`${k}: letting go lowers it, it is still yours`, E(`!!G.me.tool&&G.me.tool.k=='${k}'&&!G.me.aim`));
  give(k, 1); if (k != 'lmg') { press(6, 1); step(8); press(7, 1); press(7, 0); step(20); press(6, 0); step(20); ok(`${k}: the last shot fired while aiming, letting go does not throw it`, E(`!!G.me.tool&&G.me.tool.ammo==0`)) }
  give(k, 0); press(7, 1); press(7, 0); let hit = 0; for (let i = 0; i < 12; i++) { if (E(`!!(G.me.anim&&G.me.anim.n=='stab')`)) hit = 1; step(1) } ok(`${k}: empty, the right trigger hits with it`, hit && E(`!!G.me.tool`)); step(40);
  give(k, 0); press(6, 1); press(6, 0); step(20); ok(`${k}: empty, a mere tap does not throw it away`, E('!!G.me.tool'));
  give(k, 0); press(6, 1); step(6); ok(`${k}: empty, the left trigger winds up a throw`, E('!!IN.thw&&!G.me.aim')); E('IN.thT-=400;0'); press(6, 0); step(25); ok(`${k}: and letting go throws it`, E('!G.me.tool'));
}
give('revolver', 6); E(`G.me.fh={k:'flaregun'};G.me.pk.fg=3;refreshHold(G.me);0`); press(6, 1); step(10); ok('flare gun: aims', E('!!G.me.aim&&!!G.me.fh')); press(7, 1); press(7, 0); step(4); ok('and fires, whatever else you carry', E('G.me.pk.fg') == 2);
E(`{const e=G.me;e.tool=null;e.fh={k:'flaregun'};e.pk.fg=3;e.cd=0;e.anim=null;refreshHold(e)}0`); press(6, 0); step(5); E('G.me.cd=0;G.me.anim=null;0'); press(7, 1); press(7, 0); step(20); ok('and with nothing else', E('G.me.pk.fg') == 2, E('JSON.stringify([G.me.pk.fg,G.me.cd,G.me.state,IN.uk,G.me.anim,G.me.fh])'));
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
