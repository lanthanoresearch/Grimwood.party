/* ===== Who plays the monster tonight (owner msg 94) =====
   Everyone in a game is told who plays each monster, as a short label: "Monster: Mara", "Monster: AI"; with two
   monsters both are named.
   - The lobby shows each monster and who plays it under the list of people (94l-mon-pick).
   - The sunset: a card while the sun goes down: what the game is, big, and who the monster is under it (msg 110). Someone who joins mid-night gets the same card.
   - The pause screen and the results say it too.
   Every entity with e.mon counts as a monster (any kind). Friends come from the friends list (95-friends). */
const MW = {mid: '', card: 0, cardAt: 0, last: null, pk: '', ek: '', met: new Set(), all: null};
/* one monster, as this player sees it: k is 'you', 'friend', 'stranger' or 'ai' (away: a person who dropped out) */
function mwPlayer(p) {
  if (p.id == Net.id) return {k: 'you', n: myName()};
  return {k: typeof frByFc == 'function' && frByFc(p.fc) ? 'friend' : 'stranger', n: cleanName(p.name) || 'Someone'};
}
/* who played each monster, remembered while they are here: someone who drops out is still shown as themselves */
const MW_SEEN = new Map();
function mwEnt(e) {
  if (e === G.me || e.own && e.own == Net.id) return {k: 'you', n: myName()};
  const p = e.own ? LB.players.find(p => p.id == e.own) : null;
  if (p) { const w = mwPlayer(p); MW_SEEN.set(e.id, w); return w }
  /* a person who left or dropped out: still their monster and their name (owner msg 97), marked away */
  if (e.own == null && e.away) {
    const was = MW_SEEN.get(e.id), n = cleanName(e.name) || (was && was.n) || 'Someone';
    const fr = was ? was.k == 'friend' : typeof FR != 'undefined' && FR.fr.some(f => cleanName(f.name) == n);
    return {k: fr ? 'friend' : 'stranger', n, away: 1};
  }
  if (e.own) return {k: 'stranger', n: cleanName(e.name) || 'Someone'};
  return {k: 'ai'};
}
/* tonight's monsters, from the night itself */
/* (which kind each is, 39b-monsters: only said when one of the others is among them; the Beast alone stays 'the monster') */
const mwNight = all => { if (!all && monVeil()) return monsters().map(e => ({k: 's', ...(MW.met.has(e.id) ? {mt: mtOf(e).n} : {})})); const M = G.ents ? G.ents.filter(e => e.mon) : [], w = M.some(mtypeOf); return M.map(e => ({...mwEnt(e), ...(w ? {mt: mtOf(e).n} : {}), ...(M.length > 1 ? {nth: monCalled(e)} : {})})) };
/* the lobby: null while all of them are still to be drawn, else who it will be, and who is drawn when the night starts (k: 'r') */
const MT_ANY = 'Random kind';
function mwLobby() {
  if (monHid()) return secPlan().map(s => s.k == '?' ? {k: 's'} : {...mwPlayer({id: Net.id}), mt: (MTYPES[mcKind(s.k)] || {n: MT_ANY}).n});
  const L = mcNow(), al = LB.host && LB.solo, kd = !mcAllB(L.map(s => s.k)); if (!L.length) return [];   // no monster tonight
  if (!al && L.every(s => !mcWho(s) && s.w != 'a')) return null; if (al && L[0].w == 'r') return null;
  return L.map(s => { const p = mcWho(s), T = MTYPES[mcKind(s.k)], x = p ? mwPlayer(p) : {k: s.w == 'a' ? 'ai' : 'r'}; return kd ? {...x, mt: T ? T.n : MT_ANY} : x });
}
/* one short label, as parts: ['', text] plain, ['b', name] a name, ['i', note] a quiet note (owner msg 110: say what it
   is, never how it works): "Monster: Mara", "Monster: AI", "Monsters: you and Mara", "You are the monster" */
