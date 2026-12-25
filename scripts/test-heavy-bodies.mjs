/* A body that falls is heavy and is a body (owner, 24 December): it does not fold onto itself, no leg lies in a chest or a head, no joint
   goes further than a person's does, it drops at the pace things drop and slumps, and it comes to rest lying down.
   Many deaths and knock-downs, struck from each side, thrown, from a height, on slopes, against trunks and walls, crawling (tripping: test-trip);
   man and woman, thin and heavy. Measured on the drawn body (the bones, with the body's real thickness round them), without a browser.
   node scripts/test-heavy-bodies.mjs [n=3] [only=struck,slope] [seed=7] [v] [dump=dir pic=case:number,.. (the frames of those, for pictures: dir/case-number.json)] */
import {writeFileSync} from 'node:fs';
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const N = +arg('n', 3), ONLY = arg('only', ''), SEED = +arg('seed', 7), V = process.argv.includes('v'), DUMP = arg('dump', ''), PIC = arg('pic', '').split(',');
const g = await bootNode({role: 'h', seed: SEED, day: true}), E = s => g.ev(s), J = s => JSON.parse(E(`JSON.stringify(${s})??'null'`));

/* ---------- the measure: how deep parts are in each other (metres, the flesh of both gives a few centimetres), how far joints are bent ---------- */
function measure(e) {
  const R = e.rig, P = R.P, B = R.B, f = clamp(shapeOf(e.ap) / SHAPE_END, -1, 1), F = max(0, f), T = min(0, f), k = R.k || 1;
  const at = (b, p) => { const o = b * 16; return [0, 1, 2].map(c => B[o + c] * p[0] + B[o + 4 + c] * p[1] + B[o + 8 + c] * p[2] + B[o + 12 + c]) }, ax = (b, c) => norm([B[b * 16 + c * 4], B[b * 16 + c * 4 + 1], B[b * 16 + c * 4 + 2]]);
  const torn = !!e.torn, seg = (x, a, b) => { const h = sub(b, a), u = clamp(dot(sub(x, a), h) / max(1e-6, dot(h, h))); return madd(a, h, u) };
  /* the trunk: a flat body between two lines, hips to waist to chest */
  const z = .027 + .012 * F, rows = [[0, .95, .118 + .052 * F + .009 * T], [1, 1.12, .115 + .045 * F + .008 * T], [2, 1.34, .112 + .032 * F + .006 * T]].map(([b, y, r]) => ({a: at(b, [.07, y, z]), b: at(b, [-.07, y, z]), r: r * k}));
  const trunk = x => { let m = -9; for (let i = 0; i < 2; i++) for (let j = 0; j <= 4; j++) { const u = j / 4, A = rows[i], C = rows[i + 1], c = seg(x, mix3(A.a, C.a, u), mix3(A.b, C.b, u)); m = max(m, lerp(A.r, C.r, u) - dist(x, c)) } return m };
  const hd = at(4, [0, 1.67, .055]), hr = .098 * k, W = {}; for (const q of RAGK) if (P[q]) W[q] = mul(P[q], k);
  const O = {tr: 0, trW: '', he: 0, heW: '', li: 0, liW: ''}, put = (n, d, w) => { if (d > O[n]) { O[n] = d; O[n + 'W'] = w } };
  const lim = {}, wd = (a, b) => t => (a + (b - a) * t) * k;
  for (const S of ['L', 'R']) {
    lim['thigh' + S] = [W['hi' + S], W['kn' + S], wd(.10 + .035 * F + .02 * T, .07 + .012 * F + .012 * T), .7]; lim['shin' + S] = [W['kn' + S], W['an' + S], wd(.07 + .012 * F + .01 * T, .052), .15]; lim['foot' + S] = [W['an' + S], W['ba' + S], wd(.045, .035), 0];
    lim['arm' + S] = [W['sh' + S], W['el' + S], wd(.06 + .015 * F + .015 * T, .05 + .01 * F + .01 * T), .7]; lim['fore' + S] = [W['el' + S], W['wr' + S], wd(.048 + .005 * F + .008 * T, .032), .15]; lim['hand' + S] = [W['wr' + S], W['ha' + S], wd(.03, .03), .5];
  }
  for (const n in lim) {
    const [a, b, r, t0] = lim[n], leg = /thigh|shin|foot/.test(n); for (let i = 0; i <= 5; i++) { const t = t0 + (1 - t0) * i / 5, x = mix3(a, b, t); if (!(torn && leg)) put('tr', trunk(x) + r(t), n + ' in the trunk'); if (n[0] != 'a') put('he', hr + r(t) - dist(x, hd), n + ' in the head') }
  }
  /* limb through limb: the nearest points of the two */
  const near = (A, C) => { let m = -9; for (let i = 0; i <= 8; i++) { const t = A[3] + (1 - A[3]) * i / 8, x = mix3(A[0], A[1], t), h = sub(C[1], C[0]), u = clamp(dot(sub(x, C[0]), h) / max(1e-6, dot(h, h)), C[3], 1); m = max(m, A[2](t) + C[2](u) - dist(x, madd(C[0], h, u))) } return m };
  const K = Object.keys(lim); for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) if (K[i].slice(-1) != K[j].slice(-1) || /thigh|shin|foot/.test(K[i]) != /thigh|shin|foot/.test(K[j])) put('li', near(lim[K[i]], lim[K[j]]), K[i] + ' in ' + K[j]);
  /* joints, degrees */
  const D = 57.3, ang = (a, b) => acos(clamp(dot(a, b), -1, 1)) * D, X = ax(0, 0), Y = ax(0, 1), Z = ax(0, 2); O.j = {}; const J = (n, v) => { O.j[n] = max(O.j[n] ?? -999, v) };
  J('spine', ang(Y, ax(2, 1))); J('neck', ang(ax(2, 1), ax(4, 1))); { const c = ax(2, 0), y = norm(add(Y, ax(2, 1))), u = norm(madd(X, y, -dot(X, y))), v = norm(madd(c, y, -dot(c, y))); J('twist', ang(u, v)) }
  for (const [S, s, b, a] of [['L', 1, 11, 5], ['R', -1, 14, 8]]) {
    const th = norm(sub(P['kn' + S], P['hi' + S])), sh = norm(sub(P['an' + S], P['kn' + S])), l = [dot(th, X) * s, dot(th, Y), dot(th, Z)], fl = atan2(l[2], -l[1]) * D;
    if (!torn && hypot(l[1], l[2]) > .45) { J('hipFlex', fl < -110 ? 0 : fl); J('hipBack', fl < -110 ? 180 + fl + 180 : -fl) } if (!torn) { J('hipOut', asin(clamp(l[0], -1, 1)) * D); J('hipIn', -asin(clamp(l[0], -1, 1)) * D) }
    const kf = ang(th, sh); J('knee', kf);
    /* the knee as drawn: which way the shin goes from the front of the thigh, and out of its hinge's plane */
    J('kneeBack', asin(clamp(dot(sh, ax(b, 2)), -1, 1)) * D); J('kneeSide', asin(clamp(abs(dot(sh, ax(b, 0))), 0, 1)) * D);
    J('elbow', ang(norm(sub(P['el' + S], P['sh' + S])), norm(sub(P['wr' + S], P['el' + S]))));
  }
  const h = q => W[q] ? W[q][1] - R.rag?.rad[q] * k - surf(W[q][0], W[q][2], W[q][1] + .3) : 0; O.up = {pel: h('pel'), che: h('che'), hea: h('hea'), foot: max(h('anL'), h('anR')), hand: max(h('wrL'), h('wrR'))};
  let ext = 0; for (const a of ['hea', 'pel', 'anL', 'anR', 'knL', 'knR', 'haL', 'haR']) for (const b of ['hea', 'pel', 'anL', 'anR', 'knL', 'knR']) ext = max(ext, dist(P[a], P[b])); O.ext = ext;
  O.lie = R.rag ? R.lieInfo().a : 0;
  return O;
}
E(`window.measureB=${measure.toString()};0`);

