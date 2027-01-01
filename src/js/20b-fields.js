/* ===== Farmland: real fields (docs/work/mode-rules.md: "farmland mostly fields and barns") =====
   On the Farmland map the land is divided into rectangular fields that lie like a patchwork, all along one direction:
   standing dead corn, stubble with hay bales, ploughed earth, uncut grain, pasture, orchards, and here and there a wood
   that was left. Between them run hedges, rows of trees, old fences and grass banks. A river, a pond, a cliff or a
   steep hill keeps its trees: nobody ploughs those.
   Everything follows from the seed when the woods are made (fieldsBuild), the same on every page. The rest of the game
   asks fieldAt(x, z). The ground (furrows, stubble rows) is drawn by the terrain shader from a small table of the same
   fields (FLD_GLSL); the plants are undergrowth near you (fieldTile) and plain cards further off (fieldFar).
   Woods made from an older setup (no amounts, 39c) never have fields. */
const FW = 112, FH = 84, FNC = 25, FNR = 36, FC0 = 12, FR0 = 18;      // the size of a field; how many columns and rows, and which holds the middle
const FK = {wood: 0, corn: 1, stub: 2, plough: 3, grain: 4, past: 5, orch: 6};
const FLD = {on: 0, c: 1, s: 0, X: [], Z: [], F: [], tr: new Map(), tex: null};
/* how close together the rows are, and the plants in a row (metres) */
const FROW = {1: [1.1, .92], 2: [.62, .8], 4: [.8, .66]};
const fldU = (x, z) => x * FLD.c + z * FLD.s, fldV = (x, z) => z * FLD.c - x * FLD.s;
const fldW = (u, v) => [u * FLD.c - v * FLD.s, u * FLD.s + v * FLD.c];

/* the nearest barn stands where you see it from where you start: over the first field, as far off as the hill lets you
   (the overlook falls away on most sides), never in the way of the sunset in the west */
