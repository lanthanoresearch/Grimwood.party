/* ===== Game chat (owner msg 87) =====
   Text chat with everyone in your game: in the lobby, during a night, on the results. It lives only in the pages
   of the people playing (the server passes each line on and forgets it), and when you leave the game, or the game
   closes, its chat is gone.
   - Adults only (96a-age). For a player under 18 there is no chat at all (owner msg 183): chatGame() is no game and
     vcs() says no, so no button, key, line, sound or word about it ever shows. The server enforces the same.
   - Personal details (phone numbers, emails, addresses, links, handles on other apps) are stopped before sending
     (piiFind, 71-filter) and again by the server. Other people's lines show through the family-friendly filter.
   - Mute and block per person (96f-chat-panel); muted lines never show.
   - Once you die you neither write nor talk until the night is over (or you are back on your feet, in modes where you
     come back), and nothing in the chat says who is dead: you find that out in the woods (owner msg 132). The server
     holds to it too (the host's 'lob' lists the dead).
   - During a night the monsters never chat (owner msg 94): no chat, no quick line, no voice, and they do not read or
     hear the hunters; their roar is their only voice. The server enforces it too (the host's 'lob' lists them).
   - In a night the chat is a worn old phone in your hand (96h-phone); in the menus of a game, the panel (96f).
   - No line is lost without a word: one that gets no answer is sent again by itself (chatPump), also when the connection
     was gone for a while, and arrives once however often it was sent (its number n: the server and the others know it).
     In the end it says so and one press tries again. The chat stays through a dropped connection (chatRoom); what others
     wrote meanwhile is not kept anywhere, and a line says that.
   - On screen: a few faint lines at the lower left that fade away (no box over the game), the chat panel (96f)
     for the whole conversation, and on a keyboard Enter for a quick line without stopping. */
const VC0 = {chat: 1, feed: 1, pop: 0, dm: 1, voice: 1, mode: 'ptt', key: '', ckey: '', sens: .5, vol: 1, mask: 'off', lobby: 1, ec: 1};
/* what a player under 18 does not have, whatever the settings say (they come back as they were with a parent's code) */
const VC_ADULT = {chat: 1, feed: 1, pop: 1, dm: 1, voice: 1};
const vcs = k => k in VC_ADULT && ageMinor() ? false : (S.vc && typeof S.vc == 'object' && k in S.vc ? S.vc : VC0)[k];
function vcSet(k, v) { S.vc = {...(S.vc && typeof S.vc == 'object' ? S.vc : {}), [k]: v}; saveAll() }
const CHAT = {code: '', L: [], unread: 0, seq: 0, quick: false, err: '', got: [], out: [], down: 0};
/* the game I am in with other people (not alone, not offline) */
const gameCode = () => Net.kind == 'online' && !LB.solo && LB.code && (LB.host || LB.in) && Net.room == LB.code ? LB.code : '';
/* ... as far as chat and voice go: never under 18 */
const chatGame = () => ageMinor() ? '' : gameCode();
/* ... and for writing and reading: the same game too while the connection is only gone for a moment, or while we are being let back in */
const chatRoom = () => ageMinor() ? '' : gameCode() || (CHAT.code && !LB.solo && !LB.gone && LB.code == CHAT.code && Net.room == CHAT.code ? CHAT.code : '');
/* who a connection is: name and friend code from the lobby list, else from their person in the night */
function chatWho(id) {
  const p = LB.players.find(p => p.id == id), e = typeof G != 'undefined' && G.ents ? G.ents.find(e => e.own == id) : null;
  return {id, name: cleanName((p && p.name) || (e && e.name) || '') || 'Someone', fc: p && /^[A-Z0-9]{6}$/.test(String(p.fc)) ? p.fc : '', e};
}
/* per-person choices (mute chat, mute voice, voice volume), kept on this device by friend code (or for this game) */
const PPL = {m: store.get('ppl', {})};
const pplKey = id => { const w = chatWho(id); return w.fc ? 'f' + w.fc : 's' + id };
const pplGet = (id, k) => { const o = PPL.m[pplKey(id)]; return o ? o[k] : undefined };
function pplSet(id, k, v) {
  const key = pplKey(id), o = PPL.m[key] = {...(PPL.m[key] || {}), [k]: v, at: Date.now()};
  if (v == null || v === 0 && k != 'vol') delete o[k];
  const keys = Object.keys(PPL.m); if (keys.length > 300) for (const x of keys.sort((a, b) => (PPL.m[a].at || 0) - (PPL.m[b].at || 0)).slice(0, keys.length - 300)) delete PPL.m[x];
  store.set('ppl', PPL.m);
}
/* in a night and dead, or only watching: no chat, no voice, no phone (owner msg 132) */
const chatNight = () => typeof G != 'undefined' && !!G.setup && G.phase != 'menu' && !G.winner && (G.phase == 'play' || G.phase == 'cut');
const chatDead = () => chatNight() && (!G.me || !alive(G.me));
/* I play a monster in this night: no game chat, no voice, no phone (owner msg 94) */
const chatMon = () => chatNight() && !!G.me && !!G.me.mon;
/* the host tells the server who is dead or watching in a night ('lob'), so the server itself refuses their lines
   (a changed page cannot send them): everyone in the game without a living person */
