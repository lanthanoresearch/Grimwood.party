/* ===== The paper map (owner message 65; docs/work/maps.md) =====
   A carried item like any other ('pmap'): found in cabins, ranger stations, trailers, wrecks and camps, it takes the
   hand like a small thing, and its action is "Look at the map": the person raises it open in both hands (third person:
   11-rig, drawn here by pmapProps) and the screen shows the whole area as an old hand-inked paper map, drawn from this
   night's real layout: rivers, ponds, creeks, the road and trails, the cliffs and the rim, forest and clearings, every
   building, camp, lamp and wreck, contour hints, a compass rose and the map's name. It never shows where you are: you
   find yourself by the landmarks. Moving with it raised is slow (40-sim); a hit, a fall or letting go of it lowers it.
   Readable at night only as far as your light allows: lit by a flashlight or torch, dim without.
   The creature can only throw or bash with it, like anything else. */

/* ---------- the item in the game's tables ---------- */
NAMES.pmap = 'map';
THROWD.pmap = 1; MON_MELEE.pmap = 1; MON_THROW.pmap = 1; BASHD.pmap = 3;
ROD.pmap = [.11, .02, .01];
CARRY.pmap = {name: 'Paper map', mass: .05, spd: 1, sta: 1, noise: 0};
W_FLOAT.pmap = 1; WFX_M.pmap = .2;
/* its button: a folded map */
IC.map = '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.4"/>';

/* ---------- reading it: the host's rules (called from 40-sim simStep with every body's input) ---------- */
function pmapPre(e, I) {
  if (e.mon) return I;
  const has = e.tool && e.tool.k == 'pmap', can = has && e.state == 'ok' && !e.hide && !e.seat;
  if (I.rd && can) { e.rdm = !e.rdm; emit('snd', {n: 'cloth', p: e.pos, id: e.id, v: .5}) }
  /* lowered when it leaves the hand, when knocked down, grabbed, hiding, climbing in, or busy with something else */
  if (e.rdm && (!can || e.use || e.act || e.brb || e.anim && e.anim.n != 'walk')) e.rdm = 0;
  if (!e.rdm) return I;
  return {...I, run: 0, atk: 0, thr: 0, aim: 0, jump: 0, jumpHeld: 0};
}
/* the use button's job with the map in hand (85 useKind / useDown) and the hint over it (86 hud) */
function pmapHint(me, s) {
  if (s || !me || me.mon || !(me.tool && me.tool.k == 'pmap')) return s;
  const b = TOUCH ? '' : DEV == 'pad' ? padName(padMap().use) : 'Click';
  return me.rdm ? (b ? '#' + b + '|Put the map away' : '') : (b ? '#' + b + '|Look at the map' : '');
}

