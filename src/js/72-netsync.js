/* ===== Net sync: what crosses the network during a night, and how it is shown =====
   The host's page runs the night. About 20 times a second it sends a snapshot of everyone; the server copies it to
   the others (docs/PROTOCOL.md, 's'). Measured and built for phones on 4G (scripts/net-lag.mjs, docs/work/net.md):
   - Host: snapshots are deltas. Each person carries only what changed since the last snapshot (moving people send
     their position, speed and facing; someone standing still sends nothing), with a whole keyframe every 2 s and
     whenever a page asks for one ('kf': it missed something). Timers that run on by themselves (the time in a state,
     how far an animation is) are sent only when they start.
   - Players: a jitter buffer. Snapshots are kept and played out at a render time a little behind the host, just
     enough to cover the network's jitter (measured all the time). Everyone else moves smoothly between two real
     snapshots: no guessing ahead, no rubber-banding, no warping when packets bunch up after a stall.
   - Your own person moves the moment you press (prediction): this page runs your legs itself, and the host's answers
     (which input it had, and how long ago) only correct it gently, hidden over a few frames (reconciliation). While
     something else moves you (knocked down, held, swimming, climbing, a lunge) the host's position is followed.
   - Host: lag compensation. A blow or a shot from a player is judged against where the others were on that
     player's screen (their render time), up to 350 ms back. */
const NSY = {
  /* host */ last: new Map(), acc: 0, kT: -9, full: 1, n: 0, hh: [],
  /* player: W the newest state of everyone, A the state as played out, buf snapshots waiting, smp positions in time */
  W: new Map(), A: new Map(), buf: [], smp: new Map(), seq: -1,
  /* playout clock (nsClock): D the delay behind the host, rt the render time, lead how far behind the newest snapshot */
  off: null, hr: [], rate: 1, D: .12, rt: 0, gap: .05, jit: .01, lead: .12, lastGt: 0, lastNow: 0,
  /* own person: prediction */ pr: null, q: 0, sent: new Map(), vis: [0, 0, 0], mute: 0, kfAt: 0,
  /* numbers for scripts/net-lag.mjs and the debug line */ st: {corr: [], snap: 0, rxB: 0}
};
const NS_RATE = .05, NS_KEY = 2, NS_BACK = .35;
const nsNow = () => performance.now() / 1000;
const r1 = v => round(v * 10) / 10;
/* everything starts again: a new night, a whole night from the host (coming back, joining late), a new host */
function nsReset(full) {
  NSY.last.clear(); NSY.full = 1; NSY.acc = 0; NSY.hh = [];
  NSY.W.clear(); NSY.A.clear(); NSY.buf = []; NSY.smp.clear(); NSY.seq = -1; NSY.off = null; NSY.hr = []; NSY.lastGt = 0; NSY.rt = G.t || 0;
  NSY.pr = null; NSY.sent.clear(); NSY.vis = [0, 0, 0]; NSI.clear();
  if (full && full.E) for (const o of full.E) { NSY.W.set(o.i, {...o}); NSY.A.set(o.i, {...o}) }
}

/* ---------- host: snapshots ---------- */
/* what one person's packed state (packEnt in 70-net) looks like on the wire: speeds to 10 cm/s, stamina whole, life to a tenth */
function nsWire(e) {
  const o = packEnt(e);
  /* copies: the rules change limbs, wounds and what is carried in place, and what was sent last (nsDiff) must not change with them */
  for (const k in o) if (o[k] && typeof o[k] == 'object') o[k] = Array.isArray(o[k]) ? o[k].slice() : {...o[k]};
  if (o.ar && o.ar.a) o.ar.a = o.ar.a.slice();   // (the plates of a suit: 88q)
  if (o.v) o.v = o.v.map(r1);
  if (o.en != null) o.en = round(o.en);
  if (o.f != null) o.f = r1(o.f);
  return o;
}
const nsSame = (a, b) => a === b || (a && b && typeof a == 'object' && typeof b == 'object' && JSON.stringify(a) == JSON.stringify(b));
/* the fields of o that differ from what the players already have (L, updated to match); null if nothing */
function nsDiff(L, o) {
  let d = null;
  const put = (k, v) => { if (v === undefined) v = null; (d = d || {i: o.i})[k] = v; L[k] = v };
  for (const k in o) {
    if (k == 'i' || k == 'st' || k == 'a') continue;
    if (!nsSame(L[k], o[k])) put(k, o[k]);
  }
  for (const k in L) if (!(k in o) && L[k] != null && k != 'aS') put(k, null);
  /* the time in a state only when the state changes; an animation when a new one starts or it changes (not as it plays) */
  if (d && 's' in d) put('st', o.st);
  const a = o.a, b = L.a, aS = a ? G.t - a.t : 0;
  if (!a != !b || a && (a.n != b.n || abs(aS - (L.aS ?? aS)) > .12 || !nsSame({...a, t: 0}, {...b, t: 0}))) { put('a', a); L.aS = aS }
  return d;
}
/* called by the host's game loop every frame (85-fx-camera-input) */
function nsSend(dt) {
  nsHist(); nsInDue();
  NSY.acc += dt; if (NSY.acc < NS_RATE) return;
  /* our own line is behind: this one waits, and the next says it all (70 Net.late) */
  if (Net.late(250)) { NSY.acc = NS_RATE; return }
  NSY.acc = min(NSY.acc - NS_RATE, NS_RATE);
  const key = NSY.full || G.t - NSY.kT > NS_KEY || G.t < NSY.kT;
  if (key) { NSY.kT = G.t; NSY.full = 0 }
  const E = [];
  for (const e of G.ents) {
    const o = nsWire(e), L = NSY.last.get(e.id);
    let d;
    if (key || !L) { d = o; const c = {...o}; c.aS = o.a ? G.t - o.a.t : 0; NSY.last.set(e.id, c) }
    else d = nsDiff(L, o);
    /* a player's own person: which of their inputs this is built on, and how long ago it came (prediction) */
    if (e.own && e.own != Net.id && e.iq != null) { d = d || {i: e.id}; d.iq = e.iq; d.ia = round((G.t - e.iqT) * 1000) }
    if (d) E.push(d);
  }
  if (NSY.last.size > G.ents.length + 4) for (const id of [...NSY.last.keys()]) if (!G.ents.some(e => e.id == id)) NSY.last.delete(id);
  const m = {gt: round(G.t * 1000) / 1000, n: ++NSY.n, E, D: [...G.dirty].map(([i, v]) => [i, v && itWire(v)]), V: G.ev};
  if (key) m.k = 1;
  Net.send('s', m); Net.flow(); NSY.sentAt = performance.now();
  G.ev = []; G.dirty.clear();
}
/* a player missed something (a gap in the snapshots, a person it does not know): the next snapshot is whole */
function nsKeyAsk() { if (nsNow() - NSY.kfAt > 1) { NSY.kfAt = nsNow(); Net.send('kf', {to: LB.hostId || undefined}) } }
Net.on.kf = () => { if (LB.host) NSY.full = 1 };
/* ---------- host: an input jitter buffer ----------
   A player's page moves their person the moment they press (prediction), and later compares with where the host had
   them. For the two to agree the host must use each input for as long as the player did. Packets arrive with
   jitter (a phone on 4G: tens of ms either way), so taking each one the moment it lands would stretch one input and
   shorten the next, and a galloping monster would land somewhere else than its player saw. So each input carries
   the time it was made on the player's page (c), and the host plays the inputs out at a steady delay after that:
   the shortest trip seen lately plus enough to cover most of the jitter (B, measured, changing slowly). */
