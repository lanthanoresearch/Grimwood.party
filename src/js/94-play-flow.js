/* ===== Play: create a game, join with a code, open games, or alone =====
   The server answers some things itself, at once: a code that leads nowhere ('no' with why: none,
   started, full), a peek at a code before joining, and the list of open games. Without a server the
   game still works alone, and windows of the same browser can find each other (for testing). */
const OPT = [['guns', 'Guns'], ['heavy', 'Pitchforks, axes, crowbars'], ['flash', 'Flashlights'], ['med', 'Tourniquets'], ['helm', 'Helmets'], ['nvg', 'Night vision goggles']];
const SET = {role: 'h', ppl: 4, fill: true, mon: 1, len: 20, open: false, name: '', opt: {amt: 1}, ...store.get('lobby', {})};
const LB = {host: false, code: '', players: []};
const myName = () => limitText(ME.name, NAME_MAX) || 'Stranger';
const gameName = () => limitText(SET.name, TITLE_MAX) || myName() + "'s night";
const rOK = r => ['h', 'e', 'm'].includes(r) ? r : 'h', nOK = n => limitText(n, NAME_MAX) || 'Guest';
const svL = () => { store.set('lobby', SET); pushLobby(); lobbyUI() };

/* ---------- the play screen and its three choices ---------- */
let pView = 'choose';
function playView(v) {
  pView = v;
  for (const [id, k] of [['pChoose', 'choose'], ['pJoin', 'join'], ['pOpen', 'open']]) $(id).hidden = k != v;
  clearInterval(playView.t);
  if (v == 'open') { listAsk(); playView.t = setInterval(() => { if (!$('play').hidden && pView == 'open') listAsk(); else clearInterval(playView.t) }, 6000) }
  if (v == 'join') { joinMsg(''); setTimeout(() => $('codeIn').focus(), 30) }
  netUI();
  const f = $(v == 'choose' ? 'pChoose' : v == 'join' ? 'pJoin' : 'pOpen').querySelector(v == 'choose' ? '.choice:not(:disabled)' : 'input,button.og,button');
  if (f && DEV != 'touch' && v != 'join') f.focus();
}
function openPlay() { audioInit(); show('play'); netUI(); playView('choose'); $('bBack2').hidden = !resumable(); if (!$('bBack2').hidden && DEV != 'touch') $('bBack2').focus() }
$('bPlay').onclick = openPlay;
$('bPB').onclick = () => { if (pView != 'choose') { playView('choose'); return } if (!LB.host) Net.room = null; show('menu'); $('bPlay').focus() };
for (const b of document.querySelectorAll('#play [data-back]')) b.onclick = () => { if (LB.joining) { LB.joining = null; Net.room = null } playView('choose') };
$('cCreate').onclick = () => hostGame(0);
$('cJoin').onclick = () => playView('join');
$('cOpen').onclick = () => playView('open');
$('bOCreate').onclick = () => hostGame(0);
$('bSolo').onclick = () => hostGame(1);
/* who is out there; without a server there is only you and the AI */
const netOK = () => Net.kind == 'online' || Net.kind == 'tabs';
function netUI() {
  const on = Net.kind == 'online', tabs = Net.kind == 'tabs', w = Net.who;
  const txt = on ? (w ? (w.n < 2 ? 'Online. You are the only one here right now.' : 'Online. ' + w.n + ' people here' + (w.g ? ', ' + w.g + (w.g == 1 ? ' night' : ' nights') + ' being played.' : '.')) : 'Online.')
    : tabs ? 'No game server here: only other windows of this browser can join. Alone with AI always works.'
    : NET_SERVER && !Net.tried ? 'Looking for the game server...' : 'The game server cannot be reached right now, so it is you and the AI.';
  $('nst').textContent = txt; $('nst').classList.toggle('on', on);
  $('mNet').textContent = on ? (w && w.n > 1 ? w.n + ' people online' : 'Online') : tabs ? '' : NET_SERVER && !Net.tried ? '' : 'Offline. You can play alone with AI.';
  $('mNet').classList.toggle('on', on);
  $('cCreate').disabled = $('cJoin').disabled = !netOK();
  $('cOpen').disabled = !on;
  $('cOpenS').textContent = !on ? 'Needs the game server.' : w && w.open ? (w.open == 1 ? 'One game is open now.' : w.open + ' games are open now.') : 'Games anyone can join, no code needed.';
  $('play').classList.toggle('off', !netOK());
  if (!netOK() && !$('lobby').hidden && !LB.solo && !window.__T) { LB.host = false; show('play'); playView('choose') }
  if (!netOK() && !$('play').hidden && pView != 'choose') playView('choose');
}

