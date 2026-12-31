/* ===== Name tags people wear (docs/work/names.md, owner msgs 122, 168) =====
   Everybody but a monster wears their name twice: a woven name patch sewn on the right of the chest, big enough to read from a few
   steps away (owner msg 248; a long name goes on two lines), on whatever they wear
   outermost (the scarf and what is held leave that side free), and a steel tag on a ball chain round the neck. Nothing on
   the screen says who is who or who died: you read it, close by and with some light, or you do not know.
   - The letters: one small texture for all names, a cell each, painted as people come (one a frame).
   - Where they sit: for each look, a grid of points is laid once on the outermost cloth of that mesh (by its own
     triangles, in the shape of that body), each with the bones that carry it, so the tag bends and breathes with the cloth.
     Our own small lists: the clothes themselves (14b) are not changed.
   - Drawing: only people within a few steps (further off a tag is a dot), all in one draw call, posed here.
   - The steel tag hangs: it swings from the neck, lies on the chest, and on the back it lies where it slid to.
   - Look at the tag of someone dead (40-sim 'tag'): TAG.look lifts it out in front of the one who looks. */
const TAG = {
  cw: 384, ch: 152, cols: 2, rows: 16,        // the letters: a cell, and how many
  w: .150, h: .062, nx: 8, ny: 4,             // the cloth tag: metres, and its grid
  at: [-.094, 1.372],                         // its middle at rest (the right of the chest, above a pocket)
  mw: .046, mh: .026, nk: 8,                  // the steel tag, and points down each side of the chain
  far: 15, fade: 4, most: 24,                 // seen from this near, fading in over this much, for this many at once
  slot: new Map(), used: 0, tex: null, cv: null, g: null, vb: null, va: null, P: null, V: null, look: null, n: 0,
};
const TAG_NV = (TAG.nx + 1) * (TAG.ny + 1) + TAG.nk * 4 + 4, TAG_NI = TAG.nx * TAG.ny * 6 + 2 * (TAG.nk - 1) * 6 + 6, TAG_F = 14;

/* ---------- the letters ---------- */
/* characters as people see them (an accent stays with its letter, a flag stays one flag) */
const tagChars = s => { try { return [...new Intl.Segmenter().segment(s)].map(x => x.segment) } catch (e) { return Array.from(s) } };
/* a name on two lines, where that lets the letters be clearly bigger: at the space (or dash) nearest its middle; without
   one, one line. Returns the lines */
function tagLines(name, w, one, two, wide) {
  const z = min(one, one * w / (wide(name, one) || 1)), m = name.length / 2; let b = -1;
  for (let i = 1; i < name.length - 1; i++) if (/[ _-]/.test(name[i]) && (b < 0 || abs(i - m) < abs(b - m))) b = i;
  if (b < 0) return [name]; const L = [name.slice(0, name[b] == ' ' ? b : b + 1).trim(), name.slice(b + 1).trim()]; if (!L[0] || !L[1]) return [name];
  return min(two, ...L.map(t => two * w / (wide(t, two) || 1))) > z * 1.12 ? L : [name];
}
/* a name to fit w: smaller letters first, down to lo; still too long, it is cut with a dot. wide(text, size) measures.
   Returns [text, size] */
function tagFit(name, w, hi, lo, wide) {
  const at = wide(name, hi); if (at <= w) return [name, hi];
  const z = Math.floor(hi * w / at); if (z >= lo) return [name, z];
  const C = tagChars(name); let t = name;
  while (C.length > 1) { C.pop(); t = C.join('').trimEnd() + '.'; if (wide(t, lo) <= w) break }
  return [t, lo];
}
const tagFont = z => '700 ' + z + 'px "Arial Narrow","Roboto Condensed","Liberation Sans Narrow",Arial,"Noto Sans",system-ui,sans-serif';
/* what is written on someone's tag */
const tagName = e => cleanName(e.name || '');
/* the cell with a name's letters: [x, y] of its corner in the texture (0..1), or null until it is painted */
function tagSlot(name) {
  const s = TAG.slot.get(name); if (s) { s.at = frameNo; return s.uv }
  if (TAG.paint === frameNo && !KITQ.now) return null;    // one a frame: no frame waits for a list of names
  TAG.paint = frameNo;
  if (!TAG.tex) {
    TAG.cv = document.createElement('canvas'); TAG.cv.width = TAG.cw; TAG.cv.height = TAG.ch; TAG.g = TAG.cv.getContext('2d', {willReadFrequently: true});
    TAG.tex = tex2(TAG.cw * TAG.cols, TAG.ch * TAG.rows, gl.R8, {mips: 5});
  }
  /* a free cell, else that of whoever was seen longest ago */
  let i = TAG.used; if (i < TAG.cols * TAG.rows) TAG.used++;
  else { let o = null; for (const [k, q] of TAG.slot) if (!o || q.at < TAG.slot.get(o).at) o = k; i = TAG.slot.get(o).i; TAG.slot.delete(o) }
  const g = TAG.g, W = TAG.cw, H = TAG.ch, wide = (t, z) => { g.font = tagFont(z); return g.measureText(t).width };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  /* as big as they go: one line over the whole height, or two; narrow letters are drawn taller, as a stamp does it */
  const L = tagLines(name, W - 22, 140, 84, wide), n = L.length, hh = n > 1 ? H / 2 - 9 : H - 30; let t = '';
  L.forEach((s, j) => {
    const [q, z] = tagFit(s, W - 22, n > 1 ? 84 : 140, 34, wide); g.font = tagFont(z); t += (j ? ' ' : '') + q;
    const m = g.measureText(q), up = m.actualBoundingBoxAscent || z * .72, dn = m.actualBoundingBoxDescent || 0, sq = min(1.45, hh / (up + dn));
    g.save(); g.translate(W / 2, (n > 1 ? H * (.27 + .46 * j) : H / 2) + (up - dn) / 2 * sq); g.scale(1, sq); g.fillText(q, 0, 0); g.restore();
  });
  /* (one byte a texel, straight from the canvas's own) */
  const D = g.getImageData(0, 0, W, H).data, R = new Uint8Array(W * H); for (let k = 0; k < R.length; k++) R[k] = D[k * 4];
  const cx = i % TAG.cols, cy = (i / TAG.cols) | 0;
  gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, TAG.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, cx * W, cy * H, W, H, gl.RED, gl.UNSIGNED_BYTE, R); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_2D);
  const uv = [cx / TAG.cols, cy / TAG.rows]; TAG.slot.set(name, {i, uv, at: frameNo, t}); return uv;
}