function chatDeadIds() {
  if (!chatNight() || !G.ents) return [];
  return LB.players.filter(p => { const e = p.id == Net.id ? G.me : G.ents.find(e => e.own == p.id); return !e || !alive(e) }).map(p => p.id);
}
/* ... and who plays a monster (every entity with e.mon; the server keeps them out of chat and voice in a night) */
function chatMonIds() {
  if (!chatNight() || !G.ents) return [];
  return LB.players.filter(p => { const e = p.id == Net.id ? G.me : G.ents.find(e => e.own == p.id); return e && e.mon }).map(p => p.id);
}
/* the host says so as soon as it changes, not only every few seconds */
setInterval(() => {
  if (!LB.host || LB.solo || !gameCode()) return;   // (a host under 18 says it too: the others may chat)
  const k = chatDeadIds().join() + '|' + chatMonIds().join();
  if (k != (CHAT.deadK || '')) { CHAT.deadK = k; if (typeof pushLobby == 'function') pushLobby() }
}, 400);
const CHAT_OUT = 'You can talk again when the night is over.';
/* can I chat in this game right now, and if not, why */
function chatWhy() {
  if (!chatRoom()) return 'Chat is for games with other people.';
  if (chatMon()) return 'Monsters do not talk. Your roar is your only voice tonight.';
  const a = ageState();
  if (a != 'a') return 'Answer one question first: are you 18 or older?';
  if (!vcs('chat')) return 'Game chat is off in Settings.';
  if (chatDead()) return CHAT_OUT;
  return '';
}
function chatAdd(o) {
  o.at = o.at || Date.now(); o.n = o.n || 'x' + rid(5); CHAT.L.push(o); if (CHAT.L.length > 200) CHAT.L.splice(0, CHAT.L.length - 200);
  if (!o.me && !chpOpen('game')) CHAT.unread++;
  chatFeed(o); chatChanged();
  return o;
}
/* send a line; returns '' or why it was not sent (the text stays in the box to fix) */
function chatSend(text) {
  const why = chatWhy(); if (why) return why;
  const x = limitText(text, CHAT_MAX); if (!x) return '';
  const p = piiFind(x);
  if (p) return 'Not sent: that looks like ' + p.why + '. Personal details stay out of chat, to keep everyone safe.';
  const n = 'c' + (++CHAT.seq).toString(36) + rid(5), l = {me: 1, id: Net.id, name: cleanName(ME.name) || 'You', x, k: 'all', n, st: 'send', tries: 0, next: 0};
  chatAdd(l); chatPump();
  return '';
}
const NO_NET = 'Not sent: no connection.';
/* a line did not go, and nobody is looking at it: said once (id: the friend it was for) */
function chatFail(l, id) { if (l.st == 'err' && !chpOpen(id ? 'dm' : 'game', id) && !(PH.st != 'down' && (PH.thread || '') == (id || ''))) toast('Your last message was not sent. Open the chat to see it.', 4, 1) }
/* hand it to the server, and when to try again if nothing is heard */
const CHAT_AGAIN = [2500, 3000, 4000, 5000];
/* (no more at once than the server takes from one person: what was written without a connection would run into its limit for spam) */
const chatPace = () => { const now = Date.now(); CHAT.out = CHAT.out.filter(t => now - t < 8500); return CHAT.out.length < 5 };
function chatPut(l) {
  if (!chatGame() || !chatPace()) return;   // (it waits for the connection)
  CHAT.out.push(Date.now()); l.next = Date.now() + (CHAT_AGAIN[l.tries++] || 6000); Net.send('chat', {x: l.x, k: 'all', n: l.n});
}
/* is it taking long: the line says what it waits for */
const chatSlow = l => l.st != 'send' ? '' : Net.kind != 'online' ? 'Waiting for the connection' : Date.now() - (l.t0 || l.at) > 3000 ? 'Sending...' : '';
/* lines on their way: sent again until the server answers, one at a time and in their order; about half a minute with a connection */
function chatPump() {
  const now = Date.now(), W = CHAT.L.filter(l => l.me && l.st == 'send'); if (!W.length) return;
  /* dead, or a monster: what was still on its way does not go any more */
  if (chatMon() || G.me && chatDead()) { for (const l of W) Object.assign(l, {st: 'err', net: 1, auto: 1, err: 'Not sent. ' + (chatMon() ? 'Monsters do not talk.' : CHAT_OUT)}); chatChanged(); return }
  const l = W[0], why = W.map(chatSlow).join();
  if (chatGame() && now >= l.next) { if (l.tries > 7) { l.st = 'err'; l.err = NO_NET; l.net = 1; chatFail(l); chatChanged(); return } chatPut(l) }
  if (why != CHAT.slow) { CHAT.slow = why; chatChanged() }
}
setInterval(chatPump, 500);
/* one press: a line that did not go (or all of them that a second try can help) goes again */
const chatFailed = L => L.filter(l => l.me && l.st == 'err' && l.net);
function chatRetry(l) { const no = chatWhy(); if (no) { toast(no, 4, 1); return } for (const x of l ? [l] : chatFailed(CHAT.L)) Object.assign(x, {st: 'send', err: '', net: 0, tries: 0, next: 0, t0: Date.now()}); chatPump(); chatChanged() }
const CHAT_ERR = {banned: 'Game chat is closed to you after reports from other players.', minor: 'Not sent.', age: 'Answer the age question first.', sign: 'Still signing in. Try again in a moment.',
  dead: CHAT_OUT, mon: 'Monsters do not talk. Your roar is your only voice tonight.', off: 'Chat is not available on this server right now.', pii: 'Not sent: that looks like personal details.'};
