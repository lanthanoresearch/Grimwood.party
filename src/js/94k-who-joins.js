/* ===== Semi games: who can join (owner messages 361, 362) =====
   A game is Public (listed, anyone), Semi (you choose who) or Private (only with the code), chosen once when it is made
   (askCreate, 94-play-flow). A Semi game asks who in one page: friends, then people played with lately. It works two ways,
   each with picks of its own: only the people picked, or everyone except the people picked. The page opens again from the
   lobby and the pause at any time.
   The lists are this device's own (store 'semi': {code, way, only, ex}, the game they are for, kept for the next one).
   Only the game's maker has them: they go to the server, which decides who gets in (server/doors.js), and to nobody else.
   Somebody is known here by their friend code; without an account by their device ('d...', the host knows it from the lobby). */
const SEMI = (() => { const s = store.get('semi', {}) || {}, L = a => (Array.isArray(a) ? a : []).filter(p => p && /^([A-Z0-9]{6}|d[\w-]{4,59})$/.test(p.k)).slice(0, 300).map(p => ({k: p.k, name: limitText(p.name, NAME_MAX)})); return {code: String(s.code || ''), way: s.way == 'ex' ? 'ex' : 'only', only: L(s.only), ex: L(s.ex)} })();
/* somebody with a tick beside them */
const SEMI_IC = '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.7-3.4 3-5.4 6-5.4s5.3 2 6 5.4"/><path class="e" d="M15.5 11.500l2.200 2.200 4-4.700"/>';
const semiSave = () => store.set('semi', SEMI);
const isSemi = c => !!c && c.vis == 'semi' && !c.pub;
/* what a game is, in one word */
const lvlTxt = c => isSemi(c) ? 'Semi' : c && c.open ? 'Public' : 'Private';
/* are these lists for the game I host? (not when I took it over from somebody: its lists stay on the server) */
const semiMine = () => LB.host && !LB.solo && isSemi(SET) && !!LB.code && SEMI.code == LB.code;
/* how the lists stand, in a few words */
const semiSay = (S = SEMI) => { const n = S[S.way].length, p = n + (n == 1 ? ' person' : ' people'); return S.way == 'only' ? n ? p + ' can join' : 'Nobody can join yet' : n ? 'Everyone except ' + p : 'Everyone can join' };
/* the same line on the lobby's and the pause's card: the others only hear that the host chooses */
const semiLine = () => semiMine() ? semiSay() : 'The host chooses who can join';
/* what the server gets. A game taken over has no lists here: after a restart of the server the people in it are the list */
function semiMsg() {
  if (semiMine()) return {way: SEMI.way, only: SEMI.only.map(p => p.k), ex: SEMI.ex.map(p => p.k)};
  return {way: 'only', only: LB.players.filter(p => p.id != Net.id).map(semiKey).filter(Boolean), ex: []};
}
const semiKey = p => p.fc || (/^d/.test(p.pid || '') ? p.pid.replace(/\+$/, '') : '');
/* the server asks once it has the game. From then on it knows of these lists, so every 'lob' carries them too: a server
   that has just started again has them with the game itself, before anybody comes back to it */
Net.on.semi = m => { if (m.from == 'server' && LB.host && m.code == LB.code) { semiMsg.on = 1; Net.send('semi', semiMsg()) } };
/* people I asked in are on the list (the server does the same) */
{ const i0 = frInvite; frInvite = f => {
  if (semiMine() && f && f.fc) { const n = SEMI.only.length + SEMI.ex.length; SEMI.ex = SEMI.ex.filter(p => p.k != f.fc); if (!SEMI.only.some(p => p.k == f.fc)) SEMI.only.push({k: f.fc, name: f.name}); if (n != SEMI.only.length + SEMI.ex.length) semiSave() }
  i0(f); if (!$('lobby').hidden) lobbyUI();
} }

/* everybody who can be picked, once each: the people here, friends, people played with lately (last played first), and
   whoever was picked before and is none of these */
