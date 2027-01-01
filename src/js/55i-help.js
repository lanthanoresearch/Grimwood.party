/* ===== Helpers leave the game to the players (owner message 164; docs/work/kills-helpers.md part 2) =====
   "They're not doing the game for you, they're not completing all the missions ... they're going to help you and stuff, but it matters
   what you're doing."
   While somebody real is in the woods as one of the hunted, AI people know of a job (55h) and still leave it: they tell, stand guard
   by whoever works, light it, and look round. They do a part of it themselves when
   - a player did a part of this one already, or is at one of its places working, or players do their part of the night, or are out looking for it
     (HELP.far: not those who stand where the night began). How many: helpUpTo;
   - a player has stood at it for some seconds with nothing in hand (HELP.near);
   - a player they follow brought them there;
   - it has been left for minutes: that is their own doing, slow, and at most a third of the night's goals.
   Escape: who has found the flares comes and tells, or waits near them, and goes out with the players, or when it is after them there.
   Nobody real left in the woods: they carry on by themselves, slowly, so that the night still ends. A person as the monster, or nobody
   real at all: they do what the night asks as well as they can.
   The last of the monster's life takes a player too: helpMon.
   All this unless they are set to Capable: then they do what the night asks as well as they can. */
const HELP = {md: null, st: -1, t0: 0, me: 0, ai: 0, own: 0, ownSt: -1, go: -1, far: 0, mT: 0, aT: 0, near: new Map(), gone: 0, any: 0, in: 0, outP: 0, mv: new Map(), ownI: -1, la: 0};
const HELP_T = {near: 6, left: [170, 240, 330, 430], third: 3, gone: [110, 150, 190, 230], out: 240};
const realOnes = H => H.filter(h => !h.ai && h.own && !h.away && !h.left);
/* once a second (55h knowStep). H: who is alive and here */
function helpStep(H) {
  const D = G.md; if (HELP.md !== D) Object.assign(HELP, {md: D, st: -1, own: 0, ownSt: -1, go: -1, far: 0, gone: 0, any: 0, mT: 0, aT: 0, ownI: -1, la: 0});
  if (HELP.st !== D.st) { Object.assign(HELP, {st: D.st, t0: G.t, me: 0, ai: 0}); HELP.near.clear() }
  const R = realOnes(H), all = realOnes(hunters()); if (all.length) HELP.any = 1;
  HELP.in = R.length || all.some(comingBack) ? 1 : 0; if (HELP.in) HELP.gone = 0; else if (HELP.any) HELP.gone ||= G.t;
  for (const h of R) { const q = HELP.mv.get(h.id); if (!q || dist2(h.pos, q.p) > 15 || q.t > G.t) { if (q && q.t <= G.t) HELP.far += 15; HELP.mv.set(h.id, {p: [...h.pos], t: G.t}) } }
  HELP.outP = all.some(h => h.out) ? 1 : 0;
  kpOpen().forEach((x, i) => { const N = R.filter(h => dist2(h.pos, x.p) < 7 && h.state == 'ok'), at = N.some(p => p.use && p.use.k == 'mode'); if (at) HELP.go = D.st; HELP.near.set(i, N.length ? at ? 0 : (HELP.near.get(i) || 0) + 1 : 0) });
}
/* somebody did a part (55-modes modeDo, modeStep) */
function helpDid(h) { if (HELP.md !== G.md) return; const k = h && !h.ai; if (pcS()) { HELP.t0 = HELP.la = G.t; HELP.ownI = -1 } k ? HELP.mT++ : HELP.aT++; if (HELP.st === G.md.st) k ? HELP.me++ : HELP.ai++ }
/* How much AI people do beside the players goes by what they are set to (owner messages 469, 470; compOf):
   Clueless: worse than the players, half of what they did and nothing by themselves; Decent: average, as much as they did and no more;
   Capable: good at it, they go and do what has to be done without waiting for anybody */
