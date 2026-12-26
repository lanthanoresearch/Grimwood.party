/* ===== Bridges: every one made for its own gap =====
   A span is laid from bank to bank where a trail or the road meets a river or a creek, and in the long stretches of a
   river with no other way over. It is made once the land is shaped (spansBuild, from 22-props buildProps), from the
   same seed on every page:
     kind   'plank' (a footbridge with rails) | 'log' (three trunks side by side) | 'rope' | 'stone' (an arch by the
            houses) | 'road' (timber, carries the road)
     brk    0, or how it is broken: 'gaps' (boards missing) | 'lean' (one side has gone down into the water) | 'norail' |
            'washed' (the middle is gone: a jump with a run-up) | 'posts' (only the posts are left)
   The deck is a row of slots S.p long: S.y the height of each, S.b its state (0 sound, 1 gone, 2 rotten, 3 cracked), so
   a hole, a slope, a sag and an arch are all the same thing to walk on. Its frame: u across, w along, from -S.hl to S.hl.
   What can stand on it, bump into it or look past it asks spanSurf / spanCollide / spanHit (22-props calls them), so
   people, the creature, items, bodies and the camera all meet the same bridge.
   What changes during a night (a board, a rail, the whole middle) goes through spanDo (host) and spanEv (every page):
   see 88-crossings for the rules, the sounds and the falling pieces. */

let SPANS = [], SGRID = new Map(), SPDEB = [];
const SPK = {
  plank: { hw: .75, p: .215, th: .3, clr: .5, rh: .95, rp: 1.7, hp: 100, bw: .2 },
  log:   { hw: .62, p: .3, th: .36, clr: .5, rh: 0, rp: 1.7, hp: 170 },
  rope:  { hw: .5, p: .25, th: .12, clr: 1.05, rh: .95, rp: 1.4, hp: 70 },
  stone: { hw: 1.05, p: .3, th: .45, clr: .55, rh: .55, rp: 1.2, hp: 1e9 },
  road:  { hw: 2.35, p: .27, th: .5, clr: .8, rh: .95, rp: 2.1, hp: 420 },
};
const SP_BEAM = .5;   /* where the two beams under a footbridge run, either side of the middle */
const spK = (x, z) => floor(x / 16) * 65536 + floor(z / 16);
const spansAt = (x, z) => SGRID.get(spK(x, z)) || [];
const spW = (S, u, w) => [S.x + u * S.c + w * S.s, S.z - u * S.s + w * S.c];
const spSlot = (S, w) => clamp(floor((w + S.hl) / S.p), 0, S.n - 1);
/* the deck height at w (between the middles of its slots) */
function spY(S, w) {
  const t = clamp((w + S.hl) / S.p - .5, 0, S.n - 1), i = min(S.n - 2, floor(t));
  return lerp(S.y[i], S.y[i + 1], t - i);
}
/* how far it lies over to the side near its ends, where the bank does (rise per metre of u) */
const spRoll = (S, w) => { const t = clamp((w + S.hl) / (2 * S.hl)); return S.ro[0] * (1 - smooth(0, .45, t)) + S.ro[1] * smooth(.55, 1, t) };
/* how far it gives under whoever is on it: the whole span dips, and a rope bridge sinks most where the weight is
   (88-crossings works out S.dy, S.ld on each page) */
function spDip(S, w) {
  if (!S.act) return 0;
  let d = S.dy * sin(PI * clamp((w + S.hl) / (2 * S.hl)));
  if (S.k == 'rope') for (const l of S.ld) d -= l[1] * (w < l[0] ? (w + S.hl) / (l[0] + S.hl) : (S.hl - w) / (S.hl - l[0]));
  return d;
}

/* ---------- laying one ---------- */
/* from the middle of the water outward to where each bank stands well above it; the deck runs straight (or sags, or
   arches) between them, its ends flush with the ground */
function spanFit(k, x, z, yaw, L, W, o = {}) {
  const T = SPK[k], S = { k, x, z, yaw, c: cos(yaw), s: sin(yaw), L, hw: T.hw, p: T.p, th: T.th, rh: T.rh, rp: T.rp, hp: T.hp, brk: 0, rot: 0, dy: 0, vy: 0, ld: [], ...o };
  const g = (u, w) => { const q = spW(S, u, w); return terrainH(q[0], q[1]) }, U = S.hw * .8;
  const end = sg => {
    /* well above the water, on ground that is no wall: the best place, not too far back. Where the bank slopes across the
       way, the end of the deck lies over with it (roll), up to about 7 degrees */
    let best = null, bs = 1e9, h1 = g(0, sg * (W + .5));
    for (let d = W + .5; d < W + 11; d += .5) {
      const a = g(-U, sg * d), h = h1, b = g(U, sg * d); h1 = g(0, sg * (d + .5));
      const ro = clamp((b - a) / (2 * U), -.12, .12), cr = max(abs(a + U * ro - h), abs(b - U * ro - h)), sl = abs(h1 - h);
      const sc = max(0, L + T.clr - h) * 3 + max(0, cr - .02) * 16 + max(0, sl - .22) * 3 + d * .1;
      if (sc < bs) { bs = sc; best = [d, h, cr, ro] }
    }
    return best;
  };
  const A = end(-1), B = end(1);
  S.bad = max(A[2], B[2], L + T.clr * .6 - A[1], L + T.clr * .6 - B[1]);
  if (o.try) return S; if (min(A[1], B[1]) < L + .2) return null;
  const mid = (B[0] - A[0]) / 2, hl = (A[0] + B[0]) / 2;
  S.x += S.s * mid; S.z += S.c * mid; S.n = max(6, round(2 * hl / S.p)); S.hl = S.n * S.p / 2;
  S.wm = -mid;                              /* the middle of the water */
  const wr = w => (g(U, w) - g(-U, w)) / (2 * U); S.ro = [clamp(wr(-S.hl), -.12, .12), clamp(wr(S.hl), -.12, .12)];
  const top = w => { const q = spRoll(S, w) * U; return max(g(-U, w) + q, g(0, w), g(U, w) - q) };
  const n = S.n, y = S.y = new Float32Array(n), ya = g(0, -S.hl), yb = g(0, S.hl);
  S.dip = k == 'rope' ? min(1, .045 * 2 * S.hl) : 0; S.rise = k == 'stone' ? .35 + .05 * S.hl : k == 'road' ? .12 : 0;
  /* a rope bridge hangs, and never into the water */
  if (S.dip) S.dip = min(S.dip, max(.15, (ya + yb) / 2 - L - .75));
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, w = -S.hl + (i + .5) * S.p; y[i] = max(lerp(ya, yb, t) + (S.rise - S.dip) * 4 * t * (1 - t) + .02, i && i < n - 1 ? top(w) + .045 : -99, i > 1 && i < n - 2 ? (waterAt(...spW(S, 0, w)) ?? -99) + .32 : -99) }
  /* no steps where the bank pokes up under it: the boards rise to it gently */
  const q = i => S.p * (i < 3 || i > n - 4 ? .7 : .34); for (let i = 1; i < n; i++) y[i] = max(y[i], y[i - 1] - q(i)); for (let i = n - 2; i >= 0; i--) y[i] = max(y[i], y[i + 1] - q(i));
  y[0] = min(y[0], ya + clamp(top(S.p / 2 - S.hl) - ya, .02, .045)); y[n - 1] = min(y[n - 1], yb + clamp(top(S.hl - S.p / 2) - yb, .02, .045));  S.y0 = min(y[0], y[n - 1]);
  S.b = new Uint8Array(n); S.gw = new Float32Array(n); S.bm = new Uint8Array(n).fill(k == 'plank' ? 1 : 0);
  S.nr = max(1, floor((2 * S.hl - 1) / S.rp)); S.rs = (2 * S.hl - 1) / S.nr;
  S.ra = [new Uint8Array(S.nr).fill(S.rh ? 1 : 0), new Uint8Array(S.nr).fill(S.rh ? 1 : 0)];
  return S;
}
/* which slots are holes a foot cannot span */
function spGaps(S) {
  for (let i = 0; i < S.n;) { if (S.b[i] != 1) { S.gw[i++] = 0; continue } let j = i; while (j < S.n && S.b[j] == 1) j++; const w = (j - i) * S.p; for (; i < j; i++) S.gw[i] = w }
  S.hole = 0; for (let i = 0; i < S.n; i++) S.hole = max(S.hole, S.gw[i]);
}
const spSolid = (S, i) => S.gw[i] < .5;