function fieldHome(ring) {
  const r = ring.find(r => r.t == 'barn') || ring.find(r => r.t == 'cabin' || r.t == 'house'); if (!r) return;
  const a0 = atan2(r.z, r.x), e = hRaw(-4, 0) + 1.7; let best = [0, a0];
  for (const o of [0, .3, -.3, .6, -.6]) {
    const a = a0 + o, c = cos(a), s = sin(a); if (c < -.72) continue;
    for (let d = 88; d >= 46 && d > best[0] + 6; d -= 6) {
      const y = hRaw(c * d, s * d) + 4.5; let v = 9; for (let q = 6; q < d - 12; q += 4) v = min(v, lerp(e, y, q / d) - hRaw(c * q, s * q));
      if (v > .3) { best = [d, a]; break }
    }
  }
  const d = best[0] || 46; r.x = cos(best[1]) * d; r.z = sin(best[1]) * d; r.yaw = -best[1] - PI / 2;   // its door toward you
}
/* called while the woods are made, once the water and the buildings are where they are */
function fieldsBuild(on) {
  FLD.on = on ? 1 : 0; FLD.tr = new Map(); FLD.F = []; if (FLD.tex && gl) { gl.deleteTexture(FLD.tex); FLD.tex = null } if (!on) return;
  const a = (hsh(1, 2, 800) - .5) * 1.1; FLD.c = cos(a); FLD.s = sin(a);
  const X = FLD.X = [], Z = FLD.Z = [], S = REGL.filter(r => r.S);
  /* (the middle, where people start, lies well inside a field) */
  const u0 = FW * (.3 + .2 * hsh(1, 2, 806)), v0 = [];
  for (let c = 0; c <= FNC; c++) X.push((c - FC0) * FW - u0 + (hsh(c, 3, 801) - .5) * .34 * FW * (c == FC0 || c == FC0 + 1 ? 0 : 1));
  for (let c = 0; c < FNC; c++) { v0[c] = c == FC0 ? FH * .5 : hsh(c, 7, 802) * FH; Z[c] = []; for (let r = 0; r <= FNR; r++) Z[c].push((r - FR0) * FH - v0[c] + (hsh(c, r, 803) - .5) * .34 * FH) }
  FLD.v0 = v0; FLD.u0 = u0;
  const BAG = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 0, 0, 0];
  for (let c = 0; c < FNC; c++) for (let r = 0; r < FNR; r++) {
    const f = {c, r, k: 0, d: hsh(c, r, 804) < .5 ? 0 : 1, h: hsh(c, r, 805), x0: X[c], x1: X[c + 1], z0: Z[c][r], z1: Z[c][r + 1], S: [], wet: 0}; FLD.F.push(f);
    const m = fldW((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2); if (hypot(m[0], m[1]) > WR + 90) continue;
    /* what lies in it: water, a cliff, a steep side */
    let wet = 0, steep = 0, rim = 0, n = 0; const h = [], w = f.x1 - f.x0, d = f.z1 - f.z0;
    for (let i = 0; i <= 5; i++) for (let j = 0; j <= 4; j++) {
      const [x, z] = fldW(lerp(f.x0, f.x1, i / 5), lerp(f.z0, f.z1, j / 4)); h.push(hFeat(x, z)); n++;
      if (waterAt(x, z) != null) wet++; if (rimDist(x, z) > -45) rim++;
      if (i && j && abs(h[i * 5 + j] - h[i * 5 + j - 5]) / w * 5 + abs(h[i * 5 + j] - h[i * 5 + j - 1]) / d * 4 > .6) steep++;
    }
    f.wet = wet;
    f.k = rim > 3 || wet > 2 || steep > 8 ? 0 : BAG[floor(hsh(c, r, 807) * BAG.length)];
    if (CRAGS.some(C => { const u = fldU(C.x, C.z), v = fldV(C.x, C.z), r = CRAG[C.k].rc + 3; return u > f.x0 - r && u < f.x1 + r && v > f.z0 - r && v < f.z1 + r })) f.k = 0;   /* (nor one round a crag: 22i) */
    if (CLIFFS.some(C => { const u = fldU(C.x, C.z), v = fldV(C.x, C.z); return abs(clamp(u, f.x0, f.x1) - u) < C.R && abs(clamp(v, f.z0, f.z1) - v) < C.R })) f.k = 0;
  }
  /* where you start: a stubble field with its bales; the corn begins beyond it, on the side of the setting sun */
  const at = (c, r) => FLD.F[c * FNR + r], home = fldCell(0, 0), west = fldCell(-FW * .85, 0);
  home.k = FK.stub; if (!(west.wet > 6) && west != home) west.k = FK.corn;
  for (const [x, z] of [[FW * .8, 0], [0, FH], [0, -FH]]) { const f = fldCell(...fldL(x, z)); if (f && !f.k && f.wet < 3) f.k = [FK.past, FK.grain, FK.plough][floor(f.h * 3)] }
  for (const s of S) for (const f of FLD.F) { const u = fldU(s.x, s.z), v = fldV(s.x, s.z), R = s.R + 12; if (u > f.x0 - R && u < f.x1 + R && v > f.z0 - R && v < f.z1 + R) f.S.push(s) }
  /* the banks between them: each field's left side (el) and lower side (eb). 0 grass, 1 a row of trees, 2 a fence, 3 a hedge */
  const kind = (h, a, b) => !a || !b || !a.k || !b.k ? 0 : h < .3 ? 1 : h < (a.k == 5 || b.k == 5 ? .8 : .56) ? 2 : h < .82 ? 3 : 0;
  for (const f of FLD.F) {
    const q = f.c ? fldIn(f.c - 1, (f.z0 + f.z1) / 2) : null;
    f.el = kind(hsh(f.c, f.r, 810), f, q); f.eb = kind(hsh(f.c, f.r, 811), f, f.r ? at(f.c, f.r - 1) : null);
  }
  /* trees stand in rows: along some of the banks, and in the orchards */
  const put = (u, v, sp, s, id) => {
    const [x, z] = fldW(u, v), i = floor(x / TS), j = floor(z / TS), k = (i + 4096) * 8192 + j + 4096;
    if (rimDist(x, z) < -20 && hypot(x, z) > 24) FLD.tr.set(k, {x, z, sp, s, id});
  };
  for (const f of FLD.F) {
    if (f.el == 1) for (let v = f.z0 + 4, n = 0; v < f.z1 - 3; v += 7.6, n++) { const h = q => hsh(f.c * 64 + f.r, n, 812 + q); if (h(0) > .2) put(f.x0 + (h(1) - .5) * 1.6, v + (h(2) - .5) * 2.6, [8, 3, 8, 7, 13, 2, 8][floor(h(3) * 7)], .62 + .36 * h(4), n) }
    if (f.eb == 1) for (let u = f.x0 + 4, n = 0; u < f.x1 - 3; u += 7.6, n++) { const h = q => hsh(f.c * 64 + f.r, n, 822 + q); if (h(0) > .2) put(u + (h(2) - .5) * 2.6, f.z0 + (h(1) - .5) * 1.6, [8, 3, 8, 7, 13, 2, 8][floor(h(3) * 7)], .62 + .36 * h(4), n) }
    if (f.k == 6) for (let u = f.x0 + 9, i = 0; u < f.x1 - 7; u += 8.2, i++) for (let v = f.z0 + 9, j = 0; v < f.z1 - 7; v += 7.4, j++) { const h = q => hsh(i + f.c * 40, j + f.r * 40, 832 + q); if (h(0) > .13) put(u + (h(1) - .5) * .9, v + (h(2) - .5) * .9, h(3) < .8 ? 8 : 13, h(3) < .8 ? .29 + .1 * h(4) : .42, i * 40 + j) }
  }
}
const fldL = (u, v) => fldW(u, v);
/* the field of column c that row coordinate v is in */
function fldIn(c, v) {
  if (c < 0 || c >= FNC) return null;
  const Z = FLD.Z[c]; let r = clamp(floor((v + FLD.v0[c]) / FH) + FR0, 0, FNR - 1);
  if (v < Z[r]) r--; else if (v >= Z[r + 1]) r++;
  return r < 0 || r >= FNR ? null : FLD.F[c * FNR + r];
}
function fldCell(x, z) {
  const u = fldU(x, z), X = FLD.X; let c = clamp(floor((u + FLD.u0) / FW) + FC0, 0, FNC - 1);
  if (u < X[c]) c--; else if (u >= X[c + 1]) c++;
  return fldIn(c, fldV(x, z));
}
/* what is at (x,z): {f the field, k what grows (0 a wood), e metres in from its edge, yard: beside a building}. One shared answer */
const FLA = {f: null, k: 0, e: 0, yard: 0};
function fieldAt(x, z) {
  FLA.f = null; FLA.k = FLA.e = FLA.yard = 0; if (!FLD.on) return FLA;
  const f = fldCell(x, z); if (!f) return FLA;
  const u = fldU(x, z), v = fldV(x, z);
  FLA.f = f; FLA.k = f.k; FLA.e = min(u - f.x0, f.x1 - u, v - f.z0, f.z1 - v);
  for (const s of f.S) if (hypot(s.x - x, s.z - z) < s.R + 9) { FLA.yard = 1; break }
  return FLA;
}
/* which bank is nearest there (0 grass, 1 trees, 2 fence, 3 hedge) */
function fldBank(f, x, z) {
  const u = fldU(x, z), v = fldV(x, z), d = [u - f.x0, f.x1 - u, v - f.z0, f.z1 - v], i = d.indexOf(min(...d));
  if (i == 0) return f.el; if (i == 2) return f.eb;
  const q = i == 1 ? fldIn(f.c + 1, v) : FLD.F[f.c * FNR + f.r + 1]; return q ? i == 1 ? q.el : q.eb : 0;
}
/* 20-world treeAt asks here first on Farmland: a tree of these rows, null for open ground, undefined: as in any wood */
function fieldTree(i, j, x, z) {
  const q = FLD.tr.get((i + 4096) * 8192 + j + 4096);
  if (q) {
    const F = fieldAt(q.x, q.z); if (F.yard || maskAt(q.x, q.z, 3) > .45 || waterAt(q.x, q.z) != null || q.x < 0 && q.x > -92 && abs(q.z) < -q.x * .5 + 7) return null;
    const T = TREES[q.sp], h = k => hsh(i, j, k); return {x: q.x, z: q.z, y: terrainH(q.x, q.z), s: q.s, sp: q.sp, a: h(6) * TAU, tl: (h(7) - .5) * .1, tm: (h(8) - .5) * .1, r: T.r * q.s, H: T.H * q.s, i, j};
  }
  const F = fieldAt(x, z); return F.k || F.yard || F.f && F.e < 2.5 ? null : undefined;
}

