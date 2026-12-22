/* ===== Cloth: tents, tarps, flags and laundry that move (world-buildings.md "Cloth") =====
   Each piece of cloth is a small grid of particles (verlet), held at its pins (a flagpole, a ridge line, tent pegs, a
   washing line) and joined by stretch and shear links. Gusts push on it across its face (the same travelling gust
   fronts the trees sway to, 30-render WIND), people and the creature push it aside as they brush past, and the
   creature's claws or its bulk tear it: links and pins near the tear go, the torn part hangs or falls and stays so.
   Cheap: a hundred-odd particles a piece, only pieces near the camera are simulated (fewer and slower on phones),
   the rest keep their last shape. Tearing is cosmetic and played on every client from the same events ('bd' cl).
   Drawn as one dynamic two-sided mesh per piece in world coordinates (34b-bldg-render clothBatches). */

const CL = {list: [], ver: -1, t: 0, acc: 0};
/* the wind at a place and time: direction (matches the shader's) times gust strength */
function clWind(x, z, t) {
  const a = sin(x * .043 + z * .027 - t * .85 + sin(-x * .02 + z * .031 + t * .21) * 1.6), b = .5 + .5 * sin(t * .137 + 1) * sin(t * .071);
  const g = .28 + (.2 + .95 * b) * smooth(-.2, 1, a);
  const w = [sin(t * 1.3 + x * .35 + z * .2) * .4, cos(t * 1.1 + z * .3) * .4];
  return [(.85 + w[0]) * g, (.53 + w[1]) * g];
}
/* a piece of cloth: nu x nv particles; at(i, j) gives the rest position (world), pin(i, j) whether it is held there */
function clMake(k, nu, nv, at, pin, o = {}) {
  const n = nu * nv, p = new Float32Array(n * 3), q = new Float32Array(n * 3), r = new Float32Array(n * 3), pn = new Uint8Array(n);
  let cx = 0, cy = 0, cz = 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const v = at(i, j), id = j * nu + i;
    p.set(v, id * 3); q.set(v, id * 3); r.set(v, id * 3); pn[id] = pin(i, j) ? 1 : 0; cx += v[0]; cy += v[1]; cz += v[2];
  }
  const C = {k, nu, nv, n, p, q, r, pn, c: [cx / n, cy / n, cz / n], layer: o.layer ?? MAT.CANVAS, w: o.w ?? 1, damp: o.damp ?? .985, gnd: o.gnd ?? 1, id: CL.list.length,
    quad: new Uint8Array((nu - 1) * (nv - 1)).fill(1), R: 0, sd: o.sd ?? 0, live: 0, dirty: 1, torn: 0, ext: o.ext || null};
  /* links: along u, along v, and both diagonals of every quad; each knows the quads it borders (it goes when they all have) */
  const d = (a, b) => hypot(r[a * 3] - r[b * 3], r[a * 3 + 1] - r[b * 3 + 1], r[a * 3 + 2] - r[b * 3 + 2]), qi = (i, j) => i >= 0 && j >= 0 && i < nu - 1 && j < nv - 1 ? j * (nu - 1) + i : -1;
  const L = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * nu + i;
    if (i < nu - 1) L.push([a, a + 1, d(a, a + 1), qi(i, j), qi(i, j - 1)]);
    if (j < nv - 1) L.push([a, a + nu, d(a, a + nu), qi(i, j), qi(i - 1, j)]);
    if (i < nu - 1 && j < nv - 1) { L.push([a, a + nu + 1, d(a, a + nu + 1), qi(i, j), -1]); L.push([a + 1, a + nu, d(a + 1, a + nu), qi(i, j), -1]) }
  }
  /* (flat typed arrays: this loop runs thousands of times a frame) */
  C.nl = L.length; C.la = new Int32Array(L.map(l => l[0] * 3)); C.lb = new Int32Array(L.map(l => l[1] * 3)); C.lr = new Float32Array(L.map(l => l[2]));
  C.lq = new Int32Array(L.flatMap(l => [l[3], l[4]])); C.ld = new Uint8Array(L.length);
  for (let k2 = 0; k2 < n; k2++) C.R = max(C.R, hypot(r[k2 * 3] - C.c[0], r[k2 * 3 + 1] - C.c[1], r[k2 * 3 + 2] - C.c[2]));
  /* the ground under each particle, once (cloth never travels far) */
  C.gy = new Float32Array(n); for (let k2 = 0; k2 < n; k2++) C.gy[k2] = typeof terrainH == 'function' ? terrainH(r[k2 * 3], r[k2 * 3 + 2]) + .03 : -1e9;
  CL.list.push(C);
  return C;
}