/* ---------- the ways down ---------- */
const BODY = [{sx: 0, b: 0}, {sx: 1, b: 0}, {sx: 0, b: 1}, {sx: 1, b: 1}, {sx: 0, b: -1}, {sx: 1, b: -1}];
E(`window.spotFlat=()=>{const s=[0,0,0];for(;;){const X=[(random()-.5)*300,0,(random()-.5)*300];X[1]=surf(X[0],X[2],500);const[a,b]=slopeAt(X[0],X[2]);if(hypot(a,b)<.15&&X[1]<terrainH(X[0],X[2])+.05&&waterAt(X[0],X[2])==null&&!structNear(X[0],X[2],6)&&hypot(...sub(collide([...X],1.5),X))<.001)return X}};
  window.spotSlope=()=>{for(let i=0;;i++){const X=[(random()-.5)*380,0,(random()-.5)*380];X[1]=surf(X[0],X[2],500);const[a,b]=slopeAt(X[0],X[2]),q=hypot(a,b);if(q>.35&&q<.85&&X[1]<terrainH(X[0],X[2])+.05&&waterAt(X[0],X[2])==null&&!structNear(X[0],X[2],6))return X;if(i>2e4)return spotFlat()}};
  /* half a metre in front of something hard, and which way it is */
  window.spotTree=()=>{for(;;){const X=[(random()-.5)*300,0,(random()-.5)*300];let t=null;treesNear(X[0],X[2],q=>{if(q.r>.14&&!t)t=q});if(!t)continue;const a=random()*TAU,r=t.r+.55,Y=[t.x+sin(a)*r,0,t.z+cos(a)*r];Y[1]=surf(Y[0],Y[2],500);const[c,d]=slopeAt(Y[0],Y[2]);if(hypot(c,d)>.3||Y[1]>terrainH(Y[0],Y[2])+.05||waterAt(Y[0],Y[2])!=null)continue;Y.dir=a+PI;return Y}};
  window.spotWall=()=>{const L=REGL.filter(r=>(r.t=='cabin'||r.t=='barn'||r.t=='house')&&rimDist(r.x,r.z)<-40);for(let i=0;i<999;i++){const r=L[floor(random()*L.length)];if(!r)break;const H=HOUSE[r.t],s=random()<.5?1:-1,p=toW(r,s*(H.w+.6),(random()-.5)*H.l*1.4),q=toW(r,0,0),o=toW(r,s*9,0),X=[p[0],0,p[1]];X[1]=surf(X[0],X[2],terrainH(X[0],X[2])+.3);if(hypot(...sub(collide([...X],.25),X))>.01)continue;X.dir=atan2(q[0]-o[0],q[1]-o[1]);return X}return spotTree()};
  /* one body: put there, moving, then dead the way the game does it (a blow throws it its way) or down; T seconds; what it was like on the way and in the end */
  window.trialB=(o,ap,keep)=>{const X=(window[o.spot]||spotFlat)(),yaw=o.at!=null&&X.dir!=null?X.dir+o.at:random()*TAU,e=mkHunter({id:77,own:'p9',name:'Q',pos:[...X],yaw,ap:cleanAp({...AP0,...ap}),look:yaw});e.fat=e.ap.b;e.crouch=!!o.crouch;if(o.crawl){e.state='crawl';e.limb=[1,1,1,1];e.brk=[0,0,1,0]}
   const dt=1/60;for(let i=0;i<(o.crawl?90:48);i++){if(o.v){e.vel=[sin(yaw)*o.v,0,cos(yaw)*o.v];const q=[...e.pos];e.pos=madd(e.pos,e.vel,dt);if(X.dir!=null)e.pos=q;e.pos[1]=surf(e.pos[0],e.pos[2],e.pos[1]+.6)}e.rig.update(e,dt,surf)}
   if(o.high){e.pos=add(e.pos,[0,o.high,0]);e.ground=false;for(let i=0;i<2;i++)e.rig.update(e,dt,surf)}
   G.ents.push(e);if(o.push){const a=o.dir!=null?yaw+o.dir:X.dir!=null?X.dir:random()*TAU,d=[sin(a),0,cos(a)],kn=o.push-1;e.fallK=[d[0]*(1+kn*1.5),o.up??.3,d[2]*(1+kn*1.5)];e.vel=add(mul(d,2+kn*2.5),[0,1+kn,0])}else if(o.high)e.vel=[sin(yaw)*1.5,0,cos(yaw)*1.5];
   if(o.live){e.state='down';e.st=0;e.lie=null;e.go=null;e.dz=.4}else{e.life=0;killH(e,o.how||'claw');e.deadT=0}G.ents.splice(G.ents.indexOf(e),1);
   const S=[],Q=[],n=floor((o.T||4)/dt);let still=0,pr=null,down=-1,vy=0,fast=0,fq='',y0=null,py=null;
   for(let i=0;i<n;i++){e.deadT+=dt;e.st=(e.st||0)+dt;e.rig.update(e,dt,surf);const w=e.rig.w,t=(i+1)*dt,q=['hea','pel','che','anL','anR','knL','knR','wrL','wrR'].map(k=>[...w[k]]);
    if(pr){let m=0;q.forEach((p,k)=>{const v=dist(p,pr[k])/dt;m=max(m,v);if(t>1.6&&v>fast){fast=v;fq=['hea','pel','che','anL','anR','knL','knR','wrL','wrR'][k]+'@'+t.toFixed(1)}});if(m>.12)still=t;vy=max(vy,(pr[1][1]-q[1][1])/dt,(pr[2][1]-q[2][1])/dt)}pr=q;
    const hi=max(w.pel[1]-surf(w.pel[0],w.pel[2],w.pel[1]+.2),w.che[1]-surf(w.che[0],w.che[2],w.che[1]+.2));if(down<0&&hi<.36*e.rig.k)down=t;
    if(i%3==0||i==n-1){const m=measureB(e);m.t=t;S.push(m)}if(keep&&i%keep==0)Q.push({t,B:[...e.rig.B],o:[...e.pos]})}
   if(keep){const c=e.rig.w.pel,H=[];for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++)H.push(surf(c[0]+i*.1,c[2]+j*.1,c[1]+.6));Q.gr={c:[...c],H}}
   return{S,still,down,vy,fast,fq,gr:Q.gr,x:e.pos.map(v=>round(v*10)/10),ap:e.ap,Q}};0`);
