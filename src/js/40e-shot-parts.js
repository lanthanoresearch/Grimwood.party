/* Where a bullet lands (owner message 310). The head costs far more than the body; an arm or a leg costs hardly any life at once,
   and never the last of it: it bleeds, and only the bleeding can kill. The same for people and for the creature. */
const SHOTP = {
  head: 2, torso: 1, arm: .3, leg: .18,   // the creature: how much of the gun's harm each part takes at once
  leak: .25,                              // and how much of it runs out of an arm or a leg afterwards
  drip: 3,                                // life it loses a second while it bleeds, at most
  limb: .06,                              // a person's arm or leg: this much of the gun's harm at once
  wound: .45, wide: .75,                  // how badly it bleeds: a bullet, a load of shot from close by
  keep: 6                                 // the life a shot arm or leg always leaves a person
};
/* the creature's parts between its joints, with how thick they are */
const MPARTS = [['head', 'nec', 'hea', .2], ['torso', 'pel', 'che', .3], ['torso', 'shL', 'shR', .16], ['arm', 'shL', 'elL', .12], ['arm', 'elL', 'wrL', .12], ['arm', 'shR', 'elR', .12], ['arm', 'elR', 'wrR', .12],
  ['leg', 'hiL', 'knL', .14], ['leg', 'knL', 'anL', .12], ['leg', 'hiR', 'knR', .14], ['leg', 'knR', 'anR', .12]];
/* the part of the creature nearest to where the ray o, d passes */
function monPart(m, o, d) {
  const P = m.rig && m.rig.w; let b = 'torso', bq = 1e9; if (!P || !P.hea) return b;
  for (const [n, a, c, r] of MPARTS) { if (!P[a] || !P[c]) continue; const q = raySeg(o, d, P[a], n == 'head' ? madd(P[c], sub(P[c], P[a]), .6) : P[c])[0] - r; if (q < bq) { bq = q; b = n } }
  return b;
}
/* a bullet's harm d to the part it hit: what it costs now, and the bleeding it leaves */
function monShotD(m, d, part) {
  const limb = part == 'arm' || part == 'leg', now = d * SHOTP[part]; if (!limb) return now;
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
