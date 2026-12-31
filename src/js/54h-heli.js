/* ===== The rescue helicopter (owner messages 158, 159, 225 to 230; docs/work/rescue.md) =====
   One a night, and only when there is a way out by air (a 'reach' stage with esc: Escape, the end of most Objectives).
   It flies about over the woods, goes round the flares with its searchlight on the ground, zooms off across the map and
   comes back. When somebody stands at a flare place it comes there (first come, first served), hovers over the trees,
   lets a rope down and takes those who stand there, one after another, HC.seats at a time; then it takes them away and is back later.
   What it does is one small record, G.md.hl, the host's (sent with the mode's state, kept with the night, there for the
   next host). Where it is follows from the record and the night's clock alone (heliAt), so everybody sees the same:
     k 'off' it is away; 'fly' a leg from a to b (places on the map, va, vb the speeds there); 'look' round place i; 'hover' over place i
     t, T   when that began, how long it takes;  ya, yb  which way it points at the ends
     r      since when the rope has been going up again (hover);  ab  who is aboard;  n  how many it has taken in all
     up     who is on the rope: [id, since, x, z] (where they stood);  q  who waits: [place, since]
   Nothing here draws or sounds: 54i-heli-look, 54j-heli-ride (being picked up), 63d-audio-heli. */
const HC = {
  seats: 4, near: 7,             // people it takes at once, how near the rope they must stand (metres)
  wait: 24, wait2: 9,            // the least time anybody waits for it, the first time and after that
  fast: 40, slow: 27,            // metres a second: across the map, coming in
  over: 52,                      // over the ground everywhere on its way (the tallest trees are 45 m)
  ring: 30, turn: .34,           // going round a place: how wide, radians a second
  settle: 1.6, rope: 3.6, gap: 2.7,   // hovering: seconds until the rope goes down, for it to come down, between two people
  hook: [1.42, .92, .15],        // where the rope hangs from, in its own frame (the hoist over the door)
};
/* the times of one person on the rope: walks up, takes hold, is drawn up, is pulled in at the door */
const HR = {walk: 1.25, hold: 2.05, in: .85, up: h => clamp(h / 4.1, 4, 6.6)};

/* ---------- the places ---------- */
/* n more places like the first one (p0), r0 to r1 metres from the middle, well apart from it and each other: open ground first,
   no river on the way if that can be. Seeded by themselves, so the plan of the night stays what it was */
function heliSpots(seed, p0, r0, r1, n) {
  const rnd = rng(codeSeed(String(seed) + 'heli')), L = [p0], a0 = atan2(p0[2], p0[0]);
  for (let i = 1; i <= n; i++) {
    let best = null, bs = -1e9;
    for (let t = 0, k = 0; t < 70 && k < 12; t++) {
      const a = a0 + i * TAU / (n + 1) + (rnd() - .5) * 1.3, r = lerp(r0, r1, rnd()), x = cos(a) * r, z = sin(a) * r;
      if (!spotOK(x, z) || L.some(p => hypot(p[0] - x, p[2] - z) < r0 * .7)) continue; k++;
      let s = (dryLine(0, 0, x, z) ? 9 : 0) - t * .04; solids(x, z, 24, c => { for (const q of c.trees) { const d = hypot(q.x - x, q.z - z); s -= max(0, 9 - d) * .55 + max(0, 24 - d) * q.H * .005 } });
      if (s > bs) { bs = s; best = [x, terrainH(x, z), z] }
    }
    if (best) L.push(best);   // (a small wood may have room for fewer)
  }
  return L.slice(1);
}
/* what the helicopter needs to know about a place (worked out once): f where the rope comes down, y how high it hovers */
function heliSite(x) {
  if (x.hs) return x.hs;
  let f = null, bs = -1e9;
  for (let i = 0; i < 25; i++) {
    const a = i * 2.4, r = i ? 2.4 + (i % 3) * .8 : 0, u = x.p[0] + cos(a) * r, w = x.p[2] + sin(a) * r, g = terrainH(u, w); if (i && (abs(g - x.p[1]) > 1.2 || !spotOK(u, w))) continue;
    let s = i ? 0 : -3; treesNear(u, w, q => { const d = hypot(q.x - u, q.z - w) - (q.r || .4); s -= max(0, 6 - d) }); if (s > bs) { bs = s; f = [u, g, w] }
  }
  const Y = heliTops(f[0], f[2]); return x.hs = {f, Y, y: Y[0]};
}
/* how high it has to be at 0, 4, 8 ... metres from x, z, clear of every tree: its rotor and tail reach 11 m from its middle,
   beyond that it may come down steeply into a gap. (solids: only the pieces of the wood within 72 m) */
