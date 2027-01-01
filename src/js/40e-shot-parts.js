/* Where a bullet lands (owner message 310). The head costs far more than the body; an arm or a leg costs hardly any life at once,
   and never the last of it: it bleeds, and only the bleeding can kill. The same for people and for the creature. */
const SHOTP = {
  head: 2, torso: 1, arm: .3, leg: .18,   // the creature: how much of the gun's harm each part takes at once
  most: .75,                              // of all the life it can have, at most, for one shot in the head: no gun kills it at once (owner message 311)
  leak: .25,                              // and how much of it runs out of an arm or a leg afterwards
  drip: 3,                                // life it loses a second while it bleeds, at most
  limb: .06,                              // a person's arm or leg: this much of the gun's harm at once
  wound: .45, wide: .75,                  // how badly it bleeds: a bullet, a load of shot from close by
  face: .45,                              // where the head and the neck both take a shot (the chest reaches up to the mouth), it is the head's from the chin up
  keep: 6                                 // the life a shot arm or leg always leaves a person
};
/* the head, chin to crown, on the joint it turns on: two ends and how thick it is (85 puts the eyes at .13 up, .09 forward of it) */
function headSeg(e) {
  const P = e.rig.w, k = e.mon ? MK : sizeOf(e), at = v => P.Rh ? add(P.hea, m3v(P.Rh, mul(v, k))) : add(P.hea, [0, v[1] * k, 0]);
  return e.mon ? [at([0, .03, .02]), at([0, .05, .16]), .15 * k] : [at([0, .06, .04]), at([0, .145, .015]), .12 * k];
}
/* the creature's parts between its joints, with how thick they are */
const MPARTS = [['torso', 'che', 'nec', .2], ['torso', 'pel', 'che', .3], ['torso', 'shL', 'shR', .16], ['arm', 'shL', 'elL', .12], ['arm', 'elL', 'wrL', .12], ['arm', 'shR', 'elR', .12], ['arm', 'elR', 'wrR', .12],
  ['leg', 'hiL', 'knL', .14], ['leg', 'knL', 'anL', .12], ['leg', 'hiR', 'knR', .14], ['leg', 'knR', 'anR', .12]];
/* does the ray o, d meet the creature within reach w of its middle, or any part of it as it really stands (its head leans far out
   of the middle)? [is it hit, how far along] */
/* how high over its feet it reaches: flying it hangs with its legs drawn up (53g) */
const monTall = m => isShrike(m) && wingOf(m).air ? 2.4 : 3.1;
/* the middle of it that a shot meets: standing a column; going down and lying the trunk itself, wherever it is by now (it sinks onto its knees before it
   lies), asleep low over the ground (42e) */
const MDOWN = .7;   // (how wide it is then, of what it is standing: its arms and legs are looked at by themselves)
function monCol(m) {
  const P = m.state == 'down' && m.rig && m.rig.w; if (P && P.pel && P.nec) return [P.pel, P.nec];
  return [add(m.pos, [0, .5, 0]), add(m.pos, m.state == 'down' ? [sin(m.yaw) * 2, .4, cos(m.yaw) * 2] : [0, monLies(m) ? .6 : monTall(m), 0])];
}
function monRay(m, o, d, w) {
  if (skinIs(m)) { m = skinNow(m); w = min(w, .4) }   // a person's body, while it has one (53e)
  const [q, t] = raySeg(o, d, ...(m.mon ? monCol(m) : [add(m.pos, [0, .5, 0]), add(m.pos, m.state == 'down' ? [sin(m.yaw) * 2, .4, cos(m.yaw) * 2] : [0, m.prone ? .6 : 1.75 * sizeOf(m), 0])])); if (q < (m.mon && m.state == 'down' ? w * MDOWN : w)) return [true, t];
  const P = m.rig && m.rig.w; if (!P || !P.hea || q > 3) return [false, t];
  { const [a, c, r] = headSeg(m), h = raySeg(o, d, a, c); if (h[0] < r + .04) return [true, h[1]] }
  for (const [, a, c, r] of MPARTS) if (P[a] && P[c]) { const h = raySeg(o, d, P[a], P[c]); if (h[0] < r) return [true, h[1]] }
  return [false, t];
}
/* the part of the creature nearest to where the ray o, d passes */
function monPart(m, o, d) {
  m = skinNow(m);
  const P = m.rig && m.rig.w; let b = 'head', bq = 1e9; if (!P || !P.hea) return 'torso'; { const [a, c, r] = headSeg(m); bq = raySeg(o, d, a, c)[0] - r - .04 }
  for (const [n, a, c, r] of MPARTS) { if (!P[a] || !P[c]) continue; const q = raySeg(o, d, P[a], P[c])[0] - r; if (q < bq) { bq = q; b = n } }
  return b;
}
/* a bullet's harm d to the part it hit: what it costs now, and the bleeding it leaves */
function monShotD(m, d, part) {
  const limb = part == 'arm' || part == 'leg', now = d * SHOTP[part]; if (part == 'head') return min(now, maxLife(m) * SHOTP.most); if (!limb) return now;
  m.leak = (m.leak || 0) + d * SHOTP.leak; if (part == 'leg') m.slow = max(m.slow, 1.2);
  return max(0, min(now, m.life - 1));
}
/* the creature bleeds (on the host, each step) */
function monLeak(m, dt) {
  if (!(m.leak > 0) || !alive(m)) return; const q = min(m.leak, SHOTP.drip * dt); m.leak -= q; m.blood = max(m.blood, .35);
  if (m.life > q) m.life -= q; else { m.leak = 0; hurtMon(m, m.life * 4 + 1, G.ents.find(x => x.id == m.lastBy) || null, 'bled') }
}
/* a person's arm or leg: it breaks and bleeds, and what is left of them is up to the bleeding */
function shotLimb(h, part, d, by, close) {
  const had = h.life, left = min(had, SHOTP.keep); blowTo(h, max(0, min(d * SHOTP.limb, had - left)), by, 'shot'); if (!alive(h)) return;
  if (h.limb[part]) h.wound[part] = max(h.wound[part], close ? SHOTP.wide : SHOTP.wound); breakLimb(h, part); h.life = max(h.life, left);
}
