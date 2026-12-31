// Plain pictures of the running game without a browser (lib-node-game bootNode): what draw() hands to renderScene (people, held and
// lying things, flames, the camera) is drawn by a small software renderer, people skinned as the shader does it, no textures or night.
// For looking at poses, hands and things in them in a second or two; how a night looks needs the browser (lib-gp).
//   const D = await drawer(g); await D.shot('a.png', {from: [x,y,z], at: [x,y,z], fov: .5, w: 300, h: 340}) or {own: 1} (their own eyes)
import {skin, png} from './lib-body-raster.mjs';
export async function drawer(g) {
  const {ev} = g;
  ev(`window.__FIT=1;try{canvas.clientWidth}catch(e){}renderScene=S=>{globalThis.__S=S};canvas={clientWidth:300,clientHeight:340,width:300,height:340};0`);
  const HU = ev(`HUM.cpu`), nv = ev(`HUM.nv`), L0 = ev(`HUM.lods[0]`), idx = HU.idx.subarray(L0[0], L0[0] + L0[1]), rest = new Float32Array(HU.vtx.buffer, HU.vtx.byteOffset, nv * 11);
  const col = i => { const x = Math.abs(rest[i * 11]), y = rest[i * 11 + 1]; return y > 1.50 && x < .2 || x > .56 ? [214, 164, 134] : y > .97 || x > .3 ? (rest[i * 11] > 0 ? [150, 70, 58] : [70, 100, 150]) : y > .13 ? (rest[i * 11] > 0 ? [96, 84, 74] : [70, 78, 96]) : [50, 42, 36] };
  const bodyCol = Array.from({length: nv}, (_, i) => col(i)), isHead = i => rest[i * 11 + 1] > 1.47 && Math.abs(rest[i * 11]) < .2;
  const outfits = new Map();
  const PC = {torch: [150, 104, 62], stick: [140, 104, 70], flash: [70, 74, 80], shotgun: [92, 78, 66], revolver: [120, 122, 128], axe: [150, 120, 84], tq: [230, 120, 40], med: [220, 225, 220]};
  const qrot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx] };
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) };
  async function shot(path, {from, at, fov = .5, own = 0, w = 300, h = 340, cloth = 0, dt = 0, fine = 0} = {}) {
    ev(`canvas.clientWidth=${w};canvas.clientHeight=${h};CAMV.force=${own ? 'null' : JSON.stringify([from, sub(at, from), fov])};${own ? '' : 'CAMV.hide=null;'}__S=null;draw(${dt});CAMV.force=null;0`);
    const S = ev('__S'); if (!S) throw Error('nothing drawn: ' + g.errs.slice(-2).join(' | '));
    const cam = [...S.cam], D = own ? norm([...ev('CAMV.D')]) : norm(sub(at, from)), hx = ev('CAMV.hx'), hy = ev('CAMV.hy'), R = norm(cross(D, own ? [0, 1, 0] : [0, 1, 0])), U = cross(R, D);
    const rgb = new Uint8Array(w * h * 3), zb = new Float32Array(w * h).fill(1e9), Lt = norm([.5, .8, .35]);
    for (let q = 0; q < w * h; q++) { rgb[q * 3] = 92; rgb[q * 3 + 1] = 104; rgb[q * 3 + 2] = 120 }
    const near = .03;
    const tri = (P, I, colOf, skip) => {
      const n = P.length / 3, C = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const p = [P[i * 3] - cam[0], P[i * 3 + 1] - cam[1], P[i * 3 + 2] - cam[2]]; C[i * 3] = dot(p, R); C[i * 3 + 1] = dot(p, U); C[i * 3 + 2] = dot(p, D) }
      const one = (A, B, E, sh, c) => {
        const X = [A, B, E].map(v => w / 2 + v[0] / v[2] / hx * w / 2), Y = [A, B, E].map(v => h / 2 - v[1] / v[2] / hy * h / 2), Z = [1 / A[2], 1 / B[2], 1 / E[2]], d = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(d) < 1e-6) return;
        for (let y = Math.max(0, Math.ceil(Math.min(...Y))); y <= Math.min(h - 1, Math.max(...Y)); y++) for (let x = Math.max(0, Math.ceil(Math.min(...X))); x <= Math.min(w - 1, Math.max(...X)); x++) {
          const b = ((x - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (y - Y[0])) / d, e = ((X[1] - X[0]) * (y - Y[0]) - (x - X[0]) * (Y[1] - Y[0])) / d, a = 1 - b - e; if (a < 0 || b < 0 || e < 0) continue;
          const z = 1 / (a * Z[0] + b * Z[1] + e * Z[2]), o = y * w + x; if (z >= zb[o]) continue; zb[o] = z; for (let k = 0; k < 3; k++) rgb[o * 3 + k] = Math.min(255, c[k] * sh);
        }
      };
      for (let t = 0; t < I.length; t += 3) {
        const ia = I[t], ib = I[t + 1], ic = I[t + 2]; if (skip && skip(ia)) continue; const V = [ia, ib, ic].map(i => [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]), f = V.filter(v => v[2] > near); if (!f.length) continue;
        const W = [ia, ib, ic].map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), N = norm(cross(sub(W[1], W[0]), sub(W[2], W[0]))), sh = .35 + .7 * Math.abs(dot(N, Lt)) * (N[1] < 0 ? .75 : 1), c = colOf(ia);
        if (f.length == 3) { one(...V, sh, c); continue }
        const cut = []; for (let k = 0; k < 3; k++) { const a = V[k], b = V[(k + 1) % 3]; if (a[2] > near) cut.push(a); if (a[2] > near != b[2] > near) { const s = (near - a[2]) / (b[2] - a[2]); cut.push(a.map((v, j) => v + (b[j] - v) * s)) } }
        for (let k = 1; k + 1 < cut.length; k++) one(cut[0], cut[k], cut[k + 1], sh, c);
      }
    };
    /* the ground, in squares of half a metre */
    { const c0 = [cam[0] + D[0] * 3, cam[2] + D[2] * 3], N = 28, P = [], I = []; const x0 = Math.floor(c0[0] * 2) - N / 2, z0 = Math.floor(c0[1] * 2) - N / 2, hs = ev(`{const q=[];for(let j=0;j<=${N};j++)for(let i=0;i<=${N};i++)q.push(terrainH((${x0}+i)/2,(${z0}+j)/2));q}`); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) P.push((x0 + i) / 2, hs[j * (N + 1) + i], (z0 + j) / 2); const cs = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1) }
      tri(P, I, i => (i % (N + 1) + (i / (N + 1) | 0) + x0 + z0) & 1 ? [96, 112, 74] : [84, 100, 66]) }
    /* fine: also what stands on the ground there (floors, logs, stones, cars), as somebody's feet would find it, every 7 cm, and the trunks */
    if (fine) { const N = 64, x0 = at[0] - N * .035, z0 = at[2] - N * .035, hs = ev(`{const q=[];for(let j=0;j<=${N};j++)for(let i=0;i<=${N};i++){const x=${x0}+i*.07,z=${z0}+j*.07,t=terrainH(x,z),h=surf(x,z,${at[1]}+.5);q.push(h>t+.015?h:-1e9)}q}`), P = [], I = [];
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) P.push(x0 + i * .07, hs[j * (N + 1) + i], z0 + j * .07);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, V = [a, a + 1, a + N + 1, a + N + 2], H = V.map(v => P[v * 3 + 1]); if (H.some(h => h > -1e8)) { const lo = ev(`terrainH(${x0 + i * .07},${z0 + j * .07})`); V.forEach(v => { if (P[v * 3 + 1] < -1e8) P[v * 3 + 1] = lo }); I.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2) } }
      tri(P, I, i => (i % (N + 1) >> 2) + ((i / (N + 1) | 0) >> 2) & 1 ? [140, 122, 98] : [126, 109, 86]);
      for (const [x, y, z, r] of ev(`{const q=[];treesNear(${at[0]},${at[2]},t=>{if(hypot(t.x-(${at[0]}),t.z-(${at[2]}))<2.2)q.push([t.x,t.y,t.z,t.r])});q}`)) { const P = [], I = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.2832; P.push(x + Math.sin(a) * r, y - .2, z + Math.cos(a) * r, x + Math.sin(a) * r, y + 2.2, z + Math.cos(a) * r); if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1) } tri(P, I, () => [98, 74, 52]) } }
    for (const e of S.ents) {
      if (e.gib || Math.hypot(e.pos[0] - cam[0], e.pos[2] - cam[2]) > 9) continue; if (e.mon) { const P = [], I = []; continue }
      ev(`__E1=G.ents.find(e=>e.id==${JSON.stringify(e.id)});0`); const ap = ev('__E1.ap'), m = ev('morphOf(__E1.ap)'), mw = {w: [m[0], Math.max(m[1], 0), Math.max(-m[1], 0), m[3], 0], y: m[1], z: 0}, B = Float32Array.from(e.rig.B), hide = own && e.id == ev('G.me.id');
      tri(skin({u8: HU.vtx, mor: HU.mor, n: nv}, B, mw).P, idx, i => bodyCol[i], hide ? isHead : null);
      if (cloth) { const key = JSON.stringify(ap); if (!outfits.has(key)) outfits.set(key, ev(`(()=>{const ap=wornAp(__E1.ap);if(!hasOutfit(ap))return null;OUTF.dl=Infinity;const G_=outfitGen(ap,1);let r;while(!(r=G_.next()).done);return r.value&&r.value.cpu})()`)); const O = outfits.get(key); if (O) tri(skin({u8: O.u8, mor: O.mor, n: O.u8.length / 44}, B, mw).P, O.idx, () => [128, 138, 104], hide ? i => 0 : null) }
    }
    for (const p of S.props) {
      const M = ev(`MS[${JSON.stringify(p.m)}]&&MS[${JSON.stringify(p.m)}].cpu`); if (!M || Math.hypot(p.p[0] - cam[0], p.p[2] - cam[2]) > 9) continue; const n = M.v.length / 12, P = new Float32Array(n * 3), s = p.s || [1, 1, 1];
      for (let i = 0; i < n; i++) { const v = qrot(p.q, [M.v[i * 12] * s[0], M.v[i * 12 + 1] * s[1], M.v[i * 12 + 2] * s[2]]); P[i * 3] = v[0] + p.p[0]; P[i * 3 + 1] = v[1] + p.p[1]; P[i * 3 + 2] = v[2] + p.p[2] }
      const c = PC[p.m] || (/^(mf|br|limb|stick)/.test(p.m) ? [150, 112, 74] : /^dc/.test(p.m) ? [96, 100, 108] : [150, 146, 136]); tri(P, M.i, () => c);
    }
    /* flames, sparks and smoke: soft discs */
    for (const p of S.parts) { const q = sub(p.p, cam), z = dot(q, D); if (z < .06 || z > 12 || p.t == 3 && p.s > 2) continue; const x = w / 2 + dot(q, R) / z / hx * w / 2, y = h / 2 - dot(q, U) / z / hy * h / 2, r = Math.max(1, p.s / z / hy * h / 2 * (p.t == 1 ? .5 : .5)), hot = p.t == 1 || p.t == 0, al = (p.t == 1 ? .75 : p.t == 0 ? .5 : .5) * Math.min(1, p.c[3]), c = p.t == 1 ? [255, 170, 60] : p.c.slice(0, 3).map(v => Math.min(255, v * 255));
      for (let yy = Math.max(0, y - r | 0); yy <= Math.min(h - 1, y + r); yy++) for (let xx = Math.max(0, x - r | 0); xx <= Math.min(w - 1, x + r); xx++) { const d = Math.hypot(xx - x, (yy - y) * (p.t == 1 ? .8 : 1)) / r, o = yy * w + xx; if (d > 1 || z > zb[o]) continue; const k = al * (1 - d * d); for (let j = 0; j < 3; j++) rgb[o * 3 + j] = Math.min(255, rgb[o * 3 + j] * (1 - k) + c[j] * k) } }
    png(path, w, h, rgb); return path;
  }
  return {shot};
}