const CASES = {
  struck: {n: 'struck from any side', list: [0, 1.57, 3.14, -1.57].map(dir => ({push: 1.4, dir}))},
  hard: {n: 'struck hard, walking and running', list: [{push: 2, v: 1.6}, {push: 2, v: 5}, {push: 1.6, v: 5, dir: 3.14}]},
  bled: {n: 'bled out, standing and running', list: [{how: 'bled'}, {how: 'bled', v: 4}, {how: 'bled', crouch: 1}]},
  crouched: {n: 'struck while crouching', list: [{push: 1.4, crouch: 1}]},
  thrown: {n: 'thrown', list: [{push: 3, up: 2.2}, {push: 4, up: 1.5}]},
  height: {n: 'from a height', list: [{high: 3}, {high: 6}]},
  slope: {n: 'on a slope', list: [{push: 1.4, spot: 'spotSlope'}, {how: 'bled', spot: 'spotSlope'}, {push: 2, v: 4, spot: 'spotSlope'}]},
  trunk: {n: 'against a trunk', list: [{push: 1.6, spot: 'spotTree', at: 0}, {push: 1.6, spot: 'spotTree', at: 3.14}, {push: 1.6, spot: 'spotTree', at: 1.57}]},
  wall: {n: 'against a wall', list: [{push: 1.6, spot: 'spotWall', at: 0}, {push: 1.6, spot: 'spotWall', at: 3.14}, {push: 1.6, spot: 'spotWall', at: 1.57}]},
  crawl: {n: 'dead while crawling', list: [{crawl: 1, how: 'bled'}, {crawl: 1, push: 1.4}]},
  down: {n: 'knocked down, alive', list: [0, 1.57, 3.14, -1.57].map(dir => ({push: 1.5, dir, live: 1, T: 2.4}))},
};
const LIM = {spine: 70, neck: 70, twist: 60, hipFlex: 128, hipBack: 25, hipOut: 62, hipIn: 38, knee: 155, kneeBack: 12, kneeSide: 30, elbow: 158}, IN = .045;
const T0 = Date.now(), all = {}; let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
for (const [id, C] of Object.entries(CASES)) {
  if (ONLY && !ONLY.split(',').includes(id)) continue;
  E(`__seed(${SEED * 1000 + Object.keys(CASES).indexOf(id)});0`);
  const R = []; for (let i = 0; i < N * C.list.length; i++) { if (DUMP && !PIC.includes(id + ':' + i)) continue; E(`__seed(${SEED * 1000 + Object.keys(CASES).indexOf(id) * 100 + i});0`); R.push(J(`trialB(${JSON.stringify(C.list[i % C.list.length])},${JSON.stringify(BODY[(i + Math.floor(i / C.list.length)) % BODY.length])},${DUMP ? 3 : 0})`)); if (DUMP) { const r = R.at(-1); writeFileSync(`${DUMP}/${id}-${i}.json`, JSON.stringify({id, i, ap: r.ap, gr: r.gr, S: r.S, Q: r.Q})) } }
  if (DUMP) continue;
  const fin = r => r.S.at(-1), pc = (n, m) => Math.round(100 * n / Math.max(1, m)), cnt = f => R.filter(f).length, S = R.flatMap(r => r.S.filter(s => s.t > .2));
  const o = {n: R.length}; for (const [k, w] of [['tr', 'trunk'], ['he', 'head'], ['li', 'limb']]) { o[w + 'Way'] = pc(S.filter(s => s[k] > IN).length, S.length); o[w + 'End'] = pc(cnt(r => fin(r)[k] > IN), R.length); o[w + 'Max'] = Math.max(...R.map(r => fin(r)[k])) }
  const jb = s => Object.keys(LIM).filter(k => s.j[k] > LIM[k]); o.jWay = pc(S.filter(s => jb(s).length).length, S.length); o.jEnd = pc(cnt(r => jb(fin(r)).length), R.length); o.which = {}; for (const r of R) for (const k of jb(fin(r))) o.which[k] = (o.which[k] || 0) + 1; o.whichWay = {}; for (const s of S) for (const k of jb(s)) o.whichWay[k] = (o.whichWay[k] || 0) + 1;
  o.heap = pc(cnt(r => fin(r).ext < .95), R.length); o.up = pc(cnt(r => Math.min(fin(r).up.pel, fin(r).up.che) > .22 || fin(r).up.hea > .5 || fin(r).up.foot > .3 || fin(r).up.hand > .35), R.length);
  const med = f => R.map(f).sort((a, b) => a - b)[R.length >> 1]; o.down = med(r => r.down < 0 ? 9 : r.down); o.downMax = Math.max(...R.map(r => r.down < 0 ? 9 : r.down)); o.vy = med(r => r.vy); o.still = med(r => r.still); o.stillMax = Math.max(...R.map(r => r.still)); o.fast = Math.max(...R.map(r => r.fast)); all[id] = {o, R};
  const t = s => Object.entries(s).map(([k, v]) => k + ' ' + v).join(', ');
  console.log(`${C.n} (${o.n}): in the trunk ${o.trunkEnd}% at rest (${o.trunkWay}% of the way, deepest ${(o.trunkMax * 100).toFixed(0)} cm), in the head ${o.headEnd}% (${o.headWay}%), limb in limb ${o.limbEnd}% (${o.limbWay}%); joints past a person's ${o.jEnd}% (${o.jWay}%)${t(o.which) && ' :: ' + t(o.which)}${V ? ' / way ' + t(o.whichWay) : ''}; in a heap ${o.heap}%, held up ${o.up}%; down in ${o.down.toFixed(2)} s (slowest ${o.downMax.toFixed(2)}), falls at ${o.vy.toFixed(1)} m/s, still by ${o.still.toFixed(1)} s (${o.stillMax.toFixed(1)}), later never faster than ${o.fast.toFixed(1)} m/s`);
  if (V) R.forEach((r, i) => { const f = fin(r), q = []; for (const [k, w] of [['tr', 'trW'], ['he', 'heW'], ['li', 'liW']]) if (f[k] > IN) q.push(f[w] + ' ' + (f[k] * 100).toFixed(0)); for (const k of jb(f)) q.push(k + ' ' + f.j[k].toFixed(0)); if (f.ext < .95) q.push('heap ' + f.ext.toFixed(2)); if (Math.min(f.up.pel, f.up.che) > .22 || f.up.hea > .5 || f.up.foot > .3 || f.up.hand > .35) q.push('up ' + JSON.stringify(f.up, (k, v) => typeof v == 'number' ? +v.toFixed(2) : v)); if (q.length || r.still > 3 || r.fast > 2) console.log('    ', i, `sx${r.ap.sx} b${r.ap.b}`, 'lie ' + f.lie.toFixed(1), 'still ' + r.still.toFixed(1), 'fast ' + r.fast.toFixed(1) + ' ' + r.fq, q.join('; ')) });
}
if (!DUMP) {
  /* what a body may do, over all of them together; the worst single one has its own limit */
  const A = Object.values(all).flatMap(a => a.R), F = A.map(r => r.S.at(-1)), n = A.length, pc = (c, m = n) => 100 * c / Math.max(1, m), num = f => F.filter(f).length, top = f => Math.max(...F.map(f)), jb = s => Object.keys(LIM).filter(k => s.j[k] > LIM[k] + 5);
  const way = A.flatMap(r => r.S.filter(s => s.t > .2)), W = f => pc(way.filter(f).length, way.length), cm = v => (v * 100).toFixed(1) + ' cm', p1 = v => v.toFixed(1) + '%';
  /* (an arm someone lies on is pressed a little into them) */
  const inT = num(s => s.tr > (/thigh|shin|foot/.test(s.trW) ? IN : .065)), leg = top(s => /thigh|shin|foot/.test(s.trW) ? s.tr : 0);
  ok(pc(inT) <= 3 && leg < .07, `at rest no leg lies in the trunk (${inT} of ${n} bodies have a limb in it, a leg ${cm(leg)} at the deepest)`);
  const lh = s => s.he > IN && /thigh|shin|foot/.test(s.heW);
  ok(num(lh) == 0 && pc(num(s => s.he > IN)) <= 2 && top(s => s.he) < .07 && W(s => s.he > IN) < .5, `no leg lies in the head, nothing else either, nor on the way down (${num(lh)} legs, ${num(s => s.he > IN)} arms of ${n}, deepest ${cm(top(s => s.he))}, ${p1(W(s => s.he > IN))} of the time)`);
  ok(W(s => s.tr > .07) < 2, `nor in the trunk on the way down (${p1(W(s => s.tr > .07))} of the time)`);
  ok(pc(num(s => s.li > IN)) <= 4 && top(s => s.li) < .1, `limbs lie beside and across each other, not through (${num(s => s.li > IN)} of ${n}, deepest ${cm(top(s => s.li))})`);
  { const b = num(s => jb(s).length); ok(pc(b) <= 4, `no knee, hip, back, neck or elbow is bent further than a person's (${b} of ${n})`); ok(W(s => jb(s).length) < 6, `nor on the way down (${p1(W(s => jb(s).length))} of the time)`) }
  { const b = num(s => s.ext < .85); ok(pc(b) <= 3, `nobody ends folded up in a heap (${b} of ${n})`) }
  { const b = num(s => Math.min(s.up.pel, s.up.che) > .22 || s.up.hea > .5 || s.up.foot > .4 || s.up.hand > .45); ok(pc(b) <= 5, `nothing is held up in the air (${b} of ${n})`) }
  if (!ONLY) {
    const o = all.struck.o, h = all.height.o, f = Object.entries(all).filter(([k]) => !/slope|thrown/.test(k)).map(([k, a]) => [a.o.fast, k]).sort((a, b) => b[0] - a[0])[0];
    ok(o.vy > 3 && o.down < .9, `a body drops as things drop (${o.vy.toFixed(1)} m/s when it lands, down after ${o.down.toFixed(2)} s; from a height ${h.vy.toFixed(1)} m/s)`);
    ok(o.still < 2.4 && o.stillMax < 3.6, `and lies still ${o.still.toFixed(1)} s after the blow (the last after ${o.stillMax.toFixed(1)} s)`);
    ok(f[0] < 12, `and none is thrown about by its own joints (${f[0].toFixed(1)} m/s after the first 1.6 s, ${f[1]})`);
  }
}
console.log(((Date.now() - T0) / 1000).toFixed(0) + ' s' + (DUMP ? '' : bad ? ', FAILED ' + bad : ', all good')); process.exit(bad ? 1 : 0);
