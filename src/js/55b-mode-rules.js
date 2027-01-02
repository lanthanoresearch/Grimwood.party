/* ===== What each mode lets you choose, and its own rules (docs/work/mode-rules.md, owner message 133) =====
   Every mode has the one choice that belongs to it, or none (MODES[..].own), and never one that makes no sense:
   - 'last'   Last man standing: how many are still standing when it ends (setup.last: 1, 2 or 3). No length.
   - 'len'    Survive the night, Hunt the monster: how long the night is (setup.len; it always has one).
   - 'goals'  Objectives: how many there are (setup.goals). No length.
   - 'flares' Escape: how far away the way out is (setup.flares). No length, so the far ones can always be walked to.
   A night from before this (no setup.last, setup.goals or setup.flares) plays by its old rules, so a page can come into a night a
   host with the older game started. */
const LASTS = [1, 2, 3], GOALS = [1, 2, 3, 4, 5, 6, 7, 8];
/* Escape: what it is called, how many metres from the middle, where people start (nearest, farthest), and where the words
   at the start say they are. Normal is how it always was, down to the spot. The woods end at 1150 m */
const FLARES = {1: ['Near', 200, 270, 'not far off in the woods'], 2: ['Normal', 400, 560, 'far out in the woods'], 3: ['Far', 680, 800, 'very far out in the woods'], 4: ['Very far', 920, 1040, 'out by the edge of the woods']};
/* a setup (SET, a preset, a lobby's cfg) in minutes, as its mode really plays it: 0 is no length */
const setLen = s => modeOf(s).own == 'len' ? +s.len > 0 && LENS.includes(+s.len) ? +s.len : 20 : 0;
const setLast = s => LASTS.includes(+(s && s.last)) ? +s.last : 1;
const setFlares = s => FLARES[+(s && s.flares)] ? +s.flares : 2;
const setGoals = s => { const v = Math.round(+(s && s.goals)); return v > 0 ? clamp(v, GOALS[0], GOALS[GOALS.length - 1]) : 4 };   // (a setup kept from when it was up to 10: into the range it is now, owner message 412)
/* the mode's own choice in a few words: '20 min', 'last 2 win', '4 objectives' ('' when it has none) */
const ownTxt = s => ({len: () => lenTxt(setLen(s)), last: () => setLast(s) == 1 ? 'last one wins' : 'last ' + setLast(s) + ' win', goals: () => setGoals(s) + (setGoals(s) == 1 ? ' objective' : ' objectives'), flares: () => ['', 'flares near', '', 'flares far', 'flares very far'][setFlares(s)]/* (nothing to say when it is the usual) */}[modeOf(s).own] || (() => ''))();

/* ---------- when the monsters wake (setup.wake, seconds) ----------
   Never after half the night: whatever is asked for, a night of so many seconds plays with the longest of the waits
   (WAKES) that is at most half of it. A night without a length (len 0) takes any of them; the public game counts to the
   end it has on the clock. This is the one place that says so: the setup's row, a saved setup, what friends are told,
   the start of a night, and coming back into one all ask here. */
const wakesIn = len => WAKES.filter(w => !(len > 0) || w * 2 <= len);
const WAKE_PICK = WAKES;
const wakeChoices = len => wakesIn(len);
const wakeIn = (w, len) => {
  const L = wakesIn(len).filter(x => x <= (+w || 0)); return L.length ? L[L.length - 1] : 0;
};
/* a setup (SET, a preset, a lobby's cfg): its wait as its night will play it. SET.wake keeps what was asked for, so a
   longer night brings it back */
const setWake = s => setMon(s) ? wakeIn(s && s.wake, setLen(s) * 60) : 0;
/* a night about to be played (startMatch): held to it whoever made it, changed in place */
const wakeHold = s => {
  let w = s.ents && !s.ents.some(d => d.mon) ? 0 : wakeIn(s.wake, s.pub && +s.pub.end || s.len);
  if (s.wake !== w) s.wake = w; return s;
};

/* ---------- how many monsters: none, one, two or three ----------
   What was asked for (SET.mon, a lobby's cfg.mon) is kept; a mode that needs one (MODES[..].one: the hunt) plays with at
   least one. Everything asks here. */