function heliTops(x, z) {
  const g = terrainH(x, z) + 15, L = [], seen = new Set(), N = 19, Y = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) solids(x + i * 36, z + j * 36, 1, c => { if (!seen.has(c)) { seen.add(c); for (const t of c.trees) { const d = hypot(t.x - x, t.z - z); if (d < 84) L.push([d, t.y + t.H + 3.4]) } } });
  for (let r = 4; r < 80; r += 8) for (let k = 0; k < 12; k++) L.push([r, surf(x + cos(k * TAU / 12) * r, z + sin(k * TAU / 12) * r, 1e3) + 5]);
  for (let n = 0; n < N; n++) { let y = g; for (const [d, h] of L) y = max(y, h - max(0, abs(d - n * 4) - 11) * 1.3); Y.push(y) }
  return Y.map((y, i) => (Y[max(0, i - 1)] + 2 * y + Y[min(N - 1, i + 1)]) / 4).map((y, i) => max(y, Y[i]));
}
const heliNear = (s, d) => { const q = min(d / 4, s.Y.length - 1.001), i = floor(q), u = q - i; return lerp(s.Y[i], s.Y[i + 1], u * u * (3 - 2 * u)) };
/* over the woods: the highest ground about, and HC.over on top. It changes softly along the way */
function heliFloor(x, z) {
  const lim = WR - 30; let s = 0, m = -1e9;
  for (let k = 0; k < 9; k++) { const R = k ? 34 : 0, a = k * TAU / 8; let u = x + cos(a) * R, w = z + sin(a) * R; const r = hypot(u, w); if (r > lim) { u *= lim / r; w *= lim / r } const h = terrainH(u, w); s += h; m = max(m, h) }
  return max(m, s / 9 + 4) + HC.over;
}

/* ---------- where it is ---------- */
/* the stage it belongs to, with its places: only while there is a way out by air */
const heliStage = () => { const S = G.md && G.mp ? curStage() : null; return S && S.k == 'reach' && S.esc ? S : null };
const heliPlace = i => { const S = heliStage(), x = S && S.T[i]; return x ? heliSite(x) : null };
/* on a leg at u (0..1): [x, z, speed x, speed z] */
function heliLeg(h, u) {
  const T = h.T, u2 = u * u, u3 = u2 * u, A = 2 * u3 - 3 * u2 + 1, B = u3 - 2 * u2 + u, C = 3 * u2 - 2 * u3, D = u3 - u2, a = 6 * u2 - 6 * u, b = 3 * u2 - 4 * u + 1, d = 3 * u2 - 2 * u;
  return [0, 1].map(k => A * h.a[k] + B * T * h.va[k] + C * h.b[k] + D * T * h.vb[k]).concat([0, 1].map(k => (a * h.a[k] + b * T * h.va[k] - a * h.b[k] + d * T * h.vb[k]) / T));
}
/* [x, z, vx, vz] at time t */
function heliXZ(h, t) {
  if (h.k == 'fly') return heliLeg(h, clamp((t - h.t) / h.T));
  const p = heliPlace(h.i); if (!p) return [...(h.b || [0, 0]), 0, 0];
  if (h.k == 'look') { const w = HC.turn * h.w, a = h.a0 + (t - h.t) * w; return [p.f[0] + cos(a) * HC.ring, p.f[2] + sin(a) * HC.ring, -sin(a) * HC.ring * w, cos(a) * HC.ring * w] }
  return [...heliOver(h), 0, 0];
}
/* where its middle is when the rope hangs over the foot of place i, pointing along yb */
function heliOver(h) { const p = heliPlace(h.i), y = h.yb || 0, c = cos(y), s = sin(y), [u, , w] = HC.hook; return p ? [p.f[0] - (c * u + s * w), p.f[2] - (-s * u + c * w)] : [0, 0] }
/* how high at time t: over the woods, and low over a place when it is slow there. Along a leg it is smoothed over the seconds
   before and after, so that a ridge under it is flown over and not jumped over */
