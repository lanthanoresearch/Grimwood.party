/* ===== Play: create a game, join with a code, open games, or alone =====
   A game gets its four-character code from the server when it is created and keeps it for its whole
   life: the lobby, every night, the results and the next night, until the host closes it. Anyone with the
   code can join at any time, in the middle of a night too (the host brings them in next to the others);
   a game made public is listed under Open games for as long as it is open.
   The server answers some things itself, at once: a code that leads nowhere ('no' with why: none or
   full), a peek at a code before joining, and the list of open games. Without a server the game still
   works alone, and windows of the same browser can find each other (for testing). */
/* the things to find, each one on or off (SET.opt.items[k] === false leaves it out of the night), in groups */
const ITEM_GROUPS = [['Weapons', [['shotgun', 'Shotguns'], ['rifle', 'Marksman rifles'], ['revolver', 'Revolvers'], ['fork', 'Pitchforks'], ['axe', 'Axes'], ['bar', 'Crowbars'], ['machete', 'Machetes'], ['spear', 'Spears'], ['bat', 'Bats'], ['knife', 'Knives']]],
  ['Ammunition', [['rounds', 'Revolver rounds'], ['shells', 'Shotgun shells'], ['rrounds', 'Rifle rounds'], ['fshell', 'Flare gun shells']]], ['Light', [['flash', 'Flashlights'], ['torch', 'Torches'], ['flare', 'Flares'], ['fkit', 'Fire kits']]],
  ['Medical', [['tq', 'Tourniquets'], ['med', 'First-aid kits']]], ['Gear', [['helm', 'Helmets'], ['nvg', 'Night vision goggles'], ['thg', 'Heat vision goggles'], ['decoy', 'Heat decoys'], ['walkie', 'Walkie-talkies']]], ['Legendary finds', [['lmg', 'Gatling gun'], ['armor', 'Body armour'], ['duo', 'Night and heat goggles']]], ['Finding your way', [['map', 'Maps of the area']]]];
/* the five maps (the world is made from opt.map and opt.obj; see loadWorld in 90-menu-ui) */
const MAP_TYPES = [['Deep Forest', 'Forest everywhere. Only paths and rivers break it.'], ['Woodland', 'Forest with clearings, small meadows and a few homesteads.'],
  ['Meadows', 'Wide open tall grass, with thin scrub and scattered trees between.'], ['Mixed', 'A bit of everything: deep woods, clearings and meadows.'],
  ['Farmland', 'Corn, stubble and ploughed fields, lonely barns, and woods between the farms.']];
/* how much of everything (39c-amounts): a row for each amount under Advanced options, one for all of them beside the map */
for (const [k, n] of AMTS) { const f = el('div', 'f'), g = el('div', 'seg'); g.id = 's_' + k; g.setAttribute('role', 'group'); g.setAttribute('aria-label', n); AMT_N.forEach((t, v) => { const b = el('button', null, t); b.dataset.v = v; g.append(b) }); f.append(el('span', null, n), g); $('amts').append(f) }
const amtAll = o => { const v = amtLv(o, 'nb'); return v && AMTS.every(([k]) => amtLv(o, k) == v) ? v : 'x' };
/* a mix of the player's own (SET.mix) is kept while Few, Normal, Many or A lot is chosen, and Custom has it again
   (94i-own-amounts): called before a ready-made amount is taken, and after one of the six has changed */
function mixKeep() { const o = amtUp({...SET.opt}); if (amtAll(o) == 'x') SET.mix = Object.fromEntries(AMTS.map(([k]) => [k, o[k]])) }
const GAME_MAX = 12, MON_MAX = 3, SEAT_MAX = GAME_MAX + MON_MAX;   // humans in one game, monsters on top of them, and both (owner message 498)
const SET_DEF = {role: 'e', max: 8, hn: null, fill: true, mon: 1, mk: 'b', who: 'rand', soloWho: 'ai', pick: [], cast: null, bar: [], no: [], sec: false, len: 20, last: 1, goals: 4, flares: 2, mode: 'classic', wake: 0, monBack: false, open: false, late: true, name: '', opt: {map: 1, nb: 2, nw: 2, na: 2, nm: 2, ng: 2, nl: 2, hard: 1, comp: 1, spr: 0, dark: 1, sea: SUMMER, wx: 0, tough: 1, kit: 0, leg: 1, lg: 1, gunfull: false, gunfullSet: false, lives: 1, fg: true}};
/* do starting guns hold full magazines? On for Hunt, otherwise only when the host turns it on. */
const fullGuns = c => !!c && !!(c.opt && c.opt.gunfull);
/* a game's options from anywhere (a save, a saved setup, another host): what is missing as it usually is, the amounts and
   what people start with in the words of now (39c amtUp, 39e startRule). fg: from when everybody had a flare gun; always on,
   or pages from before would leave the flares out of the woods */