/* broken long ago: what is missing, what is rotten, where the rails still stand */
function spanBreak(S, how, R) {
  const n = S.n, m = clamp(spSlot(S, S.wm), 3, n - 4); S.brk = how; S.rot = max(S.rot, .5 + .3 * R());
  const gone = (a, b) => { for (let i = max(0, a); i <= min(n - 1, b); i++) { S.b[i] = 1; S.bm[i] = how == 'gaps' ? S.bm[i] : 0 } };
  const rails = f => { for (const q of S.ra) for (let i = 0; i < q.length; i++) if (q[i] && !f(i, (i + .5) / q.length)) q[i] = 0 };
  const rotten = f => { for (let i = 1; i < n - 1; i++) if (!S.b[i] && R() < f) S.b[i] = 2 };
  if (how == 'gaps') {
    /* one hole to step or jump over, and a few single boards gone */
    const w = max(3, round(.75 / S.p)), a = clamp(m + round((R() - .5) * n * .3), 3, n - 4 - w); gone(a, a + w - 1);
    for (let k = 0; k < 3; k++) { const i = 2 + floor(R() * (n - 4)); if (i < a - 3 || i > a + w + 2) { if (S.b[i - 1] != 1 && S.b[i + 1] != 1) S.b[i] = 1 } }
    rotten(.3); rails(() => R() > .3);
  } else if (how == 'norail') { rotten(.16); const s = R() < .5 ? 0 : 1; S.ra[s].fill(0); S.ra[1 - s].forEach((_, i, q) => { if (R() < .55) q[i] = 0 }) }
  else if (how == 'washed') { const h = max(1, round(1.05 / S.p)); gone(m - h, m + h - 1); rotten(.2); rails((i, t) => abs(t - (m + .5) / n) > .22 && R() > .35) }
  else if (how == 'lean') {
    /* the far part came off its bank: from the middle it slopes down into the water and stops short of the other side */
    const a = max(3, m - round(.6 / S.p)), W = min(n - 3, m + round(min(3, S.hl * .55) / S.p)), y1 = max(S.L - .22, spBed(S, W) + .1), y0 = S.y[a];
    for (let i = a; i <= W; i++) S.y[i] = lerp(y0, y1, smooth(0, 1, (i - a) / (W - a)) * .35 + (i - a) / (W - a) * .65);
    gone(W + 1, n - 1); for (let i = n - 1; i > n - 1 - round(.7 / S.p) && i > W + 2; i--) S.b[i] = 0;
    rotten(.25); rails((i, t) => t < a / n - .05 && R() > .2); S.lean = [a, W];
  } else { gone(3, n - 4); rails(() => 0) }
  spGaps(S);
}
const spBed = (S, i) => { const q = spW(S, 0, -S.hl + (i + .5) * S.p); return terrainH(q[0], q[1]) };

/* the best of a few ways to lay one here: a little up or down the river, a little turned, where its banks lie level */
function spanBest(k, x, z, yaw, L, W, o, move = 1) {
  let S = null, b = null; const dx = cos(yaw), dz = -sin(yaw), at = (q, o) => spanFit(k, x + dx * q[0], z + dz * q[0], yaw + q[1], L, W / cos(q[1]), o);
  for (const a of move ? [0, 2, -2, 4, -4, 7, -7] : [0]) for (const t of [0, .14, -.14, .28, -.28]) { if (S && S.bad < .05) break; const q = at([a, t], { try: 1 }); if (!S || q.bad < S.bad - .01) { S = q; b = [a, t] } }
  S = at(b, o);
  return S;
}

/* an end that would lie in water (a creek that joins just there) */
const spWet = S => [-1, 1].some(s => waterAt(...spW(S, 0, s * (S.hl + .2))) != null);

/* put it in the world */
function spanAdd(S) {
  /* the end meets the ground across its width too: on a bank that slopes across, the roll leaves the downhill edge higher than the middle */
  for (const e of [0, S.n - 1]) { const sg = e ? 1 : -1, w = sg * (S.hl + .03), g = (u, ww) => { const q = spW(S, u, ww); return terrainH(q[0], q[1]) }; let hi = -1e9, lo = 1e9;
    for (const u of [-.3, 0, .3]) { const gap = S.y[e] + u * S.hw * spRoll(S, w) - g(u * S.hw, w); hi = max(hi, gap); lo = min(lo, gap) }
    const over = hi - .045; if (over > 0) S.y[e] -= min(over, max(0, lo + .012)) }
  S.y0 = min(S.y[0], S.y[S.n - 1]);
  S.id = SPANS.length; SPANS.push(S); spGaps(S); S.b0 = S.b.slice(); S.r0 = S.ra.map(q => q.slice()); S.hp0 = S.hp; S.y00 = S.y.slice(); S.f = 0;
  const r = S.hl + S.hw + 1.5;
  for (let i = floor((S.x - r) / 16); i <= floor((S.x + r) / 16); i++) for (let j = floor((S.z - r) / 16); j <= floor((S.z + r) / 16); j++) { const k = i * 65536 + j; let a = SGRID.get(k); if (!a) SGRID.set(k, a = []); a.push(S) }
  return S;
}
/* is (x, z) on or within m of a bridge? (loose rocks and logs keep off: 20-world) */
const spNear = (x, z, m) => SPANS.some(S => { const [u, w] = pL(S, x, z); return abs(u) < S.hw + m && abs(w) < S.hl + m + 1 });
/* the ends of a span on the ground, a little way on from the deck: [[x, y, z], [x, y, z]] */
const spEnds = (S, o = 0) => [-1, 1].map(sg => { const w = sg * (S.hl + o), q = spW(S, 0, w); return [q[0], sg < 0 ? S.y[0] : S.y[S.n - 1], q[1]] });
/* can someone on foot get over it without a jump he may miss? */
const spOpen = S => S.brk != 'posts' && S.brk != 'lean' && S.brk != 'washed' && !S.f && S.hole < 1;

