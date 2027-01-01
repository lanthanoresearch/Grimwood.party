/* ===== The Skinwalker among people: what the AI makes of it (53e-skin-form, docs/work/skinwalker.md) =====
   PEOPLE. From afar they see one of their own. A doubt grows (A.sws, for each Skinwalker they have in sight) with how near it is, how
   well they can make it out (53-sense: light, cover, the way they look) and how long: past DOUBT.far there is nothing to notice,
   nearer than DOUBT.near nothing to miss. Half in doubt they stop, turn a light on it and step back; when they know, it is the monster
   to them (A.threat) and stays it for as long as they keep it in sight. Whoever has been through that once is careful with
   strangers for the rest of the night. They hear nothing wrong in its steps: they are a person's.
   THE SKINWALKER. It takes a person's shape where nobody can see it do so, walks up like somebody lost, keeps behind a group, comes near
   whoever is alone, and changes back a few metres off or as soon as it can see that they have found it out: a gun on it, somebody
   running from it, a blow. */
const DOUBT = {
  far: 21, near: 6.5,       // metres: nothing wrong to see beyond, no doubt within
  slow: .03, fast: .6,   // how much doubt a second brings at either end, for somebody it stands in good sight of
  sure: 2,                // and within near
  half: .3,               // from here they stop and look (1: they know)
  shy: 1.2,               // how much quicker, for each time they have been fooled
  forget: 25              // seconds out of sight until they take it for a person again
};
const skinWits = () => [.7, 1, 1.35][compOf()];
/* what e thinks of the Skinwalker m */
const skinB = (e, m) => { const A = e.ai, L = A.sws || (A.sws = new Map()); let B = L.get(m.id); if (!B) L.set(m.id, B = {k: 0, t: G.t, see: -99, d: 99, sv: 0}); return B };
/* does e take m for a person? Called whenever e looks about (humAI); it is then left alone as a danger */
function skinFooled(e, m) {
  if (!isSkin(m)) return false;
  const A = e.ai, B = skinB(e, m), th = A.threat, dt = clamp(G.t - B.t, 0, .5); B.t = G.t;
  const sv = senseSee(e, m), d = dist(e.pos, m.pos); if (sv > .05) { B.see = G.t; B.d = d; B.sv = sv }
  if (!skinIs(m)) { if (B.know && G.t - B.see > DOUBT.forget) B.know = 0; if (sv > .05 && th && th.id == m.id && th.see) skinKnow(A, B); return false }
  /* seen while it was still the other thing, or somebody near them cried out about it: they know what it is */
  if (!B.know && th && th.id == m.id && G.t - th.t < 1.5) skinKnow(A, B);
  if (B.know) { if (G.t - B.see < DOUBT.forget) return false; B.know = 0; B.k = 0 }
  if (sv > .05 && d < DOUBT.far * (1 + .15 * min(3, A.shy || 0))) {
    const u = clamp((DOUBT.far - d) / (DOUBT.far - DOUBT.near)), r = d < DOUBT.near ? DOUBT.sure : lerp(DOUBT.slow, DOUBT.fast, pow(u, 1.6));
    B.k += r * (.3 + .8 * min(1.2, sv)) * skinWits() * (1 + DOUBT.shy * min(2, A.shy || 0)) * dt;
  } else if (d < 2.6 && dot(dirOf(e.look), norm([m.pos[0] - e.pos[0], 0, m.pos[2] - e.pos[2]])) > -.2) B.k += .7 * dt;   // (in the dark, but near enough to smell)
  else B.k = max(0, B.k - .03 * dt);
  if (B.k < 1) return true;
  skinKnow(A, B); A.threat = {p: [...m.pos], v: [...m.vel], t: G.t, id: m.id, see: 1}; A.alarm = G.t; A.lastT = m.id; A.fear = min(1, A.fear + .3 * scareK(e)); emit('snd', {n: 'scream', p: e.pos, id: e.id}); return false;
}
/* (told, or struck from behind: it counts from then, though they have not set eyes on it) */
function skinKnow(A, B) { B.see = G.t; if (!B.know) { B.know = 1; A.shy = (A.shy || 0) + 1 } B.k = 1 }
/* a blow from it, or one that lands on it, says what it is */
{ const f = blowTo; blowTo = (h, d, by, ...a) => { const m = by && by.of || by; if (h && h.ai && !h.mon && isSkin(m)) skinKnow(h.ai, skinB(h, m)); return f(h, d, by, ...a) } }

