/* ===== AI people up on things: hunting stands, water towers, silos (owner messages 226 and 265) =====
   They go up to look round for what they seek (55h: from up there the smoke shows over the trees), or to get away when it is after them
   and the ladder is nearer than it is; and they come down again. A ladder is climbed as a player climbs it (45b): to its foot, Use, hold
   on up. A silo by its stairs (22e siloVia). What the creature does about somebody up there is its own (88p, 45b, 88g).
   A.lo: {P the thing, up 1 wants up / 0 wants down, t0 since when, t1 when it is enough, flee, k: stops on the walkway} */
/* (one on a slope whose lowest rung is out of reach does not count) */
const highSpots = () => { const c = highSpots.c; if (c && c.P === PROPS && c.n == PROPS.length) return c.L; const L = PROPS.filter(P => !P.off && (P.k == 'silo' || ladderSpec(P) && abs(highFoot(P)[1] - P.y - ladderSpec(P).y0) < 1)); highSpots.c = {P: PROPS, n: PROPS.length, L}; return L };
const siloPt = (P, a, r, y) => { const [x, z] = pW(P, sin(a) * r, cos(a) * r); return [x, y == null ? terrainH(x, z) : P.y + y, z] };
/* where one starts up it, and where one stands up there */
const highFoot = P => { if (P.k == 'silo') return siloPt(P, -.35, 5.3); const L = ladderSpec(P), [x, z] = pW(P, L.exBot[0], L.exBot[1]); return [x, surf(x, z, P.y + .6), z] };
const highTop = P => { if (P.k == 'silo') return siloPt(P, 5.2, 2.98, SILO.H); const L = ladderSpec(P), [x, z] = pW(P, L.exTop[0], L.exTop[1]); return [x, P.y + L.y1, z] };
/* what this one stands on up there, or null */
function highOn(e) {
  if (e.lad) return PROPS[e.lad.i]; if (e.pos[1] - terrainH(e.pos[0], e.pos[2]) < 1.6) return null;
  for (const P of highSpots()) { const d = hypot(P.x - e.pos[0], P.z - e.pos[2]); if (d > 4.6) continue; const y = e.pos[1] - P.y; if (P.k == 'silo' ? d > SILO.r - .1 && d < SILO.R + .4 && y > .8 || d < SILO.r && y > SILO.H - .6 : abs(y - ladderSpec(P).y1) < .7 && d < PT[P.k].r + .4) return P }
  return null;
}
const highUse = (P, e) => !hunters().some(o => o !== e && alive(o) && (o.lad && PROPS[o.lad.i] === P || o.ai && o.ai.lo && o.ai.lo.P === P));
/* a crew's next goal: its leader up somewhere high near by. Somebody who looks for something does it far oftener */
function lookoutGoal(c, L, sk) {
  if (L.state != 'ok' || L.ai && L.ai.sky && G.t - L.ai.sky.t < 60/* (wings about: not up there now) */ || arms(L) < 2 || G.t < (c.hiT || 0) || r01() > (sk ? .55 : .1)) return null; let b = null, bd = 1e9;
  for (const P of highSpots()) { const d = hypot(P.x - L.pos[0], P.z - L.pos[2]); if (d < (P.k == 'stand' ? 65 : 130) && d < bd && !(c.hi && c.hi.has(P.id)) && highUse(P, L) && !(L.ai.bad && L.ai.bad.get('hi' + P.id) > G.t) && dryLine(L.pos[0], L.pos[2], P.x, P.z)) { bd = d; b = P } }
  if (!b) return null; (c.hi || (c.hi = new Set())).add(b.id); c.hiT = G.t + 180; return {k: 'up', p: highFoot(b), r: null, P: b, at: null, until: G.t + 90 + bd * 1.1, dw: 55};
}
/* after it: up the nearest ladder, if it is nearer to them than to it, and only now and then */
function highFlee(e, A, th, td, age) {
  if (skyKnown(A)) return;/* (up is where it comes from) */ if (A.hiN > G.t || age > 3 || td > 45 || td < 14 || arms(e) < 2 || e.tired) return; A.hiN = G.t + 2.5; const gun = e.tool && e.tool.ammo > 0; if (modeOf().howl && !gun) return;
  for (const P of highSpots()) { const f = highFoot(P), d = dist2(f, e.pos), T = P.k == 'stand' ? 3 : 7;
    /* (a stand is no higher than it can reach: only for somebody who can shoot from it) */
    if (P.k == 'stand' && !gun || d > 20 || dist2(f, th.p) < d * 1.6 + T * 2 || !highUse(P, e) || A.bad && A.bad.get('hi' + P.id) > G.t || r01() > (gun ? .6 : .1 + .35 * A.care)) continue; A.lo = {P, up: 1, t0: G.t, t1: G.t + 24 + r01() * 14, flee: 1}; return }
}
/* one step of it; true: nothing else to do now. Called before everything but being held or down (50-ai) */
function lookoutAI(e, A, I, face) {
  if (e.mon || e.state != 'ok') { A.lo = null; return false }
  const th = A.threat, age = th ? G.t - th.t : 99, td = th ? dist2(th.p, e.pos) : 99, on = highOn(e); let O = A.lo;
  if (!on) {
    if (!O) { if (th) highFlee(e, A, th, td, age); if (!(O = A.lo)) { const c = crewOf(e), g = c && c.g; if (g && g.k == 'up' && g.at != null && c.lead === e.id && g.P && !g.hd && !e.fw) { g.hd = 1; O = A.lo = {P: g.P, up: 1, t0: G.t, t1: G.t + 20 + r01() * 8}; teamSay(e, 0, 'up') } } if (!O) return false }
    if (!O.up) { A.lo = null; return false }   /* (down again) */
    /* on the way to it: it is not worth it any more, or it cannot be got to */
    const f = highFoot(O.P), d = dist2(f, e.pos), silo = O.P.k == 'silo'; if (G.t - O.t0 > (silo ? 50 : 25) || age < 3 && td < (O.flee ? d * .8 : 26) && d > 1.2 || A.nogo > G.t - .1) { aiBad(A, 'hi' + O.P.id, 90); A.lo = null; return false }
    A.why = 'ladder'; if (silo) { go(e, I, highTop(O.P), O.flee && e.en > 5 ? 1 : 0, .5); A.wy = atan2(I.mx, I.mz); return true }
    const y = atan2(-O.P.s, -O.P.c); const at = ladderFor(e); if (d > .3 && !at) go(e, I, f, O.flee && d > 2 && e.en > 5 ? 1 : 0, .3); A.wp = .2; if (d < 1.6) { A.wy = y; if (at) I.use = e.usedE ? 0 : 1 } else A.wy = atan2(I.mx, I.mz); return true;
  }
  /* up there, whatever brought them */
  if (O && O.t0 > G.t + 1) O = null;
  if (on.k == 'silo' && !O) { if (abs(G.t - A.sv) < .5) return false; O = A.lo = {P: on, up: 0, t0: G.t, t1: G.t} }   /* (up there and nothing they want is: down the stairs, 22e) */
  if (!O || O.P !== on) O = A.lo = {P: on, up: 1, t0: G.t, t1: G.t + 3}; A.why = 'lookout'; A.hide = 0; A.fl = G.t; const silo = on.k == 'silo', m = th && monsters().find(m => m.id == th.id && alive(m)), here = m && age < 2 && dist2(m.pos, e.pos) < 3.6 && abs(m.pos[1] - e.pos[1]) < 2.6;
  if (O.up) { if (G.t - O.t0 > 100 || G.t > O.t1 && (age > 9 || td > 45) || here && !(e.tool && e.tool.ammo > 0)) { O.up = 0; O.td = G.t } else if (age < 6 && td < 40) O.t1 = max(O.t1, G.t + 8) }
  if (e.lad) { I.fw = O.up ? 1 : -1; A.wy = atan2(-on.s, -on.c); A.wp = O.up ? .3 : -.3; if (O.up && O.t0 < G.t - 40) O.up = 0; return true }
  const top = highTop(on), gun = e.tool && e.tool.ammo > 0;
  if (O.up) {
    if (silo && (dist2(top, e.pos) > .8 || e.pos[1] < on.y + SILO.H - .6)) { go(e, I, top, age < 6 ? 1 : 0, .5); A.wy = atan2(I.mx, I.mz); return true }
    /* it is down there: a shot if they have one, else low and quiet */
    if (m && age < 4 && td < (gun && e.tool.k == 'rifle' ? 48 : 30)) { face(m.pos, gun ? monMid(m, 1.8) : 1.4); if (gun && th.see && td < aiShot(e, 13, 26)) { I.aim = 1; if (abs(wrapA(A.wy - I.yaw)) + abs(A.wp - I.pitch) < .06 && !inWay(e)) I.atk = 1 } else if (here && e.tool) I.atk = 1; else I.crouch = 1; return true }
    /* round: outwards, all the way, a little at a time; on a tower also along the walkway */
    const k = floor((G.t - O.t0) / 3.2); if (O.k !== k) { O.k = k; O.a = (O.a ?? atan2(on.s, on.c)) + 1.15 } A.wy = O.a + sin(A.clk * .9) * .3; A.wp = .04 + .06 * sin(A.clk * .6);
    if (on.k == 'tower') highRing(e, I, on, O.a); return true;
  }
  /* down again: to the ladder's head and on to it */
  if (silo) { go(e, I, highFoot(on), age < 6 ? 1 : 0, .8); A.wy = atan2(I.mx, I.mz); return true }
  const y = atan2(-on.s, -on.c), D = dist2(top, e.pos); A.wp = -.5; if (D > .5) { if (on.k == 'tower' && D > 1) highRing(e, I, on, atan2(on.s, on.c)); else { const a = atan2(top[0] - e.pos[0], top[2] - e.pos[2]); I.mx = sin(a) * .5; I.mz = cos(a) * .5 } A.wy = D > 1 ? atan2(I.mx, I.mz) : atan2(on.s, on.c) } else { A.wy = atan2(on.s, on.c); I.use = e.usedE ? 0 : 1 } return true;
}
/* along a tower's walkway, round the tank, to the side a */
function highRing(e, I, P, a) {
  const x = e.pos[0] - P.x, z = e.pos[2] - P.z, r = hypot(x, z) || 1, b = atan2(x, z), d = wrapA(a - b), s = Math.sign(d); if (abs(d) < .12) return; const k = clamp((2.97 - r) * 1.5, -.6, .6), v = min(.55, abs(d) * 1.5 + .15);
  I.mx = (z / r * s + x / r * k) * v; I.mz = (-x / r * s + z / r * k) * v;
}
