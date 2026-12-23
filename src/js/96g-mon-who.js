/* ===== Who plays the monster tonight (owner msg 94) =====
   Everyone in a game is told who plays each monster, as a short label, with what it is and its symbol:
   "Beast: Mara", "Pale One: AI"; with two monsters both are named.
   - The lobby roster says it as soon as it is decided (the host, picked people or the AI; Random is drawn when the
     night starts): mwLobbyLine(), called once at the end of lobbyUI (94-play-flow).
   - The sunset: a card while the sun goes down: what the game is, big, and who the monster is under it (msg 110). Someone who joins mid-night gets the same card.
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
/* tonight's monsters, from the night itself: mt what each one is ('b', 'p'), or 'r' to the hunted when it was drawn (they find out) */
const mwKind = e => { const d = G.setup && G.setup.ents.find(d => d.id == e.id), me = G.me; return d && d.rk && !G.winner && (G.phase == 'cut' || G.phase == 'play') && !(me && me.mon) ? 'r' : MK_KEY[mtypeOf(e)] };
const mwNight = () => G.ents ? G.ents.filter(e => e.mon).map(e => ({...mwEnt(e), mt: mwKind(e), sk: e.skin || 0})) : [];
/* the lobby: who each one will be (k 'rand': drawn when the night starts, 'pick': the host is still picking) */
function mwLobby() {
  const V = mwView(), some = V.some(v => v.w == 'i');
  return V.map((v, i) => {
    const p = v.w == 'i' && LB.players.find(p => p.id == v.id);
    return {...(p ? mwPlayer(p) : {k: v.w == 'pick' ? some || i ? 'ai' : 'pick' : v.w == 'rand' ? 'rand' : 'ai'}), mt: v.mk, sk: i};
  });
}
/* one short label, as parts: ['', text] plain, ['b', name] a name, ['i', note] a quiet note, ['s', kind, which] a symbol (owner
   msg 110: say what it is, never how it works): "Beast: Mara", "Pale One: AI", "You are the Beast"; two of them: one after the other */
function mwParts(L) {
  L = Array.isArray(L) && L.length ? L : [{k: 'rand', mt: 'r'}];
  const nm = x => !x.mt || x.mt == 'r' ? 'Monster' : MK_NAME[x.mt], P = [];
  L.forEach((x, i) => {
    if (i) P.push(['', ', ']);
    P.push(['s', x.mt || 'r', x.sk || 0]);
    if (L.length < 2 && x.k == 'you') { P.push(['', 'You are the ' + (nm(x) == 'Monster' ? 'monster' : nm(x))]); return }
    P.push(['', nm(x) + ': '], ['b', x.k == 'you' ? 'you' : x.k == 'ai' ? 'AI' : x.k == 'rand' ? 'random' : x.k == 'pick' ? 'the host picks' : x.n]);
    if (x.away) P.push(['i', ' (away)']);
  });
  return P;
}
const mwText = L => mwParts(L).filter(p => p[0] != 's').map(p => p[1]).join('');
/* write the sentence into an element (only when it changed) */
function mwWrite(E, L) {
  const P = mwParts(L), k = JSON.stringify(P);
  if (E.dataset.k == k) return; E.dataset.k = k; E.textContent = '';
  for (const [t, x, n] of P) E.append(t == 's' ? monSym(x, n) : t ? el(t, null, x) : document.createTextNode(x));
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
  C.innerHTML = '<p class="mwt" id="mwCE"></p><p class="mws" id="mwCN"></p>';
  document.body.append(C);
}
/* what tonight's game is, in a few words: the big line of the card */
function mwGame() {
  const m = G.setup && typeof MODES != 'undefined' && typeof modeId == 'function' ? modeId() : 'classic';
  if (m != 'classic') return MODES[m].n;
  if (G.me && G.me.mon) return 'Hunt them all down';
  return G.inf ? 'Last one standing' : 'Survive until dawn';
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
    const k = JSON.stringify(L) + mwGame();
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
