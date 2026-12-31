/* ===== Natural ways over =====
   What nature (or nobody in particular) left across the water, besides the bridges of 22b-spans and the stepping stones
   and fords of 35-rivers:
     logs     every river log is a tree of its own: thick, thin or wet, with its root plate, stubs, moss and fungus; creeks
              get some too (NLOGS)
     jam      a heap of trunks wedged in fast water: many ways over it, and it shifts under you
     dam      a beaver dam: wide, uneven, slow going, but nothing to fall far from
     ramp     a dead tree leaning on a cliff: a steep way up or down
     rope     a rope across water too fast to stand in, from post to post: with a hand on it you can wade it (88c)
     ice      a reach of still water with thin ice along its banks, and a cold that goes right through you (88d)
     snag     a dead tree that leans over the water: cut it with an axe (or the creature beats it down) and it falls
              across and stays there for the night
   All of it is made with the world (natBuild, from spansBuild), the same on every page. What it does to who is on it is
   in 88-crossings (balance, the fall of a snag). Logs are solid through the chunks (clogs: surf and
   collide in 20-world); only this file draws them. */
let NLOGS = [], NATS = [], NATF = [];      /* logs that are not RLOGS; everything else {k, x, z, ...}; what is moving now */
const DAMW = 1.25, ROPEB = { hip: .93, lw: .28, tw: .4, m: 72, V: .073 };   /* (an ordinary body, to judge a current by) */