const NSI = new Map();   // person id -> {q: inputs waiting, h: [host time, trip] lately, base, B}
/* what another page sends is only ever plain numbers and points: anything else (a number that is none, a word, half a
   point) is left out here, or one bad page could put a person, and all who look at them, nowhere at all */
function nsClean(I) {
  for (const k in I) {
    const v = I[k], t = typeof v;
    if (Array.isArray(v)) { if (v.length > 4 || !v.every(x => typeof x == 'number' && isFinite(x) && abs(x) < 1e5)) delete I[k] }
    else if (t == 'number' ? !isFinite(v) || abs(v) > 1e9 : t != 'boolean') delete I[k];
  }
  for (const k of ['mx', 'mz', 'yaw', 'pitch']) if (typeof I[k] != 'number') I[k] = 0;
  I.mx = clamp(I.mx, -1, 1); I.mz = clamp(I.mz, -1, 1);
  for (const k of ['at', 'ao', 'ad']) if (I[k] && I[k].length != 3) delete I[k];
  if (I.ao && !I.ad) delete I.ao; return I;
}
function nsInput(e, m, I) {
  nsClean(I);
  if (!(m.lt >= LOOT_V)) lootTell(+m.lt || 0);   // an older page: it filled the woods its own way (39c-loot)
  e.vt = isFinite(m.vt) ? clamp(+m.vt, G.t - NS_BACK, G.t) : null;
  const c = +m.c;
  if (!isFinite(c)) { nsUseIn(e, I, m.q); return }   // an older page: as it comes
  let Q = NSI.get(e.id);
  if (!Q || Q.c0 > c) NSI.set(e.id, Q = {q: [], h: [], base: null, B: .03, c0: c});
  Q.c0 = c;
  /* the trip in host time (both clocks run at their own rate; only differences matter) */
  const trip = G.t - c, H = Q.h;
  H.push([G.t, trip]); while (H.length > 2 && H[0][0] < G.t - 4) H.shift();
  let lo = Infinity; for (const x of H) lo = min(lo, x[1]);
  Q.base = Q.base == null || lo < Q.base ? lo : min(lo, Q.base + .002);   // a new shortest at once, a longer one slowly
  /* most arrivals (90 %) are within B of the shortest; B moves 10 ms a second at most, so the timeline holds still */
  const d = H.map(x => x[1] - Q.base).sort((a, b) => a - b), want = clamp(d[floor(d.length * .9)] + .005, .01, .12);
  Q.B += clamp(want - Q.B, -.01 * NS_RATE, .01 * NS_RATE * 2);
  Q.q.push({I, q: m.q, c, due: c + Q.base + Q.B});
  if (Q.q.length > 24) Q.q.splice(0, Q.q.length - 24);
}
/* each host frame: the inputs whose time has come (in order) take effect */
function nsInDue() {
  for (const [id, Q] of NSI) {
    const e = G.ents.find(x => x.id == id);
    if (!e || !e.own || e.own == Net.id) { NSI.delete(id); continue }
    while (Q.q.length && Q.q[0].due <= G.t) {
      const x = Q.q.shift(), y = Q.q[0]; nsUseIn(e, x.I, x.q, x.c);
      /* (several at once, from a line that had stood still: a press is seen for a moment before what comes after it takes its place) */
      if (y && (NS_HELD.some(k => !x.I[k] != !y.I[k]) || EDGE.some(k => x.I[k] && y.I[k]))) break;
    }
  }
}
const NS_HELD = ['jumpHeld', 'use', 'hf'];
function nsUseIn(e, I, q, c) {
  /* a button pressed in an input that is replaced before the game saw it still counts */
  const o = G.rin[e.id] || {}; if (o.us && !I.us && o.jm && !I.jm) I.jm = o.jm; for (const k of EDGE) if (o[k] && !I[k]) I[k] = 1;
  if (I.us) I.use = 1;   // (a tap that is over already: it picks the thing up all the same)
  /* a leap: as strong as on the player's screen (how long jump was held there; the host's own count is off by the
     jitter), within reason */
  if (I.jumpHeld && !o.jumpHeld) e.nsJc = c;   // (since when, on their own clock: a press and its letting go can come in one go)
  if (e.mon && !I.jumpHeld && isFinite(I.lc) && e.charge > 0 && e.ground) e.charge = clamp(+I.lc, max(0, e.charge - .25), min(1, max(e.charge, 1.7 * clamp((c - e.nsJc) || 0, 0, 1)) + .25));
  /* the point under their dot: a real one, or none */
  if (!(Array.isArray(I.at) && I.at.length == 3 && I.at.every(Number.isFinite))) I.at = null;
  G.rin[e.id] = I;
  if (isFinite(q)) { e.iq = q | 0; e.iqT = G.t }
}