/* ---------- where a tag sits on the cloth ----------
   tagCloth: the front of the chest of one mesh, kept small: its triangles there, with their shape changes and bones. */
const TAG_BOX = [-.17, .1, 1.24, 1.56], TAG_SKIP = m => m == 17 || m == 22 || m == 23;   // (strips and the scarf hang over it)
function tagCloth(u8, mor, ix, n) {
  const f = new Float32Array(u8.buffer, u8.byteOffset, u8.byteLength >> 2), FW = HUMV / 4, map = new Map(), I = [], id = [];
  const m16 = new Int16Array(mor.buffer, mor.byteOffset, mor.byteLength >> 1), i8 = new Int8Array(u8.buffer, u8.byteOffset, u8.byteLength);
  const on = i => { const x = f[i * FW], y = f[i * FW + 1]; return x > TAG_BOX[0] - .03 && x < TAG_BOX[1] + .03 && y > TAG_BOX[2] - .03 && y < TAG_BOX[3] + .03 && f[i * FW + 2] > -.03 };
  for (let t = 0; t < (n || ix.length); t += 3) {
    const a = ix[t], b = ix[t + 1], c = ix[t + 2]; if (!on(a) || !on(b) || !on(c) || i8[a * HUMV + 14] < -40) continue;
    for (const v of [a, b, c]) { let k = map.get(v); if (k == null) { k = id.length; map.set(v, k); id.push(v) } I.push(k) }
  }
  const N = id.length, p = new Float32Array(N * 3), m = new Int16Array(N * 12), w = new Uint8Array(N * 8), s = new Uint8Array(N);
  id.forEach((v, k) => {
    for (let j = 0; j < 3; j++) p[k * 3 + j] = f[v * FW + j]; for (let j = 0; j < 12; j++) m[k * 12 + j] = m16[v * 15 + j];
    for (let j = 0; j < 8; j++) w[k * 8 + j] = u8[v * HUMV + 20 + j]; s[k] = u8[v * HUMV + 16];
  });
  return {I: new Uint16Array(I), p, m, w, s, N};
}
let tagBody = null;   // the same of the bare body (its shirt is painted on it)
const tagBodyOf = () => tagBody || (tagBody = (() => { const L = HUM.lods[0]; return tagCloth(HUM.cpu.vtx, HUM.cpu.mor, HUM.cpu.idx.subarray(L[0], L[0] + L[1])) })());

/* the outermost surface under points of the chest, looking at it from the front: tris of the cloth and of the body, in the
   shape M (12b morphOf). ray(x, y) -> {z, n, w: [bone, weight, ...]} */
function tagRays(list, M, skip) {
  const C = .01, X0 = TAG_BOX[0] - .03, Y0 = TAG_BOX[2] - .03, NX = 34, B = new Map(), T_ = [];
  list.forEach((q, li) => {
    const P = new Float32Array(q.N * 3), by = M[1];
    for (let i = 0; i < q.N; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = q.p[i * 3 + j] + (q.m[i * 12 + j] * M[0] + q.m[i * 12 + 3 + j] * max(by, 0) + q.m[i * 12 + 6 + j] * max(-by, 0) + q.m[i * 12 + 9 + j] * M[3]) * 1e-4;
    for (let t = 0; t < q.I.length; t += 3) {
      const a = q.I[t], b = q.I[t + 1], c = q.I[t + 2]; if (li < list.length - 1 && (skip(q.s[a]) || skip(q.s[b]))) continue;
      const k = T_.length; T_.push([q, P, a, b, c]);
      const xs = [P[a * 3], P[b * 3], P[c * 3]], ys = [P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]];
      for (let v = floor((min(...ys) - Y0) / C), v1 = floor((max(...ys) - Y0) / C); v <= v1; v++) for (let u = floor((min(...xs) - X0) / C), u1 = floor((max(...xs) - X0) / C); u <= u1; u++) { const h = v * NX + u, l = B.get(h); l ? l.push(k) : B.set(h, [k]) }
    }
  });
  return (x, y) => {
    let best = null; const l = B.get(floor((y - Y0) / C) * NX + floor((x - X0) / C)); if (!l) return null;
    for (const k of l) {
      const [q, P, a, b, c] = T_[k], ax = P[a * 3], ay = P[a * 3 + 1], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, D = ux * vy - uy * vx; if (abs(D) < 1e-12) continue;
      const s = ((x - ax) * vy - (y - ay) * vx) / D, t = (ux * (y - ay) - uy * (x - ax)) / D; if (s < -1e-4 || t < -1e-4 || s + t > 1.0002) continue;
      const az = P[a * 3 + 2], z = az + s * (P[b * 3 + 2] - az) + t * (P[c * 3 + 2] - az); if (best && best.z >= z) continue;
      best = {z, q, P, a, b, c, s, t, D};
    }
    if (!best) return null;
    const {q, P, a, b, c, s, t} = best, W = new Map(); [[a, 1 - s - t], [b, s], [c, t]].forEach(([v, k]) => { for (let j = 0; j < 4; j++) { const w = q.w[v * 8 + j]; if (w) W.set(q.w[v * 8 + 4 + j], (W.get(q.w[v * 8 + 4 + j]) || 0) + w * k) } });
    const w = [...W].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((n, x) => n + x[1], 0) || 1, at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    let n = norm(cross(sub(at(b), at(a)), sub(at(c), at(a)))); if (n[2] < 0) n = mul(n, -1);
    return {z: best.z, n, w: w.map(([b, v]) => [b, v / sum])};
  };
}
/* least squares: the numbers c with the rows of F times c nearest to z */
function tagSolve(F, z) {
  const n = F[0].length, M = Array.from({length: n}, (_, i) => Array.from({length: n + 1}, (_, j) => F.reduce((s, f, q) => s + f[i] * (j < n ? f[j] : z[q]), 0) + (i == j ? 1e-6 : 0)));
  for (let i = 0; i < n; i++) for (let r = 0; r < n; r++) if (r != i) { const k = M[r][i] / M[i][i]; for (let j = i; j <= n; j++) M[r][j] -= k * M[i][j] }
  return M.map((r, i) => r[n] / r[i]);
}
/* the seat of both tags on one mesh for one body shape: points at rest, each with bones and normal.
   The cloth tag is laid along the surface (its width is measured over the cloth, not across it), stiff enough to bridge
   small folds: never under any point of the cloth beneath it. */
