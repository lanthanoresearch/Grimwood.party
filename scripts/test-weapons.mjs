// Every weapon, reality-checked by numbers (no drawing; fast):
// - Melee: each held thing (bare hands, stick, crowbar, pitchfork, axe, torch, flashlight, an empty shotgun or revolver)
//   swung at the creature placed ahead, left, right, above and below, near and at the end of the reach, in first and
//   third person with the real camera. The dot must say "hit" (aimPoint.who) and the blow must land (its life drops).
//   Aimed well away from it, nothing is hit.
// - Guns: the shotgun and revolver at several distances and heights: every pull with ammo fires (a 'shot' event), the
//   pellets land around the dot, the creature is hurt, an empty gun clicks dry.
// - Ammo: walking over a gun of the same kind takes its rounds; the prompt says "Take 2 shells".
// - Friendly fire: shotgun, axe, pitchfork, thrown rock at point blank on a teammate (flat ground, a slope, crawling,
//   down): they stay within plausible bounds (never launched into the sky or under the ground) and settle.
// - Live stats: start with the heaviest thing, drop it, run speed equals a fresh empty-handed person's.
// Runs in Node without a browser by default (browser=1: in headless Chromium instead).
// - Bare hands: punches alternate hands, do almost nothing to the creature, shove a teammate.
// - On the ground: jabs are weak and short, guns still fire crawling and knocked down, a torch is laid down lit.
// Usage: node scripts/test-weapons.mjs [only=melee,guns,reload,fp,ammo,ff,hands,ground,grip,stats,arsenal] [kinds=knife,spear] [verbose=1] [browser=1]
import {boot} from './lib-gp.mjs';
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', '').split(',').filter(Boolean), V = arg('verbose', '') == '1';
const want = s => !ONLY.length || ONLY.includes(s);
let fails = 0, oks = 0;
const check = (ok, msg) => { if (!ok || V) console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; else oks++ };