/* ---------- host: lag compensation ---------- */
/* where everyone was, a few times a frame, for the last 0.6 s */
function nsHist() {
  const h = NSY.hh, P = {};
  for (const e of G.ents) P[e.id] = [e.pos[0], e.pos[1], e.pos[2]];
  h.push({t: G.t, P});
  while (h.length > 2 && h[0].t < G.t - .6) h.shift();
}
function nsPosAt(id, t) {
  const h = NSY.hh; if (h.length < 2) return null;
  let i = h.length - 1; while (i > 0 && h[i - 1].t > t) i--;
  const b = h[i], a = h[max(0, i - 1)], A = a.P[id], B = b.P[id]; if (!A || !B) return null;
  const f = b.t > a.t ? clamp((t - a.t) / (b.t - a.t)) : 1;
  return mix3(A, B, f);
}
/* run f with everyone but the attacker put back where the attacker saw them */
function nsLagged(att, f) {
  if (!G.host || !att || !att.own || att.own == Net.id || att.vt == null || solo()) return f();
  const moved = [];
  for (const e of G.ents) {
    if (e === att) continue;
    const p = nsPosAt(e.id, att.vt); if (!p) continue;
    const off = sub(p, e.pos), d = hypot(off[0], off[1], off[2]);
    if (d < .005 || d > 4) continue;
    const arr = e.pos, W = e.rig && e.rig.w, bones = [];
    for (let i = 0; i < 3; i++) arr[i] += off[i];
    if (W) for (const k in W) { const v = W[k]; if (v && v.length == 3 && typeof v[0] == 'number') { for (let i = 0; i < 3; i++) v[i] += off[i]; bones.push(v) } }
    moved.push({e, arr, off, bones});
  }
  try { return f() } finally {
    for (const q of moved) {
      if (q.e.pos === q.arr) for (let i = 0; i < 3; i++) q.arr[i] -= q.off[i];
      for (const v of q.bones) for (let i = 0; i < 3; i++) v[i] -= q.off[i];
    }
  }
}
/* the hits a player's own hand decides: shots, blows, the monster's grab and its club (40-sim, 46-monster-play) */
{ const f = fire; fire = e => nsLagged(e, () => f(e)) }
{ const f = melee; melee = e => nsLagged(e, () => f(e)) }
/* the creature's blows, grabs and stomps are judged frame by frame as its arms sweep (46c): each of those frames is
   judged against where the others were on its player's screen */
{ const f = monAttack; monAttack = (m, I) => nsLagged(m, () => f(m, I)) }
{ const f = monGrab; monGrab = m => nsLagged(m, () => f(m)) }
{ const f = monCombatStep; monCombatStep = (m, I, dt) => m.anim ? nsLagged(m, () => f(m, I, dt)) : f(m, I, dt) }
{ const f = bashHit; bashHit = m => nsLagged(m, () => f(m)) }
/* a predicted step makes no sounds or effects of its own: the host's come with the snapshots */
{ const f = emit; emit = (t, d) => NSY.mute ? undefined : f(t, d) }

/* ---------- player: receiving ---------- */
/* the playout clock. The host's clock can run slower than ours (a busy phone hosting), so nothing here compares the
   two directly: jitter is how much the gaps between snapshots differ from the host time between them (as RTP does,
   RFC 3550), D covers a gap and three times that, and the render time runs a little faster or slower to keep about D
   of snapshots in hand (lead, measured as each one comes). */
function nsClock(gt, now) {
  if (NSY.lastGt && (gt < NSY.lastGt - .3 || gt > NSY.lastGt + 3)) { NSY.off = null; NSY.hr = [] }   // another host, or a long stall
  if (NSY.off != null && gt > NSY.lastGt) {
    const dg = gt - NSY.lastGt, dn = now - NSY.lastNow;
    NSY.gap = lerp(NSY.gap, clamp(dg, .02, .7), .05);
    NSY.jit += (min(abs(dn - dg), .1) - NSY.jit) / 16;   // a long stall is not jitter: it would hold the delay up for many seconds
  }
  NSY.lastGt = gt; NSY.lastNow = now;
  /* how fast the host's clock runs against ours, over the last two seconds or so */
  const H = NSY.hr; H.push([now, gt]); while (H.length > 2 && H[0][0] < now - 2.5) H.shift();
  const dn = now - H[0][0]; NSY.rate = dn > .6 ? clamp((gt - H[0][1]) / dn, .3, 1.5) : 1;
  const want = clamp(NSY.gap + 2 * NSY.jit + .01, .06, NSY.gap > .2 ? .5 : .3);   // (a line that only now and then lets something through: rather a little later than in jerks)
  NSY.D = want > NSY.D ? lerp(NSY.D, want, .3) : max(want, NSY.D - (NSY.D > want + .08 ? .004 : .0005));
  if (NSY.off == null) { if (NSY.lastGt) NSY.cj = 1; NSY.off = 1; NSY.rt = gt - NSY.D; NSY.lead = NSY.D; return }
  NSY.lead = lerp(NSY.lead, gt - NSY.rt, .1);
}
/* a whole person, not only what changed of one: the first whole snapshot of a night can get lost on the way, and a few
   changed fields taken for a person stopped the page */