function tagSeat(list, M, ol) {
  const ray = tagRays(list, M, TAG_SKIP), nx = TAG.nx, ny = TAG.ny, cx = TAG.at[0], cy = TAG.at[1], hit = (x, y) => ray(x, y) || ray(x + .006, y) || ray(x, y - .006);
  const c0 = hit(cx, cy); if (!c0) return null;
  /* along the surface from the middle: where each column and row falls */
  const walk = (dir, axis) => { let x = cx, y = cy, z = c0.z, d = 0; const step = .004, out = [[0, axis ? cy : cx]]; for (let i = 0; i < 24; i++) { if (axis) y += dir * step; else x += dir * step; const h = hit(x, y); if (!h) break; const dz = clamp(h.z - z, -.006, .006); d += hypot(step, dz); z = h.z; out.push([d, axis ? y : x]) } return D => { for (let i = 1; i < out.length; i++) if (out[i][0] >= D) return lerp(out[i - 1][1], out[i][1], (D - out[i - 1][0]) / (out[i][0] - out[i - 1][0])); return out[out.length - 1][1] } };
  const xl = walk(-1, 0), xr = walk(1, 0), yd = walk(-1, 1), yu = walk(1, 1);
  const pos = (u, v) => { const a = (u - .5) * TAG.w, b = (v - .5) * TAG.h; return [a < 0 ? xl(-a) : xr(a), b < 0 ? yd(-b) : yu(b)] };
  const Z = [], S = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [x, y] = pos(i / nx, j / ny), h = hit(x, y) || c0; let z = h.z; for (const [a, b] of [[.007, 0], [-.007, 0], [0, .0045], [0, -.0045]]) { const q = ray(x + a, y + b); if (q) z = max(z, q.z - .0025) } Z.push(z); S.push({x, y, h}) }
  const at = (A, i, j) => A[clamp(j, 0, ny) * (nx + 1) + clamp(i, 0, nx)];
  /* stiff cloth: one even bend (a quadratic through the points), raised until nothing beneath comes through it, then a
     little of the real folds back */
  const F_ = Z.map((_, q) => { const u = (q % (nx + 1)) / nx * 2 - 1, v = ((q / (nx + 1)) | 0) / ny * 2 - 1; return [1, u, v, u * u, u * v, v * v] }), c = tagSolve(F_, Z), fit = F_.map(f => f.reduce((s, x, k) => s + x * c[k], 0));
  const up_ = Math.max(0, ...Z.map((z, q) => z - fit[q])), Q = Z.map((z, q) => max(z, lerp(fit[q] + up_, z, .25)));
  /* (carried as evenly as it is bent: the bones' shares across it are smoothed the same way, so an edge stays an edge) */
  const bn = [...new Set(S.flatMap(o => o.h.w.map(w => w[0])))], Wt = S.map(() => []);
  for (const b of bn) { const c = tagSolve(F_, S.map(o => (o.h.w.find(w => w[0] == b) || [0, 0])[1])); F_.forEach((f, q) => { const w = f.reduce((s, x, k) => s + x * c[k], 0); if (w > .012) Wt[q].push([b, w]) }) }
  Wt.forEach(L => { const s = L.reduce((n, w) => n + w[1], 0); L.forEach(w => { w[1] /= s }) });
  const pts = S.map(({x, y}, q) => ({p: [x, y, Q[q]], w: Wt[q]}));
  /* its own smooth face, and a little way off the cloth along it */
  const nrm = pts.map((_, q) => { const i = q % (nx + 1), j = (q / (nx + 1)) | 0, P = (a, b) => at(pts, a, b).p; return norm(cross(sub(P(i + 1, j), P(i - 1, j)), sub(P(i, j + 1), P(i, j - 1)))) });
  pts.forEach((o, q) => { o.n = nrm[q]; o.p = madd(o.p, o.n, .0022) });
  /* the chain: over the collar at both sides of the neck, down to the middle of the chest */
  const chain = [], end = [0, TAG.at[1] - .058];   /* (clear of the name beside it) */
  for (const s of [-1, 1]) for (let i = 0; i < TAG.nk; i++) {
    const t = i / (TAG.nk - 1), x = s * (.066 * (1 - t) ** .75 * (1 - t * .15) + .0035 * t), y = lerp(1.515, end[1] + .014, t ** 1.12); let h = ray(x, y), z = h ? h.z : null;
    if (h) for (const q of [ray(x, y - .008), ray(x, y + .008), ray(x * .8, y)]) if (q) z = max(z, q.z - .006);
    chain.push({p: [x, y, z], n: h ? h.n : null, w: h ? h.w : null, t});
  }
  /* (where there is nothing to lie on, above an open collar: from the nearest point that has something) */
  for (const s of [0, 1]) { const L = chain.slice(s * TAG.nk, (s + 1) * TAG.nk), g = L.findIndex(q => q.w); if (g < 0) return {pts, chain: null}; L.forEach((q, i) => { if (!q.w) { const r = L[i < g ? g : i - 1]; q.w = r.w; q.n = r.n; q.p[2] = r.p[2] - (i < g ? (g - i) * .012 : 0) } q.p = madd(q.p, q.n, .0024) }) }
  const e = ray(0, end[1] - .006) || c0, zz = max(e.z, ...[[-.018, -.012], [.018, -.012], [-.018, .008], [.018, .008]].map(([a, b]) => { const q = ray(a, end[1] - .006 + b); return q ? q.z : -9 }));
  return {pts, chain, pend: {p: [0, end[1] - .006, zz + .0035], n: norm([0, e.n[1] * .6, max(.3, e.n[2])]), w: e.w}, piv: chain[TAG.nk >> 1], near: ol == 2 ? .045 : .014};
}
/* the seat for what someone wears right now (wn: 14d wornFor), kept with that mesh; worked out one a frame */
const tagShape = A => { const m = morphOf(A); return [m[0], round(m[1] * 8) / 8, 0, round(m[3] * 5) / 5] };
function tagSeatOf(e, A) {
  const o = e._wn && e._wn.o && !e._wn.o.gone && e._wn.o.chest || null, M = tagShape(A), K = (o || (HUM.tagS = HUM.tagS || {})), S = K.seats || (K.seats = new Map()), k = M.join();
  if (S.has(k)) return S.get(k);
  if (TAG.seat === frameNo && !KITQ.now) return null; TAG.seat = frameNo;
  let r = null; try { r = tagSeat(o ? [o, tagBodyOf()] : [tagBodyOf()], M, A.ol | 0) } catch (x) { oops('tag seat', x) }
  S.set(k, r); return r;
}

