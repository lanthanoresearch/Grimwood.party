// Aiming a shotgun (owner message 389: "Aiming with shotgun is broken too"), with the real buttons, in Node, no drawing:
// - the picture narrows while you aim and widens again, in your own view as in the one from behind, and whichever you change to;
// - in your own view the barrels are under the dot and point where it is; from outside the butt is at the shoulder;
// - the second hand is on the fore-end, not beside the first one at the trigger;
// - Aim held on an empty gun when shells come brings it up, and letting go does not throw it;
// - the shot that empties it kicks with the gun up, then it comes down; the shots land where the dot is at 3, 10 and 25 m;
// - online: the host, the player and somebody looking on agree about all that.      node scripts/test-shotgun-aim.mjs [v]
import {bootNode} from './lib-node-game.mjs';
const V = process.argv.includes('v'); let fails = 0;
const ok = (c, t, x = '') => { if (!c) fails++; if (!c || V) console.log((c ? 'ok   ' : 'FAIL ') + t, x) };
const g = await bootNode({role: 'h', seed: 7}), J = s => JSON.parse(g.ev(`JSON.stringify(${s})`));
g.ev(`canvas.clientWidth=1280;canvas.clientHeight=720;for(const o of G.ents)if(o!==G.me){o.ai=null;o.pos=[o.pos[0]+160,0,o.pos[2]+160]}
/* an open strip to shoot along */{let bs=1e9;const m=G.me;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*6,z=m.pos[2]+(floor(i/30)-15)*6;if(waterAt(x,z)!=null||structAt(x,z))continue;let c=0;for(let q=0;q<28;q+=2){treesNear(x,z+q,t=>{if(abs(t.x-x)<2.5&&t.z>z-2&&t.z<z+28)c+=4});c+=abs(terrainH(x,z+q)-terrainH(x,z))+(q&&propHit([x,terrainH(x,z+q)+1,z+q],1)?5:0)}if(c<bs){bs=c;window.__O=[x,z]}}}
window.step=(n=1)=>{let s=0;for(let i=0;i<n;i++){T0+=1/30;bindTick(1/30);logic(1/30);const [c,D]=camFor(G.me,1/30);CAMV.pos=c;CAMV.D=D;s+=G.me.aim?1:0}return s};
window.set=(fp,lt,st=0)=>{S.fp=!!fp;const m=G.me;letGoAll();BH.clear();IN.e={};INM.rmb=0;INM.aim=0;IN.st=st;setState(m,'ok');m.pos=[__O[0],terrainH(...__O),__O[1]];m.vel=[0,0,0];m.anim=m.act=m.use=null;m.cd=m.aq=m.aimT=0;m.lt=lt?{id:G.nid++,k:lt,fuel:300,lit:1}:null;m.back=null;m.tool={id:G.nid++,k:'shotgun',ammo:2};refreshHold(m);IN.yaw=0;IN.pitch=0;step(30)};
window.__look=()=>{const e=G.me,W=e.rig.w,D=CAMV.D,b=norm(W.grR),R=norm(cross(D,[0,1,0])),U=cross(R,D),q=dirQM(b),m=sub(madd(add(W.haR,m3v(q,[0,.055,0])),b,.80),CAMV.pos)/* the bead */,z=dot(m,D);
 return {ai:CAMV.ai||0,ang:acos(clamp(dot(b,D),-1,1))*57.3,x:dot(m,R)/z,y:dot(m,U)/z,hands:dist(W.haR,W.haL),butt:dist(madd(add(W.haR,m3v(q,[0,-.03,0])),b,-.27),W.shR),aim:!!e.aim}};0`);
