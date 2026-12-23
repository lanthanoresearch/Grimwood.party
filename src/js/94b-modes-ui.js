/* ===== Game setup for modes, the always-on public game, presets, joining and leaving (docs/work/modes.md) =====
   - The mode and the night's length are main options; when the monster wakes is under Advanced options.
   - Presets: name the setup you have and keep it; load or delete it later (this device).
   - The lobby makes it obvious who is in: a soft bell, a word and the new row lit up when someone comes or goes.
   - The host can remove someone (the server keeps them out of that game from then on).
   - The public game: one tap from the menu. The server sends you to the open woods that are going (the fullest one
     with room); if there are none, your page starts them, filled with AI who make way, one by one, as people come. */

/* older saves, and anything a page could have stored: only what the lobby offers */
if (!MODES[SET.mode] || MODES[SET.mode].pub) SET.mode = 'classic';
if (!LENS.includes(+SET.len)) SET.len = [10, 20, 30, 45, 60].includes(+SET.len) ? +SET.len : 20; else SET.len = +SET.len;
if (!WAKES.includes(+SET.wake)) SET.wake = 0;
if (!SET.len && !MODES[SET.mode].inf) SET.len = 20;
HOLD.mode = 'This game does not let anyone in once a night is on. You will be in for the next one.';
HOLD.half = 'This game lets people in only in the first half of a night. You will be in for the next one.';
WHY.kicked = 'The host removed you from that game.';
DIE.cold = 'Froze to death';
/* Monster toughness says how much life each choice gives it (40-sim MON_TOUGH; a little more with a big group) */
$('sTough').querySelectorAll('button[data-v]').forEach(b => { const v = MON_TOUGH[+b.dataset.v]; if (v && !b.querySelector('small')) b.append(el('small', null, v + ' life')) });

/* ---------- the mode, the length, the wake-up ---------- */
function modesUI(c, al) {
  const id = MODES[c.mode] ? c.mode : 'classic', M = MODES[id];
  pressed('sMode', id); pressed('sWake', c.wake || 0);
  $('modeD').textContent = M.d;
  /* no time limit only where it makes sense (Survive the night needs a morning) */
  $('sLen').querySelector('[data-v="0"]').disabled = !M.inf || !LB.host;
  /* joining mid-night: some modes never let anyone in once the night is on (it would be a free win) */
  const lateOff = !M.late, t = $('tLate');
  t.disabled = !LB.host || lateOff; t.classList.toggle('na', lateOff);
  if (lateOff) t.setAttribute('aria-pressed', 'false');
  $('lateWhy').textContent = lateOff ? 'Not in ' + M.n + ': nobody joins once a night is on.' : id == 'classic' ? 'In the first half of the night.' : '';
  $('lateWhy').hidden = !$('lateWhy').textContent;
  /* the public game has nothing to set up; saved setups are the host's */
  $('hostOnly').hidden = !!c.pub; $('bPre').hidden = !LB.host || !!c.pub;
  const np_ = presets().length; $('preSum').textContent = np_ ? np_ + ' saved' : 'Name and keep this setup';
}
$('sMode').onclick = e => {
  const v = segV(e); if (!v || !LB.host || !MODES[v] || MODES[v].pub) return;
  SET.mode = v; if (!SET.len && !MODES[v].inf) SET.len = 20;   // Late join stays as set, for the modes that allow it
  svL();
};

/* ---------- who is here: a bell, a word and a lit row when someone comes or goes ---------- */
const LOBW = {code: '', ids: null, fresh: new Map()};
const lobFresh = id => (LOBW.fresh.get(id) || 0) > Date.now() - 4500;
function lobWatch() {
  if ($('lobby').hidden || LB.solo || !LB.code) { LOBW.ids = null; return }
  const now = new Map(LB.players.map(p => [p.id, p]));
  if (LOBW.code != LB.code || !LOBW.ids) { LOBW.code = LB.code; LOBW.ids = now; return }
  const came = [...now.keys()].filter(i => !LOBW.ids.has(i) && i != Net.id), went = [...LOBW.ids.keys()].filter(i => !now.has(i) && i != Net.id);
  if (came.length || went.length) {
    for (const i of came) LOBW.fresh.set(i, Date.now());
    modeTone(came.length ? 'join' : 'leave');
    /* the host already says it (94-play-flow); everyone else hears it here */
    const nh = LB.newHost && went.includes(LB.newHost.old) && Date.now() - LB.newHost.at < 20e3 ? '. ' + LB.newHost.n + ' is hosting now.' : '';   // the host left: one line for both
    if (!LB.host) toast(came.length ? came.map(i => cleanName(now.get(i).name)).join(', ') + ' joined' : went.map(i => cleanName(LOBW.ids.get(i).name)).join(', ') + ' left' + nh, nh ? 4 : 3);
    const pc = $('pcount'); pc.classList.remove('bump'); void pc.offsetWidth; pc.classList.add('bump');
    if (document.hidden) titleNote(came.length ? cleanName(now.get(came[0]).name) + ' joined' : 'Someone left');
    if (came.length) setTimeout(() => { if (!$('lobby').hidden) lobbyUI() }, 4600);   // the glow goes
  }
  LOBW.ids = now;
}
/* while the page is in the background the tab's title says it */
function titleNote(t) {
  const T0_ = document.title.replace(/^\(\d+\) .* · /, '');
  titleNote.n = (titleNote.n || 0) + 1; document.title = '(' + titleNote.n + ') ' + t + ' · ' + T0_;
  if (!titleNote.on) { titleNote.on = 1; document.addEventListener('visibilitychange', () => { if (!document.hidden) { titleNote.n = 0; document.title = document.title.replace(/^\(\d+\) .* · /, '') } }) }
}

