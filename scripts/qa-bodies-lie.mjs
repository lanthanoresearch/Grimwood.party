// How do the dead lie? People are killed in every way in every kind of place, with a guest looking on over a poor line, and every
// body is measured on both pages 3, 8 and 20 seconds later (lib-bodies-lie.mjs); then what it lies on goes away, somebody joins
// late, and the guest takes over as the host.
//   node scripts/qa-bodies-lie.mjs [seed=1] [part=places|kills|gone|all] [rounds=3] [out=file.json] [pics=dir] [n=10]   about a minute a part
//   several seeds, two at a time: for s in 1 2 3 4; do echo $s; done | xargs -P2 -I{} node scripts/qa-bodies-lie.mjs seed={} out=/tmp/lie-{}.json
import {writeFileSync, mkdirSync} from 'node:fs';
import {pages, look, judge} from './lib-bodies-lie.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const seed = +arg('seed', 1), PART = arg('part', 'all'), ROUNDS = +arg('rounds', 3), OUT = arg('out', ''), PICS = arg('pics', ''), NP = +arg('n', 10), ONLY = arg('only', '');
const t0 = Date.now(), W = await pages({seed, mon: 3}), {A, C} = W, ALL = [], TR = arg('trace', '');
let now_ = [], nf = 0; const run = (n, f) => W.run(n, i => { f && f(i); if (TR && nf++ % 15 == 0) for (const x of now_) if (x.n.includes(TR)) for (const g of [A, C]) console.log((nf / 30).toFixed(1), g.name, x.n, x.w, g.ev(`(e=>{const r=e.rig.rag;if(!r)return e.state;const o=BL.look(e);return ['sl '+(r.sleep|0),'fz '+(e.frozen|0),'dT '+(r.dT||0).toFixed(1),'hit '+r.hit.toFixed(2),'calm '+(r.calm||0).toFixed(2),'up '+(r.up||0).toFixed(2),'lain '+(r.lain||0).toFixed(1),'st '+(r.steep|0),'limp '+(r.limp|0),'trunk '+o.trunk.toFixed(2),'gap '+o.gap.toFixed(2),'mv '+(BL.T.get(e.id)?.mv.slice(-1)[0]||0).toFixed(3),BL.T.get(e.id)?.jk,o.at].join(' ')})(G.ents.find(e=>e.id==${x.id}))`)) });
if (process.argv.includes('v')) console.log('up after', Date.now() - t0, 'ms;', A.J('Object.entries(BLP).map(([k,v])=>k+" "+v.length)').join(', '));
let D = null; if (PICS) { mkdirSync(PICS, {recursive: true}); const {drawer} = await import('./lib-draw-node.mjs'); D = [await drawer(A), await drawer(C)] }
/* (one is left alive, far off: with everybody dead the night would end) */
const ids = A.J('hunters().map(e=>e.id)').slice(1), sec = s => Math.round(s * 30);
/* look at all of them now, on both pages */
const see = (L, t) => { for (const x of L) { if (x.gone) continue; const a = look(A, x.id), c = look(C, x.id); if (!a) { if (t > 3) x.gone = 1; continue } x['t' + t] = [a, c]; if (c) x['ap' + t] = Math.max(...a.J.map((p, i) => Math.hypot(...p.map((v, j) => v - c.J[i][j])))) } };
const pic = async (x, tag) => { if (!D) return; for (const [i, d] of D.entries()) { if (i && !(x.ap20 > .05)) continue; const m = x.t20 && x.t20[i]; if (!m) continue; const c = m.c, f = `${PICS}/${tag}-${x.n.replace(/ /g, '_')}-${x.w}-${i ? 'guest' : 'host'}`; for (const [v, an] of [['a', .6], ['b', 2.2]]) await d.shot(`${f}-${v}.png`, {from: [c[0] + Math.sin(an) * 2.4, c[1] + .9, c[2] + Math.cos(an) * 2.4], at: c, fov: .55, w: 300, h: 240, cloth: 1, fine: 1}) } };
const finish = async L => { for (const x of L) { x.bad = []; x.part = PART; for (const t of [3, 8, 20]) (x['t' + t] || []).forEach((m, i) => judge(m, t).forEach(b => x.bad.push([...b, t, i ? 'guest' : 'host'])));
    const e = x.t20 || x.t8; if (e) { e.forEach((m, i) => { if (!m) return; const p = i ? 'guest' : 'host'; if (m.fly > .7 && /places|gone/.test(x.part) && !/flung|claw|run|half/.test(x.w)) x.bad.push(['shot up into the air', +m.fly.toFixed(2), m.fly / .7, 20, p]); if (m.tr > .002 && !m.wet) x.bad.push(['trembles', +m.tr.toFixed(4), m.tr / .002, 20, p]); if (m.fix > .05) x.bad.push(['jumps when fixed', +m.fix.toFixed(3), m.fix / .05, 20, p]); if (m.jump > (/^taken/.test(x.n) ? .25 : .12) && !m.wet) x.bad.push(['a jerk', +m.jump.toFixed(3), m.jump / .12, 20, p]);
      const b = x.t8 && x.t8[i]; if (b && !m.wet) { const s = Math.hypot(m.c[0] - b.c[0], m.c[2] - b.c[2]); if (s > .08) x.bad.push(['slides', +s.toFixed(3), s / .08, 20, p]) } }); if (x.ap20 > .1 && !e[0].wet) x.bad.push(['elsewhere on the guest', +x.ap20.toFixed(2), x.ap20 / .1, 20, 'guest']) }
    x.worst = Math.max(0, ...x.bad.filter(b => b[3] > 3).map(b => b[2])); ALL.push(x) } };

