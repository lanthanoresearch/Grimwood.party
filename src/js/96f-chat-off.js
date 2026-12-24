/* ===== Text chat and voices, each off completely (docs/work/hunt-chat.md, owner message 151) =====
   Two switches at the top of Settings, Voice and chat (96f-chat-panel drawVoiceSet), for this device, at once, in a
   game too. Off is off: with Text chat off no line or friend's message is shown, counted or heard, and there is no chat
   button, no phone and no chat key; with Voices off nobody is heard, no connection is made, the microphone stays shut
   and there is no mic button. Everything else asks textOn() and voicesOn() (96b); this file is the switching itself.
   - A friend's message that comes in meanwhile is kept, unseen (it may be the only copy), and waits as unread for the
     day text chat is on again. Lines of the game are not kept.
   - The others are told, so silence is no mystery: a small 'vs' message says who has text or voices off, and their
     row in the list says so (hasOff). A friend who writes gets the same word back ('dm' off, server/chat.js).
   - Block and report stay within reach: with no chat to open, the button in the lobby is People. */
const CHOFF = {has: new Map(), saidAt: 0, said: ''};
function textSet(v) {
  vcSet('text', v ? 1 : 0);
  if (!v) {
    CHAT.L = []; CHAT.unread = 0; const f = $('chF'); if (f) f.textContent = '';
    chatQuick(false); chpClose(); if (typeof phClose == 'function') { phClose(); phPop() }
    /* a card about a message that is still up goes too */
    if (typeof ncDrop == 'function') for (const id in DM.unread) ncDrop('dm' + id);
  }
  offSay(1); chatChanged();
}
function voicesSet(v) {
  vcSet('voice', v ? 1 : 0); VC.err = '';
  if (!v) voiceStop();   // now, not at the next look (vTick)
  offSay(1); vMeUI();
}
/* tell the others in this game what I have off: on a change, for someone new, and now and then (nothing while all is on) */
function offSay(now) {
  if (!chatGame() || Net.kind != 'online' || ageState() != 'a' || chatMon()) return;
  const k = (gameTextOn() ? 1 : 0) + '' + (voicesOn() ? 1 : 0), who = LB.players.map(p => p.id).join();
  if (!now && (k == '11' && CHOFF.said.slice(0, 2) == '11' || CHOFF.said == k + who && Date.now() - CHOFF.saidAt < 15e3)) return;
  if (!CHOFF.said && k == '11') { CHOFF.said = k; return }
  CHOFF.said = k + who; CHOFF.saidAt = Date.now();
  Net.send('vs', {on: VC.live ? 1 : 0, t: VC.talk ? 1 : 0, ...offWords()});
}
/* what goes along with every 'vs' of mine (96e vSay): 1 for what is off */
const offWords = () => ({...(gameTextOn() ? {} : {xo: 1}), ...(voicesOn() ? {} : {vo: 1})});
setInterval(() => { if (!chatGame()) { CHOFF.said = ''; if (CHOFF.has.size) CHOFF.has.clear(); return } offSay(0) }, 1000);
{ const f0 = Net.on.vs; Net.on.vs = m => {
  const o = {x: m.xo ? 1 : 0, v: m.vo ? 1 : 0}, w = CHOFF.has.get(m.from);
  if (o.x || o.v) CHOFF.has.set(m.from, o); else CHOFF.has.delete(m.from);
  if ((w ? w.x + 2 * w.v : 0) != o.x + 2 * o.v && $('chP') && !$('chP').hidden) chpDraw();
  f0(m);
} }
/* what this person has off, in words ('' when nothing) */
function hasOff(id) { const o = CHOFF.has.get(id); return !o ? '' : o.x && o.v ? 'Chat and voices off' : o.x ? 'Text chat off' : 'Voices off' }
/* everyone else here has text chat off: a line I write reaches nobody */
const allTextOff = () => { const L = LB.players.filter(p => p.id != Net.id); return L.length > 0 && L.every(p => (CHOFF.has.get(p.id) || {}).x) };

/* ---------- the two switches ---------- */
function bigSwitches() {
  const w = el('div', 'offsw');
  const mk = (name, icOn, icOff, on, set, yes, no) => {
    const b = el('button', 'offb'); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !!on);
    b.innerHTML = '<span class="offi">' + svg(on ? icOn : icOff) + '</span>';
    const t = el('span', 'offt'); t.append(el('b', null, name), el('small', null, on ? yes : no)); b.append(t, el('i'));
    b.setAttribute('aria-label', name); b.onclick = () => { set(!on); drawSet() }; return b;
  };
  w.append(mk('Text chat', 'chat', 'hush', textOn(), textSet, 'On', 'Off: no messages at all'),
    mk('Voices', 'spk', 'spkx', voicesOn(), voicesSet, 'On', 'Off: you hear nobody'));
  return w;
}
const cleanChatCtl = () => togCtl('Clean up chat', chatCleanOn(), v => { S.ffc = v; saveAll(); chatChanged() }, 'Rude words in chat and messages show as dashes.');
