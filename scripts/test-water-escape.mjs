// Water must never be a death trap (owner, message 73): scripted entries into every kind of water with the player
// heading out, measuring how long it takes to be back on your feet and on dry land, and how many die.
//
// Part 1 (fake water, flat ground near the start, numbers independent of the map): a cross-section with shallow
// margins and a channel in the middle, flowing along +x. Kinds: pond edge, ford, deep slow pool, run, rapid, chute,
// deep fast river. Entries: knocked over in the middle of it, and walked in from the bank until something happens.
// Input then heads for the nearer bank (and mashes "get up" the way a player does).
// Part 2 (real=1, this match's real water): the same at real river reaches of every type, ponds and creeks,
// heading for the nearer bank across the channel.
// Pass rules: shallow water (fords, pond edges, anything you can stand in) never keeps anyone down: standing again
// in a few seconds and out on dry land in time; no deaths except in rapids, chutes and deep fast water, and even
// there most people heading for the bank make it.
// Usage: node scripts/test-water-escape.mjs [only=pond,ford,...] [real=0|1|only] [world=CODE] [n=TRIALS] [v=1]
import {nodeSim} from './lib-node-sim.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', '').split(',').filter(Boolean), REAL = arg('real', '1'), N = +arg('n', '4'), V = arg('v', '') == '1';
/* the simulation runs in Node (lib-node-sim): exactly the game's sim, rigs and ragdolls, no browser */
const S = nodeSim({seed: arg('world', 'ESC1'), land: +arg('land', '1')});
const E = async s => S.ev(s);
let fails = 0;
const check = (name, ok, info) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + '  ' + info); if (!ok) fails++ };

/* a fresh body for every trial (nothing left over from the one before: wounds, lost limbs, daze, death) */
await E(`window.__place=(x,z,yaw)=>{const o=G.me,i=G.ents.indexOf(o);const e=mkHunter({id:o.id,own:o.own,name:o.name,ap:o.ap,pos:[x,0,z],yaw,look:yaw});
 e.pos[1]=surf(x,z,99);refreshHold(e);G.ents[i]=e;G.me=e;return 0};
/* one trial: run up to T seconds with input heading for 'out' (a function of the body giving [mx,mz]), record what
   happens. Run in slices from Node (__trialRun) so a long trial never blocks the page for minutes */
window.__trialStart=(out,knock)=>{const e=G.me;window.__tr={out,t:0,mash:0,wet:0,p0:[...e.pos],r:{stood:-1,dry:-1,dead:0,maxUnder:0,downT:0,swimT:0,carried:0,minBr:99,how:''}};
 if(knock){fall(e,'stagger');const f=knock;e.fallK=[f[0],.1,f[1]]}return 0};
window.__trialRun=(sec,T)=>{const e=G.me,dt=1/30,S=__tr,r=S.r;let done=0;
 for(let k=0;k<sec*30&&!done;k++){const o=S.out(e);S.mash=(S.mash+1)%9;__frame(dt,{mx:o[0],mz:o[1],run:o[2]||0,stance:0,jump:e.state=='down'&&S.mash==0?1:0,jumpHeld:e.state=='down'?1:0});S.t+=dt;const t=S.t;
  if(e.state=='dead'){r.dead=1;r.how=e.lastHow||'';done=1;break}
  r.maxUnder=max(r.maxUnder,e.under||0);r.minBr=min(r.minBr,e.brth??99);
  if(e.state!='ok')r.downT+=dt;if(e.wsw)r.swimT+=dt;if(e.wcar)r.carried+=dt;
  if(r.stood<0&&e.state=='ok'&&!e.wsw&&e.ground&&t>.3)r.stood=t;
  const q=waterInfo2(e.pos[0],e.pos[2]);if(q&&q.d>.25)S.wet=1;if(S.wet&&e.state=='ok'&&!e.wsw&&q==null){r.dry=t;done=1}
  if(t>=T)done=1}
 r.wet=S.wet;r.life=+e.life.toFixed(1);r.st=e.state;r.wsw=e.wsw;r.pos=e.pos.map(v=>+v.toFixed(1));r.wsw=e.wsw?1:0;r.done=done;r.moved=+hypot(e.pos[0]-S.p0[0],e.pos[2]-S.p0[2]).toFixed(1);return JSON.stringify(r)};
window.waterInfo2=(x,z)=>WB.fake?WB.fake(x,z):waterInfo(x,z);0`);