/* ---------- meshes: folded in the hand or on the ground, and open in both hands ---------- */
function pmapMesh(open) {
  const m = new Mesh(), r = rng(open ? 66 : 65);
  if (!open) {
    /* a folded sheet: four panels deep, a crease across, ink showing on the outer panel */
    box(m, [0, .006, 0], [.075, .006, .105], I3, MAT.WHITE, {us: 1});
    box(m, [0, .0125, -.002], [.072, .0008, .1], I3, MAT.WHITE, {us: 1.3});
    box(m, [0, .0136, 0], [.0006, .0004, .1], I3, MAT.BLACK);
    for (let i = 0; i < 5; i++) box(m, [(r() - .5) * .1, .0138, (r() - .5) * .16], [.002 + r() * .02, .0003, .0012], rotYXZ(r() * 3, 0, 0), i < 2 ? MAT.TARP : MAT.BLACK);
    return m;
  }
  /* open: a sheet in its local x/y plane, facing +z (toward the reader), sagging a little between the hands */
  const W = .27, H = .2;
  for (let i = 0; i < 4; i++) {
    const x0 = -W + i * W / 2, cx = x0 + W / 4, sag = .012 * sin((i + .5) / 4 * PI);
    box(m, [cx, 0, -sag], [W / 4 - .0005, H, .0012], rotYXZ((i % 2 ? .05 : -.05), 0, 0), MAT.WHITE, {us: 1.2});
  }
  /* ink you can make out from a few steps: a river, a road, some blocks */
  const ink = (x, y, l, a, lay, t = .0016) => box(m, [x, y, .0016], [l, t, .0004], rotYXZ(0, 0, a), lay);
  for (let i = 0; i < 6; i++) ink(-W + .03 + i * .085, -.06 + .05 * sin(i * 1.3), .05, .5 * cos(i), MAT.TARP, .0028);
  for (let i = 0; i < 5; i++) ink(-.2 + i * .1, .1 - i * .02, .055, -.25, MAT.BLACK);
  for (let i = 0; i < 7; i++) box(m, [(r() - .5) * .44, (r() - .5) * .3, .0016], [.006, .004, .0004], I3, MAT.BLACK);
  return m;
}
function buildPaperMapMeshes() { MS.pmap = pmapMesh(0).build(); MS.pmapO = pmapMesh(1).build() }
/* 85 heldProps: the open map between the hands while it is being read (instead of the folded one in the hand) */
function pmapProps(e, props) {
  const P = e.rig.w; if (!e.rdm || !P || !P.haR || !P.hea) return false;
  const two = !(e.lt && e.hold && e.hold[0] && e.hold[0].r == 'light');
  const R = P.haR, Lh = two ? P.haL : madd(P.haR, P.fw ? [P.fw[2], 0, -P.fw[0]] : [1, 0, 0], .36);
  const c = mix3(R, Lh, .5), x = norm(sub(R, Lh)), toEye = norm(sub(P.hea, c));
  let n = norm(madd(toEye, x, -dot(toEye, x))), y = cross(n, x);
  if (y[1] < 0) { y = mul(y, -1); n = mul(n, -1) }
  props.push({m: 'pmapO', p: add(c, mul(y, .03)), q: m3q([...x, ...y, ...n]), s: [1, 1, 1], ts: 1});
  return true;
}