const nsWhole = d => ['p', 'v', 'y', 'l', 'q', 's', 'f', 'g', 'go'].every(k => k in d) && (d.m ? 1 : 'lb' in d && 'en' in d && 'w' in d) ? 1 : 0;
/* 's' (90-menu-ui): merge it into the newest state, play your own person's part now, keep the rest for later */
function nsRecv(m) {
  if (!Array.isArray(m.E)) return;
  const now = nsNow(), gt = +m.gt || 0;
  if (NSY.seq >= 0 && m.n != NSY.seq + 1 && !m.k && !(m.f <= NSY.seq + 1)/* (several in one, from a line that was behind: server.js snapJoin) */) nsKeyAsk();
  NSY.seq = m.n | 0;
  nsClock(gt, now);
  const me = G.me, mine = [];
  for (const d of m.E) {
    if (!d || !(d.i > 0)) continue;
    let w = NSY.W.get(d.i);
    if (m.k || !w) { if (!m.k && !nsWhole(d)) { nsKeyAsk(); continue } w = {...d}; NSY.W.set(d.i, w) }
    else Object.assign(w, d);
    if (me && d.i == me.id) mine.push(d);
  }
  /* positions in host time, for drawing everyone in between */
  for (const [id, w] of NSY.W) {
    if (!w.p) continue;
    let s = NSY.smp.get(id); if (!s) NSY.smp.set(id, s = []);
    if (s.length && s[s.length - 1].t >= gt) s.length = 0;
    s.push({t: gt, p: [w.p[0], w.p[1], w.p[2]], y: w.y, v: w.v ? [...w.v] : [0, 0, 0]});
    if (s.length > 40) s.shift();
  }
  /* your own person: everything at once (life, what you hold, your state), and the host's word on where you are */
  if (me && mine.length) nsApply(me, NSY.W.get(me.id), mine.some(d => 'st' in d));
  /* items change hands at once; sounds and sights of your own come at once, everyone else's with their snapshot */
  for (const [i, v] of m.D || []) { putItem(i, v); G.chg && G.chg.set(i, v) }
  const V = Array.isArray(m.V) ? m.V : [], now_ = [], later = [];
  for (const e of V) (me && e && e.id == me.id ? now_ : later).push(e);
  now_.forEach(e => fxHook(e));
  NSY.buf.push({gt, E: m.E, V: later, k: !!m.k});
  if (NSY.buf.length > 60) nsPlay(1e9);
}
/* one person's state from the wire into the game (unpack in 70-net); your predicted legs are kept */
function nsApply(e, w, hasSt) {
  const pr = NSY.pr && NSY.pr.on;
  const keep = pr ? {pos: e.pos, vel: e.vel, yaw: e.yaw, ground: e.ground, charge: e.charge} : {pos: e.pos};
  const o = {...w}; if (o.v) o.v = [...o.v]; if (o.p) o.p = [...o.p];
  if (!hasSt) o.st = e.st;
  unpack(o);
  /* a ladder (or a forced step off a seat) is moved by the host alone: drop prediction at once, so the old
     walking legs do not fight the rungs and snap the body back down the ladder (owner: silo climb rubber-band) */
  if (NSY.pr && NSY.pr.on && !nsCanPredict(e)) NSY.pr.on = false;
  Object.assign(e, keep);   // where you are drawn: your own legs (nsOwn), or the host's word eased in
  nsReconcile(e, w);
}
/* play out the snapshots whose time has come */
function nsPlay(rt) {
  const me = G.me;
  while (NSY.buf.length && NSY.buf[0].gt <= rt) {
    const s = NSY.buf.shift();
    for (const d of s.E) {
      if (!d || !(d.i > 0)) continue;
      let a = NSY.A.get(d.i);
      if (!a && !s.k && !nsWhole(d)) continue;   // the whole one is on its way (nsRecv asked)
      if (s.k || !a) { a = {...d}; NSY.A.set(d.i, a) } else Object.assign(a, d);
      if (me && d.i == me.id) continue;
      const e = G.ents.find(x => x.id == d.i); if (!e || !a.p || !a.s) continue;
      const keepSt = !('st' in d), st = e.st, pos = e.pos;
      const o = {...a, p: [...a.p], v: a.v ? [...a.v] : [0, 0, 0]};
      unpack(o);
      if (keepSt) e.st = st;
      e.pos = pos;   // where they are drawn comes from nsDraw
    }
    s.V.forEach(e => fxHook(e));
  }
}

