/* ===== Game chat (owner msg 87) =====
   Text chat with everyone in your game: in the lobby, during a night, on the results. It lives only in the pages
   of the people playing (the server passes each line on and forgets it), and when you leave the game, or the game
   closes, its chat is gone.
   - Adults only (96a-age): a minor never sees game chat and cannot send it; the server enforces the same.
   - Personal details (phone numbers, emails, addresses, links, handles on other apps) are stopped before sending
     (piiFind, 71-filter) and again by the server. Other people's lines show through the family-friendly filter.
   - Mute and block per person (96f-chat-panel); muted lines never show.
   - During a night the dead talk among themselves: their lines reach only the dead (and everyone on the results).
   - On screen: a few faint lines at the lower left that fade away (no box over the game), the chat panel (96f)
     for the whole conversation, and on a keyboard Enter for a quick line without stopping. */
const VC0 = {chat: 1, feed: 1, dm: 1, voice: 1, mode: 'ptt', key: '', ckey: '', sens: .5, vol: 1, mask: 'off', lobby: 1, ec: 1};
const vcs = k => (S.vc && typeof S.vc == 'object' && k in S.vc ? S.vc : VC0)[k];
function vcSet(k, v) { S.vc = {...(S.vc && typeof S.vc == 'object' ? S.vc : {}), [k]: v}; saveAll() }
const CHAT = {code: '', L: [], unread: 0, seq: 0, quick: false, err: ''};
/* the game I am in with other people (not alone, not offline) */
const chatGame = () => Net.kind == 'online' && !LB.solo && LB.code && (LB.host || LB.in) && Net.room == LB.code ? LB.code : '';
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
/* in a night and dead (watching): your lines go to the dead only */
const chatNight = () => typeof G != 'undefined' && !!G.setup && G.phase != 'menu' && !G.winner && (G.phase == 'play' || G.phase == 'cut');
const chatDead = () => chatNight() && !!G.me && !alive(G.me);
const chatCanSee = k => k != 'dead' || !chatNight() || !G.me || !alive(G.me);
/* the host tells the server who is dead or watching in a night ('lob'), so the server itself keeps the dead's lines
   from the living (a changed page cannot read them): everyone in the game without a living person */
function chatDeadIds() {
  if (!chatNight() || !G.ents) return [];
  return LB.players.filter(p => { const e = p.id == Net.id ? G.me : G.ents.find(e => e.own == p.id); return !e || !alive(e) }).map(p => p.id);
}
/* the host says so as soon as it changes, not only every few seconds */
setInterval(() => {
  if (!LB.host || LB.solo || !chatGame()) return;
  const k = chatDeadIds().join();
  if (k != (CHAT.deadK || '')) { CHAT.deadK = k; if (typeof pushLobby == 'function') pushLobby() }
}, 400);
/* can I chat in this game right now, and if not, why */
function chatWhy() {
  if (!chatGame()) return 'Chat is for games with other people.';
  const a = ageState();
  if (a == 'm') return 'Game chat is for players 18 and over. You can message your friends.';
  if (!a) return 'Answer one question first: are you 18 or older?';
  if (!vcs('chat')) return 'Game chat is off in Settings.';
  return '';
}
function chatAdd(o) {
  o.at = o.at || Date.now(); CHAT.L.push(o); if (CHAT.L.length > 200) CHAT.L.splice(0, CHAT.L.length - 200);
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
  const n = 'c' + (++CHAT.seq).toString(36) + rid(3), k = chatDead() ? 'dead' : 'all';
  chatAdd({me: 1, id: Net.id, name: cleanName(ME.name) || 'You', x, k, n, st: 'send'});
  Net.send('chat', {x, k, n});
  setTimeout(() => { const l = CHAT.L.find(l => l.n == n); if (l && l.st == 'send') { l.st = 'err'; l.err = 'Not sent: no answer from the server.'; chatChanged() } }, 8000);
  return '';
}
const CHAT_ERR = {banned: 'Game chat is closed to you after reports from other players.', minor: 'Game chat is for players 18 and over.', age: 'Answer the age question first (Settings, Voice and chat).', sign: 'Still signing in. Try again in a moment.',
  fast: 'Slow down a little.', off: 'Chat is not available on this server right now.', pii: 'Not sent: that looks like personal details.'};