/* ---------- where cloth is: made from the buildings and camps of the night ---------- */
function clPlace() {
  CL.list = []; CL.ver = BLD.ver;
  for (const B of BLD.list) {
    const P = B.P;
    /* the ranger station's flag at the top of its pole */
    if (P.flag) {
      const [x, z] = bW(B, P.flagAt[0], P.flagAt[2]), y = B.y + P.flagAt[1], a = B.yaw + PI / 2 + hsh(B.id, 1, 180) * 1.2;
      const d = [sin(a), cos(a)];
      clMake('flag', 10, 7, (i, j) => [x + d[0] * (.06 + i * .16), y - j * .15, z + d[1] * (.06 + i * .16)], (i, j) => i == 0, {layer: MAT.RED, w: 1.6, damp: .99, sd: .3});
    }
    /* washing on a line beside some cabins and trailers */
    if (P.line && hsh(B.id, 2, 181) < .8) {
      const [a0, a1] = P.line, A = bW(B, a0[0], a0[1]), Bp = bW(B, a1[0], a1[1]), y0 = B.y + P.lineY - .02, L = hypot(Bp[0] - A[0], Bp[1] - A[1]), dx = (Bp[0] - A[0]) / L, dz = (Bp[1] - A[1]) / L;
      const lineY = s => y0 - .12 * 4 * s * (1 - s);            /* the line sags in the middle */
      let s = .12 + hsh(B.id, 3, 182) * .08;
      const kinds = [[1.25, 1.05, MAT.WHITE], [.62, .72, MAT.RED], [1.0, .9, MAT.CANVAS], [.55, .6, MAT.WHITE], [.9, .8, MAT.TARP]];
      for (let k = 0; k < 4 && s < .9; k++) {
        const [w, h, lay] = kinds[floor(hsh(B.id, k, 183) * kinds.length)], wf = w / L;
        if (s + wf > .95) break;
        const nu = max(5, round(w / .14)), nv = max(5, round(h / .15)), s0 = s;
        clMake('wash', nu, nv, (i, j) => { const t = s0 + wf * i / (nu - 1); return [A[0] + dx * t * L, lineY(t) - j * h / (nv - 1), A[1] + dz * t * L] },
          (i, j) => j == 0 && (i == 0 || i == nu - 1 || i % 3 == 0), {layer: lay, w: 1.1, damp: .988, sd: hsh(B.id, k, 184)});
        s += wf + .06 + hsh(B.id, k, 185) * .1;
      }
    }
  }
  /* camps: the tent's canvas (the poles and pegs are the camp mesh) and, at some, a blue tarp over a log */
  for (const r of REGL) {
    if (r.t != 'camp' || !r.h) continue;
    const L = (u, y, w) => { const [x, z] = toW(r, u, w); return [x, r.h + y, z] }, nylon = hsh(r.i, r.j, 186) < .4;
    /* an A-frame: across the ridge from peg line to peg line, along it from end to end */
    const nu = 13, nv = 9, hw = 1.24, hl = 1.25, ry = 1.5;
    clMake('tent', nu, nv, (i, j) => { const s = i / (nu - 1) * 2 - 1; return L(s * hw, ry * (1 - abs(s)) + .02, -hl + 2 * hl * j / (nv - 1)) },
      (i, j) => i == (nu - 1) / 2 && (j == 0 || j == nv - 1 || j % 4 == 0) || (i == 0 || i == nu - 1) && j % 2 == 0, {layer: nylon ? MAT.ORANGE : MAT.CANVAS, w: .95, damp: .975, sd: .5});
    /* its back wall, closed, and the door at the front: two flaps hanging from the front edges of the slopes, one
       tied most of the way back, the other loose and swinging (the triangle between them is the way in) */
    const tri = (sd, t, s, z) => L(sd * hw * t * (1 - s), ry * (1 - t) + .02, z), lay = nylon ? MAT.ORANGE : MAT.CANVAS;
    clMake('tentb', 7, 6, (i, j) => tri(i < 3 ? -1 : 1, .1 + .9 * j / 5, i < 3 ? i / 3 : (6 - i) / 3, -hl), (i, j) => j == 5 || i == 0 || i == 6, {layer: lay, w: .6, damp: .97, sd: .2});
    for (const sd of [-1, 1]) {
      const open = sd < 0 ? .78 : .35;
      clMake('tentd', 4, 6, (i, j) => tri(sd, .1 + .9 * j / 5, i / 3 * (1 - open), hl + .01), (i, j) => i == 0 || j == 5 && i == 0, {layer: lay, w: 1.1, damp: .985, sd: sd * .3 + .5});
    }
    if (hsh(r.i, r.j, 187) < .55) {
      /* a tarp lean-to on two sticks, pegged down behind */
      const a = [-1.6, -2.9], nu2 = 9, nv2 = 8;
      clMake('tarp', nu2, nv2, (i, j) => { const s = i / (nu2 - 1), t = j / (nv2 - 1); return L(a[0] + s * 2.4, 1.35 * (1 - t) + .03, a[1] - t * 1.7) },
        (i, j) => (j == 0 && (i == 0 || i == nu2 - 1 || i == 4)) || (j == nv2 - 1 && (i == 0 || i == nu2 - 1)), {layer: MAT.TARP, w: .8, damp: .975, sd: .7,
        ext: {poles: [L(a[0], 0, a[1]), L(a[0] + 2.4, 0, a[1])], top: 1.35}});
    }
  }
}

