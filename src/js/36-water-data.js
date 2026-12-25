/* ===== Water queries: what water is at a point, how deep, which way and how fast it flows =====
   Every river, creek, pond and the rocks standing in them are indexed in WGRID (8 m cells), so a query is one map
   lookup and a handful of segment tests.

   Public API (shared contract with the body/physics stream):
     waterInfo(x, z)  -> null on dry land, else {L, b, d, vx, vz, spd, turb, kind}
                         L surface y, b bed y (the ground or a rock top under the point), d = L - b (> 0),
                         vx, vz surface current in m/s (world axes), spd = |current|, turb 0..1 white-water roughness,
                         kind 'river' | 'creek' | 'pond'. Returns a reused object: copy what you keep.
     waterAt(x, z)    -> surface y or null (geometric test with a small margin; cheap; used for placement)
     waterDisturb(x, z, strength, radius)   queue a ripple source (feet, legs, swimmers, bodies, items); ~0..1 per call,
                         fine to call every frame for something that keeps moving
     waterSplash(x, y, z, strength, vx, vz) spray, droplets and a strong ring; pushes {t:'splash',x,y,z,s} to WATER_EV
     WATER_EV         audio events {t:'splash'|'wade'|'swim'|'gasp'|'bubbles'|'plunge', x,y,z,s}; consumers drain it
     waterFlowSources(cx, cz, r) -> [{x,y,z,s,kind:'rapids'|'flow'|'lap'}] where the water is audible around a point
     waterCamUnder()  -> how far the render camera is below the surface (0 when it is above), see 38-water-pass */

let WGRID = new Map();
const WG = 8, wgk = (x, z) => floor(x / WG) * 65536 + floor(z / WG);
function wgAdd(x0, z0, x1, z1, key, f) {
  for (let i = floor(x0 / WG); i <= floor(x1 / WG); i++) for (let j = floor(z0 / WG); j <= floor(z1 / WG); j++) {
    const k = i * 65536 + j; let c = WGRID.get(k);
    if (!c) WGRID.set(k, c = { rv: [], po: [], cr: [], rk: [] });
    c[key].push(f);
  }
}
/* ponds and creeks join the index once the layout is complete (rivers and their rocks are added as they are made) */
function waterIndex() {
  for (const P of PONDS) wgAdd(P.x - P.R * 1.15 - 9, P.z - P.R * 1.15 - 9, P.x + P.R * 1.15 + 9, P.z + P.R * 1.15 + 9, 'po', P);
  for (const C of CREEKS) for (const s of C.segs) { const w = max(s.wa, s.wb) + 9; wgAdd(min(s.a[0], s.b[0]) - w, min(s.a[1], s.b[1]) - w, max(s.a[0], s.b[0]) + w, max(s.a[1], s.b[1]) + w, 'cr', s) }
}
const KINDS = ['', 'river', 'pond', 'creek'];
const WQ = { R: null, i: 0, t: 0, u: 0, d: 0 };
/* Everything about the water at (x,z), for the nearest body of water within ~8 m (null if none).
   o.out: metres outside the waterline (< 0 inside). Dry points near water still get that water's level in o.L,
   which the near water grid uses to lie flat under the banks. With bed=1 the bed (ground or rock top) and depth are filled. */