/* a trial from Node: start it, then run it a few seconds at a time */
const trial = async (T, out, knock) => {
  await E(`__trialStart(${out},${knock ? JSON.stringify(knock) : 'null'})`);
  for (;;) { const r = JSON.parse(await E(`__trialRun(${process.env.SL || 3},${T})`)); if (V) process.stdout.write(process.env.DBG ? JSON.stringify([r.st, r.pos, await E('JSON.stringify([G.me.wcar,G.me.wsc,G.me.under,G.me.lie,G.me.rig.rag&&G.me.rig.lieInfo().pel])')]) + '\n' : '.'); if (r.done) { if (V) process.stdout.write('\n'); return r } }
};
if (process.env.EVAL) for (const st of process.env.EVAL.split(';;')) console.log(st.slice(0, 60), '=>', await E(st));
const results = [];
const report = (name, rs, rule) => {
  const n = rs.length, dead = rs.filter(r => r.dead).length, stuck = rs.filter(r => !r.dead && r.dry < 0).length;
  const st = rs.filter(r => r.stood >= 0).map(r => r.stood), dry = rs.filter(r => r.dry >= 0).map(r => r.dry);
  const mv = rs.map(r => r.moved || 0), avg = a => a.length ? (a.reduce((s, v) => s + v, 0) / a.length).toFixed(1) : '-';
  const ok = rule({n, dead, stuck, st, dry, rs});
  check(name, ok, `${n} trials: dead ${dead}, still in the water ${stuck}, stood after ${avg(st)} s (max ${st.length ? Math.max(...st).toFixed(1) : '-'}), on dry land after ${avg(dry)} s (max ${dry.length ? Math.max(...dry).toFixed(1) : '-'}), moved ${avg(mv)} m (max ${Math.max(...mv)})`
    + (V ? '\n   ' + rs.map(r => JSON.stringify(r)).join('\n   ') : ''));
  results.push({name, n, dead, stuck});
};

