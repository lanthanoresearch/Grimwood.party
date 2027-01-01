// What people carry, seen on them (docs/work/slots.md rule 8), without a browser: the game's own poses, clothes and things, drawn by the
// software renderer of the clothes test (lib-body-raster). Also says how deep a hanging thing goes into the body or the clothes.
// Usage: node scripts/shots-slots.mjs out.png load=full,gat ol=0,5,2 body=man poses=stand,walk,run,crouch,prone views=back,side,front
//   load: what they have (LOADS below). cell=WxH px=pixels per metre, mid=back|hips. test: no picture, only the depths, fails when too deep
import {bootNode} from './lib-node-game.mjs';
import {skin, camera, frame, draw, png, hangOf, groundUnder} from './lib-body-raster.mjs';
import {LOOK_JS, BODIES, apOf, morphW} from './lib-cloth.mjs';
const arg = (k, d = '') => (process.argv.find(a => a.startsWith(k + '=')) || k + '=' + d).slice(k.length + 1), has = k => process.argv.includes(k);
const T = k => `{id:${7e5 + (T.n = (T.n || 0) + 1)},k:'${k}',ammo:2,fuel:200}`, B = (...a) => `[${a.map(T)}]`;
const LOADS = {
  none: '{}', walkie: '{pk:{walkie:1}}', walkaim: `{tool:${T('shotgun')},back:${T('axe')},pk:{walkie:1}}`, walkgun: `{back:${T('shotgun')},pk:{walkie:1}}`, back: `{back:${T('shotgun')}}`, rifle: `{back:${T('rifle')}}`, riflein: `{tool:${T('rifle')},pk:{rf:3}}`, full: `{tool:${T('axe')},back:${T('shotgun')},hip:${B('revolver', 'knife')},pk:{med:1,fg:3,hf:3,tq:0,sg:4}}`, belt: `{hip:${B('decoy', 'flash')},pk:{med:2,tq:1,hf:2,rv:3},back:${T('axe')}}`,
  gat: `{back:${T('lmg')},tool:${T('axe')},pk:{med:1,fg:2}}`, fork: `{back:${T('fork')},pk:{med:1,fg:3}}`, spear: `{back:${T('spear')}}`, bat: `{back:${T('bat')}}`, bar: `{back:${T('bar')}}`, machete: `{back:${T('machete')}}`, axe: `{back:${T('axe')}}`,
  two: `{back:${T('axe')},tool:${T('shotgun')},fh:{k:'flaregun'},pk:{fg:3,med:1},hip:${B('revolver', 'decoy')}}`, gun: `{tool:${T('shotgun')},pk:{med:1,fg:3}}`, reachb: `{tool:${T('shotgun')},back:${T('axe')},act:'back'}`, reachh: `{tool:${T('shotgun')},hip:${B('flash')},pk:{fg:3},act:'belt'}`,
};
const V = {back: [0, -.05, 1], front: [.2, -.05, -1], side: [-1, -.05, .05], left: [1, -.05, .05], backq: [-.6, -.1, .8], frontq: [.7, -.1, -.8], top: [.1, -.95, .2]};
const loads = arg('load', 'full').split(','), ols = arg('ol', '0').split(',').map(Number), bodies = arg('body', 'man').split(','), poses = arg('poses', 'stand').split(','), views = arg('views', 'back,side,front').split(','), [cw, ch] = arg('cell', '250x370').split('x').map(Number), px = +arg('px', 185);
const g = await bootNode({role: 'h', seed: 7}); await g.E('window.__FIT=1;0'); await g.E(LOOK_JS);
await g.E(`surf=()=>300;WB.fake=null;{const h=G.me;window.__X=[h.pos[0],300,h.pos[2]];for(const e of G.ents)if(e!==h){e.ai=null;e.pos=[h.pos[0]+300+e.id*5,300,h.pos[2]+200]}}
 window.__go=(ap,L,pose)=>{const h=G.me;Object.assign(h,{ap,state:'ok',pos:[...__X],vel:[0,0,0],yaw:0,look:0,en:enMax(h),crouch:0,prone:false,tool:null,lt:null,back:null,wt:null,hip:[],fh:null,act:null,use:null,anim:null,limb:[1,1,1,1]});h.pk={med:0,rv:0,sg:0,tq:0,hf:0};
  const o={...L},act=o.act;delete o.act;Object.assign(h.pk,o.pk);delete o.pk;Object.assign(h,o);refreshHold(h);h.rig.first=1;IN.yaw=0;IN.pitch=0;IN.st=pose=='prone'||pose=='crawl'?2:0;
  const I={stand:{},walk:{fwd:1},run:{fwd:1,run:1},crouch:{crouch:1},crouchwalk:{crouch:1,fwd:1},prone:{},crawl:{fwd:1},aim:{aim:1}}[pose]||{},n={stand:30,walk:37,run:34,crouch:36,crouchwalk:44,prone:60,crawl:80,aim:30}[pose]||30;
  for(let i=0;i<n;i++){IN.d=I;T0+=1/30;h.en=enMax(h);h.life=100;logic(1/30)}if(act){h.act={k:'swap',sl:act,t:0,len:SLOT_T[act]*4,w:1,c:act=='belt'?1:0};for(let i=0;i<16;i++){h.act.len=1e3;h.act.t=450;T0+=1/30;logic(1/30)}}IN.st=0;
  const pr=[],cv=CAMV.hide;CAMV.hide=null;heldProps(h,pr);const c=[];carriedProps(h,h.rig.w,c);CAMV.hide=cv;const hung=new Set(c.map(x=>x.m+x.p));h.act=null;
  return{B:Array.from(h.rig.B),k:h.rig.k,pr:pr.map(x=>({m:x.m,p:x.p,R:qM(x.q),s:x.s||[1,1,1],h:hung.has(x.m+x.p)?1:0}))}};
 window.__mesh=k=>MS[k]&&MS[k].cpu?{v:Float32Array.from(MS[k].cpu.v),i:Uint32Array.from(MS[k].cpu.i)}:null;
 window.qM=q=>{const[x,y,z,w]=q;return[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]};0`);