/* the machine is shared and short of memory: if the page is killed, boot a new one and carry on with the next case */
let g = null;
async function start() {
  if (g) try { await g.close() } catch (e) {}
  g = arg('browser', '') == '1' ? await boot({out: '.shots-gp/weapons-test', role: 'h', w: 480, h: 300}) : await bootNode({role: 'h'});
  await g.E(`window.__NOPOST=1;0`);

/* a flat open spot, everybody else far away and still */
  await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(i%20-10)*6,z=m.pos[2]+(floor(i/20)-10)*6;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<14)c++});const sl=abs(terrainH(x+6,z)-terrainH(x-6,z))+abs(terrainH(x,z+6)-terrainH(x,z-6));const s=c*3+sl*3+(propHit([x,terrainH(x,z)+1,z],9)?20:0)+(structAt(x,z)?50:0)+(typeof waterAt=='function'&&waterAt(x,z)?40:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+80+o.id*4,0,best[1]+80];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}
 /* collect what the sim emits */window.__ev=[];const f0=fxHook;fxHook=e=>{f0(e);if(e.type=='shot'||e.type=='hitm'||e.type=='snd'&&e.n=='click')__ev.push(e)};
 G.setup.opt=G.setup.opt||{};G.setup.opt.ff=true;return best})()`);
}
await start();
async function tc(name, fn) {
  for (let a = 0; a < 3; a++) {
    try { await fn(); return } catch (e) {
      if (!/crashed|closed|Target/.test(e.message)) throw e;
      console.log(`(the page was killed during ${name}; starting again)`); await new Promise(r => setTimeout(r, 20000)); await start();
    }
  }
  check(false, name + ': the page kept getting killed');
}
/* the real camera, without drawing (camFor then what draw() keeps of it) */
const CAM = `const [__c,__d]=camFor(G.me,1/30);CAMV.pos=__c;CAMV.D=__d;CAMV.hx=.9;CAMV.hy=.6;`;
/* pin the creature (and a person) where the test put them, every frame */
const PIN = `for(const o of G.ents)if(o.__pin){o.pos=[...o.__pin];o.vel=[0,0,0];o.ground=true}`;
const step = (n, dt = 1 / 30) => g.E(`for(let i=0;i<${n};i++){${PIN};${CAM};T0+=${dt};logic(${dt})}0`);
const place = (k, fp, extra = '') => g.E(`(()=>{const m=G.me;S.fp=${fp ? 1 : 0};setState(m,'ok');m.life=maxLife(m);m.en=100;m.tired=false;m.dz=0;m.anim=null;m.cd=0;m.use=null;m.act=null;m.vel=[0,0,0];m.wound=[0,0,0,0];m.limb=[1,1,1,1];m.brk=[0,0,0,0];
 m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;m.pitch=0;IN.yaw=0;IN.pitch=0;IN.d={};IN.e={};IN.rmb=0;IN.thw=0;IN.st=0;m.prone=m.crouch=false;INM.prone=0;INM.st=0;INM.taps=[];m.pr0=false;m.gdn=0;m.getup=0;m.gtf=null;m.sv=null;m.land=0;m.jp=0;m.bal=0;m.stum=0;m.ys=null;m.aq=0;FPV.lk=0;FPV.D=null;
 m.lt=null;m.tool=null;${k == 'torch' || k == 'flash' ? `m.lt={id:G.nid++,k:'${k}',fuel:300,lit:1}` : k && k != 'none' ? `m.tool={id:G.nid++,k:'${k.replace(/0$/, '')}'${k == 'shotgun' ? ',ammo:2' : k == 'revolver' ? ',ammo:6' : k == 'rifle' ? ',ammo:5' : k.endsWith('0') ? ',ammo:0,dry:1' : ''}}` : ''};refreshHold(m);${extra};return 0})()`);
/* the creature at a spot relative to me (right, up, ahead), standing still, full of life */
const monAt = (x, y, z) => g.E(`(()=>{const M=monsters()[0],m=G.me;M.ai=null;setState(M,'ok');M.anim=null;M.vic=null;M.life=M.maxLife;/* a limb an earlier blow broke (88-weapons LIMB_BREAK) changes how it stands: whole again for every case */if(M.limb)M.limb=M.limb.map(()=>1);if(M.brk)M.brk=M.brk.map(()=>0);M.dz=0;M.stag=0;M.pain=0;const p=[m.pos[0]+${x},0,m.pos[2]+${z}];p[1]=terrainH(p[0],p[2])+${y};M.__pin=p;M.pos=[...p];M.yaw=PI;M.look=PI;return 0})()`);
/* turn the view so the middle of the screen is on a world point (the camera moves as it turns, so a few passes) */
const AIM = (pt, off = 0, n = 6) => `for(let i=0;i<${n};i++){${PIN};${CAM};const t=${pt},v=sub(t,CAMV.pos);IN.yaw=atan2(v[0],v[2])+${off};IN.pitch=atan2(v[1],hypot(v[0],v[2]))}${CAM};`;
const aimAt = (pt, off = 0) => g.E(`(()=>{${AIM(pt, off)}return 0})()`);
/* n frames, keeping the view on a point as things move */
const follow = async (n, pt, off = 0) => { for (let i = 0; i < n; i += 3) await g.E(`(()=>{for(let f=0;f<${Math.min(3, n - i)};f++){${AIM(pt, off, 2)}T0+=1/30;logic(1/30)}return 0})()`) };
const monChe = `(()=>{const M=monsters()[0],W=M.rig.w;return W&&W.che?mix3(W.che,W.pel,.3):add(M.pos,[0,1.8,0])})()`;
/* from the ground you jab at what you can reach: its belly, with the creature standing over you (1.25 m). Its chest, 2.6 m
   from your eyes for one 1.6 m away, is out of a jab's reach (2.2 m): the dot only found something on the way when an
   idle arm swung across the line or the creature (its build is random) was a big one, so the old check passed or failed
   by chance */
const monBelly = `(()=>{const M=monsters()[0],W=M.rig.w;return W&&W.che?mix3(W.che,W.pel,.85):add(M.pos,[0,1.4,0])})()`;

if (want('melee')) {
  const K = ['none', 'stick', 'bar', 'fork', 'axe', 'torch', 'flash', 'shotgun0', 'revolver0', 'rock', 'knife', 'hatchet', 'machete', 'spear', 'bat', 'shovel', 'sledge', 'pan'].filter(k => !arg('kinds', '') || arg('kinds', '').split(',').includes(k));
  for (const fp of [1, 0]) for (const k of K) {
    const R = await g.E(`WPN['${k.replace(/0$/, '')}'].r`);
    /* where the creature stands: [right, up, ahead]; its surface is ~.6 m in front of its middle */
    const spots = [['ahead', 0, 0, R * .55 + .5], ['far', 0, 0, R + .35], ['left', -1.1, 0, R * .5 + .4], ['right', 1.1, 0, R * .5 + .4], ['above', 0, 1.1, R * .5 + .5], ['below', 0, -.7, R * .5 + .5]];
    for (const [tag, x, y, z] of spots) await tc(`melee ${k} ${tag}`, async () => {
      await place(k, fp); await monAt(x, y, z); await step(4);
      await aimAt(monChe); await step(1); await aimAt(monChe);
      const dot = await g.E(`(()=>{const a=aimPoint(G.me);return {who:a.who?(a.who.mon?'mon':'person'):null,t:a.t}})()`);
      const l0 = await g.E(`monsters()[0].life`);
      await g.E(`IN.e.atk=1;0`);
      await follow(45, monChe);
      const l1 = await g.E(`monsters()[0].life`);
      check(dot.who == 'mon' && l1 < l0, `${fp ? '1p' : '3p'} ${k} at the creature ${tag} (${z.toFixed(1)} m): dot ${dot.who || 'none'}, life ${l0.toFixed(0)} -> ${l1.toFixed(0)}`);
    });
    /* aimed well to the side of it: the blow must not land */
    await tc(`melee ${k} away`, async () => {
    await place(k, fp); await monAt(0, 0, R * .5 + .5); await step(4); await aimAt(monChe, 1.35);
    const l0 = await g.E(`monsters()[0].life`); await g.E(`IN.e.atk=1;0`);
    await follow(45, monChe, 1.35);
    const l1 = await g.E(`monsters()[0].life`);
    check(l1 == l0, `${fp ? '1p' : '3p'} ${k} aimed 77 degrees away: no hit (life ${l0.toFixed(0)} -> ${l1.toFixed(0)})`);
    });
  }
}

if (want('guns')) {
  for (const fp of [1, 0]) for (const k of ['shotgun', 'revolver', 'rifle']) for (const [d, y] of [[5, 0], [12, 0], [20, .6], [9, -.6]]) await tc(`gun ${k} ${d}`, async () => {
    await place(k, fp); await monAt(0, y, d); await step(4); await aimAt(monChe);
    await g.E(`__ev.length=0;IN.rmb=1;0`); await step(8); await aimAt(monChe);
    const dot = await g.E(`(()=>{const a=aimPoint(G.me);return {who:a.who?(a.who.mon?'mon':'person'):null,p:a.p,o:aimEye(G.me)}})()`);
    const l0 = await g.E(`monsters()[0].life`);
    await g.E(`IN.e.atk=1;0`);
    await follow(30, monChe);
    const r = await g.E(`(()=>{const s=__ev.filter(e=>e.type=='shot');return {shots:s.length,ends:s[0]&&s[0].e||[],ammo:G.me.tool.ammo}})()`);
    const l1 = await g.E(`monsters()[0].life`);
    /* where the pellets ended against the dot */
    /* measured as an angle from the eyes: a pellet that misses the body lands far behind it, but on the same line */
    const ang = (a, b) => { const u = a.map((q, i) => q - dot.o[i]), v = b.map((q, i) => q - dot.o[i]), lu = Math.hypot(...u), lv = Math.hypot(...v); return Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / lu / lv)) };
    const near = r.ends.filter(e => ang(e.slice(0, 3), dot.p) < (k == 'shotgun' ? .04 : .02)).length;
    check(r.shots == 1 && l1 < l0 && dot.who == 'mon' && near >= Math.ceil(r.ends.length * .6), `${fp ? '1p' : '3p'} ${k} at ${d} m (${y > 0 ? 'above' : y < 0 ? 'below' : 'level'}): shots ${r.shots}, dot ${dot.who}, ${near}/${r.ends.length} pellets by the dot, life ${l0.toFixed(0)} -> ${l1.toFixed(0)}, ammo left ${r.ammo}`);
    await g.E(`IN.rmb=0;0`);
  });
  /* every pull fires while it has ammo; then it clicks */
  for (const k of ['shotgun', 'revolver', 'rifle']) await tc(`pulls ${k}`, async () => {
    await place(k, 0); await monAt(0, 0, 60); await step(3);
    await g.E(`__ev.length=0;0`);
    const cap = k == 'shotgun' ? 2 : k == 'rifle' ? 5 : 6;
    for (let i = 0; i < cap + 1; i++) { await g.E(`IN.e.atk=1;0`); await step(k == 'shotgun' ? 130 : 50) }
    const r = await g.E(`(()=>({shots:__ev.filter(e=>e.type=='shot').length,clicks:__ev.filter(e=>e.type=='snd').length,ammo:G.me.tool.ammo}))()`);
    check(r.shots == cap && r.ammo == 0 && r.clicks >= 1, `${k}: ${cap + 1} pulls -> ${r.shots} shots, ammo ${r.ammo}, dry clicks ${r.clicks}`);
  });
}

if (want('reload')) {
  /* a shotgun with four shells: two shots, it comes down and is loaded (the act shows), two more shots */
  await tc('reload', async () => {
    await place('shotgun', 0, `m.tool.ammo=2;m.pk={med:0,rv:0,sg:2,tq:0}`); await monAt(0, 0, 60); await step(3);
    await g.E(`__ev.length=0;0`);
    let sawLoad = 0;
    for (let i = 0; i < 4; i++) { await g.E(`IN.e.atk=1;0`); for (let f = 0; f < 6; f++) { await step(20); if (await g.E(`!!(G.me.act&&G.me.act.k=='reload')`)) sawLoad++ } }
    const r = await g.E(`({shots:__ev.filter(e=>e.type=='shot').length,ammo:G.me.tool.ammo+spareOf(G.me,'shotgun')})`);
    check(r.shots == 4 && r.ammo == 0 && sawLoad > 0, `shotgun with 2 shells in and 2 in the pouch: ${r.shots} shots, loaded in between (${sawLoad} checks saw it loading), ammo ${r.ammo}`);
  });
  /* an empty gun: the first pull clicks, the next one swings it */
  await tc('dry', async () => {
    await place('shotgun', 0, `m.tool.ammo=0`); await monAt(0, 0, 1.9); await step(4); await aimAt(monChe);
    await g.E(`__ev.length=0;IN.e.atk=1;0`); await follow(30, monChe);
    const a = await g.E(`({clicks:__ev.filter(e=>e.type=='snd').length,life:monsters()[0].life})`);
    await g.E(`IN.e.atk=1;0`); await follow(45, monChe);
    const b = await g.E(`monsters()[0].life`);
    check(a.clicks == 1 && a.life == (await g.E('monsters()[0].maxLife')) && b < a.life, `empty shotgun: first pull a dry click (${a.clicks}), no hit; the next pull clubs it (life ${a.life.toFixed(0)} -> ${b.toFixed(0)})`);
  });
}

if (want('fp')) {
  /* first person: only where a head can look */
  const ang = `(()=>{const P=G.me.rig.w,f=norm(m3v(P.Rh,[0,0,1]));return acos(clamp(dot(f,CAMV.D),-1,1))*57.3})()`;
  const rel = `abs(wrapA(IN.yaw-G.me.yaw))*57.3`;
  await tc('fp', async () => {
    await place(null, 1); await monAt(0, 0, 90); await step(5);
    /* standing: a big turn of the mouse; the body comes round with it */
    await g.E(`look(-1500,0,.0021);0`); await step(1); const s0 = await g.E(rel); await step(30); const s1 = await g.E(rel);
    check(s1 < 5, `standing: turning 180 degrees, the body follows (look to body ${s0.toFixed(0)} -> ${s1.toFixed(0)} deg)`);
    /* prone: the head turns only so far, the body drags itself round after it */
    await place(null, 1, `IN.st=2`); await step(30); await g.E(`look(-1500,0,.0021);0`); await step(1);
    const p0 = await g.E(rel), pp = await g.E(`(look(0,-900,.0021),0)`); await step(1); const pu = await g.E(`IN.pitch*57.3`);
    await step(60); const p1 = await g.E(`G.me.yaw`);
    check(p0 <= 67 && pu <= 30, `prone: looking behind stops ${p0.toFixed(0)} deg from the body, up stops at ${pu.toFixed(0)} deg`);
    /* crawling */
    await place(null, 1, `setState(m,'crawl')`); await step(10); await g.E(`look(-1500,0,.0021);0`); await step(1);
    const c0 = await g.E(rel); check(c0 <= 67, `crawling: looking behind stops ${c0.toFixed(0)} deg from the body`);
    /* knocked down: the view is the head's, a little free look */
    await place(null, 1, `fall(m,'trip')`); await step(45); await g.E(`look(-1500,400,.0021);0`); await step(3);
    const d0 = await g.E(`acos(clamp(dot(FPV.F,CAMV.D),-1,1))*57.3`), d1 = await g.E(ang); check(d0 <= 34 && d1 < 45, `down: trying to look behind, the view stays ${d0.toFixed(0)} deg from where the head faces (${d1.toFixed(0)} from this frame's head)`);
    /* in the creature's fist */
    await place(null, 1, `const M=monsters()[0];M.ai=null;M.__pin=null;M.pos=[m.pos[0],m.pos[1],m.pos[2]+1.4];M.yaw=PI;setState(M,'ok');M.vic=m.id;m.by=M.id;M.kv=1;M.fatal=false;setState(M,'kill');M.anim={n:'kill',t:0,len:3.7,sp:1};M.vel=[0,0,0];setState(m,'held');m.deadDir=-1;M.kp=[...m.pos]`);
    /* shaken in a fist the head whips about; the view rides the head a few frames behind (89-first-person), so it is
       measured against that steadied head, and the trying to look behind must not get past the eyes' reach */
    const angS = `acos(clamp(dot(FPV.F,CAMV.D),-1,1))*57.3`;
    let worst = 0, inst = 0; for (let i = 0; i < 30; i++) { if (i == 4) await g.E(`look(-1500,0,.0021);0`); await g.E(`(()=>{${CAM};T0+=1/30;logic(1/30);return 0})()`); worst = Math.max(worst, await g.E(angS)); inst = Math.max(inst, await g.E(ang)) }
    check(worst <= 34, `held: the view stays within ${worst.toFixed(0)} deg of the (steadied) head (of the raw whipping head: ${inst.toFixed(0)})`);
    await g.E(`(()=>{const M=monsters()[0];setState(M,'ok');M.anim=null;M.vic=null;setState(G.me,'ok');G.me.by=null;return 0})()`);
  });
}