/* ---------- simulation ---------- */
function clStep(C, dt, ents) {
  const {p, q, pn, n, gy} = C, g = 9.8 * dt * dt, dmp = C.damp;
  /* the wind on its face: a rough normal for the whole piece is enough at this size, per particle a little noise */
  const W = clWind(C.c[0], C.c[2], CL.t), f = .9 * C.w * dt * dt;
  for (let k = 0; k < n; k++) {
    if (pn[k]) continue;
    const o = k * 3, i = k % C.nu, flut = .55 + .45 * sin(CL.t * 6.3 - i * .75 + (k - i) / C.nu * .35 + C.sd * 9);   /* ripples run down the cloth with the wind */
    for (let a = 0; a < 3; a++) {
      const v = (p[o + a] - q[o + a]) * dmp;
      q[o + a] = p[o + a];
      p[o + a] += v;
    }
    p[o + 1] -= g;
    p[o] += W[0] * f * flut * 3; p[o + 2] += W[1] * f * flut * 3; p[o + 1] += (flut - .55) * f * 2;
  }
  /* links (a few passes), then what it touches */
  const it = Q === QUAL.low ? 2 : 3;
  for (let s = 0; s < it; s++) {
    const {la, lb, lr, ld, nl} = C, slack = C.k != 'flag';
    for (let li = 0; li < nl; li++) {
      if (ld[li]) continue;
      const a = la[li], b = lb[li], dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, rl = lr[li];
      if (slack && d < rl * .98) continue;                    /* cloth goes slack, it does not push back */
      const wa = pn[a / 3] ? 0 : 1, wb = pn[b / 3] ? 0 : 1, sw = wa + wb; if (!sw) continue;
      const e = (d - rl) / d / sw;
      p[a] += dx * e * wa; p[a + 1] += dy * e * wa; p[a + 2] += dz * e * wa;
      p[b] -= dx * e * wb; p[b + 1] -= dy * e * wb; p[b + 2] -= dz * e * wb;
    }
    for (let k = 0; k < n; k++) if (!pn[k] && p[k * 3 + 1] < gy[k]) { p[k * 3 + 1] = gy[k]; q[k * 3] = p[k * 3]; q[k * 3 + 2] = p[k * 3 + 2] }
  }
  /* bodies push it aside; the creature tears what it shoulders through */
  for (const e of ents) {
    const mon = e.mon, rad = mon ? .85 : .38, top = e.pos[1] + (mon ? (e.crouch ? 2.4 : 3) : e.prone ? .5 : e.crouch ? 1.2 : 1.75);
    if (abs(e.pos[0] - C.c[0]) > C.R + rad || abs(e.pos[2] - C.c[2]) > C.R + rad) continue;
    let deep = 0, at = null;
    for (let k = 0; k < n; k++) {
      if (pn[k]) continue;
      const o = k * 3; if (p[o + 1] < e.pos[1] - .1 || p[o + 1] > top) continue;
      const dx = p[o] - e.pos[0], dz = p[o + 2] - e.pos[2], d = hypot(dx, dz);
      if (d < rad && d > 1e-4) { const s = rad / d; p[o] = e.pos[0] + dx * s; p[o + 2] = e.pos[2] + dz * s; if (rad - d > deep) { deep = rad - d; at = [p[o], p[o + 1], p[o + 2]] } }
    }
    if (mon && deep > .3 && hypot(e.vel[0], e.vel[2]) > 2.2 && G.t - (C.tt || -9) > .5) { C.tt = G.t; clTear(C, at, .32) }
  }
  C.dirty = 1;
}
/* tear the cloth round point c (radius r): the quads there go, links with no quad left go, pins there let go */
function clTear(C, c, r) {
  const {p, nu, nv} = C; let any = 0;
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
    const a = (j * nu + i) * 3, b = ((j + 1) * nu + i + 1) * 3, mx = (p[a] + p[b]) / 2, my = (p[a + 1] + p[b + 1]) / 2, mz = (p[a + 2] + p[b + 2]) / 2;
    if (C.quad[j * (nu - 1) + i] && hypot(mx - c[0], my - c[1], mz - c[2]) < r) { C.quad[j * (nu - 1) + i] = 0; any = 1 }
  }
  if (!any) return false;
  for (let li = 0; li < C.nl; li++) { const q1 = C.lq[li * 2], q2 = C.lq[li * 2 + 1]; if (!(q1 >= 0 && C.quad[q1]) && !(q2 >= 0 && C.quad[q2])) C.ld[li] = 1 }
  for (let k = 0; k < C.n; k++) if (C.pn[k] && hypot(p[k * 3] - c[0], p[k * 3 + 1] - c[1], p[k * 3 + 2] - c[2]) < r + .25) C.pn[k] = 0;
  C.torn++; C.idx = null;
  if (typeof part == 'function') for (let i = 0; i < 10; i++) part({p: madd(c, [random() - .5, random() - .5, random() - .5], .3), v: [(random() - .5) * 2, random() * 1.5, (random() - .5) * 2], g: 2, life: .8 + random(), s: .02 + random() * .03, t: 4, c: [.3, .28, .24, 1], gr: .01});
  if (typeof sfx == 'function') sfx('rip', c, 1);
  return true;
}
/* the creature's claws: tear any cloth in front of it (43b bldStrike, when the blow had nothing else to land on) */
function clSlash(m) {
  const f = dirOf(m.yaw), F = [m.pos[0] + f[0] * 1.3, m.pos[1] + 1.4, m.pos[2] + f[2] * 1.3];
  for (const C of CL.list) {
    if (hypot(C.c[0] - F[0], C.c[2] - F[2]) > C.R + 1.2) continue;
    let b = null, bd = 1.2;
    for (let k = 0; k < C.n; k++) { const d = hypot(C.p[k * 3] - F[0], (C.p[k * 3 + 1] - F[1]) * .6, C.p[k * 3 + 2] - F[2]); if (d < bd) { bd = d; b = k } }
    if (b != null) { emit('bd', {k: 'cl', c: C.id, p: [C.p[b * 3], C.p[b * 3 + 1], C.p[b * 3 + 2]].map(v => +v.toFixed(2))}); return true }
  }
  return false;
}
/* every frame (43b bldFx): the pieces near the camera, at a fixed rate */
function clothTick(dt) {
  if (CL.ver !== BLD.ver) clPlace();
  if (!CL.list.length) return;
  const low = Q === QUAL.low, h = low ? 1 / 30 : 1 / 60, cam = CL.cam || (G.me ? G.me.pos : null);
  CL.acc = min(CL.acc + dt, h * 3);
  const R = low ? 20 : 40, ents = G.ents.filter(e => e.state != 'dead' || e.mon);
  while (CL.acc >= h) {
    CL.acc -= h; CL.t += h;
    for (const C of CL.list) {
      const near = !cam || hypot(C.c[0] - cam[0], C.c[2] - cam[2]) < R + C.R;
      /* far away: keep the last shape (and settle a new piece once so it does not hang stiff) */
      if (!near && C.live > 90) continue;
      C.live++;
      clStep(C, h, ents);
    }
  }
}