Net.on.chat = m => {
  if (m.from == 'server') {
    const l = CHAT.L.find(l => l.n == m.n && l.me); if (!l || l.st == 'ok') return;
    /* (just back, and the server does not know yet who we are: it goes again in a moment) */
    if (m.err == 'sign' && l.tries < 7) { l.next = Math.min(l.next, Date.now() + 1500); return }
    if (m.ok) { l.st = 'ok'; l.err = ''; l.got = m.got } else { l.st = 'err'; l.net = m.err == 'no' || m.err == 'sign' ? 1 : 0; l.err = m.err == 'pii' && m.k ? 'Not sent: that looks like ' + (PII_WHY[m.k] || 'personal details') + '.' : CHAT_ERR[m.err] || 'Not sent.'; if (m.err == 'pii') chatBack(l.x); chatFail(l) }
    chatPump(); chatChanged(); return;
  }
  if (m.code != chatGame() || ageState() != 'a' || !vcs('chat') || chatMon()) return;
  /* the same line again: its writer's page heard no answer the first time */
  const k = m.from + ' ' + m.n; if (m.n && CHAT.got.includes(k)) return; CHAT.got.push(k); if (CHAT.got.length > 300) CHAT.got.shift();
  if (pplGet(m.from, 'mc')) return;
  const w = chatWho(m.from);
  chatAdd({id: m.from, name: w.name, fc: w.fc, x: limitText(m.x, CHAT_MAX), k: 'all', at: Date.now()});
  if (!chpOpen('game') && !(typeof phNight == 'function' && phNight()) && typeof sfx == 'function' && AU.ctx) sfx('click', null, .25);   // in a night the phone beeps (96h)
};
/* the words of a line the server would not take go back into the box you write in, if nothing new stands there */
function chatBack(x) {
  const i = !$('chP').hidden ? CHP.tab == 'game' && $('chPB').querySelector('input.chin') : PH.st != 'down' && !PH.thread && $('phI');
  if (i && !i.value) { i.value = x; i._back = 1; i.dispatchEvent(new Event('input', {bubbles: true})) }
}
/* who wrote it: somebody who came in a moment ago may get their name only after their first words */
const chatName = l => { if (!l.me && l.name == 'Someone') { const w = chatWho(l.id); l.name = w.name; l.fc = w.fc } return l.name };
/* a new game, or none: the old game's chat is gone */
setInterval(() => {
  const c = chatRoom();
  /* the connection went and came back: lines that failed for want of it go once more, and a line says that something may be missing */
  if (CHAT.kind != Net.kind) { CHAT.kind = Net.kind; chatChanged() }
  if (c && Net.kind != 'online') CHAT.down = CHAT.down || Date.now();
  else if (CHAT.down && (!c || chatGame())) {
    CHAT.down = 0;
    if (c) {
      for (const l of CHAT.L) if (l.me && l.st == 'send') Object.assign(l, {tries: 0, next: 0}); else if (l.me && l.st == 'err' && l.net && !l.auto) Object.assign(l, {st: 'send', err: '', net: 0, auto: 1, tries: 0, next: 0, t0: Date.now()});
      const o = {sys: 1, id: '', at: Date.now(), n: 'y' + rid(5), x: 'You were cut off for a moment. What others wrote then is not here.'}, last = CHAT.L[CHAT.L.length - 1];
      if (LB.players.length > 1 && !chatWhy()) { if (last && last.sys) CHAT.L.pop(); CHAT.L.push(o) }
      chatPump(); chatChanged();
    }
  }
  if (c != CHAT.code) { if (CHAT.L.some(l => l.me && l.st == 'send' && Date.now() - l.at > 1500)) toast('What you wrote last was not sent: that game is gone.', 4);
    CHAT.code = c; CHAT.L = []; CHAT.got = []; CHAT.unread = 0; const f = $('chF'); if (f) f.textContent = ''; chatChanged() }
  /* a monster's night starts: nothing of the hunters' talk stays on its screen, and its chat closes */
  const mon = chatMon();
  if (mon && !CHAT.mon) { const f = $('chF'); if (f) f.textContent = ''; if (CHAT.quick) chatQuick(false); if (typeof chpClose == 'function') chpClose(); CHAT.unread = 0 }
  CHAT.mon = mon;
  /* the night begins under an open panel: from here on the chat is the phone in your hand, with what you were writing on it */
  const night = typeof phNight == 'function' && phNight();
  if (night && !CHAT.night && !mon && !$('chP').hidden && $('pause').hidden) {
    const i = $('chPB').querySelector('input.chin'), x = i ? i.value : '', to = CHP.tab == 'friends' && CHP.thread || '';
    chpClose(); PH.night = phNightId(); if (x && !to) $('phI').value = limitText(x, CHAT_MAX); else if (x) { PH.drafts[to] = x; PH.back = to }
  }
  CHAT.night = night;
  if (CHAT.L.some(l => !l.me && !l.sys && l.name == 'Someone' && chatName(l) != 'Someone')) chatChanged();   // (their name is here now)
  chatButtons();
}, 400);
/* something changed: redraw what shows it */
function chatChanged() { if (typeof chpDraw == 'function' && chpOpen()) chpDraw(); if (typeof phDraw == 'function') phDraw(); chatButtons() }
/* lines as other people see them: their text through your family-friendly filter */
const chatText = l => l.me ? l.x : cleanText(l.x, CHAT_MAX);

