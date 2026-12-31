// The Skinwalker played through in the browser, picture by picture (docs/work/skinwalker.md): it walks up as a person, changes, strikes,
// kills, is shot, changes back, hits as a person, and dies as itself, as a person and in the middle of the change. Played with the game's
// own keys; each moment from its player's view (own) or from beside it. from=victim: somebody else plays it, and the page is the one it hunts.
// Usage: node scripts/shots-skin-play.mjs [out=dir] [from=victim] [only=sneak,strike,shot,person,dead0,dead1,deadm,deadb,port] [q=low] [seed=5]   (after node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = arg('out', '.shots-skin-play'), only = arg('only', 'sneak,strike,shot,person,dead0,dead1,deadm,deadb').split(','), P = k => only.includes(k), V = arg('from', '') == 'victim';
/* a second one, asleep on its feet far off: the night goes on when the first is dead */
const g = await boot({out, role: V ? 'h' : 'm', w: 960, h: 540, day: false, quality: arg('q', 'low'), seed: +arg('seed', 5), pre: "SET.mk='s';SET.max=6;SET.mon=2;SET.wake=0;SET.opt={...SET.opt,dark:0,wx:1}"});
g.p.on('crash', () => { console.log('the page crashed'); process.exit(3) });
const E = g.E, J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
await E(`globalThis.__m=monsters().find(m=>m===G.me)||monsters()[0];for(const e of G.ents)if(e!==G.me){e.ai=null;e.own='x'+e.id}__m.own=__m===G.me?__m.own:'x'+__m.id;coach.on=0;$('tip').hidden=true;SKT.t={a:1e9,c:1e9,p:1e9};0`);
await E(`globalThis.__free=(x,z)=>{let f=1;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<1.8)f=0});return f};globalThis.__flat=(x0,z0)=>{let b=null,bs=1e9;for(let r=0;r<420;r+=9)for(let a=0;a<18;a++){const x=x0+sin(a*.35+r)*r,z=z0+cos(a*.35+r)*r;let c=r*.004;const y=terrainH(x,z);for(let q=-9;q<22&&c<bs;q+=3)for(let w=-8;w<9;w+=4){if(worldAvoid(x+w,z+q)||waterAt(x+w,z+q)!=null)c+=9;c+=abs(terrainH(x+w,z+q)-y)*(abs(w)<5?1:.5)+(__free(x+w,z+q)?0:1.2)+(propHit([x+w,terrainH(x+w,z+q)+.5,z+q],1)?1:0)}if(c<bs){bs=c;b=[x,z]}}return b};
 globalThis.__b=__flat(__m.pos[0],__m.pos[2]);globalThis.__v=__m===G.me?hunters()[0]:G.me;globalThis.__o=hunters().find(h=>h!==__v);globalThis.__I={};
 globalThis.__put=(e,dx,dz,yaw)=>{setState(e,'ok');e.pos=[__b[0]+dx,terrainH(__b[0]+dx,__b[1]+dz),__b[1]+dz];e.vel=[0,0,0];e.wv=[0,0];e.yaw=e.look=yaw;e.anim=null;e.ground=true;e.cd=0;if(e===G.me)IN.yaw=yaw;return e};
 for(const e of G.ents)if(e!==__m&&e!==__v){e.pos=[__b[0]+250+G.ents.indexOf(e)*5,0,__b[1]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}
 globalThis.__me=(f,dz)=>{const m=__put(__m,0,dz,0);Object.assign(m,{form:f,fm:f,fcN:0,fcH:0,pain:0,stag:0,stagV:0,life:m.maxLife,gore:0,deadT:0,noDown:0,tool:null,blood:0,slow:0,cd:0,st:0});if(m.rig)m.rig.rag=null;skinClean(m);if(f)m.dis=skinLook();IN.d={};globalThis.__I={};IN.pitch=-.06;return m};
 globalThis.__vic=dz=>{const h=__put(__v,.5,dz,PI);Object.assign(h,{life:100,wound:[0,0,0,0],limb:[1,1,1,1],brk:[0,0,0,0],cut:[0,0,0,0],kst:null,by:null,gore:0,deadT:0,headless:0,torn:0});return h};0`);