/* ---------- the host removes someone ---------- */
/* words: the button says what it does (the Friends panel during a night, where it costs them their life); else a small x */
function kickBtn(p, words) {
  const b = el('button', 'kick' + (words ? ' say' : '')); b.type = 'button';
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>'; if (words) b.append(el('span', null, words));
  b.setAttribute('aria-label', 'Remove ' + cleanName(p.name) + ' from the game'); b.title = 'Remove from the game';
  b.onclick = e => { e.stopPropagation(); kickAsk(p) };
  return b;
}
function kickAsk(p) {
  const n = cleanName(p.name) || 'them';
  dlgOpen({title: 'Remove ' + n + '?', text: n + (G.phase == 'play' && !G.winner && G.ents.some(e => (p.eid != null ? e.id == p.eid : e.own == p.id) && alive(e)) ? ' dies where they are, and cannot come back into this game.' : ' leaves this game and cannot come back into it.'), buttons: [['Keep', 'txt'], ['Remove', 'big', () => kickDo(p)]], cls: 'ask', focus: 0});
}
function kickDo(p) {
  if (!LB.host) return;
  /* kept out of this game only: the next one this host makes starts with nobody kept out */
  if (!LB.kicked || LB.kickedIn != LB.code) { LB.kicked = new Set(); LB.kickedIn = LB.code }
  LB.kicked.add(p.pid || p.id);
  { const e = G.ents && G.ents.find(e => p.eid != null ? e.id == p.eid : e.own && e.own == p.id); if (e) e.kicked = 1 }   // (94c lvTag)
  Net.send('kick', {to: p.id, pid: p.pid});   // (pid: someone disconnected has no connection to go by)
  if (p.id) Net.on.bye({from: p.id, code: LB.code, t: 'bye'});   // as if they left: in a night their person drops dead (94c-leave)
  { const e = p.eid != null && G.phase == 'play' && !G.winner && G.ents.find(e => e.id == p.eid); if (e && !e.left) { lvDie(e); pushLobby() } }
  LOBW.ids && LOBW.ids.delete(p.id);
  toast(cleanName(p.name) + ' was removed');
  if (!$('lobby').hidden) lobbyUI();
  if (!$('fr').hidden) frDraw();   // the list says so at once
}
/* offline (windows of one browser) there is no server to keep them out: the host does */
{ const j0 = Net.on.join; Net.on.join = m => { if (LB.host && LB.kicked && LB.kickedIn == LB.code && (LB.kicked.has(pidFrom(m)) || LB.kicked.has(m.from))) { Net.send('no', {to: m.from, why: 'kicked'}); return } j0(m) } }
/* the server says the host removed us (between windows of one browser, the host's own 'kick' says it) */
Net.on.kick = m => { if (Net.kind != 'online' && m.to == Net.id && !LB.host && (!LB.hostId || m.from == LB.hostId)) Net.on.kicked({from: 'server'}) };
Net.on.kicked = m => {
  if (m.from != 'server') return;
  store.del('match'); store.del('party'); LB.line = null;
  gameRemoved(m.code || LB.code);   // no way back in is offered for it (95d-hosts)
  if (G.phase != 'menu') toMenu(); else { LB.host = false; LB.in = 0; LB.code = ''; LB.joining = null; Net.room = null }
  openPlay(); toast('The host removed you from the game.', 5);
};

