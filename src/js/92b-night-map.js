/* ===== The map of the night (docs/work/end-of-night.md) =====
   The stretch of woods a night was played in, from above: the land itself (hills in relief, forest, clearings and
   fields, rivers and ponds), the places in it (barns, cabins, lamps, camps, wrecks) and the way each person and each
   monster went. The results open on it (92e-end-screen puts the marks on it).
   The host records the paths (trailStep, a point every few seconds) and packs them into the night's result
   (trailPack), so everyone who sees the results gets the same map. The land is not sent: it is drawn again from the
   night's seed (whoever shows the results has that world loaded). */

/* ---- recording (host) ---- */
const TRAIL_DT = 3;
function trailStep(dt) {
  if (G.phase != 'play' || G.winner) return;
  G.trT = (G.trT ?? 0) - dt;
  if (G.trT > 0) return;
  G.trT = TRAIL_DT;
  for (const e of G.ents) {
    if (e.out) continue;
    const p = [round(e.pos[0]), round(e.pos[2])];
    if (!e.p0) e.p0 = p;
    const dead = !alive(e) || e.kst;
    if (dead) { if (!e.dp) e.dp = p; continue }
    /* e.trail, not e.tr: e.tr is the trunk radius of the tree a creature is climbing (40-sim latch), and it is sent */
    const T = e.trail || (e.trail = []), l = T[T.length - 1];
    if (!l || hypot(l[0] - p[0], l[1] - p[1]) > 2.5) T.push(p);
  }
}
/* a path in at most 100 points, flattened: small enough to keep in the history and to send */
function trailPack(e, ok) {
  const T = [...(e.trail || [])], p = [round(e.pos[0]), round(e.pos[2])];
  if (!ok && e.dp) T.push(e.dp); else T.push(p);
  const n = T.length, k = max(1, n / 100), out = [];
  for (let i = 0; i < n; i += k) { const q = T[floor(i)]; out.push(q[0], q[1]) }
  const L = T[n - 1]; if (out[out.length - 2] != L[0] || out[out.length - 1] != L[1]) out.push(L[0], L[1]);
  return {p0: e.p0 || T[0], dp: ok ? (e.out ? p : 0) : e.dp || p, tr: out};
}

/* ---- where it is on the screen ---- */
const NMAP = {R: null, land: null, V: null, job: 0, wc: null, done: 0};
/* people's colours: bright and far apart, none near the monsters' red */
const NM_COL = ['#f1dfae', '#7fc6ea', '#9fdc8c', '#f3a6c8', '#8fe0d0', '#e7c46a', '#ffb98a', '#d0e86a', '#c9b6ff', '#7fe0a0', '#ffd0a0', '#b8e0ff', '#e9e9e9', '#d9a0e8', '#a8c79a', '#f0c0b0'];
const nmMonCol = i => ['#e3261c', '#ff8a3c', '#d6508a'][i % 3];
/* the stretch of woods the night was played in: every path, start and death, with room round them */
function nmBox(R) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0;
  const take = (x, z) => { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); n++ };
  for (const e of [...R.P, ...R.M]) { if (e.p0) take(e.p0[0], e.p0[1]); if (e.dp) take(e.dp[0], e.dp[1]); const t = e.tr || []; for (let i = 0; i < t.length; i += 2) take(t[i], t[i + 1]) }
  if (!n) return {cx: 0, cz: 0, hw: 260, hh: 260, none: 1};
  return {cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hw: (x1 - x0) / 2 + 26, hh: (z1 - z0) / 2 + 26};
}
const NM_OVER = .14;   // the picture reaches this much past every edge of the screen: the camera leaves it sideways as it dives
/* F: the part of the screen that is free for the map (CSS px); the land goes on under everything else */
function nmView(R, F, W, H) {
  const b = nmBox(R), k = min(F.w / 2 / b.hw, F.h / 2 / b.hh, min(F.w, F.h) / 180);   // (never closer than 180 m across)
  const wx = b.cx - (F.x + F.w / 2 - W / 2) / k, wz = b.cz - (F.y + F.h / 2 - H / 2) / k;   // the point under the middle of the screen
  return {W, H, F, k, wx, wz, X: x => (x - wx) * k + W / 2, Y: z => (z - wz) * k + H / 2, x0: wx - W * (.5 + NM_OVER) / k, z0: wz - H * (.5 + NM_OVER) / k, w: W * (1 + 2 * NM_OVER) / k, h: H * (1 + 2 * NM_OVER) / k};
}