function waterSample(x, z, o, bed) {
  const c = WGRID.get(wgk(x, z));
  if (!c) return null;
  let best = 1e9, kind = 0, ref = null, rt = 0;
  if (c.rv.length && rvNear(c.rv, x, z, WQ, 0)) {
    const Rv = WQ.R, i = WQ.i, t = WQ.t, u = WQ.u;
    best = u >= 0 ? u - rvI(Rv, 'WL', i, t) : -rvI(Rv, 'WR', i, t) - u; kind = 1;
  }
  for (let k = 0; k < c.po.length; k++) {
    const P = c.po[k], out = hypot(x - P.x, z - P.z) * (1 + .12 * n2(x / 9 + P.k, z / 9)) - P.R;
    if (out < best) { best = out; kind = 2; ref = P }
  }
  for (let k = 0; k < c.cr.length; k++) {
    const s = c.cr[k], ax = s.a[0], az = s.a[1], bx = s.b[0] - ax, bz = s.b[1] - az;
    const t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)), out = hypot(x - ax - bx * t, z - az - bz * t) - lerp(s.wa, s.wb, t);
    if (out < best - .05) { best = out; kind = 3; ref = s; rt = t }
  }
  if (!kind || best > 8.5) return null;
  o.out = best; o.kind = KINDS[kind]; o.k = kind;
  let sp = 0, tu = 0, fx = 0, fz = 0, rdep = 0;
  if (kind == 1) {
    const Rv = WQ.R, i = WQ.i, t = WQ.t, u = WQ.u;
    o.L = rvI(Rv, 'L', i, t);
    let tx = rvI(Rv, 'TX', i, t), tz = rvI(Rv, 'TZ', i, t); const tl = hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const V = rvI(Rv, 'V', i, t), hc = rvI(Rv, 'HC', i, t), D = rvI(Rv, 'D', i, t), th = rvI(Rv, 'TH', i, t);
    const dep = rdep = max(0, rvDepth(Rv, i, t, u));
    /* the current is strongest over the deep line and fades to nothing in bulges and at the banks */
    const core = 1 - smooth(hc * .7, hc + 1.3, abs(u - th * .5));
    let f = core * sqrt(dep / D) * 1.15;
    /* eddies run back upstream along the bank */
    const ed = rvI(Rv, 'ED', i, t), es = Rv.ES[i], side = es == 2 || (es > 0) == (u > 0) ? 1 : 0;
    const band = smooth(hc * .35, hc * .8, abs(u)) * side;
    f = lerp(f, -.32 * (1 - smooth(hc + 2, hc + 6, abs(u))), ed * band);
    sp = V * f; fx = tx * sp; fz = tz * sp;
    /* where the surface current bends with the channel it also drifts toward the outer bank */
    const kk = rvI(Rv, 'K', i, t), dr = -Math.sign(kk) * min(.25, abs(kk) * 9) * V * core;
    fx += -tz * dr; fz += tx * dr;
    tu = rvI(Rv, 'TU', i, t) * (.3 + .7 * pow(dep / D, .35) * core) + ed * side * .45 * exp(-(((abs(u) - hc * .58) / (hc * .14)) ** 2));
    o.fetch = rvI(Rv, 'FT', i, t);
  } else if (kind == 2) {
    o.L = ref.L; o.fetch = clamp(ref.R / 26);
  } else {
    const s = ref, bx = s.b[0] - s.a[0], bz = s.b[1] - s.a[1], l = hypot(bx, bz) || 1, w = lerp(s.wa, s.wb, rt);
    o.L = lerp(s.la, s.lb, rt);
    const sl = (s.la - s.lb) / l, dd = clamp(1 - (best + w) / w * ((best + w) / w));
    /* a creek is a creek: brisk where it drops, never a torrent */
    sp = clamp(.3 + sl * 18, .25, 1.25) * sqrt(max(0, dd)); fx = bx / l * sp; fz = bz / l * sp;
    tu = clamp(sl * 9) * .7; o.fetch = .05;
  }
  if (bed) {
    let b = terrainH(x, z);
    /* the edge of the water is slow: the current fades as the real bed comes up to the surface */
    if (kind == 1 && rdep > 0) { const dT = o.L - b; if (dT < rdep) { const k = sqrt(clamp(dT / rdep)) * smooth(0, .25, dT); fx *= k; fz *= k; tu *= .4 + .6 * k } }
    /* rocks standing in the water: their tops are the bed, and they shelter the water behind them */
    for (let k = 0; k < c.rk.length; k++) {
      const q = c.rk[k], dx = x - q.x, dz = z - q.z, m = max(q.k[0], q.k[2]);
      if (abs(dx) > m * 7 || abs(dz) > m * 7) continue;
      const uu = (dx * q.c - dz * q.s) / q.k[0], ww = (dx * q.s + dz * q.c) / q.k[2], qq = uu * uu + ww * ww;
      if (qq < .93) b = max(b, q.y + q.k[1] * .93 * sqrt(1 - qq / .93 * .96));
      const v = hypot(fx, fz);
      if (v > .2 && q.y + q.k[1] > o.L - .15) {
        const ux = fx / v, uz = fz / v, al = dx * ux + dz * uz, ac = dx * -uz + dz * ux, r = q.rr || m;
        if (al > -r && al < r * 8 && abs(ac) < r * 2.5) {
          const wk = exp(-((ac / (r * (1 + al / (r * 5)))) ** 2)) * smooth(-r * .6, r * .3, al) * exp(-max(0, al) / (r * 5));
          fx *= 1 - .9 * wk; fz *= 1 - .9 * wk;
          tu = max(tu, min(1, v / 3) * .8 * exp(-(((abs(ac) - r) / (r * .45)) ** 2)) * smooth(r * 8, 0, al));
        }
      }
    }
    o.b = b; o.d = o.L - b;
  }
  o.vx = fx; o.vz = fz; o.spd = hypot(fx, fz); o.turb = clamp(tu);
  return o;
}
const WI = { L: 0, b: 0, d: 0, vx: 0, vz: 0, spd: 0, turb: 0, kind: '', k: 0, out: 0, fetch: 0 };
function waterInfo(x, z) {
  const o = waterSample(x, z, WI, 1);
  return !o || o.out > 0 || o.d <= .005 || SEA.n && !WICE.mon && iceHolds(x, z, o) ? null : o;   // (ice that bears: 20e)
}
const WAo = { L: 0, out: 0 };
/* surface height at (x,z) or null: within the waterline plus a small margin (ponds a little more) */
function waterAt(x, z) {
  const o = waterSample(x, z, WAo, 0);
  return o && o.out < (o.k == 2 ? 2 : .6) ? o.L : null;
}