function heliY(h, t) {
  const W = h.k == 'fly' ? min(1.6, t - h.t, h.t + h.T - t) : 0, S = heliStage(); let sum = 0, n = 0;
  for (let q = W > .02 ? -3 : 0; q <= (W > .02 ? 3 : 0); q++) {
    const [x, z, vx, vz] = heliXZ(h, t + q / 3 * W), sl = 1 - smooth(10.5, 48, hypot(vx, vz)); let y = heliFloor(x, z);
    if (sl > 0) for (const T of S.T) { const p = heliSite(T), d = hypot(x - p.f[0], z - p.f[2]); if (d < 74) y = lerp(y, min(y, heliNear(p, d)), sl * (1 - smooth(38, 74, d))) }
    const w = 4 - abs(q); sum += y * w; n += w;
  }
  /* (called off in the middle of a leg: from the height it had) */
  return sum / n + (h.k == 'fly' && h.dy ? h.dy * (1 - smooth(0, 4, t - h.t)) : 0);
}
/* the whole of it at time t: {p, v, yaw, pitch, roll, R: its frame, hov}; null when it is not there */
let heliMemo = null;
function heliAt(t, h = G.md && G.md.hl) {
  if (!h || h.k == 'off' || !heliStage()) return null;
  const m = heliMemo; if (m && m.t === t && m.h === h && m.k === h.k && m.t0 === h.t && m.i === h.i) return m.v;
  const v = heliPose(t, h); heliMemo = {t, h, k: h.k, t0: h.t, i: h.i, v}; return v;
}
function heliPose(t, h) {
  const E = .35, [x, z, vx, vz] = heliXZ(h, t), a = heliXZ(h, t - E), b = heliXZ(h, t + E), sp = hypot(vx, vz), hov = 1 - smooth(1, 9, sp);
  /* (the way it goes, over a second and a half: a tight turn at low speed swings it round, it does not flick it) */
  const W = h.k == 'fly' ? min(1.5, t - h.t, h.t + h.T - t) : 0, g0 = W > .05 ? heliXZ(h, t - W) : null, g1 = g0 && heliXZ(h, t + W), gx = g0 ? (g1[0] - g0[0]) / (2 * W) : vx, gz = g0 ? (g1[1] - g0[1]) / (2 * W) : vz, gs = hypot(gx, gz);
  /* (it points where it goes; slow, it turns to how it stands at the end) */
  const u = h.k == 'fly' ? clamp((t - h.t) / h.T) : 1, y1 = h.k == 'fly' ? h.ya + wrapA(h.yb - h.ya) * smooth(.15, .85, u) : h.yb, q = smooth(1, 30, gs), yaw = (y1 || 0) + wrapA(atan2(gx, gz) - (y1 || 0)) * (h.k == 'look' ? 1 : q);
  const ax = (b[2] - a[2]) / (2 * E), az = (b[3] - a[3]) / (2 * E), c = cos(yaw), s = sin(yaw), f = ax * s + az * c, l = ax * c - az * s;
  const n = hov, bob = [sin(t * .9) * .22 * n, sin(t * 1.27 + 1) * .2 * n, sin(t * .73 + 2) * .22 * n];
  const p = [x + bob[0], heliY(h, t) + bob[1], z + bob[2]];
  const pitch = clamp(f * .055 + sp * .0042, -.3, .32) + .012 * sin(t * 1.1) * n, roll = clamp(-l * .075, -.5, .5) + .016 * sin(t * .8 + 2) * n;
  return {p, v: [vx, 0, vz], sp, yaw, pitch, roll, R: rotYXZ(yaw, pitch, roll), hov, k: h.k, i: h.i};
}
/* its own frame to the world */
const heliW = (H, o) => add(H.p, m3v(H.R, o));
/* how far down the rope is (0 up in the cabin .. 1 on the ground) and where its ends are */
function heliRope(t, h = G.md && G.md.hl, H = heliAt(t, h)) {
  if (!H || h.k != 'hover') return null; const p = heliPlace(h.i); if (!p) return null;
  const top = heliW(H, HC.hook), q = smooth(0, 1, (t - h.t - HC.settle) / HC.rope) * (h.r ? 1 - smooth(0, 1, (t - h.r) / 3) : 1), y = lerp(top[1], p.f[1] + .02, q);
  return {top, foot: [lerp(top[0], p.f[0], q), y, lerp(top[2], p.f[2], q)], q};
}