if (PART == 'all' || PART == 'places') {
  const names = A.J('Object.keys(BLP)'), ways = A.J('Object.keys(BLW)'), DRY = ways.filter(w => w != 'drowned'); let k = seed * 5, kw = seed * 3;
  for (let r = 0; r < ROUNDS; r++) {
    A.ev('BLR();{const h=hunters()[0],q=BLP.flat[7].p;h.pos=[q[0],q[1],q[2]]}0'); const L = [];
    /* each one somewhere else; the last two on top of each other */
    ids.forEach((id, i) => { let n = names[k++ % names.length]; if (ONLY) n = ONLY.split(',')[i % ONLY.split(',').length]; const wet = /deep|shallow/.test(n), w = wet ? 'drowned' : DRY[kw++ % DRY.length]; L.push({id, n, w, i: Math.floor(W.rnd() * 99)}) });
    if (!ONLY) { const a = L[L.length - 2], b = L[L.length - 1]; Object.assign(a, {n: 'flat'}); Object.assign(b, {n: 'on a body', on: a.id}) }
    if (!r) L[0].n = 'flat';
    A.ev(`monsters().forEach((m,i)=>{const q=BLP.flat[0].p;m.pos=[q[0]+40+i*4,0,q[2]];m.pos[1]=terrainH(m.pos[0],m.pos[2])});0`);
    for (const x of L) A.ev(`{const e=G.ents.find(e=>e.id==${x.id}),Q=BLP[${JSON.stringify(x.on ? 'flat' : x.n)}],q=Q[${x.on ? L[L.length - 2].i : x.i}%Q.length];e.__q=q;BLS(e,q,random()*TAU);${x.on ? 'e.pos[0]+=.35;e.pos[2]+=9;' : ''}}0`);
    run(40);/* (the guest has seen them there: a poor line can be most of a second behind) */
    for (const x of L) if (!x.on) A.ev(`{const e=G.ents.find(e=>e.id==${x.id}),q=e.__q;BLS(e,q,e.yaw);const a=random()*TAU,k=q.k||[sin(a),0,cos(a)];BLW.${x.w}(e,q,k)}0`);
    /* the second body comes when the first lies */
    const two = L.find(x => x.on); now_ = L; run(sec(two ? 3 : 0)); if (two) see(L.filter(x => !x.on), 3);
    if (two) A.ev(`{const e=G.ents.find(e=>e.id==${two.id}),b=bodyMid(G.ents.find(e=>e.id==${two.on}));e.pos=[b[0]+.2,0,b[2]-.3];e.pos[1]=surf(e.pos[0],e.pos[2],b[1]+.5);e.vel=[0,0,0]}0`), run(30), A.ev(`{const e=G.ents.find(e=>e.id==${two.id});BLW.${two.w}(e,{p:[...e.pos]},[0,0,1])}0`);
    run(sec(two ? 5 : 8)); see(L, 8); if (two) see([two], 3); run(sec(12)); see(L, 20);
    await finish(L); if (D) for (const x of L) await pic(x, `s${seed}r${r}`);
  }
}
if (PART == 'all' || PART == 'kills') {
  /* every finishing move of every kind, then the body dropped, thrown or slammed; three at once */
  const END = A.J('END_BY'), J = []; for (let k = 0; k < 3; k++) for (const g of 'fbl') for (const big of [0, 1]) J.push({k, g, big, w: END[k][g][big]});
  const R = PART == 'kills' ? 6 : 2, off = seed * 3; const how = ['drop', 'throw', 'slam'];
  for (let r = 0; r < R; r++) {
    A.ev('BLR();{const h=hunters()[0],q=BLP.flat[7].p;h.pos=[q[0],q[1],q[2]]}0'); const L = [];
    for (let i = 0; i < 3; i++) { const j = J.filter(q => q.k == i)[(off + r) % 6]; L.push({...j, n: ['Beast', 'Pale', 'Skin'][i] + ' ' + how[(r + i + seed) % 3], id: ids[i], m: i, end: how[(r + i + seed) % 3]}) }
    ids.slice(3).forEach((id, i) => A.ev(`{const e=G.ents.find(e=>e.id==${id}),q=BLP.flat[0].p;e.pos=[q[0]+60+${i}*2,0,q[2]+20];e.pos[1]=terrainH(e.pos[0],e.pos[2])}0`));
    for (const g of [A, C]) g.ev(`monsters().forEach((m,i)=>{if(m.mtype!==i){m.mtype=i;m.maxLife=m.maxLife||900}});0`);
    for (const x of L) A.ev(`{const m=monsters()[${x.m}],e=G.ents.find(e=>e.id==${x.id}),q=BLP.flat[(${x.m}+${r})%BLP.flat.length].p,put=(o,z)=>{o.pos=[q[0],terrainH(q[0],q[2]+z),q[2]+z];o.vel=[0,0,0]};put(m,0);put(e,1.8);m.yaw=m.look=0;e.yaw=e.look=${x.g == 'b' ? 0 : 'PI'};e.scarfT=1}0`);
    run(15); for (const x of L) if (x.g == 'l') A.ev(`fall(G.ents.find(e=>e.id==${x.id}),'trip');0`); run(24);
    for (const x of L) A.ev(`{const m=monsters()[${x.m}],e=G.ents.find(e=>e.id==${x.id});m.yaw=m.look=atan2(e.pos[0]-m.pos[0],e.pos[2]-m.pos[2]);monSeize(m,e);DRV[m.id]=m=>({...IDLE,yaw:m.look,pitch:0,gh:${x.big},grab:m.state=='hold'&&m.ht>.6&&m.vic!=null&&alive(G.ents.find(q=>q.id==m.vic))&&!(m.__g>G.t)?(m.__g=G.t+1,1):0})}0`);
    let left = L.length, n = 0; for (const x of L) x.at = null;
    while (n++ < 260) { W.step(); for (const x of L) if (x.at == null) { const q = A.J(`(m=>{const e=G.ents.find(e=>e.id==${x.id});return [e.state,m.state,m.vic===e.id]})(monsters()[${x.m}])`); if (q[0] == 'dead' && q[1] == 'hold' && !x.t) x.t = n; if (q[0] == 'dead' && (x.t && n > x.t + 20 || q[1] == 'ok')) { if (q[2]) A.ev(`{const m=monsters()[${x.m}],e=G.ents.find(e=>e.id==${x.id});${x.end == 'drop' ? "monRelease(m,e,'drop')" : `m.__e='${x.end}';const f=${x.end == 'throw' ? '{thr:1}' : '{atk:1}'};let k=0;DRV[m.id]=m=>k++?{...IDLE,yaw:m.look,pitch:.1}:{...IDLE,yaw:m.look,pitch:.1,...f}`}}0`); x.at = n } } if (L.every(x => x.at != null && n > x.at + 30)) break }
    A.ev(`for(const m of monsters()){DRV[m.id]=null;if(m.state=='hold'){const v=G.ents.find(q=>q.id==m.vic);v&&monRelease(m,v,'drop')}const q=BLP.flat[0].p;}0`); run(10); A.ev(`monsters().forEach((m,i)=>{if(m.state=='ok'){m.pos[0]+=14;m.pos[1]=terrainH(m.pos[0],m.pos[2])}});0`);
    run(sec(2)); see(L, 3); run(sec(5)); see(L, 8); if (PART == 'kills') { run(sec(6)); } else run(sec(12)); see(L, 20); await finish(L); if (D) for (const x of L) await pic(x, `s${seed}k${r}`);
  }
}
if (PART == 'all' || PART == 'gone') {
  /* on something that is then taken away; and then somebody who joins late, and another host */
  const names = A.J(`Object.keys(BLP).filter(n=>/^on (picnic|bench|woodpile|hay|table|bed|well|a )|^log$|^bridge$/.test(n))`); A.ev('BLR();{const h=hunters()[0],q=BLP.flat[7].p;h.pos=[q[0],q[1],q[2]]}0'); const L = [];
  ids.forEach((id, i) => { const n = names[(i + seed) % names.length]; L.push({id, n, w: ['bled', 'claw', 'shot'][i % 3]}) }); const u = L[L.length - 2], v = L[L.length - 1]; Object.assign(u, {n: 'flat', low: 1}); Object.assign(v, {n: 'on a body', on: u.id});
  L.forEach((x, i) => A.ev(`{const e=G.ents.find(e=>e.id==${x.id}),Q=BLP[${JSON.stringify(x.on ? 'flat' : x.n)}],q=Q[(${x.on ? 0 : x.low ? 0 : i})%Q.length];e.__q=q;BLS(e,q,random()*TAU);${x.on ? 'e.pos[0]+=9;' : ''}}0`)); run(40);
  for (const x of L) if (!x.on) A.ev(`{const e=G.ents.find(e=>e.id==${x.id});BLS(e,e.__q,e.yaw);BLW.${x.w == 'claw' ? 'shot' : x.w}(e,e.__q,[0,0,0])}0`);
  now_ = L; run(sec(3)); A.ev(`{const e=G.ents.find(e=>e.id==${v.id}),b=bodyMid(G.ents.find(e=>e.id==${u.id}));e.pos=[b[0],surf(b[0],b[2],b[1]+.5),b[2]];e.vel=[0,0,0]}0`); run(30); A.ev(`BLW.shot(G.ents.find(e=>e.id==${v.id}),{},[0,0,0]);0`); run(sec(5)); see(L, 3);
  const was = L.map(x => x.t3 && x.t3[0].c);
  A.ev(`for(const e of hunters()){const q=e.__q;if(!q||e.id==${v.id})continue;if(q.P)smashHurt(q.P,99,1,0,2,monsters()[0]);if(q.l&&q.l.lid!=null&&q.l.lid>=0){emit('snag',{l:q.l.lid,b:1,t:.5});logBreak(q.l,.5)}if(q.S&&!q.S.f)spanFalls(q.S)}{const e=G.ents.find(e=>e.id==${u.id});respawnH(e)}0`);
  run(sec(5)); see(L, 8); run(sec(4)); see(L, 20); L.forEach((x, i) => { x.n = 'taken away: ' + x.n; x.fell = x.t20 && was[i] ? +(was[i][1] - x.t20[0].c[1]).toFixed(2) : null }); await finish(L.filter(x => !x.low)); if (D) for (const x of L) if (!x.low) await pic(x, `s${seed}g`);
  /* late: a page that knows nothing gets the whole night at once */
  const full = JSON.stringify(A.J('fullState()')); C.ev(`BL.T.clear();for(const e of G.ents){e.rig=new Rig(!!e.mon,e.mon?undefined:e.rig.J0);e.rig.first=1;e.frozen=0;e._bs=null;e.ob=null}0`);
  const late = L.filter(x => !x.low).map(x => ({...x, n: 'joined late: ' + x.n.slice(12)})); C.ev(`applyFull(${full});0`); run(sec(2)); see(late, 8); run(sec(1)); see(late, 20); await finish(late);
  /* and the guest hosts from here on: nobody stirs */
  const h0 = late.map(x => look(C, x.id)); C.ev(`BL.T.clear();LB.host=true;G.host=1;Net.tr=()=>{};for(const e of G.ents)if(!e.mon)e.ai=null;0`); A.ev('Net.tr=()=>{};0'); W.L.on = 0;
  for (let i = 0; i < 90; i++) { W.step() } late.forEach((x, i) => { const m = look(C, x.id); if (!m || !h0[i] || m.wet) return; const d = Math.max(...m.J.map((p, j) => Math.hypot(...p.map((v, q) => v - h0[i].J[j][q])))); if (d > .02) ALL.push({n: 'new host: ' + x.n, w: x.w, bad: [['moves', +d.toFixed(3), d / .02, 3, 'guest']], worst: d / .02}) });
}
/* the sums */
const kinds = {}; for (const x of ALL) for (const n of new Set(x.bad.filter(b => b[3] > 3).map(b => b[0]))) kinds[n] = (kinds[n] || 0) + 1;
console.log(`seed ${seed}: ${ALL.length} bodies, ${ALL.filter(x => x.worst > 1).length} not right; ${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(k => k.join(' ')).join(', ')} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
for (const x of ALL.sort((a, b) => b.worst - a.worst).slice(0, NP)) if (x.worst > 1) console.log(`  ${x.worst.toFixed(1)}  ${x.n}, ${x.w}: ` + x.bad.filter(b => b[3] > 3).sort((a, b) => b[2] - a[2]).slice(0, 5).map(b => `${b[0]} ${b[1]} (${b[4]}, ${b[3]} s)`).join('; '));
if (OUT) writeFileSync(OUT, JSON.stringify(ALL)); for (const g of [A, C]) { const e = g.ev('[...OOPS.keys()].join()'); if (e || g.errs.length) console.log(g.name, 'errors:', e, g.errs.slice(0, 3)) }
process.exit(0);
