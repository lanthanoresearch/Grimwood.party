// The name tags people wear (src/js/14t-tags.js), measured in Node: no browser, no pictures.
//   1. On every garment, on every kind of body, in the game's own poses (standing, running, crouching, crawling, dead, in the
//      creature's hands): the cloth tag lies on the outermost cloth. Nothing of what it lies on comes out through it (more
//      than the depth help covers; a poncho that folds up over itself may lie over the tag), and it never floats off. It keeps its size (TAG.w x TAG.h).
//   2. The steel tag: on the chest or before it, never in it; it swings and comes to rest, never winds itself up.
//   3. Names: long ones go on two lines where that makes them bigger, or get smaller, then are cut with a dot; every script stays whole characters.
// Usage: node scripts/test-tags.mjs [full] [verbose]
import {bootNode} from './lib-node-game.mjs';
import {skin, hangOf, groundUnder} from './lib-body-raster.mjs';
import {POSES_JS, BODIES, apOf, morphW, posesOf} from './lib-cloth.mjs';
const full = process.argv.includes('full'), verbose = process.argv.includes('verbose');
const g = await bootNode({role: 'h', seed: 7});
let bad = 0; const abs = Math.abs; const ok = (c, s) => { if (!c) bad++; if (!c || verbose) console.log(c ? '  ok  ' : '  BAD ', s) };
await g.E('window.__FIT=1;0'); await g.E(POSES_JS);

/* 3: fitting a name (a letter is as wide as .55 of its size here) */
const fit = await g.E(`(()=>{const w=(t,z)=>[...t].length*z*.55;return['Max','Robin Hale','Christopher W.','Wolfgang Amadeus','林小雨','👩‍👩‍👧 mum of three girls','ééééééééééééééééééé'].map(n=>[n,...tagFit(n,350,70,40,w),w(...tagFit(n,350,70,40,w))])})()`);
for (const [n, t, z, w] of fit) ok(w <= 351 && z >= 40 && z <= 70 && (t == n || t.endsWith('.') && t.length > 3), `"${n}" -> "${t}" at ${z}`);
ok(fit[0][2] == 70 && fit[2][1] == 'Christopher W.', 'short names large, longer ones smaller before they are cut');

/* on two lines (owner message 248: big enough to read) */
const two = await g.E(`(()=>{const w=(t,z)=>[...t].length*z*.55;return['Max','Robin Hale','Samantha Q','Night Stalker','DarkWolf99xx','Bo-Katharina','a b'].map(n=>tagLines(n,362,140,84,w))})()`);
ok(two.every((l, i) => l.length < 3 && l.every(Boolean)) && two[0].length == 1 && two[3].length == 2 && two[4].length == 1 && two[3].join(' ') == 'Night Stalker', 'two lines where that makes the letters bigger: ' + JSON.stringify(two));

