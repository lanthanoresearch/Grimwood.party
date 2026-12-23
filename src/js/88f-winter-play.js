/* ===== How winter plays (docs/work/seasons.md) =====
   Deep snow is slow and loud to run in, the trails are quick; the cold tires people slowly and fires, cabins and warm
   clothes hold it off; snow in the air hides you (31b wxEar, wxSee, wxHeat); your tracks can be followed (20f), by players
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

/* ---------- the cold ---------- */
/* what someone wears holds the cold off: 0 shirt sleeves .. .6 wrapped up. A coat, a scarf, something on the head, a covered face */
const warmWear = A => A ? min(.6, ((A.ol | 0) ? .26 : 0) + (A.sc ? .14 : 0) + ((A.hat | 0) ? .12 : 0) + ((A.f | 0) ? .08 : 0) + ((A.top | 0) ? .06 : 0)) : 0;
/* seven minutes from warm to chilled through standing in the open in a shirt; moving, a torch and clothes make it longer */
function chillRate(e) {
  if (warmAt(e) == 2) return -1 / 15; if (wxUnder(e.pos)) return -1 / 100;
  const v = hypot(e.vel[0], e.vel[2]), W = wxAt(); return (1 - .35 * smooth(.5, 3, v)) * (e.lt && e.lt.k == 'torch' && e.lt.lit ? .6 : 1) * (1 - warmWear(e.ap)) * (1 + .3 * W.sn + .2 * W.w + (e.wet > .3 ? .5 : 0)) / 420;
}
/* chilled through, you have three quarters of your breath to run on. It never takes life by itself (Survive the night's own cold does: 55-modes) */
const chillCap = e => enMax(e) * (1 - .25 * smooth(.45, 1, e.cld || 0));
{ const f = hunterStep; hunterStep = (e, I, dt) => {
  f(e, I, dt); if (SEA.n != WINTER || e.out || !alive(e) || modeOf().cold) return; e.cld = clamp((e.cld || 0) + chillRate(e) * dt); if (e.en > chillCap(e)) e.en = max(chillCap(e), e.en - 30 * dt); trailStep(e);
} }
/* this page: a little frost at the edges of the view, and a word the first time */
{ const f = coldFx; coldFx = dt => {
  f(dt); const me = G.me; if (SEA.n != WINTER || modeOf().cold || !me || me.mon || !alive(me) || G.phase != 'play' || G.winner) return;
  if (!G.host) me.cld = clamp((me.cld || 0) + chillRate(me) * dt); let el_ = document.getElementById('frost'); if (!el_) { el_ = document.createElement('div'); el_.id = 'frost'; document.body.append(el_) }
  el_.style.opacity = (.42 * smooth(.45, 1, me.cld || 0)).toFixed(3); if (me.cld > .62 && !me.cldT) { me.cldT = 1; say('The cold is getting to you. A fire or a cabin warms you up.', 5) } else if (me.cld < .2) me.cldT = 0;
} }
/* AI people with nothing better to do go and warm up while there is a fire near, and stay until they are warm */
{ const f = crewMove; crewMove = (e, A, I, face, scan, dt) => {
  if (SEA.n == WINTER && !e.fw && !modeOf().cold) { const c = e.cld || 0; if (c > .6 && !A.wrm) { const r = nearFire(e.pos, 70); if (r) A.wrm = {r, t: G.t + 45} } if (A.wrm) { const p = fireP(A.wrm.r); if (c < .12 || G.t > A.wrm.t || !campLit(A.wrm.r)) A.wrm = null; else { A.why = 'fire'; if (dist2(p, e.pos) > 3.2) { scan(); go(e, I, p, 0, 2.6) } else face(p, 1); return } } }
  f(e, A, I, face, scan, dt);
} }

/* ---------- the AI creature reads tracks ---------- */
/* on the host each person leaves a crumb every 3 m of snow they cross */
function trailStep(e) {
  const T = e.trl || (e.trl = []), l = T[T.length - 1], p = e.pos; if (l && hypot(p[0] - l[0], p[2] - l[1]) < 3 || onSnow(e) < .035) return; T.push([p[0], p[2], G.t, snowFell(G.t)]); if (T.length > 50) T.shift();
}
const trailShows = c => snowFell(G.t) - c[3] < .06 && G.t - c[2] < WPL.old[hardOf()];
/* coming across somebody's trail while it only knows roughly where they are, it follows it: its idea of where they are
   becomes the trail a few steps on. It still has to find them; a trail over rock, along a path or through a stream breaks off */
function trailRead(m, A) {
  if (A.trT > G.t || m.state == 'tree' || !m.ground) return; A.trT = G.t + .3;
  for (const h of hunters()) { const K = A.know.get(h.id), T = h.trl; if (!alive(h) || !K || !T || K.q == 2 || K.q == 1 && G.t - (K.lt || -9) < 2) continue; let b = -1; const R = WPL.see[hardOf()];
    for (let i = T.length - 1; i >= 0; i--) if (trailShows(T[i]) && hypot(T[i][0] - m.pos[0], T[i][1] - m.pos[2]) < R) { b = i; break }
    if (b < 0 || b >= T.length - 1 && G.t - T[b][2] > 3) continue; const c = T[min(T.length - 1, b + 3)]; K.p = [c[0], h.pos[1], c[1]]; K.v = [0, 0, 0]; K.t = G.t - 4; K.q = 0; K.trk = G.t }
}
/* and it knows what pond ice does under it: to its plans a frozen pond is still water (36 waterInfo asks WICE.mon) */
{ const f = monAI; monAI = (m, A, I, dt) => { if (SEA.n != WINTER) return f(m, A, I, dt); WICE.mon = 1; try { f(m, A, I, dt); trailRead(m, A) } finally { WICE.mon = 0 } } }