/* somebody out there, and nothing wrong with them, or not quite nothing. true: that is all e does now */
function strangerAI(e, A, I, face) {
  if (!A.sws || !A.sws.size || e.state != 'ok') return false;
  if (I.th == 2) I.th = 1;
  let m = null, B = null; for (const x of monsters()) if (skinIs(x) && alive(x)) { const b = A.sws.get(x.id); if (b && !b.know && G.t - b.see < 1.3 && (!B || b.d < B.d)) { m = x; B = b } }
  if (!m) return false;
  const p = m.pos, d = dist2(p, e.pos), shy = A.shy || 0;
  if (B.k >= DOUBT.half || shy && d < 26) {
    /* something is off: they stop, look at it in the best light they have, and back away from it as it comes */
    if (!B.off) { B.off = 1; emit('snd', {n: r01() < .5 ? 'gasp' : 'talk', p: e.pos, id: e.id}) }
    A.why = 'doubt'; face(p, 1.35); if (e.lt && e.lt.k == 'torch') I.th = 2; if (e.lt && e.lt.k == 'flash' && !e.lt.lit && A.clk > .5) { I.f = 1; A.clk = 0 }
    if (B.k > .6 && e.tool && e.tool.ammo > 0) I.aim = 1;
    if (d < 15) { const a = atan2(e.pos[0] - p[0], e.pos[2] - p[2]); if (I.th == null || d < 11) { I.mx = sin(a) * .8; I.mz = cos(a) * .8 } }
    return true;
  }
  B.off = 0;
  if (d > 48 || d < 9 && !A.meet) return false;
  if (!A.meet && !(A.meetT > G.t)) {
    /* one of theirs, from here: they call, wait for it, or go to meet it, as they are; or go on with what they were at */
    const r = r01(), c = .15 + .3 * (A.cur ?? .5) + .2 * A.loyal, k = r < c ? 'go' : r < c + .3 ? 'wait' : ''; A.meetT = G.t + 35 + r01() * 40;
    if (k) { A.meet = {k, t: G.t + (k == 'go' ? 9 + r01() * 7 : 4 + r01() * 4), id: m.id}; if (r01() < .7) emit('snd', {n: r01() < .6 ? 'talk' : 'yes', p: e.pos, id: e.id}) }
  }
  const T = A.meet; if (!T) return false;
  if (T.id != m.id || G.t > T.t || A.threat && G.t - A.threat.t < 8) { A.meet = null; return false }
  A.why = 'meet'; face(p, 1.4); if (T.k == 'go' && d > 12) { go(e, I, p, 0, 11); face(p, 1.4) } return true;
}

/* ---------- its own mind ---------- */
const SKM = {
  in: [20, 48],      // metres to whoever it is after, between which it may take the shape
  hid: 14,           // nobody nearer than this when it changes out of sight
  jog: 34,           // farther than this, or while they have it out of sight, it runs when nobody can see it
  tail: [24, 32],    // how far behind a group it keeps
  wait: 18,          // seconds behind a group before it tries its luck anyway
  open: [5, 9],      // it shows itself this near
  tired: [45, 15, 100], // it goes back to hunting as it is after this many seconds in the shape, if for so many it came no nearer; or after so many, whatever comes
  lost: 20           // and this many without having heard or seen them
};
/* nobody has it in sight as far as it can tell: those it knows of are far, turned away, or behind something */
const skinUnseen = m => !hunters().some(h => alive(h) && (dist(h.pos, m.pos) < SKM.hid || dist(h.pos, m.pos) < 70 && senseSee(h, m) > .04));
/* it is on to somebody who is on to it: only what it can see of them. 2: a gun on it, or a blow */
function skinCaught(m, h) {
  if (G.t - (m.hitT ?? -99) < 1) return 2; const d = dist2(h.pos, m.pos); if (d > 34 || !(monSees(m, h) > 0)) return 0;
  const w = norm([m.pos[0] - h.pos[0], 0, m.pos[2] - h.pos[2]]), on = dot(dirOf(h.look ?? h.yaw), w); if (h.aim && h.tool && h.tool.ammo > 0 && on > .96) return 2;
  const v = hypot(h.vel[0], h.vel[2]); return d < 24 && v > 3.4 && (h.vel[0] * w[0] + h.vel[2] * w[2]) / v < -.55 ? 1 : 0;
}
/* does it go as a person now? Out of sight, with somebody to walk up to, and not in the middle of a hunt */
function skinCan(m, A) {
  if (m.form || skinNo(m) || G.t < (A.swT || 0) || monAsleep()) return null; if (A.mode == 'strike' || A.mode == 'fetch' || A.mode == 'over' || m.tool || G.t - (m.hitT ?? -99) < 6) return null;
  let b = 1e9, w = null; for (const h of hunters()) if (alive(h) && !isLeft(h)) { const K = A.know.get(h.id); if (K && (K.q || G.t - (K.lt ?? -99) < 6)/* (heard or seen just now: it does not dress up for a guess) */) { const d = dist2(K.p, m.pos); if (d < b) { b = d; w = {id: h.id, p: [...K.p], t: G.t} } } }
  return b < SKM.in[0] || b > SKM.in[1] || !skinUnseen(m) ? null : w;
}
function skinWants(m, A) {
  const w = skinCan(m, A); if (!w) return false; A.swT = G.t + 8; A.swm = w;   // (whom it means, and where: the change takes a while)
  return r01() < [.7, .75, .6, .35][hardOf(m)];
}
/* somebody has died under its hands while it was a person. It cannot be sure of that either (50d): it takes its own shape again there,
   over them, and goes on as it does with all the others. true: that is all it does now */
