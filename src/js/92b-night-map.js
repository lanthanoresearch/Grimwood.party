/* ===== The map of the night (docs/work/monsters.md "End of the night") =====
   The results can show the whole stretch of woods the night was played in, from above: the land itself (hills in
   relief, forest, clearings and fields, rivers and ponds, the cliff rim), the places in it (barns, cabins, lamps,
   camps, wrecks), the weapons that were out there, where everyone started and where the monster started, the
   way each of them went, an X where each person died (and where a monster fell), and where the living ended up.
   The host records the paths (trailStep, a point every few seconds) and packs them into the night's result
   (trailPack), so everyone who sees the results, and the history later, gets the same map. The land is not sent:
   it is made again from the night's seed (resScene has already loaded that world). */

/* ---- recording (host) ---- */
const TRAIL_DT = 3;
function trailStep(dt) {
  if (G.phase != 'play' || G.winner) return;
  G.trT = (G.trT ?? 0) - dt;
  if (G.trT > 0) return;
  G.trT = TRAIL_DT;
  for (const e of G.ents) {
    const p = [round(e.pos[0]), round(e.pos[2])];
    if (!e.p0) e.p0 = p;
    const dead = !alive(e) || e.kst;
    if (dead) { if (!e.dp) e.dp = p; continue }
    /* e.trail, not e.tr: e.tr is the trunk radius of the tree a creature is climbing (40-sim latch), and it is sent */
    const T = e.trail || (e.trail = []), l = T[T.length - 1];
    if (!l || hypot(l[0] - p[0], l[1] - p[1]) > 2.5) T.push(p);
  }
}
/* a path in at most 140 points, flattened: small enough to keep in the history and to send */
function trailPack(e, ok) {
  const T = [...(e.trail || [])], p = [round(e.pos[0]), round(e.pos[2])];
  if (!ok && e.dp) T.push(e.dp); else T.push(p);
  const n = T.length, k = max(1, n / 140), out = [];
  for (let i = 0; i < n; i += k) { const q = T[floor(i)]; out.push(q[0], q[1]) }
  const L = T[n - 1]; if (out[out.length - 2] != L[0] || out[out.length - 1] != L[1]) out.push(L[0], L[1]);
  return {p0: e.p0 || T[0], dp: !ok ? e.dp || p : 0, tr: out};
}

/* ---- drawing ---- */
const NMAP = {R: null, land: null, box: null, hi: -1, job: 0};
/* people's colours: bright and far apart, none near the monsters' red and violet */
const NM_COL = ['#f1dfae', '#7fc6ea', '#9fdc8c', '#f3a6c8', '#8fe0d0', '#e7c46a', '#ffb98a', '#d0e86a', '#c8c8c8', '#7fe0a0', '#ffd0a0', '#b8e0ff'];
/* each monster its own colour by kind: the Beast blood red, the Pale One violet (a second of the same kind lighter) */
const nmMonCol = (m, i, M) => { const pale = m.mt == 1, twin = M.filter((q, k) => k < i && (q.mt == 1) == pale).length; return pale ? (twin ? '#e2c4ff' : '#b67cff') : (twin ? '#ff8a3c' : '#e3261c') };
/* the key things that were out there, by kind: [kinds, legend name, colour, shape] */
const NM_ITEMS = [[/shotgun|revolver/, 'Gun', '#f4eedd', 'd'], [/axe|fork|bar/, 'Blade or bar', '#a9a291', 'd'], [/flash|torch/, 'Light', '#ffd36b', 't'], [/tq/, 'Medical kit', '#ff5b4f', '+'], [/nvg/, 'Night goggles', '#7dff8c', 'o'], [/helm/, 'Helmet', '#9fb6c8', 's']];
/* the square of woods the night was played in: every path, start and death, with room round them */
function nmBox(R) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  const take = (x, z) => { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z) };
  for (const e of [...R.P, ...R.M]) { if (e.p0) take(e.p0[0], e.p0[1]); if (e.dp) take(e.dp[0], e.dp[1]); const t = e.tr || []; for (let i = 0; i < t.length; i += 2) take(t[i], t[i + 1]) }
  if (x0 > x1) return null;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = clamp(max(x1 - x0, z1 - z0) / 2 + 70, 160, WORLD_R);
  return {cx, cz, h};
}
/* The land as a picture S pixels across, made a little at a time so the results stay smooth:
   1. the ground (relief, woods and clearings, wet ground, water, contours) at N pixels, drawn up to S;
   2. the trails and the road over it;
   3. every tree as a crown seen from above (treeAt is the world's own tree placement, so it matches the night). */
