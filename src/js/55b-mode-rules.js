/* ===== What each mode lets you choose, and its own rules (docs/work/mode-rules.md, owner message 133) =====
   Every mode has the one choice that belongs to it, or none (MODES[..].own), and never one that makes no sense:
   - 'last'   Last man standing: how many are still standing when it ends (setup.last: 1, 2 or 3). No length.
   - 'len'    Survive the night, Hunt the monster: how long the night is (setup.len; it always has one).
   - 'goals'  Objectives: how many there are (setup.goals). No length.
   A night from before this (no setup.last or setup.goals) plays by its old rules, so a page can come into a night a
   host with the older game started. */
const LASTS = [1, 2, 3], GOALS = [1, 2, 3, 4, 5, 6, 7, 8];
/* a setup (SET, a preset, a lobby's cfg) in minutes, as its mode really plays it: 0 is no length */
const setLen = s => modeOf(s).own == 'len' ? +s.len > 0 && LENS.includes(+s.len) ? +s.len : 20 : 0;
const setLast = s => LASTS.includes(+(s && s.last)) ? +s.last : 1;
const setGoals = s => GOALS.includes(+(s && s.goals)) ? +s.goals : 4;
/* the mode's own choice in a few words: '20 min', 'last 2 win', '4 objectives' ('' when it has none) */
const ownTxt = s => ({len: () => lenTxt(setLen(s)), last: () => setLast(s) == 1 ? 'last one wins' : 'last ' + setLast(s) + ' win', goals: () => setGoals(s) + (setGoals(s) == 1 ? ' objective' : ' objectives')}[modeOf(s).own] || (() => ''))();

/* how far into the night things are, 0 to 1: an endless night grows as bold as a twenty-minute one, and stays so */
const nightQ = () => clamp(G.t / (G.inf ? 1200 : G.len || 900));

/* ---------- Last man standing ---------- */
/* how many may be left for it to be over: as chosen, but always fewer than there are, so that it is won by outlasting
   someone (two people with "3" play on until one is left). 0: one person alone, who has to kill it. Those who left the
   game do not count: their leaving is nobody's win. */
function lastN(H = hunters()) {
  const n = H.filter(h => !h.left && h.how != 'left').length;
  return clamp(setLast(G.setup), 0, max(0, n - 1));
}
const lastLeft = () => hunters().filter(h => alive(h) && !h.kst).length;

/* ---------- Objectives: a night of as many as were chosen ----------
   Single jobs all over the woods, then a longer one that ends with the way out (the radio, the car or truck, the signal
   fires, or just the flares when there are few). Waiting for help is part of the job before it, not one of its own. */
const isGoal = S => S.k != 'wait';
const goalsOf = () => G.mp ? G.mp.S.filter(isGoal).length : 0, goalsDone = () => G.mp && G.md ? G.mp.S.slice(0, G.md.st).filter(isGoal).length : 0;
/* which long one a night of n ends with (r: a random number) */
function goalEnd(n, r, places, camps) {
  const L = [['flares', 1, n < 3 ? 1 : .15]];
  if (n >= 2 && camps >= 2) L.push(['fires', 2, n < 4 ? 2 : .8]);
  if (n >= 4 && places >= 5) L.push(['truck', 4, 1.3]);
  if (n >= 4 && places >= 7) L.push(['radio', 4, 1.3]);
  let s = r * L.reduce((a, x) => a + x[2], 0); for (const x of L) if ((s -= x[2]) <= 0) return x;
  return L[0];
}
/* n single jobs, no two alike in a row, each at places of its own (P: the places, nearest across dry land first) */
function goalJobs(n, rnd, P, S) {
  const take = m => P.splice(0, m), FIX = [['fix the generator', 'Get the generator at {p} going. It will hear it.', 1, /./], ['mend the telephone line', 'The telephone line at {p} is down. Mend it.', 0, /lamp|cabin|barn/], ['close the gas valve', 'Gas is leaking at {p}. Close the valve.', 0, /cabin|barn/]];
  const FIND = [['sup', 'Supplies were left at one of the places with a lantern burning. Find them.'], ['pack', 'A hiker went missing. Their pack is at one of the places with a lantern burning.'], ['keys', 'The gate keys are at one of the places with a lantern burning. Find them.']];
  let was = '', f = floor(rnd() * 3), g = floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const camp = P.find(r => r.t == 'camp');
    let K = ['search', 'fix', 'reach', 'fire'].filter(k => k != was && !(k == 'search' && P.length < 4) && !(k == 'fix' && P.length < 2) && !(k == 'fire' && !camp));
    if (!K.length) K = ['reach'];
    const k = was = K[floor(rnd() * K.length)];
    if (k == 'search') { const L = take(3), hi = floor(rnd() * L.length), [what, say] = FIND[f++ % 3]; S.push({k, T: L.map((r, j) => placeTk('search', r, {t: 3, has: j == hi ? 1 : 0})), need: 1, say, what}) }
    else if (k == 'fix') { const r = take(1)[0], L = FIX.filter(x => x[3].test(r.t)), [w, say, loud] = L[g++ % L.length]; S.push({k, T: [placeTk('fix', r, {t: 8, w, loud})], need: 1, say: say.replace('{p}', PLACE_NM[r.t] || 'the house')}) }
    else if (k == 'fire') { camp.cold = 1; P.splice(P.indexOf(camp), 1); S.push({k, T: [tk('fire', fireP(camp), PLACE_NM.camp, {ri: [camp.i, camp.j]})], need: 1, say: 'Light the cold campfire. You need a burning torch.'}) }
    else S.push({k: 'reach', T: [tk('reach', openFar(rnd, 90), 'the flares')], need: 1, say: 'Someone lit flares out in the woods. Check them.'});
  }
}

/* ---------- who may still come in, once a night is on (host) ----------
   Never into a win that is already made: Last man standing until half of the hunted are gone, Objectives until the last
   one, Hunt the monster until the last moments. */
function lateRuleOK() {
  if (pubEndT() && pubLeft() < (modeId() == 'night' ? PUB_LATE_N : PUB_LATE)) return false;   // the public game: the next one is close (55d-public)
  const id = modeId(), H = hunters().filter(h => !h.left);
  if (id == 'classic') { const n = H.filter(h => alive(h) && !h.kst).length; return !G.inf ? G.t < G.len * .5 : n * 2 > H.length && n > lastN() + 1 || H.length < 2 && !H.some(h => !alive(h)) }
  if (id == 'obj') return goalsOf() < 2 || goalsDone() < goalsOf() - 1;
  if (id == 'hunt') return G.inf || G.len - G.t > min(120, G.len * .15);
  return true;
}

/* ---------- a night whose people are all done ----------
   Without a length, a night of Escape or Objectives could go on for ever with everyone who is really there out or dead
   and a bot (or someone disconnected) still wandering about. A minute after the last person is done, it is over. */
function allDone(H) {
  const D = G.md, R = H.filter(h => h.own && !h.away);
  if (!H.some(h => h.out) || !R.length && !H.some(h => h.own) || R.some(h => alive(h) && !h.out)) { D.over = 0; return false }
  D.over = D.over || G.t; return G.t - D.over > 60;
}