/* 1 */
const HU = await g.E(`({u8:HUM.cpu.vtx,mor:HUM.cpu.mor,n:HUM.nv,idx:HUM.cpu.idx.subarray(HUM.lods[0][0],HUM.lods[0][0]+HUM.lods[0][1])})`);
const HG = await g.E('({H:HANG,J:HJ,hand:[handEnd("L"),handEnd("R")],thumb:[thumbEnd("L"),thumbEnd("R")]})');
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* the triangles of a mesh at the front of the chest (by where they are at rest) */
const [TW, TH, NX, NY, [CX, CY]] = await g.E('[TAG.w,TAG.h,TAG.nx,TAG.ny,TAG.at]'), R1 = NX + 1, under = [CX - TW / 2 - .02, CX + TW / 2 + .02, CY - TH / 2 - .02, CY + TH / 2 + .02]; ok(TW > .14 && TH > .05, `the patch is ${TW} x ${TH} m`);   // the cloth right beneath the tag, and a little round it
const chest = (u8, ix, wear, own) => { const f = new Float32Array(u8.buffer, u8.byteOffset, u8.byteLength >> 2), on = i => f[i * 11] > -.2 && f[i * 11] < .1 && f[i * 11 + 1] > 1.2 && f[i * 11 + 1] < 1.5 && f[i * 11 + 2] > 0 && !(wear && [17, 22, 23].includes(u8[i * 44 + 16])), T = [], mid = (t, k) => (f[ix[t] * 11 + k] + f[ix[t + 1] * 11 + k] + f[ix[t + 2] * 11 + k]) / 3; for (let t = 0; t < ix.length; t += 3) if (!own || mid(t, 0) > under[0] && mid(t, 0) < under[1] && mid(t, 1) > under[2] && mid(t, 1) < under[3]) if (on(ix[t]) && on(ix[t + 1]) && on(ix[t + 2])) T.push(ix[t], ix[t + 1], ix[t + 2]); return T };
/* how far the outermost of these triangles lies beyond p along n (metres; null: nothing within r) */
function over(M, p, n, r) {
  let best = null;
  for (const [P, T] of M) for (let t = 0; t < T.length; t += 3) {
    const a = T[t] * 3; if (Math.abs(P[a] - p[0]) > .05 || Math.abs(P[a + 1] - p[1]) > .05 || Math.abs(P[a + 2] - p[2]) > .05) continue;
    const A = [P[a], P[a + 1], P[a + 2]], b = T[t + 1] * 3, c = T[t + 2] * 3, e1 = [P[b] - A[0], P[b + 1] - A[1], P[b + 2] - A[2]], e2 = [P[c] - A[0], P[c + 1] - A[1], P[c + 2] - A[2]], h = cross(n, e2), d = dot(e1, h); if (Math.abs(d) < 1e-12) continue;
    const s = sub(p, A), u = dot(s, h) / d, q = cross(s, e1), v = dot(n, q) / d; if (u < 0 || v < 0 || u + v > 1) continue;
    const k = dot(e2, q) / d; if (Math.abs(k) < r && (best == null || k > best)) best = k;
  }
  return best;
}
let folds = 0;
const looks = [0, 1, 2, 3, 4, 5, 6, 7], res = [];
const bodies = full ? BODIES : BODIES.filter(([n]) => ['man', 'heavywoman', 'thinwoman', 'tallheavyman'].includes(n));
for (const [bi, [bn, B]] of bodies.entries()) {
  const poses = (await posesOf(g, bn, B, null, true)).filter(p => p.n != 'rest' && !/swim|tread|inwater|wade/.test(p.n));
  const ap0 = await apOf(g, B), mw = await morphW(g, ap0);
  for (const ol of looks) for (const fine of full ? [0, 1] : [(ol + bi) & 1]) {
    if (!full && (ol + bi) % 2 && ol) continue;
    const ap = JSON.stringify({...ap0, ol, sc: 0, hat: ol == 2 ? 0 : 1});
    const L = await g.E(`(()=>{const ap=${ap};OUTF.dl=Infinity;const o=hasOutfit(ap)?(()=>{const q=outfitGen(ap,${fine});let r;while(!(r=q.next()).done);return r.value})():null;const S=tagSeat(o?[o.chest,tagBodyOf()]:[tagBodyOf()],tagShape(ap),ap.ol|0);window.__S=S;return{cpu:o&&o.cpu,S:S&&{near:S.near,chain:!!S.chain,n:S.pts.length}}})()`);
    ok(L.S && L.S.chain, `${bn} ${ol}: a seat for both tags`); if (!L.S) continue;
    const ow = L.cpu && {u8: L.cpu.u8, mor: L.cpu.mor, n: L.cpu.u8.length / 44}, To = ow && chest(ow.u8, L.cpu.idx, 1), Tb = chest(HU.u8, HU.idx, 0), oT = new Map([[Tb, chest(HU.u8, HU.idx, 0, 1)], ...(To ? [[To, chest(ow.u8, L.cpu.idx, 1, 1)]] : [])]);
    let up = -1, gap = 0, at = '', gt = '', wmin = 9, wmax = 0;
    for (const ps of poses) {
      const sb = skin(HU, ps.B, mw), M = [[sb.P, Tb]]; if (ow) { const gr = groundUnder(ps.n, sb.P); M.push([skin(ow, ps.B, mw, null, hangOf(HG, gr)).P, To]) }
      const V = await g.E(`((B)=>{const P=tagPose(__S,B,0,${ps.torn ? 1 : 0},hypot(B[32],B[33],B[34]));return __S.pts.map((_,i)=>[...P.subarray(i*6,i*6+6)])})(new Float32Array(${JSON.stringify([...ps.B])}))`);
      /* (the tag's own size, along its middle) */
      const w = Math.hypot(...sub(V[(NY >> 1) * R1], V[(NY >> 1) * R1 + NX])); wmin = Math.min(wmin, w); wmax = Math.max(wmax, w);
      /* its corners and the middles of its squares */
      const Q = V.map(v => [v.slice(0, 3), v.slice(3)]); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = V[j * R1 + i], b = V[j * R1 + i + R1 + 1]; Q.push([[0, 1, 2].map(k => (a[k] + b[k]) / 2), a.slice(3)]) }
      for (const [p, n] of Q) { if (n[1] < -.5) continue;/* (face down: nobody sees it) */ const d = over(M, p, n, .03); if (d == null) continue; const o = d > up ? over(M.map(([P, T]) => [P, oT.get(T)]), p, n, .03) : null; if (o != null && o > up) { up = o; at = ps.n } if (d > .013 && (o == null || o < d)) folds++; if (-d > gap) { gap = -d; gt = ps.n } }
    }
    res.push([bn, ol, fine, up, gap]);
    ok(up < (ol == 1 ? .028/* (a poncho in heaps on somebody lying there) */ : Math.min(.013, L.S.near)), `${bn} garment ${ol} ${fine ? 'fine' : 'light'}: cloth comes out ${(up * 1e3).toFixed(1)} mm past the tag (${at})`);
    ok(gap < .031/* (the edge that bridges an open coat) */, `${bn} garment ${ol}: at most ${(gap * 1e3).toFixed(1)} mm off the cloth (${gt})`);
    ok(wmin > TW * .8 && wmax < TW * 1.24, `${bn} garment ${ol}: ${(wmin * 100).toFixed(1)} to ${(wmax * 100).toFixed(1)} cm wide`);
  }
}