function semiPeople(S) {
  const seen = new Set([ME.fc]), out = [], add = (g, k, name, ap, say) => { if (!k || seen.has(k)) return; seen.add(k); out.push({g, k, name: cleanName(name) || 'Someone', ap, say}) };
  const rec = recentList().sort((a, b) => b.at - a.at), when = k => { const r = rec.find(r => r.fc == k); return r ? 'Played ' + ago(Date.now() - r.at) : '' };
  if (semiMine()) for (const p of LB.players) if (p.id != Net.id) add('In this game', semiKey(p), p.name, p.ap, FR.fr.some(f => f.fc == p.fc) ? 'Friend' : '');
  for (const f of [...FR.fr].sort((a, b) => frLast(b) - frLast(a) || cleanName(a.name).localeCompare(cleanName(b.name)))) add('Friends', f.fc, f.name, f.ap, when(f.fc) || (f.st != 'off' ? 'Online' : ''));
  for (const r of rec) add('Played with lately', r.fc, r.name, r.ap, when(r.fc));
  for (const p of [...S.only, ...S.ex]) add('Picked before', p.k, p.name, null, '');
  return out;
}
/* make: for a game being made: what makes it. Without it the page changes the game that is there */
function semiPop(make) {
  const S = {way: SEMI.way, only: [...SEMI.only], ex: [...SEMI.ex]}, P = semiPeople(S), B = el('div', 'wj');
  const T = el('div', 'seg wjt'), say = el('p', 'wjs'), bar = el('div', 'wjb'), q = el('input'), all = el('button', 'sm', 'All friends'), L = el('div', 'wjl');
  T.setAttribute('role', 'group'); T.setAttribute('aria-label', 'Who can join'); say.setAttribute('role', 'status');
  for (const [v, t] of [['only', 'Only people I pick'], ['ex', 'Everyone except people I pick']]) { const b = el('button', null, t); b.type = 'button'; b.dataset.v = v; b.onclick = () => { S.way = v; draw() }; T.append(b) }
  q.type = 'text'; q.id = 'wjQ'; q.placeholder = 'Search'; q.setAttribute('aria-label', 'Search people'); q.autocomplete = 'off'; q.spellcheck = false; q.enterKeyHint = 'search'; q.maxLength = NAME_MAX; q.hidden = P.length < 9; q.oninput = () => draw();
  q.onkeydown = e => { if (e.key == 'Enter' && !e.isComposing) { e.preventDefault(); const b = L.querySelector('button:not([hidden])'); if (b) b.focus() } };
  const FF = P.filter(p => FR.fr.some(f => f.fc == p.k)), has = k => S[S.way].some(p => p.k == k);
  const put = (p, on) => { S[S.way] = S[S.way].filter(x => x.k != p.k); if (on) S[S.way].push({k: p.k, name: p.name}) };
  all.type = 'button'; all.onclick = () => { const on = !FF.every(p => has(p.k)); for (const p of FF) put(p, on); draw() };
  bar.append(q, all); bar.hidden = q.hidden && !FF.length; all.hidden = !FF.length;
  let g = '';
  for (const p of P) {
    if (p.g != g) { g = p.g; const h = el('h3', null, g); h.dataset.g = g; L.append(h) }
    const b = el('button', 'wjr'), t = el('span', 'wjn'); b.type = 'button'; b.dataset.key = p.k; t.append(el('b', null, p.name)); if (p.say) t.append(el('small', null, p.say));
    b.append(portEl(p.ap ? cleanAp(p.ap) : null, {}), t); b.insertAdjacentHTML('beforeend', '<i class="wjc"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="y" d="m5 12.500 4.500 4.500L19 7"/><path class="n" d="M7 7l10 10M17 7 7 17"/></svg></i>');
    b.onclick = () => { put(p, !has(p.k)); draw() }; p.b = b; L.append(b);
  }
  const none = el('p', 'wjz'); L.append(none);
  const draw = () => {
    for (const b of T.children) b.setAttribute('aria-pressed', b.dataset.v == S.way ? 'true' : 'false');
    const f = q.value.trim().toLowerCase(), shown = new Set(); let n = 0;
    for (const p of P) { const on = has(p.k), v = !f || p.name.toLowerCase().includes(f); p.b.hidden = !v; if (v) { shown.add(p.g); n++ } p.b.setAttribute('aria-pressed', on ? 'true' : 'false'); p.b.setAttribute('aria-label', p.name + (S.way == 'only' ? on ? ', can join' : ', cannot join' : on ? ', cannot join' : ', can join')) }
    for (const h of L.querySelectorAll('h3')) h.hidden = !shown.has(h.dataset.g);
    L.classList.toggle('ex', S.way == 'ex'); all.setAttribute('aria-pressed', FF.length && FF.every(p => has(p.k)) ? 'true' : 'false');
    none.hidden = n > 0; none.textContent = P.length ? 'Nobody by that name.' : 'Friends and people you have played with show here.';
    say.textContent = semiSay(S) + '.' + (S.way == 'only' && !S.only.length ? ' You can add people later.' : ''); say.classList.toggle('low', S.way == 'only' && !S.only.length);
    pageEdge(L);
  };
  L.addEventListener('scroll', () => pageEdge(L), {passive: true}); setTimeout(() => pageEdge(L), 60);
  B.append(T, say, bar, L); draw();
  const done = () => {
    const was = {way: SEMI.way, only: SEMI.only, ex: SEMI.ex}, may = (S, k) => S.way == 'only' ? S.only.some(p => p.k == k) : !S.ex.some(p => p.k == k);
    Object.assign(SEMI, {way: S.way, only: S.only, ex: S.ex}); semiSave();
    if (make) { make(); return }
    if (!semiMine()) return;   // (the game closed, or went to somebody else, meanwhile)
    /* let in again after a Remove: only people this change lets in */
    const un = P.map(p => p.k).filter(k => may(S, k) && (!may(was, k) || S.way == 'only' && !was.only.some(p => p.k == k)));
    if (LB.kicked) for (const k of un) { const f = FR.fr.find(f => f.fc == k); if (f) LB.kicked.delete('a' + f.id); LB.kicked.delete(k) }
    Net.send('semi', {...semiMsg(), un}); lobbyUI(); if (!$('pause').hidden) pauseCode();
    semiOut(inGamePeople().filter(p => { const k = semiKey(p); return !p.left && k && may(was, k) && !may(S, k) }));
    return DLG.on && DLG.on.o.cls != 'wjd' ? false : undefined;   // (a question took its place)
  };
  const back = () => { Object.assign(SEMI, {way: S.way, only: S.only, ex: S.ex}); semiSave(); askCreate(1) };   // (what was picked is still picked when they come here again)
  dlgOpen({title: 'Who can join?', body: B, cls: 'wjd', buttons: [[make ? 'Back' : 'Cancel', 'txt', make ? () => { back(); return false } : null], [make ? 'Create game' : 'Done', 'big', done]], back: make ? () => { back(); return true } : undefined, focus: DEV == 'touch' ? undefined : T.querySelector('[aria-pressed=true]')});
}
/* people taken off the list while they are in the game: once, for all of them, whether they leave now */
function semiOut(L) {
  if (!L.length) return;
  const n = L.map(p => cleanName(p.name) || 'Someone'), who = n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0], one = n.length == 1;
  dlgOpen({title: who + (one ? ' is' : ' are') + ' in this game', text: 'Should they leave now? They cannot come back in either way.', cls: 'ask', focus: 0, buttons: [['Let them stay', 'txt'], [one ? 'They leave' : 'They all leave', 'big', () => {
    for (const p of L) { const e = p.eid != null && G.ents ? G.ents.find(e => e.id == p.eid) : null, l = LB.players.find(q => q.id == p.sid); kickDo(e && lvNight() ? {id: e.own || e.ex || p.sid || '', eid: e.id, name: p.name, pid: Object.keys(G.pids || {}).find(k => k[0] != '-' && G.pids[k] == e.id)} : {id: p.sid, name: p.name, pid: l && l.pid}) }
  }]]});
}

/* ---------- where it opens: the card with the game's link, in the lobby and in the pause ---------- */
for (const [box, id] of [['bShareG', 'bWho'], ['pcShare', 'pcWho']]) {
  const b = el('button', 'sm ico'); b.id = id; b.type = 'button'; b.hidden = true; b.setAttribute('aria-haspopup', 'dialog');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.7-3.4 3-5.4 6-5.4s5.3 2 6 5.4M15.5 11.500l2 2 4-4.500"/></svg><span>Who can join</span>'; b.setAttribute('aria-label', 'Who can join'); b.onclick = () => { if (semiMine()) semiPop() }; $(box).before(b);
}
WHY.shut = 'You cannot join this game.';
