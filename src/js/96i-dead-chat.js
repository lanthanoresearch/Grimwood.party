/* ===== Dead: the chat, to read (docs/work/clear-screen.md) =====
   You cannot write or talk until the night is over, or you are back in the modes that bring you back (chatWhy here, and
   server/chat.js refuses it too), and the chat and mic buttons are off, on the pause screen too (96f chatButtons). What the others write opens by itself as a window at the right side of the screen and is followed as it comes.
   It says who wrote (a tap on the name: block, report), never who is dead. It can be put away, to watch without it, and brought back: its small tab, the
   chat key, View on a controller. Where it stands: 89-screen. */
const DLOG = {open: true, dead: false, n: 0, key: '', since: 0};
/* am I dead (or only watching) in a game whose chat I can read? */
const dlogOn = () => chatDead() && G.phase == 'play' && !!chatGame() && ageState() == 'a' && !!vcs('chat') && !(G.me && G.me.mon);
{
  const W = el('section', 'dlog'); W.id = 'dlog'; W.hidden = true; W.setAttribute('role', 'log'); W.setAttribute('aria-label', 'Chat, to read'); W.setAttribute('aria-live', 'polite');
  W.innerHTML = '<header><b>Chat</b><kbd id="dlogK" hidden></kbd><button type="button" id="dlogX" aria-label="Put the chat away">' + svg('x') + '</button></header><div id="dlogL"></div><p id="dlogF"></p>';
  const T = el('button', 'dlogt'); T.id = 'dlogT'; T.type = 'button'; T.hidden = true; T.innerHTML = svg('chat') + '<span>Read the chat</span><kbd id="dlogTk" hidden></kbd><i class="badge" id="dlogN" hidden></i>';
  $('touch').after(W, T);
  /* a tap here is not a tap on the woods (that watches someone else) */
  for (const e of [W, T]) for (const ev of ['pointerdown', 'mousedown', 'click']) e.addEventListener(ev, q => q.stopPropagation());
  $('dlogX').onclick = () => dlogShow(false); T.onclick = () => dlogShow(true);
}
function dlogShow(on) { DLOG.open = on; dlogTick() }
/* a line of it, as the game chat shows it everywhere: the name, then the words through your own filter */
function dlogDraw() {
  const L = CHAT.L.slice(-60), box = $('dlogL'), k = L.length + (L.length ? '|' + (L[L.length - 1].at || 0) + L[L.length - 1].x : '') + S.txt;
  if (k == DLOG.key) return; DLOG.key = k;
  const end = box.scrollHeight - box.scrollTop - box.clientHeight < 30;   // reading further up: it stays there
  box.textContent = '';
  if (!L.length) box.append(el('p', 'dle', 'Nobody has written anything yet.'));
  for (const l of L) { const p = el('p', l.me ? 'me' : null), n = el(l.me ? 'b' : 'button', 'dlw', l.name); if (!l.me) { n.type = 'button'; n.title = 'Block or report ' + l.name; n.onclick = () => chpPerson(l.id) } p.append(n, document.createTextNode(' ' + chatText(l))); box.append(p) }
  if (end) box.scrollTop = 1e6;
}
function dlogTick() {
  const on = dlogOn(), W = $('dlog'), T = $('dlogT');
  /* the moment you die is not covered: it comes a little after */
  if (on && !DLOG.dead) { DLOG.dead = true; DLOG.open = true; DLOG.since = performance.now(); DLOG.key = '' }
  if (!on) DLOG.dead = false;
  const see = on && playing() && !paused && !$('hud').hidden && (G.me && G.me.deadT != null ? G.me.deadT > 1.8 : performance.now() - DLOG.since > 1800);
  const w = !(see && DLOG.open), t = !(see && !DLOG.open);
  if (W.hidden != w) { W.hidden = w; if (!w) DLOG.key = '' }
  if (T.hidden != t) T.hidden = t;
  if (!w) {
    dlogDraw(); CHAT.unread = 0;
    const f = chatBack() ? 'To read only, until you are back.' : 'To read only, until the night is over.', F = $('dlogF'); if (F.textContent != f) F.textContent = f;
  }
  if (see) {
    const key = DEV == 'touch' ? '' : DEV == 'pad' ? padName(padMap().phone) : keyName(chatKey()), n = DLOG.open ? 0 : CHAT.unread;
    for (const id of ['dlogK', 'dlogTk']) { const e = $(id); if (e.textContent != key) e.textContent = key; e.hidden = !key }
    $('dlogX').hidden = DEV != 'touch' && document.pointerLockElement == canvas;   // no pointer to press it with: the key says how
    const N = $('dlogN'); if (N.textContent != n) N.textContent = n; N.hidden = !n;
  }
  /* the chat button is off, and looks it */
  const B = $('chT'); if (B.disabled != on) { B.disabled = on; B.classList.toggle('dead', on) }
}
setInterval(dlogTick, 200);
/* the keys: the chat key puts it away and brings it back; the wheel, Page up and down read further up */
addEventListener('keydown', e => {
  if (!DLOG.dead || !playing() || paused || uiBlocked() || e.altKey || e.ctrlKey || e.metaKey || typing(e.target)) return;
  if (e.code == chatKey() && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); dlogShow(!DLOG.open) }
  else if (e.code == 'PageUp' || e.code == 'PageDown') { e.preventDefault(); $('dlogL').scrollTop += e.code == 'PageUp' ? -90 : 90 }
}, true);
addEventListener('wheel', e => { if (DLOG.dead && !$('dlog').hidden && playing() && !paused) $('dlogL').scrollTop += clamp(e.deltaY, -120, 120) * .6 }, {passive: true});
function dlogPad(P) {
  if (!DLOG.dead) return false;
  if (P(padMap().phone)) dlogShow(!DLOG.open);
  if (P(12) || P(13)) $('dlogL').scrollTop += P(12) ? -90 : 90;
  return false;
}
