/* ===== The search helicopter (owner messages 158, 159, 225 to 230 and 383; docs/work/rescue.md) =====
   One a night, and only when there is a way out by air (a 'reach' stage with esc: Escape, the end of some Objectives). It is there from
   early on and nobody calls it: it goes round the flares with its searchlight, comes down over them and looks, flies off over the
   forest for half a minute or more, and comes back. There is one place with flares (owner message 403). So it and its light show where the flares are.
   Reaching the flares is not yet a way out: people wait there until it comes and SEES them (heliSees: in its light, in the light of the
   flares or with a light of their own, with open sky over them). It sees people a little way off from the flares too. Then it lets
   the rope down and takes them, one after another, HC.seats at a time; while it sees more of them coming it waits. With
   somebody aboard it flies far out over the edge of the world and goes down behind it before it is gone; then it comes back.
   What it does is one small record, G.md.hl, the host's (sent with the mode's state, kept with the night, there for the
   next host). Where it is follows from the record and the night's clock alone (heliAt), so everybody sees the same:
     k 'off' it is away; 'fly' a leg from a to b (places on the map, va, vb the speeds there); 'look' round place i; 'hover' over place i
     t, T   when that began, how long it takes;  ya, yb  which way it points at the ends;  go: this leg ends hovering
     i      which place (-1 none, 9 beside the flares: at [x, z]), i0 the one before;  rm  legs over the forest still to fly;  lv  when each place was last looked at
     rs, r  since when the rope goes down, up again (0: it does not);  ab  who is aboard;  n  how many it has taken in all
     up     who is on the rope: [id, since, x, z] (where they stood);  q  where people wait: [place, since, last seen there]
     dp     1: the drop-offs of Objectives (owner message 412, 55f): it goes round those five places and nowhere else, looks only for people who have pieces,
            and lets a canister down for them (bx: how many pieces are in it) instead of taking people up
   Nothing here draws or sounds: 54i-heli-look, 54j-heli-ride (being picked up), 63d-audio-heli. */
const HC = {
  seats: 4, near: 9,             // people it takes at once, how near the rope they must stand (metres)
  side: 40, anyN: 6, again: 75, extra: 1, apart: 110, guard: 38, eye: 90, far_: 90, spot: 9.5, hold: 2.5, stops: 1, gap_: 30, lights: 200,  // how far beside the flares it takes somebody at a glance, anywhere else whom it has had in its light for so many looks (a quarter of a second each), not round the same spot again for so long, and with people aboard so many more stops, so far from the last; a monster so near the flares keeps it from lingering there; how far it sees people; how wide its light is on the ground
  /* (owner message 500: it gets people out before they are at the flares) far_ how far off it sees a light somebody carries, spot how wide its own light is, hold how long its light stays where
     it lost them behind a crown, stops how often between two visits to the flares it goes down for somebody in the woods, gap_ how far from them the rope may come down where there is no room over them, lights: a light from so far off draws it */
  far: 1250,                     // how far beyond the edge of the world it goes before it is gone
  fast: 38, slow: 27,            // metres a second: across the map, coming in
  away: 80,                      // with people aboard, and coming back for the others: as fast as it can (owner message 405: back after about a minute)
  over: 52,                      // over the ground everywhere on its way (the tallest trees are 45 m)
  ring: 30, turn: .34,           // going round a place: how wide, radians a second
  settle: 1.6, rope: 3.6, gap: 2.7,   // hovering: seconds until the rope goes down, for it to come down, between two people
  /* its size, in metres in its own frame (x to the side of the door, y up, z ahead; 54i draws it so): a rescue helicopter of 14 m */
  hook: [1.95, 1.02, .72],       // where the rope hangs from: the end of the hoist's arm over the door, well clear of the step and the skid
  rotor: 6.9, mast: 2.34,        // the main rotor: its radius, how high its disc is
  tail: [-.30, 1.55, -9.45, 1.25],   // the tail rotor: its middle, its radius
  hull: [1.57, -1.83, 1.64, 4.27, -10.1],   // half its width (the steps too), its bottom (the skids) and top (the engine), its nose and tail
  reach: 13.4,                   // from the rope to the farthest it reaches round its middle (the tail rotor), and some room
  cab: {floor: -.91, roof: .80, sill: 1.12, door: [-.72, 1.30, .667]/* from, to, its top */, step: [1.46, -1.345], seat: -.46, sx: -.68, z: [-.92, -.32, .28, .88]/* the four places on the bench */},
};
/* the times of one person on the rope: walks up, takes hold, is drawn up, comes in at the door and sits down */
const HR = {walk: 1.25, hold: 1.85, in: 2.6, up: h => clamp(h / 5, 3, 5.3)};

/* ---------- the places ---------- */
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
/* how high it has to be at 0, 4, 8 ... metres from x, z, clear of every tree: from the rope its rotor and tail reach HC.reach metres,
   beyond that it may come down steeply into a gap. (solids: only the pieces of the wood within 72 m) */
function heliTops(x, z) {
  const g = terrainH(x, z) + 15, L = [], seen = new Set(), N = 19, Y = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) solids(x + i * 36, z + j * 36, 1, c => { if (!seen.has(c)) { seen.add(c); for (const t of c.trees) { const d = hypot(t.x - x, t.z - z); if (d < 84) L.push([d, t.y + t.H + 4.8]) } } });
  for (let r = 4; r < 80; r += 8) for (let k = 0; k < 12; k++) L.push([r, surf(x + cos(k * TAU / 12) * r, z + sin(k * TAU / 12) * r, 1e3) + 5]);
  for (let n = 0; n < N; n++) { let y = g; for (const [d, h] of L) y = max(y, h - max(0, abs(d - n * 4) - HC.reach) * 1.3); Y.push(y) }
  return Y.map((y, i) => (Y[max(0, i - 1)] + 2 * y + Y[min(N - 1, i + 1)]) / 4).map((y, i) => max(y, Y[i]));
}
const heliNear = (s, d) => { const q = min(d / 4, s.Y.length - 1.001), i = floor(q), u = q - i; return lerp(s.Y[i], s.Y[i + 1], u * u * (3 - 2 * u)) };
/* over the woods: the highest ground about, and HC.over on top. It changes softly along the way */
function heliFloor(x, z) {
  const lim = WR - 30; let s = 0;
  for (let k = 0; k < 9; k++) { const R = k ? 34 : 0, a = k * TAU / 8; let u = x + cos(a) * R, w = z + sin(a) * R; const r = hypot(u, w); if (r > lim) { u *= lim / r; w *= lim / r } const h = terrainH(u, w); s += exp(h / 3) }
  return 3 * Math.log(s) + HC.over - 2;   // (the highest of them, and soft where another one becomes the highest)
}

