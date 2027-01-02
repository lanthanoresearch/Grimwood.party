/* ===== Game setup for modes, the always-on public game, presets, joining and leaving (docs/work/modes.md) =====
   - The mode and the night's length are main options; when the monster wakes is under Advanced options.
   - Presets: name the setup you have and keep it; load or delete it later (this device).
   - The lobby makes it obvious who is in: a soft bell, a word and the new row lit up when someone comes or goes.
   - The host can remove someone (the server keeps them out of that game from then on).
   - The public game: one tap from the menu. The server sends you to the open woods that are going (the fullest one
     with room); if there are none, your page starts them, filled with AI who make way, one by one, as people come. */

/* older saves, and anything a page could have stored: only what the lobby offers */
if (!MODES[SET.mode] || MODES[SET.mode].pub) SET.mode = 'classic';
SET.len = LENS.includes(+SET.len) && +SET.len || 20; SET.last = setLast(SET); SET.goals = setGoals(SET); SET.flares = setFlares(SET);
if (!WAKE_PICK.includes(+SET.wake)) SET.wake = 0;
HOLD.mode = 'This game does not let anyone in once a night is on. You will be in for the next one.';
HOLD.half = 'It is too late to come into this night. You will be in for the next one.';
WHY.kicked = 'The host removed you from that game.';
DIE.cold = 'Froze to death';