const aimOn = `bindTok('kb','M2',1);step(40);`, aimOff = `bindTok('kb','M2',0);step(40);`, f = (o, ...k) => k.map(q => q + ' ' + (+o[q]).toFixed(2)).join(', ');
for (const [n, fp] of [['your own view', 1], ['from behind', 0]]) {
  g.ev(`set(${fp});0`); const a = J('__look()'); g.ev(aimOn + '0'); const b = J('__look()'); g.ev(aimOff + '0'); const c = J('__look()');
  ok(a.ai < .05 && b.ai > .9 && c.ai < .05, `${n}: the picture narrows as you aim and widens again`, [a, b, c].map(q => q.ai.toFixed(2)).join(' '));
  ok(b.ang < 5, `${n}: the barrels point where you look`, f(b, 'ang'));
}
g.ev(`set(0);${aimOn}S.fp=true;${aimOff}0`); ok(J('CAMV.ai||0') < .05, 'to your own view while aiming, then letting go: nothing stays narrow', J('CAMV.ai||0').toFixed(2));
for (const [n, st, pitch] of [['standing', 0, 0], ['crouched', 1, 0], ['looking up', 0, .52], ['looking down', 0, -.52]]) for (const fp of [1, 0]) {
  g.ev(`set(${fp},'',${st});IN.pitch=${pitch};${aimOn}0`); const b = J('__look()'), w = `${fp ? 'your own view' : 'from behind'}, ${n}`;
  ok(b.aim && b.hands > (pitch > 0 ? .145/* (.15 to .19 over many spots: the arm is bent over your own face there) */ : .22) && b.hands < .33, `${w}: the second hand is on the fore-end`, f(b, 'hands'));
  if (fp) ok(Math.abs(b.x) < .06 && b.y < 0 && b.y > -.16, `${w}: the bead is right under the dot`, f(b, 'x', 'y')); else ok(b.butt < .20, `${w}: the butt is at the shoulder`, f(b, 'butt'));
}
g.ev(`set(1,'torch');${aimOn}0`); { const b = J('__look()'); ok(Math.abs(b.x) < .06 && b.y < 0 && b.y > -.16, 'with a torch in the other hand: the bead is right under the dot', f(b, 'x', 'y')) }
/* two shots, held on the sights all the while */
for (const fp of [1, 0]) {
  g.ev(`set(${fp});${aimOn}0`); const shot = () => g.ev(`bindTok('kb','M0',1);step(2);bindTok('kb','M0',0);window.__n=0;for(let i=0;i<60&&G.me.tool.ammo>window.__a;i++)step(1);__n=step(12);__n`);
  g.ev('window.__a=1;0'); const a = shot(); ok(a == 12 && J('G.me.tool.ammo') == 1, 'the first shot: it stays up', a); g.ev('step(40);window.__a=0;0');
  const b = shot(); ok(b == 12 && J('G.me.tool.ammo') == 0, 'the shot that empties it kicks with the gun up', b + ' of 12 frames');
  g.ev('step(30);0'); ok(!J('!!G.me.aim'), 'and then it comes down'); g.ev(`G.me.tool.ammo=2;step(20);0`); ok(J('!!G.me.aim'), 'loaded again with Aim still held: up again'); g.ev(aimOff + '0'); ok(!J('!!G.me.aim') && J('!!G.me.tool'), 'let go: down, and still yours');
}
/* empty, Aim held, and then shells come: up it comes, and letting go keeps it. Still empty, letting go throws it (owner message 252) */
for (const tap of [0, 1]) {
  g.ev(`ctlSet('aim','kb',${!!tap});set(0);G.me.tool.ammo=0;bindTok('kb','M2',1);step(15);IN.thT-=500;0`); const a = J('!!G.me.aim'); g.ev('G.me.tool.ammo=2;step(15);0'); const b = J('!!G.me.aim'); g.ev(`bindTok('kb','M2',0);step(30);0`);
  ok(!a && b && J('!!G.me.tool'), `${tap ? 'tapped' : 'held'} on an empty gun, then shells: it comes up and is not thrown away`, [a, b, J('!!G.me.tool')].join());
}
g.ev(`ctlSet('aim','kb',false);set(0);G.me.tool.ammo=0;bindTok('kb','M2',1);step(15);IN.thT-=500;bindTok('kb','M2',0);step(30);0`); ok(!J('!!G.me.tool'), 'still empty: letting go throws it, as before');
/* where the shots go */
for (const fp of [1, 0]) for (const d of [3, 10, 25]) {
  let hit = 0; for (let i = 0; i < 6; i++) hit += J(`(()=>{set(${fp});const m=monsters()[0],put=()=>{m.vel=[0,0,0];m.pos=[__O[0],terrainH(__O[0],__O[1]+${d}),__O[1]+${d}]};setState(m,'ok');m.life=m.maxLife=5000;m.anim=null;put();bindTok('kb','M2',1);for(let i=0;i<20;i++){const v=sub(add(m.pos,[0,1.7,0]),CAMV.pos);IN.yaw=atan2(v[0],v[2]);IN.pitch=atan2(v[1],hypot(v[0],v[2]));step(1);put()}
    const l=m.life;bindTok('kb','M0',1);step(1);bindTok('kb','M0',0);for(let i=0;i<8&&G.me.tool.ammo>1;i++)step(1);const r=m.life<l;m.pos=[__O[0]+300,0,__O[1]];return r?1:0})()`);
  ok(hit == 6, `${fp ? 'your own view' : 'from behind'}: the dot on it at ${d} m, it is hit`, hit + '/6');
}
ok(!g.errs.length, 'no errors', [...new Set(g.errs)].slice(0, 3).join('\n'));