/* ---------- the drawing: an old paper map of this night's world, made once per world ---------- */
const PMAP = {cv: null, code: null, el: null, show: 0};
/* a place name for the map's title, from the world's seed */
function pmapName() {
  const A = ['Black', 'Raven', 'Hollow', 'Ash', 'Wolf', 'Cold', 'Elk', 'Thorn', 'Grey', 'Bitter', 'Lantern', 'Marrow', 'Crow', 'Still'];
  const B = ['water', 'brook', 'wood', 'fen', 'ridge', 'pines', 'creek', 'moor', 'hollow', 'field'];
  const C = ['Forest', 'Woods', 'Tract', 'Reserve', 'Valley', 'Hills'];
  const h = i => floor(hsh(SEED % 977, i, 401) * 1e6);
  return A[h(1) % A.length] + B[h(2) % B.length] + ' ' + C[h(3) % C.length];
}
function pmapDraw(N) {
  const cv = document.createElement('canvas'); cv.width = N; cv.height = round(N * .75);
  const g = cv.getContext('2d'), Wd = cv.width, Ht = cv.height, R = rng((SEED * 7919 + 13) >>> 0);
  /* paper: warm, stained, darker toward the worn edges, two folds each way */
  g.fillStyle = '#d9c597'; g.fillRect(0, 0, Wd, Ht);
  for (let i = 0; i < 60; i++) {
    const x = R() * Wd, y = R() * Ht, r = (.03 + R() * .14) * Wd, gr = g.createRadialGradient(x, y, 0, x, y, r), d = R() < .6;
    gr.addColorStop(0, d ? 'rgba(120,85,40,.10)' : 'rgba(255,245,215,.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = R() < .5 ? 'rgba(90,60,25,.07)' : 'rgba(255,250,230,.08)'; g.fillRect(R() * Wd, R() * Ht, 1 + R() * 2, 1 + R() * 2) }
  const S = Ht * .9, cx = Wd * .5, cy = Ht * .515, k = S / (2 * (WORLD_R + 60));
  const X = x => cx + x * k, Y = z => cy + z * k, ink = a => `rgba(48,32,18,${a})`, lw = v => max(1, v * N / 1600);
  /* the land: heights sampled on a grid (contours, slope shading, cliffs) */
  const G_ = round(S / 4.5), step = 2 * (WORLD_R + 60) / G_, Hs = new Float32Array((G_ + 1) * (G_ + 1)), wx = i => -WORLD_R - 60 + i * step;
  for (let j = 0; j <= G_; j++) for (let i = 0; i <= G_; i++) Hs[j * (G_ + 1) + i] = terrainH(wx(i), wx(j));
  const h = (i, j) => Hs[min(G_, j) * (G_ + 1) + min(G_, i)];
  /* hill shade: a faint brown wash on the slopes facing away from the north-west light */
  for (let j = 0; j < G_; j++) for (let i = 0; i < G_; i++) {
    const dx = (h(i + 1, j) - h(i, j)) / step, dz = (h(i, j + 1) - h(i, j)) / step, sh = clamp((dx + dz) * .9, -1, 1);
    if (abs(sh) < .04 || hypot(wx(i), wx(j)) > WORLD_R + 40) continue;
    g.fillStyle = sh > 0 ? `rgba(110,70,30,${min(.22, sh * .35)})` : `rgba(255,248,225,${min(.12, -sh * .2)})`; g.fillRect(X(wx(i)), Y(wx(j)), step * k + 1, step * k + 1);
  }
  /* contours every 5 m, every fifth heavier (marching squares) */
  const iso = lv => {
    g.beginPath();
    for (let j = 0; j < G_; j++) for (let i = 0; i < G_; i++) {
      const a = h(i, j), b = h(i + 1, j), c = h(i + 1, j + 1), d = h(i, j + 1), x0 = wx(i), z0 = wx(j);
      if (hypot(x0, z0) > WORLD_R - 10) continue;
      const p = [];
      const e = (v0, v1, ax, az, bx, bz) => { if ((v0 < lv) != (v1 < lv)) { const t = (lv - v0) / (v1 - v0); p.push([ax + (bx - ax) * t, az + (bz - az) * t]) } };
      e(a, b, x0, z0, x0 + step, z0); e(b, c, x0 + step, z0, x0 + step, z0 + step); e(c, d, x0 + step, z0 + step, x0, z0 + step); e(d, a, x0, z0 + step, x0, z0);
      for (let q = 0; q + 1 < p.length; q += 2) { g.moveTo(X(p[q][0]), Y(p[q][1])); g.lineTo(X(p[q + 1][0]), Y(p[q + 1][1])) }
    }
    g.stroke();
  };
  let lo = 1e9, hi = -1e9; for (let j = 0; j <= G_; j++) for (let i = 0; i <= G_; i++) if (hypot(wx(i), wx(j)) < WORLD_R - 20) { lo = min(lo, h(i, j)); hi = max(hi, h(i, j)) }
  for (let lv = ceil(lo / 5) * 5; lv < hi; lv += 5) { const major = lv % 25 == 0; g.strokeStyle = major ? 'rgba(125,75,35,.42)' : 'rgba(125,75,35,.2)'; g.lineWidth = lw(major ? 1.5 : .8); iso(lv) }
  /* forest and open ground: little tree marks where the woods are, tufts in meadows and fields, stones in the rocks */
  const sp = 22;
  for (let z = -WORLD_R; z < WORLD_R; z += sp) for (let x = -WORLD_R; x < WORLD_R; x += sp) {
    const px = x + (R() - .5) * sp * .8, pz = z + (R() - .5) * sp * .8; if (rimDist(px, pz) > -12) continue;
    const [r, D] = regionAt(px, pz), T = RT[r.t] || {}, clr = T.clr && D < T.clr + 6;
    const sx = X(px), sy = Y(pz), s = lw(3.2);
    if (r.t == 'field' || r.t == 'meadow' || clr) { if (R() < (r.t == 'field' ? .25 : .18)) { g.strokeStyle = ink(.35); g.lineWidth = lw(.7); g.beginPath(); g.moveTo(sx - s * .6, sy); g.lineTo(sx - s * .2, sy - s * .5); g.moveTo(sx, sy); g.lineTo(sx, sy - s * .7); g.moveTo(sx + s * .6, sy); g.lineTo(sx + s * .2, sy - s * .5); g.stroke() } continue }
    if (r.t == 'rocks') { g.fillStyle = ink(.45); g.beginPath(); g.arc(sx, sy, s * .3, 0, TAU); g.fill(); continue }
    if (r.t == 'scrub' && R() < .55) continue;
    g.strokeStyle = ink(.55); g.lineWidth = lw(.8);
    if (r.t == 'dead') { g.beginPath(); g.moveTo(sx, sy + s * .5); g.lineTo(sx, sy - s * .7); g.moveTo(sx - s * .35, sy - s * .3); g.lineTo(sx, sy - s * .05); g.lineTo(sx + s * .3, sy - s * .45); g.stroke() }
    else if (r.t == 'pine' || r.t == 'fir' || r.t == 'thicket' || r.t == 'old' && R() < .5) { g.beginPath(); g.moveTo(sx - s * .45, sy + s * .35); g.lineTo(sx, sy - s * .75); g.lineTo(sx + s * .45, sy + s * .35); g.closePath(); g.fillStyle = 'rgba(60,70,35,.22)'; g.fill(); g.stroke() }
    else { g.beginPath(); g.arc(sx, sy - s * .2, s * .42, 0, TAU); g.fillStyle = 'rgba(60,70,35,.2)'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(sx, sy + s * .22); g.lineTo(sx, sy + s * .55); g.stroke() }
  }
  /* cliffs and the rim: hachures down every steep face */
  g.strokeStyle = ink(.75); g.lineWidth = lw(.9);
  g.beginPath();
  for (let j = 1; j < G_; j++) for (let i = 1; i < G_; i++) {
    const x0 = wx(i), z0 = wx(j); if (hypot(x0, z0) > WORLD_R + 30) continue;
    const dx = (h(i + 1, j) - h(i - 1, j)) / (2 * step), dz = (h(i, j + 1) - h(i, j - 1)) / (2 * step), s = hypot(dx, dz);
    if (s < .75) continue;
    const L = min(step * 1.1, step * .45 * s), ux = -dx / s, uz = -dz / s;
    g.moveTo(X(x0), Y(z0)); g.lineTo(X(x0 + ux * L), Y(z0 + uz * L));
  }
  g.stroke();
  /* beyond the rim: the drop, cross-hatched */
  g.save(); g.beginPath(); g.rect(0, 0, Wd, Ht); for (let a = 0; a <= TAU + .01; a += .02) { const r = rimR(cos(a) * 900, sin(a) * 900) + 6; a ? g.lineTo(X(cos(a) * r), Y(sin(a) * r)) : g.moveTo(X(cos(a) * r), Y(sin(a) * r)) }
  g.clip('evenodd'); g.strokeStyle = ink(.18); g.lineWidth = lw(.7); g.beginPath(); for (let t = -Ht; t < Wd; t += lw(7)) { g.moveTo(t, 0); g.lineTo(t + Ht, Ht) } g.stroke(); g.restore();
  /* water: ponds, rivers, creeks in blue-black ink, bank lines outside */
  const water = 'rgba(52,78,98,.62)', bank = 'rgba(30,45,60,.85)';
  for (const P of PONDS) {
    const poly = []; for (let a = 0; a < TAU; a += .12) { let r = P.R; for (let q = 0; q < 4; q++) r = P.R * P.R / max(1, pondDist(P, P.x + cos(a) * r, P.z + sin(a) * r)) * (r / P.R); poly.push([P.x + cos(a) * r, P.z + sin(a) * r]) }
    g.beginPath(); poly.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); g.fillStyle = water; g.fill(); g.strokeStyle = bank; g.lineWidth = lw(1.2); g.stroke();
    /* ripple lines inside */
    g.strokeStyle = 'rgba(220,230,235,.25)'; g.lineWidth = lw(.6); for (let q = 1; q < 3; q++) { g.beginPath(); g.arc(X(P.x), Y(P.z), P.R * k * q / 3.2, .3, 2.2); g.stroke() }
  }
  const strip = (xs, zs, wl, wr, n) => {
    const L = [], Rr = [];
    for (let i = 0; i < n; i++) { const a = max(0, i - 1), b = min(n - 1, i + 1), dx = xs[b] - xs[a], dz = zs[b] - zs[a], l = hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; L.push([xs[i] + nx * wl(i), zs[i] + nz * wl(i)]); Rr.push([xs[i] - nx * wr(i), zs[i] - nz * wr(i)]) }
    g.beginPath(); L.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); for (let i = n - 1; i >= 0; i--) g.lineTo(X(Rr[i][0]), Y(Rr[i][1])); g.closePath(); g.fillStyle = water; g.fill();
    g.strokeStyle = bank; g.lineWidth = lw(1.1); for (const s of [L, Rr]) { g.beginPath(); s.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.stroke() }
  };
  for (const Rv of RIVERS) strip(Rv.X, Rv.Z, i => max(2.5, (Rv.WL && Rv.WL[i]) || 5), i => max(2.5, (Rv.WR && Rv.WR[i]) || 5), Rv.n);
  for (const C of CREEKS) { const p = C.pts; if (!p || p.length < 2) continue; g.strokeStyle = bank; g.lineWidth = lw(1.3); g.beginPath(); p.forEach((q, i) => { const x = q[0] ?? q.x, z = q[1] ?? q.z; i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)) }); g.stroke() }
  /* the road: two ruled lines; trails: dashes */
  const line = (pts, w, dash, col) => { if (!pts || pts.length < 2) return; g.setLineDash(dash.map(lw)); g.strokeStyle = col; g.lineWidth = lw(w); g.beginPath(); pts.forEach((q, i) => { const x = q[0] ?? q.x, z = q[1] ?? q.z; i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)) }); g.stroke(); g.setLineDash([]) };
  if (ROAD) { line(ROAD.pts, 4.2, [], ink(.8)); line(ROAD.pts, 2.2, [], '#d6c293') }
  for (const T of TRAILS) line(T.pts, 1.3, [5, 3.5], ink(.7));
  /* places: buildings by their plans, camps, lamps, wrecks, a few other landmarks */
  const label = (t, x, y, sz = 10, it = 0) => { g.font = `${it ? 'italic ' : ''}${round(lw(sz))}px Georgia, 'Times New Roman', serif`; g.fillStyle = ink(.85); g.textAlign = 'center'; g.fillText(t, x, y) };
  const KN = {cabin: 'Cabin', barn: 'Barn', shed: 'Shed', church: 'Chapel', ranger: 'Ranger stn.', trailer: 'Trailer', ruin: 'Ruin'}, said = [];
  const sayAt = (t, x, y) => { if (said.some(q => hypot(q[0] - x, q[1] - y) < lw(46))) return; said.push([x, y]); label(t, x, y, 9.5, 1) };
  for (const B of BLD.list) {
    const P = B.P, cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => bW(B, a * P.w, b * P.l));
    g.beginPath(); cs.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath();
    g.fillStyle = B.k == 'ruin' ? 'rgba(48,32,18,.35)' : ink(.82); g.fill(); g.strokeStyle = ink(.9); g.lineWidth = lw(.8); g.stroke();
    if (B.k == 'church') { const x = X(B.x), y = Y(B.z) - lw(9); g.lineWidth = lw(1.2); g.beginPath(); g.moveTo(x, y - lw(5)); g.lineTo(x, y + lw(4)); g.moveTo(x - lw(3), y - lw(2)); g.lineTo(x + lw(3), y - lw(2)); g.stroke() }
    if (!B.out) sayAt(KN[B.k] || '', X(B.x), Y(B.z) + lw(15));
  }
  for (const r of REGL) {
    if (r.t == 'camp') { const [x, z] = toW(r, 0, 0), sx = X(x), sy = Y(z), s = lw(5); g.fillStyle = ink(.85); g.beginPath(); g.moveTo(sx - s, sy + s * .6); g.lineTo(sx, sy - s); g.lineTo(sx + s, sy + s * .6); g.closePath(); g.fill(); g.fillStyle = 'rgba(150,40,20,.8)'; g.beginPath(); g.arc(sx + s * 1.6, sy + s * .3, s * .35, 0, TAU); g.fill(); sayAt('Camp', sx, sy + lw(14)) }
    if (r.t == 'lamp') { const [x, z] = toW(r, 0, .95), sx = X(x), sy = Y(z), s = lw(3); g.fillStyle = ink(.85); g.beginPath(); g.arc(sx, sy, s * .6, 0, TAU); g.fill(); g.strokeStyle = ink(.6); g.lineWidth = lw(.6); g.beginPath(); for (let a = 0; a < TAU; a += TAU / 8) { g.moveTo(sx + cos(a) * s, sy + sin(a) * s); g.lineTo(sx + cos(a) * s * 1.9, sy + sin(a) * s * 1.9) } g.stroke() }
    if (r.t == 'wreck') { const sx = X(r.x), sy = Y(r.z), s = lw(4); g.save(); g.translate(sx, sy); g.rotate(-r.yaw); g.fillStyle = ink(.8); g.fillRect(-s * .5, -s, s, s * 2); g.restore(); sayAt('Wreck', sx, sy + lw(13)) }
  }
  for (const p of PROPS) {
    const sx = X(p.x), sy = Y(p.z), s = lw(3);
    if (p.k == 'tower') { g.strokeStyle = ink(.85); g.lineWidth = lw(1); g.strokeRect(sx - s, sy - s, 2 * s, 2 * s); g.beginPath(); g.moveTo(sx - s, sy - s); g.lineTo(sx + s, sy + s); g.moveTo(sx + s, sy - s); g.lineTo(sx - s, sy + s); g.stroke(); sayAt('Water tower', sx, sy + lw(13)) }
    else if (p.k == 'bridge') { g.strokeStyle = ink(.9); g.lineWidth = lw(1.2); const f = [sin(p.yaw || 0), cos(p.yaw || 0)]; for (const o of [-1, 1]) { g.beginPath(); g.moveTo(sx + f[1] * o * s - f[0] * s * 2, sy - f[0] * o * s - f[1] * s * 2); g.lineTo(sx + f[1] * o * s + f[0] * s * 2, sy - f[0] * o * s + f[1] * s * 2); g.stroke() } }
    else if (p.k == 'well') { g.strokeStyle = ink(.85); g.lineWidth = lw(1); g.beginPath(); g.arc(sx, sy, s * .7, 0, TAU); g.stroke() }
    else if (p.k == 'stand') { g.fillStyle = ink(.8); g.fillRect(sx - s * .5, sy - s * .5, s, s) }
  }
  /* the border: a ruled frame, the title in a cartouche, a compass rose, a scale bar */
  g.strokeStyle = ink(.85); g.lineWidth = lw(2.4); g.strokeRect(lw(14), lw(14), Wd - lw(28), Ht - lw(28)); g.lineWidth = lw(.8); g.strokeRect(lw(20), lw(20), Wd - lw(40), Ht - lw(40));
  const tn = pmapName(), tw = lw(300);
  g.fillStyle = 'rgba(226,212,170,.92)'; g.fillRect(lw(34), lw(32), tw, lw(66)); g.strokeStyle = ink(.85); g.lineWidth = lw(1.2); g.strokeRect(lw(34), lw(32), tw, lw(66)); g.strokeRect(lw(38), lw(36), tw - lw(8), lw(58));
  label(tn, lw(34) + tw / 2, lw(64), 22); label((MAPK && MAPK.n || 'Woodland') + ' \u00b7 surveyed by the Forest Service', lw(34) + tw / 2, lw(84), 10, 1);
  {
    const ox = Wd - lw(92), oy = lw(100), r = lw(46);
    g.strokeStyle = ink(.8); g.lineWidth = lw(1); g.beginPath(); g.arc(ox, oy, r * .78, 0, TAU); g.stroke(); g.beginPath(); g.arc(ox, oy, r * .7, 0, TAU); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8 - PI / 2, L = i % 2 ? r * .55 : r, w = i % 2 ? r * .09 : r * .14;
      for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + cos(a) * L, oy + sin(a) * L); g.lineTo(ox + cos(a + sd * PI / 2) * w, oy + sin(a + sd * PI / 2) * w); g.closePath(); g.fillStyle = sd < 0 ? ink(.85) : 'rgba(226,212,170,.95)'; g.fill(); g.stroke() }
    }
    label('N', ox, oy - r - lw(5), 15);
  }
  {
    const m = 200, px = m * k, x0 = Wd - lw(60) - px, y0 = Ht - lw(44);
    g.fillStyle = ink(.85); for (let i = 0; i < 4; i++) if (i % 2 == 0) g.fillRect(x0 + i * px / 4, y0, px / 4, lw(5)); g.strokeStyle = ink(.85); g.lineWidth = lw(1); g.strokeRect(x0, y0, px, lw(5));
    label('0', x0, y0 - lw(4), 9); label(typeof fmtDist == 'function' ? fmtDist(m) : m + ' m', x0 + px, y0 - lw(4), 9);
  }
  label('Not all trails are shown. Keep to the paths after dark.', lw(34) + tw / 2, Ht - lw(32), 9, 1);
  /* folds: two down, one across, with a light edge beside each crease */
  for (const [x0, y0, x1, y1] of [[Wd / 3, 0, Wd / 3, Ht], [2 * Wd / 3, 0, 2 * Wd / 3, Ht], [0, Ht / 2, Wd, Ht / 2]]) {
    g.strokeStyle = 'rgba(80,55,25,.22)'; g.lineWidth = lw(2); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = 'rgba(255,250,232,.22)'; g.lineWidth = lw(1.5); g.beginPath(); g.moveTo(x0 + lw(2) * (x0 == x1), y0 + lw(2) * (y0 == y1)); g.lineTo(x1 + lw(2) * (x0 == x1), y1 + lw(2) * (y0 == y1)); g.stroke();
  }
  /* worn edges */
  const vg = g.createRadialGradient(Wd / 2, Ht / 2, Ht * .45, Wd / 2, Ht / 2, Wd * .62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(90,55,20,.45)'); g.fillStyle = vg; g.fillRect(0, 0, Wd, Ht);
  return cv;
}