/* ---------- part 1: fake water ---------- */
if (REAL != 'only') {
  /* a flat open site near the start (as in test-water) */
  const site = JSON.parse(await E(`(()=>{let b=null;for(const[tm,sl]of[[.8,5],[.2,8]])for(let r=30;r<700&&!b;r+=10)for(let a=0;a<16&&!b;a++){const cx=cos(a/16*TAU)*r,cz=sin(a/16*TAU)*r;let lo=1e9,hi=-1e9,bad=0;for(let i=-8;i<=8;i+=1.5)for(let j=-18;j<=18;j+=1.5){const x=cx+i,z=cz+j,h=surf(x,z,999);lo=min(lo,h);hi=max(hi,h);if(waterAt(x,z)!=null||structAt(x,z))bad=1;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<t.r+tm)bad=1});}if(!bad&&hi-lo<sl)b=[cx,cz,lo]}return JSON.stringify(b)})()`));
  console.log('site', site);
  /* a cross-section: half-width W, the deepest D in the middle, margins shelving up over the outer third; the current
     is V over the deep line and slows with depth toward the banks (as the real rivers do) */
  const KINDS = {
    pond: {D: 1.1, V: 0, tu: 0, W: 10, x: 0, rule: 'shallow'},
    ford: {D: .5, V: .9, tu: .15, W: 8, x: 0, rule: 'shallow'},
    pool: {D: 2.4, V: .35, tu: 0, W: 10, x: 0, rule: 'shallow'},
    run: {D: 1.05, V: 2.0, tu: .3, W: 7, x: 0, rule: 'fast'},
    rapid: {D: .8, V: 3.3, tu: .75, W: 7, x: 0, rule: 'danger'},
    chute: {D: 1.3, V: 3.6, tu: .85, W: 4.5, x: 0, rule: 'danger'},
    deep: {D: 2.7, V: 1.7, tu: .25, W: 12, x: 0, rule: 'fast'},
  };
  for (const [k, K] of Object.entries(KINDS)) {
    if (ONLY.length && !ONLY.includes(k)) continue;
    await E(`(()=>{const[cx,cz]=${JSON.stringify(site)},K=${JSON.stringify(K)};WB.fake=(x,z)=>{const u=abs(z-cz)/K.W;if(u>=1||abs(x-cx)>120)return null;
      const s=min(1,(1-u)/.38),d=K.D*s*s*(3-2*s)+.02*(1-s),b=terrainH(x,z),sp=K.V*sqrt(d/K.D);return{L:b+d,b,d,vx:sp,vz:0,spd:sp,turb:K.tu*sqrt(d/K.D),kind:'river'}};return 0})()`);
    const [cx, cz] = site;
    /* knocked over in the middle (or just off it), then heading for the nearer bank */
    const rsA = [];
    for (let i = 0; i < N; i++) {
      const z = cz + (i % 2 ? 1 : -1) * K.W * (.05 + .25 * (i / N)), sgn = z > cz ? 1 : -1;
      await E(`__place(${cx - 60},${z},${sgn > 0 ? 0 : Math.PI})`);
      rsA.push(await trial(90, `e=>[0,${sgn}]`, [K.V > .3 ? 1.6 : 0, sgn * .4]));
    }
    /* walked in from the bank at a run, straight across: if anything takes you, head back for the nearer bank */
    const rsB = [];
    for (let i = 0; i < N; i++) {
      await E(`__place(${cx - 60 + i * 6},${cz - K.W - 1.5},0)`);
      rsB.push(await trial(90, `(()=>{let turned=0;return e=>{if(!turned&&(e.state!='ok'||e.wsw||e.wp>.7))turned=1;const s=e.pos[2]>${cz}?1:-1;return turned?[0,s,0]:[0,1,1]}})()`, null));
    }
    const rs = [...rsA, ...rsB];
    /* an AI hunter knocked over in it: it gets up or swims and makes for the shallows by itself */
    {
      await E(`__place(${cx - 40},${cz + 1},0);G.me.ai=mkHumAI(1);0`);
      const r = await trial(40, `e=>[0,0]`, [K.V > .3 ? 1.6 : 0, .4]);
      await E(`G.me.ai=null;0`);
      check(`${k}: an AI hunter knocked over gets out by itself`, !r.dead && r.stood >= 0 && r.stood < 25 && r.st == 'ok' && !r.wsw, `stood after ${r.stood.toFixed(1)} s, dry ${r.dry.toFixed(1)}, moved ${r.moved} m, state ${r.st}, life ${r.life}`);
    }
    /* knocked over and doing nothing (out cold, or not trying): the river takes you a long way, and it can kill */
    if (K.V > 1.5) {
      await E(`__place(${cx - 80},${cz},0)`);
      const r = await trial(25, `e=>[0,0]`, [1.6, 0]);
      check(`${k}: an idle body is carried off`, r.moved > 15 && (r.st != 'ok' || r.wsw), `carried ${r.moved} m in ${r.dead ? 'death' : '25 s'}, life ${r.life}, state ${r.st}`);
    }
    if (K.rule == 'shallow') report(`${k}: nobody stays down, everyone gets out`, rs, s => s.dead == 0 && s.stuck == 0 && s.dry.every(t => t < 40) && rsA.every(r => r.stood >= 0 && r.stood < 12));
    else if (K.rule == 'fast') report(`${k}: dangerous but you get out`, rs, s => s.dead <= Math.floor(s.n * .15) && s.stuck == 0);
    else report(`${k}: dangerous, most still make the bank`, rs, s => s.dead <= Math.floor(s.n * .4) && s.stuck <= Math.floor(s.n * .2));
  }
  const [cx, cz] = site;
  const fake = K => E(`(()=>{const[cx,cz]=${JSON.stringify(site)},K=${JSON.stringify(K)};WB.fake=(x,z)=>{const u=abs(z-cz)/K.W;if(u>=1||abs(x-cx)>120)return null;
      const s=min(1,(1-u)/.38),d=K.D*s*s*(3-2*s)+.02*(1-s),b=terrainH(x,z),sp=K.V*sqrt(d/K.D);return{L:b+d,b,d,vx:sp,vz:0,spd:sp,turb:K.tu*sqrt(d/K.D),kind:'river'}};return 0})()`);
  if (!ONLY.length || ONLY.includes('crawl')) {
    /* a hunter who has lost a leg crawls into deep water: paddles instead of drowning face down, and crawls back out */
    await fake({D: 1.2, V: .2, tu: 0, W: 10});
    await E(`__place(${cx},${cz - 11},0);G.me.limb[3]=0;setState(G.me,'crawl');0`);
    await E(`__trialStart(e=>[0,0],null)`);
    const a = JSON.parse(await E(`(()=>{const e=G.me;let sw=0,un=0;for(let i=0;i<30*30;i++){__frame(1/30,{mz:i<12*30?1:-1});if(e.wsw)sw+=1/30;if(e.under>.5)un+=1/30}return JSON.stringify({sw,un,st:e.state,life:e.life,dz:e.pos[2]-${cz}})})()`));
    check('crawl: a crawler swims in deep water and crawls back out', a.st == 'crawl' && a.sw > 8 && a.un < .5 && a.dz < -8.5, `swam ${a.sw.toFixed(1)} s, face under ${a.un.toFixed(1)} s, back at ${a.dz.toFixed(1)} m, state ${a.st}, life ${a.life.toFixed(0)}`);
  }
  if (!ONLY.length || ONLY.includes('mon')) {
    /* the creature thrown down in a rapid finds its feet again */
    await fake({D: .8, V: 3.3, tu: .75, W: 7});
    const m = JSON.parse(await E(`(()=>{const m=G.ents.find(e=>e.mon);m.ai=null;m.pos=[${cx - 40},0,${cz}];m.pos[1]=surf(m.pos[0],m.pos[2],99);m.vel=[0,0,0];m.state='ok';m.ground=true;m.rig=new Rig(true);
      monTrip(m,[1,0,0],1.2);let up=-1;for(let i=0;i<20*30;i++){__frame(1/30,{});if(up<0&&m.state=='ok'&&i>10)up=i/30}return JSON.stringify({up,st:m.state,life:m.life})})()`));
    check('mon: the creature thrown down in a rapid gets up', m.up >= 0 && m.up < 8, `up after ${m.up.toFixed(1)} s, state ${m.st}`);
  }
  await E('WB.fake=null;0');
}

