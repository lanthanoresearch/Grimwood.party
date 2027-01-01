/* ===== What draws blood, and how much =====
   Blood is for skin that is opened: claws, teeth, tearing, bullets, blades (a lot). A blunt blow draws some, from the nose
   or the mouth. A fall breaks things: a graze, a nosebleed at most. Cold, water, fire and poison draw none: nothing on the
   clothes, nothing under the dead, no trail behind them, no red at the edges of the view.
   Whoever was bleeding already goes on bleeding, whatever hurts them next (e.wound, 40-sim).
   bloodOf(how): the share of blood a cause draws, 0 to 1, for the same words that say how somebody died (h.how).
   e.gore is the blood on them (0..1); e.nos how much runs from the nose (0..1, drawn by 13-charshader uNose). Both are the
   host's, and travel with the person (70-net). The events 'mhit', 'hitm' and 'bhit' carry their share as b. */
const BLOOD_BY = {
  claw: 1, head: 1, half: 1, neck: 1, taken: 1, shot: 1, stomp: .8, backhand: .5, pounce: .5, smash: .4, crush: .4, trample: .25,
  slam: .2, tree: .4, house: .35, thrown: .25, thrownTree: .3, thrownWall: .3, ram: .15, bowled: .1, limb: .1, fell: .05,
  pulled: 1, swiped: 1, rent: 1, nape: 1, dashTree: .3, dashWall: .3, over: .1, broken: 0, squeezed: 0, choked: 0, snapped: 0,
  wing: 1, peck: 1, sky: .4, dropped: .05, speared: 1, beaked: 1, ripped: 1, smothered: 0,
};
/* what is soft or light opens nothing (fists: a nose at most) */
const BLOOD_SOFT = {none: .12, torch: .1, flash: .15, tq: 0, decoy: 0, med: 0, rounds: 0, shells: 0, rrounds: 0, fshell: 0, flare: 0, nvg: 0, thg: 0, duo: 0, armor: 0, body: 0};
function bloodOf(how) {
  if (!how) return 0;
  if (/^bled/.test(how)) return 1;
  const m = /^(?:mb|m|t)_(.+)$/.exec(how); if (!m) return BLOOD_BY[how] ?? 0;
  const k = m[1]; return EDGED[k] ? 1 : how == 't_stick' ? .6 : k == 'boulder' ? .5 : BLOOD_SOFT[k] ?? .3;
}
/* the creature: what hit it (the kinds hurtMon is told) */
const bloodMon = kind => /^(revolver|shotgun|rifle|lmg)$/.test(kind) ? 1 : 0;
/* skin is open */
const cutOpen = k => k >= .55;
/* a blow of d on somebody: what it leaves on them. full: how much of it a blow that opens skin would leave */
function bloodOn(h, how, d, full, b = bloodOf(how)) {
  h.gore = min(1, (h.gore || 0) + full * b);
  if (b >= .1 && !cutOpen(b) && d >= 10 && random() < .25 + d / 60) noseBleed(h, .3 + d / 90);
  return b;
}
function noseBleed(h, v) { if (!h.mon && !h.headless) h.nos = min(1, max(h.nos || 0, v)) }
/* it stops in a while, and water washes it off */
function noseStep(h, dt) { h.nos = max(0, h.nos - dt / (h.wsw || h.under > .4 ? 4 : 200)) }
/* coming down hard: mostly bones. d: the life it took. A long drop on your front can bloody a nose and scrape the skin */
function fallBlood(h, d) {
  if (h.mon || d < 9) return;
  h.gore = min(1, (h.gore || 0) + .03); if (random() < min(.4, d / 80)) { noseBleed(h, min(.45, .2 + d / 160)); emit('blood', {p: h.pos, r: .06}) }
}
/* somebody dies: the blood on them and under them */
function bloodDead(h, how) {
  const b = bloodOf(how), own = cutOpen(b), was = bleeding(h) ? .55 : 0, k = max(b, was);
  h.gore = own ? 1 : min(1, (h.gore || 0) + b);
  if (/^(fell|over)$/.test(how) && farDown(h.pos)) return;/* nothing has hit anybody in mid-air */
  if (own || was) emit('blood', {p: h.pos, r: 1.5 * k});
  /* from the nose or the mouth: beside the head, once it lies still (deadBlood) */
  else if (b > .02) { noseBleed(h, how == 'fell' || how == 'over' ? .4 : .5 + b); h.nosR = .06 + .7 * b }
}
/* each step of a dead person */
function deadBlood(h) {
  if (!h.nosR || h.deadT < 2.4) return; const P = h.rig && h.rig.w, r = h.nosR; h.nosR = 0;
  if (P && P.hea && !farDown(h.pos)) emit('blood', {p: [P.hea[0], P.hea[1], P.hea[2]], r});
}
/* how red the edges of the view go when it goes badly for you: only as red as you are bloody. Anything else darkens it */
const bloodView = e => !e ? 0 : !e.mon && bleeding(e) ? 1 : !e.mon && (e.drown || (e.cold || 0) >= 1) ? 0 : clamp(((e.gore || 0) - .03) * 5);