/* ---------- where it is ---------- */
/* the stage it belongs to, with its places: only while there is a way out by air */
const heliStage = () => { const S = G.md && G.mp ? curStage() : null; return S && S.k == 'jobs' ? S.air || null : S && S.k == 'reach' && S.esc && heliNight(G.setup) ? S : null };
const heliPlace = (i, h = G.md && G.md.hl) => { const S = heliStage(), x = S && (i == 9 ? h && h.at && heliBeside(h.at) : S.T[i] || S.T[i < 0 ? -1 : 0]/* (a night from when there were up to three) */); return x ? heliSite(x) : null };
/* a place beside the flares, where somebody stands (kept: it is asked for all the time) */
const HBES = new Map();
function heliBeside(at) { const k = G.setup.seed + '|' + at[0] + '|' + at[1]; let x = HBES.get(k); if (!x) { if (HBES.size > 20) HBES.clear(); HBES.set(k, x = {p: [at[0], terrainH(at[0], at[1]), at[1]]}) } return x }
/* on a leg at u (0..1): [x, z, speed x, speed z] */
function heliLeg(h, u) {
  const T = h.T, u2 = u * u, u3 = u2 * u, A = 2 * u3 - 3 * u2 + 1, B = u3 - 2 * u2 + u, C = 3 * u2 - 2 * u3, D = u3 - u2, a = 6 * u2 - 6 * u, b = 3 * u2 - 4 * u + 1, d = 3 * u2 - 2 * u;
  return [0, 1].map(k => A * h.a[k] + B * T * h.va[k] + C * h.b[k] + D * T * h.vb[k]).concat([0, 1].map(k => (a * h.a[k] + b * T * h.va[k] - a * h.b[k] + d * T * h.vb[k]) / T));
}
/* [x, z, vx, vz] at time t */
function heliXZ(h, t) {
  if (h.k == 'fly') return heliLeg(h, clamp((t - h.t) / h.T));
  const p = heliPlace(h.i, h); if (!p) return [...(h.b || [0, 0]), 0, 0];
  if (h.k == 'look') { const w = HC.turn * h.w, a = h.a0 + (t - h.t) * w; return [p.f[0] + cos(a) * HC.ring, p.f[2] + sin(a) * HC.ring, -sin(a) * HC.ring * w, cos(a) * HC.ring * w] }
  return [...heliOver(h), 0, 0];
}
/* where its middle is when the rope hangs over the foot of place i, pointing along yb */
function heliOver(h) { const p = heliPlace(h.i, h), y = h.yb || 0, c = cos(y), s = sin(y), [u, , w] = HC.hook; return p ? [p.f[0] - (c * u + s * w), p.f[2] - (-s * u + c * w)] : [0, 0] }
/* how high at time t: over the woods, and low over a place when it is slow there. Along a leg it is smoothed over the seconds
   before and after, so that a ridge under it is flown over and not jumped over */