Net.on.chat = m => {
  if (m.from == 'server') {
    const l = CHAT.L.find(l => l.n == m.n && l.me); if (!l) return;
    if (m.ok) { l.st = 'ok'; l.got = m.got } else { l.st = 'err'; l.err = m.err == 'pii' && m.k ? 'Not sent: that looks like ' + (PII_WHY[m.k] || 'personal details') + '.' : CHAT_ERR[m.err] || 'Not sent.' }
    chatChanged(); return;
  }
  if (m.code != chatGame() || ageState() != 'a' || !vcs('chat')) return;
  if (pplGet(m.from, 'mc') || !chatCanSee(m.k)) return;
  const w = chatWho(m.from);
  chatAdd({id: m.from, name: w.name, fc: w.fc, x: limitText(m.x, CHAT_MAX), k: m.k == 'dead' ? 'dead' : 'all', at: Date.now()});
  if (!chpOpen('game') && typeof sfx == 'function' && AU.ctx) sfx('click', null, .25);
};
/* a new game, or none: the old game's chat is gone */
setInterval(() => {
  const c = chatGame();
  if (c != CHAT.code) { CHAT.code = c; CHAT.L = []; CHAT.unread = 0; const f = $('chF'); if (f) f.textContent = ''; chatChanged() }
  chatButtons();
}, 400);
/* something changed: redraw what shows it */
function chatChanged() { if (typeof chpDraw == 'function' && chpOpen()) chpDraw(); chatButtons() }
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
  const f = $('chF'); if (!f || !vcs('feed') || chpOpen()) return;
  const p = el('p', 'chl' + (l.k == 'dead' ? ' dead' : '') + (l.me ? ' me' : ''));
  p.append(el('b', null, l.name), document.createTextNode(' ' + chatText(l)));
  if (l.k == 'dead') p.prepend(el('i', null, 'dead '));
  f.append(p); while (f.children.length > 6) f.firstChild.remove();
  setTimeout(() => p.classList.add('old'), 9000); setTimeout(() => p.remove(), 11000);
}
/* the quick line on a keyboard: Enter during a night, type, Enter sends, Esc cancels. The game keeps running. */
function chatQuick(on) {
  const q = $('chQ'), i = $('chQi');
  if (on) {
    const why = chatWhy(); if (why) { toast(why, 4); return }
    CHAT.quick = true; q.hidden = false; i.value = ''; $('chQh').textContent = chatDead() ? 'Only the dead hear you' : 'Enter to send, Esc to cancel';
    q.classList.toggle('dead', chatDead());
    if (typeof IN != 'undefined') bindFree();
    setTimeout(() => i.focus({preventScroll: true}), 0);
  } else { CHAT.quick = false; q.hidden = true; i.blur(); $('chQh').textContent = '' }
}
$('chQ').onsubmit = e => {
  e.preventDefault();
  const i = $('chQi'), why = chatSend(i.value);
  if (why) { $('chQh').textContent = why; $('chQ').classList.add('bad'); setTimeout(() => $('chQ').classList.remove('bad'), 1200); return }
  chatQuick(false);
};
$('chQi').addEventListener('keydown', e => { if (e.code == 'Escape') { e.preventDefault(); e.stopPropagation(); chatQuick(false) } e.stopPropagation() });
$('chQi').addEventListener('blur', () => setTimeout(() => { if (CHAT.quick && document.activeElement != $('chQi')) chatQuick(false) }, 120));
/* the chat key (Enter, unless the keyboard layout uses it: then Y) */
const chatKey = () => vcs('ckey') || (Object.values(S.keys).includes('Enter') ? 'KeyY' : 'Enter');
addEventListener('keydown', e => {
  if (e.code != chatKey() || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  const t = e.target; if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable)) return;
  if (typeof playing != 'function' || !playing() || paused || uiBlocked() || CHAT.quick || !chatGame()) return;
  e.preventDefault(); e.stopImmediatePropagation(); chatQuick(true);
}, true);
