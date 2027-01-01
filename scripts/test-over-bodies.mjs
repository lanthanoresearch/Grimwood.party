/* Bodies are things in the way, and the steel tag of somebody torn apart lies by itself (owner message 248; 88p-over-bodies,
   52w-lost-tag). In Node, a minute or so:
   1. People and the creature walk, run and crawl over a body from any side: the feet never pass through it, the hips rise a
      little and come down again evenly, nobody is stopped, thrown up or left in the air, and it is a little slower.
   2. A body in a doorway stops nobody. One that is struck does not push whoever stands on it. One body lies on another.
   3. At a run a foot catches on it now and then, at a walk never.
   4. Torn apart: the tag lies near by, on the ground, clear of walls, things, water and the body; in reach the prompt is
      there, it says who it was, and every page has it in the same place, whoever joins late too.
   5. Every page's body comes to rest just as the host's.
   node scripts/test-over-bodies.mjs */
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const world = (o = {}) => { const S = nodeSim({seed: 9, land: 1, ai: 0, monsters: 1, hunters: 4, rand: 5, ...o});
  S.ev(`G.t=40;globalThis.RK=RISK.k;RISK.k=0;{const me=G.me,m=monsters()[0];globalThis.M_=m;m.ai=null;const H=hunters().filter(e=>e!==me);globalThis.V_=H[0];globalThis.U_=H[1];V_.pos=add(me.pos,[2.5,0,0]);V_.pos[1]=terrainH(V_.pos[0],V_.pos[2]);
    /* e at d before the middle of the body, going its way a */
    globalThis.__put=(e,a,d)=>{const c=bodyShape(V_).c;G.me=e;e.pos=[c[0]-sin(a)*d,0,c[2]-cos(a)*d];e.pos[1]=surf(e.pos[0],e.pos[2],V_.pos[1]+.6);e.vel=[0,0,0];e.wv=[0,0];e.yaw=e.look=a;e.state='ok';e.prone=0;e.rig.first=1;e.en=100;e.bal=0;e.stum=0;e.sfT=0;e.onB=0};
    globalThis.__look=(e,a)=>{const W=e.rig.w,s=bodyShape(V_),c=s.c;let pen=0,sw=0;for(const k of e.state=='crawl'||e.prone?['haL','haR']:['baL','baR'])if(W[k])for(const[a,b,r]of s.C)for(let i=0;i<=8;i++){const q=r-dist(mix3(a,b,i/8),W[k]);if(/ba/.test(k)&&e.rig.ft[k=='baR'?1:0].s<0)pen=max(pen,q);else sw=max(sw,q)}const g=terrainH(e.pos[0],e.pos[2]);
      return{r:e.pos[1]-surf(e.pos[0],e.pos[2],e.pos[1]+.5),air:!e.ground,pen,sw,al:(e.pos[0]-c[0])*sin(a)+(e.pos[2]-c[2])*cos(a),st:e.state,on:e.onB||0,v:hypot(e.vel[0],e.vel[2])}}}0`); return S };
