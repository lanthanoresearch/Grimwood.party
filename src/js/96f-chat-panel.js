/* ===== The chat panel, the voice controls and the safety tools (owner msg 87) =====
   - A panel at the side (the whole screen on a phone held upright) with three tabs: This game (game chat),
     Friends (end-to-end encrypted conversations, 96c) and Voice (your microphone, masking, and everyone in the
     game: volume, mute voice, mute chat, block, report).
   - A Chat button in the lobby, on the results and on the pause screen (with what is unread); on a phone also a
     small one during a night. On a keyboard, Enter during a night says a quick line (96b).
   - A mic button (hold to talk; with an open mic, tap to mute yourself) on phones and in the menus of a game.
   - Who is talking: their names at the left while their voice reaches you (nothing about people you cannot hear).
   - Settings > Voice and chat: everything, organised: text chat, voice, masking, a voice test. (The age answer is under Account, 96a-age.) */
Object.assign(IC, {
  chat: '<path d="M7.2 3.5 4.6 4.2c-1 .3-1.6 1.2-1.5 2.2.4 6.6 7.9 14.1 14.5 14.5 1 .1 1.9-.5 2.2-1.5l.7-2.6c.2-.7-.2-1.4-.9-1.7l-2.7-1.1c-.5-.2-1.1-.1-1.5.3l-1.2 1.2a12 12 0 0 1-4.6-4.6l1.2-1.2c.4-.4.5-1 .3-1.5L9.8 4.4c-.3-.7-1-1-1.7-.7z"/>',
  msg: '<path d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17h-1A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5z"/>',   // (words you write to people; the handset above is the phone of a night)
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  micx: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7M4 4l16 16"/>',
  spk: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  spkx: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  flag: '<path d="M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  send: '<path d="M4 12 20 4l-5 16-3.5-6.5z"/><path d="m11.5 13.5 8.5-9.5"/>',
  hush: '<path d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17h-1A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M3 3l18 18"/>'});
NC_ICON.msg = 'msg';
const CHP = {tab: 'game', thread: null, draft: {}, err: '', ferr: ''};
const chpOpen = (tab, id, open) => {
  if (open) { chpShow(tab, id); return true }
  const p = $('chP'); if (!p || p.hidden) return false;
  if (!tab) return true;
  return CHP.tab == (tab == 'dm' ? 'friends' : tab) && (tab != 'dm' || CHP.thread == id);
};
/* ---------- the elements ---------- */
{
  const mk = (tag, id, cls, html) => { const e = el(tag, cls); e.id = id; if (html) e.innerHTML = html; document.body.append(e); return e };
  /* in the menus of a game the Chat and mic buttons sit in the screen itself (at the right of the header in the lobby, under the
     game code on the pause screen, with the buttons on the results), never over its controls */
  const D = mk('div', 'chDock', 'chdock'); D.hidden = true;
  const B = el('button', 'sm ico chopen'); B.id = 'chB'; B.innerHTML = svg('chat') + '<span>Chat</span><i class="badge" id="chBn" hidden></i>'; B.setAttribute('aria-label', 'Chat');
  B.onclick = () => chpShow(chatRoom() ? 'game' : 'friends');
  const M = el('button', 'sm ico vm'); M.id = 'vM'; M.innerHTML = svg('mic') + '<span>Hold to talk</span>'; M.hidden = true;
  D.append(B, M);
  const T = mk('button', 'chT', 'ic cht', svg('chat') + '<kbd id="chTk" hidden></kbd><i class="badge" id="chTn" hidden></i>'); T.hidden = true; T.setAttribute('aria-label', 'Chat');
  T.onclick = () => { if (chatNight() && typeof phOpen == 'function') { if (PH.st == 'type' || PH.st == 'up') phClose(); else phOpen('type') } else chpShow('game') };
  const V = mk('button', 'vB', 'vb', svg('mic') + '<span id="vBt">Hold to talk</span>'); V.hidden = true; V.setAttribute('aria-label', 'Hold to talk');
  let held = null;   // the pointer or the key that holds one of them
  for (const X of [V, M]) {
    X._hold = [vPttDown, vPttUp];   // held with the controller's A (97b)
    X.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); X.setPointerCapture && X.setPointerCapture(e.pointerId); held = e.pointerId; vPttDown() });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) X.addEventListener(ev, e => { e.stopPropagation(); vPttUp() });
    X.addEventListener('contextmenu', e => e.preventDefault());
    /* keys: Space or Enter held on the focused button talks too */
    X.addEventListener('keydown', e => { if ((e.code == 'Space' || e.code == 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); held = e.code; vPttDown() } });
    X.addEventListener('keyup', e => { if (e.code == 'Space' || e.code == 'Enter') { e.preventDefault(); vPttUp() } });
  }
  /* the button can go away while it is held (the game cut off for a moment, the night starting): letting go counts wherever it happens */
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerId === held) { held = null; vPttUp() } }, true);
  addEventListener('keyup', e => { if (e.code === held) { held = null; vPttUp() } }, true);
  mk('div', 'vT', 'vt').setAttribute('aria-live', 'off');
  const K = mk('div', 'vTip', 'vtip'); K.hidden = true; K.setAttribute('role', 'alert'); K.onclick = () => vTipOff();
  const P = mk('aside', 'chP', 'chp'); P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Chat');
  P.innerHTML = '<header class="chph"><button class="back" id="chPK" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg><span>Back</span></button><div class="chpw" id="chPW"></div><nav class="chpt" id="chPT" role="tablist" aria-label="Chat"></nav><button class="ic chpx" id="chPX" aria-label="Close the chat">' + svg('x') + '</button></header><div class="chpb" id="chPB"></div>';
  $('chPX').onclick = () => chpClose(); $('chPK').onclick = () => chpBack();
  /* over the main menu, Friends or the results it is a pop-up: a tap beside it puts it away. In a lobby and on the pause
     screen the rest stays in use */
  addEventListener('pointerdown', e => { if (P.hidden || !P.classList.contains('over') || DLG.on || P.contains(e.target) || e.target.closest('#nc,#osk,#toast')) return; e.preventDefault(); e.stopImmediatePropagation(); chpClose.at = performance.now();
    const i = P.querySelector('input.chin'); if (i && i.value.trim()) i.blur(); else chpClose() }, true);   // (words not sent yet are kept: the tap only puts the keyboard away)
  addEventListener('click', e => { if (chpClose.at && performance.now() - chpClose.at < 500 && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); chpClose.at = 0 } }, true);   // (that tap presses nothing under it)
  /* a phone's keyboard, or the controller's: the panel keeps to what is left of the screen, the newest line in sight */
  const fit = () => { if (P.hidden) return; const [a, b] = seenY(), k = innerHeight - b, s = a + '|' + b + '|' + k; if (P.dataset.fit == s) return; P.dataset.fit = s;
    P.style.setProperty('--kt', round(a) + 'px'); P.style.setProperty('--kb', round(k) + 'px'); P.classList.toggle('kbup', k > 90 || kbUp(b - a)); P.classList.toggle('low', b - a < 260); const l = P.querySelector('.chlog'); if (l) l.scrollTop = l.scrollHeight };
  if (window.visualViewport) for (const v of ['resize', 'scroll']) visualViewport.addEventListener(v, fit);
  setInterval(fit, 200); chpShow.fit = fit;
}
function chpShow(tab, id) {
  if (ageMinor()) return;   // no chat of any kind under 18 (80b-age); blocking and reporting are in a player's profile (95b)
  /* a monster has no chat and no phone in a night (owner msg 94) */
  if (chatMon()) { toast('Monsters do not talk. Your roar is your only voice tonight.', 3); return }
  audioInit && audioInit();
  const p = $('chP');
  CHP.tab = tab == 'dm' ? 'friends' : tab || CHP.tab; CHP.thread = tab == 'dm' ? id : tab == 'friends' ? null : CHP.thread;
  p.classList.toggle('over', $('lobby').hidden && $('pause').hidden || !$('fr').hidden); p.dataset.fit = '';
  p.hidden = false; chpShow.fit(); freePtr(); chatQuick(false);
  if (CHP.tab == 'game') CHAT.unread = 0; CHP.last = CHP.thread; CHP.solo = tab == 'dm' && !$('fr').hidden; if (CHP.thread) { dmRead(CHP.thread); if (typeof ncDrop == 'function') ncDrop('dm' + CHP.thread) }
  const f = $('chF'); if (f) f.textContent = '';
  chpDraw(true); chatButtons();
}
function chpClose() { const p = $('chP'); if (p.hidden) return; p.hidden = true; CHP.draft = {}; CHP.err = ''; p.querySelectorAll('input.chin').forEach(i => i.value = '')/* closed is finished: it opens empty */; chatButtons(); const b = $('chB'); if (DEV != 'touch') { if (!$('fr').hidden) { const id = CHP.last, x = id && $('fr').querySelector('[data-k="c' + id + '"],[data-k="m' + id + '"],[data-k=msg]'); x && x.focus({preventScroll: true}) } else if (!$('chDock').hidden) b.focus({preventScroll: true}) } }
/* one step back: from a conversation to the list of them, unless it was opened from the Friends page: then back there */
function chpBack() { if (CHP.tab == 'friends' && CHP.thread && !CHP.solo) { const id = CHP.thread; CHP.thread = null; chpDraw(true); const r = DEV != 'touch' && $('chPB').querySelector('[data-k="f' + id + '"]'); r && r.focus({preventScroll: true}) } else chpClose() }
addEventListener('keydown', e => { if (e.code == 'Escape' && !$('chP').hidden && !DLG.on) { e.preventDefault(); e.stopImmediatePropagation(); chpBack() } }, true);

