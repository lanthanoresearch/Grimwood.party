/* ===== The heat decoy (docs/work/gear-rules.md): work to set up, then a tall warm thing standing there =====
   Carried folded on the belt (39m-slots) and taken in one hand for it. Holding Use puts it on the ground and sets it up: three legs out, then the foil column is
   pulled up out of its foot, fold by fold, and capped. Plain, and no likeness of a person (owner message 287): what looks
   for warmth is taken in, not what looks. It takes DECOY_SET seconds of quick hands (never under five), crouched over it. Let go and it stays as far as it got for a moment, then folds itself up again; anyone can carry on where it
   is. Once up it warms, stands there as warm as a person for DECOY_T seconds, cools, and stays standing, cold, for the
   rest of the night. An AI monster with its heat sight on takes a warm one for a person until it is close, and tears
   it. Setting it up and standing (it.set, 0 to 1; it.up, it.on) are the host's, sent with the item (40-sim itemDirty). */
const DECOY_T = 90, DECOY_SET = 6.6;
/* how warm it is (0..1) from when it was set off: warm in a few seconds, cold again in about half a minute */
function decoyHeat(it) { if (it.on == null) return 0; const a = G.t - it.on; return a < 0 ? 0 : smooth(0, 5, a) * (a < DECOY_T ? 1 : exp(-(a - DECOY_T) / 9)) * (it.cut ? .25 : 1) }
/* it stands, half or whole, or is torn: nobody picks that up again */
const decoyStands = it => it.k == 'decoy' && (it.up || it.cut || it.set > 0);
/* what Use does about one: carry on with a half-made one here, or start with the one in your hands */
function decoyFor(e) {
  if (e.state != 'ok' || e.mon) return null;
  const say = it => ({a: 'setup', it, t: DECOY_SET, p: add(it === e.tool ? decoySpot(e) : it.p, [0, .25 + .95 * smooth(.15, .7, it.set || 0), 0]), s: it.set > 0 ? 'Hold to finish the heat decoy' : 'Hold to set up the heat decoy'});
  if (arms(e)) for (const it of G.items) if (it.k == 'decoy' && it.set > 0 && !it.up && !it.cut && dist2(it.p, e.pos) < 1.5 && abs(it.p[1] - e.pos[1]) < 1.2) return say(it);
  return e.tool && e.tool.k == 'decoy' && e.ground && e.wL == null ? say(e.tool) : null;
}
/* where it goes: before you and to the right, the side the camera looks over, so your own back is never in front of it */
function decoySpot(e) { const a = (e.look ?? e.yaw) - .62, x = e.pos[0] + sin(a) * .8, z = e.pos[2] + cos(a) * .8; return [x, surf(x, z, e.pos[1] + .5) + .01, z] }
/* the first moment of holding Use: out of the hand and onto the ground (40-sim useStep) */
function decoyBegin(e, it) {
  if (it === e.tool) {
    const p = decoySpot(e); e.tool = null; delete it.o; refreshHold(e);
    Object.assign(it, {p, yaw: e.yaw + PI, fly: 0, lean: 0, q: null, stuck: 0, d: [0, 1, 0], set: .01, wk: G.t});
    if (!G.items.includes(it)) { idFree(it); G.items.push(it) }
    itemDirty(it); emit('snd', {n: 'cloth', p: it.p});
  }
  e.use.t = (it.set || 0) * DECOY_SET;
}
/* every step of the work: the item keeps how far it is, so it can be left and taken up again */
function decoyWork(e, it, dt) {
  const s0 = it.set, s = it.set = min(1, e.use.t / DECOY_SET); it.wk = G.t;
  if (floor(s * 12) != floor(s0 * 12)) itemDirty(it);   // (a dozen small messages in all; the pages move it smoothly between)
  if (floor(s * 7) != floor(s0 * 7)) emit('snd', {n: s < .45 ? 'click' : 'cloth', p: it.p});
}
function decoyUp(it) { it.set = 1; it.up = 1; if (it.on == null) it.on = G.t; itemDirty(it); emit('snd', {n: 'hiss', p: it.p}) }
/* left half-made: after a few seconds it folds up again, a third as fast as it was made */
function decoyFold(dt) {
  for (const it of G.items) if (it.k == 'decoy' && it.set > 0 && !it.up && !it.cut && G.t - (it.wk || 0) > 4) {
    const s0 = it.set, s = it.set = max(0, s0 - dt / DECOY_SET / 3);
    if (!s) delete it.set; if (!s || floor(s * 12) != floor(s0 * 12)) itemDirty(it);
  }
}
/* an AI person with one in hand: it is work for a quiet moment. Set up when the creature is known to be about but not
   close, away from where they mean to be; dropped at once when it comes. True: they are busy with it */