for (let i = 0; i < 120 && !await E(`+(MS.skin==2)`); i++) { await g.tick(1); await new Promise(r => setTimeout(r, 200)) }
let night = 0;
const own = async (n, k = 2) => { await E(`CAMV.force=null;0`); if (V) { await E(`(()=>{const h=__v,d=sub(__m.pos,h.pos);IN.yaw=atan2(d[0],d[2]);IN.pitch=-.08;CAMV.y=null})();0`); k = 8 } await g.tick(k); await g.shot(n) };
/* from beside: yaw round it (0 in front of it), distance, height looked at */
const outs = async (n, yaw = 1.9, d = 5.5, y = 1.2, who = '__m') => { if (V && !/-own$|victim/.test(n)) await g.camAt(`(()=>{const p=add(${who}.pos,[0,${y},0]),q=${yaw};for(const k of [0,1]){const c=[p[0]+sin(q)*${d},0,p[2]+cos(q)*${d}];if(terrainH(c[0],c[2])+.6>p[1]+.12*${d})p[1]=terrainH(c[0],c[2])+.6}return p})()`, yaw, d, .55, -.12); else await g.camAt(`add(${who}.pos,[0,${y},0])`, yaw, d, .55, -.12); await g.tick(1, 1 / 60); await g.shot(n); await E(`CAMV.force=null;0`) };
const key = s => E(V ? `__I.${s}=1;0` : `IN.e.${s}=1;0`), hold = s => E(V ? `{const k=${s};if('fwd' in k){__I.mz=__I.fw=k.fwd}if('grab' in k)__I.gh=k.grab}0` : `Object.assign(IN.d,${s});0`);
/* the page's own keys are read where its camera looks */
const step = n => E(V ? `for(let i=0;i<${n};i++){T0+=1/30;G.rin={};for(const o of G.ents)if(o!==G.me)G.rin[o.id]={...IDLE,yaw:o.look||0};G.rin[__m.id]={...IDLE,...__I,yaw:0,pitch:-.05};for(const k of ['atk','q','grab'])__I[k]=0;logic(1/30)}0` : `for(let i=0;i<${n};i++){__aim();T0+=1/30;logic(1/30)}0`);
const say = async (w, s) => console.log(w, JSON.stringify(await J(s)));
const st = `({t:+G.t.toFixed(1),st:__m.state,fm:+(__m.fm||0).toFixed(2),form:__m.form,life:round(__m.life),d:+dist2(__m.pos,__v.pos).toFixed(1),v:[__v.state,round(__v.life),__v.how],anim:__m.anim&&__m.anim.n})`;
if (P('sneak')) {
  await E(`__me(1,0);__vic(20);0`); await own('sneak-20', 6); await outs('sneak-20-victim', 0, 20, 1.3); await hold('{fwd:1}');
  for (let i = 0; i < 90 && await E(`dist2(__m.pos,__v.pos)`) > 8; i++) await step(5);
  await own('sneak-8'); await hold('{fwd:0}'); await outs('sneak-8-side', 2.2, 5, 1.1); await key('q'); await step(1); await say('change starts', st);
  await step(18); await own('change-a'); await outs('change-a-out', .7, 5.5, 1.2); await step(18); await outs('change-b-out', .7, 5.5, 1.2); await step(14); await outs('change-c-out', .7, 6, 1.4); await step(14); await own('change-d'); await step(16); await say('change over', st); await outs('beast-up', .7, 7, 1.6);
}
if (P('strike')) {
  await E(`__me(0,0);__vic(3.2);0`); await step(6); await key('atk'); await step(5); await outs('claw-a', 1.6, 7, 1.4); await step(4); await outs('claw-b', 1.6, 7, 1.4); await own('claw-own', 1); await step(20); await say('after a blow', st);
  await E(`__me(0,0);__vic(3);0`); await step(4); await key('grab'); await hold('{grab:1}'); for (const n of [10, 14, 16]) { await step(n); await outs('grab-' + n, 1.6, 7, 1.6) } await say('grabbed', st); await own('grab-own', 1);
  await hold('{grab:0}'); for (let i = 0; i < 6 && !await E(`+(__m.state=='kill'||__v.state=='dead')`); i++) { await key('atk'); await step(8) } await say('kill', st); await step(20); await outs('kill-a', 1.6, 7, 1.6); await step(30); await outs('kill-b', 1.6, 7, 1.6); await step(60); await own('kill-own', 1); await say('killed', st);
}
if (P('shot')) {
  for (const f of [0, 1]) { await E(`__me(${f},0);__vic(9);__v.tool={id:G.nid++,k:'rifle',ammo:5};refreshHold(__v);0`); await step(5); for (let i = 0; i < 2; i++) { await E(`hurtMon(__m,70,__v,'rifle');FX.parts&&0;0`); await step(4); await outs(`shot-${f}-${i}`, .8, 6, 1.3); await step(12) } await say('shot as ' + f, st); await step(20); await outs(`shot-${f}-after`, .8, 6, 1.3); await own(`shot-${f}-own`, 1); await step(60); await say('  later', st) }
}
if (P('person')) {
  await E(`__me(1,0);__vic(1.25);0`); await step(4); await key('atk'); await step(6); await outs('fist-a', 1.7, 4, 1.2); await own('fist-own', 1); await step(12); await say('a fist', st);
  await E(`__me(1,0);__vic(1.4);__m.tool={id:G.nid++,k:'axe'};refreshHold(skinSelf(__m));0`); await step(8); await outs('axe-hold', .9, 4, 1.2); await key('atk'); await step(7); await outs('axe-a', 1.7, 4, 1.2); await step(12); await say('an axe', st); await own('axe-own', 1);
  await E(`__v.life=3;0`); await step(10); await key('atk'); await step(24); await say('killed as a person', st); await outs('axe-dead', 1.7, 5, .9);
}
for (const [k, f, fm] of [['dead0', 0, 0], ['dead1', 1, 1], ['deadm', 1, .42], ['deadb', 0, .6]]) if (P(k)) {
  await E(`__me(${f},0);__m.fm=${fm};if(${fm}&&!__m.dis)__m.dis=skinLook();__vic(9);0`); await step(3); await outs(k + '-0', .8, 6, 1.2); await E(`hurtMon(__m,5000,__v,'rifle');0`); await say(k, st);
  let t = 0; for (const n of [8, 18, 30, 40, 60]) { await step(n); t += n; await outs(`${k}-${t}`, .8, 6, .8) } await say('  ', st); await own(k + '-own', 2);
}
/* its picture on the pages about players and results, as itself and as a person */
if (P('port')) {
  await E(`(()=>{const d=document.createElement('div');d.id='zz';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#1a1d22;display:flex;gap:20px;align-items:center;justify-content:center';for(const [ap,f] of [[skinPort(0),'full'],[skinPort(0),'bust'],[skinPort(1),'full'],[skinPort(1),'bust']]){const c=portDraw(ap,{frame:f,w:200,h:300,dpr:1});if(c){const k=document.createElement('canvas');k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0);d.append(k)}}document.body.append(d)})();0`);
  await g.shot('portraits'); await E(`$('zz').remove();0`);
}
await g.close();
