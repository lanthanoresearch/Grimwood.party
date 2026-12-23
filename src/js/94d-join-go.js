/* ===== On the way into a game =====
   Whoever picks a game (the open list, the public game, a friend, an invite, a link) goes straight in: a plain screen
   with the game's name and how it is going (#pGo). The code screen (#pJoin) is only for a game that needs its code: a
   friend's private game nobody asked you into, or a link that came without one.
   The line of words (#jn, joinMsg in 94-play-flow) is one element: it moves to whichever of the two screens shows. */
const GOV = {from: 'choose', been: new Set()};
/* title: only when the game itself is not known yet (LB.peek) */
function goView(title) {
  if ($('play').hidden) openPlay();
  if (pView != 'go') GOV.from = pView == 'open' ? 'open' : 'choose';
  GOV.title = title || '';
  if (pView != 'go') playView('go');
  goHead();
}
/* what is known about it: from the list, or the friend whose game it is */
function goHead(bad) {
  const c = LB.joining, r = c && LB.peek && LB.peek.code == c ? LB.peek.meta : null, f = c && typeof FR != 'undefined' ? FR.fr.find(f => f.code == c) || FR.inv.find(i => i.code == c) : null;
  $('goT').textContent = GOV.title || r && gameTitle(r) || f && (f.g && (cleanTitle(f.g.name) || f.g.host) ? gameTitle(f.g) : (cleanName(f.name) || 'A friend') + "'s game") || (bad ? 'No game' : 'Joining');
  $('goM').textContent = r ? [r.pub ? '' : hostTxt(r), gameMeta(r)].filter(Boolean).join(' · ') : '';
}
{ const v0 = playView; playView = v => {
  const j = $('jn');
  if (v == 'go') { if (j.parentNode != $('goJn')) $('goJn').append(j); joinMsg('') } else if (v == 'join' && j.parentNode != $('pJoin')) $('bJoin').before(j);
  v0(v);
} }
/* on this screen the words are about a game that was picked, not about a code that was typed */
{ const m0 = joinMsg; joinMsg = (t, kind, meta) => {
  if (pView != 'go') { m0(t, kind, meta); return }
  m0(t == WHY.none ? 'That game is not there any more.' : t, kind);
  goHead(kind == 'bad');
} }
function goBack() { clearTimeout(pubFind.t); pubFind.at = 0; joinStop(); if (LB.pubGo) { LB.pubGo = 0; lobbyLeave() } playView(GOV.from) }
$('bGoB').onclick = goBack;
$('bGoL').onclick = () => { goBack(); playView('open') };
/* Back (98-back) on the code screen or on the way in: as their own Back buttons */
{ const b0 = $('bPB').onclick; $('bPB').onclick = () => { if (pView == 'go') goBack(); else { if (pView == 'join') joinStop(); b0() } } }

/* a friend's game that is not open to everyone needs its code, unless they asked us in or we were in it already */
function needsCode(code) {
  if (GOV.been.has(code) || FR.inv.some(i => i.code == code)) return false;
  const f = FR.fr.find(f => f.code == code);
  return !!(f && f.g && !f.g.open);
}
setInterval(() => { if (LB.in && LB.code && !LB.solo) GOV.been.add(LB.code) }, 1000);
/* the code screen for one game: whose it is, and an empty line for its code */
function codeView(code, who) {
  const f = FR.fr.find(f => f.code == code), n = cleanName(who || f && f.name) || 'A friend';
  playView('join'); $('codeIn').value = '';
  joinMsg(n + "'s game needs its code.");
}
/* a link that says join but carries no code that can be one */
{
  const q = (() => { try { return new URLSearchParams(location.search).get('join') } catch (e) { return null } })();
  if (q != null && !JOIN_LINK) {
    const t0 = Date.now(), iv = setInterval(() => {
      if (!$('load').hidden || $('menu').hidden || G.phase != 'menu') { if (Date.now() - t0 > 120e3) clearInterval(iv); return }
      if (NET_SERVER && Net.kind != 'online' && Date.now() - t0 < 60e3) return;   // (a slow phone or link: loading alone can take 12 s)
      clearInterval(iv);
      try { const u = new URL(location.href); u.searchParams.delete('join'); u.searchParams.delete('n'); history.replaceState(history.state, '', u.pathname + u.search + u.hash) } catch (e) {}
      openPlay(); if (netOK()) playView('join');
    }, 250);
  }
}

/* ---------- the open list: friends' private games at the end, with a lock (they need the code) ---------- */
{ const o0 = openList; openList = rooms => {
  o0(rooms);
  if (Net.kind != 'online' || !rooms) return;
  const shown = new Set(rooms.map(r => r.code));
  for (const f of FR.fr) {
    if (!joinable(f) || shown.has(f.code) || f.code == myGameCode() || f.g && f.g.open) continue;
    const b = el('button', 'og lock'), a = el('div', 'ogn'), m = el('div', 'ogm'); b.setAttribute('role', 'listitem'); b.dataset.code = 'f' + f.id; b.style.animation = 'none';
    a.append(el('b', null, f.g && (cleanTitle(f.g.name) || f.g.host) ? gameTitle(f.g) : cleanName(f.name) + "'s game"), el('span', null, 'Your friend ' + cleanName(f.name) + ' is in it'));
    const i = el('i', 'full'); i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>'; i.append(needsCode(f.code) ? 'Code' : 'Join');
    m.append(i); b.append(a, m); b.onclick = () => frJoin(f.code, f.name);
    $('olist').append(b); $('oEmpty').hidden = true;
  }
} }