/* ---------- the fading lines at the lower left ---------- */
{
  const f = el('div'); f.id = 'chF'; f.setAttribute('aria-live', 'polite'); f.setAttribute('role', 'log'); document.body.append(f);
  const q = el('form'); q.id = 'chQ'; q.hidden = true; q.setAttribute('autocomplete', 'off');
  const i = el('input'); i.type = 'text'; i.maxLength = CHAT_MAX; i.id = 'chQi'; i.setAttribute('aria-label', 'Say something to everyone in this game'); i.setAttribute('enterkeyhint', 'send'); i.spellcheck = true;
  const hint = el('span', 'chqh', ''); hint.id = 'chQh';
  q.append(el('b', 'chqk', 'Say'), i, hint); document.body.append(q);
}
function chatFeed(l) {
  /* never over the game (owner msg 116): in a night the phone has it (96h), behind the chat button's number (96f) */
  if (chatNight()) { if (typeof phLine == 'function') phLine(l); return }
  const f = $('chF'); if (!f || !vcs('feed') || chpOpen()) return;
  const p = el('p', 'chl' + (l.me ? ' me' : ''));
  p.append(frName(el('b', null, chatName(l)), l.me ? '' : chatWho(l.id).fc || l.fc), document.createTextNode(' ' + chatText(l)));
  f.append(p); while (f.children.length > 6) f.firstChild.remove();
  setTimeout(() => p.classList.add('old'), 9000); setTimeout(() => p.remove(), 11000);
}
/* the quick line on a keyboard: Enter during a night, type, Enter sends, Esc cancels. The game keeps running. */
function chatQuick(on) {
  if (on && ageMinor()) return;
  const q = $('chQ'), i = $('chQi');
  if (on) {
    const why = chatWhy(); if (why) { toast(why, 4, 1); return }
    CHAT.quick = true; q.hidden = false; i.value = ''; $('chQh').textContent = 'Enter to send, Esc to cancel';
    bindFree();
    setTimeout(() => i.focus({preventScroll: true}), 0);
  } else { CHAT.quick = false; q.hidden = true; i.value = ''; i.blur(); $('chQh').textContent = '' }
}
$('chQ').onsubmit = e => {
  e.preventDefault();
  const i = $('chQi'), why = chatSend(i.value);
  if (why) { $('chQh').textContent = why; $('chQ').classList.add('bad'); setTimeout(() => $('chQ').classList.remove('bad'), 1200); return }
  chatQuick(false);
};
$('chQi').addEventListener('keydown', e => { if (e.code == 'Escape') { e.preventDefault(); e.stopPropagation(); chatQuick(false) } e.stopPropagation() });
$('chQi').addEventListener('blur', () => setTimeout(() => { if (CHAT.quick && document.activeElement != $('chQi')) chatQuick(false) }, 120));
/* the phone's key or button (Enter, View; Settings, Controls: 81-binds) */
function phoneKey() {
  if (CHAT.quick || !chatRoom() && (!chatNight() || chatMon())) return;   // (in a night it also comes out with nobody to write to: 96h)
  /* in a night: the phone in your hand (96h); a second press while it is held types */
  if (typeof phOpen == 'function' && chatNight()) phOpen('type'); else chatQuick(true);
}
