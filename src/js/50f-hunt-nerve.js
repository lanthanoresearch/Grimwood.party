/* ===== AI hunters with guns, in Hunt: hands and nerves like people (docs/work/balance.md) =====
   Four of them with full revolvers won every Normal hunt. Measured: caught by it, they fired into its face a third of a second later,
   every time, which alone took half of its life; outside its hands they hardly missed, a shot every .75 s from the first moment they
   saw it; and each of them looked for it alone, 40 m from the next. So, for AI people:
   - what they see they first have to take in, then the gun comes up, and it wanders: more when they are scared, moving, or it comes at
     them, less once they have had it in their sights for a while. A shot kicks, and the next one takes a moment;
   - in its hands it is all arms and legs at first; some of them never get the gun up at all;
   - with nothing in the gun they fall back behind somebody who has, and go for the shells they know of;
   - they search as a group, wait for who is behind, and do not go for it alone.
   Nothing about the guns, the creature or a player is changed. */
const NERVE = {
  see: [.55, .75],        // seconds to take in that it is there: at least, and up to so much more
  gap: [.95, .95],         // from one shot to the next, the same way
  wob: .085,              // how far the aim wanders off (radians), calm and standing
  fear: .06, run: .045, rush: .055,
  grip: [.8, 1.3],        // in its hands: before the gun could come up
  shoot: [.25, .4, .6],   // how many of them manage to, by their wits
};
const nerveOn = e => !!modeOf().howl && !e.human && !e.mon;
/* Set to Decent, AI people are average and never better than whoever plays: one who has hurt the monster more than the players have on
   average shoots worse and slower from then on, the more the worse, until the players have caught up. Clueless: from the start, and
   more so. Capable: they are good, and stay it (owner messages 469, 470). 1: as they are.
   This and the aim itself hold in every mode; the grip, the empty gun and the group are for Hunt */
