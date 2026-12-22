/* ===== Who hosts a game, and leaving one quietly (owner message 99) =====
   Every game is shown by its name and then who hosts it ("Kestrel · Hosted by Dov", a friend marked as one), so games
   with the same name are told apart: the Open games list, the join-with-code preview, friend cards, invites and the
   Friends panel. The host's name comes from the server's room meta (server.js: host and hfc, the host's friend
   code), which follows a hand-over at once.
   Friends' presence about one game is ONE card for that game ("Bram and 2 others are in Kestrel"), never one per
   friend, and never for the game you are in or have just left: leaving your own game says one plain line ("You left.
   Bram is hosting now.") and nothing invites you back into it as if it were new. */

/* the game I am in now, and the ones I left lately (code -> when; kept over a reload): a cheap poll, and looked at
   again at every friend update */
const LEFT_QUIET = 15 * 60e3;   // the same window the server keeps for pushes (social.js LEFT_MS)
const GLEFT = {now: '', at: store.get('gleft', {})};
function gameTrack() {
  const c = myGameCode() || '';
  if (c != GLEFT.now) {
    if (GLEFT.now) {
      GLEFT.at[GLEFT.now] = Date.now();
      for (const k in GLEFT.at) if (!(Date.now() - GLEFT.at[k] < LEFT_QUIET)) delete GLEFT.at[k];
      store.set('gleft', GLEFT.at);
    }
    GLEFT.now = c;
  }
  return c;
}
setInterval(gameTrack, 400);
const justLeft = c => !!c && Date.now() - (GLEFT.at[c] || 0) < LEFT_QUIET;
/* nothing about this game should pop up: I am in it, or I just left it */
const gameIsMine = c => !!c && (c == gameTrack() || justLeft(c));

/* the host of a game (meta from the list, a peek, a friend's presence or an invite): name, and how I know them */
function hostOf(m) {
  m = m || {};
  const f = m.hfc && frByFc(m.hfc), me = m.hfc && m.hfc == ME.fc;
  return {name: me ? myName() : cleanName(f ? f.name : m.host) || '', rel: me ? 'you' : f ? 'friend' : ''};
}
/* the game's own name, else whose game it is */
const gameTitle = m => cleanTitle((m || {}).name) || (hostOf(m).name ? hostOf(m).name + "'s game" : 'A game');
/* "Hosted by Dov", in words (cards, pushes, screen readers) */
function hostTxt(m) {
  const h = hostOf(m);
  return h.name ? 'Hosted by ' + (h.rel == 'you' ? 'you' : h.name + (h.rel == 'friend' ? ' (friend)' : '')) : '';
}
/* the game's mode in a word (the open woods are their own thing) */
const modeName = m => m && MODES[m.mode] && !m.pub ? MODES[m.mode].n : '';
/* "Hosted by Dov [Friend]", as an element (the list and the preview) */
function hostEl(m) {
  const h = hostOf(m), s = el('span', 'hby');
  if (!h.name) return s;
  s.append('Hosted by ', el('span', 'hn', h.rel == 'you' ? 'you' : h.name));
  if (h.rel == 'friend') s.append(el('i', 'hfr', 'Friend'));
  return s;
}

/* ---------- friend presence: one card per game ---------- */
const PLAYING = ['lobby', 'night', 'res'];
/* the game each friend was last seen in (id -> {code, at}): a friend back in the same game after a reload, a dropped
   link or a server update is no news (the server keeps the same rule for pushes) */
const FRIN = {};
/* games I said "Not now" to (code -> when): a friend going in later does not ask again */
const NOTNOW = {};
function frSeenIn(f) {
  const l = FRIN[f.id], back = !!(f.code && l && l.code == f.code && Date.now() - l.at < LEFT_QUIET);
  if (f.code && PLAYING.includes(f.st)) FRIN[f.id] = {code: f.code, at: Date.now()};
  else if (l && !l.out) { l.at = Date.now(); l.out = 1 }   // the moment they were last in it
  return back;
}
/* the whole list again (after signing in, or the connection came back): where everyone was stays known, and a friend
   who was on a moment ago counts as only just gone (their coming back is no "is online" news) */
