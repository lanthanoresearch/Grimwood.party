/* ===== "Follow": asked is asked =====
   Somebody asked to come along said yes and then went on with what they were at: to a torch they had seen lying, a body to look at, a
   lamp to hold for somebody of their own group, hiding, making a fire. And while they were being asked they walked on, out of reach of
   the question. Now they stand still for whoever turns to them, drop what they were doing, and for the first while, and whenever they
   are far behind, nothing small takes them away again. What still comes first: danger, blood, somebody on the ground, water. */
const FOLLOW = {look: .22, stand: 4.5, fresh: 22, far: 15};
const followsCmd = (e, A = e.ai) => !!(e.fw && A && A.fk == 'cmd');
/* has to keep close now: just asked, or fallen behind */
function followClose(e, A) { if (!followsCmd(e, A)) return false; const P = ent(e.fw); return !!P && alive(P) && !P.mon && (G.t - A.fs < FOLLOW.fresh || dist2(P.pos, e.pos) > FOLLOW.far) }
/* the player who has stopped beside them and looks at them, or is asking right now */
function followAsker(e, A) {
  for (const P of humansH()) {
    if (P.fw || e.fw === P.id || P.state != 'ok' || dist2(P.pos, e.pos) > FOLLOW.stand || abs(P.pos[1] - e.pos[1]) > 1.8) continue;
    if (P.use && P.use.k == 'team' && teamFor(P) === e) return P;
    const v = sub(e.pos, P.pos), d = hypot(v[0], v[2]), f = dirOf(P.look);
    if (hypot(P.vel[0], P.vel[2]) < 1.2 && d > .3 && (v[0] * f[0] + v[2] * f[2]) / d > .93 && teamFor(P) === e) { A.fla = A.flp === P.id && G.t - A.flt < .3 ? A.fla : G.t; A.flp = P.id; A.flt = G.t; /* (a few seconds: somebody who only looks is not waited for) */ if (G.t - A.fla > FOLLOW.look && G.t - A.fla < 5) return P }
  }
  return null;
}
{ const f = startFollow; startFollow = (h, P, kind) => {
  const A = h.ai; f(h, P, kind); if (kind != 'cmd') return;
  A.goal = null; A.gt = max(A.gt || 0, G.t + 3); A.gone = 0; A.mfr = null; if (A.mfg && !(h.use && h.use.k == 'mkfire')) { A.mfg = null; if (kitHeld(h)) { h.tool = null; settle(h) } A.mfn = G.t + 30 }
  if (!(A.threat && G.t - A.threat.t < 6)) A.hide = 0; if (A.lo) A.lo.up = 0; A.dto = A.way = null; if (A.tagG != null) { const b = entById(A.tagG); if (b && b.tagW == h.id) b.tagW = null; A.tagG = null } A.tagC = G.t + FOLLOW.fresh;
  if (h.use && h.use.k != 'treat' && h.use.k != 'self' && h.use.k != 'mkfire') h.use = null; if (h.seat) h.seat = null;
} }
{ const f = humAI; humAI = (e, A, I, dt) => {
  if (e.state == 'ok' && alive(e) && !e.human) {
    if (followClose(e, A) && !(A.goal && /^(lit|fire)$/.test(A.goal.k) && dist2(ent(e.fw).pos, e.pos) < 9)) { A.goal = null; A.gt = max(A.gt || 0, G.t + .4); A.tagC = max(A.tagC || 0, G.t + 1) }
    const th = A.threat, P = !e.wsw && !e.act && !e.use && !e.lad && !(A.gone > G.t) && !(A.hide > 0) && !A.mad && !(th && G.t - th.t < 6 && dist2(th.p, e.pos) < 30) && !bleeding(e) && followAsker(e, A);
    if (P) { f(e, A, I, 0); if (/treat|help|fight|water/.test(A.why)) return; I.mx = I.mz = I.run = I.use = I.x = I.g = I.jump = 0; A.why = 'ask'; const [y, p] = lookAt(e, P.pos, 1.5); A.wy = y; A.wp = clamp(p, -.5, .5); return }
  }
  f(e, A, I, dt);
} }
/* a job of the night near by can wait until they have caught up */
{ const f = helpFw; helpFw = e => !(e.ai && followClose(e, e.ai)) && f(e) }
