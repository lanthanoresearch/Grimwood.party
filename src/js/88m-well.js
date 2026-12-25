/* ===== In a well (owner message 222; what a well is: 22g-well, getting onto its rim: 88l-over) =====
   Who gets in falls 6 m into deep water and swims there. There is no way out. Treading water in a narrow shaft with nothing to
   hold costs more than in a pond; when the endurance is spent the head goes under a little longer each time, and stays there.
   Somebody of average endurance swims for some 45 s and is dead some 35 s after that; more endurance is more time. */
const WELL_DRAIN = .9, WELL_SINK = [6, 16];   /* extra energy a second, and from when to when after it is spent one goes down (s) */
{ const f = swimStep; swimStep = (e, I, dt, wx, wz) => {
  const W = !e.mon && wellIn(e.pos); if (!W) { e.wsk = 0; return f(e, I, dt, wx, wz) }
  const was = e.wbob || 0; if (!e.away) e.en -= WELL_DRAIN * dt; f(e, I, dt, wx, wz); if (e.state == 'dead' || !e.wsw || e.away) return;
  e.wsk = e.tired ? (e.wsk || 0) + dt : 0; if (!e.wsk) return;
  const k = smooth(WELL_SINK[0], WELL_SINK[1], e.wsk), B = wBody(e); if (k > 0) { e.brth = min(e.brth ?? B.air, lerp(B.air, 9, k)); e.wbob = max(e.wbob, damp(was, .12 + 1.4 * k, 3, dt)) }
} }
/* where the hips of a body are, or null while it is on its feet */
function wellHips(e) { const g = e.rig, R = g && g.rag, k = g && g.k || 1; return R ? [R.p.pel[0] * k, R.p.pel[1] * k, R.p.pel[2] * k] : null }
/* a person: held in the creature's hands or under it, a well is a block of stone as before; knocked over the rim, they are where their body is */
{ const f = hunterStep; hunterStep = (e, I, dt) => {
  if (!WELLK.size || !e.pos || !wellAt(e.pos[0], e.pos[2])) { f(e, I, dt); return }
  if (e.state == 'held' || e.state == 'pinned') { wellGo = -1; try { f(e, I, dt) } finally { wellGo = 0 } return }
  const lying = () => e.state == 'down' || e.state == 'dead', at = () => { const h = lying() && wellHips(e), W = h && wellIn(h, .1); if (!W) return null; const D = hypot(h[0] - W.x, h[2] - W.z) || 1, s = min(1, .5 / D); e.pos = [W.x + (h[0] - W.x) * s, max(W.b, h[1] - .12), W.z + (h[2] - W.z) * s]; if (h[1] > W.L + .25) { e.wtum = 0; e.ground = false } return W };
  const W = at(); inWellOf(W, () => f(e, I, dt)); at();
} }
/* the creature: for it a well is what it always was, solid, whatever it does over one. The minds of the AI see it so too */
{ const f = monsterStep; monsterStep = (m, I, dt) => { wellGo = -1; try { f(m, I, dt) } finally { wellGo = 0 } } }
{ const f = aiThink; aiThink = (e, dt) => { if (!e.mon && wellIn(e.pos)) return wellMind(e, f(e, dt)); wellGo = -1; try { return f(e, dt) } finally { wellGo = 0 } } }
/* an AI person down there: treads water, calls, looks up */
function wellMind(e, I) { const t = G.t * .5 + e.id; I.mx = sin(t) * .3; I.mz = cos(t) * .3; I.run = 0; I.pitch = damp(e.pitch || 0, .9, 1, .033); I.atk = I.thr = 0; return I }
/* the body as it is drawn, and as it falls */
{ const f = Rig.prototype.update; Rig.prototype.update = function (e, dt, G_) {
  if (!WELLK.size || !e.pos || !wellAt(e.pos[0], e.pos[2]) || e.gib) return f.call(this, e, dt, G_);
  if (e.mon || e.state == 'held' || e.state == 'pinned') { const g = wellGo; wellGo = -1; try { return f.call(this, e, dt, G_) } finally { wellGo = g } }
  const h = wellHips(e), W = wellIn(h || e.pos, h ? .3 : .15); inWellOf(W, () => f.call(this, e, dt, G_));
  const R = this.rag, k = this.k || 1; if (W && R) { const q = 1 - exp(-20 * dt); for (const j of RAGK) wellHold(W, R.p[j], R.o[j], R.rad[j] * k * .8, q, k); R.sleep = 0 }
} }
/* a thing: through the mouth it is in as a whole; thrown at the stone from outside it stays outside */
{ const f = bodyStep; bodyStep = (it, dt, hit) => {
  const V = WELLK.size && it.p ? wellAt(it.p[0], it.p[2]) : null; if (!V) return f(it, dt, hit);
  const W = wellIn(it.p); if (W) { const r = inWellOf(W, () => f(it, dt, hit)), Q = it.q; if (Q) { wellHold(W, Q.a, Q.pa, .06); wellHold(W, Q.b, Q.pb, .06) } else wellHold(W, it.p, [0, 0, 0], .2); return r }
  const low = it.p[1] < V.rim - .05, x = it.p[0] - V.x, z = it.p[2] - V.z, D = hypot(x, z) || 1, n = [x / D, z / D]; if (!low) return f(it, dt, hit);
  let r; wellGo = -1; try { r = f(it, dt, hit) } finally { wellGo = 0 }
  /* how far the point of it that is furthest in has got through the stone, seen from where it came: all of it back by that much, and off the stone again */
  const Q = it.q, P = Q ? [Q.a, Q.b, it.p] : [it.p]; let in_ = 0; for (const p of P) if (hypot(p[0] - V.x, p[2] - V.z) < .97) in_ = max(in_, .98 - ((p[0] - V.x) * n[0] + (p[2] - V.z) * n[1])); if (in_ <= 0) return r;
  const X = n[0] * in_, Z = n[1] * in_; it.p[0] += X; it.p[2] += Z; if (Q) for (const [p, o] of [[Q.a, Q.pa], [Q.b, Q.pb]]) { const v = [p[0] - o[0], p[2] - o[2]], s = min(0, v[0] * n[0] + v[1] * n[1]); p[0] += X; p[2] += Z; o[0] = p[0] - (v[0] - 1.25 * s * n[0]) * .7; o[2] = p[2] - (v[1] - 1.25 * s * n[1]) * .7 }
  it.thr = 0; return r;
} }
/* a body in a well comes up again and floats with its back out of the black water: that is where it is found */
{ const f = Rig.prototype.ragWaterPrep; Rig.prototype.ragWaterPrep = function (e) { const W = f.call(this, e); if (W) { const h = W.dead && wellHips(e), w = h && wellIn(h, .1); W.well = w ? 1 : 0; if (w) for (const q in W.L) if (W.L[q] != null) W.L[q] += (RAG_BUOY[q] ? .1 : -.06) / (this.k || 1) } return W } }
/* (still on its way down the shaft, or up through the water, it is not to be stopped) */
{ const f = wDrift; wDrift = e => { const h = wellHips(e); return h && wellIn(h, .1) ? abs(h[1] - wellAt(h[0], h[2]).L) > .5 : f(e) } }
/* friends do not drown at the edge of somebody who cannot be reached: they leave them (49-water-ai) */
{ const f = wHelpAI; wHelpAI = (e, A, I, H, face) => WELLK.size && H.some(o => wellIn(o.pos)) ? f(e, A, I, H.filter(o => !wellIn(o.pos)), face) : f(e, A, I, H, face) }

/* ---------- the view ---------- */
/* an eye that belongs to somebody in a well stays inside its wall */
function wellEye(o, p) { const W = wellIn(p, -.25); if (!W || o[1] > W.rim + .4) return o; const x = o[0] - W.x, z = o[2] - W.z, D = hypot(x, z), R = wellR(W, o[1]) - .2; if (D > R) { o[0] = W.x + x / D * R; o[2] = W.z + z / D * R } return o }
/* a camera over a well that looks down at somebody in it: through the mouth, not through the grass beside it. A funnel over the rim, the shaft under it */
function wellDrop(cam, aim) { const W = wellIn(aim, -.3); if (!W) return cam; const x = cam[0] - W.x, z = cam[2] - W.z, D = hypot(x, z), R = cam[1] < W.rim ? wellR(W, cam[1]) - .22 : WELL_R - .22 + (cam[1] - W.rim) * .8; if (D > R) { cam[0] = W.x + x / D * R; cam[2] = W.z + z / D * R } return cam }