if (want('ammo')) {
  for (const k of ['shotgun', 'revolver', 'rifle']) await tc(`ammo ${k}`, async () => {
    await place(k, 0, `m.tool.ammo=1`);
    const n = k == 'shotgun' ? 2 : k == 'rifle' ? 5 : 6;
    const s = await g.E(`(()=>{const m=G.me,it={id:G.nid++,k:'${k}',ammo:${n},p:madd(m.pos,[0,0,1],.5),v:[0,0,0]};it.p[1]=terrainH(it.p[0],it.p[2])+.05;G.items.push(it);itemDirty(it);window.__it=it;const x=interact(m);return x&&x.s})()`);
    check(s == `Take ${n} ${k == 'shotgun' ? 'shells' : k == 'rifle' ? 'cartridges' : 'rounds'}`, `${k}: the prompt over another one reads "${s}"`);
    await g.E(`(()=>{const m=G.me;m.pos=[...__it.p];m.pos[1]=terrainH(m.pos[0],m.pos[2]);return 0})()`); await step(2);
    const r = await g.E(`({mine:G.me.tool.ammo+spareOf(G.me,'${k}'),gun:G.me.tool.ammo,its:__it.ammo,still:G.items.includes(__it)})`);
    check(r.mine == 1 + n && r.gun == n && r.its == 0 && r.still, `${k}: walking over it takes its ${n} (gun full: ${r.gun}, ${r.mine} in all, it has ${r.its}, it stays on the ground ${r.still})`);
    await g.E(`G.items=G.items.filter(x=>x!==__it);0`);
  });
}