function aiDecoy(e, I, A, th, age, td) {
  const mine = e.tool && e.tool.k == 'decoy', belt = !mine && hipAt(e, 'decoy') >= 0, half = !mine && e.use && e.use.k == 'setup';
  if (!mine && !half && !belt) return false;
  if (e.state != 'ok' || !e.ground || e.act || A.hide > 0 || bleeding(e)) return false;
  const near = th && age < 6 ? td : 99;
  if (near < (half ? 14 : 26) || !half && !(th && age < 40) && !(A.dcy > 0 && G.t > A.dcy)) { if (!A.dcy) A.dcy = G.t + 50 + r01() * 120; return false }
  /* off the belt with it first (39m-slots) */
  if (!half && belt) { if (!slotStart(e, beltCode('decoy'))) return false; I.mx = I.mz = 0; A.why = 'decoy'; return true }
  const x = interact(e); if (!x || x.a != 'setup') return false;
  /* it will not go up here, whatever it is: something else for a while */
  if (!(G.t - A.dcL < 2)) A.dc0 = G.t; A.dcL = G.t; if (G.t - A.dc0 > 15) { if (G.t - A.dc0 < 40) return false; A.dc0 = G.t }
  I.use = e.usedE && !e.use ? 0 : 1; I.mx = I.mz = 0; I.run = I.crouch = 0; A.why = 'decoy'; return true;
}

/* the AI Beast with its heat sight on: a warm decoy it can see pulls it in, as if a person stood there; close up it
   sees what it is, tears it and loses interest (a person close to it still counts as a person) */
function decoyLure(m, A, H) {
  A.fk = A.fk || new Set();
  let best = null, bd = 1e9;
  for (const it of G.items) {
    if (it.k != 'decoy' || it.fly || A.fk.has(it.id) || it.on == null) continue;
    const d = dist(it.p, m.pos);
    /* close enough to see it is no one (heat sight or not) */
    if (d < 4.5) { A.fk.add(it.id); if (it.up) { it.cut = 1; it.up = 0; itemDirty(it); emit('snd', {n: 'tear', p: it.p}) } A.tk = 0; continue }
    if (!(m.pow > 0) || isPale(m)) continue;   /* (the Pale One sees no heat) */
    const h = decoyHeat(it); if (h < .3 || d > HEAT_R * h || d > bd) continue;
    if (!los(add(m.pos, [0, 2.4, 0]), add(it.p, [0, 1.1, 0]))) continue;
    best = it; bd = d;
  }
  if (!best) return;
  /* whoever it was after and has not actually seen for a moment: it thinks this is them */
  for (const h of H) { const K = A.know.get(h.id); if (K && !(K.q == 2 && G.t - K.t < .5 && dist(K.p, h.pos) < 2)) { if (dist(h.pos, best.p) > 6) { K.p = [...best.p]; K.v = [0, 0, 0]; K.t = G.t; K.q = 2; K.dc = best.id } } }
}

/* ---------- what it looks like ----------
   One set of parts for every stage, each made at the point it moves about: the canister it was packed in is its foot,
   three legs swing out of it, and a column of pleated foil sheet (dark, mirror-like: it shines only where a light catches
   it) is drawn up out of it to about a person's height, with a flat cap that is its handle. */