/* ---------- presets: name a setup, keep it, load it later ---------- */
const PRESET_KEYS = ['mode', 'len', 'wake', 'max', 'mon', 'who', 'fill', 'open', 'late', 'name', 'opt'];
const presets = () => { const L = store.get('presets', []); return Array.isArray(L) ? L.filter(p => p && typeof p == 'object' && p.s) : [] };
function presetOf() { const s = {}; for (const k of PRESET_KEYS) s[k] = JSON.parse(JSON.stringify(SET[k] ?? null)); return s }
function presetSum(s) {
  const M = MODES[s.mode] || MODES.classic, map = (MAP_TYPES[(s.opt || {}).map ?? 1] || [])[0];
  const tg = ['weak', '', 'tough', 'ridiculous'][(s.opt || {}).tough ?? 1] || '', mn = (s.mon || 1) == 1 ? 'one monster' : 'two monsters';
  return [M.n, lenTxt(s.len), map, seaOf(s.opt) ? SEA.names[seaOf(s.opt)] : '', tg ? mn.replace('monster', tg + ' monster') : mn, (s.max || 8) + ' players'].filter(Boolean).join(' · ');
}
function presetLoad(p) {
  if (!LB.host) return;
  const s = p.s || {};
  for (const k of PRESET_KEYS) if (k in s && s[k] !== null) SET[k] = JSON.parse(JSON.stringify(s[k]));
  if (!MODES[SET.mode] || MODES[SET.mode].pub) SET.mode = 'classic';
  if (!LENS.includes(+SET.len)) SET.len = 20; if (!WAKES.includes(+SET.wake)) SET.wake = 0;
  SET.max = clamp(round(+SET.max || 8), 2, GAME_MAX); SET.mon = clamp(round(+SET.mon || 1), 1, MON_MAX); SET.pick = [];
  if (LB.solo && SET.who == 'pick') SET.who = 'rand';
  SET.opt = {...SET_DEF.opt, ...(SET.opt && typeof SET.opt == 'object' ? SET.opt : {})};
  svL(); toast('Loaded "' + limitText(p.n, TITLE_MAX) + '"');
}
function presetSave(name) {
  const n = limitText(name, TITLE_MAX); if (!n) return false;
  const L = presets().filter(p => p.n.toLowerCase() != n.toLowerCase());
  L.unshift({n, at: Date.now(), s: presetOf()}); store.set('presets', L.slice(0, 24));
  toast('Saved "' + n + '"'); return true;
}
function openPresets() {
  if (!LB.host) return;
  const body = el('div', 'pre');
  const row = el('div', 'presave'), inp = el('input'); inp.type = 'text'; inp.maxLength = TITLE_MAX; inp.placeholder = 'Name this setup'; inp.setAttribute('aria-label', 'Name this setup'); inp.autocomplete = 'off'; inp.spellcheck = false;
  inp.value = SET.name || MODES[SET.mode].n + ', ' + lenTxt(SET.len);
  const sv = el('button', 'sm', 'Save'); sv.type = 'button';
  const save = () => { if (presetSave(inp.value)) { dlgClose(true); openPresets() } else inp.focus() };
  sv.onclick = save; inp.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); save() } };
  row.append(inp, sv);
  const cur = el('p', 'dim presum', 'Now: ' + presetSum(SET));
  body.append(row, cur);
  const L = presets(), list = el('ul', 'prelist');
  if (!L.length) list.append(el('li', 'empty', 'Nothing saved yet. Set the game up the way you like it, name it and save it.'));
  for (const p of L) {
    const li = el('li'), a = el('button', 'preld'); a.type = 'button';
    a.append(el('b', null, limitText(p.n, TITLE_MAX)), el('span', null, presetSum(p.s)));
    a.onclick = () => { presetLoad(p); dlgClose(true) };
    const d = el('button', 'kick'); d.type = 'button'; d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>';
    d.setAttribute('aria-label', 'Delete ' + p.n); d.title = 'Delete';
    d.onclick = () => { if (d.dataset.s) { store.set('presets', presets().filter(q => q.at != p.at)); dlgClose(true); openPresets() } else { d.dataset.s = 1; d.classList.add('sure'); d.title = 'Tap again to delete'; setTimeout(() => { delete d.dataset.s; d.classList.remove('sure') }, 2500) } };
    li.append(a, d); list.append(li);
  }
  body.append(list);
  dlgOpen({title: 'Saved setups', body, buttons: [['Done', 'big']], cls: 'presets', focus: DEV == 'touch' ? undefined : inp});
}
$('bPre').onclick = openPresets;

