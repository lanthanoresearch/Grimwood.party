/* ===== How winter plays (docs/work/seasons.md) =====
   Deep snow is slow and loud to run in, the trails are quick; the cold (55e) is held off by fires, cabins and warm
   clothes; snow in the air hides you (31b wxEar, wxSee, wxHeat); your tracks can be followed (20f), by players
   with their eyes and by the AI creature with these rules. People and creature get the same terms, so the nights stay as
   fair as summer's (scripts/test-winter-nights.mjs measures it). In summer every piece here leaves at once. */
const WPL = {
  slow: .15, slowM: .15,       // off a run in the deepest snow: people, the creature (a walk loses half as much)
  loud: .22,                   // running in deep snow is heard this much further
  see: [6, 7, 8, 10],          // from how far the AI creature notices a trail (setup's difficulty)
  old: [40, 60, 80, 110],      // and how old it may be, in seconds
};
const onSnow = e => SEA.n == WINTER && e.ground !== false && !(e.wd > .1) && !e.onl && e.pos[1] - terrainH(e.pos[0], e.pos[2]) < .3 ? snowQ(e.pos[0], e.pos[2]) : 0;
{ const f = wadeMul; wadeMul = (e, run) => { const v = f(e, run); if (SEA.n != WINTER) return v; const d = smooth(.07, .28, onSnow(e)); return d ? v * (1 - (e.mon ? WPL.slowM : WPL.slow) * d * (run ? 1 : .5)) : v } }
{ const f = noiseOf; noiseOf = e => { const n = f(e); return SEA.n != WINTER || n <= 0 || hypot(e.vel[0], e.vel[2]) < 3 ? n : n * (1 + WPL.loud * smooth(.05, .25, onSnow(e))) } }
/* a warm body in a frozen wood: heat shows a little better than on a summer night */
{ const f = wxHeat; wxHeat = () => f() * (SEA.n == WINTER ? 1.08 : 1) }

{ const f = hunterStep; hunterStep = (e, I, dt) => { f(e, I, dt); if (SEA.n == WINTER && !e.out && alive(e)) crumbStep(e) } }

/* ---------- AI people keep warm (the cold itself: 55e) ---------- */
/* half cold, with nothing better to do, they go to a fire near enough and stay until they are warm; with no fire near, into a
   house that is still whole, where it gets no worse (55e shelterOf), for as long as they can afford. In the
   modes that are about the cold 55-modes modeAI does this, and goes further for it */
const coldRoof = (p, R) => { let b = null, bd = R; for (const r of REGL) if (HOUSE[r.t] && shelterOf([r.x, r.h + .2, r.z]) == 2) { const d = hypot(r.x - p[0], r.z - p[2]); if (d < bd) { bd = d; b = r } } return b };
/* no fire to go to: they jump on the spot to keep the worst off, while there is breath to spare and nothing hunting them that they know of */
const coldHop = (e, A, I) => { const c = e.cold || 0; if (c < .55 || e.en < 45) A.hopW = 0; else if (e.en > 80 && c > .62) A.hopW = 1; if (A.hopW && !(A.threat && G.t - A.threat.t < 25)) I.jump = 1 };
{ const f = crewMove; crewMove = (e, A, I, face, scan, dt) => {
  if (SEA.n == WINTER && !e.fw && !coldHard()) {
    const c = e.cold || 0;
    if (c > (isLit(e.lt) && e.lt.fuel > 40 ? .8 : .5) && !A.wrm && !(A.wrT > G.t && c < .9)) { const R = c > .8 ? 420 : 160, p = nearWarm(e.pos, R), r = p ? null : coldRoof(e.pos, R); A.wrT = G.t + 20; if (p || r) A.wrm = {p: p || [r.x, r.h, r.z], in: !p, t: G.t + (c > .8 ? 260 : 130)} }
    /* on the way to a roof, or under one, and there is a fire close by now (their own, 54d): that is better */
    if (A.wrm && A.wrm.in) { const p = nearWarm(e.pos, 45); if (p) A.wrm = {p, in: false, t: G.t + 130} }
    if (A.wrm) { const {p, in: in_} = A.wrm; if (c < .1 || G.t > A.wrm.t || !in_ && !nearWarm(p, 1)) { A.wrm = null; if (in_) A.wrT = G.t + 40 } else { A.why = 'warm'; if (dist2(p, e.pos) > (in_ ? 1.6 : 3.2)) { scan(); go(e, I, p, c > .9 && e.en > 25, in_ ? 1.2 : 2.6) } else { face(p, 1); if (in_) coldHop(e, A, I) } return } }
    else if (c > .75 && hypot(e.vel[0], e.vel[2]) < 1) coldHop(e, A, I);
  }
  f(e, A, I, face, scan, dt);
} }

/* ---------- the AI creature reads tracks ---------- */
/* on the host each person leaves a crumb every 3 m of snow they cross */
function crumbStep(e) {
  const T = e.trl || (e.trl = []), l = T[T.length - 1], p = e.pos; if (l && hypot(p[0] - l[0], p[2] - l[1]) < 3 || onSnow(e) < .035) return; T.push([p[0], p[2], G.t, snowFell(G.t)]); if (T.length > 50) T.shift();
}
const trailShows = (c, m) => snowFell(G.t) - c[3] < .06 && G.t - c[2] < WPL.old[hardOf(m)];
/* coming across somebody's trail while it only knows roughly where they are, it follows it: its idea of where they are
   becomes the trail a few steps on. It still has to find them; a trail over rock, along a path or through a stream breaks off */
function trailRead(m, A) {
  if (A.trT > G.t || m.state == 'tree' || !m.ground) return; A.trT = G.t + .3;
  for (const h of hunters()) { const K = A.know.get(h.id), T = h.trl; if (!alive(h) || !K || !T || K.q == 2 || K.q == 1 && G.t - (K.lt || -9) < 2) continue; let b = -1; const R = WPL.see[hardOf(m)];
    for (let i = T.length - 1; i >= 0; i--) if (trailShows(T[i], m) && hypot(T[i][0] - m.pos[0], T[i][1] - m.pos[2]) < R) { b = i; break }
    if (b < 0 || b >= T.length - 1 && G.t - T[b][2] > 3) continue; const c = T[min(T.length - 1, b + 3)]; K.p = [c[0], h.pos[1], c[1]]; K.v = [0, 0, 0]; K.t = G.t - 4; K.q = 0; K.trk = G.t }
}
/* and it knows what pond ice does under it: to its plans a frozen pond is still water (36 waterInfo asks WICE.mon) */
{ const f = monAI; monAI = (m, A, I, dt) => { if (SEA.n != WINTER) return f(m, A, I, dt); WICE.mon = 1; try { f(m, A, I, dt); trailRead(m, A) } finally { WICE.mon = 0 } } }