/* ---------- what stands in the fields: bales, fences, scarecrows (22-props buildProps, at its end) ---------- */
function fieldProps(put, free) {
  ROCKC = ROCKC.filter(C => !fieldAt(C.x, C.z).k);   // boulders were cleared off the land long ago
  /* never across a trail or the road */
  const way = new Set(), wk = (x, z) => floor(x / 5) * 8192 + floor(z / 5);
  for (const P of [...TRAILS.map(t => t.pts), ...(ROAD ? [ROAD.pts] : [])]) for (let i = 0; i < P.length - 1; i++) for (let t = 0; t < 1; t += .25) way.add(wk(lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t)));
  const clear = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (way.has(wk(x + a * 4, z + b * 4))) return false; return true };
  const L = FLD.F.filter(f => f.k).map(f => [hypot(...fldW((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2)), f]).sort((a, b) => a[0] - b[0]);
  const ya = atan2(FLD.s, FLD.c); let fen = 0, bale = 0, crow = 0;
  /* a fence runs in lengths of five or so with openings between them, and part of it has fallen: people, bots and the monster get through */
  const run = (u0, v0, du, dv, n, id) => {
    for (let k = 0; k < n && fen < 560; k++) {
      if (k % 7 > 4 || hsh(id, floor(k / 7), 840) < .24) continue;
      const [x, z] = fldW(u0 + du * (k + .5) * 3.05, v0 + dv * (k + .5) * 3.05); if (!free(x, z, .4) || !clear(x, z)) continue;
      put(hsh(id, k, 841) < .2 ? 'fenceB' : 'fence', x, z, -ya + (dv ? PI / 2 : 0) + (hsh(id, k, 842) - .5) * .06); fen++;
    }
  };
  for (const [d, f] of L) {
    const id = f.c * 64 + f.r;
    if (f.el == 2) run(f.x0, f.z0, 0, 1, floor((f.z1 - f.z0) / 3.05), id);
    if (f.eb == 2) run(f.x0, f.z0, 1, 0, floor((f.x1 - f.x0) / 3.05), id + 9000);
    if (f.k == FK.stub) for (let u = f.x0 + 12, i = 0; u < f.x1 - 8; u += 19, i++) for (let v = f.z0 + 11, j = 0; v < f.z1 - 8; v += 17, j++) {
      const h = q => hsh(id * 8 + i, j, 850 + q); if (h(0) < .42 || bale > 320) continue;
      const [x, z] = fldW(u + (h(1) - .5) * 5, v + (h(2) - .5) * 5); if (free(x, z, 1.2) && clear(x, z)) { put('hay', x, z, h(3) * TAU); bale++ }
    }
    if (f.k == FK.corn && crow < 14 && (d < 200 || f.h < .6)) {
      const [x, z] = fldW(lerp(f.x0, f.x1, .3 + .4 * f.h), lerp(f.z0, f.z1, .3 + .4 * hsh(id, 1, 860))); if (free(x, z, 1.5) && clear(x, z)) { put('scare', x, z, atan2(-x, -z) + (f.h - .5) * 1.4); crow++ }
    }
  }
}
/* a scarecrow: a cross of poles in an old coat, a sack for a head and a hat. From across the corn it is a man standing there */
function scareMesh() {
  const m = new Mesh(), D = L.DEAD, r = rng(71), cl = 28;
  pole(m, [0, -.4, 0], [.02, 2.75, 0], .045, D, 41); pole(m, [-.98, 2.12, .02], [.98, 2.2, 0], .035, D, 42, {n: 5});
  /* the coat hangs off the crossbar: two sides that do not meet, sleeves, rags */
  const flap = (pts, w) => { for (let i = 0; i < pts.length - 1; i++) board(m, pts[i], pts[i + 1], lerp(w[0], w[1], i / (pts.length - 1)), .025, cl, [0, 0, 1], {ou: r()}) };
  for (const s of [-1, 1]) {
    flap([[s * .17, 2.22, .07], [s * .2, 1.75, .11], [s * .24, 1.2, .1]], [.34, .4]); flap([[s * .17, 2.22, -.07], [s * .19, 1.7, -.1], [s * .21, 1.12, -.12]], [.34, .42]);
    m.tube([[s * .28, 2.2, 0], [s * .58, 2.16, .01], [s * .86, 2.1, .02]], [.115, .1, .12], 8, cl, {ur: 1, vs: 1});
    for (let i = 0; i < 4; i++) { const a = i * 1.6; m.tube([[s * .86, 2.12, .02], [s * (1.0 + r() * .08), 2.0 - r() * .12, .02 + sin(a) * .06]], [.016, .004], 3, 31, {ur: 1}) }   // straw at the cuffs
    for (let i = 0; i < 3; i++) flap([[s * (.1 + i * .1), 1.2, .1 - i * .08], [s * (.12 + i * .11), .92 - r() * .14, .1 - i * .08]], [.1, .05]);
  }
  /* the head: a sack tied at the neck, leaning */
  m.tube([[.02, 2.26, 0], [.03, 2.34, .01], [.05, 2.46, .03], [.07, 2.6, .04], [.08, 2.7, .04]], [.05, .11, .15, .14, .05], 10, 31, {ur: 1, vs: .8, cap: 31});
  for (const x of [-.055, .06]) box(m, [.055 + x, 2.52, .17], [.02, .024, .012], I3, 22);
  m.tube([[-.02, 2.64, .03], [.075, 2.65, .04], [.17, 2.66, .05]], [.01, .01, .01], 4, cl, {ur: 1});
  { const c = [.075, 2.63, .04]; m.tube([c, [c[0] + .004, c[1] + .02, c[2]]], [.3, .27], 12, D, {ur: 1, cap: D}); m.tube([[c[0], c[1] + .01, c[2]], [c[0] + .02, c[1] + .2, c[2]]], [.16, .12], 10, D, {ur: 1, cap: D}) }
  return m;
}

