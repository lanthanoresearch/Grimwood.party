/* ===== The Pale One's senses, for its AI (39b-monsters, docs/work/monsters.md) =====
   It is nearly blind: it makes out a shape only a few metres away, a moving one a little further (the ground
   trembles under steps). It hears far better than the Beast (noiseOf times MTYPES.hear, in 50-ai) and places a
   sound much more precisely; loud things (shots, shouts, screams, falls, things thrown or dropped, splashes) reach it
   from far off. A person who keeps quiet and still can stand a few metres from it unnoticed. */
const PALE_EAR = [];   // loud sounds lately: {p, t, id, r (how far it carries to the Pale One)}
/* how far each sound carries for the Pale One, in metres (people's footsteps come through noiseOf instead) */
const PALE_LOUD = {shot: 220, scream: 150, shout: 120, gasp: 35, sob: 30, grunt: 30, hurt: 70, land: 45, fall: 55, bump: 30, thud: 45, clang: 70, stab: 40, crunch: 50, knock: 55, snap: 40, ignite: 25, snuff: 18, pick: 14, cloth: 10, rustle: 22, jump: 20, splash: 55, whoosh: 20, click: 30};
function paleEar(e) {
  if (!G.host || !G.ents) return;
  const r = e.type == 'shot' ? PALE_LOUD.shot : e.type == 'snd' ? PALE_LOUD[e.n] || 0 : 0;
  if (!r || !e.p) return;
  /* only sounds a person made, or made happen (an item falling where someone threw it is close enough) */
  const by = e.id != null ? G.ents.find(x => x.id === e.id) : null;
  if (by && by.mon) return;
  PALE_EAR.push({p: [...e.p], t: G.t, id: e.id, r: r * (e.v ?? 1)});
  while (PALE_EAR.length > 40 || PALE_EAR.length && G.t - PALE_EAR[0].t > 3) PALE_EAR.shift();
}
/* did the Pale One just hear h (or something right next to h)? */
function paleHeard(m, h, d) {
  for (const s of PALE_EAR) {
    if (G.t - s.t > 1.2) continue;
    if (s.id === h.id || s.id == null && dist(s.p, h.pos) < 4) if (dist(s.p, m.pos) < s.r) return true;
  }
  return false;
}
/* how fast the Pale One notices h by "sight": the faint shape right beside it, and movement felt through the ground */
function paleSee(v, h) {
  const d = dist(v.pos, h.pos);
  if (d > 16) return 0;
  const mv = hypot(h.vel[0], h.vel[2]), low = h.crouch || h.prone || h.state == 'crawl';
  if (d < 1.8) return 1.2;
  /* still and quiet: only when nearly touching */
  if (mv < .3) return d < 3 ? .5 : 0;
  /* moving: steps carry through the ground, running ones further, a slow crouched walk hardly at all */
  const R = mv > 3.2 ? 16 : low ? 4 : mv > 1.2 ? 10 : 6;
  return d < R ? 1.1 * (1 - .7 * d / R) : 0;
}