const helpUpTo = n => compOf() ? max(1, n) : n >> 1, helpFree = () => compOf() > 1;
/* how many of the night's goals they may do all by themselves with players in it */
const helpShare = () => compOf() < 1 ? 0 : modeId() == 'roam' ? 1e9 : floor(goalsOf() / HELP_T.third);
/* may AI person e do task i of stage S now? */
function helpMay(e, S, x, i) {
  if (!HELP.any || helpFree() && HELP.in) return true;
  if (S.k == 'jobs') return pcMay(e, S, x, i);
  const open = G.t - (HELP.gone > HELP.t0 && HELP.gone || HELP.t0);
  if (!HELP.in) return open > HELP_T.gone[hardOf()] || S.k == 'reach' && S.esc || S.k == 'board';
  if (S.k == 'board') return true;
  if (S.k == 'reach' && S.esc) {
    if (HELP.outP || realOnes(hunters()).some(h => alive(h) && dist2(h.pos, x.p) < 70) || e.ai.threat && G.t - e.ai.threat.t < 9 && dist2(e.pos, x.p) < 90) return true;
    /* (the few who go by themselves in the end) */
    const A = hunters().filter(h => h.ai); return open > HELP_T.out && A.filter(h => h.out).length < floor(A.length / 3);
  }
  if ((HELP.me > 0 || HELP.go === HELP.st) && HELP.ai < helpUpTo(HELP.me) || (HELP.mT > 0 || HELP.far > 150) && HELP.aT < helpUpTo(HELP.mT)) return true;
  if ((HELP.near.get(i) || 0) >= HELP_T.near) return true;
  if (e.fw && dist2(e.pos, x.p) < 35) { const p = ent(e.fw); return !!p && !(p.use && p.use.k == 'mode') && dist2(p.pos, x.p) < 35 && (S.T.length > 1 || (HELP.near.get(i) || 0) > 2 || dist2(p.pos, x.p) > 7) }
  if (HELP.ownSt === HELP.st) return true;
  if (open > HELP_T.left[hardOf()] && HELP.own < helpShare()) { HELP.own++; HELP.ownSt = HELP.st; return true }
  return false;
}
/* a player at work on a job near by: the nearest two come, stand by with their backs to it and watch the dark, with their light on. true: that is what they do */
function helpGuard(e, A, I, face) {
  if (!HELP.in || e.lad) return false;
  let p = null, bd = e.fw ? 30 : 42; for (const h of hunters()) if (!h.ai && h.use && h.use.k == 'mode' && alive(h)) { const d = dist2(h.pos, e.pos); if (d < bd) { bd = d; p = h } } if (!p) return false;
  const L = hunters().filter(h => h.ai && alive(h) && h.state == 'ok' && dist2(h.pos, p.pos) < 45).sort((a, b) => dist2(a.pos, p.pos) - dist2(b.pos, p.pos)), k = L.indexOf(e); if (k > 1 || k < 0) return false;
  const a = p.yaw + PI + (k ? 1 : -1) * .9, T = [p.pos[0] + sin(a) * 2.6, p.pos[1], p.pos[2] + cos(a) * 2.6]; A.why = 'guard';
  if (dist2(T, e.pos) > 1.3 && !(inFoot(T) && !inFoot(e.pos))) go(e, I, T, dist2(T, e.pos) > 9 && e.en > 25, .7); A.wy = a + sin(A.clk * .55) * .9; A.wp = 0; return true;
}
/* What a blow of an AI person counts for. They fight beside you, but once two thirds of the monster's life are gone the rest takes a player: scared of
   it cornered, they do little more than keep it busy. Nobody real in the woods: they fight for themselves */
