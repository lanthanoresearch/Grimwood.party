/* ===== What clothes take for you, and bare feet (docs/work/gear-rules.md) =====
   The numbers are in WEAR (39b-gear); this is where the woods use them. Everything you put on protects against
   something and costs something: cloth and leather take the edge off claws, shoes keep out thorns and sharp rock and
   soften a landing, warm things slow the cold down, gloves cost quick hands. Bare feet are the quietest and the surest,
   and they get sore. */
/* the share of a claw's blow this person's clothes take (46c monHitH): blows of its body or of what it threw, none */
const CLAWS = new Set(['claw', 'backhand']);
const clawTake = h => h.mon || !h.ap ? 0 : min(.3, wearOf(apOn(h)).claw);
/* your Protection on the character screen: one number for claws, the feet and a bite to the head, each as the game uses it */
const GUARD_K = {claw: 1.4, feet: .12, bite: .45};
const guardOf = (claw, feet, bite) => 100 * min(1, claw * GUARD_K.claw + feet * GUARD_K.feet + bite * GUARD_K.bite);

/* ---------- bare feet ---------- */
/* how rough the ground is under a foot, 0 to 1: rock, roots and the forest floor hurt; a trail, a road, a floor or
   cleared grass do not */
function footRough(e) {
  if (e.wL != null) return .25;
  if (e.kind == 'rock') return .8;
  if (e.kind == 'wood') return .1;
  const x = e.pos[0], z = e.pos[2], soft = max(maskAt(x, z, 0), maskAt(x, z, 2), maskAt(x, z, 3)), r = regionAt(x, z)[0];
  return (r && r.t == 'rocks' ? .85 : r && r.t == 'thicket' ? .7 : .45) * (1 - .8 * soft);
}
/* e.sore, 0 to 1: grows with every step run over rough ground (about a minute and a half of running through the woods to
   the full), goes again in as long at rest. Sore feet are slower, never crippling, and take a very little life */
const SORE = {up: 1 / 42, down: 1 / 80, slow: .13, life: .09};
function soreStep(e, dt) {
  const bare = 1 - (wearOf(apOn(e)).feet || 0), v = hypot(e.vel[0], e.vel[2]); let s = e.sore || 0;
  if (bare > .5 && e.ground && !e.prone && v > .4) {
    const r = footRough(e) * bare * (v > 3.4 ? 1 : v > 1.6 ? .22 : .06), s0 = s;
    s = min(1, s + r * SORE.up * dt);
    if (s > .5 && v > 3.4 && e.life > 30) e.life -= r * SORE.life * dt;
    /* the odd sharp one: a breath through the teeth */
    if (floor(s * 4) > floor(s0 * 4)) emit('snd', {n: 'grunt', p: e.pos, id: e.id, v: .5});
  } else s = max(0, s - SORE.down * dt * (v < .4 ? 1.6 : 1));
  if (s || e.sore) e.sore = s;
}
/* how fast they still go; used by the host (40-sim) and by a player's own page (72-netsync) */
const soreK = e => e.sore ? 1 - SORE.slow * smooth(.1, 1, e.sore) : 1;
/* landing on bare soles: a drop hurts a little more, stiff boots take a little of it (42b fallHurt) */
const landK = e => e.mon || !e.ap ? 1 : 1.12 - .16 * wearOf(apOn(e)).feet;
/* how easily they breathe while running: the gas mask lets more air in (39b breath), so they tire slower and get their wind back sooner */
const breathOf = e => e.mon || !e.ap ? 1 : (wearOf(apOn(e)).breath || 1);