function nerveOver(e) {
  const c = compOf(), R = c > 1 ? [] : realOnes(hunters()); if (!R.length) return 1;
  return [1.3, 1][c] + 1.4 * clamp(((e.sd || 0) - [.5, 1][c] * R.reduce((n, h) => n + (h.sd || 0), 0) / R.length - [0, 60][c]) / 240);
}
const gunLoaded = e => !!e.tool && !!GUNS[e.tool.k] && e.tool.ammo > 0;
const gunEmpty = e => !!e.tool && !!GUNS[e.tool.k] && !(e.tool.ammo > 0);
/* roughly normal, -3..3 */
const nerveG = () => (r01() + r01() + r01() + r01() - 2) * 1.73;
{ const f = humAI; humAI = (e, A, I, dt) => {
  f(e, A, I, dt); if (!alive(e) || e.human || e.mon) return; const H = nerveOn(e);
  if (e.state == 'held' || e.state == 'pinned') { if (H) nerveHeld(e, A, I) }
  else if (gunLoaded(e) && e.tool.k != 'lmg' && (I.aim || I.atk) && A.threat) nerveAim(e, A, I, dt);
  else if (H && gunEmpty(e) && A.why == 'fight' && e.state == 'ok') nerveEmpty(e, A, I);
} }
/* caught: kicking and twisting. The gun goes off in there only when they have got it up, and once */
function nerveHeld(e, A, I) {
  if (!gunLoaded(e) || !I.atk) return;
  let g = A.ngr; if (!g || g.k !== e.grabT0) { const c = compOf(); g = A.ngr = {k: e.grabT0, at: G.t + (NERVE.grip[0] + NERVE.grip[1] * r01()) * [1.25, 1, .8][c] + .5 * A.fear, ok: r01() < NERVE.shoot[c] * (1.15 - .5 * A.fear)} }
  if (!g.ok || G.t < g.at) I.atk = 0; else g.ok = 0;
}
function nerveAim(e, A, I, dt) {
  const c = compOf(), m = G.ents.find(o => o.id === A.threat.id); let n = A.nrv;
  if (!n || G.t - n.t > 1.6) n = A.nrv = {t: G.t, on: G.t, x: 0, y: 0, X: nerveG() * .1, Y: nerveG() * .05, nx: 0, go: G.t + (NERVE.see[0] + NERVE.see[1] * r01()) * [1.3, 1, .75][c] + .4 * A.fear};
  n.t = G.t;
  const mv = hypot(e.vel[0], e.vel[2]) > .6, v = m ? [m.vel[0], 0, m.vel[2]] : [0, 0, 0], d = m ? dist2(m.pos, e.pos) : 20, sp = hypot(v[0], v[2]);
  const rush = m && sp > 4 && (v[0] * (e.pos[0] - m.pos[0]) + v[2] * (e.pos[2] - m.pos[2])) / sp / max(d, 1) > .7;
  if (G.t > n.nx) {
    n.nx = G.t + .3 + .4 * r01();
    const s = (NERVE.wob + NERVE.fear * A.fear + NERVE.run * (mv ? 1 : 0) + NERVE.rush * (rush ? 1 : 0) + NERVE.run * min(1, sp / 8)) * [1.35, 1, .7][c] * lerp(1, .6, clamp((G.t - n.on) / 3.5)) * nerveOver(e) * lerp(1.5, 1, clamp(d / 8));
    n.X = nerveG() * s; n.Y = nerveG() * s * .6;
  }
  const k = 1 - exp(-5 * dt); n.x += (n.X - n.x) * k; n.y += (n.Y - n.y) * k; A.wy += n.x; A.wp += n.y;
  /* it is right in front of them all of a sudden: some of them falter */
  if (d < 6 && !n.fl) { n.fl = 1; if (r01() < .3 + .4 * A.fear - .25 * A.brave) n.go = max(n.go, G.t + .5 + .6 * r01()) } else if (d > 9) n.fl = 0;
  const on = abs(wrapA(A.wy - I.yaw)) + abs(A.wp - I.pitch) < .09; I.atk = 0;
  if (on && G.t > n.go && e.cd <= 0 && A.threat.see && G.t - A.threat.t < .5) { I.atk = 1; n.go = G.t + (NERVE.gap[0] + NERVE.gap[1] * r01()) * nerveOver(e) + .4 * A.fear; n.Y += .05; n.y += .03; n.nx = G.t + .35 }
}
/* an empty gun: not at it with the butt, but back to somebody whose gun is loaded (or simply away), facing it */
function nerveEmpty(e, A, I) {
  const m = G.ents.find(o => o.id === A.threat.id); if (!m || bestOn(e) > 3.5) return; const d = dist2(m.pos, e.pos); if (d < 3) return;   // (right on top of them there is nothing else left)
  const o = hunters().filter(h => h !== e && alive(h) && h.state == 'ok' && gunLoaded(h) && dist2(h.pos, e.pos) < 45).sort((a, b) => dist2(a.pos, e.pos) - dist2(b.pos, e.pos))[0];
  const q = o || m, s = o ? 1 : -1, a = atan2(q.pos[0] - m.pos[0], q.pos[2] - m.pos[2]), T = o ? [o.pos[0] + sin(a) * 3.5, e.pos[1], o.pos[2] + cos(a) * 3.5] : [e.pos[0] * 2 - m.pos[0], e.pos[1], e.pos[2] * 2 - m.pos[2]];
  I.atk = I.mx = I.mz = 0; A.why = 'fall back';
  if (d < 20 || o && dist2(T, e.pos) > 4) go(e, I, T, d < 16 && e.en > 8, 1); if (s > 0 && dist2(T, e.pos) < 4) { const [y, p] = lookAt(e, m.pos, 1.6); A.wy = y; A.wp = clamp(p, -.7, .9) }
}
/* ---------- the group ---------- */
{ const f = wantCrews; wantCrews = (n, was) => modeOf().howl ? n <= 5 ? 1 : 2 : f(n, was) }
{ const f = huntAI; huntAI = (e, A, I, face, scan) => nerveOn(e) && huntPack(e, A, I, scan, () => f(e, A, I, face, scan)) || f(e, A, I, face, scan) }
function huntPack(e, A, I, scan, own) {
  const th = A.threat, hot = th && G.t - th.t < 15;
  /* nothing in the gun and nothing about: the shells they saw lying */
  if (!hot && e.tool && GUNS[e.tool.k] && e.tool.ammo < 2 && !A.goal && !(A.nsh > G.t)) {
    A.nsh = G.t + 5; const i = G.items.filter(i => AMMO_FOR[i.k] && !i.fly && dist2(i.p, e.pos) < 70 && !beltFull(e, i) && takePlan(e, i) && !(A.bad && A.bad.get(i.id) > G.t)).sort((a, b) => dist2(a.p, e.pos) - dist2(b.p, e.pos))[0];
    if (i) { A.goal = {k: 'item', it: i}; A.gt = G.t + 12 + dist2(i.p, e.pos) * .6 }
  }
  const c = crewOf(e); if (!c) return false;
  const M = c.m.map(ent).filter(h => h && h !== e && alive(h) && h.state == 'ok' && !h.fw && dist2(h.pos, e.pos) < 110), L = ent(c.lead); if (!M.length) return false;
  const nd = min(...M.map(h => dist2(h.pos, e.pos)));
  /* it is known where it is: together, and nobody goes in with the others far behind (but not for ever) */
  if (hot) {
    const d = dist2(th.p, e.pos); if (nd < 13 || d > 60) { A.nwt = 0; return false }
    A.nwt = (A.nwt || 0) + 1; if (A.nwt > 240) return false;
    const o = M.sort((a, b) => dist2(a.pos, e.pos) - dist2(b.pos, e.pos))[0]; A.why = 'hunt'; go(e, I, o.pos, d < 30 && e.en > 20, 5); const [y, p] = lookAt(e, th.p, 1.5); if (nd < 20) { A.wy = y; A.wp = clamp(p, -.7, .9) } else scan(); return true;
  }
  if (L === e) {
    const far = max(...M.filter(h => dist2(h.pos, e.pos) < 70).map(h => dist2(h.pos, e.pos)), 0); if (far < 13) { A.nwl = 0; return false }
    /* (somebody is behind: slower, and then a stop, for as long as anybody would wait) */
    A.nwl = (A.nwl || 0) + 1; if (A.nwl > 400) { if (A.nwl > 900) A.nwl = 0; return false }
    own(); I.run = 0; if (far > 20) { I.mx = I.mz = 0; A.why = 'hunt' } return true;
  }
  if (!M.includes(L)) return false;
  /* beside and a little behind whoever leads, a few steps apart */
  const k = c.m.filter(id => id !== c.lead).indexOf(e.id), s = k % 2 ? 1 : -1, w = 3 + 2.2 * floor(k / 2), v = hypot(L.vel[0], L.vel[2]) > .7; if (v || A.nhd == null) A.nhd = v ? atan2(L.vel[0], L.vel[2]) : L.yaw;
  const a = A.nhd, T = [L.pos[0] + cos(a) * s * w - sin(a) * 2 + L.vel[0] * .5, L.pos[1], L.pos[2] - sin(a) * s * w - cos(a) * 2 + L.vel[2] * .5], d = dist2(T, e.pos);
  A.why = 'hunt'; if (d > (A.nmv ? .8 : 2.2)) { A.nmv = 1; go(e, I, T, (d > 6 || L.ai && L.ai.I && L.ai.I.run && d > 2.5) && e.en > 12, .7) } else A.nmv = 0;
  scan(); return true;
}