const DCY = {hub: .3, top: 1.62};
function decoyMeshes() {
  const M = () => new Mesh(), o = {}, up = (y0, y1, rs) => rs.map((_, i) => [0, y0 + (y1 - y0) * i / (rs.length - 1), 0]);
  /* crinkled: the sheet bunches into many small folds that each catch a light differently */
  const foil = k => (t, a) => 1 + .07 * sin(a * 7 + t * k) + .05 * sin(a * 13 - t * k * 1.7) + .03 * sin(a * 23 + t * k * 3.1);
  /* folded, as it is carried and lies about: a foil canister with dark end caps and a red band (along z, as it is held) */
  const dc = M(); dc.tube([[0, 0, -.11], [0, 0, .11]], [.04, .04], 14, 26, {cap: 21, flare: (t, a) => 1 + .05 * sin(a * 9 + t * 40)}); dc.tube([[0, 0, .02], [0, 0, .05]], [.0415, .0415], 14, 30);
  o.decoy = dc;
  /* the same canister standing, its foot */
  const c = M(); c.tube([[0, .0, 0], [0, .012, 0], [0, .012, 0], [0, .2, 0], [0, .2, 0], [0, .222, 0]], [.043, .043, .04, .04, .043, .036], 14, 21, {cap: 21}); c.tube([[0, .03, 0], [0, .19, 0]], [.0412, .0412], 14, 26, {flare: (t, a) => 1 + .04 * sin(a * 9 + t * 40)}); c.tube([[0, .13, 0], [0, .16, 0]], [.0425, .0425], 14, 30);
  o.dcCan = c;
  /* a leg, hanging from its hinge: a flat strut and a rubber foot */
  const l = M(); l.tube([[0, 0, 0], [0, -.2, 0], [0, -.4, 0]], [.0075, .006, .0055], 6, 20); l.tube([[0, -.385, 0], [0, -.41, 0]], [.011, .012], 8, 22, {cap: 22}); o.dcLeg = l;
  /* the column, a metre of it (stretched to where it has got to): bellows of foil with a wire in every fold, straight, a little
     narrower at the top, and a collar at its foot */
  const b = M(), n = 23, Y = [], W = []; for (let i = 0; i <= n; i++) { Y.push(i / n); W.push((.148 - .026 * i / n) * (i % 2 ? 1 : .89)) }
  b.tube(Y.map(y => [0, y, 0]), W, 22, 26, {flare: (t, a) => 1 + .012 * sin(a * 5 + t * 9) + .010 * sin(a * 11 - t * 23)}); o.dcBody = b;
  const r = M(); r.tube([[0, -.02, 0], [0, .035, 0], [0, .035, 0], [0, .05, 0]], [.15, .15, .14, .12], 22, 21, {cap: 21}); o.dcCol = r;
  /* the cap: a shallow plate with the red band round it and a folding handle on top */
  const h = M(); h.tube([[0, -.03, 0], [0, .03, 0], [0, .03, 0], [0, .042, 0]], [.132, .132, .126, .06], 22, 21, {cap: 21}); h.tube([[0, -.012, 0], [0, .014, 0]], [.1345, .1345], 22, 30);
  h.tube([[-.055, .035, 0], [-.05, .072, 0], [-.025, .088, 0], [.025, .088, 0], [.05, .072, 0], [.055, .035, 0]], [.007, .007, .0085, .0085, .007, .007], 7, 20); o.dcCap = h;
  return Object.fromEntries(Object.entries(o).map(([k, m]) => [k, m.build()]));
}
/* how each part of it stands at stage u: its legs one after another, the cap drawn up in five pulls (heave: how hard it is being pulled just
   now). The hands of whoever works at it go by the same (11d-doing DOK.setup) */
function decoyShape(u) {
  const S = (a, b) => smooth(a, b, u), base = DCY.hub - .02, x = clamp((u - .27) / .66) * 5, k = floor(x), z = x - k;
  const pull = (min(k, 5) + (k < 5 ? smooth(.12, .8, z) : 0)) / 5;
  return {legs: [0, 1, 2].map(i => S(.045 + i * .06, .083 + i * .06)), up: S(.21, .26), col: S(.22, .28), base, top: base + lerp(.05, DCY.top - base - .04, pull), heave: k < 5 && u > .27 ? sin(PI * clamp((z - .12) / .68)) ** 2 : 0};
}
/* where the foot of a leg is that is s of the way out, from the middle of the decoy (a: which way that leg goes) */
function decoyFoot(s, a) { const w = lerp(.06, 1.02, s), l = .41 * lerp(.52, 1, s), r = .035 + l * sin(w); return [sin(a) * r, max(.02, .235 - l * cos(w)), cos(a) * r] }
/* its parts at stage u, for the picture (85). it.su is where the picture has got to: the clock of whoever works at it (11d), else it follows it.set smoothly */
function decoyProps(it, props) {
  const T = it.up || it.cut ? 1 : it.set || 0; if (!(it.sut > T0 - .1 && it.sut <= T0)) it.su = it.su == null || abs(it.su - T) < .002 ? T : it.su + (T - it.su) * .12;
  const u = it.su, q0 = qY(it.yaw || 0), Y = rotYXZ(it.yaw || 0, 0, 0), Z = decoyShape(u);
  /* torn: what is left of it lies there */
  const D = it.cut ? rotYXZ(it.yaw || 0, 1.42, 0) : Y, sc = it.cut ? [1.15, 1, .5] : [1, 1, 1];
  const put = (m, o, R, s) => props.push({m, p: add(it.p, m3v(D, o)), q: R ? m3q(m3m(D, R)) : it.cut ? m3q(D) : q0, s: s ? s.map((v, i) => v * sc[i]) : sc, ts: 1});
  /* legs out one by one, the foot pushed down on them, then the column in five pulls, a hand's breadth or two each */
  const {base, top} = Z; put('dcCan', [0, .02 + .06 * max(Z.up, .5 * (Z.legs[0] + Z.legs[1] + Z.legs[2]) / 3), 0], null, [1, 1, 1]);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5, d = [sin(a), 0, cos(a)]; put('dcLeg', [d[0] * .035, .245, d[2] * .035], m3m(rotYXZ(a, 0, 0), rotYXZ(0, -lerp(.06, 1.02, Z.legs[i]), 0)), [1, lerp(.52, 1, Z.legs[i]), 1]) }
  const o_ = Z.col; if (o_ > .02) { const w = lerp(.3, 1, o_); put('dcCol', [0, base, 0], null, [w, 1, w]); put('dcBody', [0, base + .03, 0], null, [w, max(.02, top - base - .03), w]); put('dcCap', [0, top + .03, 0], null, [w, 1, w]) }
}
