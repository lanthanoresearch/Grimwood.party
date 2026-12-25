/* ===== The public game that moves on by the clock (docs/work/mode-rules.md, owner message 133) =====
   There is always one on: a certain game (mode, land, weather, how dark, the monster) with an end, and then the next.
   Which one is worked out from the time alone, the same sum on every page, so it costs the server nothing while nobody
   is there. The first person to go in really starts it (94e-public), with the time it has left. Every quarter of an
   hour is one game: its night, then the sunrise and the results. No drawing and no page in here (Node tests use it). */
const PUB_SLOT = 900, PUB_REST = 45,        // seconds: a game with its results, and how much of that is results
  PUB_MIN = 300,                            // nobody starts a game with less than this left of it: the next one starts
  PUB_LATE = 40,                            // a night that is on takes nobody new in its last seconds: the next one is there as soon
  PUB_OUT = 120;                            // once somebody has got out, it goes on for so long, and then the next one begins
const PUB_MODES = ['classic', 'hunt', 'reach', 'night', 'obj'];
/* game n is a mode on a land: five modes in an order drawn anew every five games, each round on other lands, so that
   twenty-five games go by before a mode is on the same land again, and neither is ever the same twice running */
const pubLandOf = (m, c) => (m * 2 + c) % 5;
function pubDeck(n) {
  const deck = c => { const r = rng(codeSeed('pubmode' + c)), a = [0, 1, 2, 3, 4]; for (let i = 4; i > 0; i--) { const j = floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  const c = floor(n / 5), a = deck(c), w = deck(c - 1)[4], i = a.findIndex(m => m != w && pubLandOf(m, c) != pubLandOf(w, c + 4));
  if (i > 0) [a[0], a[i]] = [a[i], a[0]];   // (never the last card, so the next round can look at this one: of the first four, two at most are ruled out)
  return [a[n % 5], c];
}
function pubGame(n) {
  n = max(0, floor(+n) || 0);
  const r = rng(codeSeed('pubgame' + n)), pick = (...a) => a[floor(r() * a.length)];
  const [m, c] = pubDeck(n), mode = PUB_MODES[m], map = pubLandOf(m, c);
  return {n, mode, map, seed: 'PUB' + n, last: pick(1, 2, 3), goals: pick(2, 3, 3, 4), mon: r() < .2 ? 2 : 1,
    wx: pick(0, 0, 0, 1, 2, 3, 4), dark: pick(0, 1, 1, 1, 2), tough: pick(0, 1, 1, 2), hard: pick(0, 1, 1, 2), wake: pick(0, 30, 30, 60), amt: pick(2, 3, 3)};
}
/* where the clock is (t: seconds, the server's time): the game that is on and the seconds until the next one begins */
const pubClock = t => { const n = floor(t / PUB_SLOT); return {n, left: PUB_SLOT * (n + 1) - t} };
/* the game to start at t: the clock's own, or the next one when that one is nearly over; after game k has been played
   by the same people, never the same one again (so a game that ended early is followed by the next at once). Returns
   its number and how long its night may last: until its time on the clock, and never longer than a whole one */
function pubStartAt(t, k) {
  const c = pubClock(t); let n = c.left - PUB_REST < PUB_MIN ? c.n + 1 : c.n; if (k != null && n <= k) n = k + 1;
  return {n, len: floor(clamp(PUB_SLOT * (n + 1) - t - PUB_REST, PUB_MIN, PUB_SLOT - PUB_REST))};
}

/* ---------- in the night (setup.pub: {n, end}) ----------
   Every public game has an end, also a mode without a length: at its time, those still standing have won (Last man
   standing), and who has not got out has not got out. */
const pubEndT = () => G.setup && G.setup.pub && +G.setup.pub.end || 0;
const pubUp = () => { const e = pubEndT(); return e > 0 && G.t >= e };
const pubLeft = () => max(0, pubEndT() - G.t);
/* Unlimited lives (owner messages 293, 294): whatever the mode, whoever dies in the public game comes back after a few
   seconds somewhere else, as in the hunt, for as long as the game lasts. */
const livesOn = () => !!modeOf().re || pubEndT() > 0, livesWait = () => modeOf().re || 9;
const comingBack = h => livesOn() && !h.mon && !h.left && !h.out && (!alive(h) || !!h.kst);
/* still in it: on their feet, or dead and coming back. Every mode's end asks this */
const inIt = h => alive(h) && !h.kst || comingBack(h);
/* how a night's result counts for somebody: only a night lived through on one life was survived */
const lived = p => !!p && !!p.ok && !p.dn;
/* somebody really there got out: nobody waits for the next game longer than two minutes (host) */
function pubHurry(H) {
  const D = G.md; if (!pubEndT() || D.hu || !H.some(h => h.own && h.out)) return;
  D.hu = 1; if (pubLeft() <= PUB_OUT) return;
  G.setup.pub.end = round(G.t + PUB_OUT); modeSend({e: 'hurry', end: G.setup.pub.end});
}
/* everyone really there is out: half a minute later it is over, and the next one begins */
function pubDone(H) {
  const D = G.md, R = H.filter(h => h.own && !h.away);
  if (!pubEndT() || !R.length || modeOf().re || R.some(h => inIt(h) && !h.out)) { D.pd = 0; return false }
  D.pd = D.pd || G.t; return G.t - D.pd > 25;
}