/* ---------- posing ---------- */
const tagTmp = [0, 0, 0, 0, 0, 0];
/* a rest point by its bones: into tagTmp: its place and its normal */
function tagSkin(B, o, bre, torn) {
  let px = o.p[0], py = o.p[1], pz = o.p[2]; const n = o.n;
  if (bre > 0) { const b = smooth(1.02, 1.2, py) * smooth(1.46, 1.33, py) * smooth(.23, .16, abs(px)) * bre; if (b > 0) { const k = .25 + .75 * smooth(-.03, .09, pz); px += px * 5 * b; py += .3 * b; pz += k * b } }
  let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0;
  for (const [bone, w] of o.w) {
    const i = (torn && bone == 0 ? 1 : bone) * 16;
    x += w * (B[i] * px + B[i + 4] * py + B[i + 8] * pz + B[i + 12]); y += w * (B[i + 1] * px + B[i + 5] * py + B[i + 9] * pz + B[i + 13]); z += w * (B[i + 2] * px + B[i + 6] * py + B[i + 10] * pz + B[i + 14]);
    a += w * (B[i] * n[0] + B[i + 4] * n[1] + B[i + 8] * n[2]); b += w * (B[i + 1] * n[0] + B[i + 5] * n[1] + B[i + 9] * n[2]); c += w * (B[i + 2] * n[0] + B[i + 6] * n[1] + B[i + 10] * n[2]);
  }
  const l = hypot(a, b, c) || 1; tagTmp[0] = x; tagTmp[1] = y; tagTmp[2] = z; tagTmp[3] = a / l; tagTmp[4] = b / l; tagTmp[5] = c / l; return tagTmp;
}
/* the cloth tag in the pose B: six numbers a point (place, normal). It goes where the cloth under it goes and bends with it,
   but it is stiffer than that: it keeps its size and its square corners when an arm pulls the cloth out of shape */
const tagPts = new Float32Array((TAG.nx + 1) * (TAG.ny + 1) * 6);
function tagPose(S, B, bre, torn, k) {
  const P = tagPts, nx = TAG.nx, ny = TAG.ny, n = S.pts.length; for (let i = 0; i < n; i++) P.set(tagSkin(B, S.pts[i], bre, torn), i * 6);
  let c = [0, 0, 0]; const at = (i, j) => { const o = (j * (nx + 1) + i) * 6; return [P[o], P[o + 1], P[o + 2]] }; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) c[a] += P[i * 6 + a] / n;
  const m = (ny / 2) | 0, m1 = ny - m, l = mix3(at(0, m), at(0, m1), .5), r = mix3(at(nx, m), at(nx, m1), .5), b = at(nx / 2, 0), t = at(nx / 2, ny), u = sub(r, l), v = sub(t, b), lu = len(u) || 1, U = mul(u, 1 / lu), v1 = madd(v, U, -dot(v, U)), lv = len(v1) || 1, V = mul(v1, 1 / lv);
  const su = TAG.w * k / lu, sv = TAG.h * k / lv;
  for (let i = 0; i < n; i++) {
    const o = i * 6, x = P[o] - c[0], y = P[o + 1] - c[1], z = P[o + 2] - c[2], q = x * V[0] + y * V[1] + z * V[2]; let p = x * U[0] + y * U[1] + z * U[2];
    const dx = x - U[0] * p - V[0] * q, dy = y - U[1] * p - V[1] * q, dz = z - U[2] * p - V[2] * q; p -= dot(v, U) * q / lv;
    P[o] = c[0] + U[0] * p * su + V[0] * q * sv + dx; P[o + 1] = c[1] + U[1] * p * su + V[1] * q * sv + dy; P[o + 2] = c[2] + U[2] * p * su + V[2] * q * sv + dz;
  }
  return P;
}
/* the steel tag as a weight on a string: from its pivot below the throat, pulled down, held off the chest it lies on.
   rest: where it lies on the chest standing; N: out from the chest there. Returns its place */