/* ---------- events ---------- */
const WATER_EV = [];
function waterEv(t, x, y, z, s) { if (WATER_EV.length > 96) WATER_EV.splice(0, 32); WATER_EV.push({ t, x, y, z, s }) }
/* ripple sources waiting for the next simulation step: x, z, strength, radius */
const WDQ = [];
/* stay: a body in the water, told anew every frame (33-water WSIM); without it a single blow */
function waterDisturb(x, z, s, r, stay) {
  if (!(s > 0)) return;
  if (WDQ.length >= 4 * 96) return;
  WDQ.push(x, z, min(s, 2), clamp(r || .3, .08, 3) * (stay ? -1 : 1));
}
function waterSplash(x, y, z, s, vx = 0, vz = 0) {
  s = clamp(s, 0, 3);
  waterDisturb(x, z, s * 1.4, .35 + s * .4);
  waterEv('splash', x, y, z, s);
  if (typeof sprayBurst == 'function') sprayBurst(x, y, z, s, vx, vz);
}

/* ---------- where the water can be heard ---------- */
function waterFlowSources(cx, cz, r) {
  const out = [];
  for (const Rv of RIVERS) for (let i = 0; i < Rv.n; i += 3) {
    const x = Rv.X[i], z = Rv.Z[i], d = hypot(x - cx, z - cz);
    if (d > r) continue;
    const tu = Rv.TU[i], v = Rv.V[i];
    out.push({ x, y: Rv.L[i], z, s: clamp(tu * 1.2 + v * .12 + Rv.HC[i] * .02), kind: tu > .45 ? 'rapids' : v > .5 ? 'flow' : 'lap', d });
  }
  for (const C of CREEKS) for (let i = 0; i < C.pts.length; i += 3) {
    const p = C.pts[i], d = hypot(p[0] - cx, p[1] - cz);
    if (d > r) continue;
    out.push({ x: p[0], y: C.lvs[i], z: p[1], s: .25, kind: 'flow', d });
  }
  for (const P of PONDS) {
    const d = hypot(P.x - cx, P.z - cz) - P.R;
    if (d > r) continue;
    const a = atan2(cz - P.z, cx - P.x);
    out.push({ x: P.x + cos(a) * P.R, y: P.L, z: P.z + sin(a) * P.R, s: .15, kind: 'lap', d: max(0, d) });
  }
  if (typeof fallsSources == 'function') fallsSources(cx, cz, r, out);
  out.sort((a, b) => a.d - b.d);
  return out.slice(0, 16);
}