if (want('ff')) {
  /* a teammate in front of me; every way to hurt them at point blank, on several footings: they stay in the world */
  const H = `hunters().find(h=>h!==G.me)`;
  const mate = (where) => g.E(`(()=>{const m=G.me,h=${H};h.ai=null;h.__pin=null;setState(h,'ok');h.frozen=0;h.deadT=0;h.gore=null;h.rig=new Rig(false);h.life=maxLife(h);h.limb=[1,1,1,1];h.brk=[0,0,0,0];h.wound=[0,0,0,0];h.dz=0;h.fl=0;h.kst=0;h.headless=0;h.torn=null;h.vel=[0,0,0];h.pos=[m.pos[0],0,m.pos[2]+1.3];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=PI;h.rig.first=1;
    ${where == 'crawl' ? `setState(h,'crawl');` : where == 'down' ? `setState(h,'down');` : ''}return 0})()`);
  const spots = [['flat', ''], ['slope', `(()=>{let b=null,bs=0;for(let i=0;i<300;i++){const x=__O[0]+(i%15-7)*7,z=__O[1]+(floor(i/15)-10)*7;const s=abs(terrainH(x+2,z)-terrainH(x-2,z))+abs(terrainH(x,z+2)-terrainH(x,z-2));if(s>bs&&s<3&&!structAt(x,z)){bs=s;b=[x,z]}}const m=G.me;m.pos=[b[0],0,b[1]];m.pos[1]=terrainH(b[0],b[1]);return 0})()`]];
  for (const [sp, mv] of spots) for (const st of ['ok', 'crawl', 'down']) for (const k of ['shotgun', 'axe', 'fork', 'rock']) await tc(`ff ${k} ${st} ${sp}`, async () => {
    await place(k, 0); if (mv) await g.E(mv); await mate(st); await step(3);
    await aimAt(`(()=>{const h=${H},W=h.rig.w;return W&&W.che?mix3(W.che,W.pel,.4):add(h.pos,[0,.9,0])})()`);
    await g.E(k == 'rock' ? `IN.e.thr=1;0` : `IN.e.atk=1;0`);
    /* 5 s of the aftermath, in the page: the highest any part gets over the ground, the fastest it moves, any NaN */
    /* the first second the player keeps the dot on them (aiming in moves the camera), then lets go */
    const tgt = `(()=>{const h=${H},W=h.rig.w;return W&&W.che?mix3(W.che,W.pel,.4):add(h.pos,[0,.9,0])})()`;
    const r = await g.E(`(()=>{const h=${H};let worst=0,maxV=0,nan=false;for(let i=0;i<150;i++){if(i<30){${AIM(tgt, 0, 2)}}${PIN};${CAM};T0+=1/30;logic(1/30);
      const W=h.rig.w,g=terrainH(h.pos[0],h.pos[2]);const ys=[h.pos[1],...(W&&W.pel?[W.pel[1],W.hea[1]]:[])];
      worst=max(worst,max(...ys)-g,(g-min(...ys))*3,hypot(h.pos[0]-G.me.pos[0],h.pos[2]-G.me.pos[2])/2);maxV=max(maxV,len(h.vel));nan=nan||[...h.pos,...h.vel].some(q=>!isFinite(q))}
      return {worst,maxV,nan}})()`);
    const {worst, maxV, nan} = r;
    const fin = await g.E(`(()=>{const h=${H};return {life:h.life,st:h.state,v:len(h.vel)}})()`);
    check(!nan && worst < 3.2 && maxV < 12 && fin.v < .8, `friendly ${k} on a teammate ${st} (${sp}): highest ${worst.toFixed(2)} m, top speed ${maxV.toFixed(1)} m/s, settled at ${fin.v.toFixed(2)} m/s, ${fin.st}, life ${fin.life.toFixed(0)}`);
  });
}

