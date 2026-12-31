/* ===== What the Pale One hears and feels, for its AI (39b-monsters, docs/work/monsters.md) =====
   With its sight off it sees by the light there is, as the Beast does without its heat sight (53-sense). With it on it knows
   what moves or makes a noise (stirOf, 53e-stir), the further off the more it stirs, and nothing else at all: somebody still and quiet is
   not there, however near, until it touches them (owner message 342).
   Its hearing is the same either way: steps reach it from further off than the Beast (noiseOf times MTYPES.hear, 50-ai), and it
   places a sound far better; loud things (shots, screams, shouts, things thrown or dropped, a splash) give away the spot
   from far off. Rain and wind cover them for it as for everybody (wxEar). The person who plays it lives by the same rules (87c-echo). */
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
const PALE_R = 24;   // how far off it makes out somebody running, metres; whoever creeps only from a few
function paleSee(v, h) {
  if (h.state == 'dead') return 0;
  const d = dist(v.pos, h.pos); if (d < 1.25) return 1.2; if (d > PALE_R * 1.5) return 0;
  const R = PALE_R * stirOf(h) * (h.mon ? 1 : clamp(heroStatsOf(h).noise.total / 100, .5, 1.5)), s = d < R ? 1.1 * (1 - .7 * d / R) : 0;
  return s > .08 && !wallCut(add(v.pos, [0, 2, 0]), add(h.pos, [0, h.prone || h.state == 'crawl' || h.state == 'down' ? .3 : 1, 0])) ? s : 0;
}
/* it hunts by sound and h has gone still and quiet: what it does not know. It goes to where it last had them, and finds them there
   only by touch; it does not strike at what is not there */
const paleLost = (m, h, K) => paleBlind(m, h) && !(K.q > 0 && G.t - K.t < .5);
/* when its AI looks with it: to search, and for the rush at somebody who moves (faster, further); somebody still it has to look for by
   the light there is, so close to where it lost them it opens its eyes */
function palePow(m, A, h, K, d) {
  if (A.mode == 'bait' || A.mode == 'lure') return false;
  const mv = K.q > 0 && G.t - K.t < 1.5 && hypot(K.v[0], K.v[2]) > .6;
  if (A.mode == 'strike') return !paleLost(m, h, K) && (mv || d > 12);
  return mv && d < 40 || K.q < 2 && d > 9 && d < 75 && r01() < .75;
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