const natLog = (ax, az, bx, bz, r, o = {}) => {
  const l = hypot(bx - ax, bz - az), lift = min(.55 * r, .58 - r), ya = terrainH(ax, az) + lift, yb = terrainH(bx, bz) + lift * .9;
  return { x: (ax + bx) / 2, z: (az + bz) / 2, l, r, yaw: atan2(bx - ax, bz - az), a: [ax, ya, az], b: [bx, yb, bz], ...o };
};
/* into the solid world: every chunk it touches (their own list of 'ends': solid there, drawn here) */
function natSolid(l, live) {
  const done = new Set();
  for (let t = 0; t <= 1; t += .1) {
    const x = lerp(l.a[0], l.b[0], t), z = lerp(l.a[2], l.b[2], t), cx = floor(x / CH), cz = floor(z / CH), k = cx * 4096 + cz; if (done.has(k)) continue; done.add(k);
    let a = RCHUNK.get(k); if (!a) RCHUNK.set(k, a = { rocks: [], logs: [], ends: [] }); if (!a.ends.includes(l)) a.ends.push(l);
    if (live) { const c = chunks.get(k); if (c) c.clogs = [...(c.clogs || c.logs), l] }
  }
}
/* does a straight way from a to b (x, z) run dry at its ends, with nothing built there? */
function natClear(x, z, m) {
  return !spNear(x, z, m) && rimDist(x, z) < -20 && !PROPS.some(p => abs(p.x - x) < 5 + m && abs(p.z - z) < 5 + m && hypot(p.x - x, p.z - z) < PT[p.k].r + m) && !REGL.some(r => r.S && hypot(r.x - x, r.z - z) < (r.R || 8) + 4 + m);
}
function natBuild() {
  NLOGS = []; NATS = []; NATF = []; const q = rng((SEED * 4663 + 211) >>> 0), add = o => { o.id = NATS.length; NATS.push(o); return o };
  /* the river logs: no two alike */
  for (const l of RLOGS) {
    const v = q(), i = min(l.R.n - 2, l.i), fast = l.R.TY[i] != null && /rapid|chute/.test(RTYPES[l.R.TY[i] | 0]) ? 1 : 0, r0 = l.r;
    l.r = v < .28 ? .2 + q() * .05 : v < .5 ? .44 + q() * .07 : l.r; const lift = min(.55 * l.r, .58 - l.r); l.a[1] += lift - .55 * r0; l.b[1] += lift - .55 * r0;
    natTrim(l, q, fast ? .45 + q() * .5 : q() * .35);
  }
  for (const c of RCHUNK.values()) { for (const l of c.logs) if (!c.ends.includes(l)) c.ends.push(l); c.logs = [] }
  const busy = (Rv, i, m) => RCROSS.some(c => c.R === Rv && c.t != 'none' && abs(c.s / RSTEP - i) * RSTEP < m) || RLOGS.some(l => l.R === Rv && abs(l.i - i) * RSTEP < m) || NATS.some(o => o.R === Rv && abs(o.i - i) * RSTEP < m);
  const across = (Rv, i, u, a = 0) => { const nx = -Rv.TZ[i], nz = Rv.TX[i]; return [Rv.X[i] + nx * u + Rv.TX[i] * a, Rv.Z[i] + nz * u + Rv.TZ[i] * a] };
  /* the best place along a river for something, of 60 tried: f(i) gives a score or null */
  const seek_ = (Rv, f) => { let b = null, bs = -1e9; for (let k = 0; k < 60; k++) { const i = 16 + floor(q() * (Rv.n - 32)), s = f(i); if (s != null && s > bs) { bs = s; b = i } } return b };
  for (const Rv of RIVERS) {
    const n = Rv.n, ty = i => RTYPES[Rv.TY[i] | 0], W = i => max(Rv.WL[i], Rv.WR[i]);
    const seek = f => seek_(Rv, f);
    /* a jam of trunks in the narrows */
    const j = seek(i => /chute|rapid/.test(ty(i)) && W(i) < 5.6 && !busy(Rv, i, 24) ? -W(i) : null);
    if (j != null) {
      const N = add({ k: 'jam', R: Rv, i: j, x: Rv.X[j], z: Rv.Z[j], ls: [] }), w = W(j);
      for (let k = 0; k < 7; k++) {
        const a = (k - 3) * .62 + (q() - .5) * .3, sk = (q() - .5) * (k % 2 ? 3.4 : 1.4), [ax, az] = across(Rv, j, -(w + .9 + q() * 1.5), a + sk), [bx, bz] = across(Rv, j, w + .9 + q() * 1.5, a - sk), fl = q() < .5;
        if (!natClear(ax, az, 1) || !natClear(bx, bz, 1)) continue; const r = .2 + q() * .2, l = fl ? natLog(bx, bz, ax, az, r, { jam: N, R: Rv }) : natLog(ax, az, bx, bz, r, { jam: N, R: Rv });
        if (abs(l.a[1] - l.b[1]) > 1.8) continue; const up = k % 2 ? .1 * q() : .18 + .12 * q(); l.a[1] += up - .08; l.b[1] += up - .08; const mid = (l.a[1] + l.b[1]) / 2, need = Rv.L[j] + .12 - mid; if (need > 0) { l.a[1] += need; l.b[1] += need }
        natTrim(l, q, .5 + q() * .5); NLOGS.push(l); N.ls.push(l);
      }
      /* what the water piled up against it: drifts of sticks along the upstream side and between the trunks, tree tops that
         stick out of it at all angles (looks only: below or beside the ways over) */
      N.deb = []; for (let k = 0; k < 9; k++) { const u = (q() * 2 - 1) * w * .85, [x, z] = across(Rv, j, u, k < 6 ? -2.5 - q() * .8 : (q() - .5) * 2.6); N.deb.push(['nt_tw', x, Rv.L[j] + .1 - q() * .12, z, atan2(-Rv.TZ[j], Rv.TX[j]) + (q() - .5) * .9, 0, .9 + q() * .6]) }
      for (let k = 0; k < 6; k++) { const [x, z] = across(Rv, j, (q() * 2 - 1) * w * .9, k < 4 ? -2.6 - q() : 2.4 + q() * .6); N.deb.push(['nt_br', x, Rv.L[j] - .1, z, q() * TAU, .5 + q() * .8, .6 + q() * .7]) }
    }
    /* a beaver dam where the water is slow */
    if (q() < .8) {
      const d = seek(i => /run|pool|ford/.test(ty(i)) && W(i) < 6.5 && !busy(Rv, i, 26) && abs(Rv.L[i + 3] - Rv.L[i - 3]) < .16 ? -W(i) : null);
      if (d != null) natDam(add({ k: 'dam', R: Rv, i: d, x: Rv.X[d], z: Rv.Z[d], yaw: atan2(-Rv.TZ[d], Rv.TX[d]), hl: W(d) + .8, L: Rv.L[d], sd: q() * 90 }));
    }
    /* dead trees that lean over it */
    for (let k = 0, m = 0; k < 14 && m < 2; k++) {
      const i = seek(i => W(i) < 6 && !busy(Rv, i, 22) ? -W(i) + q() * 3 : null); if (i == null) break;
      const s = q() < .5 ? 1 : -1, w0 = (s > 0 ? Rv.WL[i] : Rv.WR[i]) + 1, w1 = (s > 0 ? Rv.WR[i] : Rv.WL[i]) + 1.8 + q(), a = across(Rv, i, s * w0), b = across(Rv, i, -s * w1), ya = terrainH(...a), yb = terrainH(...b);
      if (abs(ya - yb) > 1.3 || !natClear(...a, 1.5) || !natClear(...b, 1.5) || min(ya, yb) < Rv.L[i] + .1) continue;
      natSnag(add({ k: 'snag', R: Rv, i }), a, b, .25 + q() * .1, q); m++;
    }
  }
  /* a rope from bank to bank where the water is too fast to stand in without one (a rapid shallow enough to wade), and at a
     ford a trail goes through if the current there is worth holding on for; never beside stepping stones or another way over */
  const pull = (Rv, i) => wPress(ROPEB, Rv.D[i], Rv.V[i]);
  const ropeAt = (Rv, i, o) => { const u = [-1, 1].map(s => across(Rv, i, s * ((s > 0 ? Rv.WL[i] : Rv.WR[i]) + .7), o)); if (!u.every(p => natClear(...p, .4)) || abs(terrainH(...u[0]) - terrainH(...u[1])) > 1.2) return 0; add({ k: 'rope', R: Rv, i, x: Rv.X[i], z: Rv.Z[i], ln: hypot(u[1][0] - u[0][0], u[1][1] - u[0][1]), a: [u[0][0], terrainH(...u[0]) + .82, u[0][1]], b: [u[1][0], terrainH(...u[1]) + .82, u[1][1]] }); return 1 };
  for (const c of RCROSS) if (c.t == 'ford') { const i = min(c.R.n - 3, max(2, round(c.s / RSTEP))); if (pull(c.R, i) > .4) ropeAt(c.R, i, 1) }
  for (const Rv of RIVERS) for (let k = 0, m = 0; k < 14 && m < 2; k++) {
    const i = seek_(Rv, i => { const p = pull(Rv, i); return p > 1 && p < 3.6 && Rv.D[i] < .82 && max(Rv.WL[i], Rv.WR[i]) < 7.4 && !busy(Rv, i, 22) ? Rv.V[i] - max(Rv.WL[i], Rv.WR[i]) * .3 : null });
    if (i == null) break; m += ropeAt(Rv, i, (q() - .5) * 2);
  }
  /* the creeks: a fallen log here and there, and one that could be */
  for (const C of CREEKS) for (let i = 6 + floor(q() * 5), k = 0; i < C.segs.length - 5; i += 11 + floor(q() * 6), k++) {
    const s = C.segs[i], dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L = hypot(dx, dz) || 1, an = (q() - .5) * .8, nx = (-dz * cos(an) + dx * sin(an)) / L, nz = (dx * cos(an) + dz * sin(an)) / L, w = s.wb + 1 + q() * .9, sn = k % 3 == 2, x = (s.a[0] + s.b[0]) / 2, z = (s.a[1] + s.b[1]) / 2;
    const a = [x - nx * (sn ? s.wb + .8 : w), z - nz * (sn ? s.wb + .8 : w)], b = [x + nx * w, z + nz * w]; if (s.wb < .7 || !natClear(...a, 1.5) || !natClear(...b, 1.5) || TRAILS.some(T => T.pts.some(p => hypot(p[0] - x, p[1] - z) < 9)) || abs(terrainH(...a) - terrainH(...b)) > 1.2) continue;
    if (sn) natSnag(add({ k: 'snag', C }), a, b, .2 + q() * .06, q); else { const l = natLog(...a, ...b, .2 + q() * .16, { creek: 1 }); natTrim(l, q, q() * .5); NLOGS.push(l) }
  }
  gullyLogs(q, add);   /* over the dry gullies: 21b */
  /* a tree leaning on a cliff: up it, or down it, on foot */
  for (const C of CLIFFS) for (let k = 0, got = 0; k < 80 && !got; k++) {
    const a = C.a + (q() < .5 ? 1 : -1) * C.hs * (.6 + q() * .65)/* where it runs out: lower there */, ca = cos(a), sa = sin(a); let lo = null, hi = null, h = null;
    for (let d = C.R - 7; d < C.R + 7; d += .7) { const g = terrainH(C.x + ca * d, C.z + sa * d); if (h != null && abs(g - h) > .7) { if (lo == null) lo = d - .7; hi = d } h = g }
    if (lo == null || hi - lo > 5) continue; const P = d => [C.x + ca * d, C.z + sa * d], y0 = terrainH(...P(lo)), y1 = terrainH(...P(hi)), H = abs(y1 - y0); if (H < 1.6 || H > 5.4) continue;
    /* its foot far enough out that it can be walked: about three in five */
    const run = max(H / (.5 + .17 * q()), hi - lo + 1), up = y1 > y0, on = .3 + q() * 1.1, foot = up ? hi + on - run : lo - on + run, top = up ? hi + on : lo - on, A = P(foot), B = P(top), ya = terrainH(...A), yb = terrainH(...B);
    if (abs(yb - ya) < 1.4 || abs(yb - ya) > run * .68 || !natClear(...A, 1.5) || !natClear(...B, 1.5) || waterAt(...A) != null || waterAt(...B) != null) continue;
    const l = natLog(...A, ...B, .3 + q() * .08, { ramp: 1 }); l.b[1] -= .2; natTrim(l, q, q() * .3); let ok = 1; for (let t = .1; t < 1; t += .1) if (terrainH(lerp(A[0], B[0], t), lerp(A[1], B[1], t)) > lerp(l.a[1], l.b[1], t) + .1) ok = 0;
    /* and it can be got onto and off again: no step higher than a knee from the ground before it to the ground beyond */
    { let p = null; for (let d = -1.2; d < l.l + 1.2; d += .2) { const t = d / l.l, x = lerp(A[0], B[0], t), z = lerp(A[1], B[1], t), h = max(terrainH(x, z), t >= 0 && t <= 1 ? lerp(l.a[1], l.b[1], t) + l.r * (1 - .25 * t) : -1e9); if (p != null && abs(h - p) > .58) ok = 0; p = h } }
    if (!ok) continue;
    NLOGS.push(l); add({ k: 'ramp', x: l.x, z: l.z, l }); got = 1;
  }
  iceBuild(add, seek_, busy, across, q);   /* the cold shallows: 88d */
  for (const l of NLOGS) natSolid(l);
  logIds();
}
/* what hangs on and grows on a log: worked out once, drawn with it. wet: how much of the river it gets */
function natTrim(l, q, wet) {
  l.wet = wet; l.hl = l.l / 2; l.nat = 1; l.v = floor(q() * 3); l.sd = q(); l.st = []; l.ms = []; l.fg = [];
  for (let i = 0, n = 3 + floor(q() * 4); i < n; i++) l.st.push([.14 + q() * .8, (q() < .5 ? 1 : -1) * (1.05 + q() * 1.2), .3 + q() * q() * .75, (q() - .3) * .8]);
  for (let i = 0, n = 1 + floor(q() * 3 + wet * 2.4); i < n; i++) l.ms.push([.1 + q() * .78, (q() - .5) * .8, .5 + q() * 1.1]);
  if (q() < .5) { const t = .3 + q() * .5, s = q() < .5 ? 1 : -1; for (let i = 0; i < 4; i++) l.fg.push([t + i * .035 + q() * .015, s * (1.25 + q() * .5), .07 + q() * .07]) }
  return l;
}
function natSnag(N, a, b, r, q) {
  const l = natLog(...a, ...b, r, { R: N.R || null, i: N.i, creek: N.C ? 1 : 0 }); natTrim(l, q, q() * .35); N.l = l; N.x = a[0]; N.z = a[1]; N.y = terrainH(a[0], a[1]); N.r = r; N.yaw = l.yaw; N.st = 0; N.lean = .17 + q() * .1; N.pu = 0; N.hl = l.l;
  /* its dead limbs, on the sides of it once it lies there (nobody has to climb over them) */
  l.br = []; l.v = 1; for (let i = 0; i < 7; i++) l.br.push([.42 + .56 * i / 7 + q() * .06, (i % 2 ? 1 : -1) * (1.3 + q() * .7), .8 + q() * .7 * (1 - i / 9), .5 + q() * .5]);
}
/* a dam: how high it stands at (across the flow u, along it w) */
function natDam(D) { D.s = sin(D.yaw); D.c = cos(D.yaw); D.pc = [];
  const q = rng((D.sd * 1e4) >>> 0); for (let w = -D.hl; w < D.hl; w += .55) for (const u of [-.42, .42]) D.pc.push([u + (q() - .5) * .35, w + q() * .35, q() * TAU, .95 + q() * .35, q()]);
  D.lg = []; for (let k = 0; k < 4; k++) { const u = (k - 1.5) * .5, s = q() < .5 ? 1 : -1, w = D.hl * (.75 + q() * .3); D.lg.push([u, (q() - .5) * D.hl * .3, w * 1.5, .13 + q() * .08, s * (.08 + q() * .16), -.12 - abs(u) * .3 + q() * .1]) } }