const optNow = o => legUp({...SET_DEF.opt, ...amtUp({...o}), lg: o && o.lg, kit: startRule(o), gunfull: !!(o && o.gunfull), gunfullSet: !!(o && o.gunfullSet), leg: MG_ODDS.some(x => x[0] == (o || {}).leg) ? +o.leg : SET_DEF.opt.leg, lives: LIVES.includes(+(o || {}).lives) ? +o.lives : SET_DEF.opt.lives, fg: true});
/* from when that setting was the Gatling gun's alone: Off then is its own switch now (owner message 479) */
function legUp(o) { if (!o.lg && o.leg === 0) { o.leg = 1; o.items = {...o.items, lmg: false} } o.lg = 1; delete o.rr; return o }
const SET = (() => {
  const s = {...SET_DEF, ...store.get('lobby', {})};
  /* older saves: 'ppl' counted only the hunted, 'land' was the old three-step map */
  if (!(s.max >= 2)) s.max = SET_DEF.max;
  s.max = clamp(round(s.max), 2, GAME_MAX); s.mon = monNum(s.mon);
  if (!['rand', 'me', 'pick', 'ai'].includes(s.who)) s.who = 'rand';
  if (!['rand', 'me', 'ai'].includes(s.soloWho)) s.soloWho = 'ai';   // alone: Hunted (ai), Monster (me) or Either (rand)
  s.opt = s.opt && typeof s.opt == 'object' ? s.opt : {};
  if (s.opt.land != null) { s.opt.obj = [0, 1, 3][s.opt.land] ?? 1; delete s.opt.land }
  s.opt = optNow(s.opt); s.opt = seaPick(s.opt, seaOf(s.opt));   // (the amounts as they were before 39c)
  if (s.mode == 'hunt' && !s.opt.gunfullSet) s.opt.gunfull = true;   // Hunt starts with full guns unless the host turns it off
  s.monBack = s.monBack === true;   // (killing it ends the night unless the host turns this on)
  for (const [g, ks] of [['guns', ['shotgun', 'rifle', 'revolver']], ['heavy', ['fork', 'axe', 'bar', 'machete', 'spear', 'bat', 'knife']], ['flash', ['flash']], ['med', ['tq']], ['helm', ['helm']], ['nvg', ['nvg']]])
    if (s.opt[g] === false) { s.opt.items = {...s.opt.items}; for (const k of ks) s.opt.items[k] = false; delete s.opt[g] }
  if (!Array.isArray(s.pick)) s.pick = []; if (!Array.isArray(s.bar)) s.bar = []; s.no = mcNo(s.no);
  /* once: Hunted was what everybody started with; now it says "I would rather not", and whoever has not said it may be drawn (39ba) */
  if (!s.rv) { s.rv = 1; if (s.role == 'h') s.role = 'e' }
  /* once: taking over an unnamed game used to leave "<old host>'s night" behind as this player's own typed name */
  if (!s.nv) { s.nv = 1; if (/^.+'s night$/.test(s.name || '')) s.name = '' }
  if (s.vis) { delete s.vis; s.open = false; store.del('semi') }   // (once there was a third kind of game, for people the host picked: it is a private one)
  delete s.ppl; return s;
})();
const LB = {host: false, code: '', players: [], key: '', loadId: ''};
/* once the lobby is open (Create lobby was pressed, or we host a game handed over to us), its settings are fixed:
   the people are the main thing, and the settings can be looked at read-only but changed only after leaving. */
const lobbyLocked = () => !LB.solo && !!LB.host && !!LB.locked && !LB.stage;
/* The lobby stays open while the host goes back to setup (LB.stage = 1 with a code): then the settings are editable,
   and the code, the players and the server room are kept. */
const setLocked = () => !LB.host || (!LB.solo && !!LB.locked && !LB.stage);
const CAP = () => LB.pub ? clamp(SET.max, 2, GAME_MAX) : max(1, setHn(SET) + setMon(SET));   // everybody in one game, humans and monsters
/* the real players a game lets in: every human, and every monster the AI does not play */
const ROOM = () => max(1, CAP() - (LB.pub ? 0 : mcPlan(SET, LB.solo).filter(s => s.w == 'a').length));   // (in the public game a person may be the monster: 94f-pub-role)
const myName = () => limitText(ME.name, NAME_MAX) || 'Stranger';
/* ---------- loadouts (93-customize): each player may pick one in the lobby ----------
   The helpers come from the loadout part of the character screen. Without them the lobby works as it always did. */
const lobLoadList = () => { try { const L = typeof myLoadouts === 'function' ? myLoadouts() : []; return (Array.isArray(L) ? L : []).filter(l => l && l.id != null && l.ap && typeof l.ap == 'object').slice(0, LO_MOST) } catch (e) { return [] } };
/* the main-menu loadout is the default for a game; one that comes on by itself for this kind of night goes before it, and a pick
   by hand (LB.loadId) before both, for that game only (93e) */
function lobLoadNow() {
  const L = lobLoadList(); if (!L.length) return null;
  const id = loNow(L).id;
  return L.find(l => String(l.id) === String(id)) || L.find(l => JSON.stringify(l.ap) === JSON.stringify(ME.ap)) || L[0];
}
const lobLoadAp = () => { const l = lobLoadNow(); if (l) loTold(l); return l && l.ap && typeof l.ap == 'object' ? cleanAp(l.ap) : ME.ap };
const lobLoadName = () => { const l = lobLoadNow(); return l ? limitText(String(l.name || 'Loadout'), TITLE_MAX) : '' };
/* the name someone typed for this game, or nothing. A game nobody named is sent out without a name: every page shows it as
   its host's night ("Ada's night", 95d-hosts gameTitle), so the name follows the host when someone else takes over */
const typedName = () => { const n = limitText(SET.name, TITLE_MAX); return n == nightOf(myName()) ? '' : n };
const nightOf = n => n + "'s night";
const gameName = () => typedName() || nightOf(myName());
/* what an AI monster is called: with more than one, which (the first is the brown one, the second the dark one, the third the
   grey one: skin 0, 1 and 2) */
const monName = (i, n) => n > 1 ? ['The first monster', 'The second monster', 'The third monster'][i] || 'A monster' : 'The monster';
const rOK = r => ['h', 'e', 'm'].includes(r) ? r : 'h', nOK = n => limitText(n, NAME_MAX) || 'Guest';
/* SET is this player's own setup, except while they run a game that is not theirs (taken over from a host who left, or
   the public game): then LB.mine holds their own until they are out of it (setKeep, setMine). Only their own is ever
   saved as theirs; the game's is kept next to its code, so a reload in the middle of it goes on with the same game. */
function setKeep() { if (!LB.mine) LB.mine = JSON.parse(JSON.stringify(SET)) }
function setMine() {
  if (!LB.mine) return; mxWas = null;
  const role = SET.role;   // the wish is always this player's own
  for (const k in SET) if (!(k in LB.mine)) delete SET[k];
  Object.assign(SET, LB.mine, {role}); LB.mine = null; store.del('hostset'); store.set('lobby', SET);
}
function saveSet() {
  if (!LB.mine) { store.set('lobby', SET); return }
  store.set('lobby', {...LB.mine, role: SET.role});
  if (LB.host && LB.code) store.set('hostset', {code: LB.code, pub: LB.pub ? 1 : 0, pn: LB.pn, s: SET});
}
/* this page loaded again while it ran such a game: the game's setup, not our own */
function setTake(code) {
  const h = store.get('hostset', null); if (!h || h.code != code || !h.s || typeof h.s != 'object') return;
  setKeep(); Object.assign(SET, h.s); if (h.pub) { LB.pub = 1; LB.pn = +h.pn || 0 }
}
const svL = () => { if (setLocked()) { lobbyUI(); return } saveSet(); pushLobby(); lobbyUI() };

/* ---------- the play screen and its three choices ---------- */
let pView = 'choose';
function playView(v) {
  const from = $('play').hidden ? '' : pView;
  pView = v;
  for (const [id, k] of [['pChoose', 'choose'], ['pJoin', 'join'], ['pOpen', 'open'], ['pGo', 'go'], ['pRole', 'role']]) $(id).hidden = k != v;   // ('go': on the way in, 94d-join-go)
  clearInterval(playView.t);
  if (v == 'open') { listAsk(); playView.t = setInterval(() => { if (!$('play').hidden && pView == 'open') listAsk(); else clearInterval(playView.t) }, 6000) }
  if (v == 'join') { joinMsg(''); setTimeout(() => $('codeIn').focus(), 30) }
  netUI();
  const back = v == 'choose' && {join: $('cJoin'), open: $('cOpen')}[from];
  const f = back && !back.disabled ? back : v == 'open' ? $('olist').querySelector('button:not(:disabled)') || $('bOCreate') : $(v == 'choose' ? 'pChoose' : v == 'join' ? 'pJoin' : 'pGo').querySelector(v == 'choose' ? '.choice:not(:disabled)' : 'input,button');   // (back from one of the ways in: that way again)
  if (f && DEV != 'touch' && v != 'join') f.focus();
}
function openPlay() { audioInit(); show('play'); netUI(); playView('choose'); $('bBack2').hidden = !resumable(); if (!$('bBack2').hidden && DEV != 'touch') $('bBack2').focus() }
$('bPlay').onclick = openPlay;
$('bPB').onclick = () => { if (pView != 'choose') { playView('choose'); return } if (!LB.host) Net.room = null; show('menu'); $('bPlay').focus() };
for (const b of document.querySelectorAll('#play [data-back]')) b.onclick = () => { joinStop(); playView('choose') };
/* stop asking to get into a game (going back, or a 'no') */
function joinStop() { wantDrop(); resumeIn.next = null; clearTimeout(joinCode.t); clearTimeout(joinCode.r); if (LB.joining) { if (Net.room == LB.joining && G.phase == 'menu') Net.send('bye', {}); LB.joining = null; Net.room = null } LB.hold = null }
$('cCreate').onclick = () => askCreate();
$('cJoin').onclick = () => playView('join');
$('cOpen').onclick = () => playView('open');
$('bToOpen').onclick = () => { joinStop(); playView('open') };
$('bOCreate').onclick = askCreate;
/* making a game asks two things, which belong to that game and are asked only here (owner message 346): what it is called,
   and a public game (listed under Open games, anyone can join) or a private one (only with its code or an invite). The settings after it never show or
   change them: something else needs another game. From here on people can join, while it is being set up too. */
function createGame(open, name) { hostGame(0, open, name) }
function askCreate() {
  const online = Net.kind == 'online';
  const box = el('div', 'tl sym vispick'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Who can join');
  const nm = el('input'), nf = el('label', 'cgn'); nm.type = 'text'; nm.id = 'cgName'; nm.maxLength = TITLE_MAX; nm.placeholder = nightOf(myName()); nm.value = typedName(); nm.autocomplete = 'off'; nm.spellcheck = false; nm.enterKeyHint = 'done';
  nf.append(el('span', null, 'Name of the game'), nm);
  let pick = null, go = null;
  const make = () => pick == null ? false : createGame(pick == 1, nm.value);
  nm.onkeydown = e => { if (e.key != 'Enter' || e.isComposing) return; e.preventDefault(); if (pick == null) (box.querySelector('button:not(:disabled)')).focus(); else go.click() };
  const choose = v => {
    pick = v;
    for (const b of box.querySelectorAll('button[data-v]')) b.setAttribute('aria-pressed', b.dataset.v == v ? 'true' : 'false');
    if (go) { go.disabled = false }
  };
  for (const [v, label, note] of [[1, 'Public', 'Anyone can join. It is listed under Open games.'], [0, 'Private', 'Only with the code, or when you invite them.']]) {
    const b = el('button'); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = artSvg(v == 1 ? ACH_IC.people : ACH_IC.lock);
    b.append(el('span', 'tn', label), el('small', null, note));
    if (v && !online) { b.disabled = true; b.classList.add('na'); b.querySelector('small').textContent = 'Needs the game server.' }
    b.onclick = () => { if (!b.disabled) choose(v) };
    box.append(b);
  }
  const wrap = el('div', 'cgw'); wrap.append(nf, box);
  dlgOpen({
    title: 'Create a game',
    text: online ? 'You choose these once: the name, and public or private. They stay until you leave this game.'
      : 'The game server cannot be reached right now, so only a private game can be made.',
    body: wrap,
    buttons: [['Cancel', 'txt'], ['Create game', 'big', make]],
    cls: 'ask create',
    focus: DEV == 'touch' ? undefined : box.querySelector('button:not(:disabled)')
  });
  go = $('dlgR').querySelector('.big'); if (go) go.disabled = true;
}
$('bSolo').onclick = () => hostGame(1);
/* who is out there; without a server there is only you and the AI */
const netOK = () => Net.kind == 'online' || Net.kind == 'tabs';
function netUI() {
  const on = Net.kind == 'online', tabs = Net.kind == 'tabs', w = Net.who;
  const txt = on ? (w ? (w.n < 2 ? 'Online. You are the only one here right now.' : 'Online. ' + w.n + ' people here' + (w.g ? ', ' + w.g + (w.g == 1 ? ' night' : ' nights') + ' being played.' : '.')) : 'Online.')
    : tabs ? 'No game server here: only other windows of this browser can join. Alone with AI always works.'
    : NET_SERVER && !Net.tried ? 'Looking for the game server...' : 'The game server cannot be reached right now. You can play alone with AI.';
  const full = on && w && w.cap && w.act >= w.cap;
  $('nst').textContent = full ? 'Online. The woods are full right now: you will wait in line for a place (alone with AI always works).' : txt; $('nst').classList.toggle('on', on);
  $('mNet').textContent = on ? (w && w.n > 1 ? w.n + ' people online' : 'Online') : tabs ? '' : NET_SERVER && !Net.tried ? '' : 'Offline. You can play alone with AI.';
  $('mNet').classList.toggle('on', on);
  $('cCreate').disabled = $('cJoin').disabled = !netOK();
  $('cOpen').disabled = $('bToOpen').disabled = !on;
  $('cOpenS').textContent = !on ? 'Needs the game server.' : w && w.open ? (w.open == 1 ? 'One game is open now.' : w.open + ' games are open now.') : 'Games anyone can join, no code needed.';
  $('play').classList.toggle('off', !netOK());
  netLost();
}
/* the connection dropped while we were in a lobby, joining or looking at the list. It is usually back in a second or two (a
   phone coming back from sending the link to a friend), so we stay where we are, say so, and go on when it is back
   (netUp). Only a lobby without a server for a whole minute closes. */
function netLost() {
  const on = netOK(), lob = !$('lobby').hidden && !LB.solo;
  if (on || !lob) { clearTimeout(netLost.t); netLost.t = 0 }
  else if (!netLost.t && window.__T != 1) netLost.t = setTimeout(() => {
    netLost.t = 0; if (netOK() || $('lobby').hidden || LB.solo) return;
    LB.host = false; LB.in = 0; LB.code = ''; LB.gone = 1; Net.room = null; pubOff(); openPlay(); toast('The game server cannot be reached, so the lobby closed.', 5);
  }, 60e3);
  if (lob && netLost.was != on) lobbyUI();
  if (!$('play').hidden && netLost.was != on) {
    if (pView == 'open') { LB.list = null; on ? listAsk() : openList(null) }
    if ((pView == 'join' || pView == 'go') && LB.joining) joinMsg(on ? 'Joining...' : 'The connection dropped. Getting it back...', 'wait');
    else if (pView == 'join' && !WANT.code) joinMsg(on ? '' : 'Looking for the game server...', on ? '' : 'wait');
  }
  netLost.was = on;
}

/* ---------- join with a code ---------- */
const WHY = {none: 'There is no game with that code. Check the letters, or ask for the code again.', started: 'That game is not letting anyone in right now. Try again in a moment.', full: 'That game is full. Every place is taken, by people or bots.', slow: 'The game did not answer. Try again in a moment.'};
const HOLD = {cut: 'The night is just starting. You will be in as soon as the sun is down.', res: 'They are finishing a night. You will be in for the next one.',
  next: 'This game lets people in between nights, and a night is on. You will be in for the next one.'};   // "Let people join mid-game" off
function joinMsg(t, kind = '', meta) {
  const j = $('jn');
  j.textContent = ''; j.className = 'jn ' + kind;
  if (kind == 'bad') $('toast').hidden = true;   // one message at a time (a toast from a tap in the list would repeat it)
  $('bJoin').disabled = kind == 'wait' && !!LB.joining;   // asking already: no second tap
  if (meta) {
    const c = el('div', 'gcard');
    /* the game's name, who hosts it (same-named games told apart; 95d-hosts), then what kind of night it is */
    c.append(el('b', null, gameTitle(meta)), hostEl(meta), el('span', null, [PHASE[meta.ph], gameMeta(meta)].filter(Boolean).join(' · ')));
    j.append(c);
  }
  if (t) j.append(el('p', null, t));
}
/* real people in it, of how many can be (an AI takes no player's place), in a lobby and in a night: the same number everywhere (owner message 499) */
const gameMeta = m => [MODES[m.mode] && !MODES[m.mode].pub ? MODES[m.mode].n : '', (MAP_TYPES[m.map] || [])[0], m.sea ? 'Winter' : '', playTxt(m.n || 1, m.cap || m.max), monTxt(monNum(m.mon)), m.pub ? 'join any time' : m.last && MODES[m.mode] ? ownTxt(m) : m.len ? lenTxt(m.len) : ''].filter(Boolean).join(' · ');
$('codeIn').oninput = () => {
  const i = $('codeIn'); i.value = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  LB.peek = null;
  if (i.value.length == 4) { if (Net.kind == 'online') { joinMsg('Checking that code...', 'wait'); Net.send('peek', {code: i.value, pid: myPid()}) } else joinMsg('') ; $('bJoin').focus() }
  else joinMsg('');
};
$('codeIn').onkeydown = e => { if (e.key == 'Enter') $('bJoin').click() };
/* typed: from the code screen, which stays. Every other way in (the list, a friend, a link) never shows it (94d-join-go) */
function joinCode(c, typed) {
  audioInit(); if (!typed) goView();
  c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.length != 4) { joinMsg('Codes have four letters or numbers.', 'bad'); return }
  if (!netOK()) { if (NET_SERVER) wantJoin(c, typed); else joinMsg('You are offline, so there is no one to join.', 'bad'); return }
  wantDrop();
  $('codeIn').value = c;
  if (LB.joining && LB.joining != c) joinStop();
  LB.host = false; LB.solo = false; LB.in = 0; LB.gone = 0; LB.hold = null; LB.code = c; LB.players = []; LB.joining = c; LB.loadId = ''; Net.room = c; LB.jt0 = Date.now();
  joinMsg('Joining...', 'wait', LB.peek && LB.peek.code == c ? LB.peek.meta : null);
  loAsk(c, () => joinAsk(c));
}
/* a game to go into as soon as the game server answers: a link was opened, a code typed or a friend's card tapped while the
   connection was still coming up, or had just dropped. It is kept and tried again the moment we are online (netUp), for
   a minute and a half; Back forgets it. */
const WANT = {code: '', t: 0};
const WANT_MS = 90e3;
function wantDrop() { clearTimeout(WANT.t); WANT.code = '' }
function wantJoin(c, typed) {   // typed: from the code screen (joinCode)
  const left = Math.max(0, WANT.code == c ? WANT.until - Date.now() : WANT_MS);
  joinStop(); LB.host = false; LB.solo = false; LB.in = 0; LB.code = ''; Net.room = null;
  if (!typed) goView(); else if (pView != 'join') playView('join');
  $('codeIn').value = c; WANT.code = c; WANT.typed = typed; WANT.until = Date.now() + left;
  joinMsg('Connecting to the game server. You go in as soon as it answers.', 'wait');
  WANT.t = setTimeout(() => { wantDrop(); joinMsg('The game server cannot be reached right now. ' + (TOUCH ? 'Tap' : 'Press') + (pView == 'go' ? ' Back and try again.' : ' Join to try again.'), 'bad') }, left);
}
{ const u0 = netUp; netUp = () => { u0(); const c = WANT.code; if (c) { wantDrop(); if (G.phase == 'menu' && !LB.code) joinCode(c, WANT.typed) } } }
/* ask the host to let us in; while they hold us (a sunset or the results), ask again every few seconds.
   Online the server has already said the game is there (or answered 'none' at once), so a busy host (a phone
   in the middle of a night) gets a while: we ask again every 7 s, for up to 45 s, before giving up. Asking twice
   is harmless: the host knows us by our lasting id. */
function joinAsk(c) {
  if (LB.joining != c || LB.host) return;
  Net.send('join', {name: myName(), pid: myPid(), ap: lobLoadAp(), role: SET.role, load: lobLoadName(), st: lobStMine(), po: lobPo() || undefined, dn: DENS_V, mk: MKN, rv: 1, ...roleSay()});
  clearTimeout(joinCode.t); clearTimeout(joinCode.r);
  const on = Net.kind == 'online';
  joinCode.t = setTimeout(() => {
    if (LB.in || G.phase != 'menu' || LB.host || LB.joining != c) return;
    if (on && Date.now() - (LB.jt0 || 0) < 45e3) { joinMsg('The host is busy. Still asking...', 'wait'); joinAsk(c); return }
    joinMsg(on ? WHY.slow : WHY.none, 'bad'); joinStop();
  }, on ? 7000 : 2200);
}
/* still in this game's lobby: say so to its host (they know us by our lasting id) */
const rejoinSay = () => Net.send('join', {name: myName(), pid: myPid(), ap: lobLoadAp(), role: SET.role, load: lobLoadName(), st: lobStMine(), po: lobPo() || undefined, dn: DENS_V, mk: MKN, rv: 1, ...roleSay()});
$('bJoin').onclick = () => joinCode($('codeIn').value, 1);

/* ---------- open games ---------- */
function listAsk() { if (Net.kind == 'online') { Net.send('list', {pid: myPid()}); if (!LB.list) openList(null) } else openList(null) }
function openList(rooms) {
  const L = $('olist'), E = $('oEmpty');
  /* rows already on screen are refreshed in place (no fade-in again); focus stays on the same game */
  const seen = new Set([...L.children].map(b => b.dataset.code)), fc = document.activeElement && L.contains(document.activeElement) ? document.activeElement.dataset.code : null;
  L.textContent = '';
  if (Net.kind != 'online') { E.hidden = false; E.textContent = 'The game server cannot be reached right now. You can still play alone with AI.'; return }
  if (!rooms) { E.hidden = false; E.textContent = 'Looking for open games...'; return }
  E.hidden = !!rooms.length;
  E.textContent = 'No other open games right now. Create a public game and it shows here for others.';
  const now = Date.now();
  /* the same name and the same host's name (two people called Sam): only then the code tells them apart */
  const same = r => rooms.some(x => x != r && gameTitle(x) == gameTitle(r) && hostOf(x).name == hostOf(r).name);
  for (const r of rooms) {
    if (!/^[A-Z0-9]{4}$/.test(String(r.code))) continue;
    const b = el('button', 'og'); b.setAttribute('role', 'listitem'); b.dataset.code = r.code; if (seen.has(r.code)) b.style.animation = 'none';
    /* its name, then who hosts it (a friend marked; 95d-hosts), so games with the same name are told apart */
    const a = el('div', 'ogn'), hl = el('span', 'ogh'); hl.append(hostEl(r), (hostOf(r).name ? ' · ' : '') + (PHASE[r.ph] || PHASE.lobby) + (same(r) ? ' · ' + r.code : ''), el('span', 'oga', ' · ' + ago(now - (+r.at || now))));
    a.append(el('b', null, gameTitle(r)), hl);
    /* a night with every place taken (bots count) cannot be joined: shown, and the button does nothing. The night
       you were in yourself always takes you back (the server says so: r.back), full or not; a game you just left
       says "Go back in" too (no pop-up ever asks) */
    /* a game whose host removed us offers no way in either */
    const out = !!r.out || wasRemoved(r.code), full = !out && !!r.full && !r.back, mine = !out && (!!r.back || justLeft(r.code) && !r.full), m = el('div', 'ogm');
    m.append(el('span', null, gameMeta(r)), el('i', full || out ? 'full' : mine ? 'mine' : null, out ? 'Removed' : full ? 'Full' : mine && (r.back || r.ph != 'night' || r.late !== 0) ? 'Go back in' : r.ph == 'night' ? (r.late === 0 ? 'Join next night' : 'Join now') : 'Join'));
    b.append(a, m); b.classList.toggle('isfull', full || out); b.setAttribute('aria-disabled', full || out);
    b.onclick = () => { if (out) { toast('You cannot go back into that game.'); return } if (full) { toast('That game is full. Every place is taken, by people or bots.'); return } LB.peek = {code: r.code, meta: r}; joinCode(r.code) };   // "Joining..." shows the game and its host
    L.append(b); if (fc == r.code) b.focus({preventScroll: true});
  }
}
const PHASE = {lobby: 'In the lobby', night: 'In the woods', res: 'Between nights'};
const ago = ms => ms < 60e3 ? 'just now' : ms < 3600e3 ? floor(ms / 60e3) + ' min ago' : ms < 864e5 ? floor(ms / 3600e3) + ' h ago'
  : ms < 1728e5 ? 'yesterday' : ms < 30 * 864e5 ? floor(ms / 864e5) + ' days ago' : ms < 365 * 864e5 ? floor(ms / (30.4 * 864e5)) + (ms < 60.8 * 864e5 ? ' month ago' : ' months ago') : 'over a year ago';
$('bRef').onclick = () => { LB.list = null; openList(null); listAsk() };

/* ---------- a game being set up ---------- */
function hostGame(alone, openChoice, name) {
  audioInit(); joinStop(); pubOff();
  /* the choice from askCreate belongs to this new game (after pubOff, which puts back the player's own setup) */
  if (!alone && typeof openChoice == 'boolean') { SET.open = openChoice; SET.name = limitText(name || '', TITLE_MAX); saveSet() }
  if (LB.cd) { clearTimeout(LB.cd.t); LB.cd = null } cdHide();
  LB.host = true; LB.solo = !!alone; LB.locked = 0; LB.joining = null; LB.gone = 0; LB.in = 1; LB.key = rid(16); LB.code = ''; LB.loadId = ''; LB.mk = ''; Net.room = null;
  /* the game is there at once: it has its code, a public one is listed, and people can join while it is being set up. Open
     lobby then shows the host who is here.
     (tests with __T skip the extra tap, so their setup-and-start scripts stay as they were) */
  LB.stage = !alone && !window.__T;
  LB.players = [{id: Net.id, pid: myPid(), name: myName(), ap: lobLoadAp(), role: SET.role, mk: MKN, load: lobLoadName(), st: lobStMine(), fc: ME.fc || undefined, dn: DENS_V}];
  mcFresh();
  if (!alone) askCode(typeof openChoice == 'boolean' ? openChoice ? 'pub' : 'code' : undefined);   // the room and its code exist at once: friends can join while the host is still in settings
  show('lobby'); lobbyUI();
  if (DEV != 'touch') (LB.stage ? $('bStage') : $('bGo')).focus({preventScroll: true});
}
/* the server hands out the code; with only other windows of this browser (or no answer), make one here */
function askCode(lv) {
  clearTimeout(askCode.t);
  const mine = () => { if (!LB.host || LB.solo || LB.code) return; useCode(newCode()) };
  if (Net.kind != 'online') { mine(); return }
  Net.send('host', {key: LB.key, pid: myPid(), lv});   // (lv: who can join, for good. The public game says nothing here: its first 'lob' does)
  askCode.t = setTimeout(mine, 4000);
}
function useCode(c) { if (LB.code) return; LB.code = c; Net.room = c; store.set('hostkey', {code: c, key: LB.key}); if (LB.mine) saveSet(); pushLobby(); lobbyUI() }
/* Players: 2 to 12 */
/* many numbers in a row are a slider (owner message 498): 94q-setup-slider */
stepSlider('sMax', Array.from({length: GAME_MAX + 1}, (_, i) => i), v => v ? String(v) : 'None', v => { SET.hn = v; svL() });
stepSlider('sLen', LENS, v => lenTxt(v), v => { SET.len = v; svL() });
stepSlider('sGoals', [1, 2, 3, 4, 5, 6, 7, 8], v => String(v), v => { SET.goals = v; svL() });
/* (a switch with data-on and data-off says only what goes for it as it stands: owner message 422) */
const togSay = b => { const t = b.querySelector('small[data-on]'), s = t && t.dataset[b.getAttribute('aria-pressed') == 'true' ? 'on' : 'off']; if (t && t.textContent != s) t.textContent = s };
const tog = (id, v) => { const b = $(id); b.setAttribute('aria-pressed', !!v); togSay(b) };
const pressed = (id, v) => $(id)._set ? $(id)._set(+v) /* (a slider: 94q) */ : $(id).querySelectorAll('button[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v == v));
/* who will be the monster, as the lobby list shows it (the host's choice; 'rand' is drawn when the night starts) */
function monWill(p) {
  return mcNow().some(s => (mcWho(s) || {}).id == p.id);   // (94l-mon-pick)
}
/* a read-only summary of the game's settings for the open lobby: what is set, in plain rows, not the editable setup form.
   Advanced options sit under one fold, so there is a single way in (Game settings) and no second copy of the setup screen. */
function sumRows(wrap, rows) {
  wrap.textContent = '';
  for (const r of rows) {
    if (!r) continue;
    const [k, v] = r; if (v == null || v === '') continue;
    const d = el('div', 'sumrow'); d.append(el('span', 'sumk', k), el('b', 'sumv', v)); wrap.append(d);
  }
}
function lobbySumUI(c, o, hn, who, al) {
  if (!LB.host && !LB.cfg) return;
  const up = s => s.replace(/^./, x => x.toUpperCase());
  const val = (id, v) => { const g = $(id), b = g && g.querySelector(`button[data-v="${v}"]`); return b ? tileName(b) : '' };
  const M = MODES[c.mode] || MODES.classic, n = setMon(c), wake = setWake(c), stg = !!(LB.host && LB.stage && !al);
  if (stg) return;
  const nm = LB.host ? gameName() : (c.name || (typeof gameTitle == 'function' ? gameTitle(lobMeta()) : 'A night in the woods'));
  const sea = seaOf(o), mapLine = [val('sMap', o.map ?? 1), val('sSea', sea), (o.wx | 0) ? val('sWx', o.wx | 0) : 'Changing weather', amtAll(amtUp({...o})) != 2 && partSay('mapsec', c, o)[2]].filter(Boolean).join(' \u00b7 ');
  sumRows($('sumList'), [
    ['Name', nm],
    ['Mode', [M.n, ownTxt(c)].filter(Boolean).join(' \u00b7 ')],
    ['Map', mapLine],
    ['Humans', (hn ? 'Up to ' + hn + (c.fill || al ? ' \u00b7 bots fill empty places' : ' \u00b7 no bots') : 'None')],
    ['Monsters', n ? [monHid() ? up(monTxt(n)) + ', kept secret' : up(mcAllB(mcKinds(c)) ? monTxt(n) : mkTxt(c)), monHid() ? '' : mcWhoSay(), wake ? 'wakes ' + wakeTxt(wake) : 'awake at once', (c.mode || 'classic') == 'night' ? (B => B.every(Boolean) ? 'comes back a minute later if killed' : B.some(Boolean) ? 'not all of them come back if killed' : 'killing it ends the night')(mcPlan(c).map(s => mxV({mx: s.x}, 'b') ?? !!c.monBack)) : ''].filter(Boolean).join(' \u00b7 ') : 'No monster'],
    ['Players', al ? 'Only you' : 'Up to ' + clamp(LB.host ? ROOM() : +c.cap || hn + n, 1, SEAT_MAX) + ' can join'],
    ['When people can join', lateOn(c) ? 'Before and during the night' : 'Before the night'],
  ]);
  const off = ITEM_GROUPS.flatMap(g => g[1]).filter(([k]) => (o.items || {})[k] === false).length;
  const pw = typeof powersIn == 'function' ? powersIn(mcPlan(c).filter(s => mxV({mx: s.x}, 'p') ?? o.mnv !== false).map(s => s.k)).map(p => p.n).join(', ') : '';
  sumRows($('sumAdv'), [
    ['How dark', val('sDark', o.dark ?? 1)],
    ['Buildings and gear', [val('sAll', amtAll(amtUp({...o}))), amtSum(o)].filter(Boolean).join(' \u00b7 ')],
    ['Bots', val('sComp', o.comp ?? 1)],
    ['People start', val('sSpr', o.spr ?? 0)],
    n ? ['Monster strength', monHid() ? 'Secret' : mxEach(c) ? mcPlan(c).map((s, i, L) => mcNth(i, L.length) + ': ' + mxLine(s).toLowerCase()).join('. ') : mxLine(mcPlan(c)[0])] : null,
    n ? ['Monster power', monHid() ? 'Secret' : pw || 'No power'] : null,
    ['People start with', val('sKit', startShown(c))],
    ['Guns start full', fullGuns(c) ? 'Yes' : 'No'],
    ['Legendary finds', val('sLeg', o.leg ?? 1)],
    ['Lives', LIVES_N[setLives(c)]],
    ['Friendly fire: people', o.ff === false ? 'Off' : 'On'],
    ['Friendly fire: monsters', o.ffm === true ? 'On' : 'Off'],
    al ? null : ['Boot whoever kills you', bootSet(c) ? 'On' : 'Off'],
    al ? null : ['Boot killers by itself', autobSet(c) ? 'On' : 'Off'],
    ['The dead can watch', o.specM === false ? 'Off' : 'On'],
    ['Things to find', off ? off + ' hidden' : 'All here'],
  ]);
}
function lobbyUI() {
  loSync();   // a loadout that comes on by itself for this kind of night (93e)
  setupArt();   // (the pictures: 94g-setup-art)
  mxFold();   // (the strength of an older save becomes the monsters' level: 94m)
  if (typeof partFold == 'function') partFold();   // keep the fold state in step with this screen size (94h)
  const al = LB.host && LB.solo, stg = !!(LB.host && LB.stage && !al), c = LB.host ? SET : LB.cfg || SET, o = c.opt || {}, locked = setLocked();
  const inlobby = !al && !stg && (!LB.host || !!LB.locked);
  $('lobby').classList.toggle('inlobby', inlobby); $('lobby').classList.toggle('staging', stg); if (!inlobby && !al) lobPop('');
  $('bLobbySet').hidden = !inlobby; $('lobStage').hidden = !inlobby;
  const boss = LB.players[0] && !LB.host ? cleanName(LB.players[0].name) : '';
  $('lKind').textContent = stg ? [gameName(), SET.open ? 'Public' : 'Private', LB.players.length > 1 ? LB.players.length + ' here' : LB.locked ? 'Lobby still open' : ''].filter(Boolean).join(' \u00b7 ') : al ? 'Alone with AI' : LB.host ? 'You are the host' : boss ? 'Hosted by ' + boss : '';
  $('soloH').textContent = stg ? (LB.locked ? 'Change settings' : 'Set up your game') : al ? 'Your night' : LB.host ? gameName() : LB.cfg ? gameTitle(lobMeta()) : 'A night in the woods';
  /* Leave only where it means leaving other people; from the open lobby the host goes back to its settings */
  $('bLeave').querySelector('span').textContent = al || LB.host && (!stg || !LB.locked && !othersHere()) ? 'Back' : 'Leave';
  $('codeRow').hidden = al || stg && !LB.code; $('pbox').hidden = al || stg;
  $('tFill').hidden = $('tLate').hidden = al; $('tSpec').hidden = al || !monNum();
  /* Who is the monster: alone it is simply what you play as; with others, the wish row only counts for Random */
  const who = al ? SET.soloWho : c.who || 'rand';
  $('lobby').classList.toggle('solo', al); placeCode();
  $('whoL').textContent = al ? 'You play as' : setMon(c) > 1 ? 'Who plays them' : 'Who plays it'; $('wakeRow').querySelector('span').firstChild.data = setMon(c) > 1 ? 'They wake' : 'It wakes';
  for (const [v, a, b] of [['rand', 'Either', 'Random'], ['me', 'Monster', 'Me'], ['ai', 'Hunted', 'AI']]) tileRename($('sWho').querySelector(`[data-v=${v}]`), al ? a : b);
  /* no monster: nothing about it is asked. A mode that needs one (the hunt) says so on the button, which stays in its place */
  const nm = setMon(c), need = !!modeOf(c).one, m0 = $('sMon').querySelector('[data-v="0"]');
  if (nm && MS.beast) { const K = mcKinds(c), has = k => K.includes(k) || K.includes('r'); if (has('p')) paleBuild(); if (has('s')) skinBuild(); if (K.includes('f')) shrikeBuild() }   // (made in slices while people wait: 19-monster)
  $('whoRow').hidden = $('wakeRow').hidden = !nm; $('monsec').classList.toggle('none', !nm); $('roleRow').hidden = al || stg || !mcChance();
  m0.classList.toggle('na', need); m0.setAttribute('aria-disabled', need); m0.lastChild.textContent = need ? 'Needs one' : '';
  $('code').textContent = LB.code || '····'; $('bCopy').disabled = $('bShareG').disabled = !LB.code;
  /* an open game shares a link and shows no code; a private one keeps its code (Copy) and a link (Share) */
  const opn = !!c.open && (Net.kind == 'online' || !!NET_SERVER), lost = !al && !netOK() && !!NET_SERVER;   // lost: the connection dropped, and is coming back
  $('lnote').hidden = al || stg || inlobby && LB.host && !!LB.code;   // (in the open lobby: what a guest waits for, where the host has Start)
  $('codeRow').classList.toggle('open', opn); $('code').hidden = $('bCopy').hidden = opn;
  $('codeL').textContent = opn ? 'Anyone can join' : 'Friends join with this code';
  $('bShareG').querySelector('span').textContent = opn ? 'Share link' : 'Share';
  const hn = setHn(c);
  for (const [i, v] of [['sMap', o.map ?? 1], ['sMax', hn], ['sMon', nm], ['sWho', mcQuick()], ['sLen', setLen(c)], ['sLast', setLast(c)], ['sGoals', setGoals(c)], ['sFlares', setFlares(c)], ['sLeg', o.leg ?? 1], ['sLives', setLives(c)], ['sComp', o.comp ?? 1], ['sSpr', o.spr ?? 0], ['sDark', o.dark ?? 1], ['sSea', seaOf(o)], ['sWx', seaWx(seaOf(o), o.wx | 0)], ['sRole', SET.role]]) pressed(i, v);
  { const a = amtUp({...o}), v = amtAll(a); for (const [k] of AMTS) pressed('s_' + k, a[k]); pressed('sAll', v) } mixUI(o);
  seaUI(o);
  $('mapD').textContent = (MAP_TYPES[o.map ?? 1] || MAP_TYPES[1])[1];
  mcUI();   // each monster: who plays it, which kind (94l-mon-pick)
  tog('tFill', c.fill); tog('tSpec', o.specM !== false); tog('tFF', o.ff !== false); tog('tFFM', o.ffm === true); { const g = $('sKit'), h = c.mode == 'hunt'; for (const k of HUNT_NOKIT) g.querySelector(`[data-v="${k}"]`).hidden = h; g.classList.toggle('five', h) } tog('tBoot', bootSet(c)); tog('tAutob', autobSet(c)); for (const i of ['tBoot', 'tAutob']) { $(i).hidden = al || !!c.open; /* (always so in a public game: 94l-boot) */ $(i).classList.toggle('na', o.ff === false); $(i).setAttribute('aria-disabled', o.ff === false) } pressed('sKit', startShown(c)); tog('tLate', lateOn(c));
  tog('tGunFull', fullGuns(c)); $('tGunFull').classList.remove('na'); $('tGunFull').setAttribute('aria-disabled', 'false');
  /* the things to find, grouped */
  const op = $('opts');
  if (!op.childElementCount) for (const [g, L] of ITEM_GROUPS) {
    const d = el('div', 'igrp'); d.append(el('h4', null, g));
    const w = el('div', 'tl find');
    for (const [k, n] of L) { const b = el('button', 'ichip'); b.type = 'button'; b.dataset.k = k; b.innerHTML = itemArt(k); b.append(el('span', 'tn', n)); b.onclick = () => { if (!LB.host) return; const it = {...SET.opt.items}; it[k] = it[k] === false; SET.opt = {...SET.opt, items: it}; svL() }; w.append(b) }
    d.append(w); op.append(d);
  }
  op.querySelectorAll('.ichip').forEach(b => b.setAttribute('aria-pressed', (o.items || {})[b.dataset.k] !== false));
  const ho = $('hostOnly'); ho.classList.toggle('ro', locked); $('advO').classList.toggle('ro', locked);
  document.querySelectorAll('#hostOnly section button:not(.osh),#hostOnly section input,#psec input,#psec button:not(.osh),#advO section button').forEach(b => b.disabled = locked);
  $('bAdvR').hidden = !LB.host || locked; $('roHint').hidden = !inlobby; $('roHint2').hidden = !locked; $('bAdvR').disabled = locked || sameOpts(SET, SET_DEF); $('bMainR').hidden = !LB.host || locked || !!LB.pub; $('bMainR').disabled = sameMain(SET);
  $('bPre').hidden = $('bPre').disabled = locked;
  $('roHint').textContent = $('roHint2').textContent = $('roHintAdv').textContent = LB.host ? 'Locked while the lobby is open. Everyone stays in while you change them.' : 'Only the host can change these.';
  $('bSumEdit').hidden = !LB.host || !!LB.pub;
  if (inlobby) lobbySumUI(c, o, hn, who, al);
  advSum(c, o); toniteUI(c, o, hn, who); partsUI(c, o, hn, who, al); seatUI(c, al);
  const why0 = LB.host && !LB.pub ? nobodySet(SET) || tooMany() : '';   // (a game needs somebody in it, and room for those who are here: 94q)
  $('bStage').hidden = !stg; $('bStage').disabled = !!why0; $('bStage').textContent = why0 || LB.code ? (LB.locked ? 'Back to lobby' : 'Open lobby') : 'Create lobby';
  $('bGo').hidden = !LB.host || stg; $('bGo').disabled = !!why0 || (LB.host && !al && (!LB.code || lost)) || !!LB.cd; $('bGo').textContent = why0 ? why0 : lost ? 'Reconnecting...' : LB.cd ? 'Starting...' : 'Start the night';
  /* loadout picker: every player picks for themselves, also while they wait in someone else's lobby */
  const LL = lobLoadList(), curL = lobLoadNow(), segL = $('sLoad');
  $('poseRow').hidden = !inlobby; if (!inlobby) lobPoseBox(false);
  /* loadouts are chosen in the lobby, never before it; alone there is no lobby, so when one comes on by itself it says so over Start */
  const why = LL.length ? loWhy() : '';
  $('loadRow').hidden = !LL.length || !inlobby && !(al && (why || LB.loadId)); loRowAt(al); loSeen();
  if (LL.length) {
    segL.textContent = '';
    const l = curL || LL[0], i = Math.max(0, LL.indexOf(l)), nm = cleanTitle(String(l.name || 'Loadout')) || 'Loadout';
    const b = el('button', 'lobloadb'); b.id = 'bLobLoad'; b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-controls', 'lobLo');
    b.setAttribute('aria-expanded', /^lobLo/.test(lobPopOn()));
    b.setAttribute('aria-label', 'Loadout: ' + nm + '. ' + (why && 'On by itself ' + why.replace('F', 'f') + '. ') + 'See your loadouts.');
    try {
      if (typeof loIconPick == 'function') { const ic = el('span', 'loIco'); ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = '<svg viewBox="0 0 24 24">' + loIconPick(l, i)[2] + '</svg>'; b.append(ic) }
    } catch (e) {}
    { const t = el('span', 'lobloadw'); t.append(el('span', 'lobloadn', nm)); if (why) t.append(el('small', null, why)); b.append(t) }
    const cv = el('span', 'loCv'); cv.setAttribute('aria-hidden', 'true'); cv.innerHTML = '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>'; b.append(cv);
    b.onclick = () => lobLoOpen(); segL.append(b);
  }
  if (LL.length && lobPopOn() == 'lobLo') lobLoUI();
  /* the people here */
  lobWatch();   // who came or went since the last time (94b-modes-ui)
  /* rebuilt on every update (the host's lob every few seconds, friends' presence): only someone new fades in, or
     the whole list would flash (and a joiner's list could sit at its first, invisible frame) */
  const ul = $('plist'), was = new Set([...ul.children].map(li => li.dataset.id)); ul.textContent = '';
  /* the wish shows only while somebody is still to be drawn; whom the host has taken out is hunted (39ba) */
  const ROLE = {h: 'Hunted', e: 'Either', m: 'Monster'}, wish = !al && mcChance() && !monHid(), bar = mcBar();
  LB.players.forEach((p, i) => {
    const li = el('li'); li.dataset.id = p.id; if (was.has(p.id)) li.style.animation = 'none';
    const n = el('span', 'pn'); n.append(el('span', 'pnm', (p.id == Net.id ? myName() : cleanName(p.name)) + (p.id == Net.id ? ' (you)' : '')));
    if (i == 0) n.append(lobHost());
    const mon = monWill(p); li.classList.toggle('mon', mon); li.classList.toggle('me', p.id == Net.id);
    const role = bar.includes(p.pid || p.id) ? 'h' : p.role;
    n.children[0].after(el('span', 'prk', levelTag(p.st, mon ? 'm' : !wish || role == 'h' ? 'h' : role == 'm' ? 'm' : '', c.mode)));   // how good they are at what they are tonight (79-levels)
    li.append(!al && p.id != Net.id && p.fc ? profNameBtn(p, n) : n, mon ? lobMark('m', 'Monster', 'pm') : lobMark(role, wish ? ROLE[role] || '' : '', 'dim'));   // a name opens their profile (95b-profiles)
    if (!al && p.id != Net.id) frName(n.firstChild, p.fc);   // a friend's name is gold; anybody else is asked from their profile (95-friends)
    /* the host can remove someone (94b-modes-ui); everyone sees who just came in */
    if (LB.host && !al && p.id != Net.id && !LB.pub) li.append(kickBtn(p));
    if (wish && !mon && role == 'm') li.title = 'Wants to be the monster';
    if (lobFresh(p.id)) li.classList.add('fresh');
    ul.append(li);
  });
  /* many people: symbols without their words, and two to a row where the list is wide (ui-play2-lobby.css) */
  ul.classList.toggle('many', LB.players.length > 4);
  /* how many are here, of how many people can join (an AI monster takes a place: the same number friends see) */
  const room = LB.host ? roomNow() : clamp(+c.cap || hn + nm, 1, SEAT_MAX), n = LB.players.length;
  $('pcount').textContent = al ? '' : playTxt(n, room);
  /* friends into this game: the Friends panel, with Invite next to each friend */
  { const no = al || Net.kind != 'online' || !LB.code; $('bInv').hidden = no || stg; $('bInvS').hidden = no || !stg } if (typeof invAllUI == 'function') { invAllGo(); invAllUI() }   // (while it is being set up: beside the code)
  modesUI(c, al);
  $('lnote').textContent = lost ? 'The connection dropped. Getting it back...' : LB.host ? 'Getting the code...' : 'Waiting for the host to start the night.';
  if (typeof lobSceneSync == 'function') lobSceneSync();   // the people in the woods, with their loadouts (94j)
}
/* on a phone held sideways the code sits in the header row, so the people get the left column. In the open lobby what is
   yours (what you want to be, your loadout, Start or what you wait for) is a bar under the woods (#lbar) */
const LOB_SIDE = matchMedia('(max-height:500px) and (min-aspect-ratio:4/5)'), LOB_WIDE = matchMedia('(min-width:900px) and (min-height:501px)'), LOB_TALL = matchMedia('(min-width:900px) and (min-height:660px)');   // (the same three in setup3-side.css)
function placeCode() {
  const c = $('codeRow'), h = $('lobby').querySelector('.lhead'), side = LOB_SIDE.matches, B = $('lbar'), inl = $('lobby').classList.contains('inlobby');
  B.hidden = !inl;
  if (inl != ($('bGo').parentNode == B)) { if (inl) { B.prepend($('roleRow')); B.append($('lnote'), $('bGo')) } else { $('pbox').before($('roleRow')); $('pbox').after($('lnote')); $('bStage').after($('bGo')) } }
  if (side && c.parentNode != h) h.insertBefore(c, $('bLobbySet'));
  else if (!side && c.parentNode == h) $('lobby').querySelector('.lside').prepend(c);
  /* and in two columns Advanced options and Saved setups stand above Start, always in view, instead of at the end of the list */
  const b = $('sideBt'), l = $('hostOnly'), two = side || LOB_WIDE.matches;
  for (const id of ['bAdv', 'bPre']) if (two != ($(id).parentNode == b)) (two ? b : l).append($(id));
  /* alone, on a computer: how many play goes under the picture of the night, so the list shows whole */
  const ps = $('psec'), up = LOB_TALL.matches && $('lobby').classList.contains('solo');
  if (up != (ps.parentNode != l)) up ? b.before(ps) : l.insertBefore(ps, $('monsec'));
}
for (const q of [LOB_SIDE, LOB_WIDE, LOB_TALL]) q.addEventListener?.('change', placeCode); placeCode();
/* the host tells the game (and, through the server, the open-games list) who is in it and what it is doing:
   on every change in the lobby, and every few seconds whatever the game is doing. During a night it also
   carries G.pids, so whoever hosts next can give people back their person. */
/* for the open-games list and the server's instant 'full': places taken in the night (AI too), or people in the lobby */
function placesNow() {
  const night = G.phase != 'menu' && G.setup && G.setup.code == LB.code && G.ents;
  /* with "Let people join mid-game" off, newcomers wait for the next night: what counts is the room in the party */
  const byNight = night && lateSet();
  /* where bots make way for people, a bot's place is as good as free. A disconnected person's place stays theirs; the
     place of someone who left is free (94c-leave). The open woods say how many people are in them */
  const held = !byNight ? 0 : LB.pub ? roleReal().length : G.ents.filter(e => !e.left && (e.mon || !aiIsBot(e.id))).length;
  const taken = byNight ? (LB.pub ? G.ents.filter(e => !e.left && !aiIsBot(e.id)).length : modeOf().late ? held : nightTaken()) : LB.players.length, room = byNight ? nightMax() : ROOM();
  return {taken, full: (byNight && LB.pub ? held : taken) >= room || byNight && !LB.pub && humFull(!modeOf().late)};
}
const lobPhase = () => G.phase == 'menu' ? 'lobby' : (G.phase == 'cut' || G.phase == 'play') && !G.winner ? 'night' : 'res';
/* may people come in while the night is on: only if the host lets them, and never into places that bots have taken (owner message
   299). The public game is there to be jumped into: a bot always makes way (94b) */
const lateOn = c => !!c.pub || c.late !== false && !c.fill, lateSet = () => !!LB.pub || lateOn({late: SET.late, fill: SET.fill});
/* how many real people can be in it now: while a night is on, the humans and the monsters that somebody really plays */
const roomNow = () => G.phase != 'menu' && G.setup && G.setup.hn != null && G.setup.code == LB.code && !LB.pub ? max(1, G.setup.hn + G.setup.ents.filter(d => d.mon && d.own).length) : ROOM();
const lobCfgAll = () => ({ppl: roomNow(), max: CAP(), hn: LB.pub ? undefined : setHn(SET), ...placesNow(), fill: SET.fill, mon: setMon(SET), mk: SET.mk, who: SET.who, pickIds: LB.players.filter(p => SET.pick.includes(p.pid || p.id)).map(p => p.id), ...(LB.pub ? {} : mcCfg()), len: setLen(SET), last: setLast(SET), goals: setGoals(SET), flares: setFlares(SET), mode: SET.mode, wake: setWake(SET), monBack: SET.mode == 'night' && !!SET.monBack, pub: LB.pub ? 1 : 0, ...pubCfg(), ...roleCfg(), opt: SET.opt, open: !!SET.open, boot: bootSet(SET), autob: autobSet(SET), late: lateSet() && (LB.pub || !!modeOf({mode: SET.mode}).late) && (lobPhase() != 'night' || !(G.setup && G.setup.code == LB.code) || modeLateOK()), name: LB.pub ? SET.name : typedName(), cap: roomNow(), map: SET.opt.map ?? 1, sea: seaOf(SET.opt)}), lobCfg = () => secOut(lobCfgAll());   // (what of it stays with the host: 94n)
function pushLobby() {
  if (!LB.host || LB.solo || !LB.code || Net.room != LB.code) return;
  if (G.phase != 'menu' && !(G.setup && G.setup.code == LB.code)) return;
  const night = G.phase != 'menu' && G.setup;
  Net.send('lob', {key: LB.key, ph: lobPhase(),   P: LB.players.map(({pid, ...p}) => ({...secRow(p), po: p.id == Net.id ? lobPo() : poseN(p.po), st: lobStClean(p.st), ap: outAp(p.ap)})), cfg: lobCfg(), mk: LB.mk || undefined, pids: night ? G.pids : undefined, mid: night ? G.setup.mid : undefined, dead: night ? chatDeadIds() : undefined, mons: night ? chatMonIds() : undefined});
  secSend(lobCfgAll());
}
/* somebody in the lobby changed something: told and shown at once; what follows within a tenth of a second goes together in one
   more. (Each change draws the list anew here and on every page it is told to: a page that sent them without end stopped the timers of all the others for seconds) */
function lobSoon() {
  const go = () => { lobSoon.at = performance.now(); pushLobby(); if (LB.host && G.phase == 'menu') lobbyUI() };
  if (lobSoon.t) return; if (!(performance.now() - lobSoon.at < 120)) return go();
  lobSoon.t = setTimeout(() => { lobSoon.t = 0; go() }, 120);
}
/* every 3 s, while the night is really running here: a host page whose night stands still (no snapshot for 5 s) says
   nothing, so the server hands the game to someone whose night runs (server.js HOST_SILENT) */
const hostRuns = () => G.phase != 'play' || !!G.winner || performance.now() - (NSY.sentAt || 0) < 5000;
setInterval(() => { if (LB.host && !LB.solo && LB.code && hostRuns()) pushLobby() }, 3000);
$('sRole').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (!v) return; SET.role = v; saveSet(); const p = LB.players.find(p => p.id == Net.id); if (p) p.role = v; LB.host ? pushLobby() : Net.send('role', {role: v, to: LB.hostId || undefined}); lobbyUI() };
const segV = e => e.target.closest('button[data-v]')?.dataset.v;
for (const [i, k] of [['sMon', 'mon'], ['sLast', 'last'], ['sFlares', 'flares'], ['sWake', 'wake']]) $(i).onclick = e => { const v = segV(e); if (v && LB.host && !setLocked() && !(k == 'mon' && v == '0' && modeOf(SET).one)) { if (k == 'mon') SET.hn = setHn(SET); /* (the humans stay as many) */ const L = k == 'mon' && mcPlan({...SET, mon: +v}, LB.solo); SET[k] = +v; if (L && L.length) mcPut(L); svL() } };
$('sWho').onclick = e => { const v = segV(e); if (v && LB.host && !setLocked() && !(setHn(SET) == 0 && (v == 'ai' || v == 'rand' && setMon(SET) < 2))) mcSet(mcPlan(SET, LB.solo).map((s, i) => ({k: s.k, w: v == 'rand' ? LB.solo && i ? 'a' : 'r' : v == 'me' && !i ? 'm' : 'a', x: s.x}))) };
for (const [i, k] of [['sMap', 'map'], ['sComp', 'comp'], ['sSpr', 'spr'], ['sDark', 'dark'], ['sWx', 'wx'], ...AMTS.map(([k]) => ['s_' + k, k]), ['sLeg', 'leg'], ['sLives', 'lives'], ['sKit', 'kit']]) $(i).onclick = e => { const v = segV(e); if (v && LB.host && !setLocked()) { SET.opt = {...SET.opt, [k]: +v}; if (i.startsWith('s_')) mixKeep(); svL() } };
$('sAll').onclick = e => {
  const v = segV(e); if (!v || !LB.host || setLocked()) return;
  if (v == 'x') { amtPop(); return }   // Custom: the six amounts in a pop-up (94i-own-amounts)
  mixKeep(); SET.opt = {...SET.opt}; for (const [k] of AMTS) SET.opt[k] = +v; svL();
};
/* summer or winter, and the weathers it has: each season shows its own list, under its own names (19-season) */
$('sSea').onclick = e => { const v = segV(e); if (v != null && LB.host && !setLocked()) { SET.opt = seaPick(SET.opt, +v); svL() } };
function seaUI(o) {
  const sea = seaOf(o), g = $('sWx'), L = SEA.wx[sea]; if (sea) winWant(sea);   // its woods are made while people are still choosing (30b)
  if (g.dataset.sea != sea) {
    g.dataset.sea = sea; const by = new Map([...g.querySelectorAll('button[data-v]')].map(b => [+b.dataset.v, b]));
    for (const v of L) g.append(by.get(v));   // in the season's own order
    for (const [v, b] of by) { b.hidden = !L.includes(v); if (!b.hidden) tileRename(b, seaWxName(sea, v)) }
    g.classList.toggle('six', L.length > 5);
  }
}
$('tFFM').onclick = () => { if (LB.host && !setLocked()) { SET.opt = {...SET.opt, ffm: SET.opt.ffm !== true}; svL() } };
$('tFF').onclick = () => { if (LB.host && !setLocked()) { SET.opt = {...SET.opt, ff: SET.opt.ff === false}; svL() } };
/* booting whoever killed you (94l-boot): only where people can hurt their own side */
$('tBoot').onclick = () => { if (LB.host && !setLocked() && SET.opt.ff !== false) { SET.opt = {...SET.opt, boot: !bootSet(SET)}; svL() } };
$('tAutob').onclick = () => { if (LB.host && !setLocked() && SET.opt.ff !== false) { SET.opt = {...SET.opt, autob: !autobSet(SET)}; svL() } };
$('tSpec').onclick = () => { if (LB.host && !setLocked()) { SET.opt = {...SET.opt, specM: SET.opt.specM === false}; svL() } };
$('tMonBack').onclick = () => { if (LB.host && !setLocked() && SET.mode == 'night' && !mxEach(SET)) mxPut(-1, 'b', !SET.monBack) };
$('tGunFull').onclick = () => { if (LB.host && !setLocked()) { SET.opt = {...SET.opt, gunfull: !SET.opt.gunfull, gunfullSet: true}; SET.gf = {...SET.gf, [SET.mode]: SET.opt.gunfull}; svL() } };
$('tFill').onclick = () => { if (LB.host && !setLocked()) { SET.fill = !SET.fill; svL() } };
function lateFlip() { if (LB.host && !setLocked() && !SET.fill) { SET.late = SET.late === false; svL() } }
$('tLate').onclick = lateFlip;
$('bShareG').onclick = () => { if (LB.code) { const c = LB.host ? SET : LB.cfg || {}; shareCode(LB.code, !!c.open && Net.kind == 'online') } };
$('bCopy').onclick = async () => { try { await navigator.clipboard.writeText(LB.code); toast('Copied ' + LB.code) } catch (e) { toast('The code is ' + LB.code) } };
/* leaving the lobby: straight out when it is just you (or alone with AI); with others here, asked first */
function lobbyLeave() { const t = leaveLine(), code = LB.code, h = LB.host; if (Net.room) Net.send('bye', {host: LB.host}); lobPop(''); clearTimeout(askCode.t); if (LB.cd) { clearTimeout(LB.cd.t); LB.cd = null } cdHide(); LB.stage = 0; LB.host = false; LB.locked = 0; LB.joining = null; LB.in = 0; LB.code = ''; Net.room = null; openPlay(); leaveSay(code, h, t) }
$('bLeave').onclick = () => {
  if (lobPoseOpen()) { lobPoseBox(false); return }
  if (lobPopOn()) { lobPopBack(); return }   // (Esc, B and the browser's Back come here too: the pop-up first)
  /* back in steps: leaving an open lobby as host returns to this game's settings, with its code and people still there */
  if (LB.host && !LB.solo && LB.code && !LB.stage && LB.locked) { editSettings(); return }
  if (!LB.solo && LB.code && (othersHere() || LB.host && LB.locked && Net.kind == 'online')) askLeave(lobbyLeave); else lobbyLeave()
};
/* ---------- the pop-ups of the open lobby (.lpop): one at a time, the rest of the lobby inert behind it ----------
   Back goes from a second one to the first; Close, a tap outside, Esc and B put it away, and the focus goes back to the button. */
const LPOP = {lobbySum: ['bLobbySet', 'bSetX'], lobAdvSum: ['bLobbySet', 'bAdvBack'], lobMon: ['lwho', 'bMonX'], lobLo: ['bLobLoad', 'bLobLoX'], lobLoD: ['bLobLoad', 'bLobLoBack']};   // [its button, where the focus starts]
const lobPopOn = () => Object.keys(LPOP).find(i => !$(i).hidden) || '';
function lobPop(id) {
  const was = lobPopOn(), L = $('lobby'); if (was == id) return;
  for (const i in LPOP) $(i).hidden = i != id;
  L.classList.toggle('showset', id == 'lobbySum' || id == 'lobAdvSum'); L.classList.toggle('showadv', id == 'lobAdvSum');
  L.querySelector('.card').inert = !!id;
  for (const i of ['bLobbySet', 'bLobLoad', 'lwho']) { const b = $(i); if (b) b.setAttribute('aria-expanded', !!id && LPOP[id][0] == i) }
  if (id) { for (const e of $(id).querySelectorAll('.sumlist,.loblist,.lobdb,.mcbox')) e.scrollTop = 0 }
  if (DEV == 'touch' || L.hidden) return;
  const b = id == 'lobLo' && $(id).querySelector('.lobpick[aria-pressed=true]') || id == 'lobMon' && $(id).querySelector('.mcb:not(:disabled)') || $(id ? LPOP[id][1] : LPOP[was][0]); if (b && !b.hidden) setTimeout(() => { if (lobPopOn() == id) b.focus({preventScroll: true}) }, id ? 30 : 0);
}
const lobPopBack = () => lobPop({lobAdvSum: 'lobbySum', lobLoD: 'lobLo'}[lobPopOn()] || '');
$('lobby').addEventListener('click', e => { if (e.target == $('lobby') && lobPopOn()) lobPop('') });
$('bLobbySet').onclick = () => { if (lobPopOn() == 'lobbySum') lobPop(''); else { lobPop('lobbySum'); lobbyUI() } };
$('bSetX').onclick = $('bMonX').onclick = () => lobPop('');
$('bSumAdv').onclick = () => lobPop('lobAdvSum');
$('bAdvBack').onclick = $('bLobLoBack').onclick = lobPopBack;
$('bSumEdit').onclick = () => editSettings();

/* ---------- starting a night ----------
   Who is the monster, and which kind: what the setup says (39ba-mon-cast); in the public game by turns (94f).
   The hunted are everyone else, and bots fill up to the Players number when "Fill with bots" is on. */
function castNight() {
  const P = LB.players, nm = setMon(SET), sh = a => a.map(v => [random(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  let D;   // one for each monster: who plays it (nobody: the AI) and its kind
  if (LB.pub) {   // who said they want to be it, in turns (94f-pub-role)
    const mons = roleCast(P, nm).slice(0, nm), n = nm && mons.length + max(mons.length ? 0 : 1, min(nm - mons.length, CAP() - P.length));
    D = castKinds(mkOf(SET), n, random, mcEvery(P, Net.id)).map((k, i) => ({p: mons[i] || null, t: mons[i] && k > mcEvery([mons[i]], Net.id) ? 0 : k}));
  } else D = mcDraw(mcPlan(SET, LB.solo), P, {cap: max(CAP(), P.length), hn: setHn(SET), bar: SET.bar, no: SET.no, me: Net.id, solo: LB.solo});
  const mons = D.map(d => d.p), hum = P.filter(p => !mons.includes(p));
  const nmAll = D.length, want = LB.pub ? max(1, CAP() - nmAll) : setHn(SET);
  let ai = SET.fill || LB.solo ? max(0, want - hum.length) : 0; if (want && hum.length + ai < 1) ai = 1;
  const ents = [], pids = {}; let id = 1;
  hum.forEach(p => { pids[p.pid] = id; ents.push({id: id++, own: p.id, name: nOK(p.name), ap: outAp(p.ap), fc: p.fc}) });
  const NM = sh(['Wes', 'Mara', 'Tobin', 'Ines', 'Callum', 'Ruth', 'Dale', 'Noor', 'Silas', 'June', 'Hale', 'Petra']).filter(n => !P.some(p => nOK(p.name) == n));
  for (let i = 0; i < ai; i++) ents.push({id: id++, ai: 1, name: NM[i % NM.length], ap: outAp(forSeason(aiAp()))});
  const KD = D.map(d => d.t);
  for (let i = 0; i < nmAll; i++) { const p = mons[i]; if (p) pids[p.pid] = id; ents.push({id: id++, mon: 1, mtype: KD[i] || undefined, mx: LB.pub ? undefined : mxClean(D[i].x), own: p && p.id, ai: p ? 0 : 1, name: p ? nOK(p.name) : kindName(i, KD), skin: i, fc: p ? p.fc : undefined, pap: p ? p.ap : undefined}) }
  /* mid names this one night (used inside the page); code is the game's, the same every night */
  const setup = {mid: 'm' + rid(20), max: CAP(), hn: LB.pub ? undefined : want, code: LB.solo ? '' : LB.code, open: !LB.solo && !!SET.open, seed: rid(10), len: setLen(SET) * 60, last: setLast(SET), goals: setGoals(SET), pcs: 2/* they are brought to the flares (55f),  all at once (55f-pieces) */, flares: setFlares(SET), mode: MODES[SET.mode] ? SET.mode : 'classic', wake: setWake(SET), monBack: MODES[SET.mode] && SET.mode == 'night' && !!SET.monBack, ents, opt: {...seaPick(SET.opt, seaOf(SET.opt)), lives: LB.pub ? 0 : setLives(SET)}, a: random() * 1.6 - .8, humans: P.length, solo: !!LB.solo, sec: secOn() ? 1 : undefined};
  setup.opt.loot = LOOT_V;   // how the woods are filled, the same on every page (39c-loot)
  /* and how many places there are in them (20c-dense). Somebody here on a page from before cannot make those: then the woods of before */
  { const v = P.reduce((v, p, i) => i ? min(v, p.dn | 0) : v, DENS_V); if (v >= 1) setup.opt.dens = v; else delete setup.opt.dens }
  pubCast(setup);   // the public game: its own woods, and when it ends (94e-public)
  Object.assign(setup.opt, {fg: true, rr: setup.opt.leg ?? 1, leg: legNow(setup.opt, setup.seed)});   // is the Gatling gun out there tonight? (40b) And how many of the legendary things (39q)
  return {setup, pids};
}
function lobbyPickLoadout(id) {
  const L = lobLoadList(), l = L.find(x => String(x.id) === String(id)); if (!l) return;
  /* a lobby pick is for this lobby only: the main-menu loadout stays as you set it */
  loHandSet(l.id);
  const nm = limitText(String(l.name || 'Loadout'), TITLE_MAX), p = LB.players.find(p => p.id == Net.id), ap = cleanAp(l.ap);
  if (p) { p.ap = ap; p.load = nm }
  if (LB.host) { pushLobby(); lobbyUI() } else { Net.send('load', {ap, load: nm}); lobbyUI() }
}
/* ---------- the lobby loadout sheet: pick one (no editing here), main numbers on each card, All details for the rest ---------- */
function lobLoadStats(l, full) {
  let S = []; const ap = cleanAp(l && l.ap || {});
  try { S = full ? viewStats(ap, 'detailed') : yourStats(ap); } catch (e) { S = [] }
  const at = s => { const i = typeof STAT_ORDER != 'undefined' ? STAT_ORDER.indexOf(s.k) : -1; return i < 0 ? 99 : i };
  S = S.slice().sort((a, b) => at(a) - at(b));
  if (!full) { const main = ['speed', 'stamina', 'noise', 'warm']; S = main.map(k => S.find(s => s.k == k)).filter(Boolean) }
  const out = [];
  for (const s of S) {
    try { const v = statShown(s, s.total), nm = (typeof STAT_SHORT != 'undefined' && STAT_SHORT[s.k]) || s.name || s.k; out.push({k: s.k, n: nm, t: v.t + v.u}) } catch (e) {}
  }
  return out;
}
function lobLoadIconHTML(l, L) {
  try { if (typeof loIconPick == 'function') { const i = Math.max(0, L.indexOf(l)); return '<svg viewBox="0 0 24 24" aria-hidden="true">' + loIconPick(l, i)[2] + '</svg>' } } catch (e) {}
  return '';
}
function lobLoDetail(id) {
  const L = lobLoadList(), l = L.find(x => String(x.id) === String(id)); if (!l) return;
  $('lobLoDT').textContent = cleanTitle(String(l.name || 'Loadout')) || 'Loadout';
  const body = $('lobLoDBody'); body.textContent = '';
  const rows = el('div', 'lobdrows');
  for (const s of lobLoadStats(l, true)) { const r = el('div', 'lobdrow'); r.append(el('span', 'lobdk', s.n), el('b', 'lobdv', s.t)); rows.append(r) }
  body.append(rows); lobPop('lobLoD');
}
function lobLoUI() {
  const box = $('lobLoList'); if (!box) return;
  const L = lobLoadList(), cur = lobLoadNow(), why = loWhy(); box.textContent = '';
  $('lobLoP').textContent = why ? 'It came on by itself ' + why.replace('F', 'f') + '. You can pick another.' : 'Pick one for tonight. To change one, open Customize.';
  if (!L.length) { box.append(el('p', 'lobdnote', 'No saved loadouts yet.')); return }
  L.forEach((l, i) => {
    const isCur = !!(cur && String(cur.id) === String(l.id)), nm = cleanTitle(String(l.name || 'Loadout')) || 'Loadout';
    const card = el('div', 'lobcard' + (isCur ? ' cur' : ''));
    const pick = el('button', 'lobpick'); pick.type = 'button'; pick.setAttribute('aria-pressed', isCur ? 'true' : 'false'); pick.setAttribute('aria-label', 'Use ' + nm);
    const ic = el('span', 'loIco'); ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = lobLoadIconHTML(l, L);
    pick.append(ic, el('span', 'lobcn', nm));
    if (isCur) pick.append(el('span', 'lobcur', 'In use'));
    pick.onclick = () => { lobbyPickLoadout(l.id); lobPop('') };
    card.append(pick);
    const main = el('div', 'lobmain');
    for (const s of lobLoadStats(l, false)) { const m = el('span', 'lobm'); m.append(el('small', null, s.n), el('b', null, s.t)); main.append(m) }
    card.append(main);
    const det = el('button', 'sm lobdet', 'All details'); det.type = 'button'; det.setAttribute('aria-label', 'All details for ' + nm); det.onclick = () => lobLoDetail(l.id);
    card.append(det); box.append(card);
  });
}
function lobLoOpen() {
  if (!lobLoadList().length) return; lobLoUI(); lobPop('lobLo');
  const L = $('lobLoList'), c = L.querySelector('.cur'); if (c) L.scrollTop = c.offsetTop - L.offsetTop - (L.clientHeight - c.offsetHeight) / 2;   // (the one you wear, in sight on a small screen)
}
$('bLobLoX').onclick = () => lobPop('');
/* from setting up to the lobby: who is here, and Start */
function createLobbyNow() {
  if (!LB.host || LB.solo || !LB.stage || $('bStage').disabled) return;
  const had = !!LB.code;   // (back from editing settings: the lobby, its code and its people stay as they are)
  LB.stage = 0; LB.locked = 1; meFresh(); saveSet();
  if (had) pushLobby(); else askCode();
  lobbyUI();
  if (DEV != 'touch') $('bGo').focus({preventScroll: true});
}
$('bStage').onclick = createLobbyNow;
/* from an open lobby back to the editable setup, keeping the code, the people and the server room */
function editSettings() {
  if (!LB.host || LB.solo || LB.stage || !LB.locked) return;
  lobPop(''); if (LB.cd) cancelCountdown();   // (a night must not start under the settings)
  LB.stage = 1; saveSet(); pushLobby(); lobbyUI(); $('hostOnly').scrollTop = 0;
  if (DEV != 'touch') $('bStage').focus({preventScroll: true});
}
function cdShow(n, host) {
  const d = $('cd'), num = $('cdNum'), x = $('bCdX'); if (!d) return;
  d.hidden = false; if (num) num.textContent = n || '';
  if (x) x.hidden = !(host && LB.host && LB.cd);
}
function cdHide() { const d = $('cd'); if (d) { d.hidden = true; const num = $('cdNum'); if (num) num.textContent = ''; const x = $('bCdX'); if (x) x.hidden = true } }
function cancelCountdown(quiet) {
  const had = !!LB.cd; if (LB.cd) { clearTimeout(LB.cd.t); LB.cd = null }
  cdHide();
  if (LB.host) {
    if (had && !LB.solo && LB.code) Net.send('cd', {n: 0, cancel: 1});
    if (had) toast('Start cancelled. You can change your setup or start again.');
    lobbyUI();
  }
}
/* five seconds: 5, 4, 3, 2, 1 so everyone in the lobby can pick the loadout they want. The countdown is a small banner,
   not a cover: the lobby stays usable, and the host can cancel it before the night begins. */
function beginCountdown() {
  if (!LB.host || LB.stage || LB.cd) return;
  if (window.__T || !$('cd')) { startNight(); return }
  const lost = !LB.solo && !netOK() && !!NET_SERVER;
  if ($('bGo').disabled || (!LB.solo && (!LB.code || lost))) return;
  LB.cd = {n: 5, t: 0};
  if (LB.host) lobbyUI();
  const step = () => {
    if (!LB.cd) return;
    if (LB.cd.n <= 0) { LB.cd = null; cdHide(); startNight(); return }
    cdShow(LB.cd.n, true);
    if (!LB.solo && LB.code) Net.send('cd', {n: LB.cd.n});
    LB.cd.n--; LB.cd.t = setTimeout(step, 1000);
  };
  step();
}
$('bCdX').onclick = () => { if (LB.host && LB.cd) cancelCountdown() };
function startNight() {
  if (!LB.pub && nobodySet(SET)) { toast(nobodySet(SET), 4); return }
  if (LB.cd) { clearTimeout(LB.cd.t); LB.cd = null }
  cdHide();
  const {setup, pids} = castNight();
  if (!LB.solo) Net.send('go', {setup});
  G.pids = pids; startMatch(setup);
}
$('bGo').onclick = beginCountdown;

/* ---------- lobby messages ---------- */
Net.on.pong = m => { if (m.from == 'server' && isFinite(m.c)) { Net.rtt = round(performance.now() - m.c); Net.flGot(m.c) } };
Net.on.who = m => { Net.who = {n: +m.n || 0, g: +m.g || 0, open: +m.open || 0, act: +m.act || 0, cap: +m.cap || 0, line: +m.line || 0}; netUI() };
Object.assign(Net.on, {
  list(m) { if (m.from != 'server') return; LB.list = Array.isArray(m.rooms) ? m.rooms.slice(0, 50) : []; if (!$('play').hidden && pView == 'open') openList(LB.list) },
  peek(m) { if (m.from == 'server' && loAsked(m)) return; if (m.from != 'server' || m.code != $('codeIn').value || LB.joining) return; LB.peek = {code: m.code, meta: m.meta || {}}; if (LB.peek.meta.sea) winWant(1);/* a winter game: its woods are made while you decide */ joinMsg((m.meta && m.meta.back ? 'This is the night you were in. ' + (TOUCH ? 'Tap' : 'Press') + ' Join to go back.' : 'Found it. ' + (TOUCH ? 'Tap' : 'Press') + ' Join.'), 'good', m.meta || {}) },
  /* the server's answer to 'host': this game's code, for good */
  code(m) { if (m.from != 'server' || !LB.host || LB.solo || LB.code || !/^[A-Z0-9]{4}$/.test(String(m.code))) return; clearTimeout(askCode.t); useCode(m.code) },
  join(m) {
    if (!LB.host || LB.solo || !LB.code) return;
    const pid = joinPid(m), i = LB.players.findIndex(p => p.id == m.from || p.pid == pid);
    const p = {id: m.from, pid, name: nOK(m.name), ap: cleanAp(m.ap), role: roleIn(m, LB.players[i]), mk: mkKnows(m.mk) /* the kinds of monster their page knows (39b) */, load: limitText(cleanName(m.load || ''), TITLE_MAX) || undefined, st: lobStClean(m.st), fc: /^[A-Z0-9]{6}$/.test(String(m.fc)) ? m.fc : undefined, po: poseN(m.po) || undefined, dn: +m.dn || 0/* which woods their page can make (20c) */, ...roleOf(m, pid)};   // fc: their friend code, from the server; po: how they stand in the ring (94k)
    if (G.phase == 'menu') {
      if (i < 0 && LB.players.length >= ROOM()) { Net.send('no', {to: m.from, why: 'full'}); return }
      if (i < 0) LB.players.push(p); else LB.players[i] = p;
      secAgain(m.from); Net.send('ok', {to: m.from}); pushLobby(); lobbyUI();
      if (i < 0) toast(cleanName(p.name) + ' joined');
      return;
    }
    /* a night, a sunset or the results */
    if (!G.setup || G.setup.code != LB.code) return;
    const back = roleBack(whoseBack(m), m);   // (in the public game they may let go of who they were, 94f)
    /* a page from before does not know these woods (20c): it waits, and is brought up to date meanwhile (99-update) */
    if (!((p.dn | 0) >= densNeed(G.setup.opt))) { Net.send('hold', {to: m.from, why: 'next', ...pubCfg()}); return }
    /* "Let people join mid-game" off: someone new waits for the next night, which is cast afresh, so how full this one
       is does not matter, only whether the party has room for them. On the results they join the party now, so the
       next night (Play again) or the lobby (Change settings) comes with them. */
    /* (the public game is never stopped by its results: whoever comes then is in for the next one) */
    const late = lateSet() && modeLateOK() && !(LB.pub && (G.winner || G.phase == 'rise' || G.phase == 'res'));
    if (!late && !back) {
      if (i < 0 && LB.players.length >= ROOM()) { Net.send('no', {to: m.from, why: 'full'}); return }
      if (G.winner || G.phase == 'rise' || G.phase == 'res') {
        if (i < 0) LB.players.push(p); else LB.players[i] = p;
        Net.send('ok', {to: m.from, res: 1, nx: 1}); pushLobby(); endShare(m.from, 0); if (i < 0) toast(cleanName(p.name) + ' is in for the next night');
        return;
      }
      Net.send('hold', {to: m.from, why: !lateSet() ? 'next' : modeOf().late == 'half' ? 'half' : 'mode', ...pubCfg()}); return;
    }
    /* a night full of bots: in a mode that takes joiners, one of them makes way (94b-modes-ui) */
    /* (someone leaving and joining over and over leaves a body each time: past a few, the oldest one goes) */
    const rm = back ? 0 : nightFull() || lateBot() ? botToFade() : G.ents.length >= nightMax() + 24 ?/* (bodies stay as long as the game can carry them: 184) */ (G.ents.find(e => e.left) || {id: 0}).id : 0;
    if (!back && (LB.pub ? roleFull() : nightFull() && !rm)) { Net.send('no', {to: m.from, why: 'full'}); return }
    /* someone from this night back while we are on the results (their page reloaded): in the party again, so the
       next night starts with them (Play again) or they come to the lobby with everyone (Change settings) */
    if (back && (G.winner || G.phase == 'rise' || G.phase == 'res')) {
      if (i < 0) LB.players.push(p); else LB.players[i] = p;
      Net.send('ok', {to: m.from, res: 1}); pushLobby(); endShare(m.from, back); if (i < 0) toast(cleanName(p.name) + ' is back');
      return;
    }
    if (G.phase != 'play' || G.winner) { Net.send('hold', {to: m.from, why: G.phase == 'cut' ? 'cut' : 'res'}); return }
    if (i < 0) LB.players.push(p); else LB.players[i] = p;
    if (back) { admitBack(m.from, back, m); return }
    /* someone new mid-night: never as a second person for someone already in it */
    if (G.ents.some(e => e.own == m.from)) return;
    const mon = rolePick(p); if (mon) roleTake(p, mon); else lateJoin(p, rm);
  },
  /* a host keeping us waiting: the sunset is on, or they are on the results */
  hold(m) { if (LB.host || !LB.joining || G.phase != 'menu') return; LB.hold = HOLD[m.why] ? m.why : 'res'; LB.in = 0; joinMsg(HOLD[LB.hold], 'wait'); const c = LB.joining; clearTimeout(joinCode.r); joinCode.r = setTimeout(() => m.why == 'cut' ? loAsk(c, () => joinAsk(c))/* (it can be another kind of night than when we first asked) */ : joinAsk(c), LB.hold == 'next' || LB.hold == 'mode' || LB.hold == 'half' ? 6000 : 2500); clearTimeout(joinCode.t) },
  ok(m) {
    LB.hostId = m.from; LB.in = 1; LB.hold = null; clearTimeout(joinCode.r); clearTimeout(joinCode.t);
    /* let in to a night that is on: the whole night comes next ('resume'), and building it takes a moment */
    if (m.late && LB.joining && G.phase == 'menu') { lateCover(1); return }
    /* back in the party while the host is on the results: the next night (or the lobby) comes with everyone */
    if (m.res && LB.joining) { joinMsg(m.nx ? 'You are in. They are finishing a night: the next one starts with you.' : 'You are back in. They are on the results: the next night starts with you.', 'good'); return }
    if (LB.joining) joinMsg('You are in. Waiting for the host...', 'good');
  },
  dup() { if (LB.host && G.phase == 'menu' && Net.kind != 'online') { useCode(newCode()); lobbyUI() } },
  no(m) {
    /* we came back as the host, but someone else hosts this game now: back in as one of the players */
    if (m.why == 'nothost') {
      if (!LB.host || m.from != 'server') return;
      LB.host = false; G.host = false; pubOff(); toast('Someone else is hosting this game now.');
      if (G.phase != 'menu' && G.setup && !G.winner) { waitFor('Getting back in', 'Someone else is hosting this game now.'); askBack() }
      else if (G.phase == 'menu') { LB.joining = LB.code; LB.in = 0; joinAsk(LB.code) }
      return;
    }
    /* the server, or a host, saying no */
    if (G.phase == 'menu' && !LB.host && $('wait').hidden) {
      const c = m.code || Net.room;
      if ((m.why == 'kicked' || m.why == 'booted') && m.from == 'server') gameRemoved(c);
      /* in this lobby a moment ago, and back before its host is (the server restarted, or everyone's connection dropped
         at once): asked again until the host is back too, for a minute */
      if (m.from == 'server' && LB.in && !LB.joining && c == LB.code && !$('lobby').hidden) {
        const t = LB.lostAt || (LB.lostAt = Date.now());
        if (m.why == 'none' && Date.now() - t < 60e3) { setTimeout(() => { if (LB.lostAt && LB.in && !LB.host && LB.code == c && !$('lobby').hidden) rejoinSay() }, 2000); return }
        LB.lostAt = 0; LB.in = 0; LB.code = ''; Net.room = null; openPlay(); toast(m.why == 'none' ? 'That game has closed.' : WHY[m.why] || WHY.none, 5); return;
      }
      if (LB.joining && c == LB.joining) { joinMsg(LB.auto == c && m.why == 'none' ? 'The game you were in has ended.' : WHY[m.why] || WHY.none, 'bad'); joinStop(); return }
      if (m.from == 'server' && c == $('codeIn').value && !LB.joining) joinMsg(WHY[m.why] || WHY.none, 'bad');
      return;
    }
    if (!$('wait').hidden) { if (m.why == 'none') return; store.del('match');
      /* removed while our connection was gone: that is why, and nothing offers a way back in */
      const out = m.why == 'kicked' || m.why == 'booted', c = m.code || Net.room; toMenu(1); if (out) { store.del('party'); if (m.from == 'server') gameRemoved(c) }
      toast(out ? WHY[m.why] : 'That night is over.', out ? 5 : 3) }
  },
  role(m) { const p = LB.players.find(p => p.id == m.from); if (LB.host && p && G.phase == 'menu') { p.role = rOK(m.role); lobSoon() } },
  load(m) {
    const p = LB.players.find(p => p.id == m.from);
    if (!LB.host || !p) return;   // (on the results too: the public game goes straight into the next night)
    if (m.ap && typeof m.ap == 'object') p.ap = cleanAp(m.ap);
    const nm = limitText(cleanName(m.load || ''), TITLE_MAX); if (nm) p.load = nm; else delete p.load;
    lobSoon();
  },
  cd(m) {
    if (LB.host || !LB.in || LB.hold || G.phase != 'menu') return;
    if (LB.hostId && m.from != LB.hostId) return;
    const n = Math.max(0, +m.n || 0); if (!n) { cdHide(); if (m.cancel) toast('The host cancelled the start.'); return }
    cdShow(n, false); clearTimeout(Net.on.cd.t); Net.on.cd.t = setTimeout(cdHide, 1400);
  },
  bye(m) {
    /* (only without the server, between windows of one browser: with the server the host leaving hands the game on, see mig) */
    if (m.host && !LB.host) {
      if (G.phase == 'menu') { if (!$('lobby').hidden || LB.joining) { toMenu(); toast('The host closed the game.') } LB.gone = 1; return }
      if (G.phase == 'rise' || G.phase == 'res') { LB.gone = 1; Net.room = null; $('bAgain').hidden = true; toast('The host closed the game.'); return }
      if (!G.winner) hostGone(); return;
    }
    if (LB.host) {
      const p = LB.players.find(p => p.id == m.from); LB.players = LB.players.filter(p => p.id != m.from);
      /* the host who just handed the game to us: say both things at once (one toast would hide the other) */
      const us = m.from == LB.migFrom && Date.now() - LB.migAt < 20e3 ? ' You are hosting now.' : '', wn = p ? p.name : LB.migName || 'The host';   // (becomeHost took them off the list already)
      if (us) { LB.migFrom = null; clearTimeout(LB.migT) }
      if (G.phase == 'menu') { const now = p ? mcLeft(p) : ''; pushLobby(); lobbyUI(); if (p || us) toast(cleanName(wn) + ' left.' + us + now, us || now ? 5 : 3); return }
      pushLobby();
      /* (someone whose connection is back, but who leaves before they are let in again: e.ex is who they were) */
      const e = G.ents.find(e => e.own == m.from) || !m.drop && G.ents.find(e => !e.own && !e.left && e.ex == m.from);
      /* disconnected: they freeze. Left: they drop dead (94c-leave) */
      if (e && !G.winner) lvGone(e, !!m.drop, us);
      else if (p || us) toast(cleanName(wn) + ' left.' + us, us ? 5 : 3);
    }
  },
  lob(m) {
    if (LB.host) return;
    LB.hostId = m.from; LB.lostAt = 0;   // inputs go to the host only
    const P = (Array.isArray(m.P) ? m.P : []).slice(0, 16).map(p => ({id: String(p.id || ''), name: nOK(p.name), ap: p.ap, role: rOK(p.role), mk: mkKnows(p.mk), load: limitText(cleanName(p.load || ''), TITLE_MAX) || undefined, st: lobStClean(p.st), fc: /^[A-Z0-9]{6}$/.test(String(p.fc)) ? p.fc : undefined, pw: ['h', 'e', 'm'].includes(p.pw) ? p.pw : undefined, mt: +p.mt || undefined, po: lobPoOf(p) || undefined, dn: +p.dn || 0, px: +p.px || 0}));
    const c = m.cfg && typeof m.cfg == 'object' ? m.cfg : {}, cfg = {...c, ...mcClean(c), name: limitText(c.name, TITLE_MAX), opt: c.opt && typeof c.opt == 'object' ? c.opt : {}, ph: m.ph, of: LB.code};   // (ph, of: where the game is and whose this is, 93e)
    if (m.pids && typeof m.pids == 'object') LB.pids = m.pids;
    /* the host went back to the lobby while we look at the results: everyone stays together, so we go too */
    if (m.ph == 'lobby' && G.phase == 'res' && LB.in && !LB.gone && LB.code && $('end').hidden == false && !RS.hist) { LB.players = P; LB.cfg = cfg; nextNight(); toast('Back in the lobby with everyone'); return }
    /* a night or the results: the lobby screen is not for now (someone held at the door keeps waiting) */
    if (m.ph && m.ph != 'lobby' || G.phase != 'menu') { if (LB.in || G.phase != 'menu') { LB.players = P; LB.cfg = cfg; loSync() } return }
    LB.in = 1; LB.players = P; LB.cfg = cfg;
    if (LB.hold) { LB.hold = null; joinAsk(LB.joining) }   // the host is back in the lobby: in we go
    LB.joining = null; clearTimeout(joinCode.t);
    /* the host's list has lost us (the host's page reloaded and took the game back): say we are here again */
    if (!P.some(p => p.id == Net.id) && Date.now() - (LB.rejoinAt || 0) > 4000) { LB.rejoinAt = Date.now(); rejoinSay() }
    if ($('lobby').hidden) show('lobby');
    lobPoseTell(P); lobbyUI();
  },
  go(m) {
    if (LB.host || !LB.in || LB.hold || G.phase == 'cut' || G.phase == 'play' || !m.setup) return;
    /* straight from the results or a question on screen: into the next night with everyone */
    if (DLG.on) dlgClose(true); $('adv').hidden = true; RS.T = null; RS.hist = false; cdHide();
    startMatch(m.setup);
  },
  /* the host left: the server made someone else host (maybe us). The code stays the same. */
  mig(m) {
    if (m.from != 'server' || !LB.code || m.code != LB.code) return;
    LB.hostId = m.host; loAgain();
    if (m.host == Net.id) { LB.mk = String(m.mk || ''); becomeHost(String(m.old || ''), m.who, m.sec); return }
    /* still knocking: the old host may never have seen it, so ask the new one */
    if (LB.joining && !LB.in && G.phase == 'menu') { const c = LB.joining; clearTimeout(joinCode.r); joinCode.r = setTimeout(() => joinAsk(c), 400); return }
    /* we were the host, and someone else hosts now: this page stopped running for a while (a locked phone, a frozen
       tab) and the server handed the game on. It must not go on running a night of its own that nobody sees: it
       comes back in as a player of the same night, as the same person (as after 'nothost') */
    if (LB.host && G.host && G.phase != 'menu' && G.setup && !G.winner) {
      LB.host = false; G.host = false; pubOff(); for (const e of G.ents) e.ai = null;   // (the bots are the new host's to think for)
      toast('Your game stopped for a while, so someone else hosts it now.', 5, 1);
      waitFor('Getting back in', 'Someone else is hosting this game now.'); askBack(); return;
    }
    if (LB.host) { LB.host = false; pubOff() } if (waiting) unwait();
    if (G.phase == 'menu' && LB.in) Net.send('role', {role: SET.role, to: m.host});   // (what we want to be, only the old host knew: 94n)
    nsNewHost();   // the new host's clock is its own (72-netsync)
    const p = LB.players.find(p => p.id == m.host), n = p ? cleanName(p.name) : 'Someone else';
    LB.newHost = {old: String(m.old || ''), n, at: Date.now()};   // "Ada left" comes next in the lobby, and says this too (94b lobWatch)
    toast(n + ' is hosting now.');
  },
  /* the site is full: our place in line (and later, our turn) */
  line(m) {
    if (m.from != 'server') return;
    clearTimeout(joinCode.t); clearTimeout(joinCode.r); clearTimeout(askCode.t);
    LB.line = {pos: max(1, +m.pos || 1), n: max(1, +m.n || 1), est: +m.est || 0, rough: !!m.rough, want: m.want && typeof m.want == 'object' ? m.want : {t: 'host'}};
    showLine();
  },
  turn(m) {
    if (m.from != 'server' || !LB.line) return;
    const w = m.want && typeof m.want == 'object' ? m.want : LB.line.want; LB.line = null;
    toast('A place came free. In you go.');
    if (w.t == 'join' && /^[A-Z0-9]{4}$/.test(String(w.code))) { LB.joining = null; openPlay(); joinCode(w.code) } else hostGame(0);
  },
  /* someone joined in the middle of the night: everyone else makes their person too */
  add(m) {
    if (LB.host || !m.d || !m.o) return;
    const d = {id: +m.d.id, own: String(m.d.own || ''), name: nOK(m.d.name), ap: cleanAp(m.d.ap)}, rm = +m.rm || 0;
    if (!(d.id > 0)) return;
    /* the woods of this night are still to be built here: they are in it from the start (left out, they were missing on this
       page for good, and once it hosted, the next to come in got their number: two people in one person, 279) */
    const N = resumeIn.next;
    if (N && !N.setup.ents.some(x => x.id == d.id && x.own == d.own)) {
      N.setup.ents = [...N.setup.ents.filter(x => x.id != rm && x.id != d.id), {...m.d, ...d}]; N.setup.top = max(+N.setup.top || 0, rm, d.id);
      N.full.E = [...N.full.E.filter(o => o.i != rm && o.i != d.id), m.o];
    }
    if (!G.setup || G.phase == 'menu') return;
    /* (who makes way goes first: they may have had the same number) */
    if (rm > 0) unEnt(rm);
    if (G.ents.some(e => e.id == d.id)) return;
    G.setup.top = max(+G.setup.top || 0, d.id);
    if (+m.ml > 0) for (const q of monsters()) { q.maxLife += round(+m.ml * mtOf(q).life * monLife(q) / monLife()) }   // life itself comes with the next snapshot
    G.setup.ents.push(d);
    if (G.phase == 'rise' || G.phase == 'res') return;
    const e = mkLate(d, m.o.p || [0, 0, 0], +m.o.y || 0); G.ents.push(e); unpack(m.o, 1);
    toast(cleanName(d.name) + ' joined'); modeTone('join');
  },
});
/* host: bring someone new into the night that is on, into an empty place or a bot's (rm; the caller checked).
   They come in as a hunter at the start of the night, and the monsters get the life an extra hunter would have given them at the start. */
function lateJoin(p, rm = 0) {
  /* the public game: an AI makes way for them, out of everyone's sight (94b-modes-ui) */
  if (rm) unEnt(rm);
  const id = newId(), S_ = lateSpot();
  /* what one more hunter at the start would have given (none when they take an AI's place: as many as before) */
  const nh = hunters().length, ml = rm ? 0 : round(monLife() * (monBonus(nh + 1) - monBonus(nh)));
  for (const m of monsters()) { const k = round(ml * mtOf(m).life * monLife(m) / monLife()); m.maxLife += k; m.life += k }
  const d = {id, own: p.id, name: p.name, ap: outAp(p.ap), fc: p.fc};
  const e = mkLate(d, S_.p, S_.yaw); G.ents.push(e); G.rin[id] = {...IDLE, yaw: S_.yaw, pitch: 0};
  livesCarry(e, G.pids['-' + p.pid]);   // (55e)
  G.setup.ents.push({...d}); G.pids[p.pid] = id; G.setup.humans = (G.setup.humans || 0) + 1;
  store.set('match', {at: Date.now(), host: 1, setup: G.setup, pids: G.pids, full: fullState()});
  /* everyone else: add this person, and raise the monsters' life */
  Net.send('add', {d, o: packEnt(e), rm, ml});
  /* the newcomer: in you come (so they stop waiting at the door), then the whole night as it is */
  Net.send('ok', {to: p.id, late: 1});
  Net.send('resume', {to: p.id, setup: G.setup, full: {...fullState(), K: trkPack()}, eid: id, late: 1});
  pushLobby(); toast(cleanName(p.name) + ' joined'); modeTone('join');
}
/* a monster's life grows a little with more hunters (2.5% for each beyond the first, at most 15%), so a big group does
   not face a weaker monster, but its life stays in range (owner msg 93: Normal around 600-800) */
const monBonus = nh => clamp((nh - 1) * .025, 0, .15);
/* ---------- who may come into a night ----------
   The Players number is the most people a night holds, monsters and AI included. Every person in the night takes a
   place whatever happens to them: bots (Fill with bots), AI monsters, the dead (they watch), and people who are
   disconnected (frozen until they come back). In a mode that takes joiners a bot makes way for someone new (botToFade,
   94b-modes-ui); nobody else ever does. Someone coming back to the night they were in always gets their own person back: alive they
   play on, dead they stay dead (and watch). Someone who left the game for good dropped dead as they went (94c-leave):
   their place is free, and they can only come back in as anyone new would. */
/* a number nobody in this night has, or ever had: not one of somebody who made way, nor one this page only heard of (G.pids).
   A number used again put two people in one person: what one of them did moved the other (owner message 279) */
const newId = () => G.setup.top = max(+G.setup.top || 0, ...G.ents.map(e => e.id), ...G.setup.ents.map(d => +d.id || 0), ...Object.values(G.pids || {}).map(v => +v || 0)) + 1;
/* host: nothing this person's page sent counts any more */
function inDrop(id) { if (G.rin) delete G.rin[id]; if (G.inp) delete G.inp[id]; NSI.delete(id) }
const nightMax = () => clamp(+(G.setup && G.setup.max) || CAP(), 1, SEAT_MAX);
/* the humans' places are all held (bots: theirs too); somebody new in a night is always a human. hn: not in the public game, nor in a night from before */
const humFull = bots => !!G.ents && G.setup && G.setup.hn != null && hunters().filter(h => !h.left && (bots || !aiIsBot(h.id))).length >= G.setup.hn;
const nightTaken = () => G.ents ? G.ents.filter(e => !e.left).length : 0;
const nightFull = () => nightTaken() >= nightMax() || humFull(1);
/* who someone is: their account (the server stamps it on 'join' and 'back', a page cannot make it up), else the
   page's own lasting id */
const pidFrom = m => /^[a-z0-9]{6,40}$/i.test(String(m.acc || '')) ? 'a' + m.acc : String(m.pid || m.from).slice(0, 60);
/* the same player on a second device while this page of theirs hosts: a player of their own. (Given the person the host is
   playing, both devices moved it, and it did what neither hand did: 279.) */
const joinPid = m => { const k = pidFrom(m); return m.from != Net.id && LB.players.some(p => p.id == Net.id && p.pid == k) ? k + '+' : k };
/* their person in this night, if they were in it (by account, by the page's id, or by this connection) */
function backKeys(m) {
  /* the page's own id counts only when it is a device id, or the account the server stamped: an account id typed into
     a message by someone else's page is not theirs to claim */
  const p = String(m.pid || '').slice(0, 60), k = pidFrom(m);
  return p && p != k && (p[0] == 'd' || p == 'a' + m.acc) ? [k, p] : [k];
}
function whoseBack(m) {
  if (!G.pids || !G.ents) return null;
  /* (not the person this page itself is playing: see joinPid) */
  for (const k0 of backKeys(m)) for (const k of [k0, k0 + '+']) { if (k[0] == '-') continue; const id = G.pids[k]; if (id != null) { const e = G.ents.find(e => e.id == id); if (e && !(LB.host && e.own == Net.id && m.from != Net.id)) return e } }
  return G.ents.find(e => e.own && e.own == m.from) || null;
}
function unEnt(id) {
  if (G.setup) G.setup.top = max(+G.setup.top || 0, id);
  G.ents = G.ents.filter(x => x.id != id); if (G.setup) G.setup.ents = G.setup.ents.filter(d => d.id != id);
  inDrop(id); NSY.W.delete(id); NSY.A.delete(id); NSY.smp.delete(id); NSY.last.delete(id);
  if (CAMV.who == id) CAMV.who = null;
}
/* host: someone who was in this night is back (by 'back' after a reload, or by the code) */
function admitBack(from, e, m) {
  /* the person was someone else's connection a moment ago (the same player on another page or device): that page is
     told, and leaves the night (it would otherwise go on drawing a person nobody controls from there) */
  const old = e.own, was = e.away || e.left || e.sub;
  if (old && old != from && old != Net.id) Net.send('taken', {to: old});
  /* they stay frozen until their page is ready and plays (its first input wakes them, 94c-leave) */
  if (old != from) inDrop(e.id);   // what the other page held
  e.own = from; e.left = 0; e.leaving = 0; if (was && alive(e) && !e.out && !G.winner) lvFreeze(e, 1); else lvBack(e);
  if (m) for (const k of backKeys(m)) if (k && G.pids[k] == null) G.pids[k] = e.id;
  const d = G.setup.ents.find(d => d.id == e.id); if (d) { d.own = from; d.away = 0; d.left = 0 }
  if (!LB.players.some(p => p.id == from)) LB.players.push({id: from, pid: Object.keys(G.pids).find(k => G.pids[k] == e.id) || from, name: e.name, ap: e.ap || d && d.pap, role: 'e', mk: mkKnows(m && m.mk), st: lobStClean(m && m.st), fc: d && d.fc || undefined, dn: +(m && m.dn) || densNeed(G.setup.opt), ...roleOf(m || {}, pidFrom(m || {from}))});   // (with their friend code: their profile)
  Net.send('resume', {to: from, setup: G.setup, full: {...fullState(), K: trkPack()}, eid: e.id, back: 1});
  pushLobby();
  /* everyone hears it (not for a page that only reconnected without anyone noticing it was gone) */
  if (was || old != from) { const t = backTxt(e); toast(t); Net.send('bk', {id: e.id, own: from}) }
}
/* (not whether they are alive: nobody is told who died, 52t) */
const backTxt = e => cleanName(e.name) + ' is back.';
Net.on.bk = m => {
  if (LB.host || !G.ents) return; const e = G.ents.find(e => e.id == +m.id);
  /* who plays them now (a new connection after a reload): lists match them to the person by it (94c-leave) */
  const d = G.setup && G.setup.ents.find(d => d.id == +m.id); if (d && typeof m.own == 'string') { d.own = m.own.slice(0, 40); d.away = 0; d.left = 0; if (e && (e !== G.me || d.own == Net.id)) { e.own = d.own; e.left = 0 } }
  if (e && e !== G.me) toast(backTxt(e));
};
/* this night is being played on another page or device of ours now: this page steps out (the night is kept, so
   Back on the play screen takes it back here) */
Net.on.taken = () => {
  if (LB.host || G.phase == 'menu') return;
  LB.line = null; toMenu(1); toast('You are playing this night on another page now.', 5);
};
/* ---------- after a night: everyone stays together ----------
   The host: Play again (the next night at once, same settings, same people) or Change settings (the lobby).
   Everyone else: Back to the lobby. If the host goes to the lobby, everyone on the results follows (see lob). */
function endButtons(hist) {
  const mp = !LB.solo && !!LB.code && !LB.gone;
  $('bAgain').hidden = hist || !mp && !(LB.host && LB.solo);
  $('bAgain').textContent = LB.host ? 'Play again' : 'Back to the lobby';
  $('bLobby').hidden = hist || !LB.host || !(mp || LB.solo);
  $('bMenu').textContent = hist ? 'Back' : mp ? 'Leave game' : 'Main menu';
}
function nextNight() {
  if (LB.host && LB.solo) { const by = LB.loadId; menuScene(); hostGame(1); if (by) lobbyPickLoadout(by); return }   // (picked by hand: still so)
  if (LB.gone || !LB.code) { toMenu(); return }
  menuScene(); LB.in = 1; LB.stage = 0; if (!LB.solo) LB.locked = 1; show('lobby'); lobbyUI();
  if (LB.host) { Net.room = LB.code; meFresh(); pushLobby(); if (DEV != 'touch') $('bGo').focus({preventScroll: true}) }
}
/* the host's own entry, with the name, look and wish as they are now */
function meFresh() { const me = LB.players.find(p => p.id == Net.id); if (me) Object.assign(me, {name: myName(), ap: lobLoadAp(), role: SET.role, mk: MKN, load: lobLoadName() || undefined, st: lobStMine(), fc: ME.fc || undefined, dn: DENS_V}) }
function playAgain() {
  if (!LB.host) { nextNight(); return }
  if (!LB.solo && (LB.gone || !LB.code)) { toMenu(); return }
  if (!LB.solo) Net.room = LB.code;
  meFresh(); LB.in = 1; RS.T = null; RS.hist = false;
  startNight();
}
/* the way on from the results works whatever else on that page has failed (owner message 216): if it throws itself, to
   the menu, and if even that fails, the page anew */
const wayOn = f => () => { try { f() } catch (x) { oops('leaving the results', x); try { RS.hist = false; toMenu() } catch (y) { oops('leaving the results', y); location.reload() } } };
$('bAgain').onclick = wayOn(() => playAgain());
$('bLobby').onclick = wayOn(() => {
  nextNight();
  if (LB.host && !LB.solo && LB.code && !LB.stage) editSettings();   // everyone stays in the lobby; the host edits its settings
});
$('bMenu').onclick = wayOn(() => {
  if (RS.hist) { RS.hist = false; menuScene(); openHist(); return }
  if (!LB.solo && LB.code && !LB.gone) askLeave(wayOn(leaveGame)); else toMenu();
});

/* ---------- leaving a game ----------
   Leave (or Back) in a game asks first. With other real people still in it, the game goes on for them (someone
   else hosts if it was you); if you are the last real player (bots do not count), it closes. */
function othersHere() {
  if (LB.solo || !LB.code) return 0;
  const ids = new Set(LB.players.map(p => p.id));
  if (G.setup && G.phase != 'menu' && G.ents) for (const e of G.ents) if (e.own && !e.away) ids.add(e.own);
  ids.delete(Net.id); ids.delete(''); ids.delete(undefined);
  return ids.size;
}
function leaveGame() { const t = leaveLine(), code = LB.code, h = LB.host; store.del('match'); LB.line = null; toMenu(); LB.in = 0; LB.code = ''; LB.locked = 0; leaveSay(code, h, t) }   // one plain line (95d-hosts). (With the code kept, the public game could not be gone into again: the server's answer was for somebody already in a game)
function askLeave(then = leaveGame) {
  const alone = LB.solo || G.setup && G.setup.solo && G.phase != 'menu', n = othersHere();
  const night = G.phase != 'menu' && G.setup && !G.winner;
  /* leaving a night is for good: your person drops dead where they are (94c-leave) */
  const dies = night && n && G.me && alive(G.me) ? 'Your character dies when you leave. ' : '';
  const text = alone ? (night ? 'This night ends here.' : 'You go back to the main menu.')
    : n ? dies + 'The game keeps going for the others.' + (LB.host ? ' Someone else will host it.' : '')
    : 'This will close the entire game.';
  /* the night goes on while it asks (owner msg 124): you stand still, and Stay gives the mouse back to the game */
  handsOff();
  const stay = () => { dlgClose(true); if (night && playing() && !paused) lockPtr() };
  /* keys and controllers start on Stay: a reflex press of Enter or A must not quit the game */
  dlgOpen({title: 'Leave the game?', text, buttons: [['Stay', 'txt', stay], ['Leave', 'big', () => { then() }]], cancel: stay, cls: 'ask leave', focus: 0});
}

/* the host left and the server picked us: we run the game from here on, from what we already have.
   The night goes on from our copy of it (every person, items, rocks, blood, the time). Bots get their AI back; people
   who are not here any more stand frozen until they are (94c-leave). The code stays the same. */
function becomeHost(old, who, sec) {
  LB.migFrom = old; LB.migAt = Date.now();   // their 'bye' comes next (see bye)
  LB.migName = (LB.players.find(p => p.id == old) || {}).name || '';
  LB.host = true; LB.solo = false; LB.locked = 1; LB.in = 1; LB.joining = null; LB.hold = null; LB.key = rid(16);
  store.set('hostkey', {code: LB.code, key: LB.key});
  if (waiting) unwait();
  /* the game's settings are ours to change while we host it; our own setup waits, and is back when we are out of it
     (setMine), so the next game we create is ours again: our name on it, open or not as we had it */
  const {c, lost} = secTake(LB.cfg || {}, sec);   // (with what the others did not know: 94n)
  setKeep(); LB.pub = c.pub ? 1 : 0;   // the public game stays the public game (94e-public)
  if (c.pub) LB.pn = max(+c.pn || 0, G.setup && G.setup.pub && +G.setup.pub.n || 0);   /* (what the lobby last heard can be one night behind the night we are in) */
  if (c.mon != null) Object.assign(SET, {max: clamp(+c.max || +c.ppl || SET.max, 2, GAME_MAX), hn: c.pub ? null : setHn(c), mon: monNum(c.mon), mk: MK_KEYS.includes(c.mk) ? c.mk : 'b', who: ['rand', 'me', 'pick', 'ai'].includes(c.who) ? c.who : 'rand', pick: [], cast: null, bar: [], no: mcNo(c.no), sec: !!c.sec, len: c.len != null && LENS.includes(+c.len) ? +c.len : SET.len, last: setLast(c), goals: setGoals(c), flares: setFlares(c), mode: MODES[c.mode] ? c.mode : 'classic', wake: WAKE_PICK.includes(+c.wake) ? +c.wake : 0, fill: !!c.fill, open: !!c.open, late: c.late !== false, name: limitText(c.name, TITLE_MAX), opt: optNow(c.opt || {})});
  if (LB.pids) G.pids = {...LB.pids}; G.pids = G.pids || {};
  /* (we were the second device of the one who hosted, joinPid: here the person we play is the one we come back to) */
  if (G.me && G.phase != 'menu') { const k = Object.keys(G.pids).find(k => G.pids[k] == G.me.id && k.endsWith('+')); if (k) { delete G.pids[k]; G.pids[myPid()] = G.me.id } }
  /* who each of them is for good (as this night knows them, else as the server says: in a lobby nobody told us before).
     Known only by their connection, someone who lost it in our night could never have come back to their person */
  who = who && typeof who == 'object' ? who : {};
  const pidOf = id => { const e = G.phase != 'menu' && G.ents && G.setup && G.ents.find(e => e.own == id); return e && Object.keys(G.pids).find(k => G.pids[k] == e.id) || String(who[id] || id).slice(0, 60) };
  saveSet();
  LB.players = [{id: Net.id, pid: myPid(), name: myName(), ap: lobLoadAp(), role: SET.role, mk: MKN, load: lobLoadName() || undefined, st: lobStMine(), fc: ME.fc || undefined, dn: DENS_V, ...roleOwn()}, ...LB.players.filter(p => p.id && p.id != Net.id && p.id != old).map(p => ({...p, pid: pidOf(p.id), st: lobStClean(p.st)}))];
  mcTake(c, pidOf);   // who plays which monster, as the old host had it (94l)
  if (lost && G.phase == 'menu') setTimeout(() => { if (LB.host) toast('The plan for the monsters was lost with the host. They are drawn by chance now, and you can pick again.', 7) }, 2600);
  if (G.phase != 'menu' && G.setup) {
    nsFlush();   // everything still in the jitter buffer, and everyone where the newest snapshot had them (72-netsync)
    G.host = true; G.rin = {}; G.inp = {};
    /* new things get numbers after those the last host gave out */
    G.nid = 1 + max(G.nid, ...[...G.items.map(i => i.id), ...mfAll().map(f => f.u)].filter(n => n < 3e4));
    let mi = 0;
    for (const e of G.ents) {
      if (e.mon) mi++;
      e.np = null;
      const real = e.own && e.own != old && LB.players.some(p => p.id == e.own);
      if (e.own == Net.id) { if (e.away) lvBack(e); continue }
      if (e.own == old) continue;   // the old host's person: their 'bye' comes next
      /* the others still here play on (one who is away from their page stays frozen until it is back, 94c-leave) */
      if (real) { if (e.afk) lvFreeze(e, 1); else lvBack(e); continue }
      if (e.own) { e.ex = e.own; e.own = null }
      /* a bot stays a bot; a person who is not here any more is frozen, or lies where they left */
      if (aiIsBot(e.id)) { if (!e.ai) e.ai = e.mon ? mkMonAI(mi - 1, e) : mkHumAI(e.id) } else lvFreeze(e);
    }
    store.set('match', {at: Date.now(), host: 1, setup: G.setup, pids: G.pids, full: fullState()});
  }
  pushLobby();
  if (!$('lobby').hidden) lobbyUI();
  if (!$('end').hidden) endButtons(RS.hist);
  /* one notice, not two: the old host's 'bye' usually follows at once and says it with their name (see bye);
     if it does not come soon, say it here */
  clearTimeout(LB.migT);
  LB.migT = setTimeout(() => { if (LB.migFrom == old && LB.host) { LB.migFrom = null; toast((cleanName(LB.migName) || 'The host') + ' left. You are hosting now.', 4) } }, 1500);
}

/* ---------- the woods are full: a place in line ---------- */
function showLine() {
  const L = LB.line; if (!L) return;
  if ($('line').hidden) show('line');
  $('lnPos').textContent = L.pos; $('lnOf').textContent = L.pos == 1 ? 'You are next' : 'of ' + L.n + ' in line';
  /* a guess (the server has not seen places come free lately) is said as one */
  $('lnEst').textContent = L.est < 60 ? 'Under a minute' : L.rough && L.est > 120 ? 'A few minutes' : L.est < 3600 ? 'About ' + round(L.est / 60) + ' min' : 'Over an hour';
  $('line').style.setProperty('--lnp', clamp(1 - (L.pos - 1) / max(L.n, 1), .08, 1));
  if (DEV != 'touch' && !$('line').contains(document.activeElement)) $('lnX').focus({preventScroll: true});
}
/* joining a night that is on: the woods are built while this shows (the bar moves by itself, the page is busy) */
function lateCover(on) {
  lateCover.on = !!on; $('load').hidden = !on; $('load').classList.toggle('join', !!on);
  if (on) { $('lt').textContent = 'Going into the woods. Finding the others.'; $('bar').firstChild.style.width = '' }
  clearTimeout(lateCover.t);
  /* never left up: the night never came (lost on a link that dropped, or the host vanished in between). The host
     already has us in the night by our lasting id, so asking again brings it as ours; a slow phone keeps asking for
     two minutes (five while it has no connection at all) before going back to the join screen with a word. If the
     night came by another way and is running underneath, the cover just goes. */
  if (on) lateCover.t = setTimeout(() => {
    if (!lateCover.on) return;
    const c = LB.joining;
    if (G.phase == 'menu' && c && !LB.host && Date.now() - (LB.jt0 || 0) < (Net.kind == 'offline' ? 300e3 : 120e3)) { lateCover(1); if (Net.kind != 'offline') joinAsk(c); return }
    lateCover(0);
    if (G.phase == 'menu') { resumeIn.next = null; joinMsg(WHY.slow, 'bad'); joinStop() }
  }, 30e3);
}
/* 'resume': the whole night from the host, for someone coming back or joining a night that is on.
   Building the woods blocks the page for seconds on a phone, so someone joining sees the joining cover first and
   the build waits for it to paint. A host that was slow to answer may have been asked twice, and then sends the
   night twice (late or not, back to back): only the newest copy is built, once, and the cover always comes down. */
function resumeIn(m) {
  if (LB.host || !m.setup || !m.full) return;
  /* already in this night as this person: nothing to build */
  if (G.phase != 'menu' && !waiting && G.setup && G.setup.mid == m.setup.mid && G.me && G.me.id == m.eid) { if (lateCover.on) lateCover(0); return }
  const late = m.late || G.phase == 'menu' && !!LB.joining;
  /* a build is already on its way: it takes this newer copy instead */
  if (resumeIn.next) { resumeIn.next = {...m, late: late || resumeIn.next.late}; return }
  if (!late) { buildResume(m); return }
  resumeIn.next = {...m, late: 1}; lateCover(1);
  const go = () => { const n = resumeIn.next; if (!n) return; resumeIn.next = null; buildResume(n) };
  requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 300);
}
function buildResume(m) {
  LB.hostId = m.from; clearTimeout(joinCode.t); clearTimeout(joinCode.r);
  LB.in = 1; LB.joining = null; LB.hold = null; LB.gone = 0; LB.code = m.setup.code || LB.code;
  m.setup.ents.forEach(d => { if (d.id == m.eid) d.own = Net.id });
  /* back after a dropped connection to the night this page is still showing, as the same person, with the same
     people in it: the woods are already built, so the night is only brought up to date (rebuilding them froze a
     phone for seconds every time its signal dropped). Anything else (another night, someone new in it) builds it. */
  const same = G.phase == 'play' && !G.winner && G.setup && G.setup.mid == m.setup.mid && G.me && G.me.id == m.eid && G.ents &&
    G.ents.length == m.setup.ents.length && m.setup.ents.every(d => G.ents.some(e => e.id == d.id && !e.mon == !d.mon));
  if (same) {
    G.setup = m.setup; G.host = false; applyFull(m.full); nsReset(m.full);
    if (paused) togglePause(false);
  } else startMatch(m.setup, m.full);
  /* back exactly as they are: lying or crouched, they stay so until the player says otherwise. (On a page that never went
     away the stance is the player's own: taking it from what the night last saw made a held crouch, or lying in a tent,
     one that stayed, 279. And where crouch is held, nobody holds it now) */
  if (m.back && !same && G.me && !G.me.mon) stanceSet(G.me.prone ? 2 : G.me.crouch && crouchToggles() ? 1 : 0);
  unwait();
  if (lateCover.on) lateCover(0);
  /* someone coming back hears where they stand; someone new is told to find the others */
  const me = G.me;
  if (m.back && me) { G.inAt = performance.now(); say(alive(me) ? 'You are back. ' + (me.mon ? 'Hunt on.' : 'Stay with the others.') : comingBack(me) ? 'You are back in a moment.' : 'You died tonight. You are watching the others.', 4) }
  else if (m.late) { G.inAt = performance.now(); { const t = loLine(); say(roleLate() || 'You joined the night. Find the others.' + (t && ' ' + t), t ? 6 : 4) }
    if (!S.tut) setTimeout(() => { if (G.phase == 'play' && G.me === me && !S.tut && !coach.on) coach.start() }, 5000) }   // (never played: the tips of a first night; the page How to play would cover a night that is on)
}
function lineLeave(then) { Net.send('unline'); LB.line = null; LB.host = false; LB.joining = null; LB.code = ''; Net.room = null; then ? then() : openPlay() }
$('lnX').onclick = () => lineLeave();
$('lnSolo').onclick = () => lineLeave(() => hostGame(1));

/* ---------- the code in the pause screen, and sharing it ---------- */
const joinURL = c => shareUrl() + '?join=' + c;
/* the pause card: the game's code (multiplayer only), and whether anyone can find it under Open games */
function pauseCode() {
  const c = G.setup && !G.setup.solo && G.setup.code, b = $('pcBox');
  b.hidden = !c; if (!c) return;
  /* an open game: no code, only the link to share; a private one: its code */
  const opn = !!G.setup.open && Net.kind == 'online';
  $('pcCode').textContent = c; $('pcCode').hidden = opn;
  b.querySelector('.pcl').textContent = opn ? 'Open game' : 'Game code';
  $('pcOpen').textContent = opn ? 'Anyone can join from Open games. Share the link to bring friends.' : 'Friends join with this code';
  $('pcBox').classList.toggle('open', opn);
}
/* share the code as a link (96-share: share panel, else copy, else a popup, else say so) */
function shareCode(c, open) {
  const d = open ? {title: 'Grimwood.Party', text: 'Join my Grimwood.Party game', url: joinURL(c), copied: 'Link copied. Send it to a friend.', popTitle: 'Share the game', popText: 'Send this link to a friend. It takes them straight into the game.'}
    : {title: 'Grimwood.Party', text: 'Join my Grimwood.Party game: ' + c, url: joinURL(c), copied: 'Link copied. Send it to a friend.', popTitle: 'Share the game', popText: 'Send this link to a friend. The code is ' + c + '.'};
  d.copy = d.text + ' ' + d.url;
  return shareText(d);
}
$('pcShare').onclick = () => { if (G.setup && G.setup.code) shareCode(G.setup.code, !!G.setup.open && Net.kind == 'online') };

/* ---------- a link with ?join=CODE goes straight to joining that game, once the game has loaded ---------- */
const JOIN_LINK = (() => { try { const c = new URLSearchParams(location.search).get('join') || ''; return /^[A-Za-z0-9]{4}$/.test(c) ? c.toUpperCase() : '' } catch (e) { return '' } })();
if (JOIN_LINK) {
  /* the code stays in the address until the link is settled (we are in, or got a plain no, or went Back), so a page that
     reloads half way still goes there. Under the Back button's own history entry (98-back) lies one with the same
     address: it is cleaned when Back gets to it. */
  const settle = () => { try { const u = new URL(location.href); if (!u.searchParams.has('join')) return; u.searchParams.delete('join'); u.searchParams.delete('n'); history.replaceState(history.state, '', u.pathname + u.search + u.hash) } catch (e) {} };
  let asked = false;
  const iv = setInterval(() => {
    if (!asked) {
      if (!$('load').hidden || !$('warn').hidden) return;                     // however long a slow phone takes to load
      if (G.phase == 'menu' && !LB.code && $('menu').hidden && $('play').hidden) return;   // looking at something else first
      asked = true;
      if (G.phase == 'menu' && !LB.code) { openPlay(); joinCode(JOIN_LINK) }   // no connection yet: it waits for it (wantJoin)
      return;
    }
    if (WANT.code == JOIN_LINK || LB.joining == JOIN_LINK) return;
    clearInterval(iv); settle(); addEventListener('popstate', () => setTimeout(settle, 0));
  }, 250);
}

/* ---------- a party survives a reload ----------
   While you are in a game with other people (the lobby, a night, the results) the page remembers which one. When the
   page loads again within a few minutes (a reload, or Android throwing a background tab away) you go straight back:
   a night through 'back' (Back in the play screen, pressed for you), the lobby or the results by joining with the
   code again (the host lets a party member straight back in), and the host takes its game back with its key (if
   someone else hosts it by then, the server says so and the page joins it instead). Leaving on purpose (Leave,
   Main menu, Leave game) forgets it. */
const PARTY_MS = 10 * 60e3;
const PARTY0 = (() => { const r = store.get('party', null); return r && /^[A-Z0-9]{4}$/.test(String(r.code)) && Date.now() - (+r.at || 0) < PARTY_MS ? r : null })();
function partyNote() {
  const on = !LB.solo && /^[A-Z0-9]{4}$/.test(String(LB.code)) && Net.room == LB.code && (LB.host || LB.in) && !LB.gone && !LB.joining;
  if (on) store.set('party', {code: LB.code, host: LB.host ? 1 : 0, at: Date.now(), ...roleParty()});
  else if (partyNote.was) store.del('party');
  partyNote.was = on;
}
setInterval(partyNote, 2000); addEventListener('pagehide', partyNote);
/* the host's page came back: the same game, with the same key */
function partyHostBack(r) {
  const hk = store.get('hostkey', {});
  joinStop(); clearTimeout(askCode.t);
  LB.host = true; LB.solo = false; LB.locked = 1; LB.joining = null; LB.gone = 0; LB.in = 1; LB.code = r.code; LB.key = hk.code == r.code && hk.key || rid(16);
  setTake(r.code);
  LB.players = [{id: Net.id, pid: myPid(), name: myName(), ap: lobLoadAp(), role: SET.role, mk: MKN, load: lobLoadName() || undefined, st: lobStMine(), fc: ME.fc || undefined, dn: DENS_V}];
  Net.room = r.code; show('lobby'); pushLobby(); lobbyUI();
  toast('Back in your game');
}
if (PARTY0 && !JOIN_LINK) {
  /* a minute for the game server, counted in turns of this timer spent on the menu with no server yet: loading, the opening
     screen, an open question or a page that stalls (a slow phone) do not use it up, or their person would stay frozen */
  let n = 0; const iv = setInterval(() => {
    if (n > 240 || waiting || G.phase != 'menu' || LB.code || LB.joining) { clearInterval(iv); return }
    if (!$('load').hidden || $('menu').hidden || DLG.on) return;
    if (Net.kind != 'online' && Net.kind != 'tabs') { n++; return }   // the game server first (given up after a minute)
    clearInterval(iv);
    const r = PARTY0, m = resumable();
    if (m && (m.host ? m.setup && m.setup.code == r.code : m.code == r.code)) { $('bBack2').onclick(); return }
    if (r.host) { partyHostBack(r); return }
    openPlay(); joinCode(r.code); LB.auto = r.code;
    if (LB.joining == r.code) joinMsg('Getting you back into your game...', 'wait');
  }, 250);
}

/* ---------- compact option rows ----------
   Settings on a small screen: a choice becomes one row, the name, then the chosen value with arrows either side (tap the
   value or an arrow to change it). The CSS decides when (.step). (Game setup shows every choice: 94g-setup-art.) */
function stepify(sg) {
  if (sg.dataset.st) return; sg.dataset.st = 1; sg.classList.add('step');
  /* numbers (.num) stop at the ends; the rest go round */
  const go = d => { const L = [...sg.querySelectorAll('button[data-v]')].filter(b => !b.hidden), i = L.findIndex(b => b.getAttribute('aria-pressed') == 'true'), n = L[sg.classList.contains('num') ? clamp(i + d, 0, L.length - 1) : (i + d + L.length) % L.length]; if (n && !n.disabled && n != L[i]) n.click() };
  const mk = d => { const a = el('button', 'sa'); a.type = 'button'; a.setAttribute('aria-label', d < 0 ? 'Previous' : 'Next'); a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M14.5 6 8.5 12l6 6' : 'm9.5 6 6 6-6 6') + '"/></svg>'; a.onclick = e => { e.stopPropagation(); go(d) }; return a };
  sg.prepend(mk(-1)); sg.append(mk(1));
  sg.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b && b.getAttribute('aria-pressed') == 'true' && getComputedStyle(sg.firstChild).display != 'none') { e.stopPropagation(); go(1) } }, true);
}

/* ---------- advanced options ----------
   Create a game shows only the main options; the rest open over it in their own screen (#adv; Esc or Done closes it).
   The button shows a short summary of what is set there. */
/* the amounts that are not the usual ones, in words: '' when everything is normal or the row beside the map says it */
const amtSum = o => { const a = amtUp({...o}); return amtAll(a) != 'x' ? '' : AMTS.filter(([k]) => a[k] != 2).map(([k, n]) => (a[k] == 4 ? 'a lot of' : a[k] ? AMT_N[a[k]].toLowerCase() : 'no') + ' ' + n.toLowerCase()).slice(0, 2).join(', ').replace(/^./, c => c.toUpperCase()) };
function advSum(c, o) {
  const pick = (id, v) => { const b = $(id).querySelector(`button[data-v="${v}"]`); return tileName(b) };
  const off = ITEM_GROUPS.flatMap(g => g[1]).filter(([k]) => (o.items || {})[k] === false).length;
  $('wxD').textContent = wxSay(seaOf(o), o.wx | 0);
  $('advSum').textContent = [pick('sDark', o.dark ?? 1) + ' night', amtSum(o), off ? off + ' off' : '', ['', 'No guns at the start', '', '', '', 'Everybody starts with nothing'][startRule(o)], setLives(c) != 1 ? LIVES_N[setLives(c)] : '', (o.leg ?? 1) != 1 ? 'Legendary finds: ' + pick('sLeg', o.leg).toLowerCase() : ''].filter(Boolean).join(' · ');
}
/* the Advanced options are the same as the defaults (Reset to defaults has nothing to do) */
const ADV_KEYS = [...AMTS.map(a => a[0]), 'comp', 'spr', 'dark', 'kit', 'leg', 'lives'];
function sameOpts(a, d) {
  const o = a.opt || {}, items = o.items || {};
  return ADV_KEYS.every(k => (k == 'kit' ? startRule(o) : o[k] ?? d.opt[k]) == d.opt[k]) && o.ff !== false && o.ffm !== true && o.boot !== false && o.autob !== true && o.specM !== false && !!o.gunfull == (a.mode == 'hunt') && !Object.values(items).includes(false);
}
/* back to the defaults: 94o-setup-reset setupReset */
/* at: the section to open at (lit up for a moment), from a button of the setup; closing goes back to that button */
function openAdv(at) {
  const from = at && document.activeElement, s = at && $(at); $('adv').hidden = false; openAdv.from = from && $('hostOnly').contains(from) ? from : null;
  $('advO').parentNode.scrollTop = 0; for (const x of $('advO').querySelectorAll('.here')) x.classList.remove('here');
  if (s) { s.scrollIntoView({block: 'start'}); s.classList.add('here') }
  if (DEV != 'touch') setTimeout(() => (s && s.querySelector('button[aria-pressed=true],button') || NV.mode && navList($('advO')).find(e => e.getAttribute('aria-pressed') == 'true') || $('bAdvX')).focus({preventScroll: true}), 30);
}
function closeAdv() { $('adv').hidden = true; if (DEV != 'touch' && !$('lobby').hidden) (openAdv.from || $('bAdv')).focus({preventScroll: true}) }
$('bAdv').onclick = () => openAdv();
$('bInv').onclick = $('bInvS').onclick = () => frOpen(); $('bAdvX').onclick = closeAdv; $('bAdvR').onclick = () => setupReset('adv'); $('bMainR').onclick = () => setupAsk('main');