/* ---------- the plants near you: part of an undergrowth tile (20-world tile) ---------- */
/* what the undergrowth does at (x,z) in a field: undefined as in any wood, 0 nothing, else [type, size]. a, b: random numbers */
function fieldGrow(x, z, a, b) {
  const F = fieldAt(x, z); if (!F.f || !F.k && F.e > 2.6) return undefined;
  if (F.yard) return a < .5 ? [1, .4 + b * .45] : 0;
  if (F.e < 3) {
    const bk = fldBank(F.f, x, z);
    if (bk == 3 && F.e < 1.3) return a < .62 ? a < .4 ? [2, 1.05 + b * .75] : [7, .9 + b * .7] : [1, .9 + b * .7];
    return a < .72 ? [1, .55 + b * .8] : a > .97 ? [2, .7 + b * .6] : 0;
  }
  if (F.k == 5) return a < .62 ? [1, .3 + b * .4] : a > .985 ? [7, .5 + b * .5] : 0;
  if (F.k == 6) return a < .72 ? [1, .5 + b * .6] : 0;
  return a < (F.k == 3 ? .012 : .03) ? [1, .3 + b * .4] : 0;   // a weed here and there
}
/* the crops of one tile, in their rows: added to o as [type 9 corn 10 grain 11 stubble, x, y, z, size, turn, random] */
function fieldTile(tx, tz, o, r) {
  const X = tx * TL, Z = tz * TL, seen = new Set(); let H = null; const HN = 8, HS = TL / HN;   // (heights every 2 m: asking the land for every plant took too long)
  const hAt = (x, z) => { if (!H) { H = []; for (let j = 0; j <= HN; j++) for (let i = 0; i <= HN; i++) H.push(terrainH(X + i * HS, Z + j * HS)) } const u = (x - X) / HS, v = (z - Z) / HS, i = min(HN - 1, floor(u)), j = min(HN - 1, floor(v)), k = j * (HN + 1) + i, lo = min(H[k], H[k + 1], H[k + HN + 1], H[k + HN + 2]), hi = max(H[k], H[k + 1], H[k + HN + 1], H[k + HN + 2]); if (hi - lo > .9) return hi - lo > 1.7 ? null : terrainH(x, z);/* a ditch: nobody sows its sides */ return lerp(lerp(H[k], H[k + 1], u - i), lerp(H[k + HN + 1], H[k + HN + 2], u - i), v - j) };
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5], [.5, 0], [0, .5], [1, .5], [.5, 1]]) {
    const f = fldCell(X + a * TL * .999, Z + b * TL * .999); if (!f || seen.has(f)) continue; seen.add(f);
    const P = FROW[f.k]; if (!P) continue;
    /* along s the rows follow each other, along t runs a row */
    const c4 = [[X, Z], [X + TL, Z], [X, Z + TL], [X + TL, Z + TL]], U = c4.map(q => fldU(...q)), V = c4.map(q => fldV(...q)), [S_, T_, s0, s1, t0, t1] = f.d ? [V, U, f.z0, f.z1, f.x0, f.x1] : [U, V, f.x0, f.x1, f.z0, f.z1];
    const i0 = ceil((max(s0 + 3.6, min(...S_)) - s0) / P[0]), i1 = floor((min(s1 - 3.6, max(...S_)) - s0) / P[0]), j0 = ceil((max(t0 + 3.6, min(...T_)) - t0) / P[1]), j1 = floor((min(t1 - 3.6, max(...T_)) - t0) / P[1]);
    const ty = f.k == 1 ? 9 : f.k == 4 ? 10 : 11, yw = atan2(f.d ? FLD.c : -FLD.s, f.d ? FLD.s : FLD.c);   // (a card's width lies along its row)
    for (let i = i0; i <= i1; i++) {
      if (f.k == 1 && i % 11 == 5) continue;   // a way through the corn, where the tractor went
      for (let j = j0; j <= j1; j++) {
        const h = q => hsh(i * 64 + f.c, j * 64 + f.r, 870 + q), s = s0 + i * P[0] + (h(1) - .5) * .16, t = t0 + (j + (h(2) - .5) * .7) * P[1], [x, z] = f.d ? fldW(t, s) : fldW(s, t);
        if (x < X || x >= X + TL || z < Z || z >= Z + TL || h(0) < .07 || rimDist(x, z) > -8) continue;
        /* trodden and blown down in places */
        if (n2(x / 11 + 31, z / 11) > .5 && h(3) < .8) continue;
        if (maskAt(x, z, 0) + maskAt(x, z, 2) > .3 || maskAt(x, z, 3) > .4 || f.wet && waterAt(x, z) != null || f.S.some(q => hypot(q.x - x, q.z - z) < q.R + 9)) continue;
        const sc = f.k == 1 ? .86 + h(4) * .26 : f.k == 4 ? .84 + h(4) * .36 : .8 + h(4) * .5, w = yw + (h(5) - .5) * (f.k == 2 ? .3 : .9), ln = (h(6) - .5) * .16;
        const y = hAt(x, z); if (y == null) continue;
        o.push([ty, x, y - .04, z, sc, m3q(basis([ln, 1, (h(7) - .5) * .16], [sin(w), 0, cos(w)])), h(8)]);
      }
    }
  }
}
/* their meshes: [near, further]. Corn 33 and dry stalks 34 are layers of their own in the prop shader (30-render) */
function fieldMeshes() {
  const cards = (seed, n, w, h, layer, sw, ln) => { const r = rng(seed), m = new Mesh(); for (let i = 0; i < n; i++) { const a = i / n * PI + (r() - .5) * .3, z = n > 1 ? (i - (n - 1) / 2) * .1 : 0; m.card([(r() - .5) * .1, -.03, z], norm([(r() - .5) * ln, 1, (r() - .5) * ln]), [cos(a), 0, sin(a)], h * (.92 + .16 * r()), w, layer, {seg: 2, g: .03, sw, ao: .22, nb: [0, 1.2, 0]}) } return m };
  MS.ug[9] = [cards(5, 3, .56, 2.25, 33, .5, .12).build(), cards(6, 2, .56, 2.25, 33, .5, .1).build()];
  MS.ug[10] = [cards(7, 3, .5, .98, 34, .8, .3).build(), cards(8, 2, .5, .98, 34, .8, .3).build()];
  MS.ug[11] = [cards(9, 1, .3, .17, 34, .1, .5).build(), cards(9, 1, .32, .16, 34, .1, .2).build()];
  /* a piece of cornfield seen from afar: four plants along the row, three across */
  const m = new Mesh(); for (let i = 0; i < 4; i++) m.card([-1.65 + i * 1.1, -.05, 0], [0, 1, 0], [1, 0, 0], 2.2, .58, 33, {seg: 1, sw: .4, ao: .3, nb: [0, 1.2, 0]}); for (let i = 0; i < 3; i++) m.card([.3, -.05, -1.1 + i * 1.1], [0, 1, 0], [0, 0, 1], 2.2, .58, 33, {seg: 1, sw: .4, ao: .3, nb: [0, 1.2, 0]});
  MS.cornF = m.build();
}
/* the corn too far off for its plants: a chunk's pieces are worked out once, a few dozen a frame */
const fieldFar = {near: 27, far: () => Q === QUAL.low ? 105 : 170};
function fieldFarSpots(c) {
  const L = [], X = c.cx * CH, Z = c.cz * CH, seen = new Set();
  for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) {
    const f = fldCell(X + a * CH / 4.001, Z + b * CH / 4.001); if (!f || f.k != 1 || seen.has(f)) continue; seen.add(f);
    const S = f.d ? [f.z0, f.z1, f.x0, f.x1] : [f.x0, f.x1, f.z0, f.z1];
    for (let s = S[0] + 5.2, i = 0; s < S[1] - 4; s += 3.3, i++) for (let t = S[2] + 5.8 + (i % 2) * 1.5; t < S[3] - 5; t += 4.4) {
      const [x, z] = f.d ? fldW(t, s) : fldW(s, t); if (x >= X && x < X + CH && z >= Z && z < Z + CH) L.push([x, z, f]);
    }
  }
  return L;
}
/* up to n more of them looked at: is there corn, how high is the ground, which way do the rows run */
function fieldFarStep(C, n) {
  for (; n > 0 && C.i < C.q.length; n--) {
    const [x, z, f] = C.q[C.i++];
    if (maskAt(x, z, 0) + maskAt(x, z, 2) > .3 || maskAt(x, z, 3) > .5 || f.wet && waterAt(x, z) != null || rimDist(x, z) > -8 || n2(x / 11 + 31, z / 11) > .55 || f.S.some(q => hypot(q.x - x, q.z - z) < q.R + 10)) continue;
    const h = hsh(round(x * 4), round(z * 4), 880); C.L.push([x, min(terrainH(x, z), terrainH(x + 1, z + 1)) - .06, z, .9 + h * .18, f.qf || (f.qf = qY(atan2(f.d ? FLD.c : -FLD.s, f.d ? FLD.s : FLD.c) - PI / 2)), h]);
  }
}
function fieldFarList(c) { const C = c.corn || (c.corn = {q: fieldFarSpots(c), i: 0, L: []}); fieldFarStep(C, 1e9); return C.L }
function fieldFarBatch(cam, fr, vis, warm, list) {
  if (!FLD.on || !MS.cornF) return;
  let bud = warm ? 1e9 : 40; const R = fieldFar.far(), A = [];
  for (const c of vis) {
    if (c.d > R + 45) continue;
    if (!c.corn) { if (bud <= 0) continue; c.corn = {q: fieldFarSpots(c), i: 0, L: []}; bud -= 10 }
    if (bud > 0 && c.corn.i < c.corn.q.length) { const k = c.corn.i; fieldFarStep(c.corn, bud); bud -= c.corn.i - k }
    for (const q of c.corn.L) { const d = hypot(q[0] - cam[0], q[2] - cam[2]); if (d > fieldFar.near && d < R && inFr(fr, q[0], q[1] + 1, q[2], 3)) A.push(q) }
  }
  /* at the end of their reach they sink away instead of going out all at once */
  list(MS.cornF, () => { for (const q of A) { const d = hypot(q[0] - cam[0], q[2] - cam[2]), k = q[3] * smooth(R, R - 22, d); push(q[0], q[1], q[2], 1, q[4], q[3], k * smooth(fieldFar.near, fieldFar.near + 5, d), q[3], q[5]) } });
}

