/* ===== The chat panel, the voice controls and the safety tools (owner msg 87) =====
   - A panel at the side (the whole screen on a phone held upright) with three tabs: This game (game chat),
     Friends (end-to-end encrypted conversations, 96c) and Voice (your microphone, masking, and everyone in the
     game: volume, mute voice, mute chat, block, report).
   - A Chat button in the lobby, on the results and on the pause screen (with what is unread); on a phone also a
     small one during a night. On a keyboard, Enter during a night says a quick line (96b).
   - A mic button (hold to talk; with an open mic, tap to mute yourself) on phones and in the menus of a game.
   - Who is talking: their names at the left while their voice reaches you (nothing about people you cannot hear).
   - Settings > Voice and chat: everything, organised: the age answer, text chat, voice, masking, a voice test. */
Object.assign(IC, {
  chat: '<path d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17h-1A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  micx: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7M4 4l16 16"/>',
  spk: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  spkx: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  flag: '<path d="M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  send: '<path d="M4 12 20 4l-5 16-3.5-6.5z"/><path d="m11.5 13.5 8.5-9.5"/>',
  hush: '<path d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17h-1A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M3 3l18 18"/>'});
NC_ICON.msg = 'chat';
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
  /* in the menus of a game the Chat and mic buttons sit in the screen itself (beside Leave in the lobby, under the
     game code on the pause screen, with the buttons on the results), never over its controls */
  const D = mk('div', 'chDock', 'chdock'); D.hidden = true;
  const B = el('button', 'sm ico chopen'); B.id = 'chB'; B.innerHTML = svg('chat') + '<span>Chat</span><i class="badge" id="chBn" hidden></i>'; B.setAttribute('aria-label', 'Chat');
  B.onclick = () => chpShow(!textOn() ? 'voice' : chatGame() ? 'game' : 'friends');
  const M = el('button', 'sm ico vm'); M.id = 'vM'; M.innerHTML = svg('mic') + '<span>Hold to talk</span>'; M.hidden = true;
  D.append(B, M);
  const T = mk('button', 'chT', 'ic cht', svg('chat') + '<kbd id="chTk" hidden></kbd><i class="badge" id="chTn" hidden></i>'); T.hidden = true; T.setAttribute('aria-label', 'Chat');
  T.onclick = () => { if (chatNight() && typeof phOpen == 'function') { if (PH.st == 'type' || PH.st == 'up') phClose(); else phOpen('type') } else chpShow('game') };
  const V = mk('button', 'vB', 'vb', svg('mic') + '<span id="vBt">Hold to talk</span>'); V.hidden = true; V.setAttribute('aria-label', 'Hold to talk');
  for (const X of [V, M]) {
    X.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); X.setPointerCapture && X.setPointerCapture(e.pointerId); vPttDown() });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) X.addEventListener(ev, e => { e.stopPropagation(); vPttUp() });
    X.addEventListener('contextmenu', e => e.preventDefault());
    /* keys: Space or Enter held on the focused button talks too */
    X.addEventListener('keydown', e => { if ((e.code == 'Space' || e.code == 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); vPttDown() } });
    X.addEventListener('keyup', e => { if (e.code == 'Space' || e.code == 'Enter') { e.preventDefault(); vPttUp() } });
  }
  mk('div', 'vT', 'vt').setAttribute('aria-live', 'off');
  const P = mk('aside', 'chP', 'chp'); P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Chat');
  P.innerHTML = '<header class="chph"><nav class="chpt" id="chPT" role="tablist" aria-label="Chat"></nav><button class="ic chpx" id="chPX" aria-label="Close the chat">' + svg('x') + '</button></header><div class="chpb" id="chPB"></div>';
  $('chPX').onclick = () => chpClose();
}
function chpShow(tab, id) {
  /* a monster has no chat and no phone in a night (owner msg 94) */
  if (chatMon()) { toast('Monsters do not talk. Your roar is your only voice tonight.', 3); return }
  audioInit && audioInit();
  const p = $('chP');
  CHP.tab = tab == 'dm' ? 'friends' : tab || CHP.tab; CHP.thread = tab == 'dm' ? id : tab == 'friends' ? null : CHP.thread;
  p.hidden = false; freePtr(); chatQuick(false);
  if (CHP.tab == 'game') CHAT.unread = 0; if (CHP.thread) { dmRead(CHP.thread); if (typeof ncDrop == 'function') ncDrop('dm' + CHP.thread) }
  const f = $('chF'); if (f) f.textContent = '';
  chpDraw(true); chatButtons();
}
function chpClose() { const p = $('chP'); if (p.hidden) return; p.hidden = true; chatButtons(); const b = $('chB'); if (DEV != 'touch' && !$('chDock').hidden) b.focus({preventScroll: true}) }
addEventListener('keydown', e => { if (e.code == 'Escape' && !$('chP').hidden && !DLG.on) { e.preventDefault(); e.stopImmediatePropagation(); if (CHP.tab == 'friends' && CHP.thread) { CHP.thread = null; chpDraw(true) } else chpClose() } }, true);