/* ---------- player: every frame ---------- */
/* where someone was at host time t, between the two snapshots around it (a little past the newest: carried on) */
function nsAt(s, t) {
  if (!s || !s.length) return null;
  if (t <= s[0].t) return {p: s[0].p, y: s[0].y, v: s[0].v};
  for (let i = s.length - 1; i > 0; i--) {
    const a = s[i - 1], b = s[i];
    if (t >= a.t && t <= b.t) {
      if (dist(a.p, b.p) > clamp(1.6 * max(hypot(...a.v), hypot(...b.v)) * (b.t - a.t), 4, 18)) return {p: a.p, y: a.y, v: a.v};   // a jump: no sliding across it
      const f = (t - a.t) / max(1e-4, b.t - a.t);
      return {p: mix3(a.p, b.p, f), y: (a.y ?? 0) + wrapA((b.y ?? 0) - (a.y ?? 0)) * f, v: mix3(a.v, b.v, f)};
    }
  }
  /* past the newest (a stall): carried on along their speed for a quarter of a second, then slowing down smoothly
     (never a sudden stop, never far off: at most about 0.65 s of their speed), legs slowing with them */
  const z = s[s.length - 1], over = t - z.t, k = NS_EXT[1];
  const run = over <= NS_EXT[0] ? over : NS_EXT[0] + k * (1 - exp(-(over - NS_EXT[0]) / k));
  const slow = over <= NS_EXT[0] ? 1 : exp(-(over - NS_EXT[0]) / k);
  return {p: madd(z.p, z.v, run), y: z.y, v: mul(z.v, slow), over};
}
const NS_EXT = [.25, .4];   // carried on at full speed for this long, then slowing with this time constant
const NS_STALL = 1;         // the render time runs at most this far past the newest snapshot
/* the client side of the game loop (85-fx-camera-input), after the input went to the host */
function nsFrame(dt, I) {
  const now = nsNow();
  /* your own clock (NSY.ct): real time, run at the host's rate. A host page that cannot keep up runs its night a
     little slower than real time; your own legs then go at the same pace, so the host never has to pull you back.
     A long frame (a hitch) counts in full, up to half a second: the host moved you on your held input all along. */
  const hr = clamp(NSY.rate, .5, 1.05), real = clamp(now - (NSY.ctAt || now - dt), 0, .5);
  NSY.ctAt = now; NSY.dct = real * hr; NSY.ct = (NSY.ct || 0) + NSY.dct;
  /* the render time jumped this frame (a burst after a stall, a new clock): paths jump too, and are glided over */
  let cj = NSY.cj; NSY.cj = 0;
  /* paused (or the input not read): the host is told once that you stand still, so you do not walk on without you */
  if (I) NSY.idle = 0;
  else if (G.me && alive(G.me) && !NSY.idle) { NSY.idle = 1; Net.send('in', nsTag({eid: G.me.id, I: stillOf(G.me), pz: 1, to: LB.hostId || undefined})) }
  /* the render time runs with the clock, a little faster or slower to keep about D of snapshots in hand */
  if (NSY.off != null) {
    /* far behind (a burst after a stall): catch up at once; otherwise a speed change nobody sees */
    if (NSY.lead > NSY.D + .3) { NSY.rt = NSY.lastGt - NSY.D; NSY.lead = NSY.D; cj = 1 }
    else NSY.rt += dt * NSY.rate * clamp(1 + (NSY.lead - NSY.D) * .8, .9, 1.12);
    /* nothing new for a while (a stall): everyone is carried on a little and slows (nsAt), the clock stops at last */
    NSY.rt = min(NSY.rt, NSY.lastGt + NS_STALL);
    G.t = NSY.rt;
  } else G.t += dt;
  nsPlay(NSY.rt);
  const me = G.me;
  /* each one fenced (00-core): one that fails stays put this frame, never everyone */
  for (const e of G.ents) {
    if (e === me) continue;
    try { const q = nsAt(NSY.smp.get(e.id), NSY.rt); if (q) nsGlide(e, q, dt, cj) } catch (x) { oops('net glide', x) }
  }
  if (me) fenced('own person', () => nsOwn(me, I, dt));
  for (const e of G.ents) {
    if (e.anim) e.anim.t += dt * (e.anim.sp || 1);
    if (e.state == 'dead') e.deadT = (e.deadT || 0) + dt;
    e.st += dt; e.moveVis = damp(e.moveVis || 0, hypot(e.vel[0], e.vel[2]) > .35 ? 1 : 0, 5, dt);
  }
  trailStep(dt);   // (92b)
}
/* drawn exactly on the path between snapshots; when the path itself jumps (new snapshots after a stall replace a
   guess, the render time caught up after a stall) the jump is hidden and glided away: quickly when it is small,
   never faster than a little over their own speed when it is big, so nobody is ever seen to warp. Only a real
   teleport on the path itself (over 3 m between two snapshots: a throw, a grab) is shown as it is. */
function nsGlide(e, q, dt, cj) {
  const T = q.p, o = e.nsO || (e.nsO = [0, 0, 0]);
  if (e.nsT) {
    const j = [T[0] - e.nsT[0] - q.v[0] * dt, T[1] - e.nsT[1] - q.v[1] * dt, T[2] - e.nsT[2] - q.v[2] * dt], d = hypot(j[0], j[1], j[2]);
    const guess = e.nsX || cj;   // the path was a guess (carried past the newest snapshot), or the clock jumped
    if (d > (guess ? 60 : 3)) o.fill(0); else if (guess && d > .02) for (let i = 0; i < 3; i++) o[i] -= j[i];
  }
  e.nsX = q.over > 0;
  const L = hypot(o[0], o[1], o[2]);
  if (L > 1e-4) { const sp = hypot(q.v[0], q.v[2]), cut = min(L * (1 - exp(-12 * dt)), max(4, 1.3 * sp) * dt) / L; for (let i = 0; i < 3; i++) o[i] *= 1 - cut }
  if (L > 60) o.fill(0);
  e.nsT = [T[0], T[1], T[2]];
  e.pos = [T[0] + o[0], T[1] + o[1], T[2] + o[2]];
  if (q.y != null) e.yaw = dampA(e.yaw, q.y, 30, dt);
  e.vel = [...q.v];
}