/* ---------- join with a code ---------- */
const WHY = {none: 'There is no game with that code. Check the letters, or ask for the code again.', started: 'That game has already started. Ask them to start a new one.', full: 'That game is full.'};
function joinMsg(t, kind = '', meta) {
  const j = $('jn'); j.textContent = ''; j.className = 'jn ' + kind;
  if (meta) {
    const c = el('div', 'gcard');
    c.append(el('b', null, cleanTitle(meta.name) || cleanName(meta.host) + "'s game"), el('span', null, gameMeta(meta)));
    j.append(c);
  }
  if (t) j.append(el('p', null, t));
}
const gameMeta = m => [(m.n || 1) + (m.max ? ' of ' + max(m.max, m.n || 1) : '') + ((m.max || m.n) == 1 ? ' person' : ' people'), (m.mon || 1) == 1 ? 'one monster' : (m.mon) + ' monsters', m.len ? m.len + ' minutes' : ''].filter(Boolean).join(' · ');
$('codeIn').oninput = () => {
  const i = $('codeIn'); i.value = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  LB.peek = null;
  if (i.value.length == 4) { if (Net.kind == 'online') { joinMsg('Checking that code...', 'wait'); Net.send('peek', {code: i.value}) } else joinMsg('') ; $('bJoin').focus() }
  else joinMsg('');
};
$('codeIn').onkeydown = e => { if (e.key == 'Enter') $('bJoin').click() };
function joinCode(c) {
  audioInit();
  if (!netOK()) { joinMsg('You are offline, so there is no one to join.', 'bad'); return }
  c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.length != 4) { joinMsg('Codes have four letters or numbers.', 'bad'); return }
  if (pView != 'join') playView('join');
  $('codeIn').value = c;
  LB.host = false; LB.in = 0; LB.code = c; LB.players = []; LB.joining = c; Net.room = c;
  joinMsg('Joining...', 'wait', LB.peek && LB.peek.code == c ? LB.peek.meta : null);
  Net.send('join', {name: myName(), pid: myPid(), ap: ME.ap, role: SET.role});
  clearTimeout(joinCode.t);
  joinCode.t = setTimeout(() => { if (!LB.in && G.phase == 'menu' && !LB.host && LB.joining == c) { joinMsg(WHY.none, 'bad'); LB.joining = null; Net.room = null } }, Net.kind == 'online' ? 5000 : 2200);
}
$('bJoin').onclick = () => joinCode($('codeIn').value);

/* ---------- open games ---------- */
function listAsk() { if (Net.kind == 'online') { Net.send('list'); if (!LB.list) openList(null) } else openList(null) }
function openList(rooms) {
  const L = $('olist'), E = $('oEmpty'); L.textContent = '';
  if (Net.kind != 'online') { E.hidden = false; E.textContent = 'Open games need the game server, and it cannot be reached right now. You can still play alone with AI.'; return }
  if (!rooms) { E.hidden = false; E.textContent = 'Looking for open games...'; return }
  E.hidden = !!rooms.length;
  E.textContent = 'No open games right now. Create one and choose "Anyone" so others can find it, or check back in a minute.';
  const now = Date.now();
  for (const r of rooms) {
    if (!/^[A-Z0-9]{4}$/.test(String(r.code))) continue;
    const b = el('button', 'og'); b.setAttribute('role', 'listitem');
    const a = el('div', 'ogn'); a.append(el('b', null, cleanTitle(r.name) || cleanName(r.host) + "'s game"), el('span', null, 'Made by ' + cleanName(r.host) + ' · ' + ago(now - (+r.at || now))));
    const m = el('div', 'ogm'); m.append(el('span', null, gameMeta(r)), el('i', null, 'Join'));
    b.append(a, m); b.onclick = () => joinCode(r.code);
    L.append(b);
  }
}
const ago = ms => ms < 60e3 ? 'just now' : ms < 3600e3 ? floor(ms / 60e3) + ' min ago' : floor(ms / 3600e3) + ' h ago';
$('bRef').onclick = () => { LB.list = null; openList(null); listAsk() };