/* ---------- the always-on public game ---------- */
const PUB_SET = {mode: 'roam', len: 0, wake: 0, max: 8, mon: 1, who: 'ai', fill: true, open: true, late: true, name: 'The open woods', pick: [], opt: {amt: 2, map: 3, obj: 2, hard: 1, comp: 2, tough: 1}};
const pubSea = () => floor(Date.now() / 72e5) % 2;
function pubOn() {
  setKeep(); LB.pub = 1; Object.assign(SET, JSON.parse(JSON.stringify(PUB_SET)), {opt: {...SET_DEF.opt, ...PUB_SET.opt}, role: SET.role});
  /* the open woods take turns: two hours of summer, two hours of winter (19-season), the same for everyone who opens them */
  SET.opt = seaPick(SET.opt, pubSea());
}
/* out of the open woods, or of a game taken over from someone who left: back to this player's own setup (94-play-flow) */
function pubOff() { setMine(); LB.pub = 0; clearTimeout(pubFind.t) }
/* Play > The open woods (and the main menu's Quick play): the server says where to go */
function pubFind() {
  audioInit();
  if (Net.kind != 'online') { if (Net.kind == 'tabs') { pubHost(); return } toast('The open woods need the game server, and it cannot be reached right now.', 4); return }
  if ($('play').hidden) openPlay();
  playView('join'); $('codeIn').value = ''; joinMsg('Finding the open woods...', 'wait');
  pubFind.at = pubFind.at || Date.now();
  if (pubSea()) winWant();   // (its trees and snow are made while the page looks for the way in: 30b)
  Net.send('pub', {pid: myPid()});
  clearTimeout(pubFind.t); pubFind.t = setTimeout(() => { if (G.phase == 'menu' && !LB.code && !LB.joining) { joinMsg(WHY.slow, 'bad'); pubFind.at = 0 } }, 8000);
}
Net.on.pub = m => {
  if (m.from != 'server' || G.phase != 'menu' || LB.code) return;
  clearTimeout(pubFind.t);
  if (m.code && /^[A-Z0-9]{4}$/.test(String(m.code))) { pubFind.at = 0; joinCode(m.code); joinMsg('Going into the open woods...', 'wait'); return }
  if (m.host) { pubFind.at = 0; pubHost(); return }
  /* someone else is opening them right now: ask again in a moment */
  if (Date.now() - (pubFind.at || 0) < 20e3) pubFind.t = setTimeout(pubFind, 1500); else { joinMsg(WHY.slow, 'bad'); pubFind.at = 0 }
};
/* nobody is in the open woods: this page opens them, and the night starts as soon as the server gives a code */
function pubHost() {
  hostGame(0); pubOn(); LB.pubGo = 1; lobbyUI();
  if (LB.code) pubStart();
}
function pubStart() { if (!LB.pubGo || !LB.pub || !LB.host || !LB.code || G.phase != 'menu') return; LB.pubGo = 0; startNight() }
/* leaving the open woods: back to this player's own setup */
{ const t0 = toMenu; toMenu = (...a) => { const r = t0(...a); pubOff(); return r } }
{ const l0 = lobbyLeave; lobbyLeave = () => { l0(); pubOff() } }
{ const c0 = useCode; useCode = c => { c0(c); pubStart() } }
/* a person needs a place in a public night that is full of AI: one of them makes way, where nobody sees it go
   (the furthest from every real person; only a bot: someone disconnected keeps their place, 94c-leave) */
function botToFade() {
  if (!(LB.pub || modeOf().late) || !G.ents) return 0;
  const real = hunters().filter(h => h.own && !h.away && alive(h)), fade = hunters().filter(h => h.ai && !h.own && aiIsBot(h.id));
  const far = h => real.reduce((d, r) => min(d, dist2(r.pos, h.pos)), 1e9);
  const L = fade.sort((a, b) => (!!a.left - !!b.left) || far(b) - far(a));
  return L.length ? L[0].id : 0;
}

/* ---------- the play screen and the main menu: one tap into the open woods ---------- */
$('cPub').onclick = pubFind;
$('bQuick').onclick = () => { openPlay(); pubFind() };
/* how many people are out there (the server says, every few seconds) */
function pubUI() {
  const w = Net.who, on = Net.kind == 'online', n = w && w.pub || 0;
  $('cPub').disabled = !(on || Net.kind == 'tabs');
  $('cPubS').textContent = !on ? (Net.kind == 'tabs' ? 'Opens the public game in this browser.' : 'Needs the game server.') : n ? (n == 1 ? 'One person is in there now. Jump in.' : n + ' people are in there now. Jump in.') : 'Always open. Tasks, AI and whoever turns up.';
  $('bQuick').hidden = !(on || Net.kind == 'tabs');
  $('bQuickS').textContent = on && n ? n + ' in the woods' : 'The open woods';
}
{ const w0 = Net.on.who; Net.on.who = m => { w0(m); if (Net.who) Net.who.pub = +m.pub || 0; pubUI() } }
{ const n0 = netUI; netUI = () => { n0(); pubUI() } }
