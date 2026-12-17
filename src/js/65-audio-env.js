/* ===== Where you are, what is between you and a sound, what you are standing on =====
   Reads the world (trees from already-built chunks only, so sound never forces terrain generation),
   the layout (cliffs, the rim, water, the mask) and buildings. */

/* trees near (x, z), but only from chunks that already exist */
function auTrees(x, z, f) {
  const i = floor(x / TS), j = floor(z / TS);
  for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) {
    const cx = floor(a / TC), cz = floor(b / TC), c = chunks.get(cx * 4096 + cz);
    if (!c) continue;
    const t = c.tc[(b - cz * TC) * TC + a - cx * TC]; if (t) f(t);
  }
}
/* inside a barn or cabin? returns the region or null */
function auInside(p) {
  if (typeof structAt != 'function') return null;
  const s = structAt(p[0], p[2]); if (!s || !HOUSE[s.t]) return null;
  const [u, w] = toLoc(s, p[0], p[2]), B = HOUSE[s.t];
  return abs(u) < B.w && abs(w) < B.l && p[1] < s.h + B.h + .3 ? s : null;
}
const auDoor = (s, p) => { const [u, w] = toLoc(s, p[0], p[2]), B = HOUSE[s.t]; return abs(u) < B.door + .4 && w > B.l - 2.5 };

/* ---- occlusion: trunks, hills and walls between a and b. Returns {g, lp} ---- */
let auStamp = 0;
function auOcc(a, b) {
  const D = dist(a, b); if (D < 1.5) return { g: 1, lp: 20000 };
  let trees = 0, hill = 0, wall = 0; const st = ++auStamp;
  const L_ = min(D, 90), n = max(2, ceil(L_ / 3)), dx = b[0] - a[0], dz = b[2] - a[2], L2 = dx * dx + dz * dz || 1;
  for (let i = 1; i < n; i++) {
    const t = i / n * L_ / D, x = a[0] + dx * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + dz * t;
    /* ground right at either end does not count: a creek in its bed or a step behind a root is still heard */
    const dd = t * D; if (dd > 3 && D - dd > 3) { const th = terrainH(x, z); if (th > y + .25) hill = max(hill, th - y) }
    auTrees(x, z, q => {
      if (q._au === st) return;
      const u = ((q.x - a[0]) * dx + (q.z - a[2]) * dz) / L2;
      if (u < .02 || u > .98) return;
      if (hypot(a[0] + dx * u - q.x, a[2] + dz * u - q.z) < q.r + .12 && a[1] + (b[1] - a[1]) * u < q.y + q.H * .7) { q._au = st; trees++ }
    });
  }
  /* past 90 m: the forest in between, on average */
  if (D > 90) trees += (D - 90) / 100 * 5 * (AUE.dens * .6 + .25);
  const ia = auInside(a), ib = auInside(b);
  if (ia !== ib) { const s = ia || ib, p = ia ? b : a; wall = auDoor(s, p) || auDoor(s, ia ? a : b) ? .45 : 1 }
  trees = min(trees, 14);
  let g = pow(.965, trees), lp = 20000 * pow(.86, trees);
  if (hill > 0) { const k = min(1, hill / 4); g *= 1 - .55 * k; lp = min(lp, lerp(2500, 550, k)) }
  if (wall) { g *= 1 - .65 * wall; lp = min(lp, lerp(4000, 800, wall)) }
  return { g, lp: max(300, lp) };
}
/* for a new sound: a real ray while this frame's budget lasts, then a guess from distance and how dense the woods are */
function auOccOf(p) {
  if (!AU.ear) return { g: 1, lp: 20000 };
  if (AU.rayLeft > 0) { AU.rayLeft--; return auOcc(AU.ear, p) }
  const n = min(14, dist(AU.ear, p) / 100 * 5 * (AUE.dens * .6 + .25));
  return { g: pow(.965, n), lp: max(300, 20000 * pow(.86, n)) };
}