const dead = (S, w = 'V_') => { S.ev(`killH(${w},'bled');0`); S.step(170) };
const over = (S, who, a, I, n) => { S.ev(`__put(${who},${a},1.7);0`); const o = {rise: 0, jump: 0, pen: 0, sw: 0, air: 0, vOn: 9, vOff: 0, end: 0}; let r = 0;
  for (let i = 0; i < n; i++) { S.step(1, {mx: Math.sin(a), mz: Math.cos(a), ...I}); const q = S.json(`__look(${who},${a})`); o.rise = Math.max(o.rise, q.r); o.jump = Math.max(o.jump, Math.abs(q.r - r)); r = q.r; o.pen = Math.max(o.pen, q.pen); o.sw = Math.max(o.sw, q.sw); o.air += q.air ? 1 : 0; if (q.on > .8) o.vOn = Math.min(o.vOn, q.v); o.vOff = Math.max(o.vOff, q.v); o.end = q.al } return o };
{ const S = world(); dead(S); ok(S.ev('!!V_.rig.rag.sleep'), 'a body lies still');
  for (const [n, who, I, len] of [['a walk', 'G.ents[0]', {}, 85], ['a run', 'G.ents[0]', {run: 1}, 50], ['on all fours', 'G.ents[0]', {stance: 2}, 175], ['the creature, walking', 'M_', {}, 70], ['the creature, running', 'M_', {run: 1}, 40]]) {
    if (who == 'M_') S.ev('{const e=G.ents[0];e.pos=[e.pos[0]+40,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}0');   // (out of its way: where the last crawl left them, it ran them down)
    const L = [0, 1.05, 2.1, 3.14, 4.2, 5.2].slice(0, I.stance ? 3 : 6).map(a => over(S, who, a, I, len)), mx = k => Math.max(...L.map(o => o[k])), mn = k => Math.min(...L.map(o => o[k]));
    ok(mx('pen') < .03 && mx('sw') < .06 && mx('air') == 0 && mn('end') > .9, `${n} over it: never through it (${mx('pen').toFixed(3)} m planted, ${mx('sw').toFixed(3)} on its way), never in the air, across every time (${mn('end').toFixed(1)} m on)`);
    ok(mx('rise') > .1 && mx('rise') < .4 && mx('jump') < (/creature, run/.test(n) ? .2 : .13), `  the hips rise ${mx('rise').toFixed(2)} m, at most ${mx('jump').toFixed(3)} in a step`);
    if (n == 'a walk') ok(mn('vOn') < .8 * mx('vOff') && mn('vOn') > .3 * mx('vOff'), `  slower on it (${mn('vOn').toFixed(2)} of ${mx('vOff').toFixed(2)} m/s)`) }
  /* struck while somebody stands on it */
  S.ev('__put(U_,0,0);0'); S.step(20); const p0 = S.json('U_.pos'); S.ev('bodyStruck(M_,V_,60,[1,.2,0],bodyMid(V_));0'); let mj = 0, y = p0[1]; for (let i = 0; i < 60; i++) { S.step(1); const q = S.json('U_.pos'); mj = Math.max(mj, Math.abs(q[1] - y)); y = q[1] } const p1 = S.json('U_.pos');
  ok(Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) < .05 && mj < .12, `struck, it does not push whoever stands on it (${Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(3)} m, ${mj.toFixed(3)} up or down in a step)`);
  /* a second one falls on the first: dropped squarely on another body it may come to rest on it or slip off it to the
     ground; where it ends up hangs on the dice of the fall (how the first lies, which way the fall leans), so this is
     judged over six falls from six headings (G-60): each must come to rest, none may pass through the other, and some
     must end up resting on it */
  const falls = [];
  for (let k = 0; k < 6; k++) {
    S.ev(`{const c=bodyShape(V_).c;Object.assign(U_,{state:'ok',st:0,life:100,vel:[0,0,0],deadT:0,frozen:0,how:null,headless:0,maul:null,fallK:null,ground:true});U_.rig.rag=null;U_.rig.first=1;U_.yaw=U_.look=${k}*1.05;U_.pos=[c[0],0,c[2]];U_.pos[1]=surf(c[0],c[2],V_.pos[1]+.5)}0`);
    S.step(5); dead(S, 'U_'); S.step(120);
    falls.push(S.json(`(()=>{const a=bodyShape(U_),b=bodyShape(V_);let m=0;for(const[p,q,r]of a.C)for(const[s,t,u]of b.C)for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const x=mix3(p,q,i/4),y=mix3(s,t,j/4);m=max(m,r+u-dist(x,y))}return{m,z:!!(U_.rig.rag.sleep||U_.frozen)/* (either way it no longer moves at all) */,up:a.y1-b.y1}})()`));
  }
  console.log('     falls: ' + falls.map(q => `${q.up >= 0 ? '+' : ''}${q.up.toFixed(2)} m, ${q.m.toFixed(2)} pressed, ${q.z ? 'still' : 'MOVING'}`).join('; '));
  const on = falls.filter(q => q.z && q.up > .03).length, worst = Math.max(...falls.map(q => q.m));
  ok(falls.every(q => q.z && q.m < .2), `a second one comes to rest on it or beside it (all ${falls.length} lie still; pressed together at most ${worst.toFixed(2)} m)`);
  ok(on >= 2, `some of them come to rest on it (${on} of ${falls.length})`);
  S.ev('G.me=G.ents[0];0'); const L = [0, 1.5, 3].map(a => over(S, 'G.ents[0]', a, {run: 1}, 60)); ok(L.every(o => o.end > .9 && !o.air && o.jump < .16), `and both are stepped over (${L.map(o => o.rise.toFixed(2)).join(', ')} m up)`) }
{ /* a doorway */ const S = world(); const h = S.json(`(()=>{const r=REGL.find(r=>r.t=='cabin'||r.t=='barn');if(!r)return null;const D=toW(r,0,HOUSE[r.t].l),I_=toW(r,0,HOUSE[r.t].l-2);globalThis.HS=r;return{t:r.t,D,a:atan2(I_[0]-D[0],I_[1]-D[1])}})()`);
  if (h) { S.ev(`V_.pos=[${h.D[0]},0,${h.D[1]}];V_.pos[1]=surf(${h.D[0]},${h.D[1]},HS.h+.4);V_.yaw=${h.a}+PI/2;0`); S.step(3); dead(S); const r = [];
    for (const [w, I] of [['G.ents[0]', {}], ['G.ents[0]', {run: 1}], ['G.ents[0]', {stance: 2}], ['M_', {}]]) { S.ev(`{const e=${w},a=${h.a};__put(e,a,0);e.pos=[${h.D[0]}-sin(a)*2,0,${h.D[1]}-cos(a)*2];e.pos[1]=surf(e.pos[0],e.pos[2],HS.h+.5)}0`); S.step(I.stance ? 160 : 90, {mx: Math.sin(h.a), mz: Math.cos(h.a), ...I}); r.push(S.ev(`{const e=${w};(e.pos[0]-(${h.D[0]}))*sin(${h.a})+(e.pos[2]-(${h.D[1]}))*cos(${h.a})}`)) }
    ok(r.every(x => x > .5), `a body in the doorway of a ${h.t} stops nobody (${r.map(x => x.toFixed(1)).join(', ')} m in)`) } }
{ /* tripping */ const S = world(); dead(S); S.ev('RISK.k=RK;{const f=fall;globalThis.__f=0;globalThis.__s=0;fall=(e,w)=>{__f++;return f(e,w)}}0'); const N = 90; let n = 0, w = 0;
  for (let i = 0; i < N; i++) { S.ev(`{const e=G.ents[0];e.state='ok';__put(e,${i % 6}*1.05,1.9);e.vel=[sin(e.yaw)*5,0,cos(e.yaw)*5];e.wv=[e.vel[0],e.vel[2]];e.life=100;e.rig.rag=null}0`); let t = 0; for (let k = 0; k < 5; k++) { S.step(5, {mx: Math.sin((i % 6) * 1.05), mz: Math.cos((i % 6) * 1.05), run: 1}); if (S.ev("G.ents[0].stum>.3||G.ents[0].state=='down'")) t = 1 } n += t }
  for (let i = 0; i < 25; i++) { S.ev(`__put(G.ents[0],${i},1);0`); for (let k = 0; k < 5; k++) { S.step(9, {mx: Math.sin(i), mz: Math.cos(i)}); if (S.ev("G.ents[0].stum>.3||G.ents[0].state=='down'")) { w++; break } } }
  ok(n > 0 && n < N * .2 && w == 0, `at a run a foot catches ${n} times in ${N}, at a walk ${w} in 25`) }
{ /* the lost tag */ const S = world(); let R = [], m = 0;
  for (let i = 0; i < 12; i++) { const s = 'S' + i; S.ev(`{const a=${i}*1.7,r=40+${i}*23,v=V_;v.state='ok';v.rig=new Rig(false);v.tagAt=null;v.tagNo=0;v.headless=0;v.maul=null;v.frozen=0;v.deadT=0;v.stir=0;v.pos=[sin(a)*r,0,cos(a)*r];v.pos[1]=surf(v.pos[0],v.pos[2],200);v.vel=[0,0,0];v.wL=null;v.under=0}0`); S.step(2); S.ev(`killH(V_,${i % 2 ? "'head'" : "'bled'"});${i % 2 ? 'V_.headless=1' : 'V_.maul={torso:200}'};0`); S.step(60);
    const q = S.json(`(()=>{const v=V_,p=v.tagAt;if(!p)return{w:v.under>.5};const n=v.rig.w.nec||v.rig.w.che,s=bodyShape(v);const cl=collide([p[0],p[1]+.03,p[2]],.1);return{d:dist2(p,n),g:p[1]-surf(p[0],p[2],p[1]+.3),wl:waterAt(p[0],p[2])!=null&&waterAt(p[0],p[2])>p[1],c:hypot(cl[0]-p[0],cl[2]-p[2]),b:min(...s.C.map(([a,b,r])=>min(dist(a,p),dist(b,p))-r))}})()`); if (q.d == null) { m++; if (!q.w) R.push({none: 1}); continue } R.push(q) }
  const G_ = R.filter(q => q.d); ok(G_.length >= 7 && G_.length + 2 >= R.length, `the tag of somebody torn apart lies by itself (${G_.length} of 12; else it stays on them)`);
  ok(G_.every(q => q.d > .3 && q.d < 3.2 && Math.abs(q.g) < .03 && !q.wl && q.c < .02 && q.b > 0), `  near them (${Math.min(...G_.map(q => q.d)).toFixed(1)} to ${Math.max(...G_.map(q => q.d)).toFixed(1)} m), on the ground, out of water, walls and the body`) }
{ /* however they lie: from every side, face down, up in a branch, in the water below, and under somebody else */ const S = world(); S.ev('G.items=[];0'); dead(S);
  const from = (a, d, up) => S.json(`(()=>{const e=G.ents[0],p=tagBodyPos(V_);e.pos=[p[0]+sin(${a})*${d},p[1]+${up},p[2]+cos(${a})*${d}];e.state='ok';e.look=e.yaw=atan2(p[0]-e.pos[0],p[2]-e.pos[2]);e.pitch=${up} < -1?.35:-.8;const x=tagFor(e);return x&&x.b.name})()`);
  S.ev("V_.name='V';U_.name='U';0"); const all = (up, d = 1.8) => [0, 1, 2, 3, 4, 5, 6, 7].filter(k => from(k * .785, d, up) == 'V').length;
  const flat = all(-.1), tree = all(-2.1, 1.2), low = all(1.3, 1.2); S.ev('for(const k of ["che","nec","hea","pel"])V_.rig.w[k]&&(V_.rig.w[k][1]-=.08);0'); const face = all(0);
  S.ev(`U_.pos=[...V_.pos];U_.rig.w=V_.rig.w;U_.state='dead';V_.tagK={};U_.tagK={[G.ents[0].id]:1};0`); const under = all(-.1);
  ok(flat == 8 && face == 8 && under == 8 && tree >= 6 && low >= 6, `the tag of the dead can be looked at however they lie (from 8 sides: ${flat}, pressed flat ${face}, up in a tree ${tree}, in the water below ${low}, under another whose name is known ${under})`) }
{ const S = world(); S.ev("V_.name='Samantha Q';G.items=[];0"); dead(S); const near = (d, y) => S.json(`(()=>{const e=G.ents[0],p=tagPos(V_);G.me=e;e.pos=[p[0]+${d},0,p[2]];e.pos[1]=surf(e.pos[0],e.pos[2],p[1]+.5);e.state='ok';e.look=e.yaw=atan2(-1,0)+${y};e.pitch=-.3;G.items=[];const x=tagFor(e);return x?{a:x.a,b:x.b===V_,p:dist(x.p,p)}:null})()`);
  ok(!S.ev('!!V_.tagAt') && near(1.9, 0), 'whole, it stays round their neck and is looked at there'); S.ev('V_.headless=1;V_.tagNo=0;0'); S.step(5); ok(S.ev('!!V_.tagAt'), 'the head gone, it lies in the grass');
  const L = [[1, 0], [2, 0], [2, .8], [1.5, -.9]].map(([d, y]) => near(d, y)); ok(L.every(x => x && x.b && x.p < .01), 'within a couple of metres, looking about: there it is'); ok(!near(6, 0), 'from six metres it is not');
  S.ev("G.ents[0].state='ok';0"); near(1, 0); S.step(50, {use: 1}); ok(S.ev('G.ents[0].fnd&&G.ents[0].fnd.id==V_.id'), 'held: read, and it was theirs');
  S.ev("U_.pos=add(G.ents[0].pos,[.6,0,0]);U_.state='down';0"); S.step(2); ok(!S.ev('tagFor(G.ents[0])&&tagFor(G.ents[0]).b===U_'), 'somebody knocked down and alive has no tag to look at');
  /* over the net, and to somebody who comes late */
  const C = world(), w = S.json('packEnt(V_)'); C.ev(`unpack(${JSON.stringify(w)},1);0`); ok(JSON.stringify(C.json('V_.tagAt')) == JSON.stringify(S.json('V_.tagAt')), 'on every page it lies in the same place');
  C.ev(`V_.tagAt=null;for(const e of G.ents)e.rig.update(e,.03,surf);applyFull(${JSON.stringify(S.json('fullState()'))});0`); ok(JSON.stringify(C.json('V_.tagAt')) == JSON.stringify(S.json('V_.tagAt')), 'and for whoever joins late');
  /* the same body on every page */
  const X = world({rand: 77}), H = world({rand: 3}); H.ev('G.setup.solo=false;globalThis.__lay=[];{const f=fxHook;fxHook=e=>{if(e.type=="lay")__lay.push(e);return f(e)}}0'); dead(H); X.ev('G.setup.solo=false;0'); dead(X); X.ev('V_.rig.rag.told=1;G.host=0;0');
  const far = () => Math.max(...['pel', 'hea', 'baL', 'haR'].map(k => { const a = H.json('V_.rig.w.' + k), b = X.json('V_.rig.w.' + k); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) })), d0 = far(); const ev = H.json('__lay'); ok(ev.length == 1, 'the host says once how it lies');
  let mv = 0, l = X.json('V_.rig.w.pel'); X.ev(`fxHook(${JSON.stringify(ev[0])});0`); for (let i = 0; i < 110; i++) { X.ev('G.t+=1/30;V_.rig.update(V_,1/30,surf);0'); const p = X.json('V_.rig.w.pel'); mv = Math.max(mv, Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2])); l = p }
  ok(far() < .01 && mv < .1, `the others' settles into just that (${d0.toFixed(2)} m apart, then ${far().toFixed(3)}; at most ${mv.toFixed(3)} m a step)`) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