function mwParts(L) {
  const two = Array.isArray(L) && L.length > 1, one = !(two || !Array.isArray(L) && setMon(LB.host ? SET : LB.cfg || {}) > 1);
  const H = ['', one ? 'Monster: ' : 'Monsters: '];
  if (!L) return [H, ['b', 'random']];
  if (!L.length) return [['', 'No monster tonight']];
  /* kept secret (94n): what has been met, and that there is more */
  if (L.some(x => x.k == 's')) {
    const me = L.find(x => x.k == 'you'), K = L.filter(x => x.k == 's' && x.mt), r = L.filter(x => x.k == 's' && !x.mt).length;
    if (me) return [['', 'You are '], ['b', me.mt == MT_ANY ? 'a monster' : lowA(me.mt)], ['', '. The other' + (r > 1 ? 's are' : ' is') + ' secret']];
    return K.length ? [H, ['b', mwKinds(K)], ...(r ? [['', r > 1 ? ' and two more' : ' and one more']] : [])] : [H, ['b', 'secret']];
  }
  /* one of several: which one you are, and who the others are: "You are the second monster, with Mara and AI" */
  const mine = two && L.find(x => x.k == 'you' && x.nth); if (mine) {
    const P = [['', 'You are '], ['b', lowA(mine.nth)], ['', ', with ']], R = L.filter(x => x !== mine);
    R.forEach((x, i) => { if (i) P.push(['', ' and ']); P.push(['b', x.k == 'ai' ? 'AI' : x.n]); if (x.mt || x.away) P.push(['i', ' (' + [x.mt && lowA(x.mt), x.away && 'away'].filter(Boolean).join(', ') + ')']) });
    return P;
  }
  if (L.some(x => x.mt)) {   // kinds: "Monster: the Pale One, played by Mara"
    if (!two && L[0].k == 'you') return [['', 'You are '], ['b', L[0].mt == MT_ANY ? 'the monster' : lowA(L[0].mt)], ...(L[0].mt == MT_ANY ? [['i', ' (random kind)']] : [])];
    if (L.every(x => x.k == 'ai')) return [H, ['b', mwKinds(L)]];
    const P = [H]; L.forEach((x, i) => { if (i) P.push(['', i == L.length - 1 ? ' and ' : ', ']); P.push(['b', x.k == 'you' ? 'you' : x.k == 'ai' ? 'AI' : x.k == 'r' ? 'somebody by chance' : x.n], ['i', ' (' + lowA(x.mt) + (x.away ? ', away' : '') + ')']) });
    return P;
  }
  if (L.every(x => x.k == 'ai')) return [H, ['b', 'AI']];
  if (!two && L[0].k == 'you') return [['', 'You are the monster']];
  const P = [H];
  /* the AI's are one word at the end, with how many they are ("Mara and 2 AI") */
  const na = L.filter(x => x.k == 'ai').length, S = [...L.filter(x => x.k != 'ai'), ...na ? [{k: 'ai'}] : []];
  S.forEach((x, i) => {
    if (i) P.push(['', i == S.length - 1 ? ' and ' : ', ']);
    P.push(['b', x.k == 'you' ? 'you' : x.k == 'ai' ? na > 1 ? na + ' AI' : 'AI' : x.k == 'r' ? 'somebody by chance' : x.n]);
    if (x.away) P.push(['i', ' (away)']);
  });
  return P;
}
const lowA = n => n ? n[0].toLowerCase() + n.slice(1) : '';
/* the AI's kinds: 'the Pale One', 'the Beast and the Pale One', 'two Pale Ones' */
function mwKinds(L) {
  const S = [...MTYPES, {n: MT_ANY}].map(t => [t.n, L.filter(x => x.mt == t.n).length]).filter(s => s[1]);
  const W = S.map(([n, c]) => n == MT_ANY ? c > 1 ? NUMS[c] + ' random kinds' : 'a random kind' : c > 1 ? NUMS[c] + ' ' + n.slice(4) + 's' : lowA(n));
  return W.length > 2 ? W.slice(0, -1).join(', ') + ' and ' + W[W.length - 1] : W.join(' and ');
}
const mwText = L => mwParts(L).map(p => p[1]).join('');
/* write the sentence into an element (only when it changed) */
function mwWrite(E, L) {
  const P = mwParts(L), k = JSON.stringify(P);
  if (E.dataset.k == k) return; E.dataset.k = k; E.textContent = '';
  for (const [t, x] of P) E.append(t ? el(t, null, x) : document.createTextNode(x));
}

