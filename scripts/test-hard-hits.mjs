// Blows with force (owner message 279): 11d-blows, 88q-hard-hits. The game's simulation and rigs in Node, 60 frames a
// second, every joint of the one who strikes and the one who is struck. For everything one can strike with, both ways it
// comes: the body goes back, then hips, shoulders and arm one after the other, faster and faster; it lands where the rule
// says and when it did before; there it stops; the one struck goes with it in the same frame; nothing jumps; it hurts as
// much as it did. Also: at a run, crouched, tall and small, with only the left arm, past somebody, into a tree, in your own
// eyes, and on a page that has not been told yet what it met.
// Usage: node scripts/test-hard-hits.mjs [table]   (table: only the numbers)
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const TAB = process.argv.includes('table'), ok = (c, t) => { if (!c) { bad++; console.log('FAIL ' + t) } else if (!TAB) console.log('ok   ' + t) };
const S = nodeSim({seed: 'ARMS', land: 1, ai: 0, hunters: 2, rand: 4}), E = S.ev, J = S.json;
E(`RISK.k=0;canvas={clientWidth:1280,clientHeight:720};{const free=(q,R)=>{let k=maskAt(q[0],q[2],2)<.2&&maskAt(q[0],q[2],0)<.2;solids(q[0],q[2],12,c=>{for(const t of c.trees||[])if(Math.hypot(t.x-q[0],t.z-q[2])<R)k=0;for(const r of c.rocks)if(Math.hypot(r.x-q[0],r.z-q[2])<R)k=0});for(let s=-4;s<6;s+=1)if(Math.abs(terrainH(q[0],q[2]+s)-q[1])>.35)k=0;return k};
 for(let i=0;i<900&&!window.__p;i++){const a=i*2.4,r=20+i*.6,q=[Math.sin(a)*r,0,Math.cos(a)*r];q[1]=terrainH(q[0],q[2]);if(free(q,9))window.__p=q}}
 window.__set=o=>{const h=G.me,v=hunters().find(x=>x!==h),m=monsters()[0],D=o.D??1.25,at=o.at||__p;
  for(const e of[h,v]){Object.assign(e,{vel:[0,0,0],ground:true,wound:[0,0,0,0],limb:[1,1,1,1],brk:[0,0,0,0],life:100,en:100,act:null,use:null,anim:null,cd:0,stum:0,bal:0,dz:0,fl:0,state:'ok',lt:null,tool:null,usedE:0,pitch:0,prone:false,pr0:false,crouch:false,fallK:null,aq:0,hx:null,bkT:-99,deadT:0,gore:0,frozen:0,bv:o.v?1:0});e.rig.first=1;e.rig.rag=null;e.rig.mix=0;e.rig.blS=null}
  h.ap=cleanAp({...AP0,...(o.ap||{})});v.ap=cleanAp({...AP0});G.items.length=0;h.pos=[...at];h.yaw=h.look=0;v.pos=[at[0],0,at[2]+(o.vic=='h'?D:300)];v.pos[1]=terrainH(v.pos[0],v.pos[2]);v.yaw=v.look=Math.PI+(o.vyaw||0);
  m.ai=null;m.pos=[at[0],0,at[2]+(o.vic=='m'?D:320)];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.yaw=m.look=Math.PI;m.life=m.maxLife=5000;m.pain=0;m.stag=0;m.hx=null;m.state='ok';m.anim=null;m.rig.first=1;
  if(o.k)h.tool={id:9e5+(window.__n=(window.__n||0)+1),k:o.k,ammo:0};if(o.lt)h.lt={id:8e5+(window.__n=(window.__n||0)+1),k:o.lt,fuel:300,lit:1};if(o.one)h.limb=[1,0,1,1];refreshHold(h);refreshHold(v);window.__ev=[]};
 {const f=fxHook;fxHook=e=>{(window.__ev||(window.__ev=[])).push([window.__fr??-1,e.type,e.n??0,e.h??0]);return f(e)}}0`);