/* every bridge of the night. taken: what 22-props must keep clear of */
function spansBuild(R, sites, taken) {
  spansFree(); SPANS = []; SGRID = new Map(); SPDEB = [];
  const q = rng((SEED * 7919 + 101) >>> 0), home = (x, z) => sites.some(s => (s.t == 'barn' || s.t == 'cabin' || s.t == 'house') && hypot(s.x - x, s.z - z) < 260);
  const HOW = ['gaps', 'lean', 'norail', 'washed', 'posts']; let hk = floor(q() * 5), nk = floor(q() * 3);
  const put = S => { spanAdd(S); taken.push([S.x, S.z, S.hl + 1.5]); return S };
  const turn = (na, dir) => { const d = wrapA(dir - na), e = wrapA(dir + PI - na), a = abs(d) < abs(e) ? d : e; return na + clamp(a, -.42, .42) };
  for (const c of RCROSS) {
    if (c.t != 'bridge') continue;
    const Rv = c.R, i = min(Rv.n - 2, floor(c.s / RSTEP)), na = atan2(-Rv.TZ[i], Rv.TX[i]), L = Rv.L[i], W = max(Rv.WL[i], Rv.WR[i]);
    const yaw = c.k == 'none' ? na : turn(na, c.dir), W2 = W / cos(wrapA(yaw - na));
    let k = c.k == 'road' ? 'road' : W > 6 ? 'rope' : home(c.x, c.z) && W < 4.6 && !c.brk ? 'stone' : ['plank', 'rope', 'log'][nk++ % 3];
    if (k == 'log' && W > 5) k = 'plank';
    const o = { cr: c, R: Rv, ri: i }, mv = c.k == 'road' ? 0 : 1;
    let S = spanBest(k, c.x, c.z, yaw, L, W2, o, mv); if (S && S.bad > .06 && k != 'road' && k != 'plank') { const q = spanBest('plank', c.x, c.z, yaw, L, W2, o, mv); if (q && q.bad < S.bad) S = q }
    if (!S) { c.t = 'none'; continue }
    if (c.brk) {
      let h = HOW[hk++ % 5]; if (S.k == 'log' && (h == 'gaps' || h == 'posts')) h = 'washed'; if (S.k == 'rope' && h == 'lean') h = 'gaps'; if (S.k == 'rope' && h == 'norail') h = 'posts';
      spanBreak(S, h, q);
    } else { S.rot = S.k == 'stone' || S.k == 'road' ? 0 : q() * .8; if (S.rot > .5) for (let i = 2; i < S.n - 2; i++) if (S.k != 'log' && q() < (S.rot - .4) * .35) S.b[i] = 2 }
    put(S);
  }
  /* a trail over a creek: a short one (a creek can be waded, so a broken one bars nobody's way) */
  let nc = floor(q() * 4);
  for (const T of TRAILS.concat(ROAD ? [{ pts: ROAD.pts, w: ROAD.w, road: 1 }] : [])) for (const C of CREEKS) for (let i = 0; i < T.pts.length - 1; i++) {
    const a = T.pts[i], b = T.pts[i + 1], h = spCrossAt(a, b, C.pts); if (!h) continue;
    const [x, z, j, t] = h; if (SPANS.some(p => hypot(p.x - x, p.z - z) < 14) || RIVERS.length && waterInfo(x, z) && waterInfo(x, z).kind == 'river') continue;
    const A = C.pts[j], B = C.pts[j + 1], sg = C.segs[j]; if (!sg) continue;
    const na = atan2(B[0] - A[0], B[1] - A[1]) + PI / 2, W = lerp(sg.wa, sg.wb, t), L = lerp(sg.la, sg.lb, t), dir = atan2(b[0] - a[0], b[1] - a[1]);
    const yaw = turn(na, dir), nr = nc++;
    let k = T.road ? 'road' : home(x, z) && nr % 2 ? 'stone' : nr % 2 ? 'log' : 'plank';
    const lay = k => spanBest(k, x, z, yaw, L, W / cos(wrapA(yaw - na)), { creek: 1, small: 1 }, T.road ? 0 : 1); let S = lay(k);
    if (S && S.bad > .06 && !T.road && k != 'plank') { const q = lay('plank'); if (q && q.bad < S.bad) { S = q; k = 'plank' } }
    if (!S || S.bad > (T.road ? .13 : .065) || spWet(S)) continue;   /* (banks no deck lies well on: the way goes through the water, which is shallow) */
    if (!T.road && nr % 3 == 1) { let h = HOW[hk++ % 5]; if (k == 'log' && (h == 'gaps' || h == 'posts')) h = 'norail'; if (k == 'stone') h = 'norail'; spanBreak(S, h, q) } else S.rot = k == 'stone' || k == 'road' ? 0 : q() * .7;
    put(S);
  }
  gullyWays(put, HOW, q);   /* and over the dry gullies on its way (21b) */
  /* no boulder of the river's sticks up through a deck */
  for (const S of SPANS) { const hit = q => { const d = pL(S, q.x, q.z), r = max(q.k[0], q.k[2]) + .15; return abs(d[1]) < S.hl + r + .4 && abs(d[0]) < S.hw + r && q.y + q.k[1] > S.y0 - .45 };
    if (RROCKS.some(hit)) { RROCKS = RROCKS.filter(q => !hit(q)); for (const c of RCHUNK.values()) c.rocks = c.rocks.filter(q => !hit(q)); for (const c of WGRID.values()) c.rk = c.rk.filter(q => !hit(q)) } }
  /* the path to each end */
  for (const S of SPANS) {
    S.path = []; const P = S.cr && S.cr.k == 'road' || S.k == 'road' ? null : S.cr && S.cr.k == 'none' ? 0 : TRAILS;
    for (const e of spEnds(S, .4)) {
      const o = norm([e[0] - S.x, 0, e[2] - S.z]), far = [e[0] + o[0] * 5, e[2] + o[2] * 5]; let to = far;
      if (P) { let bd = 14; for (const T of P) for (const p of T.pts) { const d = hypot(p[0] - far[0], p[1] - far[1]); if (d < bd && (p[0] - e[0]) * o[0] + (p[1] - e[2]) * o[2] > 1) { bd = d; to = p } } }
      if (P !== null) S.path.push([[S.x + o[0] * (S.hl - 2), S.z + o[2] * (S.hl - 2)], [e[0], e[2]], to]);
    }
  }
  natBuild();
}
/* where the piece a-b of a trail crosses a polyline: [x, z, segment, t] or null */
function spCrossAt(a, b, P) {
  for (let j = 0; j < P.length - 1; j++) {
    const c = P[j], d = P[j + 1], rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], k = rx * sz - rz * sx; if (abs(k) < 1e-6) continue;
    const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / k, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / k;
    if (t >= 0 && t < 1 && u >= 0 && u < 1) return [a[0] + rx * t, a[1] + rz * t, j, u];
  }
  return null;
}

/* ---------- what bodies, items and lines of sight meet ---------- */
/* the deck under (x, z) for someone at height y, if it is higher than h; the kind of footing in spanSurf.kind */
function spanSurf(x, z, y, h) {
  spanSurf.kind = null; spanSurf.S = null;
  for (const S of spansAt(x, z)) {
    const X = x - S.x, Z = z - S.z, w = X * S.s + Z * S.c; if (w < -S.hl || w > S.hl) continue;
    const u = X * S.c - Z * S.s, au = abs(u); if (au > S.hw) continue;
    const i = spSlot(S, w); let t = spY(S, w) + u * spRoll(S, w), k = S.k == 'stone' ? 'stone' : 'plank';
    if (!spSolid(S, i)) { if (S.bm[i] && abs(au - SP_BEAM) < .12) { t -= .06; k = 'wood' } else continue }
    if (S.act) t += spDip(S, w);
    if (y > t - .7 && t > h) { h = t; spanSurf.kind = k; spanSurf.S = S }
  }
  return h;
}
/* how far down the underside of the deck is at w (the arch of a stone one) */
function spUnder(S, w) {
  if (S.k != 'stone') return S.th;
  const a = S.arch || (S.arch = spArch(S)), q = (w - a.w) / a.a; if (abs(q) >= 1) return 9;
  return spY(S, w) - (a.y + (a.top - a.y) * sqrt(1 - q * q));
}
const spArch = S => { const a = min(S.hl - .9, S.hl * .72); return { w: S.wm * .6, a, y: S.L - .3, top: spY(S, S.wm * .6) - .42 } };
/* bodies: rails and parapets hold you in, and there is no walking in under a deck lower than your head.
   (spBody: how tall whoever is moving is now, set by 88-crossings as it moves; the parts of a ragdoll come with a small radius) */