/* ---------- on screen: the map held up in front of you (every frame, from 86 hud) ---------- */
function pmapHud() {
  const me = G.me, on = !!(me && !me.mon && me.rdm && alive(me) && G.phase == 'play' && !G.winner);
  if (!on && !PMAP.el) return;
  if (!PMAP.el) {
    const d = document.createElement('div'); d.id = 'pmapV';
    d.style.cssText = 'position:fixed;left:50%;top:52%;transform:translate(-50%,-50%) rotate(-.6deg);pointer-events:none;z-index:2;transition:opacity .25s;opacity:0;box-shadow:0 1.2vmin 4vmin rgba(0,0,0,.7);line-height:0';
    document.body.append(d); PMAP.el = d;
  }
  const el = PMAP.el;
  if (on && PMAP.code != G.worldCode) {
    /* sharp on this screen: as many pixels as it will cover, within reason on phones */
    const dpr = min(3, window.devicePixelRatio || 1), N = round(clamp(min(innerWidth * .94, innerHeight * .9 / .75) * dpr, 900, TOUCH ? 1800 : 2600));
    PMAP.cv = pmapDraw(N); PMAP.code = G.worldCode; el.textContent = ''; el.append(PMAP.cv);
  }
  if (PMAP.cv) { const w = min(innerWidth * .94, innerHeight * .9 / .75); PMAP.cv.style.width = w + 'px'; PMAP.cv.style.height = w * .75 + 'px' }
  el.style.opacity = on ? 1 : 0;
  if (!on) return;
  /* light on the paper: your own flashlight or torch, or nearly nothing */
  const lt = me.lt && me.lt.lit ? me.lt.k : null, f = lt == 'torch' ? .86 + .08 * sin(T0 * 13) * sin(T0 * 7.3) : 1;
  el.style.filter = lt == 'flash' ? 'brightness(.95) contrast(1.05)' : lt == 'torch' ? `brightness(${f.toFixed(2)}) sepia(.35) saturate(1.3)` : 'brightness(.3) saturate(.4) hue-rotate(185deg) contrast(1.15)';
}
