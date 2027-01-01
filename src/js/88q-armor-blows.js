/* ===== Body armour in a fight (39p-armor; owner message 146) =====
   A plate that still holds takes most of a blow or a shot on its part of the body, and wears down by it; worn down it comes apart, a
   piece at a time. While an arm or leg has its plate it cannot be broken by a blow. The head has none: that is what a helmet is for.
   It does not help against being thrown, a fall, fire, cold or water. The creature that goes for the kill has to tear the suit off
   first: that takes it one try and a moment, and the suit falls, the worse for it.
   Only the host decides; the six numbers go to everybody with the person (70-net). */
const ARMB = {claw: .68, shot: .74, man: .6, wear: .95, tear: 45, tearT: 1.15};
/* plate i takes its share of the harm d; what is left of it */
function armTake(h, i, d, share, how) {
  const a = h.amr && h.amr.a; if (!a || !(a[i] > 0) || !(d > 0)) return d;
  const w = d * ARMB.wear, k = min(1, a[i] / w), was = armBits(a).length; a[i] = max(0, round(a[i] - w)); if (a[i] < 4) a[i] = 0;
  emit('snd', {n: 'clang', p: h.pos, id: h.id, v: min(1, .4 + d / 50)}); if (armBits(a).length < was) emit('snd', {n: 'tear', p: h.pos, id: h.id});
  if (armSum(a) <= 0) h.amr = null;   // nothing left of it
  return d * (1 - share * k);
}
/* which plate is in the way of something coming along dir: the chest or the back, now and then an arm that was before it */
function armFace(h, dir, arm = .3) {
  const f = dirOf(h.yaw), n = hypot(dir[0], dir[2]), front = n < .3 ? h.deadDir != 1 : dir[0] * f[0] + dir[2] * f[2] < 0;
  if (random() < arm && n >= .3) { const s = dir[0] * f[2] - dir[2] * f[0], i = s < 0 ? 2 : 3; if (h.amr.a[i] > 0 && h.limb[i - 2]) return i }
  return front ? 0 : 1;
}
{ const f = monHitH; monHitH = (m, H, dmg, dir, kn, how, at) => {
    if (!armOn(H) || !alive(H)) return f(m, H, dmg, dir, kn, how, at);
    /* a foot on them: the plate under it (footStomp and stompHit break the limb after this, which its own plate stops) */
    const low = lowBody(H) && dir[1] < -.5, i = low ? armUnder(H, at) : armFace(H, dir), d = armTake(H, i, dmg, ARMB.claw, how);
    return f(m, H, d, dir, d < dmg * .6 && kn > .95 ? max(.9, kn * .7) : kn, how, at) } }
/* lying down: the part nearest to where it lands */
function armUnder(h, at) {
  const P = h.rig && h.rig.w; let b = h.deadDir == 1 ? 1 : 0, bd = 1e9; if (!P || !P.hea) return b;
  for (const [n, A, B] of PARTS) { if (n == 'head') continue; const d = dist2(mix3(P[A], P[B], .5), at); if (d < bd) { bd = d; b = typeof n == 'number' ? 2 + n : h.deadDir == 1 ? 1 : 0 } }
  return b;
}
/* a blow from a person, a round to the body */
{ const f = blowTo; blowTo = (h, d, src, how) => {
    if (armOn(h) && alive(h) && !h.amS && (how == 'shot' || /^(m|sk)_/.test(how || ''))) d = armTake(h, armFace(h, src ? sub(h.pos, src.pos) : [0, 0, 0], .2), d, how == 'shot' ? ARMB.shot : ARMB.man, how);
    return f(h, d, src, how) } }
/* a round to an arm or a leg: the plate stops it, once or twice */
{ const f = shotLimb; shotLimb = (h, part, d, by, close) => {
    if (armOn(h) && h.amr.a[2 + part] > 0) { const q = armTake(h, 2 + part, min(d, 60), ARMB.shot, 'shot'); h.amS = 1; try { blowTo(h, q * .5, by, 'shot') } finally { h.amS = 0 } return }
    h.amS = 1; try { return f(h, part, d, by, close) } finally { h.amS = 0 } } }
/* a blow that would break the bone: the plate gives instead (a fall is another matter) */
{ const f = breakLimb; breakLimb = (h, i) => {
    if (h && armOn(h) && h.amr.a[2 + i] > 0 && h.lastHow != 'fell' && okL(h, i)) { const a = h.amr.a; a[2 + i] = max(0, a[2 + i] - ARMB.tear); if (armSum(a) <= 0) h.amr = null; emit('snd', {n: 'clang', p: h.pos, id: h.id, v: 1}); return }
    return f(h, i) } }
/* going for the kill: the suit comes off first, dented, and falls where they stand */
{ const f = monFinish; monFinish = (m, v, big) => {
    if (!armOn(v)) { if (m.tearT > G.t) return; return f(m, v, big) }
    m.tearT = G.t + ARMB.tearT; m.anim = {n: 'lift', t: 0, len: .7}; m.ate = G.t; m.hs = .06; cancelAct(v); v.hurtT = G.t;
    const a = v.amr.a = v.amr.a.map(x => max(0, x - ARMB.tear)), d = dirOf(m.yaw + (random() < .5 ? 1 : -1) * 1.2);
    if (armSum(a) > 0) dropItem(v, 'amr', [d[0] * 3.4, 2.4, d[2] * 3.4]); else v.amr = null;
    emit('snd', {n: 'clang', p: v.pos, v: 1}); emit('snd', {n: 'tear', p: v.pos}); emit('snd', {n: 'growl', p: m.pos, id: m.id}); emit('snd', {n: 'hurt', p: v.pos, id: v.id}) } }