let spBody = 1.7;
function spanCollide(p, rad, n) {
  let hit = 0;
  for (const S of spansAt(p[0], p[2])) {
    const X = p[0] - S.x, Z = p[2] - S.z; let w = X * S.s + Z * S.c, u = X * S.c - Z * S.s; const r = min(rad, .3), u0 = u, w0 = w;
    if (abs(w) > S.hl + r || abs(u) > S.hw + r + .1) continue;
    const i = spSlot(S, w), t = spY(S, w) + u * spRoll(S, w), f = p[1] - t;
    if (S.rh && rad > .2 && rad < .5 && f > -.45 && f < S.rh * .55 && abs(u) < S.hw + .25 && spRail(S, u, w)) { const m = S.hw - (S.k == 'stone' ? .22 : .06) - r * .7; if (abs(u) > m) u = u < 0 ? -m : m }
    else if (f < -.62 && spSolid(S, i)) {
      const H = rad < .2 ? .25 : rad > .5 ? 2.3 : spBody, low = t - spUnder(S, w);
      if (low - p[1] < H && p[1] > S.L - 3.5) {
        const to = w < S.wm ? .12 : -.12, better = spY(S, w + to) - spUnder(S, w + to) - p[1] > low - p[1] + .002;
        if (abs(u) > S.hw - .35 || !better) { const m = S.hw + r; u = u < 0 ? -m : m } else w += to;
      }
    }
    if (u != u0 || w != w0) { const q = spW(S, u, w), dx = q[0] - p[0], dz = q[1] - p[2], d = hypot(dx, dz); if (d > 1e-4 && n) { n.n = [dx / d, dz / d]; n.thin = 1 } p[0] = q[0]; p[2] = q[1]; hit = 1 }
  }
  return hit;
}
/* is there a rail beside (u, w)? (none for the first half metre at either end) */
function spRail(S, u, w) { const k = floor((w + S.hl - .5) / S.rs); return k >= 0 && k < S.nr && S.ra[u < 0 ? 0 : 1][k] }
/* the camera, sight and aim: the deck itself (feet: whoever asks could step up onto it) */
function spanHit(p, rad, feet) {
  for (const S of spansAt(p[0], p[2])) {
    const X = p[0] - S.x, Z = p[2] - S.z, w = X * S.s + Z * S.c, u = X * S.c - Z * S.s; if (abs(w) > S.hl || abs(u) > S.hw + rad) continue;
    const t = spY(S, w) + u * spRoll(S, w), i = spSlot(S, w), y = p[1] - t;
    if (S.k == 'stone' && abs(abs(u) - S.hw + .11) < .11 + rad && y > 0 && y < S.rh + rad && feet == null && spRail(S, u, w)) return true;
    if (!spSolid(S, i) || feet != null && t - feet < .62) continue;
    if (y < rad && y > -spUnder(S, w) - rad) return true;
  }
  return false;
}

/* ---------- the look: meshes ---------- */
/* a sawn board across the way, L long (x), w deep (z), t thick: worn in the middle, never quite straight; jag: broken
   off at that end (1: the +x end), in splinters */
