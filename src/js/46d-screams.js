/* ===== Involuntary screams, and noise that gives people away (docs/work/monster-combat.md, owner message 72) =====
   Nobody chooses to scream. A person screams when the creature takes hold of them, when a blow lands hard, when it
   appears close out of the dark, and sometimes when it roars nearby. How likely depends on how close it is, whether
   they are alone, how hurt they are, and how steady they are (nerve comes from the Wits slider, and more toughness helps).
   The host decides (it runs the simulation for everyone, players included); the scream is a voice event like any other.
   Every scream, shout, gunshot or other loud noise from a person narrows that person's circle on the creature's map
   for a couple of seconds (50-ai fuzz reads h.loudT/h.loudR), then it relaxes back. Because it is read from the events
   themselves (noteLoud, from the fx hook), it works the same on the host, for the AI creature, and on a client
   playing the creature. */
const SCR = {
  gap: 3.5,          /* seconds between two screams from the same person */
  roarR: 45,         /* a roar is heard (and frightens) this far */
  few: [0, 170, 130, 95, 70],  /* with only so many left alive a roar reaches them this far off: the woods have gone quiet (owner message 444) */
  lone: 85, near: 25,  /* with more alive: this far. Mostly who is alone or with one other (within `near` metres) screams at it (owner messages 448, 450) */
  farR: 14,          /* a scream from out there only says roughly where: the circle on the map gets this small */
  farGap: 14,        /* one roar after another does not frighten the same person again */
  startleR: 9,       /* it appears this close... */
  startleGone: 10,   /* ...after nobody near has seen it for this long */
  loudFor: 2.6,      /* a noise sharpens the map for this long */
};
/* how a noise narrows the map: the circle's radius in metres while it lasts */
const LOUD_R = {scream: 4.5, shout: 7, hurt: 8, gasp: 12, shot: 3, splash: 6};