/* ---------- a game being set up ---------- */
function hostGame(alone) {
  audioInit();
  LB.host = true; LB.solo = !!alone; LB.code = newCode(); LB.joining = null; Net.room = alone ? null : LB.code;
  LB.players = [{id: Net.id, pid: myPid(), name: myName(), ap: ME.ap, role: SET.role}];
  pushLobby(); show('lobby'); lobbyUI();
  if (DEV != 'touch') $('bGo').focus({preventScroll: true});
}
for (let i = 1; i <= 6; i++) { const b = el('button', null, i); b.dataset.v = i; $('sPpl').append(b) }
const tog = (id, v) => $(id).setAttribute('aria-pressed', !!v);
function lobbyUI() {
  const al = LB.host && LB.solo, c = LB.host ? SET : LB.cfg || SET, o = c.opt || {};
  $('lKind').textContent = al ? 'Alone with AI' : LB.host ? 'Create a game' : 'You joined';
  $('soloH').textContent = al ? 'Your night' : LB.host ? gameName() : cleanTitle(c.name) || 'A night in the woods';
  $('codeRow').hidden = al; $('visRow').hidden = $('gnRow').hidden = $('gsec').hidden = al || !LB.host; $('pbox').hidden = al; $('lnote').hidden = al;
  $('tFill').hidden = al; $('tSpec').hidden = al;
  $('code').textContent = LB.code;
  if (document.activeElement != $('gName')) { $('gName').value = SET.name; $('gName').placeholder = myName() + "'s night" }
  for (const [i, v] of [['sMon', c.mon], ['sLen', c.len], ['sPpl', c.ppl], ['sAmt', o.amt ?? 1], ['sLand', o.land ?? 1], ['sHard', o.hard ?? 1], ['sComp', o.comp ?? 1], ['sRole', SET.role], ['sVis', c.open ? 1 : 0]])
    $(i).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v == v));
  tog('tFill', c.fill); tog('tSpec', o.specM !== false); tog('tFF', o.ff !== false);
  const op = $('opts');
  if (op.childElementCount != OPT.length) { op.textContent = ''; for (const [k, n] of OPT) { const b = el('button', 'tog', n); b.append(el('i')); b.dataset.k = k; b.onclick = () => { if (!LB.host) return; SET.opt = {...SET.opt, [k]: SET.opt[k] === false}; svL() }; op.append(b) } }
  op.querySelectorAll('.tog').forEach(b => b.setAttribute('aria-pressed', o[b.dataset.k] !== false));
  const ho = $('hostOnly'); ho.classList.toggle('ro', !LB.host); $('advO').classList.toggle('ro', !LB.host); document.querySelectorAll('#hostOnly section button,#advO section button').forEach(b => b.disabled = !LB.host);
  advSum(c, o);
  $('bGo').hidden = !LB.host;
  const ul = $('plist'); ul.textContent = '';
  const ROLE = {h: 'Hunted', e: 'Either', m: 'Wants to be the monster'};
  LB.players.forEach((p, i) => { const li = el('li'); const n = el('span', 'pn', (p.id == Net.id ? myName() : cleanName(p.name)) + (p.id == Net.id ? ' (you)' : '')); if (i == 0) n.append(el('small', null, 'host')); li.append(n, el('span', 'dim', ROLE[p.role] || '')); ul.append(li) });
  $('pcount').textContent = LB.players.length == 1 ? 'Just you so far' : LB.players.length + ' people here';
  $('lnote').textContent = !LB.host ? 'Waiting for the host to start the night.' : Net.kind == 'online' ? (c.open ? 'Anyone can find this game under Open games.' : 'Only people with the code can join.') : 'No game server: only other windows of this browser can join with the code.';
  /* phones: keep the chosen advanced options tab valid */
  optTab($('advO').dataset.sec);
}
function pushLobby() {
  if (LB.host && !LB.solo && G.phase == 'menu')
    Net.send('lob', {P: LB.players.map(({pid, ...p}) => p), cfg: {ppl: SET.ppl, fill: SET.fill, mon: SET.mon, len: SET.len, opt: SET.opt, open: !!SET.open, name: gameName()}});
}
$('gName').oninput = () => { const i = $('gName'); if (Array.from(i.value).length > TITLE_MAX) i.value = Array.from(i.value).slice(0, TITLE_MAX).join(''); SET.name = limitText(i.value, TITLE_MAX); store.set('lobby', SET); $('soloH').textContent = gameName(); clearTimeout(svL.t); svL.t = setTimeout(pushLobby, 500) };
$('gName').onblur = () => { $('gName').value = SET.name };
$('sRole').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (!v) return; SET.role = v; store.set('lobby', SET); const p = LB.players.find(p => p.id == Net.id); if (p) p.role = v; LB.host ? pushLobby() : Net.send('role', {role: v}); lobbyUI() };
for (const [i, k] of [['sMon', 'mon'], ['sLen', 'len'], ['sPpl', 'ppl']]) $(i).onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v && LB.host) { SET[k] = +v; svL() } };
for (const [i, k] of [['sAmt', 'amt'], ['sLand', 'land'], ['sComp', 'comp'], ['sHard', 'hard']]) $(i).onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v && LB.host) { SET.opt = {...SET.opt, [k]: +v}; svL() } };
$('sVis').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v != null && LB.host) { SET.open = v == '1'; svL() } };
$('tFF').onclick = () => { if (LB.host) { SET.opt = {...SET.opt, ff: SET.opt.ff === false}; svL() } };
$('tSpec').onclick = () => { if (LB.host) { SET.opt = {...SET.opt, specM: SET.opt.specM === false}; svL() } };
$('tFill').onclick = () => { if (LB.host) { SET.fill = !SET.fill; svL() } };
$('bCopy').onclick = async () => { try { await navigator.clipboard.writeText(LB.code); toast('Copied ' + LB.code) } catch (e) { toast('The code is ' + LB.code) } };
$('bLeave').onclick = () => { Net.send('bye', {host: LB.host}); LB.host = false; Net.room = null; openPlay() };
/* start: volunteers first, one drawn at random; then sometimes an "either"; otherwise AI */
$('bGo').onclick = () => {
  const P = LB.players, sh = a => a.map(v => [random(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  const mons = sh(P.filter(p => p.role == 'm')).slice(0, SET.mon);
  if (P.length > 1) for (const p of sh(P.filter(p => p.role == 'e'))) if (mons.length < SET.mon && random() < .5) mons.push(p);
  const hum = P.filter(p => !mons.includes(p));
  let ai = SET.fill || LB.solo ? max(0, SET.ppl - hum.length) : 0; if (hum.length + ai < 1) ai = SET.fill ? 1 : 3;
  const ents = [], pids = {}; let id = 1;
  hum.forEach(p => { pids[p.pid] = id; ents.push({id: id++, own: p.id, name: nOK(p.name), ap: p.ap}) });
  const NM = sh(['Wes', 'Mara', 'Tobin', 'Ines', 'Callum', 'Ruth', 'Dale', 'Noor', 'Silas', 'June']);
  for (let i = 0; i < ai; i++) ents.push({id: id++, ai: 1, name: NM[i], ap: randAp()});
  for (let i = 0; i < SET.mon; i++) { const p = mons[i]; if (p) pids[p.pid] = id; ents.push({id: id++, mon: 1, own: p && p.id, ai: p ? 0 : 1, name: p ? nOK(p.name) : 'The monster', skin: i}) }
  const mid = 'm' + rid(20), setup = {mid, seed: rid(10), len: SET.len * 60, ents, opt: SET.opt, a: random() * 1.6 - .8, humans: P.length, solo: !!LB.solo};
  if (!LB.solo) Net.send('go', {setup});
  G.pids = pids; startMatch(setup);
};

/* ---------- lobby messages ---------- */
Net.on.pong = m => { if (m.from == 'server' && isFinite(m.c)) Net.rtt = round(performance.now() - m.c) };
Net.on.who = m => { Net.who = {n: +m.n || 0, g: +m.g || 0, open: +m.open || 0}; netUI() };
Object.assign(Net.on, {
  list(m) { if (m.from != 'server') return; LB.list = Array.isArray(m.rooms) ? m.rooms.slice(0, 50) : []; if (!$('play').hidden && pView == 'open') openList(LB.list) },
  peek(m) { if (m.from != 'server' || m.code != $('codeIn').value || LB.joining) return; LB.peek = {code: m.code, meta: m.meta || {}}; joinMsg('Found it. ' + (TOUCH ? 'Tap' : 'Press') + ' Join.', 'good', m.meta || {}) },
  join(m) {
    if (!LB.host || G.phase != 'menu') return;
    const i = LB.players.findIndex(p => p.id == m.from);
    if (i < 0 && LB.players.length >= 6 + SET.mon) { Net.send('no', {to: m.from, why: 'full'}); return }
    const p = {id: m.from, pid: String(m.pid || m.from).slice(0, 60), name: nOK(m.name), ap: cleanAp(m.ap), role: rOK(m.role)};
    if (i < 0) LB.players.push(p); else LB.players[i] = p;
    const hum = LB.players.filter(p => p.role != 'm').length; if (hum > SET.ppl) SET.ppl = min(6, hum);
    Net.send('ok', {to: m.from}); pushLobby(); lobbyUI();
    if (i < 0) toast(cleanName(p.name) + ' joined');
  },
  ok() { LB.in = 1; if (LB.joining) joinMsg('You are in. Waiting for the host...', 'good') },
  dup() { if (LB.host && G.phase == 'menu') { LB.code = newCode(); Net.room = LB.code; pushLobby(); lobbyUI() } },
  no(m) {
    /* the server, or a host, saying no */
    if (G.phase == 'menu' && !LB.host && $('wait').hidden) {
      const c = m.code || Net.room;
      if (LB.joining && c == LB.joining) { joinMsg(WHY[m.why] || WHY.none, 'bad'); LB.joining = null; Net.room = null; return }
      if (m.from == 'server' && c == $('codeIn').value && !LB.joining) joinMsg(WHY[m.why] || WHY.none, 'bad');
      return;
    }
    if (!$('wait').hidden) { if (m.why == 'none') return; store.del('match'); toMenu(); toast('That night is over.') }
  },
  role(m) { const p = LB.players.find(p => p.id == m.from); if (LB.host && p && G.phase == 'menu') { p.role = rOK(m.role); pushLobby(); lobbyUI() } },
  bye(m) {
    if (m.host && !LB.host) { if (G.phase == 'menu') { toMenu(); toast('The host closed the game.') } else if (!G.winner) hostGone(); return }
    if (LB.host) {
      if (G.phase == 'menu') { const p = LB.players.find(p => p.id == m.from); LB.players = LB.players.filter(p => p.id != m.from); pushLobby(); lobbyUI(); if (p) toast(cleanName(p.name) + ' left'); return }
      const e = G.ents.find(e => e.own == m.from);
      if (e && !G.winner) { e.own = null; e.away = true; e.ai = e.mon ? mkMonAI(0) : mkHumAI(e.id); toast(cleanName(e.name) + ' dropped out. AI has taken over until they are back.') }
    }
  },
  lob(m) {
    if (LB.host || G.phase != 'menu') return;
    LB.in = 1; LB.joining = null;
    LB.players = (Array.isArray(m.P) ? m.P : []).slice(0, 16).map(p => ({id: String(p.id || ''), name: nOK(p.name), ap: p.ap, role: rOK(p.role)}));
    const c = m.cfg && typeof m.cfg == 'object' ? m.cfg : {};
    LB.cfg = {...c, name: limitText(c.name, TITLE_MAX), opt: c.opt && typeof c.opt == 'object' ? c.opt : {}};
    if ($('lobby').hidden) show('lobby');
    lobbyUI();
  },
  go(m) { if (!LB.host) startMatch(m.setup) },
});

/* ---------- compact option rows ----------
   On a phone held sideways the game's options become one row each: the name, then the chosen value with arrows
   either side (tap the value or an arrow to change it). The CSS decides when (.step); on bigger screens every choice shows. */
function stepify(sg) {
  if (sg.dataset.st) return; sg.dataset.st = 1; sg.classList.add('step');
  const go = d => { const L = [...sg.querySelectorAll('button[data-v]')], i = L.findIndex(b => b.getAttribute('aria-pressed') == 'true'), n = L[(i + d + L.length) % L.length]; if (n && !n.disabled) n.click() };
  const mk = d => { const a = el('button', 'sa'); a.type = 'button'; a.setAttribute('aria-label', d < 0 ? 'Previous' : 'Next'); a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M14.5 6 8.5 12l6 6' : 'm9.5 6 6 6-6 6') + '"/></svg>'; a.onclick = e => { e.stopPropagation(); go(d) }; return a };
  sg.prepend(mk(-1)); sg.append(mk(1));
  sg.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b && b.getAttribute('aria-pressed') == 'true' && getComputedStyle(sg.firstChild).display != 'none') { e.stopPropagation(); go(1) } }, true);
}
document.querySelectorAll('#hostOnly .seg,#advO .seg').forEach(stepify);

/* ---------- option sections as tabs ----------
   On a phone (sideways or upright) the advanced options do not fit on one screen, so their sections (The night,
   Things to find, Rules) become tabs above one section at a time: no scrolling. The CSS decides
   when (.otabs shows, .lopts.tabbed hides the other sections); on bigger screens every section shows. */
function optTabs() {
  const ho = $('advO'); if (!ho || ho.querySelector('.otabs')) return;
  const bar = el('div', 'otabs'); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Game options');
  const secs = [...ho.querySelectorAll(':scope>section')];
  secs.forEach((s, i) => {
    if (!s.id) s.id = 'osec' + i;
    const b = el('button', null, s.querySelector('h3').textContent.replace(/^(Your|The) (.)/, (m, a, c) => c.toUpperCase())); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.s = s.id;
    b.onclick = () => optTab(s.id); bar.append(b);
  });
  ho.prepend(bar); ho.classList.add('tabbed');
}
function optTab(id) {
  const ho = $('advO'), secs = [...ho.querySelectorAll(':scope>section')].filter(s => !s.hidden);
  if (!secs.some(s => s.id == id)) id = secs[0] && secs[0].id;
  ho.dataset.sec = id;
  for (const s of ho.querySelectorAll(':scope>section')) s.classList.toggle('on', s.id == id);
  for (const b of ho.querySelectorAll('.otabs button')) { const sh = !$(b.dataset.s).hidden; b.hidden = !sh; b.setAttribute('aria-selected', b.dataset.s == id) }
}
optTabs();

/* ---------- advanced options ----------
   Create a game shows only the main options; the rest open over it in their own screen (#adv; Esc or Done closes it).
   The button shows a short summary of what is set there. */
function advSum(c, o) {
  const pick = (id, v) => { const b = $(id).querySelector(`button[data-v="${v}"]`); return b ? b.firstChild.textContent : '' };
  $('advSum').textContent = [c.len + ' min', pick('sHard', o.hard ?? 1) + ' AI', pick('sAmt', o.amt ?? 1) + ' to find'].join(' · ');
}
function openAdv() { $('adv').hidden = false; optTab($('advO').dataset.sec); if (DEV != 'touch') setTimeout(() => $('bAdvX').focus({preventScroll: true}), 30) }
function closeAdv() { $('adv').hidden = true; if (DEV != 'touch' && !$('lobby').hidden) $('bAdv').focus({preventScroll: true}) }
$('bAdv').onclick = openAdv; $('bAdvX').onclick = closeAdv;
