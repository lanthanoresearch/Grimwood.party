/* ===== What's new: the menu's tile, the page, and the note after an update (the words are in 96d-news.js) =====
   - The main menu shows the latest update's title in a small tile (an ember dot while it is unread); it opens the page.
   - The page lists every update, newest first. Back, Esc, the controller's B and the browser's Back close it (98-back).
   - After an update, a returning player gets a short note on the main menu, once: the newest update's points, a way to
     the page, and "Don't show this again". New players never get it (there is nothing "new" to them yet).
   Stored on the device: 'newsSeen' (the id of the newest update this player has been shown) and 'newsOff'. */
const NEWSP = {seen: store.get('newsSeen', null), off: !!store.get('newsOff', false), seenWas: null, t: 0, tries: 0, ret: null};

/* "December 22, 2026" in the player's language (the date is a day, not a moment: read it at noon so no zone moves it) */
const newsDay = (d, o) => { try { return new Date(d + 'T12:00:00').toLocaleDateString(undefined, o || {year: 'numeric', month: 'long', day: 'numeric'}) } catch (e) { return d } };
/* the updates newer than the one a player last saw. Never having seen one (everyone who played before this page
   existed) means only the newest: there is no telling which of the older ones they lived through. */
const newsAfter = seen => { if (seen == null) return newsFor(NEWS).slice(0, 1); const i = NEWS.findIndex(n => n.id == seen); return newsFor(i < 0 ? NEWS : NEWS.slice(0, i)) };
/* the news a player under 18 reads: nothing about chat, voices, messages or who is 18 (owner msg 183: they are never told
   of something they do not have). A line that mentions it goes, a title too, an update with nothing left as well */
const NEWS_ADULT = /\b(chat\w*|voices?|messag\w*|talk\w*|mic|microphone|18|parents?|blood|gore|phone (to|into|goes|in your|numbers)|open your phone|its screen|same phone|old mobile|worn old)\b/i;
function newsFor(L) {
  if (!ageMinor()) return L.slice();
  return L.map(n => ({...n, title: NEWS_ADULT.test(n.title) ? 'Small things' : n.title, items: n.items.filter(t => !NEWS_ADULT.test(t))})).filter(n => n.items.length);
}
const newsUnseen = () => newsAfter(NEWSP.seen);
/* small counts in words, the way the rest of the note reads */
const newsNum = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || String(n);
const newsCap = t => t.charAt(0).toUpperCase() + t.slice(1);
function newsMarkSeen() {
  if (!NEWS.length || NEWSP.seen == NEWS[0].id) return;
  NEWSP.seen = NEWS[0].id; store.set('newsSeen', NEWSP.seen); newsTile();
}

/* ---------- the tile on the main menu ---------- */
function newsTile() {
  const n = newsFor(NEWS)[0], b = $('bNews'); if (!b) return;
  b.hidden = !n; if (!n) return;
  $('newsHd').textContent = n.title;
  $('newsDt').textContent = newsDay(n.date, {month: 'short', day: 'numeric'});
  const unread = newsUnseen().length > 0;
  $('newsDot').hidden = !unread;
  b.setAttribute('aria-label', 'What\'s new: ' + n.title + (unread ? '. New.' : ''));
}

/* ---------- the page ---------- */
function newsOpen(was) {
  try { audioInit() } catch (e) {}
  if (typeof freePtr == 'function') freePtr();
  if (DLG.on) dlgClose(true);
  /* what was new when the page opened keeps its New mark this time */
  NEWSP.seenWas = was !== undefined ? was : NEWSP.seen;
  newsDraw();
  $('news').hidden = false;
  $('newsL').scrollTop = 0;
  newsMarkSeen();
  /* at once, or a quick press lands on something else first; and again if whatever closed just now took it back */
  if (DEV != 'touch') { const f = () => $('news').hidden || $('news').contains(document.activeElement) || $('bNewsX').focus({preventScroll: true}); f(); setTimeout(f, 30) }
}
function newsClose() {
  if ($('news').hidden) return;
  $('news').hidden = true;
  if (DEV != 'touch' && !$('menu').hidden) { const b = $('bNews'); b && !b.hidden && b.focus({preventScroll: true}) }
}
function newsDraw() {
  const L = $('newsL'); L.textContent = '';
  /* New: what came since they last looked (a brand-new player has nothing New, only the Latest) */
  const fresh = new Set(NEWSP.seenWas == null && !newsReturning() ? [] : newsAfter(NEWSP.seenWas).map(n => n.id));
  newsFor(NEWS).forEach((n, i) => {
    const a = el('article', 'nwr' + (i == 0 ? ' top' : '')); a.setAttribute('role', 'listitem');
    const side = el('div', 'nwd');
    side.append(el('time', null, newsDay(n.date)));
    if (fresh.has(n.id)) side.append(el('em', 'nwnew', 'New'));
    else if (i == 0) side.append(el('em', 'nwlat', 'Latest'));
    side.querySelector('time').dateTime = n.date;
    const body = el('div', 'nwb');
    body.append(el('h3', null, n.title));
    const ul = el('ul');
    for (const t of n.items) ul.append(el('li', null, t));
    body.append(ul);
    a.append(side, body);
    L.append(a);
  });
}
$('bNews').onclick = () => newsOpen();
$('bNewsX').onclick = () => newsClose();
/* Esc closes the page (before anything under it sees the key) */
addEventListener('keydown', e => {
  if (e.code != 'Escape' || $('news').hidden || !$('more').hidden || DLG.on) return;
  e.preventDefault(); e.stopImmediatePropagation(); newsClose();
}, true);
/* a night started under it (an invite accepted, a party leader starting): the page goes */
setInterval(() => { if (!$('news').hidden && G.phase != 'menu') newsClose() }, 300);