if (want('hands')) {
  /* bare hands: punches alternate hands in a quick combo, barely scratch the creature, and shove a person */
  await tc('hands', async () => {
    await place('none', 0); await monAt(0, 0, 1.4); await step(4); await aimAt(monChe);
    const l0 = await g.E(`monsters()[0].life`), hands = [];
    for (let i = 0; i < 3; i++) { await g.E(`IN.e.atk=1;0`); await follow(2, monChe); hands.push(await g.E(`G.me.anim?G.me.anim.w:-1`)); await follow(14, monChe) }
    const l1 = await g.E(`monsters()[0].life`), mx = await g.E(`monsters()[0].maxLife`);
    check(hands[0] != hands[1] && hands[1] != hands[2] && l1 < l0 && (l0 - l1) < mx * .03, `punches: hands ${hands.join(',')}, the creature ${l0.toFixed(0)} -> ${l1.toFixed(0)} (tiny)`);
  });
  for (const ff of [false, true]) await tc('shove ' + ff, async () => {
    await place('none', 0, `G.setup.opt.ff=${ff}`); await monAt(0, 0, 90);
    const H = `hunters().find(h=>h!==G.me)`;
    await g.E(`(()=>{const m=G.me,h=${H};h.ai=null;h.__pin=null;setState(h,'ok');h.frozen=0;h.deadT=0;h.gore=null;h.rig=new Rig(false);h.life=maxLife(h);h.dz=0;h.bal=0;h.vel=[0,0,0];h.pos=[m.pos[0],0,m.pos[2]+1.0];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=PI;h.rig.first=1;return 0})()`);
    await step(3);
    const tg = `(()=>{const h=${H},W=h.rig.w;return W&&W.che?[...W.che]:add(h.pos,[0,1.3,0])})()`;
    await aimAt(tg);
    const a = await g.E(`(()=>{const h=${H},A=aimPoint(G.me);return {z:h.pos[2],life:h.life,who:A.who?A.who.id:null,hid:h.id,t:A.t}})()`); if (V) console.log('  ', a);
    await g.E(`IN.e.atk=1;0`); await follow(20, tg);
    const b = await g.E(`(()=>{const h=${H};return {z:h.pos[2],life:h.life,bal:h.bal||0,dz:h.dz||0}})()`);
    check(b.z - a.z > .12 && (ff ? b.life < a.life : b.life == a.life), `shove a teammate (friendly fire ${ff ? 'on' : 'off'}): pushed ${(b.z - a.z).toFixed(2)} m, life ${a.life.toFixed(0)} -> ${b.life.toFixed(0)}`);
    await g.E(`G.setup.opt.ff=true;0`);
  });
}