/* ---------- somebody on the rope ---------- */
/* who is on it: their entry [id, since, x, z], or null. (asked for everybody every step: nearly always there is nobody) */
const heliUp = e => { const L = G.md && G.md.hl && G.md.hl.up; if (L && L.length && e && !e.mon && !e.out) for (const x of L) if (x[0] === e.id) return x; return null };
/* where they are at time t: {p, yaw, u: how far they are up (0..1), g: 0 still walking .. 1 hanging on, w: walking, T: all of it, in: going in at the door} */
function heliRise(x, t, h = G.md && G.md.hl) {
  const s = heliPlace(h.i), H = heliAt(t, h), R = heliRope(t, h, H); if (!s || !H || !R) return null;
  const f = s.f, hh = max(6, s.y - 1.4 - f[1]), Tu = HR.up(hh), T = HR.hold + Tu + HR.in, q = t - x[1], w = smooth(0, HR.walk, q), k = clamp((q - HR.hold) / Tu), u = k * k * (3 - 2 * k) * .55 + k * .45;
  const yaw = atan2(R.top[0] - H.p[0], R.top[2] - H.p[2]) + PI, sn = sin(yaw), cs = cos(yaw), from = [x[2], 0, x[3]], d = hypot(f[0] - from[0], f[2] - from[2]);
  /* they stand .27 m behind the rope and look at it; once off the ground they turn slowly with it */
  const top = R.top[1] - 2.32, y0 = f[1], y = lerp(y0, top, u), v = clamp((y - y0) / max(1, R.top[1] - y0)), rx = lerp(f[0], R.top[0], v), rz = lerp(f[2], R.top[2], v);
  let yw = d > .5 ? yaw + wrapA(atan2(f[0] - from[0], f[2] - from[2]) - yaw) * (1 - smooth(.7, 1, w)) : yaw; const sp = sin(k * PI); yw += sp * .9 * sin(q * .8 + x[0]);
  const hx = rx - sin(yw) * .27, hz = rz - cos(yw) * .27, sway = sp * .10;
  let p = [lerp(from[0], hx, w) + sin(q * 1.7) * sway, w < 1 ? surf(lerp(from[0], hx, w), lerp(from[2], hz, w), y0 + .6) : y, lerp(from[2], hz, w) + cos(q * 1.4) * sway];
  /* in at the door: from the rope over the skid onto the cabin floor */
  const i = smooth(0, 1, (q - HR.hold - Tu) / HR.in); if (i > 0) p = mix3(p, heliW(H, [.25, -.95, .15]), i);
  return {p, yaw: yw, u, g: smooth(HR.walk - .15, HR.hold - .25, q), w: q < HR.walk && d > .35 ? d / HR.walk : 0, q, T, in: i, rope: [rx, rz]};
}
/* off the rope again (hit, taken, dead, gone): they fall from where they are */
function heliLose(e) { const h = G.md.hl; h.up = h.up.filter(x => x[0] !== e.id); e.hng = 0; if (e.state == 'ok') { e.ground = false; e.fallY = e.pos[1]; e.vel = [0, 0, 0] } modeSend({e: 'heli'}) }
/* one step of somebody on the rope (host, instead of their own step in 40-sim); false: they are not */
function heliHang(e, dt) {
  const x = heliUp(e); if (!x) return false;
  if (e.state != 'ok' || !(e.life > 0) || e.fl > .75 || G.md.hl.k != 'hover') { heliLose(e); return false }
  const r = heliRise(x, G.t); if (!r) { heliLose(e); return false }
  e.st = (e.st || 0) + dt; heliPut(e, r); return true;
}
function heliPut(e, r) {
  const v = r.w ? [sin(r.yaw) * r.w, 0, cos(r.yaw) * r.w] : [0, 0, 0];
  Object.assign(e, {pos: r.p, vel: v, yaw: r.yaw, look: r.yaw, pitch: .5 * r.g * (1 - r.in), ground: r.g < .5, crouch: false, prone: false, aim: 0, hng: r.g, run: 0, fallY: r.p[1]});
}
/* (everybody else's page, and every frame: they are where the clock says, not where the last snapshot had them) */
function heliFrame() {
  for (const e of G.ents) { if (e.mon || !e.hng && !(G.md && G.md.hl && G.md.hl.up && G.md.hl.up.length)) continue; const x = heliUp(e), r = x && e.state == 'ok' ? heliRise(x, G.t) : null; if (r) heliPut(e, r); else e.hng = 0 }
}