/* ---- the land as a picture ----
   Made a few milliseconds at a time, so the sunrise and the results stay smooth:
   1. the ground (relief, woods and clearings, wet ground, water) on a coarse grid, drawn up;
   2. the trails and the road over it (finer: they are thin);
   3. every tree as a crown seen from above (treeAt is the world's own tree placement, so it matches the night). */
function nmLand(V, long, sw, sh, done, own) {   // own: a second picture beside the map (92e's close-ups), stopped by own.off
  const job = own ? 0 : ++NMAP.job, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
  const cv = mk(sw, sh), c = cv.getContext('2d'), s = max(V.w, V.h) / long, nx = ceil(V.w / s), nz = ceil(V.h / s), sm = mk(nx, nz);
  const sc = sm.getContext('2d'), img = sc.createImageData(nx, nz), D = img.data, H = new Float32Array((nx + 1) * (nz + 1)), k = sw / V.w;
  const X = i => V.x0 + i * s, Z = j => V.z0 + j * s, wc = G.worldCode, ms = () => G.phase == 'rise' ? 3 : own ? 4 : 7;
  const later = f => setTimeout(() => { if ((own ? !own.off : job == NMAP.job) && G.worldCode == wc) f() }, 0)/* stops if another night's woods are loaded meanwhile */;
  let j = 0;
  const run = (n, row, next) => { const f = () => { const t = performance.now(), m = ms(); while (j < n && performance.now() - t < m) row(j++); if (j < n) later(f); else { j = 0; next() } }; later(f) };
  const height = j => { for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = terrainH(X(i), Z(j)) };
  const ground = j => {
    for (let i = 0; i < nx; i++) {
      const x = X(i + .5), z = Z(j + .5), o = (j * nx + i) * 4, a = j * (nx + 1) + i, h = H[a], hx = H[a + 1] - h, hz = H[a + nx + 1] - h;
      let r, g, b; D[o + 3] = 255;
      const rim = rimDist(x, z);
      if (rim > 0) { const q = smooth(0, 40, rim); r = lerp(26, 6, q); g = lerp(27, 8, q); b = lerp(26, 10, q) }   // beyond the cliff rim
      else {
        /* what grows here: the region's woods, opened up in clearings and fields */
        const rg = reg(round(x / REG), round(z / REG)); let dens = .5, open = 0, field = 0;
        if (rg) { const T = RT[rg.t]; dens = T.d; if (T.clr) { const q = hypot(x - rg.x, z - rg.z); open = smooth(T.clr + 6, T.clr - 8, q); field = rg.t == 'field' || rg.t == 'meadow' ? open : 0 } }
        const wood = dens * (1 - open), wet = maskAt(x, z, 1);
        r = 47 + 25 * (1 - wood) + 13 * field; g = 50 + 22 * (1 - wood) + 8 * field; b = 34 + 9 * (1 - wood);
        r -= 15 * wet; g -= 7 * wet; b -= 1 * wet;
        const l = clamp(1 + (-hx - hz) / s * 1.15, .45, 1.6); r *= l; g *= l; b *= l;   // relief: light from the north-west
        const w = waterAt(x, z);
        if (w != null && w > h - .05) { const dp = clamp((w - h) / 2.5); r = lerp(66, 30, dp); g = lerp(92, 55, dp); b = lerp(98, 68, dp) }
      }
      D[o] = r; D[o + 1] = g; D[o + 2] = b;
    }
  };
  /* trails (pale earth) and the road (wider, paler), straight from the world mask, row by row */
  const P2 = max(1.5, sw / 800), lw = ceil(sw / P2), lh = ceil(sh / P2), lay = mk(lw, lh), lc = lay.getContext('2d'), li = lc.createImageData(lw, lh), l4 = li.data;
  const paths = y => {
    for (let x = 0; x < lw; x++) {
      const wx = V.x0 + (x + .5) * P2 / k, wz = V.z0 + (y + .5) * P2 / k, m = max(maskAt(wx, wz, 0) * .6, maskAt(wx, wz, 2) * .8);
      if (m < .1) continue; const o = (y * lw + x) * 4; l4[o] = 150; l4[o + 1] = 132; l4[o + 2] = 101; l4[o + 3] = 255 * m;
    }
  };
  /* trees, row by row of the world's tree grid: a soft shadow to the south-east, the crown, a lit edge to the north-west */
  const i0 = floor(V.x0 / TS) - 1, i1 = floor((V.x0 + V.w) / TS) + 1, j0 = floor(V.z0 / TS) - 1, j1 = floor((V.z0 + V.h) / TS) + 1, tk = clamp(k, .35, 3);
  let L = [];
  const crowns = () => {
    /* one path per colour, so a few thousand crowns cost a handful of fills */
    for (const [dx, sz] of [[1.1, 1.05], [0, 1], [-.35, .55]]) {
      const B = {};
      for (const q of L) {
        const T = TREES[q.sp], dead = T.dead, R = max(.8, (dead ? 1.1 : (T.w || 2.8) * .8) * q.s * k * sz);
        const col = sz > 1 ? 'rgba(0,0,0,.34)' : sz < 1 ? (dead ? 'rgba(134,130,118,.24)' : 'rgba(112,132,82,.5)') : dead ? '#3d3e37' : T.leaf ? '#37472a' : '#23341f';
        const x = (q.x - V.x0) * k + dx * tk * 1.4, y = (q.z - V.z0) * k + dx * tk * 1.4, p = B[col] || (B[col] = new Path2D());
        p.moveTo(x + R, y); p.arc(x, y, R, 0, TAU);
      }
      for (const col in B) { c.fillStyle = col; c.fill(B[col]) }
    }
    L = [];
  };
  const trees = j => { for (let i = i0; i <= i1; i++) { const q = treeAt(i, j0 + j); if (q) L.push(q) } if (j % 3 == 2) crowns() };
  run(nz + 1, height, () => run(nz, ground, () => {
    sc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(sm, 0, 0, nx * s * k, nz * s * k);
    run(lh, paths, () => { lc.putImageData(li, 0, 0); c.drawImage(lay, 0, 0, lw * P2, lh * P2); run(j1 - j0 + 1, trees, () => { crowns(); done(cv) }) });
  }));
}