function tagSwing(e, piv, rest, N, up, t) {
  const L = dist(piv, rest), s = e._tg || (e._tg = {p: null, t}); let dt = t - s.t; s.t = t;
  if (!s.p || !(dt >= 0) || dt > .4 || dist(s.p, piv) > L * 3) { s.p = [...rest]; s.o = [...rest]; s.l = [...piv]; return s.p }
  /* (slow frames in small steps: it never winds itself up) */
  const n = clamp(ceil(dt / .017), 1, 8), h = dt / n, d0 = dot(sub(rest, piv), N), kd = exp(-1.6 * h);
  for (let i = 0; i < n && h > 0; i++) {
    const v = s.p.map((x, k) => clamp((x - s.o[k]) * kd, -.05, .05)); s.o = s.p;
    let p = [s.p[0] + v[0], s.p[1] + v[1] - 9.8 * h * h, s.p[2] + v[2]], d = sub(p, piv);
    d = mul(d, L / (len(d) || 1));
    /* never up over the chin */
    const u = dot(d, up); if (u > -L * .35) d = madd(d, up, -L * .35 - u);
    /* never into the chest: as far out as the cloth, and the rest of the chain's length along it. On the cloth it drags */
    const o = max(dot(d, N), d0), a = madd(d, N, -dot(d, N)), on = dot(d, N) < d0 + 1e-4; d = add(mul(N, o), mul(a, sqrt(max(0, L * L - o * o)) / (len(a) || 1)));
    s.p = add(piv, d); if (on) s.o = madd(s.o, sub(s.p, s.o), clamp(9 * h));
  }
  return s.p;
}