/* 2: the steel tag, standing, leaning, on the back, in a run and thrown about */
const sw = await g.E(`(()=>{const out={};const go=(name,rest,N,shake,s=4)=>{const e={},piv=[0,1.4,.1],up=norm(sub(piv,rest));let t=0,last=null,mv=0,inn=9,far=0;const L=dist(piv,rest);
  for(let i=0;i<s*60;i++){t+=1/60;const o=shake?mul([sin(t*9)*.05,abs(sin(t*11))*.06,t*4],1):[0,0,0],q=tagSwing(e,add(piv,o),add(rest,o),N,up,t);const d=sub(q,add(piv,o));inn=min(inn,dot(d,N)-dot(sub(rest,piv),N));far=max(far,abs(len(d)-L));if(i>s*60-30&&last)mv=max(mv,dist(last,d));last=d}
  out[name]={inn,far,mv,d:last,L}};
  go('stand',[0,1.29,.13],[0,.2,.98]);go('lean',[0,1.327,.0175],norm([0,-.75,.66]));go('back',[0,1.4,-.01],[0,1,0]);go('run',[0,1.29,.13],[0,.2,.98],1);return out})()`);
for (const [k, v] of Object.entries(sw)) { ok(v.inn > -.004, `steel tag, ${k}: never in the chest (${(v.inn * 1e3).toFixed(1)} mm)`); ok(v.far < .002, `${k}: the chain keeps its length`); if (k != 'run') ok(v.mv < 6e-4, `${k}: it comes to rest (${(v.mv * 1e3).toFixed(2)} mm a frame)`) }
ok(abs(sw.lean.d[2]) < .02 && sw.lean.d[1] < -.1, 'leaning forward it hangs straight down, off the chest');

const mx = i => Math.max(...res.map(r => r[i])) * 1e3;
console.log(`tags: ${res.length} looks; cloth past the tag at most ${mx(3).toFixed(1)} mm, the tag off the cloth at most ${mx(4).toFixed(1)} mm; ${folds} points under a fold`);
console.log(bad ? `tags: ${bad} BAD` : 'tags ok'); process.exit(bad ? 1 : 0);