function spBoard(m, L, w, t, layer, seed, o = {}) {
  const R = rng(seed), N = 6, st = o.jag ? 5 : 1, k = floor(R() * 6), v0 = R(), tw = (R() - .5) * .05, bow = (R() - .5) * .012, us = .3;
  const cut = [...Array(st)].map(() => o.jag ? .35 + .65 * R() : 1), c1 = .994 + .012 * R(), c0 = .985 + .02 * R();
  for (let s = 0; s < st; s++) {
    const z0 = -w / 2 + w * s / st, z1 = -w / 2 + w * (s + 1) / st, x1 = L / 2 - (o.jag ? (1 - cut[s]) * L * .45 : 0), x0 = -L / 2;
    const P = [];
    for (let i = 0; i <= N; i++) {
      const q = i / N, x = lerp(x0 * c0, x1 * c1, q), wear = -.006 * exp(-x * x * 6), yy = bow * (1 - (2 * q - 1) ** 2) + wear, e = .004 * sin(i * 2.1 + seed), th = o.jag && i == N ? t * .25 : t / 2;
      P.push([z0 + (s ? 0 : e), z1 + (s == st - 1 ? e * .7 : 0)].flatMap(z => [[x, yy + th + tw * z, z], [x, yy - th + tw * z, z]]));   /* z0 top, z0 bottom, z1 top, z1 bottom */
    }
    const U = z => (k + .06 + .88 * (z + w / 2) / w) / 6, V = x => (x + L) * us + v0;
    const face = (a, b, nr, uz) => { for (let i = 0; i < N; i++) { const q = [P[i][a], P[i + 1][a], P[i + 1][b], P[i][b]], j = m.n; q.forEach((p, h) => m.vt(p, nr, uz != null ? U(uz) + (h > 1 ? .012 : 0) : U(p[2]), V(p[0]), nr[1] < -.5 ? .45 : 1, 0, layer)); const A = sub(q[1], q[0]), B = sub(q[2], q[0]), f = dot(cross(A, B), nr) > 0; f ? m.i.push(j, j + 1, j + 2, j, j + 2, j + 3) : m.i.push(j, j + 2, j + 1, j, j + 3, j + 2) } };
    face(0, 2, [0, 1, 0]); face(1, 3, [0, -1, 0]); if (!s) face(0, 1, [0, 0, -1], z0); if (s == st - 1) face(2, 3, [0, 0, 1], z1 - .01);
    for (const e of [0, N]) { const [a, b, c, d] = P[e], j = m.n, nx = e ? 1 : -1; [a, b, d, c].forEach((p, h) => m.vt(p, [nx, 0, 0], .1 + p[2] * 2, .3 + h * .02, .8, 0, L_RAW)); nx > 0 ? m.i.push(j, j + 2, j + 1, j, j + 3, j + 2) : m.i.push(j, j + 1, j + 2, j, j + 2, j + 3) }
  }
  if (!o.bare) for (const x of o.jag ? [-SP_BEAM / .8] : [-SP_BEAM / .8, SP_BEAM / .8]) for (const z of [-.05, .05]) box(m, [x + .01 * R(), t / 2 + .001, z], [.007, .003, .007], I3, 26);
}
const L_RAW = 16;
/* a split trunk is the forest's own log mesh; the rest are here, one unit each, scaled into place */
function spanMeshes() {
  const M = (k, f) => { if (WIN.q) { WIN.q.push([k, f]); return }/* winter makes its own later (30b) */ const m = new Mesh(); f(m); MS[k] = m.build() };
  for (let i = 0; i < 4; i++) M('sp_b' + i, m => spBoard(m, 1.6, .2, .046, i == 3 ? L.DEAD : L.PLANK, 300 + i));
  for (let i = 0; i < 2; i++) M('sp_r' + i, m => { spBoard(m, 1.6, .185, .04, L.DEAD, 320 + i, { bare: 1 }); const R = rng(330 + i);
    /* what grows on a board nobody has walked on for years, and what has crumbled off it */
    for (let k = 0; k < 5; k++) { const x = (R() - .5) * 1.4, z = (R() - .5) * .12; const [v, f] = icosphere(1), b = m.n, s = .05 + .06 * R(), g = p => 1 + .55 * (n2(p[0] * 2.3 + k * 9 + i, p[2] * 2.3) - .5) * 2; v.forEach(p => m.vt([x + p[0] * s * 1.7 * g(p), .016 + p[1] * .014, clamp(z + p[2] * s * g(p), -.09, .09)], norm([p[0] * .4, p[1] + .3, p[2] * .4]), x + p[0] * .1, z + p[2] * .1, .9, 0, L.MOSS)); f.forEach(t => m.i.push(t[0] + b, t[1] + b, t[2] + b)) }
    box(m, [(R() - .5) * .9, .019, .08], [.06 + .06 * R(), .004, .016], I3, 22) });
  M('sp_c', m => { /* cracked through: two halves that sag to the break */
    const a = new Mesh(); spBoard(a, .86, .2, .044, L.DEAD, 341, { jag: 1, bare: 1 });
    for (const s of [-1, 1]) { const b = m.n; for (let i = 0; i < a.n; i++) { const o = i * 12, x = a.v[o] - .4, y = a.v[o + 1] - .07 * smooth(-.8, 0, x), n = [a.v[o + 3] * -s, a.v[o + 4], a.v[o + 5] * -s]; m.vt([x * -s, y, a.v[o + 2] * -s], n, a.v[o + 6], a.v[o + 7], a.v[o + 8], 0, a.v[o + 10]) } for (const t of a.i) m.i.push(t + b) } });
  for (let i = 0; i < 2; i++) M('sp_s' + i, m => spBoard(m, .5, .19, .044, i ? L.DEAD : L.PLANK, 350 + i, { jag: 1, bare: 1 }));
  M('sp_w', m => spBoard(m, 4.9, .25, .07, L.PLANK, 360, {}));
  M('sp_w1', m => spBoard(m, 4.9, .25, .07, L.DEAD, 361, {}));
  M('sp_p', m => pole(m, [0, 0, 0], [0, 1, 0], .055, L.DEAD, 370, { n: 5, sides: 8 }));
  M('sp_ps', m => { pole(m, [0, 0, 0], [0, .86, 0], .055, L.DEAD, 371, { n: 4, sides: 8, cap: L.DEAD }); const R = rng(8); for (let k = 0; k < 5; k++) { const a = k * 1.26; m.tube([[cos(a) * .03, .83, sin(a) * .03], [cos(a) * .035, .9 + R() * .12, sin(a) * .035]], [.02, .003], 4, L.DEAD, { ur: 1 }) } });
  M('sp_h', m => pole(m, [0, 0, -.5], [0, 0, .5], .04, L.DEAD, 372, { n: 6, sides: 8 }));
  M('sp_hb', m => { pole(m, [0, 0, -.5], [0, 0, .1], .04, L.DEAD, 373, { n: 4, sides: 8, cap: L.DEAD }); for (let k = 0; k < 4; k++) m.tube([[.015 * cos(k * 2), .015 * sin(k * 2), .08], [.02 * cos(k * 2), .02 * sin(k * 2), .16 + .05 * k]], [.016, .002], 4, L.DEAD, { ur: 1 }) });
  M('sp_q', m => { const r = rng(5), s = 12; const b = m.n; box(m, [0, 0, 0], [.5, .5, .5], I3, L.DEAD, { us: .5 }); for (let i = b; i < m.n; i++) { m.v[i * 12 + 6] *= .5; m.v[i * 12 + 7] *= 2.2 } });
  M('sp_ro', m => { const p = [], q = []; for (let i = 0; i <= 5; i++) { p.push([0, 0, i / 5 - .5]); q.push(.021) } const b = m.n; m.tube(p, q, 6, 23, { ur: 1, vs: 1 });
    for (let i = b; i < m.n; i++) { const o = i * 12; m.v[o + 7] = (m.v[o + 2] + .5) * 3 } });
  M('sp_kn', m => { const [v, f] = icosphere(1), b = m.n; v.forEach(p => m.vt([p[0] * .05, p[1] * .04, p[2] * .05], p, p[0] * .3, p[1] * .2 + p[0] * .1, 1, 0, 23)); f.forEach(t => m.i.push(t[0] + b, t[1] + b, t[2] + b)) });
}
/* the stone arch, made for its own gap: walls with a ring of arch stones, a gravel way between low parapets */
function spStoneMesh(S) {
  const m = new Mesh(), a = S.arch || (S.arch = spArch(S)), N = max(20, round(S.hl * 5)), R = rng(S.id * 31 + 7), us = .5, Y0 = S.y0, hw = S.hw, pt = .24, V = [];
  const quad = (p, q, r, s, n, uv, l, ao = [1, 1, 1, 1]) => { const k = m.n; [p, q, r, s].forEach((P, i) => m.vt(P, n, uv[i][0], uv[i][1], ao[i], 0, l)); const f = dot(cross(sub(q, p), sub(r, p)), n) > 0; f ? m.i.push(k, k + 1, k + 2, k, k + 2, k + 3) : m.i.push(k, k + 2, k + 1, k, k + 3, k + 2) };
  for (let i = 0; i <= N; i++) {
    const w = -S.hl + 2 * S.hl * i / N, t = spY(S, w) - Y0, q = (w - a.w) / a.a, g = min(...[-1, 1].map(s => { const c = spW(S, s * hw, w); return terrainH(c[0], c[1]) - s * hw * spRoll(S, w) })) - Y0 - .5;
    V.push({ w, t, lo: min(t - .3, abs(q) < 1 ? a.y - Y0 + (a.top - a.y) * sqrt(1 - q * q) : g), in: abs(q) < 1, g });
  }
  const gone = w => S.b[spSlot(S, w)] == 1;
  for (let i = 0; i < N; i++) {
    const A = V[i], B = V[i + 1], wm = (A.w + B.w) / 2; if (gone(wm)) continue;
    for (const s of [-1, 1]) {
      const x = s * hw, rl = spRail(S, s, wm) || abs(wm) > S.hl - .5 && !S.brk, h = rl ? S.rh : 0, jt = i % 3 ? 0 : .015;
      quad([x, A.lo, A.w], [x, B.lo, B.w], [x, B.t + h, B.w], [x, A.t + h, A.w], [s, 0, 0], [[A.w * us, A.lo * us], [B.w * us, B.lo * us], [B.w * us, (B.t + h) * us], [A.w * us, (A.t + h) * us]], L.STONE, [.6, .6, 1, 1]);
      if (rl) {
        const xi = x - s * pt;
        quad([xi, A.t - .02, A.w], [xi, B.t - .02, B.w], [xi, B.t + h, B.w], [xi, A.t + h, A.w], [-s, 0, 0], [[A.w * us + .3, A.t * us], [B.w * us + .3, B.t * us], [B.w * us + .3, (B.t + h) * us], [A.w * us + .3, (A.t + h) * us]], L.STONE, [.6, .6, 1, 1]);
        const L_ = i == 0 || !spRail(S, s, wm - .3) && abs(wm - .3) < S.hl - .5 || gone(wm - .3), Rr = i == N - 1 || !spRail(S, s, wm + .3) && abs(wm + .3) < S.hl - .5 || gone(wm + .3);
        for (const [f, C, nz] of [[L_, A, -1], [Rr, B, 1]]) if (f) quad([x, C.t - .02, C.w], [xi, C.t - .02, C.w], [xi, C.t + h, C.w], [x, C.t + h, C.w], [0, 0, nz], [[0, 0], [pt * us, 0], [pt * us, h * us], [0, h * us]], L.STONE);
      } else quad([x, A.t, A.w], [x, B.t, B.w], [x - s * pt, B.t, B.w], [x - s * pt, A.t, A.w], [0, 1, 0], [[0, A.w * us], [0, B.w * us], [pt * us, B.w * us], [pt * us, A.w * us]], L.STONE);
    }
    quad([-hw + pt, A.t, A.w], [hw - pt, A.t, A.w], [hw - pt, B.t, B.w], [-hw + pt, B.t, B.w], [0, 1, 0], [[0, A.w * .4], [.7, A.w * .4], [.7, B.w * .4], [0, B.w * .4]], L.GRAVEL);
    if (A.in || B.in) { const nn = norm([0, -(B.w - A.w), B.lo - A.lo]); quad([-hw, A.lo, A.w], [hw, A.lo, A.w], [hw, B.lo, B.w], [-hw, B.lo, B.w], nn[1] > 0 ? mul(nn, -1) : nn, [[0, A.w * us], [2 * hw * us, A.w * us], [2 * hw * us, B.w * us], [0, B.w * us]], L.STONE, [.4, .4, .4, .4]) }
    for (const [C, D, nz] of [[A, wm - .3, -1], [B, wm + .3, 1]]) if (abs(D) < S.hl && gone(D)) quad([-hw, C.lo, C.w], [hw, C.lo, C.w], [hw, C.t, C.w], [-hw, C.t, C.w], [0, 0, nz], [[0, 0], [hw, 0], [hw, .5], [0, .5]], L.ROCK);
  }
  /* coping stones along the parapets, the ring of the arch */
  const st = (c, h, ang, l) => box(m, c, h, rotYXZ((R() - .5) * .05, ang, (R() - .5) * .04), l, { us: .6, ou: R() });
  for (const s of [-1, 1]) for (let w = -S.hl + .2; w < S.hl - .1; w += .42) { if (gone(w)) continue; if (spRail(S, s, w) || abs(w) > S.hl - .5 && !S.brk) st([s * (hw - pt / 2), spY(S, w) - Y0 + S.rh + .035, w], [pt / 2 + .035, .05, .195], -atan2(spY(S, w + .2) - spY(S, w - .2), .4), L.ROCK) }
  const nv = max(9, round(a.a * 5)); for (const s of [-1, 1]) for (let i = 0; i <= nv; i++) { const t = PI * i / nv, w = a.w - cos(t) * a.a, y = a.y - Y0 + sin(t) * (a.top - a.y); if (gone(w) || gone(clamp(w, -S.hl, S.hl))) continue; const nz = -cos(t) / a.a, ny = sin(t) / (a.top - a.y), l = hypot(nz, ny); st([s * (hw + .012), y + ny / l * .13, w + nz / l * .13], [.035, .14, .1], atan2(nz, ny), L.ROCK) }
  for (let i = 0; i < m.n; i++) m.v[i * 12 + 1] += m.v[i * 12] * spRoll(S, m.v[i * 12 + 2]);
  return m;
}