/* the fields on the creature's map: open land is pale, corn (where people hide) darker, a wood nothing */
function fieldMap(c, k, me) {
  const C = ['', 'rgba(176,150,74,.30)', 'rgba(150,140,96,.17)', 'rgba(120,98,74,.18)', 'rgba(170,150,80,.21)', 'rgba(110,130,84,.17)', 'rgba(104,120,84,.21)'], pu = fldU(me.pos[0], me.pos[2]), pv = fldV(me.pos[0], me.pos[2]), R = 285;
  c.save(); c.transform(FLD.c, FLD.s, -FLD.s, FLD.c, 0, 0);
  for (const f of FLD.F) if (f.k && f.x1 > pu - R && f.x0 < pu + R && f.z1 > pv - R && f.z0 < pv + R) { c.fillStyle = C[f.k]; c.fillRect((f.x0 + 1.5 - pu) * k, (f.z0 + 1.5 - pv) * k, (f.x1 - f.x0 - 3) * k, (f.z1 - f.z0 - 3) * k) }
  c.restore();
}

/* ---------- the ground, in the terrain shader ---------- */
/* the table: row 0 the lines between the columns [x, the column's own shift]; then each field [its lower line, kind, direction, random] */
function fieldTex() {
  if (!FLD.on || !gl) return TNoise; if (FLD.tex) return FLD.tex;
  const W = FNC + 1, H = FNR + 2, d = new Float32Array(W * H * 4);
  for (let c = 0; c <= FNC; c++) { d[c * 4] = FLD.X[c]; d[c * 4 + 1] = FLD.v0[c] || 0 }
  for (let c = 0; c < FNC; c++) for (let r = 0; r <= FNR; r++) { const f = FLD.F[c * FNR + r], k = ((r + 1) * W + c) * 4; d[k] = FLD.Z[c][r]; if (f && r < FNR) { d[k + 1] = f.k; d[k + 2] = f.d; d[k + 3] = f.h } }
  const t = FLD.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.FLOAT, d);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  return t;
}
const fieldU = () => ({uFlT: T(fieldTex(), 6), uFld: [FLD.c, FLD.s, FLD.on ? 1 : 0, FLD.u0 || 0]});
/* fldA: kind (0: none), metres from the edge, which way the rows follow each other (world xz), how far along that way.
   fldPaint lays the field over the ground's colour A and its slope N: dt dirt, ms moss, ds straw, n noise */