/* ---------- player: your own person ---------- */
/* can this page move you itself right now? Only plain walking, running, crawling, jumping and leaping */
function nsCanPredict(e) {
  if (!alive(e) || e.kst || e.wsw || e.away || e.sub) return false;
  if (e.mon) {
    if (e.state != 'ok' || monAsleep()) return false;
    /* a lunge at someone, or a blow that steers the body itself (the stomp's step in, the committed barge): the host's
       position is followed */
    const a = e.anim; if (a && ((a.n == 'claw' || a.n == 'bash' || a.n == 'grab') && !a.hit && a.tg != null || a.n == 'stomp' || a.n == 'barge')) return false;
    return true;
  }
  return (e.state == 'ok' || e.state == 'crawl') && !e.hng && !heliUp(e) && !e.seat && !e.ov && !e.brb && !e.ask && !(e.bal > .35) && !e.lad && !e.offs;
}
function nsOwn(me, I, dt) {
  const w = NSY.W.get(me.id), P = NSY.pr; if (I) me.at = I.at || null;
  const can = !!w && !!I && nsCanPredict(me) && !paused;
  if (!can) {
    if (P && P.on) P.on = false;
    /* followed, with no delay: the newest word from the host, carried on by its speed for a moment */
    if (w && w.p) {
      const s = NSY.smp.get(me.id), z = s && s[s.length - 1];
      const age = z ? clamp(nsNow() - NSY.lastNow + NSY.lastGt - z.t, 0, .15) : 0;
      const q = z ? {p: madd(z.p, z.v, age), y: z.y, v: z.v} : {p: w.p, y: w.y, v: w.v || [0, 0, 0]};
      nsGlide(me, q, dt);
    }
    return;
  }
  me.nsT = null;
  if (!P || !P.on) {
    /* start from where you are drawn (no jump), with the host's speed */
    NSY.pr = {on: true, pos: [...me.pos], vel: [...(w.v || me.vel)], wv: [me.vel[0], me.vel[2]], ground: !!w.g, yaw: me.yaw, jp: 0, getup: 0, pr0: !!me.prone, charge: 0, leapT: 0, noLatch: 0, turn: 0, hist: [], dis: me.dis || 0, fl: me.fl || 0, bmp: me.bmp || 0, stum: me.stum || 0, stun: me.stun || 0, land: me.land || 0, en: me.en ?? enMax(me), tired: !!me.tired, wr: me.wr || 0};
  }
  /* moved by your own clock (nsFrame): after a hitch your legs catch up in small steps */
  const R = NSY.pr, now = NSY.ct, real = NSY.dct;
  if (!(real > 0)) return;
  if (!me.mon && !me.lieS) me.lieS = {u: 0};   // how a lying body fits between things is carried from step to step (42d-lying), as on the host
  const p = Object.create(me);
  Object.assign(p, {pos: [...R.pos], vel: [...R.vel], wv: [...R.wv], ground: R.ground, yaw: R.yaw, jp: R.jp, getup: R.getup, pr0: R.pr0, charge: R.charge, leapT: R.leapT, noLatch: R.noLatch, turn: R.turn, tv: R.tv || 0, dis: R.dis, fl: R.fl, bmp: R.bmp, stum: R.stum, stun: R.stun, land: R.land, en: R.en, tired: R.tired, wr: R.wr, landed: 0, sf: undefined, fa: me.fa});
  NSY.mute = 1;
  try { for (let n = ceil(real / .034 - 1e-6), i = 0; i < n; i++) me.mon ? nsMonMove(p, I, real / n) : nsHunMove(p, I, real / n) } catch (x) { oops('own prediction', x) } finally { NSY.mute = 0 }
  Object.assign(R, {pos: p.pos, vel: p.vel, wv: p.wv, ground: p.ground, yaw: p.yaw, jp: p.jp, getup: p.getup, pr0: p.pr0, charge: p.charge, leapT: p.leapT, noLatch: p.noLatch, turn: p.turn, tv: p.tv, dis: p.dis, fl: p.fl, bmp: p.bmp, stum: p.stum, stun: p.stun, land: p.land, en: p.en, tired: p.tired, wr: p.wr});
  R.hist.push({t: now, p: [...R.pos], v: [...R.vel], g: R.ground}); while (R.hist.length > 2 && R.hist[0].t < now - 2) R.hist.shift();
  /* a correction is never seen as a jump: it is eased away, never faster than a small part of your own speed (a
     galloping monster's view does not lurch), small ones within about a tenth of a second */
  const v = NSY.vis, L = hypot(v[0], v[1], v[2]);
  if (L > 1e-4) { const sp = hypot(R.vel[0], R.vel[2]), cut = min(L * (1 - exp(-10 * dt)), (.6 + .25 * sp) * dt) / L; for (let i = 0; i < 3; i++) v[i] *= 1 - cut }
  me.pos = add(R.pos, v); me.vel = [...R.vel]; me.yaw = R.yaw; me.ground = R.ground; if (!me.mon) me.tv = R.tv;
  if (me.mon) me.charge = R.charge;
}
/* the host's position for you, against where this page had you when the host had the same input */
function nsReconcile(me, w) {
  const R = NSY.pr; if (!R || !R.on || !w.p || w.iq == null) return;
  const t0 = NSY.sent.get(w.iq); if (t0 == null) return;
  const t = t0 + (w.ia || 0) / 1000, H = R.hist;
  if (!H.length || t < H[0].t) return;
  let z = H[H.length - 1], q = z.p, qv = z.v, qg = z.g;
  for (let i = H.length - 1; i > 0; i--) if (H[i - 1].t <= t) { const a = H[i - 1], b = H[i], f = clamp((t - a.t) / max(1e-4, b.t - a.t)); q = mix3(a.p, b.p, f); qv = mix3(a.v, b.v, f); qg = a.g && b.g; break }
  /* in the air your speed is all that decides where you come down (a leap bent toward someone, a knock against a
     trunk on the host): a difference in it is taken over as well, or every snapshot of the flight would pull you back */
  if (w.v && !w.g && !qg) {
    const dv = sub(w.v, qv);
    if (hypot(dv[0], dv[1], dv[2]) > .15) { for (const h of H) if (h.t >= t) for (let i = 0; i < 3; i++) h.v[i] += dv[i]; for (let i = 0; i < 3; i++) R.vel[i] += dv[i] }
  }
  const err = sub(w.p, q), d = hypot(err[0], err[1], err[2]);
  if (d < .01) return;
  NSY.st.corr.push(d); if (NSY.st.corr.length > 400) NSY.st.corr.shift();
  /* everything this page worked out since then moves by the same amount */
  for (const h of H) for (let i = 0; i < 3; i++) h.p[i] += err[i];
  for (let i = 0; i < 3; i++) R.pos[i] += err[i];
  if (d > 3) { NSY.vis = [0, 0, 0]; R.vel = [...(w.v || R.vel)]; R.ground = !!w.g; NSY.st.snap++ }   // far off (a throw, a fall): go there
  else { for (let i = 0; i < 3; i++) NSY.vis[i] -= err[i]; const L = hypot(...NSY.vis); if (L > 2) NSY.vis = mul(NSY.vis, 2 / L) }
  /* on the ground or not, and falling speed, are the host's when they disagree for long */
  if (!!w.g != R.ground && d > .4) { R.ground = !!w.g; R.vel[1] = w.v ? w.v[1] : 0 }
}
/* the legs of a person (hunterStep in 40-sim, the walking part only) */
function nsHunMove(e, I, dt) {
  /* the same clocks hunterStep runs: a bump (dis, fl, bmp), a stumble (stum), a landing, and the breath that decides
     whether a run can go on. They must live in the prediction too, or the host stops or slows while this page walks on. */
  e.fl = max(0, (e.fl || 0) - dt * 2.6); e.bmp = max(0, (e.bmp || 0) - dt * 1.7); e.stum = max(0, (e.stum || 0) - dt * 1.45);
  e.stun = max(0, (e.stun || 0) - dt); e.land = max(0, (e.land || 0) - dt * ((e.land || 0) > .45 ? 1.5 : 2.8)); e.dis = max(0, (e.dis || 0) - dt);
  let wx = I.mx || 0, wz = I.mz || 0, wl = hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; wl = 1 }
  if (e.use || e.dis > 0) { wx = wz = 0; wl = 0 } if (e.act) { wx *= .35; wz *= .35 }
  if (e.state == 'crawl') {
    const A = arms(e), Lg = legs(e), sp = A == 0 && Lg == 0 ? .05 : A == 2 ? (Lg ? .95 : .5) : A == 1 ? (Lg ? .6 : .3) : (Lg ? .28 : .05);
    [wx, wz] = lowMove(e, I, wx, wz, dt); moveBody(e, wx, wz, sp * wadeMul(e, 0), 1, dt); return;
  }
  e.getup = max(0, (e.getup || 0) - dt);
  const stc = I.stance ?? (I.crouch ? 1 : 0), crouch = stc == 1, prone = stc == 2 && e.ground;
  if (!prone && e.pr0) e.getup = .55; e.pr0 = prone;
  const want = wl > .1, gun = gunUp(e);
  const aim = (gun && (I.aim || I.hf && mgHeld(e) || e.aq > 0) || kicks(e)) && arms(e) > 0 && !e.act;
  const fwdM = !I.fp || (wx * sin(e.look) + wz * cos(e.look)) > .1;
  const map = mapUp(e), run = I.run && !map /* (36d: until the host has folded it) */ && want && fwdM && !crouch && !e.tired && !e.use && !aim && !prone && !(e.stum > .2) && !(e.bal > .35) && !(e.ank > 0) && !blowBack(e, wx, wz);
  if (run) { e.en -= dt * (9 + (e.tool && TWO[e.tool.k] ? 2.5 : 0) + 9 * smooth(.15, .75, e.wr || 0)) * breathOf(e); if (e.en <= 0) { e.en = 0; e.tired = true } }
  else e.en = min(enMax(e), e.en + dt * (e.seat ? 22 : want ? 6 : 11) * restOf(e) / breathOf(e));
  if (e.en > 28) e.tired = false;
  let sp = run ? heroStatsOf(e).speed.total : (prone ? .8 : crouch ? 1.05 : aim ? 1.2 : e.tired ? 1.5 : 2.0) * paceOf(e);
  sp *= (e.getup > .35 ? 0 : e.getup > 0 ? .5 : 1) * (blowBack(e, wx, wz) ? .45 : 1) * (1 - .42 * clamp(1 - e.life / 65)) * (e.jp > 0 ? .6 : 1) * (e.ank > 0 && !prone ? .75 : 1) * wadeMul(e, run) * soreK(e); if (map) sp = min(sp, MAP_WALK);
  if (e.prone) [wx, wz] = lowMove(e, I, wx, wz, dt); else hunYaw(e, I, want, wx, wz, aim, dt);   // 40b-aim-turn and 40c-low-turn, as the host
  if (I.jump && e.ground && e.en >= JUMP_EN && !e.tired && !prone && !e.seat && !e.use && !e.act && !(e.jp > 0) && !(e.dis > 0) && !(e.getup > 0) && !overNow(e, wx, wz)) e.jp = .15;
  if (e.jp > 0) { e.jp -= dt; if (e.jp <= 0 && e.ground) { const hv = (1 - .25 * clamp(1 - e.life / 60) - .12 * max(0, e.fat || 0)) * jumpHv(e); e.vel[1] = 4.9 * hv * (1 + .35 * (sizeOf(e) - 1)); e.ground = false } }
  moveBody(e, wx, wz, sp, startOf(e), dt);
  if (e.stum > .3) { const q = exp(-1.5 * dt); e.vel[0] *= q; e.vel[2] *= q }
}
/* the legs of the monster (monsterStep in 40-sim: walking, galloping, a loaded leap, bending toward someone in the air) */
function nsMonMove(m, I, dt) {
  let wx = I.mx || 0, wz = I.mz || 0; const wl = hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl }
  const want = wl > .1, look = I.yaw ?? m.look;
  m.leapT = max(0, (m.leapT || 0) - dt); m.noLatch = max(0, (m.noLatch || 0) - dt);
  const sl = m.slow > 0 ? .8 : 1, run = I.run && want;
  let sp = (run ? MONSTER_STATS.run * monMul(m, 'run') : MONSTER_STATS.walk * monMul(m, 'walk')) * MONSTER_STATS.speedMul * sl * wadeMul(m, run) * (1 - .45 * clamp(m.stag)) * (m.tool ? carrySlow(m.tool.k) : 1) * monAnimMul(m) * (blowBack(m, wx, wz) ? .4 : 1);
  if (I.crouch) sp = min(sp, 1.5);
  if (I.canc) m.charge = 0;   // a loaded leap called off (40b monCancel)
  monYaw(m, want, wx, wz, look, dt); if (m.anim && m.anim.cx == null) monBlowTurn(m, m.anim, dt);
  if (m.ground) {
    if (I.jumpHeld) m.charge = min(1, (m.charge || 0) + dt * 1.7);
    else if (m.charge > 0) {
      NSY.lc = m.charge;   // the host makes the same leap (nsSendIn, nsUseIn)
      const c = max(.35, m.charge) * (m.slow > 0 ? .6 : 1), f = leapDir(m, want, wx, wz, look), lp = monMul(m, 'leap'); m.charge = 0;
      const hs = leapRun(m, want, c, lp), pitch = I.pitch ?? m.pitch, d = [sin(look) * cos(pitch), sin(pitch), cos(look) * cos(pitch)];
      m.vel = [f[0] * hs, 6.5 + 8.5 * c + max(0, d[1]) * 4, f[2] * hs]; m.ground = false; m.leapT = 2; m.noLatch = .25;
    }
  }
  monHome(m, dt); monPounce(m, dt);
  moveBody(m, wx, wz, sp, m.ground ? (run ? 5 : 7) : .8, dt);
  monWallBody(m);   // as the host does (46c): its body stays on its side of a wall
}
/* the input to the host: at once when something changes (a key, the direction you move in), else every 30 ms.
   Your page started moving you on it this very frame, so the host should start at the same moment of your time. */