/* ---------- the sunset card (and the same for someone who joins mid-night) ---------- */
{
  const C = el('div', 'mwc'); C.id = 'mwC'; C.hidden = true; C.setAttribute('role', 'status'); C.setAttribute('aria-live', 'polite');
  C.innerHTML = '<p class="mwt" id="mwCE"></p><p class="mws" id="mwCN"></p>';
  document.body.append(C);
}
/* what tonight's game is, in a few words: the big line of the card */
function mwGame() {
  const m = G.setup && typeof MODES != 'undefined' && typeof modeId == 'function' ? modeId() : 'classic';
  if (m == 'classic' && G.me && G.me.mon) return 'Hunt them all down';
  return m == 'classic' && !G.inf ? 'Survive until dawn' /* a host with the older game */ : MODES[m].n;
}
/* the card: what the game is, big; under it, who the monster is */
function mwCardFill(L) {
  $('mwCE').textContent = mwGame();
  mwWrite($('mwCN'), L);
  $('mwC').setAttribute('aria-label', mwGame() + '. ' + mwText(L));
}
function mwCard(on) {
  const C = $('mwC'); if (!C) return;
  if (on && C.hidden) { C.hidden = false; C.classList.remove('on'); requestAnimationFrame(() => requestAnimationFrame(() => C.classList.add('on'))) }
  else if (!on && !C.hidden && C.classList.contains('on')) { C.classList.remove('on'); clearTimeout(mwCard.t); mwCard.t = setTimeout(() => { if (!C.classList.contains('on')) C.hidden = true }, 900) }
}
/* met: it stood before them in plain sight, not as the person it can look like, or it has hurt them */
function mwMeet() {
  const me = G.me; if (G.phase != 'play' || paused || !me.pos) return; const ear = add(me.pos, [0, 1.6, 0]), fwd = dirOf(me.look, me.pitch || 0);
  for (const m of monsters()) if (!MW.met.has(m.id) && (me.lastMon == m.id || alive(m) && monShown(m) && dist2(m.pos, me.pos) < 20 && auSees(ear, fwd, m))) MW.met.add(m.id);
}
/* the pause screen and the results: one line each */
function mwLine(id, after) {
  let E = $(id);
  if (!E && after) { E = el('p', 'mwho'); E.id = id; after.after(E) }
  return E;
}
function mwTick() {
  if (MW.hold) return;   // (the screenshot checks hold the card as it is)
  const inNight = typeof G != 'undefined' && G.setup && G.ents && (G.phase == 'cut' || G.phase == 'play') && !G.winner;
  if (inNight) {
    if (G.setup.mid != MW.mid) MW.met.clear();
    if (monVeil()) mwMeet();
    const L = mwNight(), all = MW.all = mwNight(1);   /* (all: for the results) */
    MW.last = L;
    /* a new night: the card during the sunset; joined mid-night: the card for a few seconds once you are in */
    if (G.setup.mid != MW.mid) { MW.mid = G.setup.mid; MW.card = G.phase == 'cut' ? 1 : 2; MW.cardAt = performance.now() }
    const k = JSON.stringify(L) + mwGame();
    if (k != MW.ck) { MW.ck = k; mwCardFill(L) }
    let show = false;
    if (MW.card == 1) show = G.phase == 'cut' && G.ct > 3 && G.ct < 10.2;
    else if (MW.card == 2) show = !paused && performance.now() - MW.cardAt > 900 && performance.now() - MW.cardAt < 7500;
    if (MW.card == 1 && G.phase == 'play') MW.card = 0;
    if (MW.card == 2 && performance.now() - MW.cardAt > 7500) MW.card = 0;
    mwCard(show && $('how').hidden && $('pause').hidden);
  } else { mwCard(false); if (typeof G != 'undefined' && G.phase == 'menu') { MW.mid = ''; MW.card = 0 } }
  /* the pause screen */
  if (!$('pause').hidden) { const E = mwLine('pwho', $('pinfo')); if (E) { E.hidden = !MW.last; if (MW.last) mwWrite(E, MW.last) } }
  /* the results: who played the monster in the night that just ended */
  if (!$('end').hidden) { const E = mwLine('ewho', $('es')); if (E) { E.hidden = !MW.all; if (MW.all) mwWrite(E, MW.all) } }
}
setInterval(mwTick, 200);