function frListed(prev) {
  const offAt = FR.offAt || (FR.offAt = {});
  for (const f of FR.fr) { const o = prev.find(x => x.id == f.id); if (f.st == 'off' && o && o.st != 'off') offAt[f.id] = Date.now(); frSeenIn(f) }
}
/* the card about a game the friends in it are playing; fresh: someone new went in (a card appears or updates),
   otherwise only an existing card is brought up to date (or goes when nobody is left in that game) */
function frGameCard(code, fresh, first) {
  if (!code) return;
  const id = 'pl' + code, shown = NC.list.find(n => n.id == id);
  first = shown && shown.first || first;   // the friend named first stays first while the card is up
  const F = FR.fr.filter(f => f.code == code && PLAYING.includes(f.st) && !f.mute).sort((a, b) => (b.id == first) - (a.id == first));
  if (!F.length || gameIsMine(code) || !np('play')) { if (shown) ncDrop(id); return }
  if (!shown && (!fresh || Date.now() - (NOTNOW[code] || 0) < LEFT_QUIET)) return;
  /* the friend who went in first, then the rest */
  const names = F.map(f => cleanName(f.name) || 'A friend'), n = names.length, g = F[0].g || {}, night = F.some(f => f.st == 'night');
  const who = n == 1 ? names[0] : n == 2 ? names[0] + ' and ' + names[1] : names[0] + ' and ' + (n - 1) + ' others';
  const pl = g.cap ? (g.full ? 'Full' : (g.n || 1) + ' of ' + g.cap) : '';
  const no = () => { NOTNOW[code] = Date.now() };
  const o = {id, k: 'play', no, title: who + (n == 1 ? ' is' : ' are') + ' in ' + gameTitle(g),
    text: [hostTxt(g), modeName(g), pl, night ? 'In the woods' : F.some(f => f.st == 'res') ? 'Between nights' : 'In the lobby'].filter(Boolean).join(' · '),
    acts: F.some(joinable) ? [['Join', 'big', () => frJoin(code, F[0].name)], ['Not now', 'txt', no]] : [], ttl: 10};
  /* already on screen: the same card with the new words (no second card, no new slide-in) */
  if (shown) { shown.o = o; ncFill(shown); if (fresh) shown.left = shown.ttl; return }
  ncCard(o);
  const made = NC.list.find(c => c.id == id); if (made) made.first = first;
}

/* ---------- leaving: one plain line ---------- */
/* said by the two ways a player leaves on purpose (Leave in the lobby, Leave the game in a night or on the results),
   with what is known just before leaving. Who hosts next is the server's choice (server.js migrate: the first in the
   host's list whose page is running), and it says so at once ('left'); without its word, the first in the list */
function leaveLine() {
  const code = myGameCode(); if (!code) return '';
  const others = LB.players.filter(p => p.id && p.id != Net.id);
  if (!others.length) return '';   // the last one out: the question already said it closes
  if (LB.host) return 'You left. ' + (cleanName(others[0].name) || 'Someone else') + ' is hosting now.';
  return 'You left ' + (cleanTitle((LB.cfg || {}).name) || 'the game') + '.';
}
/* said once we are out: at once when someone else hosts, as soon as the server names the new host when it was us */
const LEAVING = {code: '', to: 0};
function leaveSay(code, wasHost, t) {
  if (!t) return;
  if (!wasHost || Net.kind != 'online') { toast(t, 4); return }
  clearTimeout(LEAVING.to);
  LEAVING.code = code;
  LEAVING.to = setTimeout(() => leaveSaid(''), 900);   // no answer (the link just dropped): only what is certain
}
function leaveSaid(host) { clearTimeout(LEAVING.to); LEAVING.code = ''; toast(host ? 'You left. ' + host + ' is hosting now.' : 'You left the game.', 4) }
Net.on.left = m => {
  if (!LEAVING.code || m.code != LEAVING.code) return;
  leaveSaid(hostOf(m).name);
};
