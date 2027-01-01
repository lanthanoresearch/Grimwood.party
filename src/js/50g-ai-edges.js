/* ===== AI people look where they put their feet =====
   They ran away, stepped back from it with a gun, or followed somebody over the lip of a cliff, a roof or a big rock and broke their legs: only
   the way planned in steer() knew of drops, and that only on bare ground. So this is the last word on where an AI person goes, whatever
   sent them there: is there nothing under the feet a few steps on (more when they run), they turn along the edge, the same way for as
   long as it goes on, or they stop. Right behind them, somebody takes a jump that hardly hurts.
   Not on a silo's stairs, a log, a footbridge or a ladder: those ways are walked along their own line. The creature is not touched. */
const LIP = {
  step: .4, grade: 1.3,     // looked at every so many metres; steeper than this is not walked down but fallen down
  max: 2.1, chased: 2.6,    // metres of it that are still all right (it hurts from 2.6 on, 42b-ground); and with it right behind them
  near: .9, run: .42,       // how far on they look, and how much further for every metre a second
  stuck: 10, last: 3.7,     // no way down anywhere for so many seconds: then the lowest side, if it is no higher than this
};
/* how far it is to a drop of more than lim going a from here, looking R metres on; 0: none */
function edgeAhead(e, a, R, lim = LIP.max) {
  const sx = sin(a), sz = cos(a); let y = e.pos[1], f = 0;
  for (let s = LIP.step; s <= R + .01; s += LIP.step) {
    const q = surf(e.pos[0] + sx * s, e.pos[2] + sz * s, y + .6), d = y - q; f = d > LIP.step * LIP.grade ? f + d : 0; if (f > lim) return s; y = q;
  }
  return 0;
}
/* how deep it goes down that way */
function edgeDepth(e, a) { let y = e.pos[1]; for (let s = LIP.step; s <= 2; s += LIP.step) y = min(y, surf(e.pos[0] + sin(a) * s, e.pos[2] + cos(a) * s, y + .3)); return e.pos[1] - y }
const edgeFree = (e, A) => e.state != 'ok' && e.state != 'crawl' || !e.ground || e.wsw || e.lad || e.clg || e.seat || e.ov || A.wst > G.t - .25 || A.wok > G.t || A.why == 'lookout' || A.why == 'ladder' && !!highOn(e);
function edgeMind(e, A, I) {
  const m = hypot(I.mx, I.mz), v = hypot(e.vel[0], e.vel[2]); if (m < .05 && v < 1.5 || edgeFree(e, A)) return;
  const a = m < .05 ? atan2(e.vel[0], e.vel[2]) : atan2(I.mx, I.mz), E = A.edg || (A.edg = {t: 0, s: r01() < .5 ? 1 : -1, n: 0});
  /* (looked at some eight times a second, and at once when they turn) */
  if (!(E.t > G.t && abs(wrapA(a - E.a)) < .2)) {
    E.t = G.t + .12; E.a = a; E.o = 0; const x = e.pos[0], y = e.pos[1], z = e.pos[2], R = LIP.near + LIP.run * v;
    /* open ground that does not fall away: nothing to look at closely */
    const g = s => terrainH(x + sin(a) * s, z + cos(a) * s); if (y - terrainH(x, z) < .5 && y - g(R) < 1.4 && y - g(R * .5) < 1.2) { if (E.hi < G.t - 4) E.n = 0; return }
    const c = A.threat && G.t - A.threat.t < 2 && dist2(A.threat.p, e.pos) < 7, lim = E.go > G.t ? LIP.last : c ? LIP.chased : LIP.max;
    if (!edgeAhead(e, a, R, lim)) { if (v < 2 || !edgeAhead(e, atan2(e.vel[0], e.vel[2]), .5 + .3 * v, lim)) return }
    E.o = 9; E.hi = G.t; if (!(E.st > G.t)) E.s = r01() < .5 ? 1 : -1;
    for (const o of [.4, .8, 1.2, 1.6, 2.1, 2.6]) { let w = 0; for (const s of [E.s, -E.s]) if (!edgeAhead(e, a + o * s, max(1.3, R * .7), lim) && !fitAt(x + sin(a + o * s) * .7, y, z + cos(a + o * s) * .7, .34, 0)) { w = s; break } if (w) { E.s = w; E.st = G.t + 2.5; E.o = o * w; break } }
    /* nowhere at all, for a good while: down on the side where it is lowest (a big rock, a low roof) */
    if (E.o == 9) { if (!E.n) E.n = G.t; if (G.t - E.n > LIP.stuck) { let b = 0, bd = LIP.last; for (let i = 0; i < 12; i++) { const q = i / 12 * TAU, d = edgeDepth(e, q); if (d < bd) { bd = d; b = q } } if (bd < LIP.last) { E.go = G.t + 2.5; E.ga = b } E.n = G.t } }
  }
  if (E.go > G.t) { I.mx = sin(E.ga); I.mz = cos(E.ga); I.run = 0; return }
  if (!E.o) return; I.jump = 0; I.dodge = null;
  if (E.o == 9) { I.mx = I.mz = 0; if (v > 1.5) { I.mx = -e.vel[0] / v; I.mz = -e.vel[2] / v } I.run = 0; return }
  const b = a + E.o, k = max(m, .5); I.mx = sin(b) * k; I.mz = cos(b) * k; if (abs(E.o) > .9 && v > 3) I.run = 0;
}
{ const f = aiThink; aiThink = (e, dt) => { const I = f(e, dt); if (!e.mon && e.ai && I && alive(e)) edgeMind(e, e.ai, I); return I } }