/* ---------- the note after an update ---------- */
/* has this person played here before? (a night in their history, or anything unlocked) */
const newsPlayed = () => !!(store.get('hist', null) || store.get('match', null) || Object.keys(store.get('ach', {}) || {}).length || +((store.get('achc', {}) || {}).nights) > 0);
/* decided as the page loads, before this visit itself writes anything (an achievement for changing a look, say):
   a first visit stays a first visit */
NEWSP.ret = newsPlayed();
const newsReturning = () => NEWSP.ret;
/* quiet on the main menu: nothing loading, no warning, no dialog or page over it, not customizing */
function newsCalm() {
  if (G.phase != 'menu' || $('menu').hidden || $('mHome').hidden || !$('load').hidden || !$('warn').hidden || DLG.on) return false;
  for (const id of ['play', 'lobby', 'hist', 'wait', 'line', 'set', 'adv', 'fr', 'ach', 'news', 'more', 'how', 'edit', 'cust']) { const e = $(id); if (e && !e.hidden) return false }
  const u = $('upd'); if (u && !u.hidden) return false;
  return true;
}
function newsPopup(force) {
  const n = newsFor(NEWS)[0]; if (!n) return false;
  if (!force && (NEWSP.off || !newsUnseen().length)) return false;
  const was = NEWSP.seen, unseen = newsUnseen(), more = max(0, unseen.length - 1);
  const B = el('div', 'nwpop');
  B.append(el('p', 'nwk', 'Updated ' + newsDay(n.date)), el('h3', null, n.title));
  const ul = el('ul'), MAXI = matchMedia('(max-height:500px)').matches ? 3 : 4;   // a phone held sideways has room for three
  for (const t of n.items.slice(0, MAXI)) ul.append(el('li', null, t));
  B.append(ul);
  const extra = n.items.length - MAXI;
  if (extra > 0 || more) B.append(el('p', 'nwmore', [extra > 0 ? 'And ' + newsNum(extra) + ' more in this update.' : '', more ? newsCap(newsNum(more)) + (more == 1 ? ' earlier update' : ' earlier updates') + ' since you last played.' : ''].filter(Boolean).join(' ')));
  /* the check box: a real button, so keys, touch and the controller all reach it */
  const ck = el('button', 'nwck'); ck.type = 'button'; ck.setAttribute('role', 'checkbox'); ck.setAttribute('aria-checked', 'false');
  ck.innerHTML = '<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5.5 12.5 4.2 4.2 8.8-9.4"/></svg></i>';
  ck.append(el('span', null, 'Don\'t show this again'));
  ck.onclick = () => ck.setAttribute('aria-checked', ck.getAttribute('aria-checked') != 'true');
  /* however it closes, it has been seen; the box decides about next time */
  const done = () => { newsMarkSeen(); NEWSP.off = ck.getAttribute('aria-checked') == 'true'; store.set('newsOff', NEWSP.off) };
  const shown = dlgOpen({title: 'What\'s new', body: B, cls: 'news', focus: 1,
    buttons: [['See all updates', 'sm', () => { done(); setTimeout(() => newsOpen(was), 0) }], ['Got it', 'big', done]], cancel: done});
  /* the box sits at the left of the buttons' row */
  if (shown) $('dlgR').prepend(ck);
  if (shown) { if (typeof achChime == 'function') try { achChime() } catch (e) {} }
  return shown;
}
/* a little after the main menu settles (and again if something else was in the way), once per page load */
function newsWatch() {
  clearInterval(NEWSP.t); newsTile();
  if (!newsUnseen().length) return;
  if (NEWSP.seen == null && !newsReturning()) { newsMarkSeen(); return }   // a new player: nothing is "new" to them
  if (NEWSP.off) return;                                                   // they asked not to see it (the tile's dot still tells them)
  let calm = 0;
  NEWSP.t = setInterval(() => {
    if (++NEWSP.tries > 600) { clearInterval(NEWSP.t); return }               // ten minutes on other screens: leave it to the tile
    calm = newsCalm() ? calm + 1 : 0;
    if (calm >= 3) { clearInterval(NEWSP.t); newsPopup() }                   // three quiet seconds on the main menu
  }, 1000);
}
newsTile();
/* not under the test harness (window.__T): scripts open it themselves */
if (!window.__T) setTimeout(newsWatch, 1500);