const damTop = (D, u, w) => { const e = smooth(D.hl + .9, D.hl - .7, abs(w)); return D.L + (.46 + .11 * clamp(n2(w * 1.1 + D.sd, u * 1.6), -1, 1) + .04 * sin(w * 9 + D.sd)) * e - .5 * (1 - e) - 1.05 * pow(abs(u) / DAMW, 2.4) };
function natDamAt(x, z) { for (const D of NATS) if (D.k == 'dam' && abs(x - D.x) < D.hl + 1 && abs(z - D.z) < D.hl + 1) { const [u, w] = pL(D, x, z); if (abs(u) < DAMW && abs(w) < D.hl + .9) return [D, u, w] } return null }
/* the highest of these at (x, z), if above h (propSurf, 22-props) */
function natSurf(x, z, h) { natSurf.kind = null; const d = natDamAt(x, z); if (d) { const t = damTop(...d); if (t > h) { natSurf.kind = 'wood'; return t } } return h }
/* a standing dead tree is a trunk like any other; so is a rope's post */
function natCollide(p, rad, n) {
  let hit = 0;
  for (const N of NATS) if (N.k == 'snag' && N.st < 2) { const dx = p[0] - N.x, dz = p[2] - N.z, R = N.r * 1.1 + rad, d = hypot(dx, dz); if (d < R && d > 1e-4 && p[1] < N.y + 6) { const k = (R - d) / d; p[0] += dx * k; p[2] += dz * k; if (n) n.n = [dx / d, dz / d]; hit = 1 } }
    else if (N.k == 'rope') for (const e of [N.a, N.b]) { const dx = p[0] - e[0], dz = p[2] - e[2], R = .09 + rad, d = hypot(dx, dz); if (d < R && d > 1e-4 && p[1] < e[1] + .2) { const k = (R - d) / d; p[0] += dx * k; p[2] += dz * k; if (n) n.n = [dx / d, dz / d]; hit = 1 } }
  return hit;
}
/* is (x, z) within m of one of these? (loose rocks keep off: 20-world) */
const natNear = (x, z, m) => NATS.some(N => abs(N.x - x) < 16 && abs(N.z - z) < 16 && (N.k == 'dam' ? hypot(N.x - x, N.z - z) < N.hl + 1 + m : N.k == 'snag' ? spSeg(N.l, x, z) < 1 + m : N.k == 'rope' ? min(hypot(N.a[0] - x, N.a[2] - z), hypot(N.b[0] - x, N.b[2] - z)) < 1 + m : 0)) || NLOGS.some(l => spSeg(l, x, z) < 1 + m);
const spSeg = (l, x, z) => { const dx = l.b[0] - l.a[0], dz = l.b[2] - l.a[2], t = clamp(((x - l.a[0]) * dx + (z - l.a[2]) * dz) / (l.l * l.l)); return hypot(x - l.a[0] - dx * t, z - l.a[2] - dz * t) };
/* a rope within reach of (x, z)? */
function natRope(x, z) { for (const N of NATS) if (N.k == 'rope' && spSeg({ a: N.a, b: N.b, l: N.ln }, x, z) < .95) return N; return null }
/* the ground cleared of trees along each (rasterMask, 21-layout) */
const natLines = () => [...NLOGS.map(l => [[l.a[0], l.a[2]], [l.b[0], l.b[2]]]), ...NATS.filter(N => N.k == 'snag').map(N => [[N.l.a[0], N.l.a[2]], [N.l.b[0], N.l.b[2]]]), ...NATS.filter(N => N.k == 'dam').map(D => [[D.x - D.s * (D.hl + 2), D.z - D.c * (D.hl + 2)], [D.x + D.s * (D.hl + 2), D.z + D.c * (D.hl + 2)]])];