/* how easily this person is frightened into screaming, around 1 (lower is steadier) */
function frightK(h) {
  const tg = featOf(h.ap, 'tg');
  let k = scareK(h) * (1 - .07 * clamp(tg, -2, 3));
  if (!hunters().some(o => o !== h && alive(o) && dist(o.pos, h.pos) < 12)) k *= 1.35;   /* alone */
  k *= 1 + .5 * clamp(1 - h.life / max(1, maxLife(h)) - .3);                              /* badly hurt */
  if (h.ai) k *= .8 + .5 * clamp(h.ai.fear || 0);
  if (h.tool && GUNS[h.tool.k]) k *= .85;                   /* a gun in the hands steadies a little */
  return k;
}
/* a scream now, if they can (not twice in a breath, not under water, not dead) */
function scream(h, v = 1, far = 0) {
  if (!h || !alive(h) || h.mon || (h.scrN || 0) > G.t || h.under > .5) return false;
  h.scrN = G.t + SCR.gap + random();
  emit('snd', far ? {n: 'scream', p: h.pos, id: h.id, v, far: 1} : {n: 'scream', p: h.pos, id: h.id, v});
  if (h.ai) h.ai.fear = min(1, (h.ai.fear || 0) + .15);
  return true;
}
/* the creature roars: everyone in earshot may scream, a beat later (the time it takes to react) */
function monRoar(m) {
  const L = hunters().filter(alive), few = SCR.few[L.length] || SCR.lone; let big = 0;
  /* the fewer stand together, the likelier one of them screams: alone or in a pair the whole of it, three a third, eight hardly ever; of those in groups two at the most */
  for (const h of hunters().sort(() => random() - .5)) {
    if (!alive(h) || h.state == 'held') continue;
    const n = L.filter(o => dist(o.pos, h.pos) < SCR.near).length, kg = n < 3 ? 1 : big > 1 ? 0 : 1.5 * pow(n, -1.3);
    const d = dist(h.pos, m.pos); if (d > SCR.roarR) {
      /* far off, and nearly alone in the woods: sometimes it gets a scream out of them all the same, and the creature hears from where */
      if (d < few && !h.away && !(h.rfN > G.t)) { h.rfN = G.t + SCR.farGap; if (random() < kg * clamp(.62 * frightK(h) * smooth(few * 1.25, few * .4, d), 0, .8)) { if (n > 2) big++; h.scrAt = G.t + .5 + d / 340 + random() * .8; h.scrF = 1 } }
      continue;
    }
    const p = clamp(.8 * smooth(SCR.roarR, 6, d) * frightK(h), 0, .95);
    if (random() < p * kg) { if (n > 2) big++; h.scrAt = G.t + .25 + random() * .5; h.scrF = 0 }
    else if (d < 25 && random() < .5) h.gaspAt = G.t + .2 + random() * .3;
  }
}
/* each frame on the host: pending screams, and people startled by it coming out of the dark close by */
function monFright(m, dt) {
  for (const h of hunters()) {
    if (!alive(h) || h.away) { h.scrAt = h.gaspAt = null; continue }   // (disconnected: nobody there to be frightened, 94c-leave)
    if (h.scrAt != null && G.t >= h.scrAt) { h.scrAt = null; scream(h, 1, h.scrF); h.scrF = 0 }
    if (h.gaspAt != null && G.t >= h.gaspAt) { h.gaspAt = null; if ((h.scrN || 0) < G.t) emit('snd', {n: 'gasp', p: h.pos, id: h.id, v: .8}) }
    if (h.state == 'held' || m.state == 'dead') continue;
    /* when did this person last have it close (and in sight)? A sudden reappearance close is the fright */
    const d = dist(h.pos, m.pos), S = h.mSeen || (h.mSeen = {});
    if (d < 16 && (h.stT = (h.stT || 0) - dt) <= 0) {
      h.stT = .2;
      const seen = d < 3.5 || los(add(h.pos, [0, eyeY(h), 0]), add(m.pos, [0, 2, 0]));
      if (seen) {
        const gone = G.t - (S[m.id] ?? -99);
        /* (whoever stands still for the Pale One, even turning to look, holds their breath: it sees only what moves or makes a noise, and a scream nobody chose would
           undo the one thing that saves them, owner message 342. Its roar still gets it out of them) */
        if (d < SCR.startleR && gone > SCR.startleGone && !(isPale(m) && hypot(h.vel[0], h.vel[2]) < .5) && random() < clamp(.65 * frightK(h), 0, .95)) h.scrAt = G.t + .1 + random() * .25;
        S[m.id] = G.t;
      }
    }
  }
}
/* every event on every machine passes here: loud things from a person sharpen where the creature's map puts them */
function noteLoud(e) {
  let id = null, r = null;
  if (e.type == 'snd' && LOUD_R[e.n] != null && e.id != null) { id = e.id; r = e.far ? SCR.farR : LOUD_R[e.n] }
  else if (e.type == 'shot' && e.id != null) { id = e.id; r = LOUD_R.shot }
  if (id == null) return;
  const h = G.ents.find(x => x.id == id); if (!h || h.mon) return;
  /* the louder noise wins while both last */
  if (!(h.loudT > G.t - SCR.loudFor) || r < (h.loudR ?? 99)) h.loudR = r;
  h.loudT = G.t;
  if (e.n == 'scream') h.scrT = G.t;   /* the face screams with it (15-hands-face mouth) */
}
/* an AI creature that finds nobody, with few left, roars now and then and listens */
{ const f = monsterStep; monsterStep = (m, I, dt) => {
  if (m.ai && m.state == 'ok' && !monAsleep() && !clicker(m) && !(typeof skinIs == 'function' && skinIs(m))) {
    const L = hunters().filter(alive), few = SCR.few[L.length];
    if (few) { let d = 1e9; for (const h of L) d = min(d, dist(h.pos, m.pos)); if (d < 30) m.lrT = G.t + 25 + random() * 20; else if (!(m.lrT > G.t)) { if (m.lrT) I.roar = 1; m.lrT = G.t + 45 + random() * 50 } } }
  return f(m, I, dt);
} }