/* ---------- the picture ---------- */
const tagVS = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aE;layout(location=4)in vec2 aW;
uniform mat4 uVP;out vec3 vP,vN;out vec2 vU;out vec4 vE;out vec2 vW;
void main(){vP=aP;vN=aN;vU=aU;vE=aE;vW=aW;gl_Position=uVP*vec4(aP,1.);}`;
const tagFS = () => `in vec3 vP,vN;in vec2 vU;in vec4 vE;in vec2 vW;out vec4 o;
uniform sampler2D uLet;uniform float uFill;
#define EDGE_K 2.6
${LIT}
float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.31);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float letr(vec2 u){vec2 c=vec2(${(1 / TAG.cols).toFixed(5)},${(1 / TAG.rows).toFixed(5)});return texture(uLet,vE.xy+vec2(clamp(u.x,.01,.99),clamp(1.-u.y,.04,.96))*c,-.7).r;}
/* a rounded box: how far inside its edge (metres) */
float rbox(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return r-length(max(q,0.))-min(max(q.x,q.y),0.);}
void main(){
 float K=vE.w,fade=vE.z;vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 vec3 qx=dFdx(vP),qy=dFdy(vP);vec2 ux=dFdx(vU),uy=dFdy(vU);vec3 g1=cross(qy,N),g2=cross(N,qx);vec3 T_=normalize(g1*ux.x+g2*uy.x+1e-9),B_=normalize(g1*ux.y+g2*uy.y+1e-9);
 vec3 c;float a=1.;
 if(K<.5){/* woven cloth: letters in black thread on pale canvas (read by a torch, across a fire), an overlocked edge */
  vec2 S=vec2(${TAG.w},${TAG.h}),p=(vU-.5)*S;float e=rbox(p,S*.5,.0025),px=max(length(ux*S),length(uy*S))+1e-7;a=clamp(e/px+.5,0.,1.);if(a<.02)discard;
  vec2 lu=vec2((vU.x-.5)*1.03+.5,(vU.y-.5)*1.06+.5);float in_=step(abs(lu.x-.5),.49)*step(abs(lu.y-.5),.47),L=letr(lu)*in_,sh=mix(.5,.1,clamp(.0004/px,0.,1.));L=smoothstep(.5-sh,.5+sh,L);
  float eg=1.-smoothstep(.0013,.0017,e),fw=clamp(1.-px*2200.,0.,1.),we=sin(p.x*5200.)*sin(p.y*5200.)*fw,st=sin((p.x+p.y)*2600.)*clamp(1.-px*1100.,0.,1.);
  float dirt=vn(vU*vec2(9.,3.)+vE.xy*91.)*.65+vn(vU*vec2(31.,11.)+vE.yx*57.)*.35;
  vec3 A=mix(vec3(.345,.318,.250),vec3(.215,.185,.130),smoothstep(.45,.85,dirt));A*=1.+.16*we;A=mix(A,vec3(.105,.095,.066)*(1.+.35*st),eg);A=mix(A,vec3(.011,.010,.009)*(1.+.3*we),L*(1.-eg));
  /* blood: it soaks in from an edge, and letters under it stay just readable */
  float bl=vW.x*smoothstep(.62-.4*vW.x,.9-.3*vW.x,dirt+.35*(vU.x-.4)*sin(vE.x*40.+1.));A=mix(A,vec3(.150,.016,.012)*(1.-.85*L),bl*.86);
  float wt=clamp(vW.y,0.,1.);A*=1.-.45*wt;
  float d=.0004;vec2 gr=vec2(letr(lu+vec2(.004,0.))-letr(lu-vec2(.004,0.)),letr(lu+vec2(0.,.016))-letr(lu-vec2(0.,.016)))*in_*clamp(.0007/px,0.,1.);
  N=normalize(N-T_*(gr.x*.35-.10*we)-B_*(gr.y*.35-.10*we)-(T_+B_)*st*eg*.25);
  c=lit(vP,N,normalize(vN),A,mix(.92,.5,max(wt,bl*.6)),.92+.08*clamp(e/.004,0.,1.),0.,.04+.25*wt);
 }else if(K<1.5||K>2.5){/* stamped steel */
  vec2 S=vec2(${TAG.mw},${TAG.mh}),p=(vU-.5)*S;float e=rbox(p,S*.5,S.y*.36),px=max(length(ux*S),length(uy*S))+1e-7;
  float ho=length(p-vec2(-S.x*.5+.0042,0.))-.0016;a=clamp(e/px+.5,0.,1.)*clamp(ho/px+.5,0.,1.);if(a<.02)discard;
  vec2 lu=vec2((vU.x-.55)*1.26+.5,(vU.y-.5)*1.62+.5);float in_=step(abs(lu.x-.5),.49)*step(abs(lu.y-.5),.47),cl=clamp(.0005/px,0.,1.);
  float L=letr(lu)*in_;vec2 gr=vec2(letr(lu+vec2(.005,0.))-letr(lu-vec2(.005,0.)),letr(lu+vec2(0.,.02))-letr(lu-vec2(0.,.02)))*in_*cl;
  float rim=smoothstep(.0004,.0011,e)*(1.-smoothstep(.0011,.0020,e)),sc=vn(vU*vec2(8.,190.)+vE.xy*33.)*.6+vn(vU*vec2(150.,30.)+7.)*.4;
  N=normalize(N+T_*(gr.x*.75+(sc-.5)*.05)+B_*(gr.y*.75+(sc-.5)*.10)-normalize(T_*p.x+B_*p.y+1e-6)*(smoothstep(.0015,.0002,e)*.7-rim*.25));
  float gri=smoothstep(.5,.8,vn(vU*vec2(6.,4.)+vE.xy*71.)),bl=vW.x*smoothstep(.75-.5*vW.x,1.,vn(vU*vec2(5.,3.)+vE.xy*19.)+.1);
  vec3 A=mix(vec3(.105,.106,.108),vec3(.075,.066,.054),gri*.7)*(.7+.6*sc);float Ls=smoothstep(.35,.65,L);A*=1.-.86*Ls;A=mix(A,vec3(.10,.010,.007),bl*.8);
  c=lit(vP,N,normalize(vN),A,mix(.34,.55,gri),1.-.5*Ls,0.,2.6*(1.-.8*Ls)*(1.-.5*bl));
  /* steel shows what is round it: the dark ground below, the sky above, a soft line between */
  {vec3 r=reflect(-V,N);float h=smoothstep(-.12,.22,r.y);c+=mix(uAmD,uAmU*1.5,h)*(.30+.5*pow(1.-max(dot(N,V),0.),4.))*(1.-.8*Ls)*(1.-.6*gri);}
  if(K>2.5&&K<3.5)c+=A*uFill*(.7+.3*N.y);
  /* lying by itself (52w): it catches the light that falls on it as one moves, and only then */
  if(K>3.5){float tw=pow(max(0.,sin(dot(V,vec3(23.,17.,29.))*4.+vE.x*40.)),12.);c*=1.5+9.*tw*(1.-.8*Ls);}
 }else{/* a ball chain: beads on a wire; too small to tell apart, a thin dull line */
  float px=length(vec2(length(ux),length(uy)))+1e-6,f=fract(vU.x)-.5,q=(vU.y-.5)*2.;float r=length(vec2(f*2.1,q)),far=smoothstep(.35,1.1,px),be=1.-smoothstep(.85,1.05,r),wi=1.-smoothstep(.22,.34,abs(q));
  a=mix(max(be,wi),.55*(1.-abs(q)*.5),far);if(a<.05)discard;
  vec3 b=normalize(N+(T_*f*2.1+B_*q)*(1.-far)*.9);c=lit(vP,b,normalize(vN),vec3(.095,.096,.098),.36,mix(1.,.8,far),0.,mix(2.2,.9,far));}
 o=vec4(c,a*fade);}`;

/* the person whose tag is held up to be read, and how far it is up (0..1, eased) */
function tagLookK(t) { const l = TAG.look; if (!l) return 0; const up = clamp((t - l.t0) / .38), dn = l.t1 ? clamp((t - l.t1) / .3) : 0; if (dn >= 1) { TAG.look = null; return 0 } return smooth(0, 1, up) * (1 - smooth(0, 1, dn)) }
/* someone looks at the tag of o (or stops: o null). by: who looks (their eyes; for the one who plays it, the camera) */
function tagLookAt(o, by) {
  const l = TAG.look, t = performance.now() / 1000;
  if (!o) { if (l && !l.t1) l.t1 = t; return }
  if (l && l.id === o.id && !l.t1) return;
  TAG.look = {id: o.id, by: by.id, t0: t, t1: 0};
}

/* who has the tag of the dead e in their hand (52t), or null */
function tagHolder(e) { if (e.state != 'dead') return null; for (const h of G.ents) if (!h.mon && h.use && h.use.k == 'tag' && h.use.b == e.id && h.use.t > .5 && h.rig && h.rig.w) return h; return null }

/* a steel tag on the ground at p, turned by a: {at, p, n, up, side, L: the two ends of its chain} */
function tagLaid(at, a) {
  const g = (x, z) => surf(at[0] + x, at[2] + z, at[1] + .2), h = .08, n = norm(add(norm([(g(-h, 0) - g(h, 0)) / (2 * h), 1, (g(0, -h) - g(0, h)) / (2 * h)]), [.16 * sin(a * 3), 0, .16 * cos(a * 3)]));
  const side = norm(cross([sin(a), 0, cos(a)], n)), up = cross(n, side), p = madd(at, n, .012), H = madd(p, up, .03);
  const L = [0, 1].map(s => Array.from({length: TAG.nk}, (_, i) => { const q = 1 - i / (TAG.nk - 1), x = (s ? 1 : -1) * .06 * sin(q * 2.7) + (s ? .03 : .012) * q, y = .13 * sin(q * (s ? 1.9 : 2.5)), w = madd(madd(H, side, x), up, y); w[1] = max(w[1] - .01, g(w[0] - at[0], w[2] - at[2]) + .004); return w }));
  return {at, p, n, up, side, L};
}
/* all tags of the people in sight, posed and drawn at once, over the people (30-render calls it right after them) */
function tagDraw(VP, LU, cam, ents, see, cx) {
  if (!HUM || !HUM.cpu) return;
  const low = Q === QUAL.low, far = low ? TAG.far * .66 : TAG.far, fb = low ? TAG.fade * .66 : TAG.fade, L = [], now = performance.now() / 1000, lk = tagLookK(now), lid = lk > 0 && TAG.look ? TAG.look.id : null;
  for (const e of ents) {
    if (e.mon || !e.rig || !e.rig.B || !e.rig.w || e.only >= 0 || e.gib) continue;
    const p = e.rig.w.che || e.pos, d = min(hypot(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]), e.tagAt ? dist(e.tagAt, cam) : 1e9); if (!(d <= far) && (e.id !== lid || d !== d)) { if (e._tg) e._tg = null; continue }
    if (see && !e.tagAt && !see(e) && e.id !== lid) continue; if (!KITQ.now && kitWait(e.ap || AP0)) continue;
    L.push([d, e]);
  }
  TAG.n = 0; if (!L.length) return;
  if (L.length > TAG.most) { L.sort((a, b) => a[0] - b[0]); L.length = TAG.most }
  const V = TAG.V || (TAG.V = new Float32Array(TAG.most * TAG_NV * TAG_F)); let n = 0, k = 0;
  /* (a little nearer than the cloth it lies on, along the line to the eye: it looks the same and wins the depth test) */
  let bias = 0; const put = (x, y, z, a, b, c, u, v, sx, sy, f, kind, g, w) => { const q = kind == 3 ? 0 : min(.5, bias / (hypot(cam[0] - x, cam[1] - y, cam[2] - z) || 1)); V[k] = x + (cam[0] - x) * q; V[k + 1] = y + (cam[1] - y) * q; V[k + 2] = z + (cam[2] - z) * q; V[k + 3] = a; V[k + 4] = b; V[k + 5] = c; V[k + 6] = u; V[k + 7] = v; V[k + 8] = sx; V[k + 9] = sy; V[k + 10] = f; V[k + 11] = kind; V[k + 12] = g; V[k + 13] = w; k += TAG_F };
  for (const [d, e] of L) {
    const nm = tagName(e), uv = nm && tagSlot(nm); if (!uv) continue; const S = tagSeatOf(e, e.ap || AP0); if (!S) continue;
    const B = e.rig.B, bre = e.rig.bre || 0, tn = e.torn, gore = clamp(e.gore || 0), wet = clamp(wxBody(e) || 0), look = e.id === lid ? lk : 0, f = max(clamp((far - d) / fb), look);
    k = n * TAG_NV * TAG_F; bias = S.near;
    const nx = TAG.nx, ny = TAG.ny, sc = e.rig.k || 1, SA = armTagSeat(e), T_ = tagPose(SA || S, B, SA ? 0 : bre, tn, sc); S.pts.forEach((_, q) => { const r = q * 6; put(T_[r], T_[r + 1], T_[r + 2], T_[r + 3], T_[r + 4], T_[r + 5], (q % (nx + 1)) / nx, ((q / (nx + 1)) | 0) / ny, uv[0], uv[1], f, 0, gore, wet) });
    /* the chain and the steel tag (not on your own chest seen through your own eyes: it would swing before them) */
    const own = e === CAMV.hide, at = e.tagAt, no = !at && (!S.chain || own);
    if (no) { V.fill(0, k, k + (TAG.nk * 4 + 4) * TAG_F); n++; continue }
    let rest, Nn, up, side, kind = 1, pw = TAG.mw, ph = TAG.mh, p, gr = null;
    /* its chain broke and it lies somewhere by itself (52w): flat on the ground there, the chain in a loose loop beside it */
    if (at) {
      gr = e._tl && e._tl.at === at ? e._tl : (e._tl = tagLaid(at, e.tagA || 0)); p = rest = gr.p; Nn = gr.n; up = gr.up; side = gr.side; kind = 4; pw *= 1.5 * clamp(d / 4, 1, 1.7); ph = pw * TAG.mh / TAG.mw;
    } else {
    const R = tagSkin(B, S.pend, bre, tn).slice(), P0 = tagSkin(B, S.piv, bre, tn).slice(0, 3); P0[0] = (P0[0] + tagSkin(B, S.chain[TAG.nk + (TAG.nk >> 1)], bre, tn)[0]) / 2; P0[2] = (P0[2] + tagTmp[2]) / 2; P0[1] = (P0[1] + tagTmp[1]) / 2;
    rest = R.slice(0, 3); Nn = R.slice(3); up = norm(sub(P0, rest)); p = tagSwing(e, P0, rest, Nn, up, G.t);
    up = norm(sub(P0, p)); side = norm(cross(up, Nn)); Nn = cross(side, up);
    }
    /* somebody else has it in the hand: the plate hangs from their fingers before their eyes, the chain over them */
    const Hb = look > 0 && (!G.me || TAG.look.by === G.me.id) ? null : tagHolder(e);
    if (Hb) {
      const W = Hb.rig.w, hd = W['ha' + (tagHand(Hb) ? 'R' : 'L')], ey = W.hea || add(Hb.pos, [0, 1.1, 0]);
      if (hd) {
        up = [0, 1, 0]; Nn = norm(sub(ey, hd)); side = norm(cross(up, Nn)); Nn = norm(cross(side, up)); p = add(madd(hd, Nn, .015), [0, -.035 - TAG.mw * .42 * sc, 0]);
        gr = {n: Nn, L: [0, 1].map(s => Array.from({length: TAG.nk}, (_, i) => { const t = i / (TAG.nk - 1), x = (s ? 1 : -1) * (.012 + .016 * sin(min(1, t / .6) * PI)); return add(madd(madd(hd, side, x), Nn, t < .6 ? -.03 : .012), [0, t < .6 ? lerp(-.16, .012, t / .6) : lerp(.012, -.03, (t - .6) / .4), 0]) }))};
      }
    }
    if (look > 0) {
      /* up in front of whoever looks, turned to them, a little larger the nearer it comes; it settles with a small swing */
      const by = TAG.look.by, me = !G.me || by === G.me.id, D = CAMV.D || [0, 0, -1], rt = CAMV.rt || norm(cross(D, [0, 1, 0])), u2 = CAMV.up || cross(rt, D);
      if (me) {
        const z = .46, w = min(.30, 1.5 * z * (CAMV.hx || .7) * .62, 1.5 * z * (CAMV.hy || .5) * 1.0), q = add(madd(madd(cam, D, z), u2, -.055 * (CAMV.hy || .5) / .5 * 1), mul(rt, 0)), sw = sin((now - TAG.look.t0) * 3.1) * exp(-(now - TAG.look.t0) * .9);
        const tl = .16 + sw * .28, n1 = norm(add(add(mul(D, -1), mul(rt, tl)), mul(u2, .10 + .05 * sin(now * 1.3)))), l = smooth(0, 1, look), arc = sin(l * PI) * .05;
        p = add(mix3(p, q, l), [0, arc, 0]); Nn = norm(mix3(Nn, n1, l)); const u3 = norm(mix3(up, norm(madd(u2, rt, sw * .12)), l)); side = norm(cross(u3, Nn)); up = cross(Nn, side);
        pw = lerp(pw, w, l * l); ph = pw * TAG.mh / TAG.mw; kind = 3;
      }
    }
    const dp = sub(p, rest), cw = .0021 * sc;
    for (const s of [0, 1]) {
      let pr = null, u = 0; const L2 = gr ? gr.L[s].map(q => [...q, ...gr.n]) : S.chain.slice(s * TAG.nk, (s + 1) * TAG.nk).map(o => { const r = tagSkin(B, o, bre, tn), t = o.t * o.t; return [r[0] + dp[0] * t, r[1] + dp[1] * t, r[2] + dp[2] * t, r[3], r[4], r[5]] });
      /* its lower end: at the tag's hole */
      const l = L2[TAG.nk - 1], hole = kind == 3 ? madd(p, side, -pw * .42) : madd(p, up, pw * .42 * sc); l[0] = hole[0]; l[1] = hole[1]; l[2] = hole[2];
      if (look > 0 && kind == 3) { const a = gr ? madd(madd(hole, up, .4), side, .05 * (s ? 1 : -1)) : L2[0]; L2.forEach((q, i) => { const t = i / (TAG.nk - 1), y = lerp(a[1], hole[1], t) - .05 * sin(t * PI) * look; q[0] = lerp(q[0], lerp(a[0], hole[0], t), look); q[1] = lerp(q[1], y, look); q[2] = lerp(q[2], lerp(a[2], hole[2], t), look) }) }
      L2.forEach((q, i) => {
        const w = L2[min(i + 1, TAG.nk - 1)], v = L2[max(i - 1, 0)], t = norm(sub(w, v)), y = norm(cross(t, sub(cam, q))); if (i) u += dist(q, pr) / (.0040 * sc); pr = q;
        for (const m of [-1, 1]) put(q[0] + y[0] * cw * m, q[1] + y[1] * cw * m, q[2] + y[2] * cw * m, q[3], q[4], q[5], u, (m + 1) / 2, uv[0], uv[1], f, 2, gore, wet);
      });
    }
    /* the tag hangs by one end: its name runs up it on the chest; held up it lies level to be read */
    const hw = pw / 2 * (kind == 3 ? 1 : sc), hh = ph / 2 * (kind == 3 ? 1 : sc), ax = kind == 3 ? side : mul(up, -1), ay = kind == 3 ? up : side, off = kind == 3 ? 0 : .001;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(p[0] + ax[0] * hw * a + ay[0] * hh * b + Nn[0] * off, p[1] + ax[1] * hw * a + ay[1] * hh * b + Nn[1] * off, p[2] + ax[2] * hw * a + ay[2] * hh * b + Nn[2] * off, Nn[0], Nn[1], Nn[2], (a + 1) / 2, (b + 1) / 2, uv[0], uv[1], f, kind, gore, wet);
    n++;
  }
  if (!n) return; TAG.n = n;
  if (!TAG.va) tagInit();
  gl.useProgram(TAG.P.p); setU(TAG.P, LU); setU(TAG.P, {uVP: VP, uLet: T(TAG.tex, 9), uFill: .16 / (cx || 1)});
  gl.bindVertexArray(TAG.va); gl.bindBuffer(gl.ARRAY_BUFFER, TAG.vb); gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, n * TAG_NV * TAG_F), gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
  gl.drawElements(gl.TRIANGLES, n * TAG_NI, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(null); ST.dc++; ST.tri += n * TAG_NI / 3;
}
/* the shader is made with the others (12-human buildCharacters), the buffers here: every person has the same small grid */
function tagProg() { tagBody = null; TAG.P = prog(tagVS, tagFS()) }
function tagInit() {
  if (!TAG.P) tagProg();
  const I = [], nx = TAG.nx, ny = TAG.ny;
  for (let q = 0; q < TAG.most; q++) {
    let b = q * TAG_NV; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; I.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1) }
    b += (nx + 1) * (ny + 1); for (let s = 0; s < 2; s++) for (let i = 0; i < TAG.nk - 1; i++) { const a = b + s * TAG.nk * 2 + i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2) }
    b += TAG.nk * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  TAG.va = gl.createVertexArray(); TAG.vb = gl.createBuffer(); const ib = gl.createBuffer(), s = TAG_F * 4;
  gl.bindVertexArray(TAG.va); gl.bindBuffer(gl.ARRAY_BUFFER, TAG.vb);
  [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 4, 32], [4, 2, 48]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, s, o) });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null);
}