const monNum = v => { v = Math.round(+(v ?? 1)); return v >= 0 ? min(v, MON_MAX) : 1 };
const setMon = s => max(modeOf(s).one ? 1 : 0, monNum(s && s.mon));
/* ---------- how many humans: 0 to 12, and the monsters come on top (owner messages 498, 499) ----------
   hn: what was asked for. A setup from before has only 'max', everybody together, monsters included: then the humans are the rest of it (the public game
   too). Three words, the same everywhere: humans and monsters are the two sides; players are the real people who can be in it */
const setHn = c => c && c.hn != null && isFinite(+c.hn) ? clamp(round(+c.hn), 0, GAME_MAX) : clamp((+(c && c.max) || 8) - setMon(c), 1, GAME_MAX);
const humTxt = n => (n || 'no') + (n == 1 ? ' human' : ' humans'), playTxt = (n, of) => of ? n + ' of ' + max(of, n) + (max(of, n) == 1 ? ' player' : ' players') : n + (n == 1 ? ' player' : ' players');
/* tonight there are only monsters */
const noHum = () => !!(G.setup && G.setup.hn === 0 && G.setup.ents && !G.setup.ents.some(d => !d.mon));
/* 'no monster', 'two tough monsters' (w: a word for them) */
const monTxt = (n, w) => (['no', 'one', 'two', 'three'][n] || n) + (w ? ' ' + w : '') + (n > 1 ? ' monsters' : ' monster');
/* tonight nothing is out there: a night set up without a monster (one that lost its monster is not one) */
const noMon = () => !!(G.setup && G.setup.ents && !G.setup.ents.some(d => d.mon));
/* Last man standing without a monster, in winter: what there is to outlast is the cold, and it keeps growing (55e coldG), so
   somebody is always the last. Someone alone from the start has nobody to outlast, and just walks. */
const lastCold = () => modeId() == 'classic' && noMon() && G.inf && lastN() > 0;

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
const lastLeft = () => hunters().filter(inIt).length;

/* ---------- Objectives as they were, one after the other (a host with the page from before; now: 55f-pieces) ----------
   Single jobs all over the woods, then a longer one that ends with the way out (the radio, the car or truck, the signal
   fires, or just the flares when there are few). Waiting for help is part of the job before it, not one of its own. */
const isGoal = S => S.k != 'wait';
const goalsOf = () => pcS() ? pcN() : G.mp ? G.mp.S.filter(isGoal).length : 0, goalsDone = () => pcS() ? pcDone() : G.mp && G.md ? G.mp.S.slice(0, G.md.st).filter(isGoal).length : 0;
/* which long one a night of n ends with (r: a random number) */
function goalEnd(n, r, places, camps) {
  const L = [['flares', 1, n < 3 ? 1 : .15]];
  if (n >= 2 && camps >= 2) L.push(['fires', 2, n < 4 ? 2 : .8]);
  if (n >= 4 && places >= 5) L.push(['truck', 4, 1.3]);
  if (n >= 4 && places >= 7) L.push(['radio', 4, 1.3]);
  let s = r * L.reduce((a, x) => a + x[2], 0); for (const x of L) if ((s -= x[2]) <= 0) return x;
  return L[0];
}
/* n single jobs, no two alike in a row (P: the places, nearest across dry land first). Each is at places of its own; when
   there are few buildings, or they are needed for the way out, a job is out in the woods instead, where a lantern burns */