/* ---------- drawing the panel ---------- */
function chpTabs() {
  const T = $('chPT'); T.textContent = '';
  const n = {game: CHAT.unread, friends: dmUnreadN(), voice: 0};
  /* out of a game there is only Friends (and the game tab while its last lines are still there) */
  /* with text chat off (96f-chat-off) only the people here, and their voices */
  const tabs = !textOn() ? [['voice', ...chpPplTab()]] : chatGame() || CHAT.L.length ? [['game', 'This game', 'chat'], ['friends', 'Friends', 'friends'], ['voice', ...chpPplTab()]] : [['friends', 'Friends', 'friends']];
  if (!tabs.some(t => t[0] == CHP.tab)) { CHP.tab = tabs[0][0] }
  for (const [v, t, ic] of tabs) {
    const b = el('button'); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', CHP.tab == v); b.innerHTML = svg(ic); b.append(el('span', null, t));
    if (n[v]) { const i = el('i', 'badge', String(n[v])); b.append(i) }
    b.onclick = () => { if (CHP.tab == v && !(v == 'friends' && CHP.thread)) return; CHP.tab = v; CHP.thread = null; if (v == 'game') CHAT.unread = 0; chpDraw(true); chatButtons() };
    if (tabs.length == 1) b.disabled = true;
    T.append(b);
  }
}
/* the third tab: Voice for adults with voices on; People for everyone else (no voice for them, but mute, block and report) */
const chpPplTab = () => ageState() == 'a' && voicesOn() ? ['Voice', 'mic'] : ['People', 'user'];
function chpDraw(focus) {
  const B = $('chPB'); if (!B || $('chP').hidden) return;
  chpTabs();
  /* keep what is being typed and the focus through a redraw */
  const a = document.activeElement, keep = a && B.contains(a) ? a.dataset.k : null, sel = a && a.selectionStart;
  const inp = B.querySelector('input.chin'); if (inp) CHP.draft[inp.dataset.k] = inp.value;
  B.textContent = ''; B.dataset.tab = CHP.tab;
  if (CHP.tab == 'game') chpGame(B);
  else if (CHP.tab == 'friends') { if (CHP.thread) chpThread(B, CHP.thread); else chpFriends(B) }
  else chpVoice(B);
  const log = B.querySelector('.chlog'); if (log) log.scrollTop = log.scrollHeight;
  const k = keep || (focus && DEV != 'touch' ? (B.querySelector('input.chin') ? B.querySelector('input.chin').dataset.k : null) : null);
  if (k) { const t = B.querySelector('[data-k="' + k + '"]'); if (t) { t.focus({preventScroll: true}); if (sel != null && t.setSelectionRange && t.value) try { t.setSelectionRange(sel, sel) } catch (e) {} } }
}
const chTime = at => new Date(at).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});
/* a line of text to type into, with a Send button */
function chpComposer(k, ph, max, send, onInput) {
  const f = el('form', 'chcomp'); f.setAttribute('autocomplete', 'off');
  const i = el('input', 'chin'); i.type = 'text'; i.maxLength = max; i.placeholder = ph; i.dataset.k = k; i.value = CHP.draft[k] || ''; i.setAttribute('aria-label', ph); i.setAttribute('enterkeyhint', 'send');
  const b = el('button', 'sm ico chsend'); b.type = 'submit'; b.innerHTML = svg('send'); b.setAttribute('aria-label', 'Send');
  const m = el('p', 'cherr'); m.setAttribute('role', 'status'); m.textContent = CHP.err && CHP.errK == k ? CHP.err : '';
  i.oninput = () => { CHP.draft[k] = i.value; if (m.textContent) { m.textContent = ''; CHP.err = '' } onInput && onInput() };
  i.addEventListener('keydown', e => e.stopPropagation());
  f.onsubmit = async e => { e.preventDefault(); const why = await send(i.value); if (why) { CHP.err = why; CHP.errK = k; m.textContent = why; i.focus() } else { CHP.draft[k] = ''; CHP.err = ''; i.value = ''; chpDraw(); const t = $('chPB').querySelector('[data-k="' + k + '"]'); if (t && DEV != 'touch') t.focus({preventScroll: true}) } };
  f.append(i, b);
  const w = el('div', 'chcw'); w.append(f, m); return w;
}
function chpNote(text, btn) { const d = el('div', 'chnote'); d.append(el('p', null, text)); if (btn) d.append(btn); return d }
function chpGame(B) {
  const why = chatWhy();
  const log = el('div', 'chlog'); log.setAttribute('role', 'log');
  if (!CHAT.L.length) log.append(el('p', 'chempty', !chatGame() ? 'Join a game with other people to chat with them.' : why ? '' : 'Nothing said yet. Say hello to the others in this game.'));
  let last = '';
  for (const l of CHAT.L) {
    const r = el('div', 'chm' + (l.me ? ' me' : '') + (l.st == 'err' ? ' bad' : l.st == 'send' ? ' wait' : ''));
    if (l.id != last) {
      const h = el('div', 'chmh');
      /* a name opens that person's menu (add friend, block, report) */
      if (l.me) h.append(el('b', null, 'You')); else { const nb = el('button', 'chwho', l.name); nb.title = 'Block, report or add ' + l.name; nb.onclick = () => chpPerson(l.id); h.append(nb) } h.append(el('time', null, chTime(l.at))); r.append(h) }
    last = l.id;
    r.append(el('p', null, chatText(l)));
    if (l.st == 'err') r.append(el('small', null, l.err || 'Not sent.'));
    else if (l.me && l.st == 'ok' && (l.got === 0 || allTextOff() && l === CHAT.L[CHAT.L.length - 1])) r.append(el('small', 'dim', 'Nobody else here can read game chat right now.'));
    if (!l.me) r.oncontextmenu = e => { e.preventDefault(); chpPerson(l.id) };
    log.append(r);
  }
  B.append(log);
  if (why) {
    const a = ageState(), btn = !a ? frBtn('Answer', 'sm', () => ageAsk(() => chpDraw())) : a == 'a' && !vcs('chat') ? frBtn('Turn chat on', 'sm', () => { vcSet('chat', 1); chpDraw() }) : a == 'm' && FR.fr.length ? frBtn('Friends', 'sm', () => { CHP.tab = 'friends'; CHP.thread = null; chpDraw(true) }) : null;
    /* block and report work for everyone, chat or not: no game chat (under 18) points to People, where they are */
    if (chatGame() && a != 'a' && LB.players.some(p => p.id != Net.id)) B.append(chpNote(why.replace(' You can message your friends.', '') + ' You can still block or report anyone here, in People.', frBtn('People', 'sm', () => { CHP.tab = 'voice'; chpDraw(true) }, 'user')));
    else if (chatGame()) B.append(chpNote(why, btn));
    return;
  } else {
    B.append(chpComposer('g', 'Say something to everyone here', CHAT_MAX, t => chatSend(t)));
  }
  B.append(el('p', 'chfine', 'Only players 18 and over in this game can read this, and it is gone when the game ends. Phone numbers, emails, addresses and links are blocked. Tap a name to block or report.'));
}
const dmLast = id => { const T = dmThread(id); return T[T.length - 1] };
function chpFriends(B) {
  const L = el('div', 'chlist');
  const on = Net.kind == 'online' && ACCT.ready;
  if (!on) L.append(el('p', 'chempty', Net.kind == 'online' ? 'Signing in...' : 'Messages need the game server.'));
  const fr = [...FR.fr].sort((a, b) => (DM.unread[b.id] || 0) - (DM.unread[a.id] || 0) || ((dmLast(b.id) || {}).at || 0) - ((dmLast(a.id) || {}).at || 0) || (RANKF[a.st] ?? 3) - (RANKF[b.st] ?? 3));
  if (on && !fr.length) L.append(el('p', 'chempty', 'No friends yet. Add the people you play with (Friends, or tap a person\'s name in This game or ' + chpPplTab()[0] + '), then message them here.'));
  for (const f of fr) {
    const last = dmLast(f.id), u = DM.unread[f.id] || 0;
    const r = el('button', 'chfr' + (u ? ' unread' : '')); r.dataset.k = 'f' + f.id;
    const av = portEl(f.ap, {w: 40, h: 40, frame: 'bust'}, 'av'); av.append(el('i', 'dot ' + (f.st || 'off')));
    const t = el('div', 'chfrt'); t.append(el('b', null, cleanName(f.name) || 'No name'), el('span', null, last ? (last.me ? 'You: ' : '') + (last.me ? last.x : cleanChat(last.x, 60)) : presTxt(f)));
    r.append(av, t); if (u) r.append(el('i', 'badge', String(u))); else if (last) r.append(el('time', null, chTime(last.at)));
    r.onclick = () => { CHP.thread = f.id; dmRead(f.id); chpDraw(true) };
    L.append(r);
  }
  B.append(L);
  const fine = el('p', 'chfine lk'); fine.innerHTML = svg('lock') + '<span>Messages with friends are end-to-end encrypted: only you and your friend can read them. They are kept on your devices, not on the server.</span>'; B.append(fine);
}
function chpThread(B, id) {
  const f = frById(id), T = dmThread(id);
  const h = el('div', 'chth');
  const bk = el('button', 'back'); bk.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg><span>Friends</span>'; bk.onclick = () => { CHP.thread = null; chpDraw(true) };
  const nm = el('div', 'chtht'); nm.append(el('b', null, f ? cleanName(f.name) || 'No name' : 'Not a friend any more'));
  const typing = DM.typing[id] && Date.now() - DM.typing[id] < 4000;
  const sub = el('span', null, typing ? 'typing...' : f ? presTxt(f) : ''); nm.append(sub);
  const lk = el('span', 'chlock'); lk.innerHTML = svg('lock'); lk.title = 'End-to-end encrypted'; lk.setAttribute('aria-label', 'End-to-end encrypted');
  h.append(bk, nm, lk); B.append(h);
  const log = el('div', 'chlog dm'); log.setAttribute('role', 'log');
  if (!T.length) log.append(el('p', 'chempty', 'Say hello. Only the two of you can read this.'));
  let day = '';
  for (const l of T) {
    const d = new Date(l.at).toDateString(); if (d != day) { day = d; log.append(el('p', 'chday', new Date(l.at).toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric'}))) }
    const r = el('div', 'chb' + (l.me ? ' me' : '') + (l.bad ? ' badm' : '') + (l.st == 'err' ? ' bad' : l.st == 'send' ? ' wait' : ''));
    r.append(el('p', null, l.me ? l.x : cleanChat(l.x, DM_MAX)));
    r.append(el('time', null, chTime(l.at) + (l.me ? l.st == 'wait' ? ' · waiting for them' : l.st == 'send' ? ' · sending' : '' : '')));
    if (l.st == 'err') r.append(el('small', null, l.err || 'Not sent.'));
    log.append(r);
  }
  /* they turned text chat off: said plainly, it is no fault (96f-chat-off) */
  if (DM.off[id]) log.append(el('p', 'chempty', (cleanName(f && f.name) || 'Your friend') + ' has text chat off right now. They can read this when they turn it on.'));
  B.append(log);
  const why = dmWhy(f);
  if (why) B.append(chpNote(why)); else B.append(chpComposer('d' + id, 'Message ' + (cleanName(f.name) || 'your friend'), DM_MAX, t => dmSend(id, t), () => dmTypingSay(id)));
}
/* the Voice tab: your microphone, then everyone in this game */
function chpVoice(B) {
  const why = voiceWhy(), a = ageState();
  const me = el('section', 'chv');
  me.append(el('h3', 'frh', 'Your voice'));
  if (a == 'm') { me.textContent = ''; me.append(chpNote('Voice chat and game chat are for players 18 and over. You can block or report anyone here: they are not told.')) }
  else if (!a) me.append(chpNote('Voice chat is for players 18 and over.', frBtn('Answer', 'sm', () => ageAsk(() => chpDraw()))));
  else {
    const seg = (label, opts, val, on) => { const s = el('div', 'seg chseg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', label); for (const [v, t] of opts) { const b = el('button', null, t); b.setAttribute('aria-pressed', v === val); b.onclick = () => { on(v); chpDraw() }; s.append(b) } return s };
    const row = (label, c) => { const r = el('div', 'chvr'); r.append(el('span', null, label), c); return r };
    me.append(row('Voices', seg('Voices', [[1, 'On'], [0, 'Off']], voicesOn() ? 1 : 0, v => voicesSet(v))));
    if (voicesOn()) {
      me.append(row('Talk', seg('Talk', VMODES, vcs('mode'), v => { vModeSet(v); if (v == 'open' && VC.live) vMic() })));
      me.append(row('Your voice', seg('Your voice', [['off', 'No change'], ['m', 'Male'], ['f', 'Female']], vcs('mask'), v => vMaskSet(v))));
      const st = el('p', 'chvst');
      const tap = vcs('mode') == 'tap';
      st.textContent = VC.err ? VC.err : !VC.live ? why : vcs('mode') == 'open' ? VC.selfMute ? 'You are muted, and your microphone is off.' : VC.mic ? 'Open mic: you are heard when you speak.' : 'Open mic: allow the microphone to be heard.' : (DEV == 'touch' ? (tap ? 'Tap' : 'Hold') + ' the mic button' : (tap ? 'Press ' : 'Hold ') + keyName(pttKey())) + ' to talk' + (tap ? ', and again to stop.' : '.') + (VC.mic ? '' : ' Your microphone is off until then.');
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
  for (const p of P) ppl.append(chpPersonRow(p.id));
  B.append(ppl);
  /* a connection that would not come up, and why */
  const bad = P.map(p => vFailWhy(p.id)).filter(Boolean);
  if (VC.live && bad.length) B.append(chpNote(bad[0]));
  if (a == 'a' && voicesOn()) B.append(el('p', 'chfine', 'In the woods you hear the people near you, from where they stand. Monsters do not talk and do not hear the hunters (their roar is their voice), and nobody talks once they are dead. Voice goes straight between players, encrypted.'));
}
function chpPersonRow(id) {
  const w = chatWho(id), P = VC.peers.get(id), vs = VC.vs[id] || {};
  /* no voice or game chat (under 18, not answered, or both turned off): only what helps, Block and Report, in plain sight */
  if (ageState() != 'a' || !voicesOn() && !gameTextOn()) {
    const r = el('div', 'chpr min'), n = el('div', 'chprn'), rel = w.fc ? frRel(w.fc) : '';
    n.append(el('b', null, w.name)); if (rel == 'friend') n.append(el('span', null, 'Friend'));
    const bl = frBtn('Block', 'sm', () => chpBlock(id), 'block', 'Block ' + w.name), rp = frBtn('Report', 'sm', () => chpReport(id), 'flag', 'Report ' + w.name);
    bl.dataset.k = 'b' + id; rp.dataset.k = 'r' + id;
    r.append(n, bl, rp); return r;
  }
  const r = el('div', 'chpr' + (P && P.talk ? ' talk' : ''));
  const st = hasOff(id) ? hasOff(id) : !VC.live ? '' : P && P.pc.connectionState == 'connected' ? (P.g > .01 ? P.talk ? 'Talking' : 'Can hear you' + (P.rule == 'near' ? ' nearby' : '') : chatNight() ? 'Out of earshot' : 'Voice connected') : vs.on ? VC.fail[id] ? 'Could not connect, trying again' : 'Connecting...' : 'Voice off';
  const n = el('div', 'chprn'); n.append(el('b', null, w.name), el('span', null, [st, pplGet(id, 'mc') ? 'chat muted' : ''].filter(Boolean).join(' · ')));
  const mv = !!pplGet(id, 'mv'), mc = !!pplGet(id, 'mc');
  const vb = frBtn('', 'ic1' + (mv ? ' on' : ''), () => { pplSet(id, 'mv', mv ? 0 : 1); pplSet(id, 'n', w.name); vSendAll(); chpDraw() }, mv ? 'spkx' : 'spk', (mv ? 'Unmute ' : 'Mute ') + w.name + '\'s voice');
  const cb = frBtn('', 'ic1' + (mc ? ' on' : ''), () => { pplSet(id, 'mc', mc ? 0 : 1); pplSet(id, 'n', w.name); chpDraw() }, mc ? 'hush' : 'chat', (mc ? 'Show ' : 'Hide ') + w.name + '\'s chat');
  const mo = frBtn('', 'ic1', () => chpPerson(id), 'more', 'More for ' + w.name);
  vb.dataset.k = 'v' + id; cb.dataset.k = 'c' + id; mo.dataset.k = 'm' + id;
  const sl = el('input', 'chvol'); sl.type = 'range'; sl.min = 0; sl.max = 2; sl.step = .05; sl.value = pplGet(id, 'vol') ?? 1; sl.setAttribute('aria-label', w.name + ' volume'); sl.disabled = mv || !VC.live; sl.dataset.k = 's' + id;
  sl.oninput = () => { pplSet(id, 'vol', +sl.value); pplSet(id, 'n', w.name) };
  /* only what there is something to mute of */
  r.append(n); if (voicesOn()) r.append(sl, vb); if (gameTextOn()) r.append(cb); r.append(mo);
  return r;
}
/* one person's menu: add friend, block, report */
function chpPerson(id) {
  const w = chatWho(id), rel = w.fc ? frRel(w.fc) : '';
  const btns = [];
  if (w.fc && rel != 'friend' && rel != 'out' && Net.kind == 'online') btns.push(['Add friend', 'sm', () => frAddFc(w.fc, w.name)]);
  if (textOn() && w.fc && rel == 'friend') { const f = frByFc(w.fc); if (f) btns.push(['Message', 'sm', () => chpShow('dm', f.id)]) }
  btns.push(['Block', 'sm', () => setTimeout(() => chpBlock(id), 30)]);
  btns.push(['Report', 'sm', () => setTimeout(() => chpReport(id), 30)]);
  btns.push(['Close', 'txt']);
  dlgOpen({title: w.name, text: (voicesOn() || gameTextOn() ? 'Mute them with the buttons in the list. ' : '') + 'Blocking also stops them reaching you in any game, and ends a friendship.', buttons: btns, cls: 'ask frm'});
}
function chpBlock(id) {
  const w = chatWho(id);
  dlgOpen({title: 'Block ' + w.name + '?', text: 'You stop hearing and seeing each other in every game, they cannot send you friend requests, and they are not told. You can unblock them from their profile.', buttons: [['Cancel', 'txt'], ['Block', 'big', () => {
    pplSet(id, 'mv', 1); pplSet(id, 'mc', 1); pplSet(id, 'n', w.name); vSendAll();
    if (w.fc && Net.kind == 'online') Net.send('fr', {op: 'blk', fc: w.fc, v: 1}); else toast(w.name + ' is muted for you.');
    chpDraw();
  }]]});
}
const REP_WHY = [['harass', 'Harassment or bullying'], ['hate', 'Hate or slurs'], ['sexual', 'Sexual talk'], ['personal', 'Asking for or sharing personal details'], ['minor', 'Seems to be under 18'], ['cheat', 'Cheating'], ['spam', 'Spam'], ['other', 'Something else']];
function chpReport(id) {
  const w = chatWho(id), body = el('div', 'repbox'), list = el('div', 'replist'); list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-label', 'Why');
  let why = '';
  for (const [v, t] of REP_WHY) { const b = el('button', 'repr', t); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.onclick = () => { why = v; for (const x of list.children) x.setAttribute('aria-checked', x === b); msg.textContent = '' }; list.append(b) }
  const note = el('input', 'repnote'); note.type = 'text'; note.maxLength = 300; note.placeholder = 'Anything else we should know (optional)'; note.setAttribute('aria-label', 'Note'); note.addEventListener('keydown', e => e.stopPropagation());
  const lines = CHAT.L.filter(l => l.id == id).slice(-10).map(l => w.name + ': ' + l.x);
  const att = el('button', 'tog sr'); let attOn = lines.length > 0; att.append(el('span', 'srl', 'Attach their last ' + (lines.length || '') + ' chat lines from your screen'), el('i')); att.setAttribute('aria-pressed', attOn); att.disabled = !lines.length; att.onclick = () => { attOn = !attOn; att.setAttribute('aria-pressed', attOn) };
  const msg = el('p', 'agemsg', '');
  body.append(list, note, att, msg);
  dlgOpen({title: 'Report ' + w.name, body, cls: 'agedlg repdlg', buttons: [['Cancel', 'txt'], ['Send report', 'big', () => {
    if (!why) { msg.textContent = 'Pick what happened.'; return false }
    if (Net.kind != 'online') { msg.textContent = 'Reports need the game server.'; return false }
    Net.send('rep', {sid: id, fc: w.fc || undefined, why, note: limitText(note.value, 300), lines: attOn ? lines : [], code: chatGame()});
    CHP.repWait = w.name;
  }]]});
}
Net.on.rep = m => { if (m.from != 'server') return; toast(m.ok ? 'Thanks. Your report was sent' + (CHP.repWait ? ' about ' + CHP.repWait : '') + '. You can also block them.' : m.err == 'fast' ? 'You have sent a lot of reports. Try again later.' : 'The report could not be sent.', 5); CHP.repWait = '' };

/* ---------- buttons and lights on the screens ---------- */
function chatButtons() {
  const B = $('chB'), T = $('chT'), V = $('vB'), D = $('chDock'), M = $('vM'); if (!B) return;
  const panel = !$('chP').hidden, game = !!chatGame(), dmN = dmUnreadN(), n = CHAT.unread + dmN;
  const scr = ['lobby', 'pause', 'end'].find(id => !$(id).hidden), menus = !!scr;
  const busy = !$('set').hidden || !$('fr').hidden || !$('adv').hidden || !!DLG.on || !$('how').hidden;
  const onMenu = !$('menu').hidden && $('cust').hidden && !!dmN;
  D.hidden = panel || busy || chatMon() || !(menus && game || onMenu);
  if (!D.hidden) {
    /* where the dock goes on this screen */
    const slot = scr == 'lobby' ? [$('lobby').querySelector('.lhead'), $('bLeave').nextSibling] : scr == 'pause' ? [$('pause').querySelector('.pmain'), null] : scr == 'end' ? [$('end').querySelector('.rp .row'), null] : [document.body, null];
    if (slot[0] && (D.parentNode != slot[0] || slot[1] && D.nextSibling != slot[1] && D != slot[1])) slot[0].insertBefore(D, slot[1]);
    D.dataset.at = scr || 'menu';
  }
  $('chBn').textContent = n; $('chBn').hidden = !n;
  /* with text chat off it is no chat button: it opens the people here (their voices, block, report) */
  const bt = textOn() ? 'Chat' : 'People';
  if (B.dataset.t != bt) { B.dataset.t = bt; B.querySelector('svg').outerHTML = svg(textOn() ? 'chat' : 'user'); B.querySelector('span').textContent = bt; B.setAttribute('aria-label', bt) }
  M.hidden = !VC.live || !game; M.classList.toggle('open', vcs('mode') == 'open');
  const play = !chatDead() && typeof playing == 'function' && playing() && !paused && $('pause').hidden;
  /* in a night: always there on a touch screen; with a keyboard or a controller it shows while something new waits,
     with the key that takes the phone out. Never the words themselves (owner msg 116) */
  const tn = panel || !play || !game || !!chatWhy() ? 0 : n, key = DEV == 'touch' ? '' : DEV == 'pad' ? padName(padMap().phone) : keyName(chatKey());
  T.hidden = panel || !play || !game || !!chatWhy() || DEV != 'touch' && !tn;
  if (T.hidden && !tn && !$('phP').hidden && (panel || !play)) phPop();
  T.classList.toggle('kb', DEV != 'touch'); $('chTk').textContent = key; $('chTk').hidden = !key;
  const N = $('chTn'); if (tn > (+N.textContent || 0) && !N.hidden || tn && N.hidden) { T.classList.remove('new'); void T.offsetWidth; T.classList.add('new') }
  N.textContent = tn; N.hidden = !tn; T.setAttribute('aria-label', tn ? 'Chat, ' + tn + ' new' : 'Chat');
  /* the mic button: phones during a night; everyone in the lobby and on the results */
  /* ... and with a keyboard or a controller while you are talking (or the microphone is starting for it): the button is what says so (owner msg 130) */
  V.hidden = !VC.live || panel || busy || !play || DEV != 'touch' && !VC.talk && !(VC.ptt && vWaits());
  V.classList.toggle('kb', DEV != 'touch');
  V.classList.toggle('open', vcs('mode') == 'open');
  const fb = $('chF'); if (fb) fb.classList.toggle('menus', menus || !$('menu').hidden);
}
const VMODES = [['ptt', 'Hold'], ['tap', 'Tap'], ['open', 'Open mic']];
function vModeSet(v) { vcSet('mode', v); VC.selfMute = false; VC.ptt = false; vTalkTick(); vMeUI() }
/* the microphone is on its way: a press (or an open mic) waits for the device */
const vWaits = () => VC.live && !VC.mic && !!VC.micAsk && vMicWant();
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
  const say = wait ? 'Mic starting' : open ? muted ? 'Muted' : VC.talk ? 'Talking' : VC.mic ? 'Mic on' : 'Mic off' : VC.talk ? 'Talking' : DEV == 'touch' ? tap ? 'Tap to talk' : 'Hold to talk' : (tap ? 'Press ' : 'Hold ') + keyName(pttKey());
  for (const X of [V, M]) { X.classList.toggle('wait', wait); X.classList.toggle('live', on) }
  M.innerHTML = svg(muted ? 'micx' : 'mic') + '<span>' + say + '</span>';
  M.setAttribute('aria-label', lab);
  V.innerHTML = svg(muted ? 'micx' : 'mic') + '<span id="vBt">' + say + '</span>';
  V.setAttribute('aria-label', lab);
  vListUI(); chatButtons();
}
/* names of the people whose voice reaches you while they talk */
function vListUI() {
  const T = $('vT'); if (!T) return;
  const rows = [], night = chatNight();
  /* never during a night (owner msg 121): you hear people or you do not. Your own talking shows on the mic button, for
     you and nowhere else (owner msg 130) */
  if (!night) for (const P of VC.peers.values()) if (P.talk) rows.push([chatWho(P.id).name, '']);
  T.textContent = '';
  for (const [n, c] of rows) { const r = el('p', c); r.innerHTML = svg('mic'); r.append(el('span', null, n)); T.append(r) }
  if (!$('chP').hidden && CHP.tab == 'voice') { clearTimeout(vListUI.t); vListUI.t = setTimeout(() => chpDraw(), 120) }
}
function chatAgeChanged() {
  if (ageState() != 'a') { CHAT.L = []; CHAT.unread = 0; const f = $('chF'); if (f) f.textContent = ''; if (VC.live) voiceStop() }
  if (!$('set').hidden && setTab == 'voice') drawSet();
  chatChanged();
}

/* ---------- Settings > Voice and chat ---------- */
SETTABS.splice(SETTABS.findIndex(t => t[0] == 'notify'), 0, ['voice', 'Voice and chat', 'mic']);
SETHINT.voice = 'Text chat and voices, for this device. Turn either off and there is nothing at all of it.';
let vKeyCap = false;
/* a button that shows a key and takes the next one you press (vKeyCap: which one waits) */
function keyCapBtn(which, now) {
  const b = el('button', 'sm key'); b.textContent = vKeyCap == which ? 'Press a key...' : keyName(now()); b.onclick = () => { vKeyCap = which; drawSet() }; return b;
}
function drawVoiceSet(p) {
  const a = ageState(), sv = (k) => v => { vcSet(k, v) };
  const lock = a != 'a';
  p.append(bigSwitches());   // off is off, whatever the age (96f-chat-off)
  const ageTxt = a == 'a' ? '18 or older' : a == 'm' ? 'Under 18 until ' + ageDay(AGE.at) : 'Not answered yet';
  const ageRow = setRow('Your age', el('b', 'chage', ageTxt), a == 'm' ? 'Voice chat and chat with people who are not your friends stay off until then. Messages with friends work.' : a == 'a' ? 'You can chat and talk with everyone in your games.' : 'Chat and voice with other players wait for this answer.');
  p.append(setHead('Age'), ageRow);
  if (!a) p.append(btnCtl('Are you 18 or older?', 'Answer', () => ageAsk(() => drawSet()), 'Asked once. Only the answer is kept (for under 18, the day you turn 18).'));
  if (a == 'a') p.append(btnCtl('I am under 18', 'Change', () => ageBirthday(() => drawSet()), 'If you answered wrongly. This can only be undone on your 18th birthday.'));
  if (textOn()) {
  p.append(setHead('Text chat'));
  if (lock) p.append(setNote(a == 'm' ? 'Game chat is for players 18 and over.' : 'Game chat waits for the age question.'));
  else p.append(togCtl('Game chat', !!vcs('chat'), sv('chat'), 'Chat with everyone in your game. It is never stored, and it is gone when the game ends.'),
    togCtl('Show new messages during a night', !!vcs('pop'), sv('pop')),
    togCtl('Show new messages in the lobby', !!vcs('feed'), sv('feed')),
    setRow('Phone key', keyCapBtn('ckey', chatKey), 'Takes out your phone during a night. On a touch screen: the chat button. On a controller: ' + padName(padMap().phone) + '.'));
  p.append(togCtl('Messages from friends', !!vcs('dm'), sv('dm'), 'End-to-end encrypted conversations with your friends, in or out of a game.'), cleanChatCtl());
  }
  if (voicesOn()) p.append(setHead('Voices'));
  if (!voicesOn()); else if (lock) p.append(setNote(a == 'm' ? 'Voice chat is for players 18 and over.' : 'Voice chat waits for the age question.'));
  else {
    {
      p.append(segCtl('How you talk', VMODES, vcs('mode'), vModeSet, 'Hold: you are heard while you hold the key or the mic button. Tap: once to start, once more to stop. The microphone is off in between. Open mic: it stays on, and you are heard whenever you speak.'));
      p.append(setRow('Talk key', keyCapBtn('key', pttKey), 'On a phone, use the mic button.'));
      if (vcs('mode') == 'open') p.append(sldCtl('Open mic sensitivity', 0, 1, .05, vcs('sens'), sv('sens'), null, 'Higher picks up quieter speech; lower ignores more of the room.'));
      p.append(segCtl('Your voice', [['off', 'No change'], ['m', 'Default male'], ['f', 'Default female']], vcs('mask'), v => vMaskSet(v), 'Mask your voice: everyone hears the voice you pick, never your own. It changes the pitch and the tone together, so it still sounds like a person.'),
        btnCtl('Hear how you sound', VC.test ? 'Listening...' : 'Test', () => vTest(), 'Speak for three seconds, then hear yourself as the others will.', svg('mic')),
        sldCtl('Voice volume', 0, 2, .05, vcs('vol'), sv('vol'), x => round(x * 100) + '%', 'How loud other players are.'),
        togCtl('Voices in the lobby', !!vcs('lobby'), sv('lobby'), 'In the lobby and between nights everyone hears everyone. In the woods it always depends on where you are.'),
        togCtl('Echo cancelling for speakers', !!vcs('ec'), v => { vcSet('ec', v); vOut() }, 'Keeps voices from your speakers out of your microphone. Turn it off only with headphones, for the best sound.'));
    }
  }
  /* people you muted */
  const M = Object.entries(PPL.m).filter(([k, o]) => o && (o.mv || o.mc));
  if (M.length) {
    p.append(setHead('Muted'));
    for (const [k, o] of M.slice(0, 30)) p.append(btnCtl(cleanName(o.n || '') || (k[0] == 'f' ? 'Friend code ' + fmtFc(k.slice(1)) : 'Someone'), 'Unmute', () => { delete PPL.m[k]; store.set('ppl', PPL.m); vSendAll(); drawSet() }, [o.mv ? 'voice muted' : '', o.mc ? 'chat hidden' : ''].filter(Boolean).join(', ')));
  }
  p.append(setNote('Text in game chat and messages never includes phone numbers, emails, addresses or links: they are blocked before sending. Block or report anyone who makes you uncomfortable: open ' + (textOn() ? 'Chat' : 'People') + ' in a game, then tap their name or use the ' + chpPplTab()[0] + ' tab. They are not told.'));
}
addEventListener('keydown', e => { if (!vKeyCap) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.code != 'Escape') { if (Object.values(S.keys).includes(e.code)) toast(keyName(e.code) + ' is already used by the game.', 3); else if (e.code == (vKeyCap == 'key' ? chatKey : pttKey)()) toast(keyName(e.code) + ' is already used for ' + (vKeyCap == 'key' ? 'the phone.' : 'push to talk.'), 3); else vcSet(vKeyCap, e.code) } vKeyCap = false; drawSet() }, true);
/* speak for three seconds, then hear yourself (masked) as the others will */
async function vTest() {
  if (VC.test) return;
  audioInit(); const c = AU.ctx; if (!c || !window.MediaRecorder) { toast('This browser cannot record a test.', 4); return }
  let st; try { st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true}}) } catch (e) { toast('The microphone is blocked. Allow it for this site, then try again.', 5); return }
  VC.test = true; drawSet();
  const src = c.createMediaStreamSource(st), dst = c.createMediaStreamDestination();
  let m = null;
  try { await vWorklet(c); m = new AudioWorkletNode(c, 'gw-mask', {processorOptions: {mode: vcs('mask')}}); src.connect(m); m.connect(dst) } catch (e) { src.connect(dst) }
  const rec = new MediaRecorder(dst.stream), parts = [];
  rec.ondataavailable = e => parts.push(e.data);
  rec.onstop = () => {
    for (const t of st.getTracks()) t.stop(); try { src.disconnect(); m && m.disconnect() } catch (e) {}
    const a = new Audio(URL.createObjectURL(new Blob(parts, {type: rec.mimeType}))); a.volume = Math.min(1, vcs('vol')); a.play().catch(() => {});
    a.onended = () => { VC.test = false; if (!$('set').hidden) drawSet() };
    setTimeout(() => { VC.test = false; if (!$('set').hidden) drawSet() }, 4500);
  };
  rec.start(); toast('Speak now...', 3); setTimeout(() => rec.state != 'inactive' && rec.stop(), 3000);
}
setInterval(chatButtons, 500);
