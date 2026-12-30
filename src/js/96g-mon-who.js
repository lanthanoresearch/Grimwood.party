/* ===== Who plays the monster tonight (owner msg 94) =====
   Everyone in a game is told who plays each monster, as a short label: "Monster: Mara", "Monster: AI"; with two
   monsters both are named.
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
/* tonight's monsters, from the night itself */
/* (which kind each is, 39b-monsters: only said when one of the others is among them; the Beast alone stays 'the monster') */
const mwNight = () => { const M = G.ents ? G.ents.filter(e => e.mon) : [], w = M.some(mtypeOf); return M.map(e => w ? {...mwEnt(e), mt: mtOf(e).n} : mwEnt(e)) };
/* the lobby: null while it is still to be drawn (Random), else who it will be */
function mwLobby() {
  const c = LB.host ? SET : LB.cfg || {}, nm = setMon(c);
  if (!nm) return [];   // no monster tonight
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
/* one short label, as parts: ['', text] plain, ['b', name] a name, ['i', note] a quiet note (owner msg 110: say what it
   is, never how it works): "Monster: Mara", "Monster: AI", "Monsters: you and Mara", "You are the monster" */
function mwParts(L) {
  const two = Array.isArray(L) && L.length > 1, one = !(two || !Array.isArray(L) && setMon(LB.host ? SET : LB.cfg || {}) > 1);
  const H = ['', one ? 'Monster: ' : 'Monsters: '];
  if (L == 'pick') return [H, ['b', LB.host ? 'nobody picked yet' : 'the host picks']];
  if (!L) return [H, ['b', 'random']];
  if (!L.length) return [['', 'No monster tonight']];
  if (L.some(x => x.mt)) {   // kinds: "Monster: the Pale One, played by Mara"
    if (!two && L[0].k == 'you') return [['', 'You are '], ['b', lowA(L[0].mt)]];
    if (L.every(x => x.k == 'ai')) return [H, ['b', mwKinds(L)]];
    const P = [H]; L.forEach((x, i) => { if (i) P.push(['', i == L.length - 1 ? ' and ' : ', ']); P.push(['b', x.k == 'you' ? 'you' : x.k == 'ai' ? 'AI' : x.n], ['i', ' (' + lowA(x.mt) + (x.away ? ', away' : '') + ')']) });
    return P;
  }
  if (L.every(x => x.k == 'ai')) return [H, ['b', 'AI']];
  if (!two && L[0].k == 'you') return [['', 'You are the monster']];
  const P = [H];
  /* the AI's are one word at the end, with how many they are ("Mara and 2 AI") */
  const na = L.filter(x => x.k == 'ai').length, S = [...L.filter(x => x.k != 'ai'), ...na ? [{k: 'ai'}] : []];
  S.forEach((x, i) => {
    if (i) P.push(['', i == S.length - 1 ? ' and ' : ', ']);
    P.push(['b', x.k == 'you' ? 'you' : x.k == 'ai' ? na > 1 ? na + ' AI' : 'AI' : x.n]);
    if (x.away) P.push(['i', ' (away)']);
  });
  return P;
}
const lowA = n => n[0].toLowerCase() + n.slice(1);
/* the AI's kinds: 'the Pale One', 'the Beast and the Pale One', 'two Pale Ones' */
function mwKinds(L) {
  const S = MTYPES.map(t => [t.n, L.filter(x => x.mt == t.n).length]).filter(s => s[1]);
  const W = S.map(([n, c]) => c > 1 ? ['two', 'three'][c - 2] + ' ' + n.slice(4) + 's' : lowA(n));
  return W.length > 2 ? W.slice(0, -1).join(', ') + ' and ' + W[W.length - 1] : W.join(' and ');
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
  if (!$('end').hidden) { const E = mwLine('ewho', $('es')); if (E) { E.hidden = !MW.last; if (MW.last) mwWrite(E, MW.last) } }
}
setInterval(mwTick, 200);