/* ---------- the look: what stands where ----------
   A span is a list of pieces (mesh, place, turn, size); it is made again when something about the span changes. */
function spDirQ(S, d, up = [0, 1, 0]) {
  const g = v => [v[0] * S.c + v[2] * S.s, v[1], -v[0] * S.s + v[2] * S.c], z = norm(g(d)), x = norm(cross(g(up), z)), y = cross(z, x);
  return m3q([...x, ...y, ...z]);
}
function spanPieces(S) {
  const P = [], R = rng(S.id * 977 + 13), n = S.n, wi = i => -S.hl + (i + .5) * S.p, k = S.k;
  /* (u, y, w) in the span's frame; o.i: the slot it belongs to, o.r: the rail */
  const add_ = (m, u, y, w, q, sx, sy, sz, o = {}) => { const c = spW(S, u, w); P.push({ m, x: c[0], y: y + u * spRoll(S, w), z: c[1], q, sx, sy, sz, sd: R(), w: clamp(w, -S.hl, S.hl), ...o }) };
  const Q0 = spDirQ(S, [0, 0, 1]), Qx = spDirQ(S, [1, 0, 0]);
  const stick = (m, a, b, r, o) => { const d = sub(b, a); d[1] += b[0] * spRoll(S, b[2]) - a[0] * spRoll(S, a[2]); const l = len(d), up = abs(d[1]) > l * .9 ? [0, 0, 1] : [0, 1, 0]; add_(m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, spDirQ(S, d, up), r, r, l, o) };
  const T = (u, w) => { const c = spW(S, u, w); return terrainH(c[0], c[1]) - u * spRoll(S, w) };
  const slope = i => spDirQ(S, [0, S.y[min(n - 1, i + 1)] - S.y[max(0, i - 1)], (min(n - 1, i + 1) - max(0, i - 1)) * S.p], [-spRoll(S, wi(i)), 1, 0]);
  /* flat stones bedded in the ground at both ends */
  for (const sg of [-1, 1]) for (let i = 0; i < (k == 'road' ? 9 : 4); i++) {
    const u = (i + .5 - (k == 'road' ? 4.5 : 2)) * .5 + (R() - .5) * .12, w = sg * (S.hl + .12 + R() * .28), r = .24 + R() * .1; if (k == 'stone' && i > 3) continue;
    add_('rk' + (i % 3), u, T(u, w) - .055, w, qY(R() * 6), r, .085, r * .85);
  }
  if (k == 'stone') { P.stone = 1; if (S.brk) for (let i = 0; i < 9; i++) { const s = S.ra[0].every(q => !q) ? -1 : 1, w = (R() - .5) * S.hl * 1.4, u = s * (S.hw + .3 + R() * .8); add_('rk' + (i % 3), u, T(u, w) + .03, w, qY(R() * 6), .14 + R() * .16, .12 + R() * .1, .16 + R() * .1) } return P }
  /* the runs of deck that still hang together: [first slot, last slot] */
  const runs = []; { let a = -1; for (let i = 0; i <= n; i++) { const on = i < n && (S.b[i] != 1 || S.bm[i]); if (on && a < 0) a = i; if (!on && a >= 0) { runs.push([a, i - 1]); a = -1 } } }
  /* boards */
  if (k != 'log') for (let i = 0; i < n; i++) {
    const b = S.b[i], y = S.y[i] - (k == 'road' ? .035 : .023), o = { i }, q = slope(i), sx = k == 'road' ? 1 : S.hw * 2 / 1.5, sz = k == 'rope' ? .9 : k == 'plank' && S.p > .2 ? 1 : 1, ju = (R() - .5) * .05, jy = (R() - .5) * .006;
    if (b == 1) { /* what is left of it on the beams */
      if (k == 'plank' && S.bm[i] && R() < .7) { const s = R() < .5 ? -1 : 1; add_('sp_s' + (R() * 2 | 0), s * (S.hw - .22), y - .01, wi(i), spDirQ(S, [0, .02, s > 0 ? -1 : 1]), 1, 1, .95, { i: -1 }) } continue }
    if (k == 'road') { add_(R() < .75 ? 'sp_w' : 'sp_w1', ju, y + jy, wi(i), q, 1, 1, 1, o); continue }
    if (b == 3) { add_('sp_c', ju, y, wi(i), q, sx, 1, sz, o); continue }
    if (b == 2) { add_('sp_r' + (i & 1), ju + (R() - .5) * .05, y - .006, wi(i) + (R() - .5) * .02, spDirQ(S, [(R() - .5) * .1, S.y[min(n - 1, i + 1)] - S.y[max(0, i - 1)] + (R() - .5) * .02, 2 * S.p], [-spRoll(S, wi(i)), 1, 0]), sx * (.94 + .06 * R()), 1, sz, o); continue }
    const v = R(); add_('sp_b' + (S.rot > .45 && v < S.rot - .2 ? 3 : v * 3 | 0), ju, y + jy, wi(i), spDirQ(S, [(R() - .5) * .05, S.y[min(n - 1, i + 1)] - S.y[max(0, i - 1)], 2 * S.p], [-spRoll(S, wi(i)), 1, 0]), sx * (.97 + .06 * R()), 1, sz * (.96 + .05 * R()), o);
  }
  /* beams under it, straight from end to end of each run (a run's ends are where its own weight rests) */
  const kn = a => { const [i, j] = a, o = [i]; if (S.lean && i <= S.lean[0] && j > S.lean[0]) o.push(S.lean[0]); o.push(j); return o };
  const beams = (us, r, m, dy) => { for (const a of runs) { const K = kn(a); for (let h = 0; h < K.length - 1; h++) for (const u of us) {
    const i = K[h], j = K[h + 1]; if (j - i < 1) continue;
    const e0 = i == 0 ? .35 : i == a[0] ? .12 + R() * .35 : 0, e1 = j == n - 1 ? .35 : j == a[1] ? .12 + R() * .35 : 0, sl = (S.y[j] - S.y[i]) / ((j - i) * S.p), flip = R() < .5, u1 = u + (R() - .5) * .04;
    const A = [u, S.y[i] - dy - sl * e0, wi(i) - S.p / 2 - e0], B = [u1, S.y[j] - dy + sl * e1, wi(j) + S.p / 2 + e1];
    flip ? stick(m, B, A, r, { bm: 1 }) : stick(m, A, B, r, { bm: 1 });
  } } };
  if (k == 'plank') {
    beams([-SP_BEAM, SP_BEAM], .115, 'log', .155);
    for (const sg of [-1, 1]) { const y = (sg < 0 ? S.y[0] : S.y[n - 1]) - .13; stick('log', [-S.hw - .2, y, sg * (S.hl - .12)], [S.hw + .22, y - .02, sg * (S.hl - .1)], .115) }
  } else if (k == 'log') {
    const us = [-.44, -.15, .16, .45]; us.forEach((u, h) => { const r = .165 + R() * .02; beams([u], r, 'log', r * .86) });
    for (const sg of [-1, 1]) { const y = (sg < 0 ? S.y[0] : S.y[n - 1]) - .3; stick('log', [-S.hw - .25, y, sg * (S.hl - .3)], [S.hw + .2, y, sg * (S.hl - .25)], .13) }
    /* bound together with rope */
    for (const a of runs) for (const i of [a[0] + 3, a[1] - 3]) if (i > a[0] && i < a[1] && a[1] - a[0] > 8) { const y = S.y[i] + .01, w = wi(i); for (const d of [0, .045]) { stick('sp_ro', [-.62, y - .12, w + d], [-.44, y + .005, w + d], 1); stick('sp_ro', [-.46, y + .012, w + d], [.46, y + .012, w + d], 1); stick('sp_ro', [.44, y + .005, w + d], [.62, y - .12, w + d], 1) } }
  } else if (k == 'road') {
    beams([-1.7, -.6, .6, 1.7], .2, 'log', .25);
    for (const sg of [-1, 1]) { const y = (sg < 0 ? S.y[0] : S.y[n - 1]) - .22; stick('log', [-S.hw - .4, y, sg * (S.hl - .15)], [S.hw + .4, y, sg * (S.hl - .15)], .17); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = s * (S.hw + .3 + R() * .5), w = sg * (S.hl - .4 - i * .4); add_('rk' + i % 3, u, T(u, w) + .02, w, qY(R() * 6), .3 + R() * .15, .28, .3) } }
    for (const s of [-1, 1]) for (let i = 0; i < n - 1; i += 8) { const j = min(n - 1, i + 8); if (S.b[i] == 1 || S.b[j] == 1) continue; const a = [s * (S.hw - .1), S.y[i] + .06, wi(i) - (i ? 0 : S.p / 2)], b = [s * (S.hw - .1), S.y[j] + .06, wi(j)], d = sub(b, a); add_('sp_q', a[0], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, spDirQ(S, d), .14, .13, len(d)) }
  }
  /* legs down to the bed under a long one */
  if ((k == 'plank' || k == 'road' || k == 'log') && S.hl > (k == 'road' ? 3 : 4)) {
    const legs = k == 'road' ? [-.42, .42] : S.hl > 6 ? [-.4, .4] : [S.wm / S.hl * .5];
    for (const t of legs) { const w = t * S.hl * .95, i = spSlot(S, w), h = k == 'road' ? 1.9 : .52, r = k == 'road' ? .14 : .075, on = S.b[i] != 1 || S.bm[i]; if (S.lean && i >= S.lean[0]) continue;
      const y = on ? S.y[i] - (k == 'road' ? .42 : .27) : S.L + .3 + R() * .5;
      for (const s of [-1, 1]) stick('log', [s * (h + .18), T(s * (h + .18), w) - .5, w], [s * h, y, w], r);
      if (on) stick('log', [-h - .25, y, w], [h + .25, y, w], r * .95);
      if (on && k == 'road') { stick('sp_h', [-h, y - .1, w + .1], [h, max(S.L + .15, y - 1), w + .1], 1.6); stick('sp_h', [h, y - .1, w - .1], [-h, max(S.L + .15, y - 1), w - .1], 1.6) } }
  }
  /* rails: posts at the joints, a hand rail and one at the knee, sagging where a neighbour is gone */
  if (k == 'plank' || k == 'road') for (const s of [0, 1]) {
    const u = (s ? 1 : -1) * (S.hw + .015), hr = k == 'road' ? 1.5 : 1, wj = i => -S.hl + .5 + i * S.rs;
    for (let i = 0; i <= S.nr; i++) {
      const w = wj(i), sl = spSlot(S, w), a = i && S.ra[s][i - 1], b = i < S.nr && S.ra[s][i], up = S.b[sl] != 1 || S.bm[sl]; if (!up && S.brk != 'posts') continue;
      const y = S.brk == 'posts' && !up ? max(T(u, w) - .4, S.L - 1.2) : S.y[sl] - .3, h = S.y[sl] + S.rh + .05 - y, q = spDirQ(S, [(R() - .5) * .08, (R() - .5) * (S.brk ? .16 : .04), 1]);
      if (S.brk == 'posts' && !up) { if (R() < .75) add_(R() < .5 ? 'sp_p' : 'sp_ps', u * .9, y, w, spDirQ(S, [(R() - .5) * .2, (R() - .5) * .3, 1]), 1.35, (S.y[sl] - y) * (.55 + .6 * R()), 1.35); continue }
      if (a || b) add_('sp_p', u, y, w, q, hr, h, hr, { r: 1 }); else if (R() < .8) add_('sp_ps', u, y, w, q, hr, h * (.4 + .35 * R()), hr);
    }
    for (let i = 0; i < S.nr; i++) {
      const w0 = wj(i), w1 = wj(i + 1), y0 = spY(S, w0), y1 = spY(S, w1);
      if (!S.ra[s][i]) { /* a rail hanging by one end */
        if (R() < .35 && (i && S.ra[s][i - 1] || i < S.nr - 1 && S.ra[s][i + 1])) { const f = i && S.ra[s][i - 1], a = [u, (f ? y0 : y1) + S.rh, f ? w0 : w1], b = [u * 1.12, a[1] - .75, f ? w0 + .75 : w1 - .75]; stick('sp_hb', a, b, hr) } continue }
      stick('sp_h', [u, y0 + S.rh, w0 - .06], [u, y1 + S.rh, w1 + .06], hr * 1.05, { r: 1 }); stick('sp_h', [u + (s ? -.03 : .03), y0 + S.rh * .52, w0 - .04], [u + (s ? -.03 : .03), y1 + S.rh * .52 - .02, w1 + .04], hr * .85, { r: 1 });
    }
  }
  if (k == 'rope') {
    const N = max(6, round(2 * S.hl / .8)), at = j => -S.hl + 2 * S.hl * j / N;
    for (const s of [0, 1]) {
      const sg = s ? 1 : -1, u = sg * (S.hw + .04), hx = sg * (S.hw + .1);
      for (const e of [-1, 1]) { /* the posts it hangs from, stayed back to a peg */
        const w = e * (S.hl + .05), g = T(hx, w), y = e < 0 ? S.y[0] : S.y[n - 1]; stick('log', [hx, g - .5, w], [hx + sg * .03, y + 1.25, w + e * .06], .1);
        const pw = e * (S.hl + 1.5), pu = hx + sg * .25, py = T(pu, pw); stick('sp_ro', [hx, y + 1.02, w], [pu, py + .06, pw], 1.1); stick('sp_p', [pu, py - .2, pw], [pu + sg * .02, py + .16, pw + e * .06], .8); add_('sp_kn', hx, y + 1.03, w, Q0, 2.1, 1.5, 2.1); add_('sp_kn', pu, py + .08, pw, Q0, 1.2, 1.2, 1.2);
      }
      for (let j = 0; j < N; j++) {
        const w0 = at(j), w1 = at(j + 1), g = i => { const q = spSlot(S, i); return S.b[q] == 1 && S.gw[q] > 1.5 }, y0 = spY(S, w0), y1 = spY(S, w1);
        if (g(w0) || g(w1)) { if (!g(w0) || !g(w1)) { const f = !g(w0), w = f ? w0 : w1, y = f ? y0 : y1; stick('sp_ro', [u, y - .05, w], [u, y - 1.3, w + (f ? .16 : -.16)], 1); stick('sp_ro', [hx, y + S.rh - .1, w], [hx, y - .5, w + (f ? .12 : -.12)], 1) } continue }
        const sag = t => .1 * 4 * t * (1 - t), h = q => S.rh + .06 - .0 + .12 * (2 * abs((q + S.hl) / (2 * S.hl) - .5)) ** 2;
        stick('sp_ro', [u, y0 - .06, w0], [u, y1 - .06, w1], 1.25); stick('sp_ro', [u * .55, y0 - .06, w0], [u * .55, y1 - .06, w1], 1.1);
        if (S.ra[s][clamp(floor((w0 + S.hl - .5) / S.rs), 0, S.nr - 1)]) {
          stick('sp_ro', [hx, y0 + h(w0), w0], [hx, y1 + h(w1), w1], 1.15, { r: 1 });
          if (j) { stick('sp_ro', [u, y0 - .05, w0], [hx, y0 + h(w0), w0], .6, { r: 1 }); add_('sp_kn', hx, y0 + h(w0), w0, Q0, .7, .7, .7, { r: 1 }) } stick('sp_ro', [u, y0 - .05, w0], [hx, y1 + h(w1), w1], .5, { r: 1 });
        }
      }
    }
  }
  /* what fell: beams and boards of the missing part, lying from the bank into the water */
  if (S.brk == 'washed' || S.brk == 'posts' || S.brk == 'lean' || S.f) for (let i = 0; i < 5; i++) {
    const sg = R() < .5 ? -1 : 1, u = (R() < .5 ? -1 : 1) * (S.hw * .3 + R() * (S.hw + 1)), w = S.wm + sg * (S.small ? .6 + R() * .8 : 1.2 + R() * 2.2), l = (k == 'road' ? 3 : 1.6) * (.7 + .8 * R()), w1 = w + sg * l * .8, a = [u, T(u, w) + .08, w], b = [u + (R() - .5) * 1.2, max(T(u, w1) + .07, S.L - .1), w1];
    if (i < 2) stick('log', a, b, k == 'road' ? .17 : .1, { wr: 1 }); else { const d = sub(b, a); add_('sp_r' + (i & 1), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .03, (a[2] + b[2]) / 2, spDirQ(S, [d[2], (R() - .5) * .3, -d[0]]), k == 'road' ? 1.8 : 1, 1, 1, { wr: 1 }) }
  }
  return P;
}
/* the mesh a piece is drawn with: near ones finer (logs and stones are the forest's own) */
const spMesh = (m, far) => m == 'log' ? MS.log[far ? 1 : 0] : m[0] == 'r' && m[1] == 'k' ? MS.rock[+m[2]][1] : MS[m];
/* into the frame's batches (34-world-render, 32-bake): keep(S) which spans; per mesh one list */
function spanBatch(list, keep, o, far) {
  const by = new Map(); natBatch(list, keep, o, far);   /* the logs, dams and ropes of 22c with them */
  for (const S of SPANS) {
    if (!keep(S)) continue;
    if (!S.pc) S.pc = spanPieces(S);
    if (S.pc.stone) { if (!S.gm) S.gm = spStoneMesh(S).build(); list(S.gm, () => push(S.x, S.y0, S.z, 1, qY(S.yaw), 1, 1, 1, .4), o) }
    const f = far && far(S); for (const p of S.pc) { const k = p.m == 'log' && f ? 'lof' : p.m; let a = by.get(k); if (!a) by.set(k, a = []); a.push(p, S) }
  }
  for (const [k, a] of by) list(k == 'lof' ? MS.log[1] : spMesh(k), () => {
    for (let i = 0; i < a.length; i += 2) {
      const p = a[i], S = a[i + 1]; let x = p.x, y = p.y, z = p.z;
      if (S.act && !p.wr) { y += spDip(S, p.w); const q = (S.sw || 0) * sin(PI * clamp((p.w + S.hl) / (2 * S.hl))); if (q) { x += S.c * q; z -= S.s * q } if (p.i >= 0 && S.pr && S.pr[p.i]) y -= S.pr[p.i] * .014 }
      push(x, y, z, 1, p.q, p.sx, p.sy, p.sz, p.sd);
    }
  }, { ...o, mo: .34 });
}
/* the pieces of broken ones, falling and floating (34-world-render, with the first spanBatch of a frame; 88-crossings moves them) */
function debrisBatch(list, o) {
  const by = new Map(); for (const d of SPDEB) { let a = by.get(d.m); if (!a) by.set(d.m, a = []); a.push(d) }
  for (const [k, a] of by) if (k == 'log' || k[0] == 'r' && k[1] == 'k' || MS[k]) list(spMesh(k), () => { for (const d of a) { const f = min(1, (d.life - d.t) / 2.5); push(d.p[0], d.p[1] - (1 - f) * .4, d.p[2], 1, d.q, d.s[0], d.s[1], d.s[2], d.sd) } }, o);
}
/* the old night's buffers go with it (loadWorld builds the next world's spans) */
function spansFree() { for (const S of SPANS) if (S.gm && typeof gl != 'undefined' && gl) { gl.deleteVertexArray(S.gm.va); S.gm = null } }
