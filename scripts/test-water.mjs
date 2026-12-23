// Bodies in water: numerical scenario tests (and, with shots=1, posed screenshots).
// Uses a fake straight river (WB.fake) on flat ground near the start, so the numbers do not depend on the
// match seed. With real=1 the same scenarios also run in this match's real rivers (waterInfo, 36-water-data): the
// test finds a spot of the right kind (slow shallow water, a ford, a rapid or chute, a deep pool, a medium current)
// and runs there: ra, rb, rc, rd, rh. real=only skips the fake river.
// The numbers run in Node without a browser (lib-node-sim: the same sim, rigs and ragdolls), with repeatable random
// numbers, so they are the same however busy the machine is; browser=1 runs them in the page, shots=1 also takes pictures.
// Usage: node scripts/test-water.mjs [only=a,b,...,ra,rb,...] [real=1|only] [world=CODE] [rand=N] [browser=1] [shots=1] [out=.shots-water]
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', '').split(',').filter(Boolean), SHOTS = arg('shots', '') == '1', REAL = arg('real', '0');
/* the numbers only need the sim and the rigs (both run in logic()); without shots=1 nothing is ever drawn,
   which keeps this fast and light enough for software GL on a busy machine */
async function bootLogic() {
  const {chromium} = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
  const p = await b.newPage({viewport: {width: 160, height: 100}}), errs = [];
  p.on('pageerror', e => { errs.push(e.message); console.error('pageerror: ' + e.message) });
  await p.addInitScript(() => { window.__T = 1; });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 120000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  /* (no sound: headless, the audio graph grows the page by gigabytes and gets it killed for memory) */
  await E(`audioInit=()=>{};Q=QUAL.low;SET.role='h';hostGame(1)`); await E(`$('bGo').click()`);
  for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;logic(.05)`);
  return {E, close: async () => { await b.close(); if (errs.length) process.exitCode = 1 }};
}
async function bootNode() {
  const {nodeSim} = await import('./lib-node-sim.mjs');
  const S = nodeSim({seed: arg('world', 'WTEST'), land: 1, rand: +arg('rand', '1')});
  S.ev(`logic=dt=>__frame(dt,window.__I);0`);
  return {E: async s => S.ev(s), close: async () => {}};
}
const g = SHOTS ? await (await import('./lib-gp.mjs')).boot({out: arg('out', '.shots-water'), w: 480, h: 320}) : arg('browser', '') == '1' ? await bootLogic() : await bootNode();
const E = g.E;
let fails = 0;
const check = (name, ok, info) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + '  ' + info); if (!ok) fails++ };
const want = k => (!ONLY.length || ONLY.includes(k)) && (k[0] == 'r' && k.length == 2 ? REAL != '0' : REAL != 'only');

/* everyone else out of the way and without a brain (moved off alone, the creature walked back and killed the person whose face
   was held under in "e" long before a minute was up); my input comes from window.__I */
/* the first-match "how to play" card pauses the game: close it */
await E(`if(typeof closeHow=='function'&&!$('how').hidden)closeHow(0);paused=false;0`);
await E(`window.__NOPOST=1;G.ents.forEach(e=>{if(e!==G.me){e.pos=[e.pos[0]+300,0,e.pos[2]+300];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai=null}});
 window.__I={mx:0,mz:0,run:0,stance:0};readInput=e=>({...IDLE,...window.__I,yaw:e.look,pitch:0});0`);
/* (place() puts the body back on its feet with nothing left over from the scenario before: a body that died or lay down
   in one keeps its lying and getting-up state otherwise, which put a held torch's hand under water in the next) */
/* a flat, open stretch of ground for the fake river */
/* (a second, looser pass when this match's map has no such open stretch: thinner tree margin, a little more slope) */
const site = JSON.parse(await E(`(()=>{let b=null;for(const[tm,sl]of[[.8,5],[.2,8]])for(let r=30;r<700&&!b;r+=10)for(let a=0;a<16&&!b;a++){const cx=cos(a/16*TAU)*r,cz=sin(a/16*TAU)*r;let lo=1e9,hi=-1e9,bad=0;for(let i=-6;i<=6;i+=1.5)for(let j=-16;j<=16;j+=1.5){const x=cx+i,z=cz+j,h=surf(x,z,999);lo=min(lo,h);hi=max(hi,h);if(waterAt(x,z)!=null||structAt(x,z))bad=1;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<t.r+tm)bad=1});}if(!bad&&hi-lo<sl)b=[cx,cz,lo]}return JSON.stringify(b)})()`));
console.log('site', site);
/* river(depth, speed, turb): flows along +x through the site, 16 m wide (z within +-8); the surface follows the ground so the depth is even */
const river = (d, spd, turb = 0, W = 8) => E(`(()=>{const[cx,cz]=${JSON.stringify(site)};WB.fake=(x,z)=>{if(abs(z-cz)>${W}||abs(x-cx)>40)return null;const b=terrainH(x,z);return{L:b+${d},b,d:${d},vx:${spd},vz:0,spd:${spd},turb:${turb},kind:'river'}};return 0})()`);
const place = (dx, dz, yaw = 0) => E(`(()=>{/* a fresh body (a death in the scenario before leaves wounds, gore and dropped things) */const o=G.me,ix=G.ents.indexOf(o);if(o.state=='dead'||o.gore){const n=mkHunter({id:o.id,own:o.own,name:o.name,ap:o.ap});refreshHold(n);G.ents[ix]=n;G.me=n}const e=G.me,[cx,cz]=${JSON.stringify(site)};e.pos=[cx+${dx},0,cz+${dz}];e.pos[1]=surf(e.pos[0],e.pos[2],99);e.vel=[0,0,0];e.wv=[0,0];e.yaw=e.look=${yaw};e.state='ok';e.ground=true;e.wsw=0;e.bal=0;e.dz=0;e.en=enMax(e);e.tired=false;e.life=maxLife(e);e.brth=null;for(const k of['wcar','wdk','wdu','wbob','wclb','drown','dT','uT','pant','wpl','frozen','deadT','wfast','lie','gp','go','gy','gf','gtr','gmk','gwait','gtry','gmash','getup','daze','stag','fallK','anim','how','deadAt'])delete e[k];e.under=0;e.rig=new Rig(false);e.hurtT=-99;IN.yaw=${yaw};return 0})()`);
const run = (sec, I = {}) => E(`window.__I=Object.assign({mx:0,mz:0,run:0,stance:0},${JSON.stringify(I)});for(let i=0;i<${Math.round(sec * 30)};i++){T0+=1/30;logic(1/30)}0`);
const me = k => E(`JSON.stringify(${k})`).then(JSON.parse);

if (want('a')) {  /* a slow pool: standing in it, the current barely nudges */
  await river(1.0, .2); await place(0, 0); await run(.5);
  const p0 = await me('G.me.pos'); await run(5); const p1 = await me('G.me.pos');
  const d = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
  check('a slow pool: drift < 0.3 m in 5 s', d < .3, `drift ${d.toFixed(3)} m, state ${await me('G.me.state')}`);
}
if (want('b')) {  /* a ford: run straight across, splashing, slower but still a run */
  await E('WB.fake=null'); await place(0, -14, 0); await run(1.5, {mz: 1, run: 1});
  const a0 = await me('G.me.pos'); await run(2, {mz: 1, run: 1}); const a1 = await me('G.me.pos');
  const land = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]) / 2;
  await river(.4, .8); await place(0, -11, 0); await run(1, {mz: 1, run: 1});
  const b0 = await me('G.me.pos'); await E('G.me.en=enMax(G.me)');
  let down = 0, t = 0, b1 = b0;
  for (; t < 12; t += .5) { await run(.5, {mz: 1, run: 1}); b1 = await me('G.me.pos'); if (await me('G.me.state') != 'ok') down = 1; if (b1[2] - b0[2] > 16) break }
  const across = b1[2] - b0[2], wv = Math.hypot(b1[0] - b0[0], across) / (t + .5);
  check('b ford 0.4 m at 0.8 m/s: run across, > 50% of land run', across > 16 && !down && wv > .5 * land && wv < .95 * land, `land ${land.toFixed(2)} m/s, ford ${wv.toFixed(2)} m/s (${(wv / land * 100).toFixed(0)}%), downstream drift ${(b1[0] - b0[0]).toFixed(2)} m, fell ${down}`);
}
if (want('c')) {  /* a chute: an idle person is taken off their feet and carried */
  await river(1.0, 3.5, .5); await place(0, 0); await run(.1);
  const p0 = await me('G.me.pos'); let fell = 0, p1;
  for (let i = 0; i < 6; i++) { await run(.5); if (await me('G.me.state') == 'down') fell = 1 }
  p1 = await me('G.me.pos');
  const d = p1[0] - p0[0];
  check('c chute 1 m at 3.5 m/s: dragged > 4 m in 3 s and falls', d > 4 && fell, `downstream ${d.toFixed(2)} m, fell ${fell}, state ${await me('G.me.state')}, under ${(await me('G.me.under')).toFixed(2)}`);
  if (SHOTS) { await g.camAt('add(G.me.rig.w.pel,[0,.3,0])', 'G.me.yaw+2.2', 4.2, .5, -.35); await g.tick(1, .001); await g.shot('c-swept') }
}
if (want('d')) {  /* a deep pool: swimming, and it is hard work */
  await river(2.3, 0); await place(0, -5, 0); await run(1, {mz: 1});
  const sw = await me('G.me.wsw'); const e0 = await me('G.me.en'); await run(6, {mz: .2}); const e1 = await me('G.me.en');
  check('d deep pool: swimming, stamina drains', sw == 1 && e1 < e0 - 8, `swim ${sw}, stamina ${e0.toFixed(0)} -> ${e1.toFixed(0)}, under ${(await me('G.me.under')).toFixed(2)}`);
  if (SHOTS) for (const [n, I] of [['d-swim', {mz: .2}], ['d-tread', {}]]) { await run(1.5, I); for (const [k, y] of [['side', 'G.me.yaw+1.6'], ['front', 'G.me.yaw+3']]) { await g.camAt('add(G.me.pos,[0,1.2,0])', y, 3.2, .5, -.25); await g.tick(1, .001); await g.shot(n + '-' + k) } }
}
if (want('e')) {  /* face under water: about a minute of breath, then drowning until the head comes up */
  await river(.5, 0); await place(0, 0); await run(1, {stance: 2});
  const u = await me('G.me.under'), l0 = await me('G.me.life');
  await run(58, {stance: 2}); const l1 = await me('G.me.life'), b1 = await me('G.me.brth');
  await run(4, {stance: 2}); const l2 = await me('G.me.life'), dr = await me('G.me.drown');
  await run(3, {stance: 0}); const l3 = await me('G.me.life'); await run(3, {stance: 0}); const l4 = await me('G.me.life');
  check('e face under: breath ~60 s, then drowning damage, head up stops it', u > .5 && l1 == l0 && l2 < l1 - 3 && dr == 1 && l4 >= l3 - .01 && (await me('G.me.state')) != 'dead',
    `under ${u.toFixed(2)}, life ${l0.toFixed(0)} @59s ${l1.toFixed(0)} (breath ${b1.toFixed(1)}) @63s ${l2.toFixed(1)} drowning ${dr}, up: ${l3.toFixed(1)} -> ${l4.toFixed(1)}, under ${(await me('G.me.under')).toFixed(2)}`);
}
if (want('f')) {  /* the dead sink to the bottom and lie down there: eight deaths, each falls its own way */
  await river(2.3, 0);
  const R = [];
  for (let n = 0; n < 8; n++) {
    /* (from treading water, swimming off, or knocked about; people of every height) */
    await place(0, 0, n * .8); await E(`G.me.ap={...G.me.ap,h:${(.88 + .24 * n / 7).toFixed(3)}};0`); await run(.5 + .2 * n, n % 2 ? {mx: Math.sin(n), mz: Math.cos(n)} : {});
    await E(`G.me.fallK=[${n % 3 - 1},${n % 4 ? 0 : .5},${n % 3 ? .8 : 0}];killH(G.me,'test');0`);
    const row = []; for (let i = 0; i < 5; i++) { await run(2); row.push(await me(`G.me.rig.w.pel[1]-terrainH(G.me.rig.w.pel[0],G.me.rig.w.pel[2])`)) }
    const r = await me(`[G.me.rig.w.pel[1],G.me.rig.w.che[1],terrainH(G.me.rig.w.pel[0],G.me.rig.w.pel[2]),WB.fake(G.me.pos[0],G.me.pos[2]).L]`);
    R.push([r[0] - r[2], r[1] - r[2], r[3] - r[2]]); console.log(`  f ${n}: pelvis above the bed every 2 s ${row.map(v => v.toFixed(2)).join(' ')} m, chest at the end ${(r[1] - r[2]).toFixed(2)} m`);
  }
  const hi = i => Math.max(...R.map(r => r[i]));
  check('f dead body sinks to the bed', hi(0) < .4 && hi(1) < .45, `${R.length} deaths: pelvis at most ${hi(0).toFixed(2)} m above bed, chest ${hi(1).toFixed(2)}, surface ${hi(2).toFixed(2)} above bed`);
  if (SHOTS) { await g.camAt('add(G.me.rig.w.pel,[0,.4,0])', '2.2', 3.5, .5, -.5); await g.tick(1, .001); await g.shot('f-sunk') }
}
if (want('g')) {  /* torches go out in the water: thrown in, and held by someone who goes under */
  await river(1.4, .3); await place(0, -10, 0); await run(.3);
  await E(`(()=>{const[cx,cz]=${JSON.stringify(site)};const it={id:G.nid++,k:'torch',lit:1,fuel:200,p:[cx,terrainH(cx,cz)+2.2,cz],d:[0,1,0],v:[0,-1,0],w:2};launchItem(it,-1);window.__it=it;return 0})()`);
  await run(3);
  const it = await me('[__it.lit,__it.wf||0,__it.p[1]-WB.fake(__it.p[0],__it.p[2]).L,__it.fly]');
  const x0 = await me('__it.p[0]'); await run(3); const x1 = await me('__it.p[0]');
  await river(2.3, 0); await place(0, 0); await run(2, {mz: .3}); await E(`(()=>{const e=G.me;e.lt={id:G.nid++,k:'torch',fuel:300,lit:1};e.tool=null;refreshHold(e);return 0})()`);
  await run(3, {mz: .3}); const held = await me('G.me.lt&&G.me.lt.lit');
  if (process.env.DBG) console.log('  g held', await E(`JSON.stringify({st:G.me.state,wsw:G.me.wsw,under:G.me.under,wdu:G.me.wdu,wdk:G.me.wdk,wbob:G.me.wbob,hold:G.me.hold,haL:G.me.rig.w.haL,haR:G.me.rig.w.haR,L:WB.fake(G.me.pos[0],G.me.pos[2]).L,rag:!!G.me.rig.rag,gore:G.me.gore,how:G.me.how,tired:G.me.tired,drown:G.me.drown})`));
  await E('G.me.wdk=3'); await run(2.5, {mz: .3}); const dunk = await me('G.me.lt&&G.me.lt.lit');
  check('g torch: thrown in goes out and floats off; held up while swimming, out when dunked', it[0] == 0 && it[1] == 1 && x1 > x0 + .3 && held == 1 && !dunk,
    `item lit ${it[0]} afloat ${it[1]} (y-L ${it[2].toFixed(3)}), drifted ${(x1 - x0).toFixed(2)} m; held while swimming lit ${held}, after dunk ${dunk}`);
  if (SHOTS) { await run(.5); await g.camAt('add(G.me.pos,[0,1.3,0])', 'G.me.yaw+2.4', 3, .5, -.2); await g.tick(1, .001); await g.shot('g-torch-swim') }
}
if (want('h')) {  /* the creature in a medium current: it leans into it and stays up */
  await E(`(()=>{const m=G.ents.find(e=>e.mon);window.__m=m;m.ai=null;return 0})()`);
  await river(1.0, 2.2, .3);
  await E(`(()=>{const m=__m,[cx,cz]=${JSON.stringify(site)};m.pos=[cx,0,cz];m.pos[1]=surf(cx,cz,99);m.vel=[0,0,0];m.state='ok';m.ground=true;m.rig=new Rig(true);return 0})()`);
  let down = 0; for (let i = 0; i < 10; i++) { await run(.5); if (await me('__m.state') != 'ok') down = 1 }
  const p = (await me('__m.wp')) || 0; console.log('  h', await E(`JSON.stringify([__m.state,__m.wL,__m.wd,__m.wsw,__m.pos])`));
  check('h creature in a medium current is not knocked down', !down, `pressure ${p.toFixed(2)}, state ${await me('__m.state')}`);
  if (SHOTS) { await g.camAt('add(__m.pos,[0,1.5,0])', '__m.yaw+2', 7, .5, -.2); await g.tick(1, .001); await g.shot('h-monster-current') }
}

/* ---------- the same in this match's real water ---------- */
if (REAL != '0') {
  await E('WB.fake=null;0');
  if (arg('world', '')) await E(`loadWorld(${JSON.stringify(arg('world', ''))},{land:1});G.ents.forEach(e=>{if(e!==G.me){e.pos=[e.pos[0]+300,0,e.pos[2]+300];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai=null}});0`);
  /* a spot in a river where cond(w) holds over a few metres around it (so the scenario stays in that kind of water) */
  const spot = cond => E(`(()=>{const ok=(x,z)=>{const w=waterInfo(x,z);return w&&w.kind=='river'&&(${cond})(w)};
    for(const R of RIVERS)for(let i=8;i<R.n-30;i++){if(rimDist(R.X[i],R.Z[i])>-40)continue;const nx=-R.TZ[i],nz=R.TX[i];
     for(let u=-R.WR[i]+1;u<=R.WL[i]-1;u+=.5){const x=R.X[i]+nx*u,z=R.Z[i]+nz*u;if(!ok(x,z)||!ok(x+R.TX[i]*2,z+R.TZ[i]*2)||!ok(x-R.TX[i]*2,z-R.TZ[i]*2)||!ok(x+nx,z+nz)||!ok(x-nx,z-nz))continue;
      const w=waterInfo(x,z);return JSON.stringify({x,z,i,ri:RIVERS.indexOf(R),u,d:+w.d.toFixed(2),spd:+w.spd.toFixed(2),vx:w.vx,vz:w.vz,turb:+w.turb.toFixed(2),t:(R.reaches.find(r=>r.s0<=i*RSTEP&&r.s1>i*RSTEP)||{}).t})}}return 'null'})()`).then(JSON.parse);
  const placeAt = (x, z, yaw = 0) => E(`(()=>{const e=G.me;e.pos=[${x},0,${z}];e.pos[1]=surf(e.pos[0],e.pos[2],99);e.vel=[0,0,0];e.wv=[0,0];e.yaw=e.look=${yaw};e.state='ok';e.ground=true;e.wsw=0;e.bal=0;e.dz=0;e.en=enMax(e);e.tired=false;e.life=maxLife(e);e.brth=null;for(const k of['wcar','wdk','wdu','wbob','wclb','drown','dT','uT','pant','wpl','frozen','deadT','wfast','lie','gp','go','gy','gf','gtr','gmk','gwait','gtry','gmash','getup','daze','stag','fallK','anim','how','deadAt'])delete e[k];e.under=0;e.rig=new Rig(false);e.hurtT=-99;IN.yaw=${yaw};return 0})()`);
  if (want('ra')) {
    const s = await spot('w=>w.d>.55&&w.d<1.1&&w.spd<.35');
    if (!s) check('ra real slow shallow water', false, 'no such water on this map');
    else { await placeAt(s.x, s.z); await run(.5); const p0 = await me('G.me.pos'); await run(5); const p1 = await me('G.me.pos'); const d = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
      check('ra real slow water: drift < 0.3 m in 5 s', d < .3, `${JSON.stringify(s)} drift ${d.toFixed(3)} m, state ${await me('G.me.state')}`) }
  }
  if (want('rb')) {
    /* a ford, crossed from the dry bank on one side to the dry bank on the other, at a run */
    const f = await E(`(()=>{for(const R of RIVERS)for(const r of R.reaches){if(r.t!='ford')continue;const i=Math.round((r.s0+r.s1)/2/RSTEP),nx=-R.TZ[i],nz=R.TX[i];
      return JSON.stringify({x:R.X[i]+nx*(R.WL[i]+2.5),z:R.Z[i]+nz*(R.WL[i]+2.5),yaw:Math.atan2(-nx,-nz),w:R.WL[i]+R.WR[i]+5,cx:R.X[i],cz:R.Z[i],nx,nz})}return 'null'})()`).then(JSON.parse);
    if (!f) check('rb real ford', false, 'no ford on this map');
    else {
      /* the land run on the bank first (along the river) */
      const by = Math.atan2(-f.nz, f.nx);
      const along = {mx: f.nz, mz: -f.nx, run: 1}, over = {mx: -f.nx, mz: -f.nz, run: 1};  /* (input moves are in world axes) */
      await placeAt(f.x, f.z, by); await run(1.5, along); const a0 = await me('G.me.pos'); await run(1.5, along); const a1 = await me('G.me.pos');
      const land = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]) / 1.5;
      await placeAt(f.x, f.z, f.yaw); await run(.3);
      const b0 = await me('G.me.pos'); let down = 0, t = 0, b1 = b0, maxd = 0;
      for (; t < 15; t += .5) { await run(.5, over); b1 = await me('G.me.pos'); if (await me('G.me.state') != 'ok') down = 1; maxd = Math.max(maxd, await me('(waterInfo(G.me.pos[0],G.me.pos[2])||{d:0}).d'));
        if (((b1[0] - f.cx) * f.nx + (b1[2] - f.cz) * f.nz) < -(f.w - 2.5 - (f.w - 5) / 2) + -2) break }
      const across = -((b1[0] - b0[0]) * f.nx + (b1[2] - b0[2]) * f.nz), v = across / (t + .5);
      check('rb real ford: run straight across, no fall, > 50% of the land run', across > f.w - 3 && !down && v > .5 * land,
        `width ${f.w.toFixed(1)} m, deepest ${maxd.toFixed(2)} m, across ${across.toFixed(1)} m in ${(t + .5).toFixed(1)} s: ${v.toFixed(2)} m/s vs land ${land.toFixed(2)} (${(v / land * 100).toFixed(0)}%), fell ${down}`);
    }
  }
  if (want('rc')) {
    const s = await spot('w=>w.spd>2.5&&w.d>.5&&w.d<1.4');
    if (!s) check('rc real rapid', false, 'no rapid or chute on this map');
    else { await placeAt(s.x, s.z); await run(.1); const p0 = await me('G.me.pos'); let fell = 0;
      for (let i = 0; i < 6; i++) { await run(.5); if (await me('G.me.state') == 'down') fell = 1 }
      const p1 = await me('G.me.pos'), d = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
      check('rc real rapid: an idle hunter is dragged > 4 m in 3 s and falls', d > 4 && fell, `${JSON.stringify(s)} carried ${d.toFixed(2)} m, fell ${fell}, state ${await me('G.me.state')}`) }
  }
  if (want('rd')) {
    const s = await spot('w=>w.d>1.9&&w.spd<.6');
    if (!s) check('rd real deep pool', false, 'no deep slow water on this map');
    else { await placeAt(s.x, s.z); await run(1, {mz: .2}); const sw = await me('G.me.wsw'), e0 = await me('G.me.en'); await run(6, {mz: .2}); const e1 = await me('G.me.en');
      check('rd real deep pool: swimming, stamina drains', sw == 1 && e1 < e0 - 8, `${JSON.stringify(s)} swim ${sw}, stamina ${e0.toFixed(0)} -> ${e1.toFixed(0)}`) }
  }
  if (want('rh')) {
    const s = await spot('w=>w.spd>1.4&&w.spd<2.4&&w.d>.6&&w.d<1.3');
    if (!s) check('rh real medium current', false, 'no medium current on this map');
    else {
      await E(`(()=>{const m=G.ents.find(e=>e.mon);window.__m=m;m.ai=null;m.pos=[${s.x},0,${s.z}];m.pos[1]=surf(m.pos[0],m.pos[2],99);m.vel=[0,0,0];m.state='ok';m.ground=true;m.rig=new Rig(true);return 0})()`);
      let down = 0; for (let i = 0; i < 10; i++) { await run(.5); if (await me('__m.state') != 'ok') down = 1 }
      check('rh real medium current: the creature stays up', !down, `${JSON.stringify(s)} state ${await me('__m.state')}`);
    }
  }
}
await E('WB.fake=null');
console.log(fails ? `${fails} FAILED` : 'all water tests passed');
await g.close();
if (fails) process.exitCode = 1;