const NS_KEYS = ['run', 'crouch', 'stance', 'use', 'jumpHeld', 'aim', 'fp', 'h', 'gh', 'ah', 'jm', 'hf', 'fl'];
function nsSendIn(dt, I) {
  const me = G.me; if (!I || !me) return;
  const a = G.acc = G.acc || {}, L = NSY.lastIn;
  let now = false;
  for (const k in I) if (EDGE.includes(k)) { if (I[k]) { a[k] = 1; now = true } } else a[k] = I[k];
  if (!L || NS_KEYS.some(k => (+L[k] || 0) != (+I[k] || 0)) || hypot((I.mx || 0) - (L.mx || 0), (I.mz || 0) - (L.mz || 0)) > .3) now = true;
  /* a leap let go this frame: how strong it was on this screen (nsUseIn on the host) */
  if (NSY.lc != null) { a.lc = round(NSY.lc * 1000) / 1000; NSY.lc = null; now = true }
  NSY.inT = (NSY.inT || 0) + dt;
  if (NSY.inT < .03 && !(now && NSY.inT > .012)) return;
  /* our own line is behind: a press and a letting go at once, the rest (what is held, where one looks) a few times a second. Never
     nothing: who is silent lets go of everything on the host (94c-leave LV_LOST) */
  const st = I.hf || (I.fd && L && I.fd.some((v, i) => abs(v - ((L.fd || [])[i] || 0)) > .15));   // (steering by looking)
  if (!now && NSY.inT < (!st && Net.late(3000) ? .4 : .15) && Net.late(700) || Net.sock && Net.sock.bufferedAmount > 65536) return;
  NSY.inT = 0; NSY.lastIn = {...a};
  /* the input was used on this page during the frame that just ended (nsFrame): its place in our own clock is the
     start of that frame, the same moment of the movement the host will make when it uses it for that long */
  NSY.inStart = (NSY.ct || 0) - (NSY.dct || 0);
  Net.send('in', nsTag({eid: me.id, I: a, to: LB.hostId || undefined})); Net.flow(300);   // only the host needs it (94: LB.hostId)
  G.acc = {};
}
/* the input as it goes to the host: a number for each, when it was made (c, this page's clock) and the host time we
   are drawing */