if (want('ground')) {
  /* on the ground: long things jab weakly, an axe barely; guns still fire, slower and less steady; a torch is laid down */
  for (const k of ['fork', 'axe', 'stick', 'none']) await tc('ground ' + k, async () => {
    const dmg = async (setup, wait) => {
      const tg = setup ? monBelly : monChe;
      await place(k, 0, setup); await monAt(0, 0, k == 'fork' && !setup ? 1.6 : 1.25); await step(wait); await aimAt(tg); await step(1); await aimAt(tg);
      const dot = await g.E(`(()=>{const a=aimPoint(G.me);return a.who?1:0})()`);
      const l0 = await g.E(`monsters()[0].life`); await g.E(`IN.e.atk=1;0`); await follow(40, tg);
      const r = {d: l0 - await g.E(`monsters()[0].life`), dot, gnd: await g.E(`onGround(G.me)`)}; if (V) console.log('  ', k, setup || 'standing', r); return r;
    };
    let st = {d: 0}, cr = {d: 0};
    for (let i = 0; i < 4; i++) st.d += (await dmg('', 4)).d;
    let dots = 0; for (let i = 0; i < 4; i++) { const r = await dmg(`setState(m,'crawl')`, 10); cr.d += r.d; dots += r.dot }
    check(cr.d > 0 && cr.d < st.d * .62 && dots == 4, `${k}: from the ground (crawling) a jab lands (dot on it ${dots}/4) and does ${(cr.d / 4).toFixed(1)} against ${(st.d / 4).toFixed(1)} standing`);
  });
  for (const k of ['revolver', 'shotgun']) for (const how of ['crawl', 'down']) await tc(`ground ${k} ${how}`, async () => {
    await place(k, 0, how == 'crawl' ? `setState(m,'crawl')` : `fall(m,'trip')`); await monAt(0, 0, 7); await g.E(`(()=>{const m=G.me;/* a trip drops what you hold one time in four: give it back */if(!m.tool){m.tool={id:G.nid++,k:'${k}'};refreshHold(m)}m.tool.ammo=${k == 'shotgun' ? 2 : 6};return 0})()`);
    /* let the fall settle (down: the body comes to rest before the hands can do anything) */
    await step(how == 'down' ? 70 : 10);
    const ok = await g.E(`G.me.state`);
    await g.E(`G.me.yaw=0;0`); await aimAt(monChe);
    await g.E(`__ev.length=0;IN.e.atk=1;0`); await follow(40, monChe);
    const r = await g.E(`(()=>({shots:__ev.filter(e=>e.type=='shot').length,state:G.me.state,cd:G.me.cd}))()`);
    check(r.shots == 1, `${k} from the ground (${how}, ${ok}): it fires (${r.shots} shot)`);
  });
  await tc('ground torch', async () => {
    await place('torch', 0, `fall(m,'trip')`); await step(30);
    const r = await g.E(`(()=>{const it=G.items.filter(i=>i.k=='torch'&&dist(i.p,G.me.pos)<3);return {held:!!G.me.lt,n:it.length,lit:it.some(i=>i.lit)}})()`);
    check(!r.held && r.n >= 1 && r.lit, `knocked down with a torch: laid beside you (${r.n}), still burning ${r.lit}`);
  });
}