const FLD_GLSL = `uniform highp sampler2D uFlT;uniform vec4 uFld;
vec4 fldA(vec2 p,out vec4 w){w=vec4(0);vec2 q=vec2(p.x*uFld.x+p.y*uFld.y,p.y*uFld.x-p.x*uFld.y);
 int c=clamp(int(floor((q.x+uFld.w)/${FW}.))+${FC0},0,${FNC - 1});vec4 a=texelFetch(uFlT,ivec2(c,0),0),b=texelFetch(uFlT,ivec2(c+1,0),0);
 if(q.x<a.x&&c>0){c--;b=a;a=texelFetch(uFlT,ivec2(c,0),0);}else if(q.x>=b.x&&c<${FNC - 1}){c++;a=b;b=texelFetch(uFlT,ivec2(c+1,0),0);}
 int r=clamp(int(floor((q.y+a.y)/${FH}.))+${FR0},0,${FNR - 1});vec4 f=texelFetch(uFlT,ivec2(c,r+1),0),g=texelFetch(uFlT,ivec2(c,r+2),0);
 if(q.y<f.x&&r>0){r--;g=f;f=texelFetch(uFlT,ivec2(c,r+1),0);}else if(q.y>=g.x&&r<${FNR - 1}){r++;f=g;g=texelFetch(uFlT,ivec2(c,r+2),0);}
 w=vec4(f.z>.5?vec2(-uFld.y,uFld.x):vec2(uFld.x,uFld.y),f.z>.5?q.y-f.x:q.x-a.x,f.w);
 return vec4(f.y,min(min(q.x-a.x,b.x-q.x),min(q.y-f.x,g.x-q.y)),0,0);}
void fldPaint(vec2 p,vec3 G,vec3 n,vec3 dt,vec3 ms,vec3 ds,float wr,inout vec3 A,inout vec3 N,inout float R){
 vec4 w,f=fldA(p,w);int k=int(f.x+.5);float fw=max(fwidth(p.x),fwidth(p.y));if(k==0)return;float in_=smoothstep(1.9,3.6,f.y+(n.r-.5)*2.4)*(1.-wr),big=.86+.28*n.g;
 vec3 g=ms*vec3(1.35,1.2,.95)*big;/* the grass bank, and pasture */A=mix(A,g,.8*(1.-wr));if(k>4)return;
 float P=k==1?${FROW[1][0]}:k==2?${FROW[2][0]}:k==3?.92:${FROW[4][0]},s=w.z/P,aa=1.-smoothstep(.22,.55,fw/P),c=cos(6.2832*s)*aa,si=sin(6.2832*s)*aa,tr=step(.5,fract(w.z/(P*11.)))*.16+.92;
 dt=mix(vec3(dot(dt,vec3(.35,.45,.2))),dt,.75);dt*=min(1.,.085/max(dt.r,.001));/* (no pale stones) */ds=dot(ds,vec3(.4,.4,.2))*vec3(1.18,1.02,.66);/* straw, not red leaves */
 vec3 e=dt*vec3(1.25,1.1,.95);
 if(k==3){e*=(.78+.42*c)*tr*big;}/* furrows: the ridges catch the light */
 else if(k==2){e=mix(e*.9,ds,clamp(.42+.3*c+(n.b-.5)*.9,0.,1.))*tr*big;}
 else if(k==1){e=mix(e,ds*.75,clamp(.3-.22*c+(n.b-.5)*.8,0.,1.))*big*.85;}
 else e=mix(e,ds*.95,.62+.2*(n.b-.5))*big;
 A=mix(A,e,in_);N=normalize(mix(N,normalize(G*1.0+vec3(w.x,0.,w.y)*si*(k==3?.72:k==1?.34:.2)+(N-G)*.7),in_));R=mix(R,.93,in_);}`;
