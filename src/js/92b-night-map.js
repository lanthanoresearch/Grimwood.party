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
const NM_COL = ['#e8d6a8', '#9fc4d8', '#c9a3d6', '#a9d49b', '#e0a27a', '#d8d08a', '#8fb3e8', '#e2a3b5', '#9ad1c6', '#cdb79e', '#b4b4e0', '#e6c27a'];
/* the square of woods the night was played in: every path, start and death, with room round them */
function nmBox(R) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  const take = (x, z) => { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z) };
  for (const e of [...R.P, ...R.M]) { if (e.p0) take(e.p0[0], e.p0[1]); if (e.dp) take(e.dp[0], e.dp[1]); const t = e.tr || []; for (let i = 0; i < t.length; i += 2) take(t[i], t[i + 1]) }
  if (x0 > x1) return null;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = clamp(max(x1 - x0, z1 - z0) / 2 + 70, 160, WORLD_R);
  return {cx, cz, h};
}
/* the land, as a picture N pixels across, made a few rows at a time so the results stay smooth */
function nmLand(box, N, done) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d'), img = c.createImageData(N, N), D = img.data, job = ++NMAP.job;
  const s = box.h * 2 / N, H = new Float32Array((N + 1) * (N + 1));
  const X = i => box.cx - box.h + i * s, Z = j => box.cz - box.h + j * s;
  let j = 0;
  const rows = () => {
    if (job != NMAP.job) return;
    const t = performance.now();
    for (; j <= N && performance.now() - t < 10; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = terrainH(X(i), Z(j));
    if (j <= N) { setTimeout(rows, 0); return }
    j = 0; setTimeout(paint, 0);
  };
  const paint = () => {
    if (job != NMAP.job) return;
    const t = performance.now();
    for (; j < N && performance.now() - t < 12; j++) for (let i = 0; i < N; i++) {
      const x = X(i + .5), z = Z(j + .5), h = H[j * (N + 1) + i], hx = H[j * (N + 1) + i + 1] - h, hz = H[(j + 1) * (N + 1) + i] - h;
      let r, g, b;
      if (rimDist(x, z) > 0) { r = 6; g = 7; b = 8 }   // beyond the cliff rim
      else {
        /* what grows here: the region's woods, opened up in clearings and fields */
        const rg = reg(round(x / REG), round(z / REG)); let dens = .5, open = 0, field = 0;
        if (rg) { const T = RT[rg.t]; dens = T.d; if (T.clr) { const q = hypot(x - rg.x, z - rg.z); open = smooth(T.clr + 6, T.clr - 8, q); field = rg.t == 'field' || rg.t == 'meadow' ? open : 0 } }
        const wood = dens * (1 - open);
        r = 26 + 22 * (1 - wood) + 16 * field; g = 33 + 20 * (1 - wood) + 12 * field; b = 24 + 6 * (1 - wood);
        /* relief: light from the north-west, and a faint contour every 5 m */
        const sh = clamp(1 + (-hx + -hz) / s * 1.1, .45, 1.6);
        r *= sh; g *= sh; b *= sh;
        const cf = h / 5 - floor(h / 5), cl = cf < .08 || cf > .92 ? .86 : 1; r *= cl; g *= cl; b *= cl;
        const w = waterAt(x, z);
        if (w != null && w > h - .05) { const dp = clamp((w - h) / 2.5); r = lerp(38, 14, dp); g = lerp(62, 32, dp); b = lerp(70, 46, dp) }
      }
      const o = (j * N + i) * 4; D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255;
    }
    if (j < N) { setTimeout(paint, 0); return }
    c.putImageData(img, 0, 0); done(cv);
  };
  rows();
}
/* everything on top of the land; hi: the person picked in the list (-1 none) */
function nmDraw() {
  const cv = $('nmC'), R = NMAP.R, box = NMAP.box; if (!cv || !R || !box) return;
  const S = cv.width, c = cv.getContext('2d'), k = S / (box.h * 2), P = (x, z) => [(x - box.cx + box.h) * k, (z - box.cz + box.h) * k];
  c.clearRect(0, 0, S, S);
  if (NMAP.land) { c.imageSmoothingEnabled = true; c.drawImage(NMAP.land, 0, 0, S, S) } else { c.fillStyle = '#141a14'; c.fillRect(0, 0, S, S) }
  /* a vignette, so it reads as a lamp-lit map in the dark */
  const vg = c.createRadialGradient(S / 2, S / 2, S * .3, S / 2, S / 2, S * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = vg; c.fillRect(0, 0, S, S);
  /* places */
  for (const r of REGL) {
    if (!r.S || abs(r.x - box.cx) > box.h || abs(r.z - box.cz) > box.h) continue;
    const [x, y] = P(r.x, r.z), lit = r.t == 'lamp' || r.t == 'camp';
    if (lit) { const g = c.createRadialGradient(x, y, 0, x, y, 22); g.addColorStop(0, 'rgba(255,190,110,.45)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fill() }
    c.save(); c.translate(x, y); c.rotate(-r.yaw); c.fillStyle = lit ? '#f0b866' : '#cfc6ad'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 2;
    if (r.t == 'barn') { c.beginPath(); c.rect(-8, -11, 16, 22); c.stroke(); c.fill() }
    else if (r.t == 'cabin') { c.beginPath(); c.rect(-6, -7, 12, 14); c.stroke(); c.fill() }
    else if (r.t == 'wreck') { c.beginPath(); c.rect(-3.5, -7, 7, 14); c.stroke(); c.fill() }
    else { c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.stroke(); c.fill() }
    c.restore();
  }
  /* weapons that were out there */
  c.lineWidth = 1.5;
  for (const i of ITEMS) {
    if (!/shotgun|revolver|axe|fork/.test(i.k) || abs(i.p[0] - box.cx) > box.h || abs(i.p[2] - box.cz) > box.h) continue;
    const [x, y] = P(i.p[0], i.p[2]); c.fillStyle = /shotgun|revolver/.test(i.k) ? '#e9e2cf' : '#b9b19c'; c.strokeStyle = 'rgba(0,0,0,.75)';
    c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 4, y); c.lineTo(x, y + 5); c.lineTo(x - 4, y); c.closePath(); c.stroke(); c.fill();
  }
  const all = [...R.P.map((p, i) => ({e: p, i, mon: 0, col: NM_COL[i % NM_COL.length]})), ...R.M.map((m, i) => ({e: m, i: R.P.length + i, mon: 1, col: i ? '#ff5a3c' : '#d7261e'}))];
  const hi = NMAP.hi, dim = q => hi >= 0 && q.i != hi;
  /* paths: the people thin, the monster heavier; anyone picked stands out */
  for (const q of all) {
    const t = q.e.tr || []; if (t.length < 4) continue;
    c.globalAlpha = dim(q) ? .18 : q.mon ? .85 : .75; c.strokeStyle = q.col; c.lineWidth = (q.mon ? 3 : 2) * (hi == q.i ? 1.6 : 1); c.lineJoin = c.lineCap = 'round';
    if (q.mon) c.setLineDash([9, 6]); else c.setLineDash([]);
    c.beginPath(); for (let i = 0; i < t.length; i += 2) { const [x, y] = P(t[i], t[i + 1]); i ? c.lineTo(x, y) : c.moveTo(x, y) } c.stroke();
  }
  c.setLineDash([]); c.globalAlpha = 1;
  /* starts */
  for (const q of all) {
    if (!q.e.p0) continue; const [x, y] = P(q.e.p0[0], q.e.p0[1]); c.globalAlpha = dim(q) ? .3 : 1;
    if (q.mon) { c.strokeStyle = q.col; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.stroke(); c.fillStyle = q.col; c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill() }
    else { c.fillStyle = q.col; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.stroke(); c.fill() }
  }
  /* where the living ended up */
  for (const q of all) { if (q.e.ok == 0 || !q.e.tr || q.e.tr.length < 2) continue; const t = q.e.tr, [x, y] = P(t[t.length - 2], t[t.length - 1]); c.globalAlpha = dim(q) ? .3 : 1; c.strokeStyle = q.col; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.stroke() }
  /* deaths: an X */
  for (const q of all) {
    if (!q.e.dp) continue; const [x, y] = P(q.e.dp[0], q.e.dp[1]), r = q.mon ? 10 : 7; c.globalAlpha = dim(q) ? .3 : 1;
    c.lineCap = 'round'; for (const [w, col] of [[6.5, 'rgba(0,0,0,.85)'], [3.2, q.mon ? '#111' : '#e0372a']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke() }
    if (q.mon) { c.strokeStyle = q.col; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 5, 0, TAU); c.stroke() }
  }
  c.globalAlpha = 1;
  /* names by the picked one's marks */
  if (hi >= 0) { const q = all.find(a => a.i == hi); if (q) { const at = q.e.dp || (q.e.tr && q.e.tr.length > 1 ? q.e.tr.slice(-2) : q.e.p0); if (at) { const [x, y] = P(at[0], at[1]); c.font = '600 22px system-ui,sans-serif'; c.fillStyle = '#f3ecdc'; c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 5; const n = q.mon ? cleanName(q.e.n) || MTYPES[q.e.mt || 0].name : cleanName(q.e.n) || 'Someone'; c.strokeText(n, x + 12, y - 10); c.fillText(n, x + 12, y - 10) } } }
  /* north and the scale */
  c.font = '700 20px system-ui,sans-serif'; c.fillStyle = 'rgba(240,232,214,.85)'; c.textAlign = 'center'; c.fillText('N', S - 30, 40);
  c.beginPath(); c.moveTo(S - 30, 46); c.lineTo(S - 36, 62); c.lineTo(S - 24, 62); c.closePath(); c.fill(); c.textAlign = 'left';
  const sm = [50, 100, 200, 500].find(v => v * k > S * .14) || 500, sx = 22, sy = S - 26;
  c.strokeStyle = 'rgba(240,232,214,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + sm * k, sy); c.moveTo(sx, sy - 6); c.lineTo(sx, sy + 6); c.moveTo(sx + sm * k, sy - 6); c.lineTo(sx + sm * k, sy + 6); c.stroke();
  c.font = '600 18px system-ui,sans-serif'; c.fillText(fmtDist(sm), sx, sy - 12);
}
/* the people and the monsters in a list under the map: tap one to follow their night */
function nmLegend() {
  const L = $('nmL'), R = NMAP.R; L.textContent = '';
  const add = (i, col, name, note, mon) => {
    const b = el('button', 'nmk' + (mon ? ' mon' : '')); b.setAttribute('aria-pressed', NMAP.hi == i);
    const sw = el('i'); sw.style.background = col; b.append(sw, el('b', null, name), el('span', null, note));
    b.onclick = () => { NMAP.hi = NMAP.hi == i ? -1 : i; nmLegend(); nmDraw() }; L.append(b);
  };
  R.P.forEach((p, i) => add(i, NM_COL[i % NM_COL.length], cleanName(p.n) || 'Someone', p.ok ? 'Lived' : 'Died ' + clk(p.at), 0));
  R.M.forEach((m, i) => add(R.P.length + i, i ? '#ff5a3c' : '#d7261e', cleanName(m.n) || MTYPES[m.mt || 0].name, m.ok ? 'Still out there' : 'Killed', 1));
}
function nmOpen() {
  const R = RS.R; if (!R) return;
  NMAP.R = R; NMAP.box = nmBox(R); NMAP.hi = RS.f;
  if (!NMAP.box) { toast('No map was kept for this night'); return }
  $('nmap').hidden = false; nmLegend();
  if (NMAP.landFor !== R) { NMAP.land = null; NMAP.landFor = R; nmDraw(); nmLand(NMAP.box, Q === QUAL.low ? 150 : 220, cv => { if (NMAP.landFor === R) { NMAP.land = cv; nmDraw() } }) }
  else nmDraw();
  if (DEV != 'touch') setTimeout(() => $('bNmX').focus({preventScroll: true}), 30);
}
function nmClose() { $('nmap').hidden = true; if (DEV != 'touch' && !$('end').hidden) $('bNMap').focus({preventScroll: true}) }
$('bNMap').onclick = nmOpen; $('bNmX').onclick = nmClose;