const HU = await g.E(`({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv,idx:HUM.cpu.idx,lods:HUM.lods,T:COV_T,B:COV_B})`), HG = await g.E('({H:HANG,J:HJ,hand:[handEnd("L"),handEnd("R")],thumb:[thumbEnd("L"),thumbEnd("R")]})');
const MC = {}, mesh = async k => MC[k] ||= await g.E(`__mesh('${k}')`) || {v: [], i: []};
const rows = bodies.flatMap(b => ols.flatMap(o => loads.map(l => [b, o, l]))), cols = poses.flatMap(p => views.map(v => [p, v])), SW = cols.length * cw, SH = rows.length * ch, rgb = new Uint8Array(has('test') ? 0 : SW * SH * 3).fill(30); let bad = 0;
for (const [r, [bn, ol, ln]] of rows.entries()) {
  const A = await apOf(g, Object.fromEntries(BODIES)[bn], {ol, hat: 0, f: 0}), L = await g.E(`__look(cleanAp(${JSON.stringify(A)}),0)`), mw = await morphW(g, A), n = HU.n, tuck = new Float32Array(n), bias = new Float32Array(n);
  if (L.c) for (let i = 0; i < n; i++) { tuck[i] = L.c.V[i * 4] / 255 * HU.T; bias[i] = L.c.V[i * 4 + 1] / 255 * HU.B }
  const lods = L.c ? L.lods : HU.lods, bix = (L.c ? L.c.ix : HU.idx).subarray(lods[1][0], lods[1][0] + lods[1][1]);
  for (const [pi, pose] of poses.entries()) {
    const s = await g.E(`__go(cleanAp(${JSON.stringify(A)}),${LOADS[ln]},'${pose}')`), Bm = Float32Array.from(s.B), b = skin({...HU}, Bm, mw, tuck), o = L.o && skin({...L.o, n: L.o.u8.length / 44}, Bm, mw, null, hangOf(HG, groundUnder(pose, b.P)));
    const things = []; for (const q of s.pr) { const m = await mesh(q.m), P = new Float32Array(m.v.length / 4), N = new Float32Array(m.v.length / 4); for (let i = 0; i < m.v.length / 12; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = q.p[k]; for (let j = 0; j < 3; j++) { P[i * 3 + k] += q.R[j * 3 + k] * m.v[i * 12 + j] * q.s[j]; N[i * 3 + k] += q.R[j * 3 + k] * m.v[i * 12 + 3 + j] } } things.push({P, N, i: m.i, m: q.m, h: q.h, q}) }
    /* how much of what hangs is inside the body or the clothes: skin points inside its box, 8 mm or more from every side of it */
    for (const t of things.filter(t => t.h)) {
      const m = await mesh(t.m), lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < m.v.length; i += 12) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.v[i + k]); hi[k] = Math.max(hi[k], m.v[i + k]) }
      let c = 0, w = 0, tot = 0; for (const X of [b.P, o && o.P]) if (X) for (let i = 0; i < X.length; i += 3) { const d = [0, 1, 2].map(k => X[i + k] - t.q.p[k]), l = [0, 1, 2].map(j => (d[0] * t.q.R[j * 3] + d[1] * t.q.R[j * 3 + 1] + d[2] * t.q.R[j * 3 + 2]) / t.q.s[j]), e = Math.min(...[0, 1, 2].map(k => Math.min(l[k] - lo[k], hi[k] - l[k]))); if (e > .008) { c++; w = Math.max(w, e) } }
      if (c) { console.log(`${bn} ol${ol} ${ln} ${pose}: ${t.m} ${c} points, ${(w * 100).toFixed(1)} cm`); if (w > +arg('max', '.03')) bad++ }
    }
    if (has('test')) continue;
    for (const [vi, vn] of views.entries()) {
      const c = pi * views.length + vi, lying = /prone|crawl/.test(pose), mid = [0, 1, 2].map(a => { let lo = 1e9, hi = -1e9; for (let i = a; i < b.P.length; i += 3) { lo = Math.min(lo, b.P[i]); hi = Math.max(hi, b.P[i]) } return (lo + hi) / 2 });
      if (arg('mid') == 'hips') for (let k = 0; k < 3; k++) mid[k] = Bm[k] * 0 + Bm[4 + k] * .98 + Bm[12 + k];
      const yw = Math.atan2(Bm[8], Bm[10]), v0 = lying && vn == 'back' ? V.top : V[vn], d = [v0[0] * Math.cos(yw) + v0[2] * Math.sin(yw), v0[1], v0[2] * Math.cos(yw) - v0[0] * Math.sin(yw)], l = Math.hypot(...d), C = camera(d.map(x => x / l), mid, cw, ch, px), F = frame(cw, ch);
      draw(F, C, b.P, bix, 0, {bias}); if (o) draw(F, C, o.P, L.o.idx, 1); things.forEach((t, i) => draw(F, C, t.P, t.i, 2 + i));
      const Lt = [0, 1, 2].map(k => .55 * C.R[k] + .55 * C.U[k] - .63 * C.D[k]), PAL = [[235, 90, 60], [90, 190, 235], [240, 200, 70], [180, 120, 230], [240, 130, 190], [120, 220, 140], [230, 230, 230]], KEY = ['lmg', 'shotgun', 'axe', 'med', 'flare', 'revolver', 'knife', 'fholster', 'flaregun', 'decoy', 'flash', 'tqr', 'shells', 'rounds'];
      for (let q = 0; q < cw * ch; q++) {
        const id = F.id[q]; if (id < 0) continue; const M = id == 0 ? b : id == 1 ? o : things[id - 2], ix = id == 0 ? bix : id == 1 ? L.o.idx : things[id - 2].i, t = F.tri[q], w = [F.u[q], F.v[q], 1 - F.u[q] - F.v[q]];
        const nn = [0, 1, 2].map(k => [0, 1, 2].reduce((a, j) => a + M.N[ix[t + j] * 3 + k] * w[j], 0)), e = (nn[0] * Lt[0] + nn[1] * Lt[1] + nn[2] * Lt[2]) / (Math.hypot(...nn) || 1) * (id > 1 ? 1 : F.fr[q] ? 1 : -1), sh = .28 + .72 * Math.max(0, e), col = id == 0 ? [150, 140, 130] : id == 1 ? [92, 120, 84] : PAL[Math.max(0, KEY.indexOf(things[id - 2].m)) % 7];
        const O = ((r * ch + (q / cw | 0)) * SW + c * cw + q % cw) * 3; for (let k = 0; k < 3; k++) rgb[O + k] = Math.min(255, col[k] * sh);
      }
    }
  }
}
if (g.errs.length) { console.log(g.errs[0].slice(0, 300)); bad++ }
if (!has('test')) { png(process.argv[2], SW, SH, rgb); console.log(process.argv[2], SW + 'x' + SH, 'rows', rows.map(r => r.join('/')).join(' '), '| columns', cols.map(c => c.join(':')).join(' ')) }
process.exit(has('test') && bad ? 1 : 0);