const JN = ['pel', 'nec', 'hea', 'shL', 'elL', 'wrL', 'haL', 'shR', 'elR', 'wrR', 'haR', 'anL', 'anR'];
/* one blow, every frame of it. o: {k, lt, vic: h|m, D: how far off, v: which way, ap, one: only the left arm, track: it stays in front while you run, guest} */
const rec = (o, I = {}, n = 84) => J(`(()=>{__set(${JSON.stringify(o)});const h=G.me,v=hunters().find(x=>x!==h),m=monsters()[0],T=${o.vic == 'm' ? 'm' : 'v'},I=${JSON.stringify(I)},out=[],JN=${JSON.stringify(JN)};S.fp=${!!o.fp};
  const run=(a,fr)=>{window.__fr=fr;${o.track ? `if(!T.hx&&T.life>99){T.pos=[h.pos[0],terrainH(h.pos[0],h.pos[2]+${o.D ?? 1.25}),h.pos[2]+${o.D ?? 1.25}]}` : ''}${o.fp ? `IN.yaw=0;IN.pitch=0;{const[c]=camFor(h,1/60);window.__c=c}` : ''}__frame(1/60,{...I,yaw:0,pitch:0,atk:a?1:0})};for(let i=0;i<45;i++)run(0,-1);const life=T.life;
  const snap=e=>{const W=e.rig.w,q={};for(const j of JN)q[j]=W[j];q.gL=W.grL;q.gR=W.grR;q.tw=Math.atan2(e.rig.P.Rc[6],e.rig.P.Rc[8]);q.hip=Math.atan2(e.rig.B[8],e.rig.B[10]);q.head=Math.atan2(e.rig.P.Rh[6],e.rig.P.Rh[8]);return JSON.parse(JSON.stringify(q))};
  for(let i=0;i<${n};i++){run(i==0,i);const a=h.anim;${o.guest ? `if(a&&a.hw!=null&&i<${o.guest})delete a.hw;` : ''}out.push({t:a?a.t:null,hit:a&&a.hit||0,w:a?a.w:null,hw:a&&a.hw,q:a&&a.q,p:[...h.pos],life:T.life,st:T.state,me:snap(h),vi:${o.vic ? 'snap(T)' : 'null'},eye:${o.fp ? '[...__c]' : 'null'},crouch:h.rig.crouch})}
  return{f:out,ev:__ev.filter(e=>e[0]>=0),hurt:life-out[out.length-1].life}})()`);