/* dead corn: three stalks, their long leaves hanging, an ear, a tassel */
function paintCorn(S) {
  const [a, g] = cv(S), r = rng(47), k = S / 1024; g.lineCap = 'round';
  const col = (b, gr) => `rgb(${(lerp(150, 104, gr) * b) | 0},${(lerp(121, 104, gr) * b) | 0},${(lerp(70, 50, gr) * b) | 0})`;
  const leaf = (x, y, sd, l, rise, drop, w, b, gr) => {   // up and out from the stalk, over, and down
    const x1 = x + sd * l * .45, y1 = y - rise, x2 = x + sd * l, y2 = y + drop, n = 16, L_ = [], R_ = [];
    for (let i = 0; i <= n; i++) { const t = i / n, q = 1 - t, X = q * q * x + 2 * q * t * x1 + t * t * x2, Y = q * q * y + 2 * q * t * y1 + t * t * y2, dx = 2 * q * (x1 - x) + 2 * t * (x2 - x1), dy = 2 * q * (y1 - y) + 2 * t * (y2 - y1), d = hypot(dx, dy) || 1, W = w * sin(PI * min(1, .18 + t * .82)) * (1 + .22 * sin(t * 23 + x)) * (t > .8 ? 1 - (t - .8) * 3 : 1); L_.push([X - dy / d * W, Y + dx / d * W]); R_.push([X + dy / d * W, Y - dx / d * W]) }
    const q = g.createLinearGradient(x, y, x2, y2); q.addColorStop(0, col(b * .8, gr)); q.addColorStop(.5, col(b * 1.12, gr)); q.addColorStop(1, col(b * .72, gr * .4)); g.fillStyle = q;
    g.beginPath(); L_.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); R_.reverse().forEach(p => g.lineTo(...p)); g.fill();
    g.strokeStyle = col(b * 1.3, gr); g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke();
  };
  for (const [cx, top, b0] of [[.3, .84, .74], [.7, .9, .8], [.5, .97, 1]]) {
    const x0 = S * cx, H = S * top, ln = (r() - .5) * S * .06, at = t => [x0 + ln * t * t, S - H * t];
    for (let i = 0; i < 11; i++) { const t = .1 + i * .077, [x, y] = at(t), sd = i % 2 ? 1 : -1, l = S * (.2 + .13 * sin(t * 3)) * (.8 + .4 * r()); leaf(x, y, sd, l, S * (.05 + .07 * r()), S * (.05 + .13 * r()), (13 + 7 * r()) * k, b0 * (.66 + .45 * r()), r() < .3 ? .7 : .1) }
    g.strokeStyle = col(b0 * .85, .25); for (let i = 0; i < 12; i++) { const p = at(i / 12), q = at((i + 1) / 12); g.lineWidth = (13 - i * .65) * k; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); g.strokeStyle = col(b0 * (.75 + .3 * (i % 2)), .25) }
    { const [x, y] = at(.5 + r() * .1), sd = r() < .5 ? 1 : -1; g.save(); g.translate(x + sd * 13 * k, y - 26 * k); g.rotate(sd * .35); g.fillStyle = col(b0 * 1.15, .05); g.beginPath(); g.ellipse(0, 0, 17 * k, 56 * k, 0, 0, TAU); g.fill(); g.restore() }
    g.lineWidth = 3.4 * k; for (let i = 0; i < 9; i++) { const [x, y] = at(.97), q = (r() - .5) * 1.5; g.strokeStyle = col(b0 * (.7 + .4 * r()), 0); g.beginPath(); g.moveTo(x, y + 10 * k); g.quadraticCurveTo(x + q * 24 * k, y - 26 * k, clamp(x + q * 60 * k, 4, S - 4), max(3, y - (28 + r() * 26) * k)); g.stroke() }
  }
  return [a];
}