/* ---- the place around you: which reverb, how dense, how near the cliffs and the drop ---- */
const AUE = { dens: .4, w: { open: 1 }, rimD: 1e9, cliffD: 1e9, cliffP: null, rimP: null, inside: null, region: null, t: -1, water: 1e9, waterP: null };
function auProbe(p) {
  /* trees within ~14 m (from five points, each counted once) */
  const st = ++auStamp; let n = 0;
  for (const [ox, oz] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]]) auTrees(p[0] + ox, p[2] + oz, q => { if (q._au !== st && hypot(q.x - p[0], q.z - p[2]) < 14) { q._au = st; n += TREES[q.sp] && TREES[q.sp].dead ? .7 : 1 } });
  const [r] = regionAt(p[0], p[2]); AUE.region = r;
  const open = RT[r.t] && RT[r.t].clr > 30 ? 1 : 0;
  AUE.dens = damp(AUE.dens, clamp(n / 22), 2, .25);
  /* the nearest cliff face you can see (from its low side) */
  let cd = 1e9, cp = null, ch = 0;
  for (const C of CLIFFS) {
    const a = atan2(p[2] - C.z, p[0] - C.x), da = clamp(wrapA(a - C.a), -C.hs, C.hs), q = [C.x + cos(C.a + da) * C.R, 0, C.z + sin(C.a + da) * C.R];
    const r_ = hypot(p[0] - C.x, p[2] - C.z), low = (r_ - C.R) * C.up > 0, d = hypot(q[0] - p[0], q[2] - p[2]);
    if (low && d < cd) { cd = d; q[1] = terrainH(q[0], q[2]) + C.H * .5; cp = q; ch = C.H }
  }
  AUE.cliffD = cd; AUE.cliffP = cp; AUE.cliffH = ch;
  const rd = -rimDist(p[0], p[2]), h = hypot(p[0], p[2]) || 1; AUE.rimD = rd;
  AUE.rimP = [p[0] / h * (h + rd), p[1] - 30, p[2] / h * (h + rd)];
  AUE.inside = auInside(p);
  /* the mix of rooms */
  const cl = max(smooth(150, 25, cd) * min(1, ch / 8), smooth(230, 30, rd));
  const fi = max(open, smooth(.22, .06, AUE.dens)), de = smooth(.35, .85, AUE.dens) * (1 - fi);
  const w = { open: max(.05, 1 - fi - de), dense: de, field: fi * .9, cliff: cl * 1.6 };
  if (AUE.inside) { const k = AUE.inside.t == 'barn' ? 'barn' : 'cabin'; for (const q in w) w[q] *= .12; w[k] = 1 }
  AUE.w = w;
  /* the nearest water you can hear */
  let wd = 1e9, wp = null;
  const near = (x, z, P) => { const d = hypot(x - p[0], z - p[2]); if (d < wd) { wd = d; wp = P } };
  for (const C of auWaters()) { for (let i = 0; i < C.pts.length - 1; i++) { const a = C.pts[i], b = C.pts[i + 1], bx = b[0] - a[0], bz = b[1] - a[1], u = clamp(((p[0] - a[0]) * bx + (p[2] - a[1]) * bz) / (bx * bx + bz * bz || 1)); near(a[0] + bx * u, a[1] + bz * u, C) } }
  AUE.water = wd; AUE.waterP = wp;
}
/* creeks, and rivers if the world has them */
function auWaters() { const a = typeof CREEKS != 'undefined' ? CREEKS : []; return typeof RIVERS != 'undefined' && Array.isArray(RIVERS) ? a.concat(RIVERS.filter(r => r && r.pts)) : a }
/* the cliff echo: a slap back off rock, panned to where the rock is */
function auEcho(dt, ear, fwd) {
  const c = AU.ctx, t = c.currentTime;
  let d = 0, g = 0, pan = 0;
  if (AUE.cliffP && AUE.cliffD < 220) { d = 2 * AUE.cliffD / 343; g = .38 * smooth(220, 30, AUE.cliffD) * min(1, AUE.cliffH / 8); const v = sub(AUE.cliffP, ear); pan = clamp((v[0] * -fwd[2] + v[2] * fwd[0]) / (hypot(v[0], v[2]) || 1)) }
  /* the chasm: the sound goes down and comes back up, late and dark */
  const rg = .3 * smooth(260, 25, AUE.rimD);
  if (rg > g) { d = (2 * AUE.rimD + 160) / 343; g = rg; const v = sub(AUE.rimP, ear); pan = clamp((v[0] * -fwd[2] + v[2] * fwd[0]) / (hypot(v[0], v[2]) || 1)) }
  AU.echoIn.gain.setTargetAtTime(g, t, .4);
  if (d > .05) AU.echoDl.delayTime.setTargetAtTime(clamp(d, .05, 3.9), t, .8);
  if (AU.echoPan.pan) AU.echoPan.pan.setTargetAtTime(pan * .8, t, .3);
}
/* discrete echoes of one loud sound (a shot, a roar): virtual copies at the rock that sent it back */
function auEchoes(bank, src, vol, o = {}) {
  const ear = AU.ear; if (!ear) return;
  const direct = dist(src, ear), R = [];
  if (AUE.cliffP && AUE.cliffD < 320) R.push([AUE.cliffP, .55 * min(1, AUE.cliffH / 7), 3200]);
  if (AUE.rimD < 350) R.push([AUE.rimP, .32, 900, 160]);
  /* in the open, the wall of trees around the clearing answers */
  if (AUE.w.field > .5 && AUE.region) { const r = AUE.region, a = atan2(src[2] - r.z, src[0] - r.x) + PI; R.push([[r.x + cos(a) * 55, ear[1] + 4, r.z + sin(a) * 55], .25, 2400]) }
  for (const [P, k, lp, extra = 0] of R) {
    const path = dist(src, P) + dist(P, ear) + extra, dl = (path - direct) / 343;
    if (dl < .06 || dl > 4) continue;
    auPlay(auPick(bank), { bus: o.bus || 'sfx', pos: P, vol: vol * k * min(1, (direct + 10) / (path + 10)) * 1.6, ref: o.ref || 10, delay: dl, lp, send: .9, pri: 2, rate: o.rate || 1, hrtf: false });
  }
}

/* ---- what a footstep lands on: the sim says earth/wood/rock/metal/water; earth is refined here ---- */
function auSurface(p, kind) {
  if (kind == 'wood' || kind == 'rock' || kind == 'metal') return kind;
  const x = p[0], z = p[2], wl = typeof waterAt == 'function' ? waterAt(x, z) : null;
  if (wl != null && wl > p[1] - .08) return wl - p[1] > .3 ? 'wade' : 'splash';
  if (kind == 'water') return 'splash';
  if (typeof maskAt == 'function') {
    if (maskAt(x, z, 2) > .45) return 'gravel';
    if (maskAt(x, z, 0) > .45) return 'dirt';
    if (maskAt(x, z, 1) > .5) return 'mud';
  }
  const [r] = regionAt(x, z), T = RT[r.t] || {};
  if (T.clr > 30 || r.t == 'field') return 'grass';
  if (r.S && hypot(x - r.x, z - r.z) < r.R + 4) return 'dirt';
  if (r.t == 'pine' || r.t == 'fir') return n2(x / 9, z / 9) > .3 ? 'leaves' : 'needles';
  if (r.t == 'rocks') return n2(x / 7, z / 7) > .2 ? 'dirt' : 'leaves';
  return n2(x / 11 + 5, z / 11) > .55 ? 'needles' : 'leaves';
}