function heliY(h, t) {
  const go = h.k == 'fly', W = go ? min(1.6, hypot(...h.va) > 3 ? 9 : t - h.t, h.i < 0 ? 9 : h.t + h.T - t) : 0/* (past the ends of a leg that others follow: straight on) */, S = heliStage(); let sum = 0, n = 0;
  for (let q = W > .02 ? -3 : 0; q <= (W > .02 ? 3 : 0); q++) {
    const T_ = t + q / 3 * W, over = go ? T_ - clamp(T_, h.t, h.t + h.T) : 0, [x0, z0, vx, vz] = heliXZ(h, T_), x = x0 + vx * over, z = z0 + vz * over, sl = 1 - smooth(10.5, 48, hypot(vx, vz)); let y = heliFloor(x, z);
    if (sl > 0) for (const T of h.at ? [...S.T, heliBeside(h.at)] : S.T) { const p = heliSite(T), d = hypot(x - p.f[0], z - p.f[2]); if (d < 74) y = lerp(y, min(y, heliNear(p, d)), sl * (1 - smooth(38, 74, d))) }
    y = lerp(y, -260, smooth(WR + 380, WR + HC.far - 80, hypot(x, z)));   // (out over the edge it goes down behind the world)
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
  const q = smooth(1, 30, gs); let yaw = h.k == 'look' ? atan2(gx, gz) : h.yb || 0;
  if (h.k == 'fly') {
    /* (all of its angles counted from the way the leg goes as a whole: so it never turns the other way round all at once) */
    const D = atan2(h.b[0] - h.a[0], h.b[1] - h.a[1]), A = y => D + wrapA(y - D), by = (y, v) => { if (hypot(v[0], v[1]) < 3) return A(y); const w = A(atan2(v[0], v[1])); return w + wrapA(y - w) };
    const y0 = by(h.ya, h.va), y1 = lerp(y0, by(h.yb, h.vb), smooth(.15, .85, clamp((t - h.t) / h.T))); yaw = lerp(y0, lerp(y1, A(atan2(gx, gz)), q), smooth(0, 1.2, t - h.t));   // (a new leg begins the way it pointed)
  }
  const ax = (b[2] - a[2]) / (2 * E), az = (b[3] - a[3]) / (2 * E), c = cos(yaw), s = sin(yaw), f = ax * s + az * c, l = ax * c - az * s;
  const n = hov, bob = [sin(t * .9) * .22 * n, sin(t * 1.27 + 1) * .2 * n, sin(t * .73 + 2) * .22 * n];
  const p = [x + bob[0], heliY(h, t) + bob[1], z + bob[2]];
  const pitch = clamp(f * .055 + sp * .0042, -.3, .32) + .012 * sin(t * 1.1) * n, roll = clamp(-l * .075, -.5, .5) + .016 * sin(t * .8 + 2) * n;
  return {p, v: [vx, 0, vz], sp, yaw, pitch, roll, R: rotYXZ(yaw, pitch, roll), hov, k: h.k, i: h.i};
}
/* its own frame to the world */
const heliW = (H, o) => add(H.p, m3v(H.R, o));
/* how long the rope takes to come down at place p: a canister is let down fast */
const heliRopeT = (h, p) => h.dp ? clamp((p.y - p.f[1]) / 11, 1.8, 3.6) : HC.rope;
/* What strikes the rope sets it swinging (owner messages 415, 416). h.kk has the last few blows, [when, x, z, how far it is yanked up]; from them and
   the clock alone every page works out the same swing. It is worked out and not simulated: it begins softly, can never go further than most and up
   (metres) however hard or often it is struck, and always hangs still again within end seconds. */
const ROPE = {w: 1.7, c: 2.2, end: 9, amp: .42, most: 4, up: 4, still: .6};
function heliSway(h, t) {
  let x = 0, z = 0, y = 0; if (h.kk) for (const [t0, vx, vz, l] of h.kk) {
    const q = t - t0; if (!(q > 0 && q < ROPE.end)) continue; const a = exp(-q / ROPE.c) * sin(ROPE.w * q) * smooth(ROPE.end, ROPE.end - 2.5, q), T = 1.5 + .4 * l; x += vx * a; z += vz * a; if (q < T) y += l * sin(PI * q / T) ** 2 }
  if (!x && !z && !y) return null; const k = ROPE.most / hypot(ROPE.most, x, z); let f = 1;
  /* (whoever takes hold of it at the bottom holds it still until they are well off the ground) */
  for (const u of h.up) { const q = t - u[1]; f *= 1 - smooth(HR.walk - .15, HR.hold - .1, q) * (1 - smooth(HR.hold, HR.hold + 3, q)) }
  return [x * k * f, y * ROPE.up / hypot(ROPE.up, y) * f, z * k * f];
}
/* does it hang still enough to take hold of: how wide it still swings, not where it is just now */
function heliStill(h, t = G.t) { let w = 0; for (const [t0, vx, vz, l] of h.kk || []) { const q = t - t0; if (!(q > -.1 && q < ROPE.end)) continue; w += hypot(vx, vz) * exp(-max(0, q) / ROPE.c) * smooth(ROPE.end, ROPE.end - 2.5, q); if (l > .35 && q < 1.5 + .4 * l) return false } return w < ROPE.still }
/* struck with v (m/s) at the part at of its length (0 under the hoist, 1 the end), by the host. false: it is too soon after the last blow */
function heliKick(v, at, lift = 1) {
  const h = G.md && G.md.hl, s = hypot(v[0], v[2]); if (!h || h.k != 'hover' || !h.rs || h.r || s < .5) return false;
  const L = (h.kk || []).filter(k => G.t - k[0] < ROPE.end && k[0] <= G.t + .1); if (L.length > 2 || L.some(k => G.t - k[0] < .8)) return false;
  const a = ROPE.amp * min(1, 11 / s) * (.35 + .65 * at); h.kk = [...L, [r2(G.t), r2(v[0] * a), r2(v[2] * a), r2(clamp((s - 4) * .4, 0, 3.6) * at * lift * (h.up.length ? .3 : 1))]]; modeSend({e: 'heli'}); return true;
}
/* how far down the rope is (0 up in the cabin .. 1 on the ground) and where its ends are */
/* a canister at the end of it (Objectives) hangs free, its bottom about hang over the ground: slowly up and down, as the helicopter does (at times one has to kneel for it, or to wait a moment); after
   a yank it sinks lower than that for a moment (55f PCAN, pcTin) */
const canAt = (h, t) => { let y = PCAN.hang + PCAN.len + .40 * sin(t * .31) + .22 * sin(t * .83 + 1); for (const [t0, , , l] of h.kk || []) { const T = 1.5 + .4 * l, q = t - t0 - T; if (q > 0 && q < 1.8) y -= min(.30 * l, .95) * sin(PI * q / 1.8) ** 2 } return [.13 * sin(t * .8), y, .11 * sin(t * .66 + 2)] };
function heliRope(t, h = G.md && G.md.hl, H = heliAt(t, h)) {
  if (!H || h.k != 'hover' || !h.rs) return null; const p = heliPlace(h.i, h); if (!p) return null;
  const top = heliW(H, HC.hook), q = smooth(0, 1, (t - h.rs) / heliRopeT(h, p)) * (h.r ? 1 - smooth(0, 1, (t - h.r) / 3) : 1), c = h.dp ? canAt(h, t) : [0, .02, 0], y = lerp(top[1], p.f[1] + c[1], q);
  const foot = [lerp(top[0], p.f[0] + c[0], q), y, lerp(top[2], p.f[2] + c[2], q)], w = h.kk && heliSway(h, t); if (!w && !(h.dp && h.kk)) return {top, foot, q};
  if (w) for (let i = 0; i < 3; i++) foot[i] += w[i] * q; foot[1] = min(max(foot[1], lerp(top[1], terrainH(foot[0], foot[2]) + .02 + (h.dp ? PCAN.len : 0), q)), top[1]); return {top, foot, q, w};
}

/* ---------- somebody on the rope ---------- */
/* who is on it: their entry [id, since, x, z], or null. (asked for everybody every step: nearly always there is nobody) */
const heliUp = e => { const L = G.md && G.md.hl && G.md.hl.up; if (L && L.length && e && !e.mon && !e.out) for (const x of L) if (x[0] === e.id) return x; return null };
/* which of the four places on the bench is theirs: in the order they came up (-1: they are not aboard nor on the way) */
const heliSeat = (e, h = G.md && G.md.hl) => { if (!h) return -1; const i = h.ab.indexOf(e.id); if (i >= 0) return i % 4; const j = h.up.findIndex(x => x[0] === e.id); return j < 0 ? -1 : (h.ab.length + j) % 4 };
/* their feet, when they hang right under the hoist: the hands a little under its hook, whoever is tall hangs lower */
const heliHung = k => HC.hook[1] - .17 - 1.98 * k;
/* where they are at time t: {p: their feet (on the way in: under their hips), yaw, u: how far they are up (0..1), g: 0 still walking .. 1 hanging on, w: walking,
   T: all of it, in: how far they are in at the door (0..1), rope: where the rope is, k: their size, s: seconds since they reached the door (54j heliSpec)} */
function heliRise(x, t, h = G.md && G.md.hl) {
  const s = heliPlace(h.i, h), H = heliAt(t, h), R = heliRope(t, h, H); if (!s || !H || !R) return null;
  const e = G.ents.find(e => e.id === x[0]), sz = e ? sizeOf(e) : 1, f = s.f, hh = max(6, s.y - 1.1 - f[1]), Tu = HR.up(hh), T = HR.hold + Tu + HR.in, q = t - x[1], w = smooth(0, HR.walk, q), k = clamp((q - HR.hold) / Tu), u = k < .25 ? k * k * 8 / 3 : k > .75 ? 1 - (1 - k) ** 2 * 8 / 3 : (k - .125) * 4 / 3;   // (it takes them up gently and brings them gently to a stop at the door)
  const yaw = H.yaw - PI / 2, from = [x[2], 0, x[3]], d = hypot(f[0] - from[0], f[2] - from[2]);
  /* they stand .27 m behind the rope and look at it; once off the ground they turn slowly with it, and face the door when they are up */
  const top = R.top[1] - HC.hook[1] + heliHung(sz), y0 = f[1], y_ = lerp(y0, top, u), v = clamp((y_ - y0) / max(1, R.top[1] - y0)), W = R.w && q > HR.hold ? mul(R.w, 1 - v) : [0, 0, 0]/* (it swings, and they with it) */, y = y_ + W[1], rx = lerp(f[0], R.top[0], v) + W[0], rz = lerp(f[2], R.top[2], v) + W[2];
  let yw = d > .5 ? yaw + wrapA(atan2(f[0] - from[0], f[2] - from[2]) - yaw) * (1 - smooth(.7, 1, w)) : yaw; const sp = sin(k * PI) ** 2; yw += sp * .9 * sin(q * .8 + x[0]);
  const hx = rx - sin(yw) * .27, hz = rz - cos(yw) * .27, sway = sp * .10;
  let p = [lerp(from[0], hx, w) + sin(q * 1.7) * sway, w < 1 ? surf(lerp(from[0], hx, w), lerp(from[2], hz, w), y0 + .6) : y, lerp(from[2], hz, w) + cos(q * 1.4) * sway];
  /* in at the door: a foot on the sill, over it, to their place on the bench (54j says how) */
  const r = {p, yaw: yw, u, g: smooth(HR.walk - .15, HR.hold - .1, q), w: q < HR.walk && d > .35 ? d / HR.walk : 0, q, T, in: clamp((q - HR.hold - Tu) / HR.in), s: max(0, q - HR.hold - Tu), rope: [rx, rz], k: sz};
  if (r.in > 0 && e) { r.p0 = p; const S = heliIn(e, r, H, max(0, heliSeat(e, h))); r.p = heliW(S.F, [S.pel[0], lerp(S.pel[1] - .93 * sz, HC.cab.floor, r.in), S.pel[2]]); r.yaw = H.yaw + S.yaw }
  return r;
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
  /* whoever is aboard is seen there, on the bench behind the open door, for as long as it is near: only in the picture (heliHome) */
  const h_ = G.md && G.md.hl, H = h_ && h_.ab.length && G.phase == 'play' ? heliAt(G.t) : null, on = H && CAMV.pos && dist(H.p, CAMV.pos) < 110;
  for (const e of G.ents) if (e.out && !e.mon) { const i = on ? h_.ab.indexOf(e.id) : -1; if (i < 0) { e.hab = null; continue }
    e.hab = {H, i: i % 4}; const C = HC.cab; Object.assign(e, {pos: heliW(H, [C.sx, C.floor, C.z[i % 4]]), yaw: H.yaw + PI / 2, look: H.yaw + PI / 2, vel: mul(H.v, .15)/* (their clothes in the wind) */, pitch: 0, ground: true, hng: 0, anim: null}) }
  for (const e of G.ents) { if (e.mon || !e.hng && !(G.md && G.md.hl && G.md.hl.up && G.md.hl.up.length)) continue; const x = heliUp(e), r = x && e.state == 'ok' ? heliRise(x, G.t) : null; if (r) heliPut(e, r); else e.hng = 0 }
}

/* before the next step of the night they are out of the woods again, as they really are (55 escape): nothing finds them up there */
function heliHome() { for (const e of G.ents) if (e.hab) { e.hab = null; e.pos = [e.pos[0], -400, e.pos[2]] } }

/* ---------- the host, every step ---------- */
const heliCan = e => alive(e) && !e.kst && !e.left && (e.state == 'ok' || e.state == 'crawl') && !(e.under > 0);
/* who stands where the rope comes down at place i and can be taken */
function heliWho(i) { const s = heliPlace(i); return s ? hunters().filter(e => heliCan(e) && hypot(e.pos[0] - s.f[0], e.pos[2] - s.f[2]) < HC.near && abs(e.pos[1] - s.f[1]) < 4 && !(e.fl > .3)/* (just struck: not straight back on) */ && !heliUp(e)) : [] }
const heliBusy = () => !!(G.md && G.md.hl && G.md.hl.up && G.md.hl.up.length);
/* the flares nearest to somebody: [which, how far] */
const heliFlares = p => { let b = [-1, 1e9]; heliStage().T.forEach((x, i) => { const d = hypot(x.p[0] - p[0], x.p[2] - p[2]); if (d < b[1]) b = [i, d] }); return b };
/* somebody with a light of their own */
const heliLit = e => !!(e.lt && e.lt.lit || e.fh && e.fh.lit);
/* where the rope can come down for somebody at p: over them, or else the nearest gap; null: nowhere near */
function heliRoom(p, R = HC.gap_) {
  for (let i = 0; i < 70; i++) { const d = i ? 2.5 + (R - 2.5) * sqrt(i / 70) : 0, x = r1(p[0] + cos(i * 2.4) * d), z = r1(p[2] + sin(i * 2.4) * d); if (!spotOK(x, z) || rimDist(x, z) > -25 || abs(terrainH(x, z) - p[1]) > 9) continue; const q = heliSite(heliBeside([x, z])); if (q.y - q.f[1] < 48) return [x, z] }
  return null;
}
/* does whoever flies it see e from H (heliAt)? Near enough, not under a roof or in the water, some light on them, and no crown of a
   living tree in between. Right at the flares only a roof hides anybody: that is where it looks, and it is bright there */
function heliSees(H, h, e) {
  const d = hypot(H.p[0] - e.pos[0], H.p[2] - e.pos[2]); if (d > (heliLit(e) ? HC.far_ : HC.eye) || !heliCan(e) || wxUnder(e.pos)) return false;
  const [, fd] = heliFlares(e.pos); if (fd < 9) return true;
  const L = heliAim(H, h, G.t); if (!(fd < 14 || heliLit(e) || hypot(L[0] - e.pos[0], L[2] - e.pos[2]) < HC.spot)) return false;
  const y = e.pos[1] + 1.4, u = [(H.p[0] - e.pos[0]) / max(1, H.p[1] - y), (H.p[2] - e.pos[2]) / max(1, H.p[1] - y)]; let free = 1;
  solids(e.pos[0], e.pos[2], 34, c => { if (free) for (const t of c.trees) { if (TREES[t.sp].dead) continue;
    for (const k of [.5, .7, .88]) { const h_ = t.y + t.H * k - y; if (h_ > 0 && hypot(e.pos[0] + u[0] * h_ - t.x, e.pos[2] + u[1] * h_ - t.z) < t.H * .085 * (1.5 - k)) { free = 0; return } } } });
  return !!free;
}
/* a monster waits at the flares i and nobody it could take is there */
const heliGuard = i => { const s = heliPlace(i); return !!s && monsters().some(m => alive(m) && dist2(m.pos, s.f) < HC.guard) && !hunters().some(e => heliCan(e) && dist2(e.pos, s.f) < 16) };
/* an AI person goes to where it hangs for them, or comes down for them, away from the flares */
function heliTo(e) { const h = G.md && G.md.hl; if (!h || h.i != 9 || !(h.k == 'hover' && h.rs && !h.r || h.k == 'fly' && h.go) || h.ab.length + h.up.length >= HC.seats) return null; const s = heliPlace(9); return s && dist2(s.f, e.pos) < 45 ? s.f : null }
/* is somebody on the way to place s: near it and nearer than a moment ago (h.nr: how far everybody was) */
function heliComing(h, s, R = 65) { let n = 0; for (const e of hunters()) { if (!alive(e) || e.out || e.kst || heliUp(e)) continue; const d = dist2(e.pos, s.f), q = (h.nr ||= {})[e.id]; if (d < R && (d < HC.near + 3 || q && q[1] - d > 1.2)) n++; if (!q || G.t - q[0] > 2.5 || G.t < q[0]) h.nr[e.id] = [G.t, d] } return n }

function heliStep(dt) {
  const D = G.md, S = heliStage(); if (!S) { if (D.hl) D.hl = null; return }
  const h = D.hl || (D.hl = {...(S.dp ? {dp: 1} : {}), k: 'off', t: G.t, T: 2 + random() * 5, i: -1, i0: -1, rm: 0, lv: S.T.map(() => -1e3), up: [], ab: [], q: [], n: 0, rs: 0, r: 0, a: heliFar(random() * TAU), va: [0, 0], b: null, vb: [0, 0]});
  if (!(h.lk > G.t) || h.lk > G.t + 1) { h.lk = G.t + .25; const to = heliWatch(h, S); if (to != null) return heliCome(h, to) }
  if (h.k == 'hover') { heliTouch(h, dt); return heliHover(h, S) }
  if (G.t < h.t + h.T) return;
  /* what it was doing is done */
  if (h.k == 'fly' && h.go) return heliSet(h, {k: 'hover', t: h.t + h.T, T: 8 + random() * 5, rs: h.sn ? G.t + (h.dp ? .5 : HC.settle) : 0, r: 0, go: 0, sn: 0});
  if (h.dp) return h.k == 'fly' && h.i >= 0 ? heliSet(h, {k: 'look', t: h.t + h.T, T: 6 + random() * 3}) : heliLook(h, heliNext(h, S, 1));   // (from one drop-off straight to the next)
  /* (a monster by the flares and nobody there to take: it does not hang about, and looks for people in the woods instead: owner message 411) */
  const cp = (h.k == 'fly' || h.k == 'look') && h.i >= 0 && h.i != 9 && heliGuard(h.i);
  if (h.k == 'fly' && h.i >= 0) return heliSet(h, {k: 'look', t: h.t + h.T, T: cp ? 5 + random() * 3 : 16 + random() * 8});
  if (h.k == 'look' && cp) { h.cp = 1; h.rm = 4 + (random() < .5 ? 1 : 0); return heliRoam(h) }
  if (h.k == 'fly' && h.ab.length) return heliSet(h, {k: 'off', T: 3 + random() * 3, xs: 0, tr: null, ab: [], a: heliFar(atan2(h.b[1], h.b[0]) + (random() - .5) * .5)});
  if (h.k == 'look') return heliCome(h, h.i, 1);                        // down over the flares, to look closer
  if (h.k == 'fly' && h.rm > 0 && !h.q.some(q => G.t - q[1] > 20)) { h.rm--; return heliRoam(h) }   // (flames and torches at the flares are seen from afar: it does not leave people there for long)
  heliLook(h, heliNext(h, S));
}
/* somebody with pieces who can put them in: with a hand to do it, and their player there */
const heliDrops = e => heliCan(e) && !e.away && arms(e) > 0 && pcLoad(e).length > 0;
/* a few times a second: who waits where, and does it see anybody it can take? Then: which place it goes down at (9: beside the flares) */
function heliWatch(h, S) {
  let ch = 0; const H = heliAt(G.t);
  /* (who stood under the canister and put nothing in does not keep it there while others wait at other flares) */
  const held = e => G.t < ((h.sk ||= {})[e.id] || 0), W = h.dp ? hunters().filter(heliDrops) : [], D = W.some(e => !held(e) && heliFlares(e.pos)[1] < 16) ? W.filter(e => !held(e)) : W;
  S.T.forEach((x, i) => {
    const s = heliSite(x), n = (h.dp ? D : hunters()).some(e => heliCan(e) && dist2(e.pos, s.f) < 16), q = h.q.find(q => q[0] == i);
    if (n && !q) { h.q.push([i, r2(G.t), r2(G.t)]); ch = 1 } if (q) { if (n) q[2] = r2(G.t); else if (G.t - q[2] > 12) { h.q = h.q.filter(v => v !== q); ch = 1 } }
  });
  let to = null, best = 1e9;
  if (h.dp) {
    if (H && !(h.k == 'fly' && h.go && h.sn) && !(h.k == 'hover' && (h.rs || h.r))) for (const e of hunters()) {
      const on = D.includes(e) && heliSees(H, h, e); e.hsn = on ? (e.hsn || 0) + 1 : 0; const [i, d] = heliFlares(e.pos); if (e.hsn > 3 && d < 24 && d < best) { best = d; to = i } }
  } else {
  /* (with people aboard and room for more: it stops for somebody it sees as it goes, but not for ever) */
  const may = H && !h.up.length && h.ab.length < HC.seats && !(h.k == 'fly' && (h.go && h.sn || h.ab.length && ((h.xs || 0) >= HC.extra || hypot(H.p[0], H.p[2]) > WR - 30 || h.ls && hypot(H.p[0] - h.ls[0], H.p[2] - h.ls[1]) < HC.apart))) && !(h.k == 'hover' && (h.rs || h.r)) && !(h.k == 'fly' && h.i0 == 9 && G.t - h.t < 6)/* (first up out of the gap it was in) */; let tr = null;
  if (may) for (const e of hunters()) {
    /* a glance is not enough: a second or so of it */
    const sees = heliSees(H, h, e); if (sees) e.hst = G.t; const see = sees || e.id === h.tr && heliCan(e) && !wxUnder(e.pos) && G.t - (e.hst || -9) < HC.hold && G.t >= (e.hst || 0)/* (a crown goes by between them: its light stays there) */; e.hsn = see ? (e.hsn || 0) + (sees ? 1 : 0) : 0; const [i, d] = heliFlares(e.pos), s = heliSite(S.T[i]), off = d > HC.side;
    /* anywhere else (owner message 410): a light down there, or somebody in its own, and it keeps its light on them; whom it still has in it after a moment and a half it goes down to */
    if (off && ((h.fs || 0) >= (h.cp ? HC.stops + 2 : HC.stops) || G.t < ((h.sk ||= {})[e.id] || 0) || rimDist(e.pos[0], e.pos[2]) > -25)) continue; if (off && see && (!tr || e.id === h.tr)) tr = e;
    if (e.hsn < (off ? HC.anyN : 5) || d >= best || off && e.id !== h.tr) continue;
    let at = i; if (dist2(e.pos, s.f) > HC.near + 2) { const p = heliRoom(e.pos, off ? HC.gap_ : 1); if (p) at = p; else if (off) { h.sk[e.id] = G.t + 8; continue } }
    best = d; to = at;
  }
  if (may && (h.tr ?? null) !== (tr && tr.id)) { h.tr = tr && tr.id; ch = 1 }
  }
  if (h.k == 'hover' && h.rs) for (const e of heliWho(h.i)) { e.fr = min(e.fr || 40, 5); e.fz = [e.pos[0], e.pos[2]] }   // it hangs there with all its noise: what hunts them knows where they stand
  if (ch) modeSend({e: 'heli'});
  if (to == null) return null; h.sn = 1; if (h.ab.length) h.xs = (h.xs || 0) + 1; if (Array.isArray(to)) { heliWas = [h, G.t, heliY(h, G.t)]; h.at = to; if (heliFlares([to[0], 0, to[1]])[1] > HC.side) h.fs = (h.fs || 0) + 1; to = 9 }
  if (h.k == 'hover' && h.i == to) { heliSet(h, {t: h.t, rs: G.t, sn: 0}); return null }
  return to;
}
/* which flares next: where people have waited longest, else those it has not looked at for longest */
function heliNext(h, S, soon) { const q = h.q.filter(q => G.t - q[2] < 5 && !(soon && h.q.length > 1 && q[0] == h.i))[0]; if (q) return q[0]; let b = 0; S.T.forEach((_, i) => { if ((h.lv[i] ?? -1e3) < (h.lv[b] ?? -1e3)) b = i }); return b }
const heliFar = a => [cos(a) * (WR + HC.far), sin(a) * (WR + HC.far)];
/* the record changes: everybody is told */
function heliSet(h, o) { Object.assign(h, {t: G.t}, o); modeSend({e: 'heli'}) }
/* how high it was just before it was told of a new place beside the flares: from there it goes down to it, without a jolt */
let heliWas = null;
/* a leg from where it is now to b (at speed vb), as fast as sp */
function heliGo(h, b, vb, sp, o) {
  /* (from where the last leg ended, if it ended within this very step: no hitch between two legs) */
  const e = h.t + h.T, t = h.k != 'hover' && h.k != 'off' && G.t >= e && G.t - e < .5 ? e : G.t, off = h.k == 'off', [x, z, vx, vz] = off ? [...h.a, 0, 0] : heliXZ(h, t), d = hypot(b[0] - x, b[1] - z), v = hypot(vx, vz), slow = (hypot(...vb) < 3 ? 1 : 0) + (v < 3 && !off ? 1 : 0);
  /* (off the map it is already at speed) */
  const u = norm([b[0] - x, 0, b[1] - z]), va = off ? [u[0] * sp, u[2] * sp] : [vx, vz], H = off ? null : heliAt(t, h), y0 = off ? null : heliWas && heliWas[0] === h && heliWas[1] === G.t ? heliWas[2] : heliY(h, t), back = off || v < 3 ? 0 : (1 - (vx * u[0] + vz * u[2]) / v) * v / 6 /* (a wide turn when it lies behind it) */, at = o.i != 9 && h.i != 9 && h.i0 != 9 ? null : h.at;
  const n = {k: 'fly', t, a: [x, z], va, b, vb, T: max(5, d / sp + slow * 3.2 + back), i0: h.i, ya: H ? H.yaw : atan2(u[0], u[2]), yb: atan2(vb[0], vb[1]), go: 0, rs: 0, r: 0, dy: 0, at, ...o};
  if (y0 != null) n.dy = y0 - heliY({...h, ...n}, t); heliSet(h, n);
}
function heliLook(h, i) {
  const s = heliPlace(i), from = h.k == 'off' ? h.a : heliXZ(h, G.t), a = atan2(from[1] - s.f[2], from[0] - s.f[0]), w = random() < .5 ? -1 : 1, a0 = a + w * 1.1;   // onto the ring along its side
  h.fs = 0; h.cp = 0; h.lv[i] = r2(G.t); h.rm = 3 + (random() < .5 ? 1 : 0);   /* (one goes by as it leaves the flares: two or three over the forest before it is back; there is only one place to look) */ heliGo(h, [s.f[0] + cos(a0) * HC.ring, s.f[2] + sin(a0) * HC.ring], [-sin(a0) * HC.ring * HC.turn * w, cos(a0) * HC.ring * HC.turn * w], h.k == 'off' ? HC.away : HC.fast, {i, w, a0});
}
function heliCome(h, i, quiet) {
  const s = heliPlace(i), from = h.k == 'off' ? h.a : heliXZ(h, G.t), d = hypot(s.f[0] - from[0], s.f[2] - from[1]), yb = d > 4 ? atan2(s.f[0] - from[0], s.f[2] - from[1]) : h.yb || 0, o = {i, go: 1, yb, sn: quiet ? 0 : 1};
  heliGo(h, heliOver({...h, ...o}), [0, 0], d < 110 ? h.dp ? 15 : 11 : HC.slow, o);
}
/* a leg from a that goes by about 20 m beside somebody and well on past them (never a short one: it does not turn on the spot) */
function heliOverfly(a, p) { const u = norm([p[0] - a[0], 0, p[2] - a[1]]), d = hypot(p[0] - a[0], p[2] - a[1]), l = max(360, d + 90), s = (random() < .5 ? -1 : 1) * 20 * l / max(60, d); return [a[0] + u[0] * l + u[2] * s, a[1] + u[2] * l - u[0] * s] }
/* off over the forest, looking about, by a place well away from here and well inside the world, ahead of it rather than behind; it leaves
   that place toward the flares that are next */
function heliRoam(h) {
  const [x, z, vx, vz] = heliXZ(h, G.t), v = hypot(vx, vz) || 1, n = heliPlace(heliNext(h, heliStage(), 1)).f; let b = null, bs = -1e9;
  /* (a light somebody carries under the open sky is seen from far off: now and then it goes that way rather than another. And one leg in six it has a feeling where somebody
     without one could be, and searches there with its own light) */
  const W = hunters().filter(e => heliCan(e) && !(G.t < ((h.sk || {})[e.id] || 0)) && !wxUnder(e.pos)), c = random(), L = c < .1 ? W.filter(e => heliLit(e) && hypot(e.pos[0] - x, e.pos[2] - z) < HC.lights) : c > .84 && W.length ? [W[floor(random() * W.length) % W.length]] : [];
  for (let k = 0; k < 16 + L.length * 2; k++) {
    const e = k > 15 && L[(k - 16) >> 1], a = random() * TAU, r = lerp(.15, .8, random()) * WR, q = e ? heliOverfly([x, z], e.pos) : [cos(a) * r, sin(a) * r], d = hypot(q[0] - x, q[1] - z), far = hypot(n[0] - q[0], n[2] - q[1]);
    const s = -max(0, 330 - d) - max(0, d - 640) - max(0, 200 - far) - max(0, far - 800) * .5 + (v > 3 ? 160 * min(.3, ((q[0] - x) * vx + (q[1] - z) * vz) / (d * v)) : 0) + random() * 60 + (e && hypot(q[0], q[1]) < WR * .84 ? 260 : 0); if (s > bs) { bs = s; b = q }
  }
  /* (the flares lie behind it as a rule: it comes round in a wide turn and never stops to turn on the spot) */
  const u = norm([n[0] - b[0], 0, n[2] - b[1]]), l = norm([b[0] - x, 0, b[1] - z]), k = u[0] * l[0] + u[2] * l[2], w = k > .2 ? u : norm(add(mul(norm(sub(u, mul(l, k - .001))), 1), mul(l, .25)));
  heliGo(h, b, [w[0] * 24, w[2] * 24], 32, {i: -1});
}
/* with people aboard: straight out over the edge that is nearest ahead of it, and far beyond */
function heliAway(h) { const p = heliXZ(h, G.t), b = heliFar(atan2(p[1], p[0]) + (random() - .5) * .9), u = norm([b[0] - p[0], 0, b[1] - p[1]]), sp = HC.away; heliGo(h, b, [u[0] * sp, u[2] * sp], sp, {i: -1}) }
/* over a drop-off with the canister down: for who has pieces and is there or comes, not for ever; then up with it and on to the next */
const heliLoads = (s, R) => hunters().filter(e => heliDrops(e) && dist2(e.pos, s.f) < R);
function heliDrop(h, S) {
  const s = heliPlace(h.i), next = () => { if (!h.bx) for (const e of heliLoads(s, 30)) (h.sk ||= {})[e.id] = G.t + 60; h.bx = 0; heliLook(h, heliNext(h, S, 1)) };
  if (!h.rs) { if (G.t > h.t + h.T) next(); return }
  if (h.r) { if (G.t - h.r > 3.1) next(); return }
  if (G.t < h.rs + heliRopeT(h, s)) { h.last = G.t; return }
  const L = heliLoads(s, 30), near = L.some(e => dist2(e.pos, s.f) < 6), come = L.some(e => { const d = dist2(e.pos, s.f), q = (h.nr ||= {})[e.id]; if (!q || G.t - q[0] > 2.5 || G.t < q[0]) h.nr[e.id] = [G.t, d]; return q && q[1] - d > .8 });
  if (near || come || h.kk && !heliStill(h)/* (struck: it hangs still first) */) h.cm = G.t; if (G.t - max(h.last || 0, h.cm || 0) > (h.bx ? 1.6 : 4) || G.t - h.rs > (L.some(e => e.use && e.use.k == 'mode') ? 60 : 40)) heliSet(h, {t: h.t, r: G.t});
}
function heliHover(h, S) {
  if (h.dp) return heliDrop(h, S);
  if (!h.rs) { if (G.t > h.t + h.T) { h.rm--; heliRoam(h) } return }     // it saw nobody
  if (h.r) {   // the rope is going up: it leaves, and those who are still here wait until it is back
    if (G.t - h.r < 3.1) return; if (h.ab.length) return heliAway(h); return heliRoam(h) }
  /* those who are up */
  for (const x of [...h.up]) {
    const e = G.ents.find(q => q.id === x[0]), r = e && heliRise(x, G.t); if (!e || !alive(e)) { h.up = h.up.filter(q => q !== x); modeSend({e: 'heli'}); continue }
    if (r && r.q >= r.T) { h.up = h.up.filter(q => q !== x); h.ab.push(e.id); h.n++; h.last = G.t; e.hng = 0; escape(e) }
  }
  if (G.t < h.rs + HC.rope) { h.last = G.t; return }
  /* the next one takes the rope: who stands nearest to it */
  const s = heliPlace(h.i), f = s.f, W = heliWho(h.i).sort((a, b) => dist2(a.pos, f) - dist2(b.pos, f)), room = HC.seats - h.ab.length - h.up.length;
  if (h.kk && !heliStill(h) && G.t - h.rs < 75) { h.cm = G.t; return }   // (struck: nobody takes hold of it until it hangs still)
  if (W.length && room > 0) {
    if (h.up.length && G.t - h.up[h.up.length - 1][1] < HC.gap) return;
    const e = W[0]; cancelAct(e); e.act = e.anim = null; e.seat = e.ov = e.lad = null; for (const k of ['fh', 'tool', 'lt']) if (e[k]) dropItem(e, k);   // both hands for the rope
    if (e.back && /^(fork|spear)$/.test(e.back.k)) dropItem(e, 'back');   // (taller than they are: it does not go in at the door)
    if (e.state != 'ok') setState(e, 'ok'); h.up.push([e.id, r2(G.t), r2(e.pos[0]), r2(e.pos[2])]); modeSend({e: 'heli'}); return }
  /* it waits while it sees more of them coming (not for ever), and a moment in any case */
  const got = h.ab.length > 0, come = room > 0 ? heliComing(h, s, got ? 26 : 65) : 0; if (h.up.length) return;
  if (come && G.t - h.rs < 75 && !(got && G.t - h.last > 9)) { h.cm = G.t; return } if (G.t - max(h.last || 0, h.cm || 0) > (room > 0 ? got ? 2.5 : h.i == 9 ? 9 : 4.5 : .8)) { h.ls = [f[0], f[2]]; for (const e of hunters()) if (dist2(e.pos, f) < 45) (h.sk ||= {})[e.id] = G.t + HC.again; heliSet(h, {t: h.t, r: G.t, tr: null}) }
}
/* over the wire (55 modeWire) and back */
const heliWire = h => h ? JSON.parse(JSON.stringify(h, (k, v) => k == 'lk' || k == 'nr' || k == 'sk' ? undefined : typeof v == 'number' ? round(v * 1e3) / 1e3 : v)) : null;
const heliTold = h => h && typeof h == 'object' && typeof h.k == 'string' && ['up', 'ab', 'q', 'a', 'va', 'vb'].every(k => Array.isArray(h[k])) ? h : null;
/* skipped, alone in the night: up at once */
function heliHurry(e) { const x = heliUp(e), r = x && heliRise(x, G.t); if (r && G.host) x[1] -= max(0, r.T - r.q) }
