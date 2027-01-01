/* ===== What the Pale One hears and feels, for its AI (39b-monsters, docs/work/monsters.md) =====
   With its sight off it sees by the light there is, as the Beast does without its heat sight (53-sense). With it on it knows
   who makes a noise (stirOf, 53e-stir), the further off the louder, and who a click at will has just shown it (pinged, 53e; owner message 440), and nothing
   else at all: somebody still and quiet is not there, however near, until it clicks or touches them (owner message 342).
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
const PALE_R = 24, PALE_CLK = 34;   // how far off it makes out somebody running, metres; whoever creeps only from a few; and whoever a click meets
function paleSee(v, h) {
  if (h.state == 'dead') return 0;
  const d = dist(v.pos, h.pos), far = PALE_R; if (d < 1.25) return 1.2;
  /* by a click: whoever it met, the nearer the surer; in tall grass or a bush less */
  const k = d < PALE_CLK ? pinged(v, h) : 0, c = k > 0 ? 1.15 * k * (1 - .75 * d / PALE_CLK) * (1 - .7 * senseCover(h.pos, h.prone || h.state == 'crawl' ? .4 : h.crouch ? 1 : 1.6)) : 0;
  if (d > far * 1.5) return c > .08 ? c : 0;
  const R = far * stirOf(h) * (h.mon ? 1 : clamp(heroStatsOf(h).noise.total / 100, .5, 1.5)), s = d < R ? 1.1 * (1 - .7 * d / R) : 0;
  return s > .08 && !wallCut(add(v.pos, [0, 2, 0]), add(h.pos, [0, h.prone || h.state == 'crawl' || h.state == 'down' ? .3 : 1, 0])) ? max(s, c) : c > .08 ? c : 0;
}
/* it hunts by sound and h has gone still and quiet: what it does not know. It goes to where it last had them, and finds them there
   only by touch; it does not strike at what is not there */
const paleLost = (m, h, K) => paleBlind(m, h) && !(K.q > 0 && G.t - K.t < .5);
/* when its AI looks with it: to search, and for the rush at somebody who moves (faster, further); somebody still it has to look for by
   the light there is, so close to where it lost them it opens its eyes. They are poor eyes: the rest of the time it listens */
function palePow(m, A, h, K, d) {
  if (A.mode == 'bait' || A.mode == 'lure') return false;
  const mv = K.q > 0 && G.t - K.t < 1.5 && hypot(K.v[0], K.v[2]) > .6;
  if (A.mode == 'strike') return !paleLost(m, h, K) && (mv || d > 12);
  if (A.why == 'search' && (r => r && HOUSE[r.t])(structAt(m.pos[0], m.pos[2]))) return false;   // (between four walls it opens its eyes: nobody who sits still in there makes a sound)
  return mv && d < 45 || K.q < 2 && d > 7 && d < 90 && r01() < .85;
}
/* what the AI's senses make of h: eyes, or the sight that is no sight; for a moment after a click at will both */
let monSees = (m, h) => !isPale(m) ? senseSee(m, h) : m.pow > 0 ? paleSee(m, h) : m.clkP > G.t ? max(senseSee(m, h), paleSee(m, h)) : senseSee(m, h);
/* ---------- its clicks ----------
   An AI one clicks with its tongue every few seconds while it listens like that, and the clicks show it the woods (87c-echo). Its player does all
   the clicking (owner message 432): without, it is silent, and there is nothing but the white and what makes a noise of its own. It clicks at will, on the button the Beast roars with (owner messages 363, 378): as often as the button is pressed, up to nearly four a second. The first
   goes a little further than its own; each one more in a row reaches further, shows more and stays longer (87c clickR), up to row of them.
   With its sight off the white comes up for those clicks and goes again (87c ECHO.pk): the wood, and whoever is moving just then. No more speed and
   no longer reach than its poor eyes have, so switching it on still pays.
   Each one outlines whoever its wave meets in plain view, still or not (message 440: pinged, 53e), so the way to hide from it is behind something.
   People hear every click: that is the price, and one at will is heard far off (hear: how far an AI person makes out where it came from). It frightens no
   scream out of anybody.
   gap: seconds between two at will, whatever is pressed (the host says when: more never goes over the network); a press up to early before that is
   kept. show: how long its AI knows by one what its sight would have shown it; see: how long the white stays for one. v: how loud, which is
   also how everybody knows one (over 1.2), less by dv for each before it in a row: soon is the longest pause that still counts as one */
const CLICK = {gap: .27, early: .2, soon: .8, row: 5, show: 1.5, see: 1.5, v: 2, dv: .12, hear: 44};
const clicker = m => isPale(m) && monSightOn(m);
/* every page alike notes what each click at will can show (the fx hook, 87c) */
function palePing(e) { if (e.type != 'snd' || !e.p || !clickHard(e)) return; const m = ent(e.id); if (m && isPale(m)) { const n = clickN(e); pingAdd(m, e.p, n); if (m === G.me) PING.m.get(m).at(-1).w = max(0, .45 - ECHO.k * .5) } }
function paleClicks(m, dt, I) {
  if (!isPale(m)) return; m.clkR = max(0, (m.clkR || 0) - dt); m.clkJ = max(0, (m.clkJ || 0) - dt);
  if (!alive(m) || m.state == 'kill' || m.state == 'hold' || m.state == 'down') { m.clkQ = 0; return }
  if (I && (I.click && m.ai || I.roar && !m.ai) && m.clkR < CLICK.early) m.clkQ = 1;
  if (m.clkQ && !(m.clkR > 0) && monSightOn(m) && !monAsleep()) {
    const n = m.clkN = G.t - m.clkT < CLICK.soon ? min(CLICK.row, (m.clkN || 0) + 1) : 0;
    m.clkQ = 0; m.clkR = CLICK.gap; m.clkJ = .16; m.clkT = G.t; m.clkP = G.t + CLICK.show; m.clk = 3.4 + random() * 2.2;
    emit('snd', {n: 'pclick', p: m.pos, id: m.id, v: round((CLICK.v - CLICK.dv * n) * 100) / 100}); return;
  }
  if (!(m.pow > 0) || !m.ai || m.human) return;   // (its player's never clicks by itself: silent for as long as they like, and blind)
  m.clk = (m.clk ?? 3) - dt; if (m.clk > 0) return;
  m.clk = 3.4 + random() * 2.2; emit('snd', {n: 'pclick', p: m.pos, id: m.id, v: m.crouch ? .4 : .9});
}
const clickHard = e => e.n == 'pclick' && e.v > 1.2;
/* its AI clicks at will when it has just lost somebody, two or three times in a row, and now and then while it looks for them; never when it knows
   where they are or lies in wait */
function paleCalls(m, A, I, h, K, d) {
  I.click = 0; if (!clicker(m)) return;
  const lost = A.mode == 'strike' && K.q < 2 && G.t - K.t > .8, look = A.mode == 'prowl' && A.rest <= 0 && (K.q == 0 || G.t - K.t > 5) && d < 70;
  if (!lost && !look) { A.clB = 0; return }
  if (A.clB > 0) { if (G.t >= A.clU) { A.clB--; A.clU = G.t + .35 + r01() * .3; I.click = 1 } return }
  if (A.clT > G.t) return; A.clT = G.t + (lost ? 7 + r01() * 5 : 14 + r01() * 13); A.clB = lost ? 1 + (r01() < .5) : r01() < .35 ? 1 : 0; A.clU = G.t + .35 + r01() * .3; I.click = 1;
}