if (want('grip')) {
  /* held the right way: through a swing, the axe's edge (and a crowbar's hook) faces the way the head of it travels,
     and at the strike the head of each tool is out along the aim (level, down at the ground, up), not off to the side */
  for (const k of ['axe', 'bar', 'fork', 'stick']) for (const [tag, pitch] of [['level', 0], ['down', -.45], ['up', .5]]) await tc(`grip ${k} ${tag}`, async () => {
    await place(k, 0); await monAt(0, 0, 90); await g.E(`IN.pitch=${pitch};0`); await step(12);
    await g.E(`IN.e.atk=1;0`);
    const r = await g.E(`(()=>{const m=G.me,L=${k == 'fork' ? 1.0 : .52},T=swingT('${k}');let lead=0,n=0,gap=9,prev=null;const D=aimDirOf(m),o=aimEye(m);
      for(let i=0;i<96;i++){${PIN};${CAM};T0+=1/120;logic(1/120);const a=m.anim,W=m.rig.w,s=m.hold[1]&&m.hold[1].r=='tool'?'R':'L',H=W['ha'+s],g=W['gr'+s],eg=W['eg'+s];if(!H||!g||!a)continue;
        /* the strike itself (not the wind-up, when the back of it goes first) */
        const tip=madd(H,g,L),on=a.t>=T[1]&&a.t<=T[2]+.06;if(prev&&on){const v=sub(tip,prev),sp=len(v);if(sp>.008&&eg){n++;if(dot(norm(v),eg)>.3)lead++}}prev=tip;
        /* how close the head comes to the line from the eyes along the aim */
        if(on){const w=sub(tip,o),t=dot(w,D);if(t>0)gap=min(gap,len(sub(w,mul(D,t))))}}
      return {lead,n,gap}})()`);
    const edgeOk = k == 'fork' || k == 'stick' || r.n == 0 || r.lead >= r.n * .6;
    check(edgeOk && r.gap < .35, `${k} swung ${tag}: the edge leads in ${r.lead}/${r.n} striking frames, the head passes ${r.gap.toFixed(2)} m from the aim line`);
  });
}