/* the places: houses at their true size, lamps and camps with their light, wrecks (P: world to picture, k: its px per metre, u: the size of a symbol) */
function nmPlaces(c, P, k, u) {
  for (const r of REGL) {
    if (!r.S) continue; const [x, y] = P(r.x, r.z); if (x < -30 || y < -30 || x > c.canvas.width + 30 || y > c.canvas.height + 30) continue;
    const lit = r.t == 'lamp' || r.t == 'camp' && campLit(r);
    if (lit) { const g = c.createRadialGradient(x, y, 0, x, y, 20 * u); g.addColorStop(0, 'rgba(255,190,110,.5)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 20 * u, 0, TAU); c.fill() }
    c.save(); c.translate(x, y); c.rotate(-r.yaw); c.fillStyle = lit ? '#f0b866' : '#cfc6ae'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 1.6 * u;
    /* houses at their true size (never too small to see) */
    const B = HOUSE[r.t]; if (B) { const q = max(k, 5 * u / B.w), w = B.w * q, l = B.l * q; c.fillStyle = r.t == 'barn' ? '#8d7460' : '#9c8d78'; c.beginPath(); c.rect(-w, -l, 2 * w, 2 * l); c.stroke(); c.fill(); c.beginPath(); c.moveTo(0, -l); c.lineTo(0, l); c.stroke() }
    else if (r.t == 'wreck') { c.beginPath(); c.rect(-3 * u, -6 * u, 6 * u, 12 * u); c.stroke(); c.fill() }
    else { c.beginPath(); c.arc(0, 0, 3.4 * u, 0, TAU); c.stroke(); c.fill() }
    c.restore();
  }
}
/* ---- everything on top of the land ----
   cv covers the view and NM_OVER round it; hi: the one picked (-1 none); Q: the marks (92e), for the lines to their places */
function nmDraw(cv, V, R, hi, Q) {
  const c = cv.getContext('2d'), S = cv.width / (V.W * (1 + 2 * NM_OVER)), k = V.k * S, u = S * clamp(min(V.W, V.H) / 620, .72, 1.25), P = (x, z) => [(x - V.x0) * k, (z - V.z0) * k];
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  if (NMAP.land) c.drawImage(NMAP.land, 0, 0, cv.width, cv.height); else { c.fillStyle = '#20281c'; c.fillRect(0, 0, cv.width, cv.height) }
  nmPlaces(c, P, k, u);
  /* the way everyone went: the monsters' dashed, under the people's */
  c.lineJoin = c.lineCap = 'round';
  const all = [...R.P.map((e, i) => ({e, i, mon: 0, col: NM_COL[i % NM_COL.length]})), ...R.M.map((e, i) => ({e, i: R.P.length + i, mon: 1, col: nmMonCol(i)}))];
  const line = t => { c.beginPath(); for (let i = 0; i < t.length; i += 2) { const [x, y] = P(t[i], t[i + 1]); i ? c.lineTo(x, y) : c.moveTo(x, y) } c.stroke() };
  const way = (q, a, w) => { if (!q.e.tr || q.e.tr.length < 4) return; c.setLineDash(q.mon ? [7 * u, 6 * u] : []); c.globalAlpha = a * .8; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = (w + 1.8) * u; line(q.e.tr); c.globalAlpha = a; c.strokeStyle = q.col; c.lineWidth = w * u; line(q.e.tr) };
  const quiet = hi >= 0 ? .16 : all.length > 8 ? .38 : .6;
  for (const pass of [1, 0]) for (const q of all) if (q.mon == pass && q.i != hi) way(q, quiet, q.mon ? 1.9 : 1.5);
  const one = all.find(q => q.i == hi); if (one) { way(one, 1, one.mon ? 3 : 2.6); if (one.e.p0) { const [x, y] = P(...one.e.p0); c.globalAlpha = 1; c.setLineDash([]); c.fillStyle = one.col; c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 2 * u; c.beginPath(); c.arc(x, y, 4 * u, 0, TAU); c.stroke(); c.fill() } }
  c.setLineDash([]);
  /* a mark that had to make room for others: a line to where it belongs */
  for (const q of Q || []) {
    if (hypot(q.mx - q.sx, q.my - q.sy) < 9) continue;
    const o = NM_OVER, x = (q.sx + V.W * o) * S, y = (q.sy + V.H * o) * S, X = (q.mx + V.W * o) * S, Y = (q.my + V.H * o) * S;
    c.globalAlpha = hi >= 0 && q.i != hi ? .35 : .95;
    c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 3.4 * S; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.strokeStyle = q.col; c.lineWidth = 1.5 * S; c.stroke();
    c.fillStyle = q.col; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 1.5 * S; c.beginPath(); c.arc(x, y, 3 * S, 0, TAU); c.stroke(); c.fill();
  }
  c.globalAlpha = 1;
}
/* marks that would lie on each other move apart until each can be hit with a thumb (d px between them), as near to
   their true place as that allows, inside F */
function nmFan(Q, d, F) {
  Q.forEach((q, i) => { const a = i * 2.4; q.mx = q.sx + cos(a) * .5; q.my = q.sy + sin(a) * .5 });
  for (let n = 0; n < 160; n++) {
    let mv = 0;
    for (let i = 0; i < Q.length; i++) for (let j = 0; j < i; j++) {
      const a = Q[i], b = Q[j]; let x = a.mx - b.mx, y = a.my - b.my, l = hypot(x, y); if (l >= d) continue;
      if (l < .01) { x = cos(i * 2.4); y = sin(i * 2.4); l = 1 } const s = (d - min(l, d)) * .5 / l + .001; a.mx += x * s; a.my += y * s; b.mx -= x * s; b.my -= y * s; mv = 1;
    }
    for (const q of Q) { if (n < 110) { q.mx += (q.sx - q.mx) * .03; q.my += (q.sy - q.my) * .03 } q.mx = clamp(q.mx, F.x + d * .5, F.x + F.w - d * .5); q.my = clamp(q.my, F.y + d * .5, F.y + F.h - d * .5) }
    if (!mv && n > 110) break;
  }
  /* alone where it is: exactly there */
  for (const q of Q) if (hypot(q.mx - q.sx, q.my - q.sy) < 1.5) { q.mx = q.sx; q.my = q.sy }
}