/* online: three pages (as test-fights-net) */
let now = 1e6; const P = [];
async function page(name, k) {
  const g = await bootNode({role: 'h', seed: 5 + k, day: false, pre: "SET.mon=1;SET.mk='b';SET.wake=0"});
  g.ev(`{const d=document;globalThis.document=new Proxy(d,{get:(t,k)=>k=='hidden'?false:k=='visibilityState'?'visible':k=='hasFocus'?()=>true:d[k],set:()=>true})}globalThis.__TM=new Map();globalThis.__tn=1;globalThis.setTimeout=(f,ms=0)=>{__TM.set(__tn,[__NOW+ms,f]);return __tn++};globalThis.clearTimeout=n=>{__TM.delete(n)};globalThis.__NOW=${now};toMenu();globalThis.__out=[];performance.now=()=>globalThis.__NOW;Net.id='page${name}xxx';Net.kind='tabs';Net.tr=m=>{__out.push(JSON.stringify(m))};ME.name='${name}';ME.dev='${name}dev';0`);
  P.push(g); return g;
}
function post() { for (let n = 0; n < 6; n++) { let any = 0; for (const g of P) for (const m of g.ev(`(()=>{const o=__out;__out=[];return o})()`)) { any = 1; for (const h of P) if (h !== g) h.ev(`Net.rx(JSON.parse(${JSON.stringify(m)}));0`) } if (!any) break } }
const run = (n, each) => { while (n--) { now += 1000 / 30; for (const g of P) g.ev(`globalThis.__NOW=${now};for(const [n,[t,f]] of [...__TM])if(t<=__NOW){__TM.delete(n);f()}paused=false;G.howNext=0;T0+=1/30;if(G.phase=='cut')G.ct=CUTL;__aim();logic(1/30);0`); post(); each && each() } };
const A = await page('Ada', 0), B = await page('Bram', 1), C = await page('Cleo', 2);
A.ev(`Object.assign(SET,{mon:1,mk:'b',who:'pick',max:6,fill:false,late:true,len:20,mode:'night',wake:0});SET.opt={...SET.opt};hostGame(0);0`);
const code = A.ev('LB.code'); for (const g of [B, C]) { g.ev(`joinCode('${code}');0`); post() }
A.ev(`SET.cast=null;SET.pick=[LB.players[0].pid];startNight();0`); post(); run(30);
const id = B.ev('G.me.id'), me = `G.ents.find(e=>e.id==${id})`, bt = (t, d) => B.ev(`bindTok('kb','${t}',${d});0`), up = () => P.map(g => +g.ev(`${me}.aim?1:0`));
A.ev(`for(const o of G.ents)o.ai=null;{const e=${me};e.tool={id:G.nid++,k:'shotgun',ammo:2};e.lt=null;refreshHold(e);monsters()[0].pos=[e.pos[0]+60,0,e.pos[2]]}0`); B.ev(`IN.d={};IN.e={};IN.rmb=0;S.fp=false;DEV='kb';0`); run(40);
bt('M2', 1); run(40); ok(up().join() == '1,1,1', 'online: aiming, on every page', up().join());
for (const [i, g] of P.entries()) { const h = g.ev(`dist(${me}.rig.w.haR,${me}.rig.w.haL)`); ok(h > .22, `online, ${['the host', 'the player', 'the one looking on'][i]}: the second hand is on the fore-end`, h.toFixed(2)) }
for (const left of [1, 0]) {
  let n = [0, 0, 0], k = 0; bt('M0', 1); run(2); bt('M0', 0); for (let i = 0; i < 40 && A.ev(`${me}.tool.ammo`) > left; i++) run(1); run(12, () => { k++; up().forEach((v, i) => n[i] += v) });
  ok(A.ev(`${me}.tool.ammo`) == left && n.every(v => v >= k - 1), `online: ${left ? 'the first shot' : 'the shot that empties it'}: up on every page`, n.join() + ' of ' + k); run(40);
}
ok(up().join() == '0,0,0', 'online: empty, it comes down on every page', up().join());
A.ev(`${me}.tool.ammo=2;0`); run(30); bt('M2', 0); run(30); ok(up().join() == '0,0,0' && B.ev('!!G.me.tool'), 'online: let go, it is down on every page', up().join());
for (const g of P) ok(!g.errs.length && g.ev(`[...OOPS.keys()].join()`) == '', 'online: no errors', [...new Set(g.errs)].slice(0, 3).join('\n') + g.ev(`[...OOPS.keys()].join()`));
console.log(fails ? fails + ' FAILED' : 'shotgun aim ok'); process.exit(fails ? 1 : 0);