/* ---------- the host, every step ---------- */
const heliCan = e => alive(e) && !e.kst && !e.left && (e.state == 'ok' || e.state == 'crawl') && !(e.under > 0);
function heliWho(i) { const s = heliPlace(i); return s ? hunters().filter(e => heliCan(e) && hypot(e.pos[0] - s.f[0], e.pos[2] - s.f[2]) < HC.near && abs(e.pos[1] - s.f[1]) < 4 && !heliUp(e)) : [] }
const heliBusy = () => !!(G.md && G.md.hl && G.md.hl.up && G.md.hl.up.length);
function heliStep(dt) {
  const D = G.md, S = heliStage(); if (!S) { if (D.hl) D.hl = null; return }
  const h = D.hl || (D.hl = {k: 'off', t: G.t, T: 14 + random() * 14, i: -1, i0: -1, up: [], ab: [], q: [], n: 0, a: heliFar(random() * TAU), va: [0, 0], b: null, vb: [0, 0]});
  /* who waits, and where: looked at a few times a second */
  if (!(h.lk > G.t) || h.lk > G.t + 1) {
    h.lk = G.t + .25; let ch = 0;
    S.T.forEach((x, i) => {
      const L = heliWho(i), q = h.q.find(q => q[0] == i); if (L.length && !q) { h.q.push([i, G.t]); ch = 1 } if (q) { if (L.length) q[2] = G.t; else if (G.t - (q[2] || q[1]) > 9) { h.q = h.q.filter(v => v !== q); ch = 1 } }
      /* it hangs there with all its noise: what hunts them knows where they stand */
      if (h.k == 'hover' && h.i == i) for (const e of L) { e.fr = min(e.fr || 40, 5); e.fz = [e.pos[0], e.pos[2]] }
    });
    if (ch) modeSend({e: 'heli'});
  }
  if (h.k == 'hover') return heliHover(h, S);
  const w = h.q[0], ready = w && G.t - w[1] > (h.n || h.ab.length ? HC.wait2 : HC.wait);
  if (w && ready && h.ab.length < HC.seats && !(h.k == 'fly' && h.go) && !(h.k == 'off' && h.full && G.t < h.t + h.T)) return heliCome(h, w[0]);
  if (h.k == 'off' ? G.t < h.t + h.T && !(w && ready && !h.full) : G.t < h.t + h.T) return;
  /* what it was doing is done */
  if (h.k == 'fly' && h.go) return heliSet(h, {k: 'hover', t: h.t + h.T, T: 0, r: 0, go: 0});
  if (h.k == 'fly' && h.i >= 0) return heliSet(h, {k: 'look', t: h.t + h.T, T: 13 + random() * 9 + (w ? 30 : 0)});
  if (h.k == 'fly') return heliSet(h, {k: 'off', T: h.ab.length ? 14 + random() * 8 : 12 + random() * 16, full: h.ab.length ? 1 : 0, ab: [], a: heliFar(atan2(h.b[1], h.b[0]) + (random() - .5) * .7)});
  if (h.k == 'off' || random() < .55 && S.T.length > 1) {              // to a place it has not just been at, by way of the whole map
    const c = S.T.map((_, i) => i).filter(i => i != h.i0 || S.T.length < 2), i = w ? w[0] : c[floor(random() * c.length)]; return heliLook(h, i) }
  heliAway(h);
}
const heliFar = a => [cos(a) * (WR + 220), sin(a) * (WR + 220)];
/* the record changes: everybody is told */
function heliSet(h, o) { Object.assign(h, {t: G.t}, o); modeSend({e: 'heli'}) }
/* a leg from where it is now to b (at speed vb), as fast as sp */
function heliGo(h, b, vb, sp, o) {
  const [x, z, vx, vz] = h.k == 'off' ? [...h.a, 0, 0] : heliXZ(h, G.t), d = hypot(b[0] - x, b[1] - z), v = hypot(vx, vz), slow = (hypot(...vb) < 3 ? 1 : 0) + (v < 3 ? 1 : 0);
  /* (off the map it is already at speed) */
  const u = norm([b[0] - x, 0, b[1] - z]), va = h.k == 'off' ? [u[0] * sp, u[2] * sp] : [vx, vz], H = h.k == 'off' ? null : heliAt(G.t, h);
  const y0 = h.k == 'off' ? null : heliY(h, G.t), o_ = {k: 'fly', a: [x, z], va, b, vb, T: max(5, d / sp + (h.k == 'off' ? .5 : 0) + slow * 3.2), i0: h.i, ya: H ? H.yaw : atan2(u[0], u[2]), yb: atan2(vb[0], vb[1]), go: 0, r: 0, dy: 0, ...o};
  if (y0 != null) o_.dy = y0 - heliY({...h, ...o_, t: G.t}, G.t); heliSet(h, o_);
}
function heliLook(h, i) {
  const s = heliPlace(i), from = h.k == 'off' ? h.a : heliXZ(h, G.t), a = atan2(from[1] - s.f[2], from[0] - s.f[0]), w = random() < .5 ? -1 : 1, a0 = a + w * 1.1;   // onto the ring along its side
  heliGo(h, [s.f[0] + cos(a0) * HC.ring, s.f[2] + sin(a0) * HC.ring], [-sin(a0) * HC.ring * HC.turn * w, cos(a0) * HC.ring * HC.turn * w], HC.fast * (.8 + .2 * random()), {i, w, a0});
}
function heliCome(h, i) {
  const s = heliPlace(i), from = h.k == 'off' ? h.a : heliXZ(h, G.t), yb = atan2(s.f[0] - from[0], s.f[2] - from[1]);
  heliGo(h, heliOver({i, yb}), [0, 0], h.k == 'look' && h.i == i ? 11 : clamp(hypot(s.f[0] - from[0], s.f[2] - from[1]) / 17, HC.slow, 54), {i, go: 1, yb});
}
function heliAway(h) { const p = heliXZ(h, G.t), a = atan2(p[1], p[0]) + (random() - .5) * 2.4 + (h.ab.length ? 0 : PI * (random() < .5 ? 1 : 0)), b = heliFar(a), u = norm([b[0] - p[0], 0, b[1] - p[1]]), sp = h.ab.length ? 54 : HC.fast; heliGo(h, b, [u[0] * sp, u[2] * sp], sp, {i: -1}) }
function heliHover(h, S) {
  const t = G.t - h.t;
  if (h.r) {   // the rope is going up: it leaves
    if (G.t - h.r < 3.1) return;
    h.q = h.q.filter(q => q[0] != h.i || heliWho(h.i).length); const L = h.q.filter(q => q[0] != h.i); if (heliWho(h.i).length) h.q = [...L, [h.i, G.t]];   // (who is left here waits behind the others)
    return h.ab.length < HC.seats && L.length ? heliCome(h, L[0][0]) : heliAway(h) }
  /* those who are up */
  for (const x of [...h.up]) {
    const e = G.ents.find(q => q.id === x[0]), r = e && heliRise(x, G.t); if (!e || !alive(e)) { h.up = h.up.filter(q => q !== x); modeSend({e: 'heli'}); continue }
    if (r && r.q >= r.T) { h.up = h.up.filter(q => q !== x); h.ab.push(e.id); h.n++; h.last = G.t; e.hng = 0; escape(e) }
  }
  if (t < HC.settle + HC.rope) { h.last = G.t; return }
  /* the next one takes the rope: who stands nearest to it */
  const f = heliPlace(h.i).f, W = heliWho(h.i).sort((a, b) => dist2(a.pos, f) - dist2(b.pos, f)), room = HC.seats - h.ab.length - h.up.length;
  if (W.length && room > 0) {
    if (h.up.length && G.t - h.up[h.up.length - 1][1] < HC.gap) return;
    const e = W[0]; cancelAct(e); e.act = e.anim = null; e.seat = e.ov = e.lad = null; for (const k of ['tool', 'lt']) if (e[k]) dropItem(e, k);   // both hands for the rope
    if (e.state != 'ok') setState(e, 'ok'); h.up.push([e.id, r2(G.t), r2(e.pos[0]), r2(e.pos[2])]); modeSend({e: 'heli'}); return }
  if (h.up.length) return;
  /* nobody there now: it waits a moment for those who are nearly there */
  const near = room > 0 && hunters().some(e => alive(e) && !e.out && dist2(e.pos, f) < 45); if (G.t - (h.last || h.t) > (room > 0 ? near ? 14 : 5 : .8)) heliSet(h, {t: h.t, r: G.t});
}
/* over the wire (55 modeWire) and back */
const heliWire = h => h ? JSON.parse(JSON.stringify(h, (k, v) => k == 'lk' ? undefined : typeof v == 'number' ? round(v * 1e3) / 1e3 : v)) : null;
const heliTold = h => h && typeof h == 'object' && typeof h.k == 'string' && ['up', 'ab', 'q', 'a', 'va', 'vb'].every(k => Array.isArray(h[k])) ? h : null;
/* skipped, alone in the night: up at once */
function heliHurry(e) { const x = heliUp(e), r = x && heliRise(x, G.t); if (r && G.host) x[1] -= max(0, r.T - r.q) }