const HELP_LAST = 1 / 3;
function helpMon(m, src) {
  if (!src || src.mon || !src.ai || HELP.md !== G.md || !HELP.any || !HELP.in || helpFree()) return 1;
  return lerp(.06, 1, smooth(HELP_LAST, HELP_LAST + .12, m.life / m.maxLife));
}
/* a cold camp that is one of the night's jobs: not lit in passing by those who may not do it */
function helpCold(e, r) {
  if (!HELP.any || !G.mp) return false; const S = curStage(), is = x => x.ri && x.ri[0] === r.i && x.ri[1] === r.j;
  return G.mp.S.some((q, n) => n >= G.md.st && /fire|jobs/.test(q.k) && q.T.some((x, i) => x.k == 'fire' && is(x) && !(q === S && helpMay(e, S, x, i))));
}
/* following a player, and by a job that is theirs to do now */
function helpFw(e) {
  const S = curStage(); if (!S || !S.T || !HELP.any) return false; const K = knowOf(e);
  return S.T.some((x, i) => !G.md.d[i] && dist2(x.p, e.pos) < (S.k == 'reach' || S.k == 'board' ? 90 : 35) && K.T.has(kpK(x.p)) && helpMay(e, S, x, i));
}
/* is any player among the hunted going somewhere? */
const helpMoving = () => !!HELP.in && realOnes(hunters()).some(h => { const q = HELP.mv.get(h.id); return alive(h) && !h.out && q && G.t - q.t < 40 });
/* one crew goes along with a player who is on the move, for as long as they see them: a person who stands about they leave after a while */
function helpAlong(c, L, K) {
  if (!HELP.in || G.t < (c.alN || 0)) return null; if (c.al && G.t - c.al > 260) { c.al = 0; c.alN = G.t + 60; return null }
  for (const h of realOnes(hunters())) {
    const s = K.S.get(h.id), q = HELP.mv.get(h.id); if (!alive(h) || h.out || !s || !q || G.t - s.t > 40 || G.t - q.t > 40 || dist2(s.p, L.pos) > 150 || CREW.L.some(o => o !== c && o.g && o.g.al === h.id)) continue;
    c.al ||= G.t; return {k: 'tell', id: h.id, al: h.id, p: [...s.p], at: null, until: G.t + 25 + dist2(s.p, L.pos) * .7, dw: 2};
  }
  return null;
}
/* what a crew that knows of a job does when it is not theirs to do: to the player they saw last, to say so; or they keep it lit and watched for a while */
function helpGoal(c, L, K) {
  if (!HELP.in) return null; const al = helpAlong(c, L, K); if (al) return al;
  const S = curStage(), T = kpOpen(), i = T.findIndex((x, i) => !G.md.d[i] && !x.dp && K.T.has(kpK(x.p))); if (i < 0 || helpMay(L, S, T[i], i)) return null;
  const k = kpK(T[i].p), q = K.T.get(k), tp = K.tp || {};
  for (const h of realOnes(hunters())) { const s = K.S.get(h.id); if (alive(h) && !h.out && s && G.t - s.t < 240 && !tp[h.id + '|' + k] && dist2(s.p, L.pos) < 240 && !((c.tl ||= {})[h.id] > G.t)) { c.tl[h.id] = G.t + 120; return {k: 'tell', id: h.id, p: [...s.p], at: null, until: G.t + 25 + dist2(s.p, L.pos) * .9, dw: 7} } }
  /* a way out: they wait near it for the others, a few steps short, and go out with them (helpMay). A job: half of them, once */
  const fl = S.k == 'reach', R = fl ? 15 : 7;
  if (!fl && (c.wk === k || r01() > .5) || dist2(q.p, L.pos) > (fl ? 900 : 260)) return null; c.wk = k;
  const a = atan2(L.pos[0] - q.p[0], L.pos[2] - q.p[2]), x = q.p[0] + sin(a) * R, z = q.p[2] + cos(a) * R; if (worldAvoid(x, z) || waterAt(x, z) != null) return null;
  return {k: 'watch', p: [x, surf(x, z, q.p[1] + 2), z], r: null, at: null, until: G.t + 50 + dist2(q.p, L.pos) * 1.1, dw: fl ? 90 : 30 + r01() * 25};
}
/* Nobody stands at the foot of a ladder or in a doorway for good: after some seconds there with nothing to do they step aside (50-ai aiThink) */
function standClear(e, A, I, dt) {
  if (A.scg) { if (G.t > A.scg.t || dist2(A.scg.p, e.pos) < .6 || e.state != 'ok' || e.lad || A.threat && G.t - A.threat.t < 4) A.scg = null; else if (!I.use && !(I.mx || I.mz)) go(e, I, A.scg.p, 0, .4); return }
  if (I.mx || I.mz || I.use || e.use || e.act || e.seat || e.lad || e.state != 'ok' || A.lo) { A.sc = 0; return }
  if (!((A.scT = (A.scT || 0) - dt) <= 0)) return; A.scT = .5;
  let n = null; for (const P of propsAt(e.pos[0], e.pos[2])) { const L = ladderSpec(P); if (L && e.pos[1] < P.y + 1.5) { const [x, z] = pW(P, L.exBot[0], L.exBot[1]); if (hypot(x - e.pos[0], z - e.pos[2]) < 1.3) n = [P.s, P.c] } }
  if (!n) { const r = structAt(e.pos[0], e.pos[2]), B = r && HOUSE[r.t]; if (B && B.door) { const [u, w] = toLoc(r, e.pos[0], e.pos[2]); if (abs(u) < B.door * .8 && abs(w - B.l) < 1.1) { const a = toW(r, 0, B.l), b = toW(r, 0, B.l + 1); n = [b[0] - a[0], b[1] - a[1]] } } }
  if (!n) { A.sc = 0; return } if ((A.sc = (A.sc || 0) + .5) < 5) return; A.sc = 0;
  const s = A.off % 2 < 1 ? 1 : -1; for (const [f, g] of [[1.6, 2.6], [1.6, -2.6], [3.2, 1.5]]) { const x = e.pos[0] + n[0] * f + n[1] * g * s, z = e.pos[2] + n[1] * f - n[0] * g * s; if (!worldAvoid(x, z, e.pos[1])) { A.scg = {p: [x, surf(x, z, e.pos[1] + 1), z], t: G.t + 5}; return } }
}
