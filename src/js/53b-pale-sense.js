/* ===== What the Pale One hears and feels, for its AI (39b-monsters, docs/work/monsters.md) =====
   With its sight off it sees by the light there is, as the Beast does without its heat sight (53-sense). With it on it is all
   but blind: it feels a moving body some metres off (steps shake the ground), and somebody still only by the beat of the
   heart, close by, more easily when they have just run, are hurt or afraid (53c-life).
   Its hearing is the same either way: steps reach it from further off than the Beast (noiseOf times MTYPES.hear, 50-ai), and it
   places a sound far better; loud things (shots, screams, shouts, things thrown or dropped, a splash) give away the spot
   from far off. Rain and wind cover them for it as for everybody (wxEar). Whoever keeps still and quiet has little to
   fear from it, whoever makes noise much more. The person who plays it lives by the same rules (87c-echo). */
const PALE_EAR = [];   // loud sounds lately: {p, t, id, r: how far off the Pale One hears it}
const PALE_LOUD = {shot: 220, scream: 150, shout: 120, hurt: 70, clang: 70, rip: 60, tear: 60, fall: 55, knock: 55, splash: 55, crunch: 50, land: 45, thud: 45, snap: 40, stab: 40, gasp: 35, sob: 30, grunt: 30, bump: 30, ignite: 25, rustle: 22, whoosh: 20, jump: 20, snuff: 18};
function paleEar(e) {
  if (!G.host || !G.ents || G.phase != 'play') return;
  const r = e.type == 'shot' ? PALE_LOUD.shot : e.type == 'snd' ? (PALE_LOUD[e.n] || 0) * min(1.2, e.v ?? 1) : 0;
  if (!r || !e.p || !G.ents.some(m => isPale(m) && m.ai && alive(m))) return;
  /* only what people made, or made happen: its own noises and another monster's do not count */
  const by = e.id != null ? G.ents.find(x => x.id === e.id) : null;
  if (by ? by.mon : monsters().some(m => dist(m.pos, e.p) < 3.5)) return;
  PALE_EAR.push({p: [...e.p], t: G.t, id: by ? by.id : null, r});
  while (PALE_EAR.length > 40 || PALE_EAR.length && (G.t - PALE_EAR[0].t > 3 || PALE_EAR[0].t > G.t + 1)) PALE_EAR.shift();
}
/* the newest loud sound h made (or that was right beside them), if the Pale One could hear it from where it is */
function paleHeard(m, h) {
  for (let i = PALE_EAR.length - 1; i >= 0; i--) {
    const s = PALE_EAR[i]; if (G.t - s.t > .9) return null;
    if ((s.id === h.id || s.id == null && dist(s.p, h.pos) < 3.5) && dist(s.p, m.pos) < s.r * wxEar(s.p)) return s;
  }
  return null;
}
/* the AI's sight with sound vision on: how fast it notices h, per second, as senseSee does for eyes */
const LIFE_AI = 15;
function paleSee(v, h) {
  if (h.state == 'dead') return 0;
  const d = dist(v.pos, h.pos); if (d > 22) return 0;
  if (d < 1.8) return 1.2;
  const mv = hypot(h.vel[0], h.vel[2]), low = h.crouch || h.prone || h.state == 'crawl';
  /* moving: running steps carry through the ground, a slow crouched walk hardly at all */
  const R = mv < .3 || h.lad || !h.ground ? 0 : (mv > 3.2 ? 22 : low ? 5 : mv > 1.2 ? 13 : 7) * (h.mon ? 1 : clamp(heroStatsOf(h).noise.total / 100, .5, 1.5));
  let s = d < R ? 1.1 * (1 - .7 * d / R) : 0;
  const l = d < LIFE_AI && lifeOf(h);
  if (l) { const r = LIFE_AI * (.42 + .58 * l.k); if (d < r) s = max(s, (.3 + .6 * l.k) * (1.1 - .85 * d / r)) }
  return s > .08 && !wallCut(add(v.pos, [0, 2, 0]), l ? l.p : add(h.pos, [0, 1, 0])) ? s : 0;
}
/* what the AI's senses make of h: eyes, or the sight that is no sight */
const monSees = (m, h) => isPale(m) && m.pow > 0 ? paleSee(m, h) : senseSee(m, h);
/* while it listens like that it clicks with its tongue every few seconds, and the clicks show it the woods (87c-echo). People
   hear them too: that is the price. Softer when it creeps */
function paleClicks(m, dt) {
  if (!isPale(m) || !(m.pow > 0) || !alive(m) || m.state == 'kill' || m.state == 'hold' || m.state == 'down') return;
  m.clk = (m.clk ?? 3) - dt; if (m.clk > 0) return;
  m.clk = 3.4 + random() * 2.2; emit('snd', {n: 'pclick', p: m.pos, id: m.id, v: m.crouch ? .4 : .9});
}