function nsTag(msg) {
  const st = NSY.inStart, t = st != null ? st : (NSY.ct || 0); NSY.inStart = null;
  msg.q = ++NSY.q; NSY.sent.set(NSY.q, t); msg.c = round(t * 1000) / 1000;
  if (NSY.sent.size > 200) for (const k of NSY.sent.keys()) { if (k < NSY.q - 150) NSY.sent.delete(k); else break }
  msg.vt = round(NSY.rt * 1000) / 1000; msg.lt = LOOT_V;
  return msg;
}
/* the server picked us to host: everything waiting is played out, and everyone stands where the newest snapshot had them */
function nsFlush() {
  nsPlay(1e9);
  for (const e of G.ents) { const w = NSY.W.get(e.id); if (w && w.p && e !== G.me) e.pos = [...w.p] }
  if (G.me && NSY.pr && NSY.pr.on) G.me.pos = [...NSY.pr.pos];
  const t = NSY.lastGt || G.t; nsReset(); G.t = t;
}
/* a new host (mig): its clock is not the old one's */
/* (in a lobby there is no night: what is left over from the last one is dropped, not played) */
function nsNewHost() { if (LB.host) return; if (G.setup) nsPlay(1e9); else NSY.buf = []; NSY.off = null; NSY.hr = []; NSY.lastGt = 0; NSY.seq = -1; NSY.smp.clear() }