/* ---------- the mode, the length, the wake-up ---------- */
function modesUI(c, al) {
  const id = MODES[c.mode] ? c.mode : 'classic', M = MODES[id];
  pressed('sMode', id); wakeUI(c);
  $('modeD').textContent = (!setMon(c) && M.d0 || M.d) + (setLives(c) == 1 ? '' : ' ' + LIVES_SAY[setLives(c)]);   // (55e)
  /* the one choice that belongs to this mode, always in the same place */
  $('lenRow').hidden = M.own != 'len'; $('lastRow').hidden = M.own != 'last'; $('goalRow').hidden = M.own != 'goals'; $('flareRow').hidden = M.own != 'flares';
  $('tMonBack').hidden = !(id == 'night' && setMon(c) > 0 && !mxEach(c)); $('tMonBack').querySelector('span').firstChild.data = setMon(c) > 1 ? 'They come back' : 'It comes back'; tog('tMonBack', id == 'night' && !!c.monBack);
  for (const b of $('sFlares').querySelectorAll('button')) { const F = FLARES[b.dataset.v], t = fmtDist((F[1] + F[2]) / 2), s = b.querySelector('small'); if (s.textContent != t) s.textContent = t }   // (in the units they like)
  { const b = $('ownBox'); if (b.dataset.m && b.dataset.m != id) { b.classList.remove('new'); void b.offsetWidth; b.classList.add('new') } b.dataset.m = id }   // another mode: what belongs to it lights up
  /* joining mid-night: some modes never let anyone in once the night is on (it would be a free win) */
  const bots = !!c.fill && !c.pub, lateOff = !M.late || bots, t = $('tLate');
  t.disabled = !LB.host || lateOff; t.classList.toggle('na', lateOff);
  if (lateOff) t.setAttribute('aria-pressed', 'false');
  $('lateWhy').textContent = !M.late ? 'Not in ' + M.n + ': nobody joins once a night is on.' : bots ? 'Not while bots fill the empty places.' : !lateOn(c) ? 'Nobody joins once the night is on.' : M.lateT || '';
  /* the public game has nothing to set up; saved setups are the host's */
  $('hostOnly').hidden = !!c.pub; $('bPre').hidden = !LB.host || !!c.pub || setLocked();
  const np_ = presets().length; $('preSum').textContent = np_ ? np_ + ' saved' : 'Name and keep this setup';
}
/* It wakes: only waits up to half of the night's length are there (55b-mode-rules); says so when some are left out */
function wakeUI(c) {
  const L = wakeChoices(setLen(c) * 60), g = $('sWake');
  for (const b of g.querySelectorAll('button[data-v]')) b.hidden = !L.includes(+b.dataset.v);
  $('wakeH').hidden = L.length == WAKE_PICK.length; pressed('sWake', setWake(c));
}
$('sMode').onclick = e => {
  const v = segV(e); if (!v || !LB.host || !MODES[v] || MODES[v].pub) return;
  SET.mode = v;   // Late join stays as set, for the modes that allow it
  /* Hunt starts with full guns as it comes, the other modes do not; what was chosen for a mode is there again when you come back to it */
  const g = SET.gf && typeof SET.gf == 'object' ? SET.gf : {}; SET.opt = {...SET.opt, gunfull: typeof g[v] == 'boolean' ? g[v] : v == 'hunt', gunfullSet: typeof g[v] == 'boolean'};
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
  dlgOpen({title: 'Remove ' + n + '?', text: n + ' leaves this game and cannot come back into it.' + (G.phase == 'play' && !G.winner ? ' If they are alive, they die where they are.' : '')/* (never whether they are: 52t) */, buttons: [['Keep', 'txt'], ['Remove', 'big', () => kickDo(p)]], cls: 'ask', focus: 0});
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
/* (its name and who can join are not here: they are chosen once, when a game is made, and stay with that game) */
const PRESET_KEYS = ['mode', 'len', 'last', 'goals', 'flares', 'wake', 'monBack', 'max', 'hn', 'mon', 'mk', 'who', 'cast', 'each', 'no', 'sec', 'fill', 'late', 'opt'];
const presets = () => { const L = store.get('presets', []); return Array.isArray(L) ? L.filter(p => p && typeof p == 'object' && p.s) : [] };
function presetOf() { const s = {}; for (const k of PRESET_KEYS) s[k] = JSON.parse(JSON.stringify(SET[k] ?? null)); return Object.assign(s, mcSaved()) }
function presetSum(s) {
  const M = MODES[s.mode] || MODES.classic, map = (MAP_TYPES[(s.opt || {}).map ?? 1] || [])[0];
  const tg = mxWord(s, ['weak', '', 'tough', 'ridiculous'][(s.opt || {}).tough ?? 1] || '').toLowerCase(), n = setMon(s);
  return [M.n, ownTxt(s), map, n && !mcAllB(mcKinds(s)) ? [mkTxt(s), tg].filter(Boolean).join(', ') : monTxt(n, n ? tg : ''), humTxt(setHn(s))].filter(Boolean).join(' · ');
}
/* a setup as a picture: its land under its own moon and weather, its mode's symbol, and how many people and monsters */
function presetCard(s, name) {
  const o = s.opt || {}, M = MODES[s.mode] ? s.mode : 'classic', own = ownTxt(s), tg = mxWord(s, ['Weak', '', 'Tough', 'Ridiculous'][o.tough ?? 1] || ''), nm = setMon(s);
  const c = el('span', 'pcd'), th = el('span', 'pth sky'), t = el('span', 'pct'), m = el('span', 'pcm'), w = el('span', 'pcw');
  th.dataset.d = o.dark ?? 1; th.dataset.w = o.wx | 0; th.dataset.s = seaOf(o) ? 'w' : ''; th.innerHTML = skyArt(o.map ?? 1);
  m.innerHTML = artSvg(MODE_ART[M], 56, 36, 'ti'); m.append(el('span', null, M == 'obj' ? own : [MODES[M].n, own.replace(/ (?=min\b)/, '\u00a0')].filter(Boolean).join(', ')));
  const bit = (ic, x, say) => { const b = el('span'); b.innerHTML = ic; b.append(x); b.setAttribute('aria-label', say); w.append(b) };
  bit('', (MAP_TYPES[o.map ?? 1] || MAP_TYPES[1])[0], ''); if (seaOf(o)) bit('', 'Winter', ''); bit(artSvg(ACH_IC.people, 24, 24, 'pi'), String(setHn(s)), humTxt(setHn(s)));
  bit(nm ? mkArt(s) : artSvg(ART_NOMON, 24, 24, 'pi'), nm ? tg : 'None', nm && !mcAllB(mcKinds(s)) ? mkTxt(s) : monTxt(nm, nm ? tg.toLowerCase() : ''));
  t.append(el('b', null, name), m, w); c.append(th, t); return c;
}
function presetLoad(p) {
  if (!LB.host) return;
  const s = p.s || {}; mixKeep(); mxWas = null; delete SET.each;
  for (const k of PRESET_KEYS) if (k in s && s[k] !== null) SET[k] = JSON.parse(JSON.stringify(s[k]));
  SET.monBack = s.monBack === true;   // (a setup saved before it was kept: off)
  if (!s.mk) SET.mk = 'b';   // saved before there was a choice
  if (typeof s.each != 'boolean') delete SET.each; SET.sec = s.sec === true; SET.no = mcNo(s.no);
  if (!MODES[SET.mode] || MODES[SET.mode].pub) SET.mode = 'classic';
  SET.len = LENS.includes(+SET.len) && +SET.len || 20; SET.last = setLast(SET); SET.goals = setGoals(SET); SET.flares = setFlares(SET); if (!WAKE_PICK.includes(+SET.wake)) SET.wake = 0;
  SET.hn = setHn({...s, mode: SET.mode}); SET.max = clamp(round(+SET.max || 8), 2, GAME_MAX); SET.mon = monNum(SET.mon); SET.cast = s.cast && Array.isArray(s.cast.L) ? s.cast : null; SET.pick = []; if (SET.who == 'pick') SET.who = 'rand';   // (a setup keeps no names: somebody by chance)
  SET.opt = optNow(SET.opt && typeof SET.opt == 'object' ? SET.opt : {}); SET.opt = seaPick(SET.opt, seaOf(SET.opt));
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
  inp.value = [MODES[SET.mode].n, ownTxt(SET)].filter(Boolean).join(', ');
  const sv = el('button', 'sm', 'Save'); sv.type = 'button';
  const save = () => { if (presetSave(inp.value)) { dlgClose(true); openPresets() } else inp.focus() };
  sv.onclick = save; inp.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); save() } };
  row.append(inp, sv);
  const cur = presetCard(SET, 'The setup you have now'); cur.classList.add('now');
  body.append(cur, row);
  const L = presets(), list = el('ul', 'prelist');
  if (!L.length) list.append(el('li', 'empty', 'Nothing saved yet. Set the game up the way you like it, name it and save it.'));
  for (const p of L) {
    const li = el('li'), a = el('button', 'preld'); a.type = 'button';
    a.append(presetCard(p.s, limitText(p.n, TITLE_MAX))); a.setAttribute('aria-label', 'Load ' + limitText(p.n, TITLE_MAX) + ': ' + presetSum(p.s));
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
/* game number n of the public game (55d-public) as this page's setup, with its AI and its places; the player's own setup
   waits (setKeep) and is back when we are out of it (setMine, 94-play-flow) */
const PUB_SET = {len: 0, max: 8, hn: null, who: 'ai', fill: true, open: true, late: true, name: 'The public game', pick: [], cast: null, bar: [], no: []};
/* which monster the public game has: 'r' any of them, drawn anew each game; or the letter of one kind (39b-monsters) */
const PUB_MK = 'r';
function pubOn(n) {
  setKeep();
  const g = pubGame(n); LB.pub = 1; LB.pn = g.n;
  Object.assign(SET, JSON.parse(JSON.stringify(PUB_SET)), {mode: g.mode, mon: g.mon, mk: PUB_MK, last: g.last, goals: g.goals, flares: 2, wake: g.wake, role: SET.role, opt: {...SET_DEF.opt, nb: g.amt, nw: g.amt, na: g.amt, nm: g.amt, ng: g.amt, nl: g.amt, comp: 1, map: g.map, wx: g.wx, dark: g.dark, tough: g.tough, hard: g.hard, lives: 0}});
}
function pubOff() { setMine(); LB.pub = 0; clearTimeout(pubFind.t) }
/* Play > The public game: the server says where to go */
function pubFind() {
  audioInit();
  if (Net.kind != 'online') { if (Net.kind == 'tabs') { pubHost(); return } toast('The public game needs the game server, and it cannot be reached right now.', 4); return }
  if ($('play').hidden) openPlay();
  if (G.phase == 'menu' && !LB.host && !LB.joining) LB.code = '';   // (of a game that was left or closed)
  goView('The public game'); joinMsg('On the way...', 'wait');
  pubFind.at = pubFind.at || Date.now();
  Net.send('pub', {pid: myPid()});
  clearTimeout(pubFind.t); pubFind.t = setTimeout(() => { if (G.phase == 'menu' && !LB.code && !LB.joining) { joinMsg(WHY.slow, 'bad'); pubFind.at = 0 } }, 8000);
}
Net.on.pub = m => {
  if (m.from != 'server' || G.phase != 'menu' || LB.code) return;
  clearTimeout(pubFind.t);
  if (m.code && /^[A-Z0-9]{4}$/.test(String(m.code))) { pubFind.at = 0; joinCode(m.code); GOV.title = 'The public game'; goHead(); joinMsg('Going in...', 'wait'); return }
  if (m.host) { pubFind.at = 0; pubHost(); return }
  /* someone else is opening them right now: ask again in a moment */
  if (Date.now() - (pubFind.at || 0) < 20e3) pubFind.t = setTimeout(pubFind, 1500); else { joinMsg(WHY.slow, 'bad'); pubFind.at = 0 }
};
/* nobody is in the open woods: this page opens them, and the night starts as soon as the server gives a code */
function pubHost() {
  hostGame(0); LB.pw = PRL.pw || null; pubOn(pubStartAt(pubTime()).n); LB.pubGo = 1; lobbyUI();
  show('play'); goView('The public game'); joinMsg('On the way...', 'wait');   // (never the setup screen on the way in)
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
  const real = hunters().filter(h => h.own && !h.away && alive(h)), up = lateBot(), fade = hunters().filter(h => h.ai && !h.own && aiIsBot(h.id) && (!up || alive(h) && !h.kst));   // (up: Last man standing in the public game, so that the count of who is left stays honest)
  const far = h => real.reduce((d, r) => min(d, dist2(r.pos, h.pos)), 1e9);
  const L = fade.sort((a, b) => (!!a.left - !!b.left) || far(b) - far(a));
  return L.length ? L[0].id : 0;
}