function nmLand(box, N, S, done) {
  const job = ++NMAP.job, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d'), sm = document.createElement('canvas'); sm.width = sm.height = N;
  const sc = sm.getContext('2d'), img = sc.createImageData(N, N), D = img.data;
  const s = box.h * 2 / N, H = new Float32Array((N + 1) * (N + 1)), k = S / (box.h * 2);
  const X = i => box.cx - box.h + i * s, Z = j => box.cz - box.h + j * s;
  const wc = G.worldCode, later = f => setTimeout(() => { if (job == NMAP.job && G.worldCode == wc) f() }, 0)/* stops if another night's woods are loaded meanwhile */, busy = t => performance.now() - t < 10;
  let j = 0;
  const rows = () => {
    const t = performance.now();
    for (; j <= N && busy(t); j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = terrainH(X(i), Z(j));
    if (j <= N) later(rows); else { j = 0; later(ground) }
  };
  const ground = () => {
    const t = performance.now();
    for (; j < N && busy(t); j++) for (let i = 0; i < N; i++) {
      const x = X(i + .5), z = Z(j + .5), h = H[j * (N + 1) + i], hx = H[j * (N + 1) + i + 1] - h, hz = H[(j + 1) * (N + 1) + i] - h;
      let r, g, b;
      if (rimDist(x, z) > 0) { r = 6; g = 7; b = 8 }   // beyond the cliff rim
      else {
        /* what grows here: the region's woods, opened up in clearings and fields */
        const rg = reg(round(x / REG), round(z / REG)); let dens = .5, open = 0, field = 0;
        if (rg) { const T = RT[rg.t]; dens = T.d; if (T.clr) { const q = hypot(x - rg.x, z - rg.z); open = smooth(T.clr + 6, T.clr - 8, q); field = rg.t == 'field' || rg.t == 'meadow' ? open : 0 } }
        const wood = dens * (1 - open), wet = maskAt(x, z, 1);
        r = 40 + 26 * (1 - wood) + 22 * field; g = 46 + 24 * (1 - wood) + 16 * field; b = 32 + 8 * (1 - wood);
        r -= 14 * wet; g -= 6 * wet; b -= 2 * wet;
        /* relief: light from the north-west, and a faint contour every 5 m (a darker one every 25 m) */
        const sh = clamp(1 + (-hx + -hz) / s * 1.15, .45, 1.6);
        r *= sh; g *= sh; b *= sh;
        const cf = h / 5 - floor(h / 5), big = abs(h / 25 - round(h / 25)) < .04, cl = cf < .07 || cf > .93 ? (big ? .72 : .86) : 1; r *= cl; g *= cl; b *= cl;
        const w = waterAt(x, z);
        if (w != null && w > h - .05) { const dp = clamp((w - h) / 2.5); r = lerp(46, 16, dp); g = lerp(78, 38, dp); b = lerp(92, 58, dp) }
      }
      const o = (j * N + i) * 4; D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255;
    }
    if (j < N) { later(ground); return }
    sc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(sm, 0, 0, S, S);
    later(paths);
  };
  /* trails (pale earth) and the road (wider, paler), straight from the world mask */
  const paths = () => {
    const P2 = max(1, round(S / 450)), id = c.getImageData(0, 0, S, S), d = id.data, st = box.h * 2 / S;
    for (let y = 0; y < S; y += P2) for (let x = 0; x < S; x += P2) {
      const wx = box.cx - box.h + (x + .5) * st, wz = box.cz - box.h + (y + .5) * st, tr = maskAt(wx, wz, 0), rd = maskAt(wx, wz, 2), m = max(tr * .55, rd * .75);
      if (m < .2) continue;
      for (let v = 0; v < P2; v++) for (let u = 0; u < P2; u++) { const o = ((y + v) * S + x + u) * 4; d[o] = lerp(d[o], 132, m); d[o + 1] = lerp(d[o + 1], 118, m); d[o + 2] = lerp(d[o + 2], 92, m) }
    }
    c.putImageData(id, 0, 0);
    j = floor((box.cz - box.h) / TS) - 1; later(trees);
  };
  /* trees, row by row of the world's tree grid: a soft shadow to the south-east, the crown, a lit edge to the north-west */
  const i0 = floor((box.cx - box.h) / TS) - 1, i1 = floor((box.cx + box.h) / TS) + 1, j1 = floor((box.cz + box.h) / TS) + 1;
  const tk = clamp(k, .35, 3);
  const trees = () => {
    const t = performance.now(), L = [];
    for (; j <= j1 && busy(t); j++) for (let i = i0; i <= i1; i++) { const q = treeAt(i, j); if (q) L.push(q) }
    /* one path per colour, so a few thousand crowns cost a handful of fills */
    for (const [dx, sz] of [[1.1, 1.05], [0, 1], [-.35, .55]]) {
      const B = {};
      for (const q of L) {
        const T = TREES[q.sp], dead = T.dead, R = max(.8, (dead ? 1.1 : (T.w || 2.8) * .8) * q.s * k * sz);
        const col = sz > 1 ? 'rgba(0,0,0,.35)' : sz < 1 ? (dead ? 'rgba(120,118,108,.22)' : 'rgba(96,118,74,.55)') : dead ? '#33342f' : T.leaf ? '#2c3b22' : '#1b2a1c';
        const x = (q.x - box.cx + box.h) * k + dx * tk * 1.4, y = (q.z - box.cz + box.h) * k + dx * tk * 1.4;
        const p = B[col] || (B[col] = new Path2D()); p.moveTo(x + R, y); p.arc(x, y, R, 0, TAU);
      }
      for (const col in B) { c.fillStyle = col; c.fill(B[col]) }
    }
    if (j <= j1) { later(trees); return }
    done(cv);
  };
  rows();
}
/* everything on top of the land, on any canvas: the big map (full) or the small one on the results (no words on it).
   hi: the person picked in the list (-1 none) */
function nmDraw(cv = $('nmC'), full = true) {
  const R = NMAP.R, box = NMAP.box; if (!cv || !R || !box) return;
  const S = cv.width, c = cv.getContext('2d'), k = S / (box.h * 2), zm = clamp(S / max(1, cv.clientWidth || S) * .55, 1, 1.8)/* shown small (a phone): marks and words grow to stay readable */, u = max(.6, S / 900) * (full ? zm : 1.35), P = (x, z) => [(x - box.cx + box.h) * k, (z - box.cz + box.h) * k];
  c.clearRect(0, 0, S, S);
  if (NMAP.land) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(NMAP.land, 0, 0, S, S) } else { c.fillStyle = '#1a2118'; c.fillRect(0, 0, S, S) }
  /* a vignette, so it reads as a lamp-lit map in the dark */
  const vg = c.createRadialGradient(S / 2, S / 2, S * .35, S / 2, S / 2, S * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = vg; c.fillRect(0, 0, S, S);
  /* places */
  for (const r of REGL) {
    if (!r.S || abs(r.x - box.cx) > box.h || abs(r.z - box.cz) > box.h) continue;
    const [x, y] = P(r.x, r.z), lit = r.t == 'lamp' || r.t == 'camp';
    if (lit) { const g = c.createRadialGradient(x, y, 0, x, y, 22 * u); g.addColorStop(0, 'rgba(255,190,110,.5)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 22 * u, 0, TAU); c.fill() }
    c.save(); c.translate(x, y); c.rotate(-r.yaw); c.scale(u, u); c.fillStyle = lit ? '#f0b866' : '#d8cfb6'; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 2;
    if (r.t == 'barn') { c.beginPath(); c.rect(-8, -11, 16, 22); c.stroke(); c.fill(); c.beginPath(); c.moveTo(0, -11); c.lineTo(0, 11); c.stroke() }
    else if (r.t == 'cabin') { c.beginPath(); c.rect(-6, -7, 12, 14); c.stroke(); c.fill(); c.beginPath(); c.moveTo(0, -7); c.lineTo(0, 7); c.stroke() }
    else if (r.t == 'wreck') { c.beginPath(); c.rect(-3.5, -7, 7, 14); c.stroke(); c.fill() }
    else { c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.stroke(); c.fill() }
    c.restore();
  }
  /* the key things that were out there (only on the big map: on the small one they would be clutter) */
  if (full) for (const it of ITEMS) {
    const K = NM_ITEMS.find(q => q[0].test(it.k)); if (!K || abs(it.p[0] - box.cx) > box.h || abs(it.p[2] - box.cz) > box.h) continue;
    const [x, y] = P(it.p[0], it.p[2]); nmIcon(c, x, y, K[3], K[2], 5.5 * u);
  }
  const all = [...R.P.map((p, i) => ({e: p, i, mon: 0, col: NM_COL[i % NM_COL.length]})), ...R.M.map((m, i) => ({e: m, i: R.P.length + i, mon: 1, col: nmMonCol(m, i, R.M)}))];
  const hi = NMAP.hi, dim = q => hi >= 0 && q.i != hi;
  /* paths: the monsters' first, wide and dashed, so the people's (thin, solid, with a dark edge) read on top of them */
  c.lineJoin = c.lineCap = 'round';
  const line = q => { const t = q.e.tr; c.beginPath(); for (let i = 0; i < t.length; i += 2) { const [x, y] = P(t[i], t[i + 1]); i ? c.lineTo(x, y) : c.moveTo(x, y) } c.stroke() };
  for (const pass of [1, 0]) for (const q of all) {
    if (q.mon != pass || !q.e.tr || q.e.tr.length < 4) continue;
    const big = hi == q.i ? 1.6 : 1;
    c.setLineDash(q.mon ? [10 * u, 7 * u] : []);
    c.globalAlpha = dim(q) ? .15 : .9; c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = (q.mon ? 5.5 : 4.2) * u * big; line(q);
    c.globalAlpha = dim(q) ? .2 : q.mon ? .85 : 1; c.strokeStyle = q.col; c.lineWidth = (q.mon ? 3.4 : 2.2) * u * big; line(q);
  }
  c.setLineDash([]); c.globalAlpha = 1;
  /* starts */
  for (const q of all) {
    if (!q.e.p0) continue; const [x, y] = P(q.e.p0[0], q.e.p0[1]); c.globalAlpha = dim(q) ? .3 : 1;
    if (q.mon) { c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 6 * u; c.beginPath(); c.arc(x, y, 9 * u, 0, TAU); c.stroke(); c.strokeStyle = q.col; c.lineWidth = 3 * u; c.stroke(); c.fillStyle = q.col; c.beginPath(); c.arc(x, y, 3.5 * u, 0, TAU); c.fill() }
    else { c.fillStyle = q.col; c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 2 * u; c.beginPath(); c.arc(x, y, 4.5 * u, 0, TAU); c.stroke(); c.fill() }
  }
  /* where the living ended up */
  for (const q of all) { if (q.e.ok == 0 || !q.e.tr || q.e.tr.length < 2) continue; const t = q.e.tr, [x, y] = P(t[t.length - 2], t[t.length - 1]); c.globalAlpha = dim(q) ? .3 : 1; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 5 * u; c.beginPath(); c.arc(x, y, 6 * u, 0, TAU); c.stroke(); c.strokeStyle = q.col; c.lineWidth = 2.5 * u; c.stroke() }
  /* deaths: an X (a monster that fell: a black X in a ring of its colour) */
  for (const q of all) {
    if (!q.e.dp) continue; const [x, y] = P(q.e.dp[0], q.e.dp[1]), r = (q.mon ? 10 : 7) * u; c.globalAlpha = dim(q) ? .3 : 1;
    c.lineCap = 'round'; for (const [w, col] of [[6.5, 'rgba(0,0,0,.85)'], [3.2, q.mon ? '#111' : '#ff3b2e']]) { c.strokeStyle = col; c.lineWidth = w * u; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke() }
    if (q.mon) { c.strokeStyle = q.col; c.lineWidth = 2 * u; c.beginPath(); c.arc(x, y, r + 5 * u, 0, TAU); c.stroke() }
  }
  c.globalAlpha = 1;
  if (!full) return;
  /* names by the picked one's marks */
  if (hi >= 0) { const q = all.find(a => a.i == hi); if (q) { const at = q.e.dp || (q.e.tr && q.e.tr.length > 1 ? q.e.tr.slice(-2) : q.e.p0); if (at) { const [x, y] = P(at[0], at[1]); c.font = `600 ${round(22 * zm)}px system-ui,sans-serif`; c.fillStyle = '#f3ecdc'; c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 5 * zm; const n = q.mon ? cleanName(q.e.n) || MTYPES[q.e.mt || 0].name : cleanName(q.e.n) || 'Someone'; c.textAlign = x > S * .75 ? 'right' : 'left'; const tx = x + (x > S * .75 ? -12 : 12) * zm; c.strokeText(n, tx, y - 10 * zm); c.fillText(n, tx, y - 10 * zm); c.textAlign = 'left' } } }
  /* north and the scale */
  const z = zm, nx = S - 30 * z;
  c.font = `700 ${round(20 * z)}px system-ui,sans-serif`; c.fillStyle = 'rgba(240,232,214,.9)'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 4 * z; c.textAlign = 'center'; c.strokeText('N', nx, 40 * z); c.fillText('N', nx, 40 * z);
  c.beginPath(); c.moveTo(nx, 46 * z); c.lineTo(nx - 6 * z, 62 * z); c.lineTo(nx + 6 * z, 62 * z); c.closePath(); c.fill(); c.textAlign = 'left';
  const sm = [50, 100, 200, 500].find(v => v * k > S * .14) || 500, sx = 22 * z, sy = S - 26 * z;
  c.strokeStyle = 'rgba(240,232,214,.9)'; c.lineWidth = 3 * z; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + sm * k, sy); c.moveTo(sx, sy - 6 * z); c.lineTo(sx, sy + 6 * z); c.moveTo(sx + sm * k, sy - 6 * z); c.lineTo(sx + sm * k, sy + 6 * z); c.stroke();
  c.font = `600 ${round(18 * z)}px system-ui,sans-serif`; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 4 * z; c.strokeText(fmtDist(sm), sx, sy - 12 * z); c.fillText(fmtDist(sm), sx, sy - 12 * z);
}
/* a small mark for a thing on the map: d diamond, t triangle, + cross, o ring, s square */
function nmIcon(c, x, y, sh, col, r) {
  c.save(); c.translate(x, y); c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = r * .45; c.beginPath();
  if (sh == 'd') { c.moveTo(0, -r); c.lineTo(r * .8, 0); c.lineTo(0, r); c.lineTo(-r * .8, 0); c.closePath() }
  else if (sh == 't') { c.moveTo(0, -r); c.lineTo(r * .9, r * .75); c.lineTo(-r * .9, r * .75); c.closePath() }
  else if (sh == '+') { const a = r * .38; c.moveTo(-a, -r); c.lineTo(a, -r); c.lineTo(a, -a); c.lineTo(r, -a); c.lineTo(r, a); c.lineTo(a, a); c.lineTo(a, r); c.lineTo(-a, r); c.lineTo(-a, a); c.lineTo(-r, a); c.lineTo(-r, -a); c.lineTo(-a, -a); c.closePath() }
  else if (sh == 'o') { c.arc(0, 0, r * .8, 0, TAU) }
  else { c.rect(-r * .75, -r * .75, r * 1.5, r * 1.5) }
  c.stroke(); c.fill(); c.restore();
}
/* the key under the big map: the marks, then each kind of thing that was out there */
function nmKey() {
  const K = $('nmKey'); if (!K) return; K.textContent = '';
  const add = (draw, name) => { const s = el('span'), cv = document.createElement('canvas'); cv.width = cv.height = 36; cv.className = 'k'; draw(cv.getContext('2d')); s.append(cv, name); K.append(s) };
  add(c => { c.fillStyle = '#f1dfae'; c.strokeStyle = '#000'; c.lineWidth = 3; c.beginPath(); c.arc(18, 18, 9, 0, TAU); c.stroke(); c.fill() }, 'Started');
  add(c => { c.lineCap = 'round'; for (const [w, col] of [[9, '#000'], [5, '#ff3b2e']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(8, 8); c.lineTo(28, 28); c.moveTo(28, 8); c.lineTo(8, 28); c.stroke() } }, 'Died');
  add(c => { c.strokeStyle = '#7fc6ea'; c.lineWidth = 4.5; c.beginPath(); c.arc(18, 18, 11, 0, TAU); c.stroke() }, 'Lived');
  add(c => { c.strokeStyle = '#e3261c'; c.lineWidth = 5; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(2, 18); c.lineTo(34, 18); c.stroke() }, 'Monster');
  add(c => { const g = c.createRadialGradient(18, 18, 0, 18, 18, 17); g.addColorStop(0, 'rgba(255,190,110,.7)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(0, 0, 36, 36); c.fillStyle = '#f0b866'; c.beginPath(); c.arc(18, 18, 6, 0, TAU); c.fill() }, 'Lamp or fire');
  const box = NMAP.box;
  for (const [re, name, col, sh] of NM_ITEMS) if (ITEMS.some(it => re.test(it.k) && (!box || abs(it.p[0] - box.cx) <= box.h && abs(it.p[2] - box.cz) <= box.h))) add(c => nmIcon(c, 18, 18, sh, col, 12), name);
}
/* the people and the monsters in a list beside the map: tap one to follow their night */
function nmLegend() {
  const L = $('nmL'), R = NMAP.R; L.textContent = '';
  const add = (i, col, name, note, mon) => {
    const b = el('button', 'nmk' + (mon ? ' mon' : '')); b.setAttribute('aria-pressed', NMAP.hi == i);
    const sw = el('i'); sw.style.background = col; if (mon) sw.style.color = col; b.append(sw, el('b', null, name), el('span', null, note));
    b.onclick = () => { NMAP.hi = NMAP.hi == i ? -1 : i; nmLegend(); nmDraw() }; L.append(b);
  };
  R.P.forEach((p, i) => add(i, NM_COL[i % NM_COL.length], cleanName(p.n) || 'Someone', p.ok ? 'Lived' : 'Died ' + clk(p.at), 0));
  R.M.forEach((m, i) => add(R.P.length + i, nmMonCol(m, i, R.M), cleanName(m.n) || MTYPES[m.mt || 0].name, m.ok ? 'Still out there' : 'Killed', 1));
}
/* the land for this night's results: made once, drawn on the small map on the results and on the big one */
function nmPrep(R) {
  if (NMAP.R === R && NMAP.box && NMAP.wc == G.worldCode) return true;
  NMAP.R = R; NMAP.wc = G.worldCode; NMAP.box = nmBox(R); NMAP.land = null; NMAP.hi = -1;
  if (!NMAP.box) return false;
  const lo = Q === QUAL.low;
  nmLand(NMAP.box, lo ? 300 : 450, lo ? 720 : 900, cv => { if (NMAP.R === R) { NMAP.land = cv; nmThumbDraw(); if (!$('nmap').hidden) nmDraw() } });
  return true;
}
/* the small map on the results themselves (92-cutscenes resScene): the whole night at a glance; tap it for the big one */
function nmThumbDraw() { const t = $('nmT'); if (t && NMAP.R) nmDraw(t, false) }
function nmThumb(R) {
  const b = $('bNMap'); if (!b) return;
  b.hidden = !nmPrep(R);
  if (!b.hidden) nmThumbDraw();
}
function nmOpen() {
  const R = RS.R; if (!R) return;
  if (!nmPrep(R)) { toast('No map was kept for this night'); return }
  NMAP.hi = RS.f;
  $('nmap').hidden = false; nmKey(); nmLegend(); nmDraw();
  if (DEV != 'touch') setTimeout(() => $('bNmX').focus({preventScroll: true}), 30);
}
function nmClose() { $('nmap').hidden = true; if (DEV != 'touch' && !$('end').hidden) $('bNMap').focus({preventScroll: true}) }
$('bNMap').onclick = nmOpen; $('bNmX').onclick = nmClose;