function skinOver(m, A, I, P) {
  if (!A.mu) {
    const D = A.mud || (A.mud = new WeakSet()), h = hunters().find(h => h.state == 'dead' && h.lastMon === m.id && !D.has(h) && (h.deadT || 0) < 3 && isMonHow(h.how) && !h.out && !h.left && dist(h.pos, m.pos) < 5 && !(h.under > .6) && !rimOver(h.pos));
    if (!h) return false; D.add(h); mullStart(m, A, h, 0, 0); A.mu.end += SKW.t; A.sww = null;
  }
  const [a, b] = lookAt(P, mullAt(A.mu), .1); A.wy = a; A.wp = clamp(b, -.9, .5); A.why = 'over';
  if (G.t > A.mu.end) { mullDrop(m, A); A.mode = 'prowl'; A.mt = 0; A.swT = G.t + 20 }
  if (!skinNo(m)) I.q = 1; return true;
}
/* as a person: P is the body it has, so its ways are a person's ways */
function skinMind(m, A, I, dt) {
  const P = skinMan(m) || m, H0 = hunters().filter(h => alive(h) && !h.kst), H = H0.filter(h => !isLeft(h))/* (not whom it left for dead: 50c) */, W = A.sww || (A.sww = {t0: G.t, t: 0, open: lerp(...SKM.open, r01()), pause: G.t + 5 + r01() * 5, ...(A.swm && G.t - A.swm.t < 10 ? {mem: {...A.swm, t: G.t}, tg: A.swm.id, sel: G.t + 6} : {})}); A.why = 'person';
  monKnow(m, A, H0, nightQ()); if (skinOver(m, A, I, P)) return;
  /* nobody left to walk up to: itself again, away from those it left */
  if (!H.length) { if (!H0.length || skinUnseen(m)) { if (!skinNo(m)) I.q = 1; return } W.run = G.t + 1 }
  /* (a player waits to take it over, 94f-pub-role: it draws back from everybody) */
  if (m.sub && m.subF != null) W.run = G.t + 1;
  const off = () => { const v = norm([m.pos[0] - W.from[0], 0, m.pos[2] - W.from[2]]); go(P, I, madd(m.pos, v, 14), 1, 1); A.wy = atan2(I.mx, I.mz); A.wp = 0; if (skinUnseen(m)) W.run = 0 };
  if (W.run > G.t && (!H.length || m.sub)) { const n = [...H0].sort((a, b) => dist2(a.pos, m.pos) - dist2(b.pos, m.pos))[0]; W.from = n ? [...n.pos] : [m.pos[0] + 1, 0, m.pos[2]]; off(); return }
  const at = h => { const K = A.know.get(h.id); return K ? K.p : h.pos }, mates = h => H.filter(o => o !== h && dist2(at(o), at(h)) < 13).length;
  /* whom: near, alone, and not the one with the gun */
  if (!(W.sel > G.t)) { W.sel = G.t + 2.5; W.tg = H.map(h => [dist2(at(h), m.pos) + 16 * mates(h) + (A.know.get(h.id)?.q == 2 && h.tool && h.tool.ammo > 0 ? 12 : 0) - (W.tg == h.id ? 10 : 0), h.id]).sort((a, b) => a[0] - b[0])[0][1] }
  const h = H.find(x => x.id == W.tg) || H[0], K = A.know.get(h.id), seen = K && K.q == 2 && G.t - K.t < 1.5;
  /* where it saw or heard them last it goes and looks, all the way; only then does it guess */
  if (seen || K && K.q) W.mem = {id: h.id, p: [...K.p], t: G.t}; else if (W.mem && (W.mem.id != h.id || G.t - W.mem.t > 35 || dist2(W.mem.p, m.pos) < 4)) W.mem = null;
  const T = W.mem ? W.mem.p : at(h), d = dist2(T, m.pos), n = mates(h);
  let c = 0, who = null; for (const o of H) { const q = skinCaught(m, o); if (q > c) { c = q; who = o } }
  const face = (p, y) => { const [a, b] = lookAt(P, p, y); A.wy = a; A.wp = clamp(b, -.7, .7) }, show = o => { const k = A.know.get(o.id); if (k) Object.assign(k, {p: [...o.pos], q: 2, t: G.t + SKW.t, lt: G.t + SKW.t, lp: [...o.pos], m: 1.6});   /* (it was looking at them: it does not forget where they are while it changes) */
    A.sww = null; A.swT = G.t + 25 + r01() * 35; A.bold = G.t + 30; A.tg = o.id; A.sel = G.t + 9; A.rest = 0; A.mode = 'strike'; A.mt = 0; A.pl = G.t; A.pt = null; I.q = 1 };
  /* found out: near enough to have them, it drops the shape; farther off, or with a gun on it, it gets behind something first */
  if (c) { const q = dist2(who.pos, m.pos); if (q < 20 && (q > 2.6 || c > 1 && q > 2)) { show(who); return } if (q >= 20) W.run = G.t + 6, W.from = [...who.pos] }
  if (W.run > G.t) { off(); return }
  const near = H.map(o => [dist2(o.pos, m.pos), o]).filter(([q, o]) => q < 14 && monSees(m, o) > 0).sort((a, b) => a[0] - b[0])[0];
  /* right on top of somebody there is no time to change: it hits them as it is */
  if (near && near[0] < 2.3) { face(near[1].pos, 1.2); if (abs(wrapA(A.wy - I.yaw)) < .4) I.atk = m.cd > 0 ? 0 : 1; W.near = (W.near || 0) + dt; if (W.near > 2.5) show(near[1]); else if (near[0] > 1.1) go(P, I, near[1].pos, 0, 1); return }
  if (near && near[0] < W.open && (n < 2 || G.t - W.t0 > SKM.wait)) { show(near[1]); return }
  W.lost = K && K.q ? 0 : (W.lost || 0) + dt; if (W.gt != h.id || d < W.gd - 1.5) { W.gt = h.id; W.gd = d; W.gain = G.t }   // (when it last came nearer to them)
  const on = G.t - W.t0; if ((on > SKM.tired[0] && G.t - W.gain > SKM.tired[1] || on > SKM.tired[2] || W.lost > SKM.lost) && skinUnseen(m)) { A.sww = null; A.swT = G.t + (W.lost > SKM.lost ? 12 : 40); I.q = 1; return }
  /* a group: a way behind it, for whoever drops back, until it has waited long enough */
  const tail = n >= 2 && G.t - W.t0 < SKM.wait;
  if (tail && d < SKM.tail[1] + (W.tl ? 5 : 0) && K && G.t - (K.lt ?? -99) < 5) {
    W.tl = 1; face(T, 1.4); if (d < SKM.tail[0]) { const v = norm([m.pos[0] - T[0], 0, m.pos[2] - T[2]]); go(P, I, madd(m.pos, v, 6), 0, 1) } A.why = 'tail'; return }
  W.tl = 0;
  /* like somebody lost: a walk that is not quite straight, a stop now and then to look about */
  if (G.t > W.pause) { W.pause = G.t + 7 + r01() * 8; W.stop = G.t + 1 + r01() * 2.2; W.la = (r01() - .5) * 2.4 }
  if (G.t < (W.stop || 0) && d > W.open + 3) { A.wy = atan2(T[0] - m.pos[0], T[2] - m.pos[2]) + W.la * sin((W.stop - G.t) * 1.6); A.wp = 0; return }
  const u = [T[0] - m.pos[0], 0, T[2] - m.pos[2]], s = sin(G.t * .33 + m.seed) * min(7, d * .16); go(P, I, d > 14 ? [T[0] + u[2] / d * s, T[1], T[2] - u[0] / d * s] : T, d > 26 && (d > SKM.jog || !seen) && (W.hid = G.t < (W.hidT || 0) ? W.hid : (W.hidT = G.t + 1.5, skinUnseen(m))) ? 1 : 0, 1.4);
  if (seen && d < 40 && sin(G.t * .7) > -.3) face(T, 1.45); else { A.wy = atan2(I.mx, I.mz) + .5 * sin(G.t * .9 + m.seed); A.wp = 0 }
}
{ const f = monAI; monAI = (m, A, I, dt) => {
  if (!isSkin(m)) return f(m, A, I, dt);
  if (m.fcH > 0 || skinBusy(m)) { const h = hunters().find(x => x.id == A.tg); if (h && !m.form) { const [a] = lookAt(m, (A.know.get(h.id) || h).p || h.pos, 1.2); A.wy = a } return }   // in the change it only waits
  if (m.form) { const P = skinSelf(m); P.ai = A; try { return skinMind(m, A, I, dt) } finally { P.ai = null } }
  A.sww = null; f(m, A, I, dt); I.q = 0;   // (for the others that is their sight)
  if (skinWants(m, A)) { for (const k in I) if (k != 'yaw' && k != 'pitch') I[k] = k == 'dodge' ? null : k == 'stance' ? undefined : 0; I.q = 1; A.dto = null }
} }