/* ---------- part 2: this match's real water ---------- */
if (REAL != '0') {
  /* sample spots: for every river, the middle of reaches of each type (up to 2 each), plus ponds and creeks.
     'out' is the direction across the channel toward the nearer bank */
  const spots = JSON.parse(await E(`(()=>{const out=[],seen={};
    for(const R of RIVERS)for(const r of R.reaches){const i=Math.round((r.s0+r.s1)/2/RSTEP);if(i<4||i>R.n-6||rimDist(R.X[i],R.Z[i])>-30)continue;
      const key=RIVERS.indexOf(R)+r.t;seen[key]=(seen[key]||0)+1;if(seen[key]>2)continue;
      const nx=-R.TZ[i],nz=R.TX[i],u=R.TH[i]*.5;  /* the deep line */
      const x=R.X[i]+nx*u,z=R.Z[i]+nz*u,w=waterInfo(x,z);if(!w)continue;
      const sg=R.WL[i]-u<R.WR[i]+u?1:-1;out.push({k:r.t,x,z,ox:nx*sg,oz:nz*sg,d:+w.d.toFixed(2),spd:+w.spd.toFixed(2),fx:w.vx,fz:w.vz})}
    for(const P of PONDS.slice(0,4)){const x=P.x+P.R*.3,z=P.z,w=waterInfo(x,z);if(w)out.push({k:'pond',x,z,ox:1,oz:0,d:+w.d.toFixed(2),spd:0,fx:0,fz:0})}
    for(const C of CREEKS.slice(0,4)){const s=C.segs[floor(C.segs.length/2)];if(!s)continue;const x=(s.a[0]+s.b[0])/2,z=(s.a[1]+s.b[1])/2,w=waterInfo(x,z);if(!w)continue;const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=hypot(dx,dz);out.push({k:'creek',x,z,ox:-dz/l,oz:dx/l,d:+w.d.toFixed(2),spd:+w.spd.toFixed(2),fx:w.vx,fz:w.vz})}
    return JSON.stringify(out)})()`));
  const by = {};
  for (const s of spots) {
    if (ONLY.length && !ONLY.includes('r' + s.k)) continue;
    const rs = by[s.k] = by[s.k] || [];
    for (let i = 0; i < Math.max(1, N >> 1); i++) {
      await E(`__place(${s.x},${s.z},${Math.atan2(s.ox, s.oz)})`);
      /* knocked over where you stand, then head across for the nearer bank; if the bank is too steep there, work along it */
      const r = await trial(120, `(()=>{let bt=0,lp=null,side=1;return e=>{
        if(lp&&hypot(e.pos[0]-lp[0],e.pos[2]-lp[1])<.02&&e.state=='ok')bt+=1/30;else bt=max(0,bt-1/60);lp=[e.pos[0],e.pos[2]];if(bt>3){bt=0;side=-side}
        let mx=${s.ox},mz=${s.oz};if(bt>1.2||side<0){mx+=${s.oz}*side*.8;mz-=${s.ox}*side*.8}return[mx,mz,0]}})()`, [s.fx || 0, s.fz || 0]);
      r.spot = `${s.k} d${s.d} v${s.spd}`; rs.push(r);
    }
  }
  for (const [k, rs] of Object.entries(by)) {
    const shallow = k == 'ford' || k == 'pond' || k == 'creek' || k == 'pool';
    report(`real ${k}`, rs, s => shallow ? s.dead == 0 && s.stuck == 0 && s.st.length == s.n && s.st.every(t => t < 15) : s.dead <= Math.floor(s.n * .4) && s.stuck <= Math.ceil(s.n * .25));
  }
}

console.log(fails ? `${fails} FAILED` : 'all escape tests passed');
if (fails) process.exitCode = 1;