/* ---------- looks ---------- */
function natMeshes() {
  const M = (k, f) => { if (WIN.q) { WIN.q.push([k, f]); return }/* winter makes its own later (30b) */ const m = new Mesh(); f(m); MS[k] = m.build() };
  logMeshes(M); iceMeshes(M);
  /* a dead limb, forked and bare, two metres long */
  M('nt_br', m => { const R = rng(51), limb = (p, d, l, r, g) => { const pts = [p], rad = [r]; let q = p, e = d; for (let i = 1; i <= 4; i++) { e = norm(add(e, [(R() - .5) * .5, (R() - .35) * .4, (R() - .5) * .5])); q = madd(q, e, l / 4); pts.push(q); rad.push(r * (1 - .23 * i)); if (g && i < 4 && (g > 1 || R() < .7)) limb(q, norm(add(e, [(R() - .5) * 1.7, (R() - .4) * .9, (R() - .5) * 1.7])), l * (.35 + .25 * R()), r * .5, g - 1) } m.tube(pts, rad, g ? 6 : 4, L.DEAD, { ur: 1, vs: .5 }) }; limb([0, -.05, 0], [0, 1, 0], 2, .075, 2) });
  M('nt_fg', m => { const [v, f] = icosphere(1), b = m.n; /* a bracket: flat below, domed above, dull brown in rings (23) */ v.forEach(p => m.vt([p[0], max(-.1, p[1] * .42 * (1 - .4 * max(0, p[2]))), p[2] * .85], p[1] < -.1 ? [0, -1, 0] : p, 0, hypot(p[0], p[2]) * .28, p[1] < 0 ? .45 : .8, 0, 23)); f.forEach(t => m.i.push(t[0] + b, t[1] + b, t[2] + b)) });
  /* a tangle of gnawed sticks and mud */
  M('nt_tw', m => { const R = rng(41); for (let i = 0; i < 38; i++) { const a = R() * TAU, y = -.62 + R() * .74, w = 1.15 - .75 * (y + .62), l = .55 + R() * .6, x = (R() - .5) * 2 * w, z = (R() - .5) * .9, dx = sin(a) * l * .5, dz = cos(a) * l * .5, ty = (R() - .5) * .22, r = .014 + R() * .024, s = [x - dx, y - ty - abs(x) * .22, z - dz], e = [x + dx, y + ty - abs(x) * .22, z + dz]; m.tube([s, mix3(s, e, .5).map((q, k) => q + (R() - .5) * .06), e], [r, r * .95, r * .8], 5, i % 4 ? L.DEAD : L.OAK, { ur: 1, vs: .8, cap: L.RINGS }) }
    const [v, f] = icosphere(1), b = m.n; v.forEach(p => m.vt([p[0] * .85, p[1] * .5 - .56, p[2] * .75], p, p[0] * .5, p[2] * .5, .6, 0, L.DIRT)); f.forEach(t => m.i.push(t[0] + b, t[1] + b, t[2] + b)) });
}
const _nq = (x, y, z) => m3q([...x, ...y, ...z]);
/* how a snag stands or falls just now: its line from the root end */
function natPose(N) {
  const f = N.st == 1 ? min(1, (G.t - N.t0) / N.T) : 0, l = N.l, end = atan2(l.b[1] - l.a[1], l.l), a = N.st == 2 ? end : lerp(PI / 2 - N.lean - (N.tilt || 0) - (N.cd || 0) * .1, end, f ** 3.2), c = cos(a), s = sin(a), d = [sin(N.yaw) * c, s, cos(N.yaw) * c], r = N.r;
  const o = [N.x, lerp(N.y + .05, l.a[1], f), N.z]; return { ...l, a: o, b: madd(o, d, l.l), r };
}
/* logs, dams, ropes and snags into the frame's batches (called by spanBatch, so wherever the bridges are drawn, they are) */
function natBatch(list, keep, o, far) {
  const by = new Map(), P = (m, ...a) => { let q = by.get(m); if (!q) by.set(m, q = []); q.push(a) };
  const log = l => {
    const d = norm(sub(l.b, l.a)), x = norm(cross([0, 1, 0], abs(d[1]) > .98 ? [sin(l.yaw), 0, cos(l.yaw)] : d)), y = cross(d, x), f = far && far(l), sh = l.sh || 0, at = t => { const p = mix3(l.a, l.b, t); if (sh) p[1] += sh; return p }, R = t => l.r * (1 - .25 * t);
    P(f ? 'nt_lf' : 'nt_l' + l.v, at(.5), _nq(x, y, d), [l.r, l.r, l.l], l.sd); P(f ? 'nt_rf' : 'nt_rt', at(0), _nq(x, y, d), [l.r, l.r, l.r], l.sd);
    for (const [t, a, h, tw] of l.st) { const n = add(mul(x, sin(a)), mul(y, cos(a))), u = norm(madd(n, d, tw)), s = norm(cross(u, d)); P('nt_st', madd(at(t), n, R(t) * .85), _nq(s, u, cross(s, u)), [h * .8 + .2, h, h * .8 + .2], frac(l.sd + t)) }
    if (l.br) for (const [t, a, h, tw] of l.br) { const n = add(mul(x, sin(a)), mul(y, cos(a))), u = norm(madd(n, d, tw)), s = norm(cross(u, d)); P('nt_br', madd(at(t), n, R(t) * .8), _nq(s, u, cross(s, u)), [h, h, h], frac(l.sd + t)) }
    if (o && o.ts || o && o.sh) return;
    for (const [t, a, w] of l.ms) { const n = add(mul(x, sin(a)), mul(y, cos(a))), s = add(mul(x, cos(a)), mul(y, -sin(a))); P('nt_ms', at(t), _nq(s, n, d), [R(t), R(t), min(w, 2 * l.l * min(t, 1 - t))], frac(l.sd + t * 7)) }
    if (!f) for (const [t, a, w] of l.fg) { const n = add(mul(x, sin(a)), mul(y, cos(a))), u = [0, 1, 0], s = norm(cross(u, n)); P('nt_fg', madd(at(t), n, R(t) * .97), _nq(s, u, cross(s, u)), [w, w, w], frac(l.sd + t)) }
  };
  for (const l of RLOGS) if (l.nat && keep({ x: l.x, z: l.z, y0: l.a[1], hl: l.hl })) log(l);
  for (const l of NLOGS) if (keep({ x: l.x, z: l.z, y0: l.a[1], hl: l.hl })) log(l);
  for (const N of NATS) {
    if (N.k == 'snag') { if (N.st < 2 && keep({ x: N.x, z: N.z, y0: N.y + N.hl / 2, hl: N.hl })) log(natPose(N)); continue }
    if (N.k == 'jam') { if (keep({ x: N.x, z: N.z, y0: N.R.L[N.i], hl: 8 })) for (const [m, x, y, z, a, tl, s] of N.deb) { const u = [sin(a) * sin(tl), cos(tl), cos(a) * sin(tl)], r = norm(cross(u, [cos(a), 0, -sin(a)])); P(m, [x, y, z], tl ? _nq(cross(u, r), u, r) : qY(a), [s, s, s], frac(a)) } continue }
    if (N.k == 'ice') { if (!(o && (o.ts || o.sh)) && keep({ x: N.x, z: N.z, y0: N.R.L[N.i], hl: 22 })) iceDraw(N, P); continue }
    if (N.k == 'dam' && keep({ x: N.x, z: N.z, y0: N.L, hl: N.hl })) {
      for (const [u, w, a, s, sd] of N.pc) { const p = [N.x + N.c * u + N.s * w, damTop(N, u, w) - .1, N.z - N.s * u + N.c * w]; P('nt_tw', p, qY(N.yaw + (a - PI) * .12 + (a > PI ? PI : 0)), [s, s, s], sd) }
      for (const [u, w, l, r, t, y] of N.lg) { const d = norm([N.s + N.c * t, .02, N.c - N.s * t]), x = norm(cross([0, 1, 0], d)); P('nt_l1', [N.x + N.c * u + N.s * w, N.L + .34 + y, N.z - N.s * u + N.c * w], _nq(x, cross(d, x), d), [r, r, l], frac(l)) }
    } else if (N.k == 'rope' && keep({ x: N.x, z: N.z, y0: N.a[1], hl: 9 })) {
      for (const e of [N.a, N.b]) P('sp_p', [e[0], e[1] - 1.45, e[2]], qY(e[0]), [1.25, 1.6, 1.25], frac(e[0]));
      const n = 14, pt = i => ropePt(N, i / n); let p = pt(0);
      for (let i = 1; i <= n; i++) { const r = pt(i), d = norm(sub(r, p)), x = norm(cross([0, 1, 0], d)); P('sp_ro', mix3(p, r, .5), _nq(x, cross(d, x), d), [1, 1, dist(p, r) * 1.02], .5); p = r }
      for (const e of [N.a, N.b]) P('sp_kn', e, qY(0), [1.7, 2, 1.7], .5);
    }
  }
  for (const [m, a] of by) if (MS[m]) list(MS[m], () => { for (const [p, q, s, sd] of a) push(p[0], p[1], p[2], 1, q, s[0], s[1], s[2], sd) }, { ...o, mo: .62 });
}