/* ---------- drawing the panel ---------- */
function chpTabs() {
  const T = $('chPT'), at = [...T.children].indexOf(document.activeElement); T.textContent = '';
  const n = {game: CHAT.unread, friends: dmUnreadN(), voice: 0};
  /* out of a game there is only Friends (and the game tab while its last lines are still there) */
  const tabs = chatRoom() || CHAT.L.length ? [['game', 'This game', 'msg'], ['friends', 'Friends', 'friends'], ['voice', 'Voice', 'mic']] : [['friends', 'Friends', 'friends']];
  if (!tabs.some(t => t[0] == CHP.tab)) { CHP.tab = 'friends' }
  /* one header: a conversation has Back and who it is with; else the tabs, or with nothing to pick between, the title */
  const th = CHP.tab == 'friends' && CHP.thread, W = $('chPW'); W.textContent = '';
  $('chPK').hidden = !th; $('chPX').hidden = !!th && !!CHP.solo;/* (opened from Friends: Back goes there, and an X would do the same) */ T.hidden = !!th || tabs.length == 1; W.hidden = !T.hidden;
  if (th) chpWho(W, CHP.thread); else if (tabs.length == 1) W.append(el('h2', null, 'Messages'));
  if (T.hidden) return;
  for (const [v, t, ic] of tabs) {
    const b = el('button'); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', CHP.tab == v); b.innerHTML = svg(ic); b.append(el('span', null, t));
    if (n[v]) { const i = el('i', 'badge', String(n[v])); b.append(i) }
    b.onclick = () => { if (CHP.tab == v && !(v == 'friends' && CHP.thread)) return; CHP.tab = v; CHP.thread = null; if (v == 'game') CHAT.unread = 0; chpDraw(true); chatButtons() };
    T.append(b);
  }
  if (at >= 0 && T.children[at]) T.children[at].focus({preventScroll: true});   // (a line that comes in takes the focus from nobody)
}
function chpDraw(focus) {
  const B = $('chPB'); if (!B || $('chP').hidden) return;
  chpTabs();
  const a = document.activeElement, keep = a && B.contains(a) ? a.dataset.k : null, sel = a && a.selectionStart;
  const inp = B.querySelector('input.chin'), th = CHP.tab == 'friends' && CHP.thread, was = B.querySelector('.chlog');
  /* a line came in or went out: only the lines are drawn anew. The box you write in is not touched: taken off the page and put
     back, it drops a phone's keyboard, half a word still being put together, and the controller's keys (97c) */
  if (!focus && was && inp && inp.dataset.k == (th ? 'd' + th : CHP.tab == 'game' ? 'g' : '') && !(th ? dmWhy(frById(th)) : chatWhy())) {
    const low = was.scrollHeight - was.scrollTop - was.clientHeight < 60, top = was.scrollTop, n = th ? chpThreadLog(th) : chpGameLog(), mine = n.lastElementChild && n.lastElementChild.classList.contains('me') && n.dataset.n != was.dataset.n;
    was.replaceWith(n); n.scrollTop = low || mine ? n.scrollHeight : top;   // (reading further up: it stays where you read)
    if (keep && keep != inp.dataset.k) { const t = n.querySelector('[data-k="' + keep + '"]'); if (t || DEV != 'touch') (t || inp).focus({preventScroll: true}) }
    chpNet(); return;
  }
  /* keep what is being typed and the focus through a redraw */
  if (inp) CHP.draft[inp.dataset.k] = inp.value;
  B.textContent = ''; B.dataset.tab = CHP.tab;
  if (CHP.tab == 'game') chpGame(B);
  else if (CHP.tab == 'friends') { if (CHP.thread) chpThread(B, CHP.thread); else chpFriends(B) }
  else chpVoice(B);
  const log = B.querySelector('.chlog'); if (log) log.scrollTop = log.scrollHeight;
  const k = keep || (focus && DEV != 'touch' ? (B.querySelector('input.chin') ? B.querySelector('input.chin').dataset.k : null) : null);
  if (k) { const t = B.querySelector('[data-k="' + k + '"]'); if (t) { t.focus({preventScroll: true}); if (sel != null && t.setSelectionRange && t.value) try { t.setSelectionRange(sel, sel) } catch (e) {} } }
}
/* with no connection: said over the box, where what you write waits for it */
function chpNet() { const n = $('chPB').querySelector('.chnet'); if (n) n.hidden = Net.kind == 'online' }
const chTime = at => new Date(at).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});
/* empties a box that was just sent; a phone's keyboard that was still at a word can put it back a moment later */
function boxEmpty(i) {
  const x = i.value, half = i._ime; i.value = ''; i._back = 0;   // (half: a word was still being put together: only that word may come back)
  if (x) for (const t of [0, 60, 200]) setTimeout(() => { if (i.value && !i._back && (i.value === x || half && x.endsWith(i.value))) { i.value = ''; i.dispatchEvent(new Event('input', {bubbles: true})) } }, t);
}
for (const t of ['compositionstart', 'compositionend']) addEventListener(t, e => { e.target._ime = t == 'compositionstart' }, true);
/* pressing Send leaves the box as it is: a phone's keyboard stays up, and nothing moves under the finger */
const keepBox = b => { b.addEventListener('mousedown', e => e.preventDefault()); return b };
/* a small button under a line that did not go */
function chpAgain(l, go) { const b = el('button', 'chagain', 'Try again'); b.type = 'button'; b.dataset.k = 'r' + l.n; b.onclick = go; keepBox(b); return b }
/* a line of text to type into, with a Send button */
function chpComposer(k, ph, max, send, onInput) {
  const f = el('form', 'chcomp'); f.setAttribute('autocomplete', 'off');
  const i = el('input', 'chin'); i.type = 'text'; i.maxLength = max; i.placeholder = ph; i.dataset.k = k; i.value = CHP.draft[k] || ''; i.setAttribute('aria-label', ph); i.setAttribute('enterkeyhint', 'send');
  const b = el('button', 'sm ico chsend'); b.type = 'submit'; b.innerHTML = svg('send'); b.setAttribute('aria-label', 'Send'); keepBox(b);
  const m = el('p', 'cherr'); m.setAttribute('role', 'status'); m.textContent = CHP.err && CHP.errK == k ? CHP.err : '';
  i.oninput = () => { CHP.draft[k] = i.value; if (m.textContent) { m.textContent = ''; CHP.err = '' } onInput && onInput() };
  i.addEventListener('keydown', e => e.stopPropagation());
  /* the box is empty the moment it is sent (owner message 291): the line that comes into the list draws the panel anew at once,
     and what stood in the box then was kept as not yet sent. Only what could not be sent comes back into it */
  f.onsubmit = async e => {
    e.preventDefault(); const x = i.value; boxEmpty(i); CHP.draft[k] = ''; CHP.err = m.textContent = '';
    const why = await send(x), now = () => $('chPB').querySelector('input.chin[data-k="' + k + '"]');
    if (why) { CHP.err = why; CHP.errK = k; const t = now(); if (t && !t.value) { t.value = CHP.draft[k] = x; t._back = 1/* (put back by us) */ } if (t === i) m.textContent = why; else chpDraw(); (now() || i).focus() }
    else { chpDraw(); const t = now(); if (t && DEV != 'touch') t.focus({preventScroll: true}) }
  };
  f.append(i, b);
  const w = el('div', 'chcw'), nt = el('p', 'chnet', 'No connection. What you write goes as soon as it is back.'); nt.hidden = Net.kind == 'online'; w.append(nt, f, m); return w;
}
function chpNote(text, btn) { const d = el('div', 'chnote'); d.append(el('p', null, text)); if (btn) d.append(btn); return d }
function chpGameLog() {
  const why = chatWhy(), log = el('div', 'chlog'); log.setAttribute('role', 'log'); log.dataset.n = CHAT.L.length ? CHAT.L[CHAT.L.length - 1].n : '';
  if (!CHAT.L.length) log.append(el('p', 'chempty', !chatRoom() ? 'Join a game with other people to chat with them.' : why ? '' : 'Nothing said yet. Say hello to the others in this game.'));
  let last = '';
  for (const l of CHAT.L) {
    if (l.sys) { log.append(el('p', 'chday', l.x)); last = ''; continue }
    chatName(l);
    const r = el('div', 'chm' + (l.me ? ' me' : '') + (l.st == 'err' ? ' bad' : l.st == 'send' ? ' wait' : ''));
    if (l.id != last) {
      const h = el('div', 'chmh');
      /* a name opens that person's menu (profile, block, report) */
      if (l.me) h.append(el('b', null, 'You')); else { const nb = frName(el('button', 'chwho', l.name), chatWho(l.id).fc || l.fc); nb.title = 'Profile, block or report: ' + l.name; nb.dataset.k = 'w' + l.n; nb.onclick = () => chpPerson(l.id); h.append(nb) } h.append(el('time', null, chTime(l.at))); r.append(h) }
    last = l.id;
    r.append(el('p', null, chatText(l)));
    if (l.st == 'err') { const e = el('small', null, l.err || 'Not sent.'); if (l.net) e.append(' ', chpAgain(l, () => chatRetry(l))); r.append(e) }
    else if (chatSlow(l)) r.append(el('small', 'dim', chatSlow(l)));
    else if (l.me && l.st == 'ok' && l.got === 0) r.append(el('small', 'dim', 'Nobody else here can read game chat right now.'));
    if (!l.me) r.oncontextmenu = e => { e.preventDefault(); chpPerson(l.id) };
    log.append(r);
  }
  return log;
}
function chpGame(B) {
  const why = chatWhy(), log = chpGameLog();
  B.append(log);
  if (why) {
    const btn = ageState() == 'a' && !vcs('chat') ? frBtn('Turn chat on', 'sm', () => { vcSet('chat', 1); chpDraw() }) : null;
    if (chatRoom()) B.append(chpNote(why, btn));
    return;
  } else {
    B.append(chpComposer('g', 'Say something to everyone here', CHAT_MAX, t => chatSend(t)));
  }
  B.append(el('p', 'chfine', 'Read by players 18 and over in this game, and gone when it ends. Tap a name to block or report.'));
}
const dmLast = id => { const T = dmThread(id); return T[T.length - 1] };
function chpFriends(B) {
  const L = el('div', 'chlist');
  const on = Net.kind == 'online' && ACCT.ready;
  if (!on) L.append(el('p', 'chempty', Net.kind == 'online' ? 'Signing in...' : 'Messages need the game server.'));
  const fr = [...FR.fr].sort((a, b) => (DM.unread[b.id] || 0) - (DM.unread[a.id] || 0) || ((dmLast(b.id) || {}).at || 0) - ((dmLast(a.id) || {}).at || 0) || (RANKF[a.st] ?? 3) - (RANKF[b.st] ?? 3));
  if (on && !fr.length) { const e = el('div', 'chempty'); e.append(el('p', null, 'No friends yet. Once somebody is your friend, you can write to them here.'), frBtn('Find players', 'sm', () => { chpClose(); frOpen('find') })); L.append(e) }
  for (const f of fr) {
    const last = dmLast(f.id), u = DM.unread[f.id] || 0;
    const r = el('button', 'chfr' + (u ? ' unread' : '')); r.dataset.k = 'f' + f.id;
    const av = portEl(f.ap, {w: 40, h: 40, frame: 'bust'}, 'av'); if (on) av.append(el('i', 'dot ' + (f.st || 'off')));   // (cut off from the server: nobody knows who is on)
    const t = el('div', 'chfrt'); t.append(frName(el('b', null, cleanName(f.name) || 'No name'), f.fc), el('span', null, last ? (last.me ? 'You: ' : '') + (last.me ? last.x : cleanText(last.x, 60)) : !on ? '' : f.st == 'off' ? rowTxt(f) : presTxt(f)));
    r.append(av, t); if (u) r.append(el('i', 'badge', String(u))); else if (last) r.append(el('time', null, chTime(last.at)));
    r.onclick = () => { CHP.thread = f.id; dmRead(f.id); chpDraw(true) };
    L.append(r);
  }
  B.append(L);
  const fine = el('p', 'chfine lk'); fine.innerHTML = svg('lock') + '<span>Only you and your friend can read your messages. They are kept on your devices.</span>'; B.append(fine);
}
/* who a conversation is with, in the panel's header */
function chpWho(W, id) {
  const f = frById(id), nm = el('div', 'chtht'), typing = DM.typing[id] && Date.now() - DM.typing[id] < 4000;
  if (f) { const av = portEl(f.ap, {w: 34, h: 34, frame: 'bust'}, 'av'); av.append(el('i', 'dot ' + (f.st || 'off'))); W.append(av) }
  nm.append(frName(el('b', null, f ? cleanName(f.name) || 'No name' : 'Not a friend any more'), f && f.fc), el('span', null, typing ? 'Typing...' : f ? presTxt(f) : ''));
  W.append(nm);
}
function chpThreadLog(id) {
  const T = dmThread(id);
  const log = el('div', 'chlog dm'); log.setAttribute('role', 'log'); log.dataset.n = T.length ? T[T.length - 1].n : '';
  if (!T.length) log.append(el('p', 'chempty', 'Say hello. Only the two of you can read what you write here.'));
  let day = '';
  for (const l of T) {
    const d = new Date(l.at).toDateString(); if (d != day) { day = d; log.append(el('p', 'chday', new Date(l.at).toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric'}))) }
    const r = el('div', 'chb' + (l.me ? ' me' : '') + (l.bad ? ' badm' : '') + (l.st == 'err' ? ' bad' : l.st == 'send' ? ' wait' : ''));
    r.append(el('p', null, l.me ? l.x : cleanText(l.x, DM_MAX)));
    r.append(el('time', null, chTime(l.at) + (l.me && (chatSlow(l) || dmWaits(l)) ? ' · ' + (chatSlow(l) || dmWaits(l)).toLowerCase() : '')));
    if (l.st == 'err') { const e = el('small', null, l.err || 'Not sent.'); if (l.net) e.append(' ', chpAgain(l, () => dmRetry(id, l))); r.append(e) }
    log.append(r);
  }
  return log;
}
function chpThread(B, id) {
  const f = frById(id);
  B.append(chpThreadLog(id));
  const why = dmWhy(f);
  if (why) B.append(chpNote(why)); else B.append(chpComposer('d' + id, 'Message ' + (cleanName(f.name) || 'your friend'), DM_MAX, t => dmSend(id, t), () => dmTypingSay(id)));
}
/* the Voice tab: your microphone, then everyone in this game */
function chpVoice(B) {
  const why = voiceWhy(), a = ageState();
  const me = el('section', 'chv');
  me.append(el('h3', 'frh', 'Your voice'));
  if (a != 'a') me.append(chpNote(why));
  else {
    const seg = (label, opts, val, on) => { const s = el('div', 'seg chseg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', label); for (const [v, t] of opts) { const b = el('button', null, t); b.setAttribute('aria-pressed', v === val); b.onclick = () => { on(v); chpDraw() }; s.append(b) } return s };
    const row = (label, c) => { const r = el('div', 'chvr'); r.append(el('span', null, label), c); return r };
    me.append(row('Voice chat', seg('Voice chat', [[1, 'On'], [0, 'Off']], vcs('voice') ? 1 : 0, v => vcSet('voice', v))));
    if (vcs('voice')) {
      me.append(row('Talk', seg('Talk', VMODES, vcs('mode'), v => { vModeSet(v); if (v == 'open' && VC.live) vMic() })));
      me.append(row('Your voice', seg('Your voice', [['off', 'No change'], ['m', 'Male'], ['f', 'Female']], vcs('mask'), v => vMaskSet(v))));
      const st = el('p', 'chvst');
      const tap = vcs('mode') == 'tap';
      st.textContent = VC.err ? VC.err + (VC.mic ? '' : ' You still hear the others.') : !VC.live ? why : vcs('mode') == 'open' ? VC.selfMute ? 'You are muted, and your microphone is off.' : VC.mic ? 'Open mic: you are heard when you speak.' : 'Open mic: allow the microphone to be heard.' : (DEV == 'touch' || !talkSet() ? (tap ? DEV == 'touch' ? 'Tap' : 'Press' : 'Hold') + ' the mic button' : talkHow(tap)) + ' to talk' + (tap ? ', and again to stop.' : '.') + (VC.mic ? '' : ' Your microphone is off until then.');
      me.append(st);
      if (vcs('mode') == 'open' && VC.live) me.append(frBtn(VC.selfMute ? 'Unmute me' : 'Mute me', 'sm', () => { VC.selfMute = !VC.selfMute; VC.micNo = false; if (!VC.selfMute) vMic(); vMeUI(); chpDraw() }, VC.selfMute ? 'mic' : 'micx'));
    }
  }
  B.append(me);
  /* the people in this game */
  const ppl = el('section', 'chv');
  const P = LB.players.filter(p => p.id != Net.id);
  ppl.append(el('h3', 'frh', 'In this game'));
  if (!chatGame() || !P.length) ppl.append(el('p', 'chempty', 'Nobody else is here.'));
  if (VC.live && P.length) { const v = volBar('Voices', 2, vcs('vol'), v => { vcSet('vol', v); mixApply() }), r = el('div', 'chvr'); v.querySelector('input').dataset.k = 'vol'; r.append(el('span', null, 'Voices'), v); ppl.append(r) }
  for (const p of P) ppl.append(chpPersonRow(p.id));
  B.append(ppl);
  /* a connection that would not come up, and why */
  const bad = P.map(p => vFailWhy(p.id)).filter(Boolean);
  if (VC.live && bad.length) B.append(chpNote(bad[0]));
  if (a == 'a') B.append(el('p', 'chfine', 'In the woods you hear the people near you, from where they stand. With a walkie-talkie each you hear one another from far off too. Monsters do not talk and do not hear the hunters (their roar is their voice), and nobody talks once they are dead. Voice goes straight between players when it can, and through the game\'s server when it cannot. It is encrypted on the way and never kept.'));
  if (a == 'a' && /iP(hone|ad|od)/.test(navigator.userAgent)) B.append(el('p', 'chfine', 'Hear nobody? See that your phone is not on silent.'));
}
function chpPersonRow(id) {
  const w = chatWho(id), P = VC.peers.get(id), vs = VC.vs[id] || {};
  const r = el('div', 'chpr' + (P && P.talk ? ' talk' : '')), far = !!(P && P.wk > .5);   // (far off, over the walkie-talkie)
  const st = !VC.live ? '' : monVeil() && (vs.on || vs.no) && (vEnt(id) || {}).mon ? 'Out of earshot'/* (no voice line to a monster: 'Voice off' would say who it is, 94n) */ : P && vReach(P) ? (P.g > .01 ? P.talk ? 'Talking' : 'Can hear you' + (far ? '' : P.rule == 'near' ? ' nearby' : '') : chatNight() ? 'Out of earshot' : 'Voice connected') : vs.on ? VC.fail[id] ? 'Could not connect, trying again' : 'Connecting...' : 'Voice off';
  const n = el('div', 'chprn'); n.append(frName(el('b', null, w.name), w.fc), el('span', null, [st, pplGet(id, 'mc') ? 'chat muted' : ''].filter(Boolean).join(' · ')));
  if (far) { const i = el('i', 'chwk'); i.setAttribute('role', 'img'); i.setAttribute('aria-label', 'Over the walkie-talkie'); i.title = 'Over the walkie-talkie'; i.innerHTML = svg('walkie'); n.lastChild.prepend(i) }
  const mv = !!pplGet(id, 'mv'), mc = !!pplGet(id, 'mc');
  const vb = frBtn('', 'ic1' + (mv ? ' on' : ''), () => { pplSet(id, 'mv', mv ? 0 : 1); pplSet(id, 'n', w.name); vSendAll(); chpDraw() }, mv ? 'spkx' : 'spk', (mv ? 'Unmute ' : 'Mute ') + w.name + '\'s voice');
  const cb = frBtn('', 'ic1' + (mc ? ' on' : ''), () => { pplSet(id, 'mc', mc ? 0 : 1); pplSet(id, 'n', w.name); chpDraw() }, mc ? 'hush' : 'msg', (mc ? 'Show ' : 'Hide ') + w.name + '\'s chat');
  const mo = frBtn('', 'ic1', () => chpPerson(id), 'more', 'More for ' + w.name);
  vb.dataset.k = 'v' + id; cb.dataset.k = 'c' + id; mo.dataset.k = 'm' + id;
  const vl = volBar(w.name + ' volume', 2, pplGet(id, 'vol') ?? 1, v => { pplSet(id, 'vol', v); pplSet(id, 'n', w.name) }), sl = vl.querySelector('input'); vl.classList.add('chvol'); sl.disabled = mv || !VC.live; sl.dataset.k = 's' + id;
  r.append(n, vl, vb, cb, mo);
  return r;
}
/* one person's menu: their profile (adding a friend is in there), block, report */
function chpPerson(id) {
  const w = chatWho(id), rel = w.fc ? frRel(w.fc) : '';
  const f = w.fc && rel == 'friend' && !ageMinor() && frByFc(w.fc);
  dlgActs(w.name, '', [
    w.fc && Net.kind == 'online' && ['user', 'Open profile', () => profOpen({fc: w.fc, name: w.name, ap: (LB.players.find(p => p.id == id) || {}).ap})],
    f && ['msg', 'Message', () => chpShow('dm', f.id)],
    ['flag', 'Report', () => chpReport(id), 'bad'],
    ['block', 'Block', () => chpBlock(id), 'bad']]);
}
function chpBlock(id) {
  const w = chatWho(id);
  dlgOpen({title: 'Block ' + w.name + '?', text: 'You stop hearing and seeing each other in every game, they cannot join your games or send you friend requests, and they are not told. You can unblock them from their profile.', buttons: [['Cancel', 'txt'], ['Block', 'big', () => {
    pplSet(id, 'mv', 1); pplSet(id, 'mc', 1); pplSet(id, 'n', w.name); vSendAll();
    if (w.fc && Net.kind == 'online') Net.send('fr', {op: 'blk', fc: w.fc, v: 1}); else toast(w.name + ' is muted for you.');
    chpDraw();
  }]]});
}
/* (under 18: the ones a child can meet without chat, in a child's words) */
const REP_KID = [['harass', 'Being mean to me'], ['hate', 'A nasty name'], ['cheat', 'Cheating'], ['other', 'Something else']];
const REP_WHY = [['harass', 'Harassment or bullying'], ['hate', 'Hate or slurs'], ['sexual', 'Sexual talk'], ['personal', 'Asking for or sharing personal details'], ['minor', 'Seems to be under 18'], ['cheat', 'Cheating'], ['spam', 'Spam'], ['other', 'Something else']];
function chpReport(id) {
  const w = chatWho(id), body = el('div', 'repbox'), list = el('div', 'replist'); list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-label', 'Why');
  let why = '';
  for (const [v, t] of ageMinor() ? REP_KID : REP_WHY) { const b = el('button', 'repr', t); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.onclick = () => { why = v; for (const x of list.children) x.setAttribute('aria-checked', x === b); msg.textContent = '' }; list.append(b) }
  const note = el('input', 'repnote'); note.type = 'text'; note.maxLength = 300; note.placeholder = 'Anything else we should know (optional)'; note.setAttribute('aria-label', 'Note'); note.addEventListener('keydown', e => e.stopPropagation());
  const lines = CHAT.L.filter(l => l.id == id).slice(-10).map(l => w.name + ': ' + l.x);
  const att = el('button', 'tog sr'); let attOn = lines.length > 0; att.append(el('span', 'srl', 'Attach their last ' + (lines.length || '') + ' chat lines from your screen'), el('i')); att.setAttribute('aria-pressed', attOn); att.disabled = !lines.length; att.onclick = () => { attOn = !attOn; att.setAttribute('aria-pressed', attOn) };
  const msg = el('p', 'agemsg', '');
  body.append(list, ...(ageMinor() ? [] : [note, att]), msg);   // (a child is never asked to write anything)
  dlgOpen({title: 'Report ' + w.name, body, cls: 'agedlg repdlg', buttons: [['Cancel', 'txt'], ['Send report', 'big', () => {
    if (!why) { msg.textContent = 'Pick what happened.'; return false }
    if (Net.kind != 'online') { msg.textContent = 'Reports need the game server.'; return false }
    Net.send('rep', {sid: id, fc: w.fc || undefined, why, note: limitText(note.value, 300), lines: attOn ? lines : [], code: gameCode()});
    CHP.repWait = w.name;
  }]]});
}
Net.on.rep = m => { if (m.from != 'server') return; toast(m.ok ? 'Thanks. Your report was sent' + (CHP.repWait ? ' about ' + CHP.repWait : '') + '. You can also block them.' : m.err == 'fast' ? 'You have sent a lot of reports. Try again later.' : 'The report could not be sent.', 5); CHP.repWait = '' };

/* ---------- buttons and lights on the screens ---------- */
function chatButtons() {
  const B = $('chB'), T = $('chT'), V = $('vB'), D = $('chDock'), M = $('vM'); if (!B) return;
  const panel = !$('chP').hidden, game = !!chatRoom(), dmN = dmUnreadN(), n = CHAT.unread + dmN;
  const scr = ['lobby', 'pause', 'end'].find(id => !$(id).hidden), menus = !!scr;
  const busy = !$('set').hidden || !$('fr').hidden || !$('adv').hidden || !!DLG.on || !$('how').hidden;
  const onMenu = !$('menu').hidden && $('cust').hidden && !!dmN;
  D.hidden = panel || busy || !$('load').hidden || chatMon() || !(menus && game || onMenu);
  if (!D.hidden) {
    /* where the dock goes on this screen */
    const slot = scr == 'lobby' ? [$('lobby').querySelector('.lhead'), null] : scr == 'pause' ? [$('pause').querySelector('.pmain'), null] : scr == 'end' ? [$('end').querySelector('.rp .row'), null] : /* on the main menu it is one of the small tools in the corner, before the others, so that none of them moves (owner message 380) */[$('bShare').parentNode, $('bShare')];
    if (slot[0] && (D.parentNode != slot[0] || slot[1] && D.nextSibling != slot[1] && D != slot[1])) slot[0].insertBefore(D, slot[1]);
    D.dataset.at = scr || 'menu';
  }
  /* (this runs twice a second: only what is different is written, or the page lays itself out again each time and a phone stutters, 473) */
  const txt = (e, v) => { v = '' + v; if (e.textContent != v) e.textContent = v };
  txt($('chBn'), n); $('chBn').hidden = !n;
  M.hidden = !VC.live || !game; M.classList.toggle('open', vcs('mode') == 'open');
  /* only while you can play: not in the sunset, while a night loads, or in the film at its end (owner) */
  const play = !chatDead() && G.phase == 'play' && !G.winner && $('load').hidden && !paused && $('pause').hidden;
  /* in a night: always there on a touch screen; with a keyboard or a controller it shows while something new waits,
     with the key that takes the phone out. Never the words themselves (owner msg 116) */
  const tn = panel || !play || !game || !!chatWhy() ? 0 : n, key = DEV == 'touch' ? '' : bindLbl('phone');
  const gps = !!chatWhy();   // (nobody to write to: the button takes the phone out to see where you are, 96h)
  T.hidden = panel || !play || !chatNight() || chatMon() || DEV != 'touch' && !tn; if (T.dataset.g != '' + gps) { T.dataset.g = gps; T.firstElementChild.outerHTML = svg(gps ? 'phone' : 'chat') }
  if (T.hidden && !tn && !$('phP').hidden && (panel || !play)) phPop();
  T.classList.toggle('kb', DEV != 'touch'); txt($('chTk'), key); $('chTk').hidden = !key;
  const N = $('chTn'); if (tn > (+N.textContent || 0) && !N.hidden || tn && N.hidden) { T.classList.remove('new'); void T.offsetWidth; T.classList.add('new') }
  const al = gps ? 'Your phone' : tn ? 'Chat, ' + tn + ' new' : 'Chat'; txt(N, tn); N.hidden = !tn; if (T.getAttribute('aria-label') != al) T.setAttribute('aria-label', al);
  /* the mic button: phones during a night; everyone in the lobby and on the results */
  /* ... and with a keyboard or a controller while you are talking (or the microphone is starting for it): the button is what says so (owner msg 130) */
  V.hidden = !VC.live || panel || busy || !play || DEV != 'touch' && !VC.talk && !(VC.ptt && vWaits()) && !vTip.on;
  V.classList.toggle('kb', DEV != 'touch');
  V.classList.toggle('open', vcs('mode') == 'open');
  const fb = $('chF'); if (fb) fb.classList.toggle('menus', menus || !$('menu').hidden);
  /* a button that comes between two frames, onto words standing there: they move over at once (86c) */
  if (TOUCH && play) fenced('hud places', hudPack);
}
const VMODES = [['ptt', 'Hold'], ['tap', 'Tap'], ['open', 'Open mic']];
function vModeSet(v) { vcSet('mode', v); VC.selfMute = false; VC.ptt = VC.down = false; vTalkTick(); vMeUI() }
/* the microphone is on its way: a press (or an open mic) waits for the device */
const vWaits = () => VC.live && !VC.mic && !!VC.micAsk && vMicWant();
/* talking has a key or button of its own (a controller starts without one: the mic button is held instead) */
/* 'Hold B', 'Press B', or 'Hold View' where that button has the phone when it is tapped */
const talkHow = tap => { const l = bindLbl('talk'); return /^Hold /.test(l) ? l : (tap ? 'Press ' : 'Hold ') + l };
const talkSet = () => bindsOf(DEV == 'pad' ? 'pad' : 'kb', 'talk').some(Boolean);
function vMeUI() {
  const V = $('vB'), M = $('vM'); if (!V) return;
  const open = vcs('mode') == 'open', muted = open && VC.selfMute;
  const tap = vcs('mode') == 'tap';
  const lab = open ? muted ? 'Unmute your microphone' : 'Mute your microphone' : tap ? VC.ptt ? 'Stop talking' : 'Start talking' : 'Hold to talk';
  V.classList.toggle('on', VC.talk); V.classList.toggle('muted', muted);
  M.classList.toggle('on', VC.talk); M.classList.toggle('muted', muted);
  /* pressed, but the microphone is still starting: say so, so nobody talks into nothing. The small light on the icon
     is the microphone being on */
  const wait = vWaits(), on = !!VC.mic && !muted && vMicWant();   // kept ready between presses (MIC_TAIL) is not on
  const say = wait ? 'Mic starting' : open ? muted ? 'Muted' : VC.talk ? 'Talking' : VC.mic ? 'Mic on' : 'Mic off' : VC.talk ? 'Talking' : DEV == 'touch' ? tap ? 'Tap to talk' : 'Hold to talk' : !talkSet() ? 'Talk' : talkHow(tap);
  for (const X of [V, M]) { X.classList.toggle('wait', wait); X.classList.toggle('live', on) }
  M.innerHTML = svg(muted ? 'micx' : 'mic') + '<span>' + say + '</span>';
  M.setAttribute('aria-label', lab);
  V.innerHTML = svg(muted ? 'micx' : 'mic') + '<span id="vBt">' + say + '</span>';
  V.setAttribute('aria-label', lab);
  vListUI(); chatButtons();
}
/* what is wrong with your voice and what to do about it: one sentence at the mic button (with a key or a controller in a night the
   button shows for as long). Without a button on the screen it is said where everything is */
function vTip(text) {
  vTip.on = 1; clearTimeout(vTip.t); chatButtons();
  const b = [$('vB'), $('vM')].find(b => b && !b.hidden && b.offsetWidth), T = $('vTip'); if (!b) { vTip.on = 0; T.hidden = true; toast(text, 6, 1); return }
  T.textContent = text; T.hidden = false;
  const r = b.getBoundingClientRect(), w = T.offsetWidth, h = T.offsetHeight, x = clamp(r.left + r.width / 2 - w / 2, 10, innerWidth - w - 10), under = r.bottom + 10 + h < innerHeight - 6;
  T.style.left = round(x) + 'px'; T.style.top = round(under ? r.bottom + 10 : r.top - h - 10) + 'px'; T.style.setProperty('--ax', round(r.left + r.width / 2 - x) + 'px'); T.classList.toggle('up', !under);
  vTip.t = setTimeout(vTipOff, 7000);
}
function vTipOff() { clearTimeout(vTip.t); if (!vTip.on) return; vTip.on = 0; $('vTip').hidden = true; chatButtons() }
/* names of the people whose voice reaches you while they talk */
function vListUI() {
  const T = $('vT'); if (!T) return;
  const rows = [], night = chatNight();
  /* never during a night (owner msg 121): you hear people or you do not. Your own talking shows on the mic button, for
     you and nowhere else (owner msg 130) */
  if (!night) for (const P of VC.peers.values()) if (P.talk) rows.push([chatWho(P.id).name, chatWho(P.id).fc]);
  T.textContent = '';
  for (const [n, fc] of rows) { const r = el('p'); r.innerHTML = svg('mic'); r.append(frName(el('span', null, n), fc)); T.append(r) }
  if (!$('chP').hidden && CHP.tab == 'voice') { clearTimeout(vListUI.t); vListUI.t = setTimeout(() => chpDraw(), 120) }
}
/* the age answer changed (96a-age): under 18 now, everything about chat goes at once; opened, what waited comes */
function chatAgeChanged() {
  if (ageState() != 'a') {
    CHAT.L = []; CHAT.unread = 0; CHAT.code = ''; const f = $('chF'); if (f) f.textContent = '';
    if (CHAT.quick) chatQuick(false); if (typeof phClose == 'function') { phPop(); phClose() } chpClose();
    if (VC.live) voiceStop();
    if (typeof ncDrop == 'function') for (const id in DM.unread) ncDrop('dm' + id);
  } else dmStart();
  chatChanged();
}

/* ---------- Settings > Voice and chat ---------- */
SETTABS.splice(SETTABS.findIndex(t => t[0] == 'notify'), 0, ['voice', 'Voice and chat', 'mic']);
SETHINT.voice = 'Text chat, voice chat, how your voice sounds, and who you hear.';
function drawVoiceSet(p) {
  const sv = (k) => v => { vcSet(k, v) }, lock = ageState() != 'a';
  p.append(setHead('Text chat'));
  if (lock) p.append(setNote('Game chat waits for the age question.'));
  else p.append(togCtl('Game chat', !!vcs('chat'), sv('chat'), ['You chat with everyone in your game. It is never stored, and it is gone when the game ends.', 'You see no chat from your game and cannot write in it.']),
    togCtl('Show new messages during a night', !!vcs('pop'), sv('pop')),
    togCtl('Show new messages in the lobby', !!vcs('feed'), sv('feed')));
  p.append(togCtl('Messages from friends', !!vcs('dm'), v => { vcSet('dm', v); if (v) dmStart() }, ['End-to-end encrypted conversations with your friends, in or out of a game.', 'Friends who write to you are told your messages are closed.']));
  p.append(setHead('Voice chat'));
  if (lock) p.append(setNote('Voice chat waits for the age question.'));
  else {
    p.append(togCtl('Voice chat', !!vcs('voice'), sv('voice'), ['You hear the people near you in the woods, and can talk to them.', 'You hear nobody, and nobody hears you.']));
    if (vcs('voice')) {
      p.append(segCtl('How you talk', VMODES, vcs('mode'), vModeSet, 'The key or button for it is in Controls. Hold: you are heard while you hold it or the mic button. Tap: once to start, once more to stop. The microphone is off in between. Open mic: it stays on, and you are heard whenever you speak.'));
      p.append(btnCtl('Talk and phone keys', 'Controls', () => { ctlTab = DEV == 'pad' ? 'pad' : 'kb'; openSet('controls') }, 'Every key and button is picked in Controls. On a touch screen, use the mic button.'));
      if (vcs('mode') == 'open') p.append(sldCtl('Open mic sensitivity', 0, 1, .05, vcs('sens'), sv('sens'), null, 'Higher picks up quieter speech; lower ignores more of the room.'));
      p.append(segCtl('Your voice', [['off', 'No change'], ['m', 'Default male'], ['f', 'Default female']], vcs('mask'), v => vMaskSet(v), 'Mask your voice: everyone hears the voice you pick, never your own. It changes the pitch and the tone together, so it still sounds like a person.'),
        btnCtl('Hear how you sound', VC.test ? 'Listening...' : 'Test', () => vTest(), 'Speak for three seconds, then hear yourself as the others will.', svg('mic')),
        mixRow('voice'),
        togCtl('Voices in the lobby', !!vcs('lobby'), sv('lobby'), ['In the lobby and between nights everyone hears everyone.', 'You hear voices only in the woods, from people near you.']),
        togCtl('Echo cancelling for speakers', !!vcs('ec'), v => { vcSet('ec', v); vOut() }, ['Keeps voices from your speakers out of your microphone.', 'Best sound with headphones. With speakers, others may hear themselves.']));
    }
  }
  /* people you muted */
  const M = Object.entries(PPL.m).filter(([k, o]) => o && (o.mv || o.mc));
  if (M.length) {
    p.append(setHead('Muted'));
    for (const [k, o] of M.slice(0, 30)) p.append(btnCtl(cleanName(o.n || '') || (k[0] == 'f' ? 'Friend code ' + fmtFc(k.slice(1)) : 'Someone'), 'Unmute', () => { delete PPL.m[k]; store.set('ppl', PPL.m); vSendAll(); drawSet() }, [o.mv ? 'voice muted' : '', o.mc ? 'chat hidden' : ''].filter(Boolean).join(', ')));
  }
  p.append(setNote('Text in game chat and messages never includes phone numbers, emails, addresses or links: they are blocked before sending. Block or report anyone who makes you uncomfortable: open Chat in a game, then tap their name or use the Voice tab. They are not told.'));
}
/* speak for three seconds, then hear yourself (masked) as the others will */
async function vTest() {
  if (VC.test) return;
  audioInit(); const c = AU.ctx; if (!c || !window.MediaRecorder) { toast('This browser cannot record a test.', 4); return }
  let st; try { st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}}) } catch (e) { toast(vMicWhy(e), 6); return }
  VC.test = true; drawSet();
  const src = c.createMediaStreamSource(st), dst = vDst(c);
  let m = null, l = null;
  try { await vWorklet(c); m = new AudioWorkletNode(c, 'gw-mask', {processorOptions: {mode: vcs('mask')}}); src.connect(m);
    /* (as loud as the others get it: 96d-voice-level) */
    l = new AudioWorkletNode(c, 'gw-level', {outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: {to: VLEV.to, guess: VLEV.guess}}); m.connect(l); l.connect(dst) } catch (e) { src.connect(dst) }
  const rec = new MediaRecorder(dst.stream), parts = [];
  rec.ondataavailable = e => parts.push(e.data);
  rec.onstop = () => {
    for (const t of st.getTracks()) t.stop(); try { src.disconnect(); if (m) { m.disconnect(); m.port.postMessage({end: 1}) } if (l) { l.disconnect(); l.port.postMessage({end: 1}) } } catch (e) {} vDstOff(dst);
    const a = new Audio(URL.createObjectURL(new Blob(parts, {type: rec.mimeType}))); a.volume = Math.min(1, vVol()); a.play().catch(() => {});
    a.onended = () => { VC.test = false; if (!$('set').hidden) drawSet() };
    setTimeout(() => { VC.test = false; if (!$('set').hidden) drawSet() }, 4500);
  };
  rec.start(); toast('Speak now...', 3); setTimeout(() => rec.state != 'inactive' && rec.stop(), 3000);
}
setInterval(chatButtons, 500);
