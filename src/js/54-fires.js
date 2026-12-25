/* ===== Lighting a cold campfire with a burning torch (docs/work/ai.md: AI hunters keep fires lit) =====
   Some campsites start the night cold (campLit in 40-sim). Anyone holding a burning torch can crouch at the fire ring
   and hold Use to light it: a new place of light for the night, for players and AI alike (AI crews make for a cold camp
   when one of them has a torch, 51-team, and light it, 50-ai). Host-run; clients hear it as a 'camp' event, and a
   full state carries the camps lit so far (70-net). A lit camp is marked with the night (G.setup) it was lit in. */
const campCold = r => r && r.t == 'camp' && !campLit(r);
function campSet(r) { if (r) r.lit = G.setup || 1 }
/* the cold campfire within reach of someone with a burning torch */
function kindleFor(e) {
  const kit = !(e.lt && e.lt.k == 'torch' && e.lt.lit && e.lt.fuel >= 8); if (kit && !(hasStick(e) && kitN(e) > 0 && e.state == 'ok' && !e.prone && !(e.ai && !e.human))) return null;   // a branch and a fire kit do it too (54d)
  const r = structNear(e.pos[0], e.pos[2], 9);
  if (!campCold(r)) return null;
  const p = fireP(r);
  return dist2(p, e.pos) < 2.5 && abs(p[1] - e.pos[1]) < 2 ? {a: 'kindle', kit, r, t: kit ? 3.6 : 2.4, s: 'Hold to light the campfire', p} : null;
}
function kindle(e, x) {
  if (!campCold(x.r)) return;
  campSet(x.r);
  emit('camp', {i: x.r.i, j: x.r.j});
  emit('snd', {n: 'ignite', p: x.p});
  if (x.kit) { e.pk.fkit--; e.tool = null; refreshHold(e) } else if (e.lt) e.lt.fuel = max(0, e.lt.fuel - 4);
}
/* network: a camp lit on the host, and the ones lit before someone joined */
function campFx(ev) { campSet(reg(ev.i, ev.j)) }
const campsLit = () => REGL.filter(r => r.t == 'camp' && r.lit && r.lit === G.setup).map(r => [r.i, r.j]);
function campsApply(C) { for (const [i, j] of C || []) campSet(reg(i, j)) }