if (want('stats')) {
  /* live stats: what you carry now, not what you started with */
  const speed = async (k) => {
    await place(k, 0); await monAt(0, 0, 90); await g.E(`IN.d.fwd=1;IN.d.run=1;0`); await step(40);
    const p0 = await g.E(`[...G.me.pos]`); await step(30); const p1 = await g.E(`[...G.me.pos]`);
    await g.E(`IN.d={};0`);
    return Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  };
  await tc('stats', async () => {
  const s0 = await speed('none'), sA = await speed('shotgun');
  await place('shotgun', 0); await g.E(`dropItem(G.me,'tool');refreshHold(G.me);IN.d.fwd=1;IN.d.run=1;0`); await step(40);
  const p0 = await g.E(`[...G.me.pos]`); await step(30); const p1 = await g.E(`[...G.me.pos]`); await g.E(`IN.d={};0`);
  const sD = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  check(sA < s0 && Math.abs(sD - s0) < .05 * s0, `run speed: empty ${s0.toFixed(2)}, with a shotgun ${sA.toFixed(2)}, after dropping it ${sD.toFixed(2)} m/s`);
  });
}
if (want('arsenal')) {
  /* every held thing: the main button swings it (the Use icon never turns into a throw), the secondary throws it, and
     what is thrown flies true and hurts the creature; the new things are found in the woods */
  await tc('arsenal kinds', async () => {
    const r = await g.E(`(()=>{const out={};for(const k in ARSENAL)out[k]=ITEMS.filter(i=>i.k==k).length;return out})()`);
    for (const k in r) check(r[k] > 0, `${k}: ${r[k]} in the woods`);
  });
  for (const k of ['rock', 'stick', 'axe', 'fork', 'knife', 'hatchet', 'machete', 'spear', 'bat', 'shovel', 'sledge', 'pan']) await tc(`throw ${k}`, async () => {
    await place(k, 0); await monAt(0, 0, 7); await step(4); await aimAt(monChe);
    const kind = await g.E(`useKind(G.me)`);
    check(kind == 'hit', `${k}: the main button swings it (Use is "${kind}")`);
    const l0 = await g.E(`monsters()[0].life`);
    await g.E(`IN.rmb=1;throwAimDown();0`); await follow(12, monChe);
    await g.E(`IN.rmb=0;throwAimUp();0`); await follow(70, monChe);
    const r = await g.E(`({life:monsters()[0].life,held:!!G.me.tool})`);
    check(!r.held && r.life < l0, `${k}: thrown with the secondary button at the creature 7 m away (life ${l0.toFixed(0)} -> ${r.life.toFixed(0)})`);
  });
  /* a lit torch, nothing else in your hands: the secondary throws it too, and it lands still burning */
  await tc('throw torch', async () => {
    await place('torch', 0); await monAt(30, 0, 30); await step(4); await g.E(`IN.pitch=.2;0`);
    await g.E(`IN.rmb=1;throwAimDown();0`); await step(10); await g.E(`IN.rmb=0;throwAimUp();0`); await step(120);
    const r = await g.E(`(()=>{const it=G.items.filter(i=>i.k=='torch'&&!i.fly&&dist(i.p,G.me.pos)>3&&dist(i.p,G.me.pos)<25);return {held:!!G.me.lt,n:it.length,lit:it.some(i=>i.lit),d:it.length?dist(it[0].p,G.me.pos):0}})()`);
    check(!r.held && r.n == 1 && r.lit, `a lit torch thrown with the secondary button: it landed ${r.d.toFixed(1)} m away, still burning ${r.lit}`);
  });
}
await g.close();
console.log(fails ? `${fails} FAILED (${oks} ok)` : `weapons ok (${oks} checks)`);
if (fails) process.exitCode = 1;
