/* ===== Lives, for any game (owner messages 264, 266) =====
   "For any game, you can pick the number of lives everybody has, or just give them unlimited." Under Advanced options:
   opt.lives 1 (what every mode has unless the host says otherwise, the hunt too), 2, 3, 5, or 0 for unlimited. Whoever dies with a
   life left comes back after a few seconds somewhere else in the woods, well away from the monsters, with what they set
   out with (55-modes respawnH). A monster has the one life it always had.
   Who has died how often is in G.md.dn, which every page has. Leaving the game gives nothing back (livesCarry). A night without
   opt.lives (from an older host, or saved before this) plays as it was set up: the hunt brings people back for ever. */
const LIVES = [1, 2, 3, 5, 0], LIVES_N = {1: 'One life', 2: 'Two lives', 3: 'Three lives', 5: 'Five lives', 0: 'Unlimited lives'}, LIVES_WAIT = 9,
  LIVES_SAY = {2: 'Everybody has two lives.', 3: 'Everybody has three lives.', 5: 'Everybody has five lives.', 0: 'Die and you come back, as often as it takes.'};
const setLives = o => o && o.lives != null && LIVES.includes(+o.lives) ? +o.lives : 1;
/* how many each has tonight (Infinity: no end to them) */
function livesN() {
  const o = G.setup && G.setup.opt, n = o ? o.lives : null;
  if (modeId() == 'roam') return Infinity;   // (tasks that never end: die and you come back)
  if (n == null) return modeOf().re ? Infinity : 1;
  return +n === 0 ? Infinity : max(1, +n || 1);
}
const livesOn = () => livesN() > 1, livesWait = () => modeOf().re || LIVES_WAIT;
/* the ones somebody has besides the one they are on (dead: that are still to come) */
const livesLeft = h => h.left || h.mon ? 0 : max(0, livesN() - (G.md && G.md.dn && G.md.dn[h.id] || 0) - 1);
/* still in it: on their feet, or dead and coming back. Every mode's end asks this */
const comingBack = h => !h.left && !h.out && (!alive(h) || !!h.kst) && livesLeft(h) > 0;
const inIt = h => alive(h) && !h.kst || comingBack(h);
/* '2 more lives', 'last life'; '' when it is one life, or no end of them */
function livesTxt(h) { const n = livesN(), k = livesLeft(h); return n < 2 || n == Infinity ? '' : k ? k + (k == 1 ? ' more life' : ' more lives') : 'Last life' }
/* somebody who left the game and comes in again as a newcomer has the lives they had, less the one they walked out on
   (at least the one they come in with: whether they may come in at all is the mode's to say, lateRuleOK) */
function livesCarry(e, was) {
  if (was == null || !livesOn() || !G.md) return;
  const n = min(livesN() - 1, (G.md.dn[was] || 0) + 1); G.md.dn[e.id] = e.dn0 = n;
}
/* somebody comes back (respawnH): what the end of the night needs of the life that is over. Where it ended, for the
   map; who ended it, so that a monster is told how many people it got, each once however often */
function livesOver(h, e) {
  e.p0 = h.p0; e.trail = h.trail; e.dn0 = h.dn0;
  e.xs = [...(h.xs || []), (h.dp || [round(h.pos[0]), round(h.pos[2])])].slice(-30);
  if (h.lastMon != null) { const K = G.md.kl || (G.md.kl = {}), M = K[h.lastMon] || (K[h.lastMon] = {}); if (M[h.id] == null) M[h.id] = round(h.deadAt || G.t) }
}
/* when monster m killed each of the people it got, first to last */
function livesKills(m) {
  const T = {...(G.md && G.md.kl && G.md.kl[m.id] || {})};
  for (const h of hunters()) if ((!alive(h) || h.kst) && (h.kst ? h.by == m.id : h.lastMon == m.id) && T[h.id] == null) T[h.id] = round(h.deadAt || G.t);
  return Object.values(T).sort((a, b) => a - b);
}
/* how a night's result counts for somebody: only a night lived through on one life was survived */
const lived = p => !!p && !!p.ok && !p.dn;