const sub = (a, b) => a.map((x, i) => x - b[i]), L = a => Math.hypot(...a), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const BL = J('BLOWS'), W = J('WPN');
const read = (r, k) => {
  const F = r.f, c = F.findIndex(q => q.hit), s = F[1].w ? 'R' : 'L', H = F.map(q => sub(q.me['ha' + s], q.p)), g = 'g' + s, l = BL[k].s == 'butt' ? 0 : BL[k].l, T = F.map((q, i) => H[i].map((x, j) => x + (q.me[g] ? q.me[g][j] * l : 0)));
  const v = H.map((p, i) => i ? L(sub(p, H[i - 1])) * 60 : 0), vt = T.map((p, i) => i ? L(sub(p, T[i - 1])) * 60 : 0), sg = s == 'R' ? 1 : -1, tw = F.map(q => q.me.tw * sg), hip = F.map(q => q.me.hip * sg);
  let jump = 0, ej = 0; for (let i = 2; i < F.length; i++) if (i != c && i != c + 1) /* (the stop itself is meant to be hard) */ for (const n of ['haL', 'haR', 'elL', 'elR']) { const e = [0, 1, 2].map(j => (F[i].me[n][j] - F[i].p[j]) - 2 * (F[i - 1].me[n][j] - F[i - 1].p[j]) + (F[i - 2].me[n][j] - F[i - 2].p[j])); jump = Math.max(jump, L(e)) }
  let still = 0; while (v[c + 1 + still] < (still ? 2.2 : v[c - 1] * .3 /* (a blade still sinks in a little) */) && still < 40) still++;
  /* when each part goes forward the fastest */const peak = a => { let b = 0, bi = 0; for (let i = Math.max(1, c - 12); i <= c; i++) if (a[i] - a[i - 1] > b) { b = a[i] - a[i - 1]; bi = i } return bi };
  return {c, s, t: (c + 1) / 60, v, vt, H, T, tw, hip, back: Math.min(...tw.slice(0, c + 1)), fore: tw[c], hipFore: hip[c], vlast: Math.max(v[c], v[c - 1]), vmax: Math.max(...v.slice(0, c + 1)), vtip: Math.max(vt[c], vt[c - 1]), v0: Math.min(...v.slice(c - 9, c - 2)), still, jump, pH: peak(hip), pS: peak(tw), head: Math.max(...F.slice(c - 6, c + 3).map(q => Math.abs(q.me.head))), hz0: Math.min(...H.slice(0, c).map(p => p[2]))};
};
const f = x => x.toFixed(2).padStart(6), LIST = ['none', 'knife', 'stick', 'torch', 'flash', 'bat', 'bar', 'machete', 'axe', 'fork', 'spear', 'rock', 'revolver', 'shotgun'], held = k => k == 'none' ? {} : k == 'torch' || k == 'flash' ? {lt: k} : {k};
console.log('             lands  hand m/s  tip m/s  back   fore (rad)  stands still  jump cm');
for (const k of LIST) for (const v of [0, 1]) {
  const far = BL[k].s == 'pole' ? 1.7 : 1.25, r = rec({...held(k), v, vic: 'h', D: far}), q = read(r, k), n = `${k}${v ? ', the other way' : ''}`, w = BL[k].w;
  console.log(`${(k + (v ? ' 2' : '')).padEnd(12)}${f(q.t)}   ${f(q.vlast)}   ${f(q.vtip)} ${f(q.back)} ${f(q.fore)}       ${f(q.still / 60)}      ${f(q.jump * 100)}`);
  if (TAB) continue;
  ok(q.c > 0 && q.t <= .334 + .05 && q.t > .22, `${n}: lands ${q.t.toFixed(2)} s after the button (it was .33)`);
  ok(q.back < -.2 && q.fore > .30, `${n}: the shoulders go back (${q.back.toFixed(2)}) and through (${q.fore.toFixed(2)})`);
  ok(q.pH <= q.pS, `${n}: the hips lead the shoulders (${q.pS - q.pH} frames)`);
  ok(q.vlast > ({pole: 5.5, axe: 6, butt: 6}[BL[k].s] || 7) && q.vlast > q.v0 * 1.8 && q.vlast > q.vmax * .8, `${n}: the hand is at its fastest as it lands (from ${q.v0.toFixed(1)} to ${q.vlast.toFixed(1)}, never more than ${q.vmax.toFixed(1)} m/s)`);
  if (BL[k].s == 'club' || BL[k].s == 'axe') ok(q.vtip > 15, `${n}: what strikes comes at ${q.vtip.toFixed(0)} m/s`);
  ok(q.still >= 2 && q.still <= 15, `${n}: there it stands still, ${(q.still / 60 * 1000).toFixed(0)} ms`);
  ok(q.head < .35, `${n}: the head stays on them (${q.head.toFixed(2)})`);
  ok(q.jump < .24, `${n}: no hand and no elbow jumps (${(q.jump * 100).toFixed(1)} cm)`);
  const at = n => r.ev.filter(e => e[1] == n), hs = r.ev.find(e => e[1] == 'struck'), base = W[k].d * 1.25 * E(`strOf(G.me)`);
  ok(hs && hs[0] == q.c && r.ev.some(e => e[1] == 'snd' && e[0] == q.c && /thud|stab/.test(e[2])), `${n}: heard and told in the frame it lands`);
  { const d = r.f[q.c - 1].life - r.f[q.c].life; ok(Math.abs(d - base) < .1 || Math.abs(d - base - 9) < .1 /* a bone broken */, `${n}: hurts as much as it did (${d.toFixed(1)})`) }
  const blood = r.ev.some(e => e[1] == 'blood' && e[0] == q.c), edged = /knife|machete|axe|fork|spear/.test(k); ok(edged ? blood : /bat|bar/.test(k) || !blood, `${n}: ${blood ? 'draws' : 'draws no'} blood`);
  /* where the striking part is against where they were struck */
  if (BL[k].s != 'butt') { const Q = r.f[q.c].q, d = Q ? Math.hypot(q.T[q.c][2] + (BL[k].s == 'fist' ? .08 : 0) - Q[0], q.T[q.c][1] - Q[1]) : 9; ok(d < .24, `${n}: it is on them, not in the air (${(d * 100).toFixed(0)} cm)`) }
  /* the one struck: in the same frame, the way it was struck */
  { const a = r.f[q.c - 1].vi, b = r.f[q.c].vi, z = r.f[q.c + 5].vi, m0 = L(sub(b.hea, a.hea)), m1 = z.hea[2] - a.hea[2] || 0, tn = Math.abs(z.head - a.head) + Math.abs(z.tw - a.tw); ok(m0 > .002 && (Math.abs(m1) > .03 || tn > .15), `${n}: whoever is struck goes with it at once (${(m0 * 100).toFixed(1)} cm in that frame, then ${(m1 * 100).toFixed(0)} cm, turned ${tn.toFixed(2)})`) }
}
if (!TAB) {
  const M = J(`(()=>{let o={};for(const k of ['none','stick','bar','axe','spear'])o[k]=k;return o})()`);
  for (const k of ['stick', 'axe', 'spear']) { const r = rec({k, vic: 'm', D: k == 'spear' ? 2.4 : 1.9}), q = read(r, k), a = r.f[q.c - 1].vi, z = r.f[q.c + 7].vi; ok(r.hurt > 1 && L(sub(z.hea, a.hea)) > .015, `the creature, ${k}: shows it (${(L(sub(z.hea, a.hea)) * 100).toFixed(0)} cm)`) }
  /* heavier things take longer and come from further back, quick ones stay quick */
  ok(BL.knife.t < BL.stick.t && BL.stick.t < BL.bat.t && BL.bat.t < BL.axe.t && Object.values(BL).every(b => b.t <= .345), 'the knife is quickest, the axe slowest, none much later than before');
  /* walking, running, crouched; men and women; tall and small; heavy; only the left arm */
  for (const [n, o, I] of [['walking', {track: 1}, {mz: 1}], ['running', {track: 1}, {mz: 1, run: 1}], ['crouched', {}, {stance: 1}], ['crouched and walking', {track: 1}, {stance: 1, mz: 1}], ['a small woman', {ap: {sx: 1, h: .83}, D: 1.05}, {}], ['a tall man', {ap: {h: 1.17}}, {}], ['a heavy man', {ap: {b: 1}}, {}], ['with only the left arm', {one: 1}, {}]])
    for (const k of ['none', 'bat', 'knife', ...(o.one ? [] : ['axe'])]) { const r = rec({...held(k), vic: 'h', ...o}, I), q = read(r, k); ok(q.c > 0 && q.vlast > 5.5 && q.fore - q.back > .5 && q.still >= 2 && q.jump < .30 && r.hurt > 0 && (!o.one || q.s == 'L'), `${n}, ${k}: ${q.vlast.toFixed(1)} m/s, turns ${(q.fore - q.back).toFixed(2)}, stands ${(q.still / 60 * 1000).toFixed(0)} ms, jump ${(q.jump * 100).toFixed(0)} cm`) }
  /* past them: on it goes, and pulls the body with it */
  for (const k of ['none', 'bat', 'axe', 'machete', 'spear']) { const a = read(rec({...held(k), vic: 'h'}), k), r = rec(held(k)), b = read(r, k); ok(r.f[b.c].hw === 0 && b.v[b.c + 1] > 3 && b.still == 0, `${k}, past everybody: it does not stop (${b.v[b.c + 1].toFixed(1)} m/s after)`); ok(Math.max(...b.tw) > Math.max(...a.tw) + .05, `${k}, past everybody: it pulls the body round further`) }
  /* a tree */
  E(`{let b=null;solids(__p[0],__p[2],60,c=>{for(const t of c.trees||[]){const r=t.r||.2,z=t.z-1.0-r,y=terrainH(t.x,z);if(r>.14&&r<.5&&!b&&Math.abs(y-terrainH(t.x,t.z))<.25&&Math.abs(y-terrainH(t.x,z-1))<.25&&rayTrunks([t.x,y+1.35,z],[0,0,1],1.3)!=null&&!propsAt(t.x,z).length)b=[t.x,y,z,rayTrunks([t.x,y+1.35,z],[0,0,1],1.3)]}});window.__tree=b}0`);
  const tree = J('__tree'); ok(!!tree, 'there is a tree to strike');
  if (tree) for (const [k, hw] of [['bat', 2], ['bar', 2], ['none', 2], ['machete', 3], ['axe', 3], ['stick', 2]]) { const r = rec({...held(k), at: [tree[0], tree[1], tree[2] + tree[3] - .6 - BL[k].l * .85]}), q = read(r, k), z = q.H.map(p => p[2]); ok(r.f[q.c].hw == hw && r.ev.some(e => e[1] == 'clank' && e[0] == q.c), `${k} into a tree: ${hw == 2 ? 'it bounces off' : 'it bites'}`); if (hw == 2) ok(z[q.c + 8] < z[q.c] - .04, `${k}: thrown back ${((z[q.c] - z[q.c + 8]) * 100).toFixed(0)} cm`); else ok(q.still >= 6, `${k}: stuck for ${(q.still / 60 * 1000).toFixed(0)} ms`) }
  /* a stab goes in a little further, sticks, and is pulled out */
  for (const k of ['knife', 'spear']) { const r = rec({k, vic: 'h', D: k == 'spear' ? 1.8 : 1.2}), q = read(r, k), z = q.H.map(p => p[2]); ok(z[q.c + 4] > z[q.c] + .005 && z[q.c + 16] < z[q.c] - .12, `${k}: in (${((z[q.c + 4] - z[q.c]) * 100).toFixed(1)} cm more), and out again`) }
  /* another page: the word of what it met comes with the next snapshot, 3 frames late: the arm waits there */
  { const r = rec({k: 'bat', vic: 'h', guest: 22}), q = read(r, 'bat'); ok(q.v[q.c + 1] < 2.5 && q.v[q.c + 2] < 2.5 && q.jump < .25, 'on another page the arm waits for the word of what it met, and nothing jumps') }
  /* in your own eyes: the hand comes into the picture, never onto the lens */
  for (const k of ['none', 'stick', 'axe', 'knife', 'shotgun', 'torch']) { const r = rec({...held(k), vic: 'h', fp: 1}), q = read(r, k); let near = 9; for (const x of r.f) for (const n of ['haL', 'haR', 'wrL', 'wrR']) near = Math.min(near, L(sub(x.me[n], x.eye))); const F = r.f[q.c], d = sub(F.me['ha' + q.s], F.eye); ok(d[2] > .2 && Math.abs(d[0] / d[2]) < 1.3 && Math.abs(d[1] / d[2]) < .95, `own eyes, ${k}: the hand is in the picture when it lands`); ok(near > .12, `own eyes, ${k}: no hand on the lens (${(near * 100).toFixed(0)} cm)`) }
  /* the knock of the view */
  const view = J(`(()=>{const D=[0,0,1],a=()=>{T0=5;blowKick(1,1,.5);let m=0;for(let i=0;i<30;i++){T0+=1/60;const[d,r]=blowView(D);m=Math.max(m,Math.hypot(d[0],d[1])+Math.abs(r))}const e=blowView(D);return[m,e[1]]};const s=S.shake,c=S.calm;S.fp=true;S.calm=0;S.shake=1;const x=a();S.shake=.3;const y=a();S.shake=0;const z=a();S.shake=1;S.calm=1;const w=a();S.shake=s;S.calm=c;return{x,y,z,w}})()`);
  ok(view.x[0] > .02 && view.x[0] < .09 && view.x[1] == 0, `the view is knocked ${(view.x[0] * 57.3).toFixed(1)} degrees and comes back`); ok(view.y[0] < view.x[0] * .4 && view.z[0] == 0 && view.w[0] == 0, 'less with less Camera shake, not at all with none or with Less motion');
}
console.log(bad ? bad + ' FAILED' : 'hard hits ok'); process.exit(bad ? 1 : 0);