function goalJobs(n, rnd, P, S) {
  const take = m => P.splice(0, m), FIX = [['fix the generator', 'Get the generator at {p} going. It will hear it.', 1, /./], ['mend the telephone line', 'The telephone line at {p} is down. Mend it.', 0, /lamp|cabin|barn/], ['close the gas valve', 'Gas is leaking at {p}. Close the valve.', 0, /cabin|barn/]];
  const FIND = [['sup', 'Supplies were left at one of the places with a lantern burning. Find them.'], ['pack', 'A hiker went missing. Their pack is at one of the places with a lantern burning.'], ['keys', 'The gate keys are at one of the places with a lantern burning. Find them.']];
  const WFIX = [['dig up the box', 'A box is buried out in the woods, where a lantern burns. Dig it up.', 0], ['start the beacon', 'There is a beacon out in the woods, where a lantern burns. Start it. It will hear it.', 1], ['mend the telephone line', 'The telephone line is down out in the woods, where a lantern burns. Mend it.', 0]];
  const WFIND = [['pack', 'A hiker went missing. Three lanterns burn out in the woods: their pack is at one of them.'], ['sup', 'Supplies were dropped in the woods. Three lanterns burn out there: they are at one of them.'], ['keys', 'Someone lost the gate keys. Three lanterns burn out in the woods: they are at one of them.']];
  const out = (k, from, o) => { const p = openFar(rnd, 90, from); p[1] += .1; return tk(k, p, 'the clearing', o) };
  let was = '', f = floor(rnd() * 3), g = floor(rnd() * 3), w_ = floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const camp = P.find(r => r.t == 'camp'), left = n - 1 - i;
    const K = ['search', 'fix', 'fire', 'reach'].filter(k => k != was && (k != 'fire' || camp)), W = {search: 1.2, fix: 1.2, fire: .8, reach: .45};   // (the flares are the plainest of them)
    let q = rnd() * K.reduce((a, k) => a + W[k], 0), k = K[0]; for (const x of K) if ((q -= W[x]) <= 0) { k = x; break }
    was = k;
    if (k == 'search') {
      const hi = floor(rnd() * 3), o = j => ({t: 3, has: j == hi ? 1 : 0});
      if (P.length >= 3 + left) { const [what, say] = FIND[f++ % 3]; S.push({k, T: take(3).map((r, j) => placeTk('search', r, o(j))), need: 1, say, what}) }
      else { const [what, say] = WFIND[f++ % 3], T = [out('search', null, o(0))]; for (let j = 1; j < 3; j++) T.push(out('search', [T[0].p[0], T[0].p[2]], o(j))); S.push({k, T, need: 1, say, what}) }
    }
    else if (k == 'fix' && P.length) { const r = take(1)[0], L = FIX.filter(x => x[3].test(r.t)), [w, say, loud] = L[g++ % L.length]; S.push({k, T: [placeTk('fix', r, {t: 8, w, loud})], need: 1, say: say.replace('{p}', PLACE_NM[r.t] || 'the house')}) }
    else if (k == 'fix') { const [w, say, loud] = WFIX[w_++ % 3]; S.push({k, T: [out('fix', null, {t: 8, w, loud})], need: 1, say}) }
    else if (k == 'fire') { camp.cold = 1; P.splice(P.indexOf(camp), 1); S.push({k, T: [tk('fire', fireP(camp), PLACE_NM.camp, {ri: [camp.i, camp.j]})], need: 1, say: 'Light the cold campfire. You need a burning torch.'}) }
    else S.push({k: 'reach', T: [tk('reach', openFar(rnd, 90), 'the flares')], need: 1, say: 'Someone lit flares out in the woods. Check them.'});
  }
  /* (the way out is never the same job again: its flares are the end of the night, and say so) */
}

/* ---------- who may still come in, once a night is on (host) ----------
   Never into a win that is already made: Last man standing until half of the hunted are gone, Objectives until the last
   one, Hunt the monster until the last moments. The public game is there to be jumped into, so it takes people in for
   longer: in Last man standing somebody new takes over from a bot that is still up (lateBot: as many are left as
   before), and in Objectives until somebody has got out. */
const lateBot = () => pubEndT() > 0 && modeId() == 'classic' && 2 * lastLeft() <= hunters().filter(h => !h.left).length;
function lateRuleOK() {
  if (pubEndT()) return pubLeft() >= PUB_LATE;   // the public game takes people in until the next one is close (55d-public)
  const id = modeId(), H = hunters().filter(h => !h.left);
  if (id == 'classic') { const L = H.filter(inIt), n = L.length; return !G.inf ? G.t < G.len * .5 : n * 2 > H.length && n > lastN() + 1 || pubEndT() > 0 && n > lastN() && L.some(h => h.ai && !h.own && aiIsBot(h.id)) || n == H.length/* nobody is gone yet: a game of two turned everybody away from the first second */ }
  if (id == 'obj') return goalsOf() < 2 || goalsDone() < goalsOf() - 1 || pubEndT() > 0 && !H.some(h => h.out);
  if (id == 'hunt') return G.inf || G.len - G.t > min(120, G.len * .15);
  return true;
}

/* ---------- a night whose people are all done ----------
   Without a length, a night of Escape or Objectives could go on for ever with everyone who is really there out or dead
   and a bot (or someone disconnected) still wandering about. A minute after the last person is done, it is over. */
function allDone(H) {
  const D = G.md, R = H.filter(h => h.own && !h.away);
  if (!H.some(h => h.out) || !R.length && !H.some(h => h.own) || R.some(h => inIt(h) && !h.out)) { D.over = 0; return false }
  D.over = D.over || G.t; return G.t - D.over > 60;
}
