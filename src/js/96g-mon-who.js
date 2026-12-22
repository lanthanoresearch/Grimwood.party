/* ===== Who plays the monster tonight (owner msg 94) =====
   Everyone in a game is told who plays each monster: "The monster tonight: Mara (your friend)", "The monster tonight:
   a stranger, Kestrel", "The monster tonight is played by the game (AI)"; with two monsters both are named.
   - The lobby roster says it as soon as it is decided (the host, picked people or the AI; Random is drawn when the
     night starts): mwLobbyLine(), called once at the end of lobbyUI (94-play-flow).
   - The sunset: a title card while the sun goes down. Someone who joins mid-night gets the same card.
   - The pause screen and the results say it too.
   Every entity with e.mon counts as a monster (any kind). Friends come from the friends list (95-friends). */
const MW = {mid: '', card: 0, cardAt: 0, last: null, pk: '', ek: ''};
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
const mwNight = () => G.ents ? G.ents.filter(e => e.mon).map(mwEnt) : [];
/* the lobby: null while it is still to be drawn (Random), else who it will be */
function mwLobby() {
  const c = LB.host ? SET : LB.cfg || {}, nm = clamp(+c.mon || 1, 1, typeof MON_MAX != 'undefined' ? MON_MAX : 2);
  if (LB.solo) { const w = SET.soloWho; return w == 'me' ? [{k: 'you', n: myName()}] : w == 'ai' ? Array.from({length: nm}, () => ({k: 'ai'})) : null }
  const who = c.who || 'rand';
  if (who == 'rand') return null;
  const L = who == 'ai' ? [] : LB.players.filter(p => monWill(p)).map(mwPlayer);
  if (who == 'pick' && !L.length) return 'pick';
  /* the places left go to the AI, as castNight does, while there is room in the night */
  const cap = clamp(+(c.max || c.ppl) || 8, 2, GAME_MAX);
  const ai = who == 'ai' ? nm : max(0, min(nm - L.length, cap - LB.players.length));
  for (let i = 0; i < ai; i++) L.push({k: 'ai'});
  return L;
}
/* the sentence, as parts: ['', text] plain, ['b', name] a name, ['i', note] a quiet note. Its text is the sentence. */
function mwParts(L) {
  const two = Array.isArray(L) && L.length > 1;
  if (L == 'pick') return [['', 'The host picks who is the monster.']];
  if (!L || !L.length) return [['', two || (LB.host ? SET : LB.cfg || {}).mon > 1 ? 'The monsters tonight are drawn at random when the night starts.' : 'The monster tonight is drawn at random when the night starts.']];
  if (L.every(x => x.k == 'ai')) return [['', two ? 'The monsters tonight are both played by the game ' : 'The monster tonight is played by the game '], ['b', '(AI)'], ['', '.']];
  if (!two && L[0].k == 'you') return [['', 'You are the monster tonight.']];
  const P = [['', two ? 'The monsters tonight: ' : 'The monster tonight: ']];
  L.forEach((x, i) => {
    if (i) P.push(['', ' and ']);
    if (x.k == 'you') P.push(['b', 'you']);
    else if (x.k == 'friend') P.push(['b', x.n], ['i', x.away ? ' (your friend, away)' : ' (your friend)']);
    else if (x.k == 'stranger') P.push(['i', 'a stranger, '], ['b', x.n], ...(x.away ? [['i', ' (away)']] : []));
    else P.push(['', 'the game '], ['b', '(AI)']);
  });
  return P;
}
const mwText = L => mwParts(L).map(p => p[1]).join('');
/* write the sentence into an element (only when it changed) */
function mwWrite(E, L) {
  const P = mwParts(L), k = JSON.stringify(P);
  if (E.dataset.k == k) return; E.dataset.k = k; E.textContent = '';
  for (const [t, x] of P) E.append(t ? el(t, null, x) : document.createTextNode(x));
}

