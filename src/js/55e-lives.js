/* ===== Lives, for any game (owner messages 266, 276, 293) =====
   "For any game, you can pick the number of lives everybody has, or just give them unlimited." Under Advanced options, Rules:
   opt.lives 1 (every mode, Hunt too, unless the host says otherwise), 2, 3, 5, or 0 for unlimited. Whoever dies with a life
   left comes back after a few seconds somewhere else in the woods, with what they set out with (55-modes respawnH). A
   monster has the one life it always had. The public game is always unlimited, whatever is played (messages 293, 294).
   Who has died how often is in G.md.dn, which every page has. Leaving the game gives nothing back (livesCarry). A night
   without opt.lives (from an older host) plays as it was set up: the hunt brings people back for ever. */
const LIVES = [1, 2, 3, 5, 0], LIVES_N = {1: 'One life', 2: 'Two lives', 3: 'Three lives', 5: 'Five lives', 0: 'Unlimited lives'}, LIVES_WAIT = 9,
  LIVES_SAY = {2: 'Everybody has two lives.', 3: 'Everybody has three lives.', 5: 'Everybody has five lives.', 0: 'Die and you come back somewhere else, as often as it takes.'};
/* what is set up (c: a setup or a lobby's settings) */
const setLives = c => { const o = c && c.opt || {}; return c && c.pub ? 0 : o.lives == null ? modeOf(c || {}).re ? 0 : 1 : LIVES.includes(+o.lives) ? +o.lives : 1 };
/* how many each has tonight (Infinity: no end of them) */
const livesN = () => modeId() == 'roam' || pubEndT() > 0 ? Infinity : setLives(G.setup) || Infinity;
const livesOn = () => livesN() > 1, livesWait = () => modeOf().re || LIVES_WAIT;
/* the ones somebody has besides the one they are on (dead: that are still to come) */
const livesLeft = h => h.left || h.mon ? 0 : max(0, livesN() - (G.md && G.md.dn && +G.md.dn[h.id] || 0) - 1);
const comingBack = h => !h.mon && !h.left && !h.out && (!alive(h) || !!h.kst) && livesLeft(h) > 0;
/* still in it: on their feet, or dead and coming back. Every mode's end asks this */
const inIt = h => alive(h) && !h.kst || comingBack(h);
/* how a night's result counts for somebody: only a night lived through on one life was survived */
const lived = p => !!p && !!p.ok && !p.dn;
/* '2 more lives', 'last life'; '' when it is one life, or no end of them */
function livesTxt(h) { const n = livesN(), k = livesLeft(h); return n < 2 || n == Infinity ? '' : k ? k + (k == 1 ? ' more life' : ' more lives') : 'last life' }
/* somebody who left the game and comes in again as a newcomer has the lives they had, less the one they walked out on
   (at least the one they come in with: whether they may come in at all is the mode's to say, lateRuleOK). dn0: how many
   of G.md.dn were theirs before (the night's result adds the two people up itself, 94c lvResult) */
function livesCarry(e, was) {
  if (was == null || !G.md || livesN() < 2 || livesN() == Infinity) return;
  G.md.dn[e.id] = e.dn0 = min(livesN() - 1, (+G.md.dn[was] || 0) + 1);
}
/* somebody comes back (respawnH): what the end of the night needs of the life that is over. Its way and where it ended, for
   the map (92b lifePack); and who ended it, so that a monster is told how many people it got, each once however often */
function livesOver(h, e) {
  e.dn0 = h.dn0; e.lvs = [...(h.lvs || []), lifePack(h)].slice(-LIFE_MAX);
  if (h.lastMon != null) { const K = G.md.kl || (G.md.kl = {}), M = K[h.lastMon] || (K[h.lastMon] = {}); if (M[h.id] == null) M[h.id] = round(h.deadAt || G.t) }
}
/* when monster m killed each of the people it got, first to last (since its player took it over, m.tk: 94f-pub-role) */
function livesKills(m) {
  const T = {...(G.md && G.md.kl && G.md.kl[m.id] || {})};
  for (const h of hunters()) if ((!alive(h) || h.kst) && (h.kst ? h.by == m.id : h.lastMon == m.id) && T[h.id] == null) T[h.id] = round(h.deadAt || G.t);
  return Object.values(T).filter(t => !(t < m.tk)).sort((a, b) => a - b);
}