/* ---------- the lobby roster: one line under the people ---------- */
function mwLobbyLine() {
  let E = $('lwho');
  if (!E) { const ul = $('plist'); if (!ul) return; E = el('p', 'mwho'); E.id = 'lwho'; E.setAttribute('aria-live', 'polite'); ul.after(E) }
  /* alone with AI the setup row already says what you play */
  E.hidden = !!LB.solo;
  if (!LB.solo) mwWrite(E, mwLobby());
}

/* ---------- the sunset card (and the same for someone who joins mid-night) ---------- */
{
  const C = el('div', 'mwc'); C.id = 'mwC'; C.hidden = true; C.setAttribute('role', 'status'); C.setAttribute('aria-live', 'polite');
  C.innerHTML = '<p class="mwe" id="mwCE"></p><div class="mwn" id="mwCN"></div>';
  document.body.append(C);
}
/* the card: the eyebrow, then each monster's name big with who they are to you underneath */
function mwCardFill(L) {
  const two = L.length > 1, N = $('mwCN');
  $('mwCE').textContent = L.length == 1 && L[0].k == 'you' ? 'Tonight' : two ? 'The monsters tonight' : 'The monster tonight';
  N.textContent = '';
  L.forEach((x, i) => {
    if (i) N.append(el('span', 'mwand', 'and'));
    const d = el('div', 'mwp ' + x.k);
    d.append(el('b', null, x.k == 'you' ? two ? 'You' : 'You are the monster' : x.k == 'ai' ? 'The game' : x.n),
      el('small', null, x.k == 'you' ? two ? 'the monster' : 'hunt them down before dawn' : (x.k == 'friend' ? 'your friend' : x.k == 'stranger' ? 'a stranger' : 'played by the game (AI)') + (x.away ? ', away' : '')));
    N.append(d);
  });
  $('mwC').setAttribute('aria-label', mwText(L));
}
function mwCard(on) {
  const C = $('mwC'); if (!C) return;
  if (on && C.hidden) { C.hidden = false; C.classList.remove('on'); requestAnimationFrame(() => requestAnimationFrame(() => C.classList.add('on'))) }
  else if (!on && !C.hidden && C.classList.contains('on')) { C.classList.remove('on'); clearTimeout(mwCard.t); mwCard.t = setTimeout(() => { if (!C.classList.contains('on')) C.hidden = true }, 900) }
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
    const L = mwNight();
    if (L.length) MW.last = L;
    /* a new night: the card during the sunset; joined mid-night: the card for a few seconds once you are in */
    if (G.setup.mid != MW.mid) { MW.mid = G.setup.mid; MW.card = G.phase == 'cut' ? 1 : 2; MW.cardAt = performance.now() }
    const k = JSON.stringify(L);
    if (k != MW.ck) { MW.ck = k; if (L.length) mwCardFill(L) }
    let show = false;
    if (MW.card == 1) show = G.phase == 'cut' && G.ct > 3 && G.ct < 10.2;
    else if (MW.card == 2) show = !paused && performance.now() - MW.cardAt > 900 && performance.now() - MW.cardAt < 7500;
    if (MW.card == 1 && G.phase == 'play') MW.card = 0;
    if (MW.card == 2 && performance.now() - MW.cardAt > 7500) MW.card = 0;
    mwCard(show && L.length && $('how').hidden && $('pause').hidden);
  } else { mwCard(false); if (typeof G != 'undefined' && G.phase == 'menu') { MW.mid = ''; MW.card = 0 } }
  /* the pause screen */
  if (!$('pause').hidden) { const E = mwLine('pwho', $('pinfo')); if (E) { E.hidden = !MW.last; if (MW.last) mwWrite(E, MW.last) } }
  /* the results: who played the monster in the night that just ended */
  if (!$('end').hidden) { const E = mwLine('ewho', $('es')); if (E) { E.hidden = !MW.last; if (MW.last) mwWrite(E, MW.last) } }
}
setInterval(mwTick, 200);
