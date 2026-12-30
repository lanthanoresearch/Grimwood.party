/* ===== Your name: a random name to start; one change a day, two on the first day =====
   The name is shown, never typed in place. Changing it opens this flow: one box for the new name, checked as you type
   (taken names are refused, also on the server), the rule and how many changes are left are shown. OK asks a plain
   "Are you sure?" with a Yes, and only then does the name change. The server keeps the same rule and the
   one-account-one-name rule, so another tab or a modified page cannot get around it. */
/* a large pool: every first word is at most 6 letters and every second at most 7, so every pair fits NAME_MAX (14) */
const RAM_A = ['Quiet', 'Amber', 'Grey', 'Lucky', 'Wild', 'Mossy', 'Swift', 'Hollow', 'Pale', 'Rusty', 'Silver', 'Dusky', 'Bold', 'Calm', 'Cedar', 'Storm', 'Pine', 'Ember', 'Frost', 'Mist', 'Stone', 'Moss',
    'Ash', 'Birch', 'Dusk', 'Dawn', 'Rain', 'Snow', 'Gale', 'Hazel', 'Maple', 'Alder', 'Rowan', 'Aspen', 'Larch', 'Holly', 'Brave', 'Keen', 'Sly', 'Wry', 'True', 'Kind', 'Fierce', 'Gentle', 'Silent', 'Humble', 'Jolly', 'Merry', 'Noble', 'Rapid', 'Sharp', 'Sleek', 'Steady', 'Weary', 'Wise', 'Young', 'Old', 'Grim', 'Glad', 'Umber', 'Ochre', 'Sable', 'Russet', 'Tawny', 'Ashen', 'Cinder', 'Copper', 'Timber', 'River', 'Meadow', 'Valley', 'Forest', 'Willow', 'Autumn', 'Winter', 'Summer', 'Spring'],
  RAM_B = ['Heron', 'Fox', 'Wren', 'Otter', 'Hare', 'Owl', 'Crow', 'Lynx', 'Badger', 'Finch', 'Stag', 'Moth', 'Toad', 'Hawk', 'Vole', 'Robin', 'Kestrel', 'Thistle', 'Fern', 'Willow', 'Creek', 'Ridge',
    'Bear', 'Wolf', 'Boar', 'Deer', 'Elk', 'Moose', 'Marten', 'Weasel', 'Beaver', 'Rabbit', 'Falcon', 'Sparrow', 'Swallow', 'Thrush', 'Magpie', 'Raven', 'Lark', 'Diver', 'Pigeon', 'Panther', 'Cougar', 'Coyote', 'Jackal', 'Bison', 'Ibex', 'Goat', 'Lamb', 'Seal', 'Pike', 'Trout', 'Perch', 'Salmon', 'Beetle', 'Cricket', 'Spider', 'Mantis', 'Hornet', 'Wasp', 'Newt', 'Frog', 'Snake', 'Adder', 'Viper', 'Turtle', 'Ferret', 'Mink', 'Shrew', 'Crane', 'Snipe', 'Plover', 'Curlew', 'Osprey', 'Puffin', 'Dipper', 'Wagtail'];
function randNameLocal() {
  /* its own random source: never take values from the game's seeded Math.random stream */
  const seed = (Date.now() ^ Math.floor((typeof performance == 'object' ? performance.now() : 0) * 1000) ^ ((randNameLocal.n = (randNameLocal.n || 0) + 1) * 2654435761)) >>> 0;
  let s = seed || 1;
  const nxt = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 };
  const pick = a => a[Math.floor(nxt() * a.length)];
  return (pick(RAM_A) + ' ' + pick(RAM_B)).slice(0, NAME_MAX);
}
/* base with a number on the end, cut to fit the name limit without ever cutting the number off */
function randNameWithNumber(base, n, max = NAME_MAX) {
  const sfx = ' ' + n;
  if (base.length + sfx.length <= max) return base + sfx;
  let b = base.slice(0, Math.max(1, max - sfx.length)).replace(/\s+\S*$/, '').trim();
  if (!b) b = base.slice(0, Math.max(1, max - sfx.length)).trim();
  return (b + sfx).slice(0, max).trim();
}
const nmDay = () => new Date().toISOString().slice(0, 10);
function nmState(s) {
  const day = nmDay();
  if (!s || typeof s != 'object' || !s.day) return {day, n: 0, max: 2, left: 2, first: true};
  let first = !!s.first, max = first ? 2 : 1, n = Math.max(0, Math.min(max, Math.floor(+s.n) || 0));
  if (s.day !== day) { first = false; max = 1; n = 0 }
  return {day, n, max, left: max - n, first};
}
function nameState() { ME.nm = nmState(ME.nm); return ME.nm }
function nameSaveState(s) { if (s && typeof s == 'object') { ME.nm = nmState(s); store.set('nm', ME.nm) } }
function nameRuleText(s) {
  if (s.left > 0) return s.left + (s.left == 1 ? ' name change' : ' name changes') + ' left today.';
  return s.first ? 'You have used both name changes for today. You can change it again tomorrow.' : 'You have used your name change for today. You can change it again tomorrow.';
}
function nameAfterChange() {
  nameUIUpdate();
  if (typeof LB == 'object' && LB.host && typeof meFresh == 'function') { meFresh(); if (typeof pushLobby == 'function') pushLobby(); if (typeof lobbyUI == 'function') lobbyUI() }
  if (typeof PROF == 'object' && PROF.p && PROF.p.rel == 'me') { PROF.p.name = ME.name; if (typeof profDraw == 'function' && PROF.view == 'prof') profDraw() }
}
function nameCommitLocal(name, s) {
  ME.name = limitText(name, NAME_MAX); ME.savedName = ME.name;
  if (s) nameSaveState(s); else nameState();
  store.set('name', ME.name);
  if (typeof syncSavedSnap == 'function') syncSavedSnap();
  if (typeof menuSync == 'function') menuSync();
  nameAfterChange();
}
const NAMEUI = {watch: null, pending: false, pendingName: '', msg: ''};
function nameCheckLocal(raw) {
  const w = NAMEUI.watch; if (!w) return;
  const s = nameState(), cur = limitText(ME.name, NAME_MAX);
  let ok = false, cls = 'bad', msg = '';
  if (raw.toLowerCase() == cur.toLowerCase()) { msg = 'That name is taken by you.'; cls = '' }
  else if (s.left <= 0) msg = 'That name is available, but you have no name changes left today.';
  else { ok = true; cls = 'good'; msg = 'That name is available.' }
  w.checked = raw; w.ok = ok; w.setStat(msg, cls);
}
function nameRunCheck() {
  const w = NAMEUI.watch; if (!w || !w.inp.isConnected) return;
  const raw = limitText(w.inp.value, NAME_MAX);
  if (!raw) { w.checked = ''; w.ok = false; w.setStat('Please enter a name.', 'bad'); return }
  if (raw == w.checked) return;
  clearTimeout(w.timer);
  if (typeof Net == 'object' && Net.kind == 'online' && ACCT.ready && ME.tok) {
    const q = ++w.seq; w.checked = raw; w.ok = false; w.setStat('Checking...', ''); w.setStat = w.setStat;
    acct('namecheck', {name: raw, q});
  } else nameCheckLocal(raw);
}
function nameCheckReply(m) {
  const w = NAMEUI.watch; if (!w || m.q !== w.seq || !w.inp.isConnected) return;
  if (m.state) nameSaveState(m.state);
  w.checked = limitText(w.inp.value, NAME_MAX); w.ok = !!(m.ok && m.avail && m.can);
  let msg = m.msg || m.err || '', cls = w.ok ? 'good' : 'bad';
  const cur = limitText(ME.name, NAME_MAX);
  if (w.checked.toLowerCase() == cur.toLowerCase()) { msg = 'That name is taken by you.'; cls = '' }
  else if (w.ok) msg = 'That name is available.';
  else if (m.code == 'limit' || (m.avail && !m.can)) msg = 'That name is available, but you have no name changes left today.';
  else if (m.code == 'taken' || (m.ok && !m.avail)) msg = 'That name is taken.';
  w.setStat(msg, cls);
}
function nameTryNext() {
  const w = NAMEUI.watch; if (!w || NAMEUI.pending) return false;
  const raw = limitText(w.inp.value, NAME_MAX);
  if (!raw) { w.setStat('Please enter a name.', 'bad'); w.inp.focus(); return false }
  if (raw.toLowerCase() == limitText(ME.name, NAME_MAX).toLowerCase()) { w.checked = raw; w.ok = false; w.setStat('That name is taken by you.', ''); return false }
  if (w.checked != raw || !w.ok) { if (w.checked != raw) nameRunCheck(); return false }
  const text = 'Change your name to “' + raw + '”?';
  dlgOpen({title: 'Change your name?', text, cls: 'ask', focus: 0,
    buttons: [['Cancel', 'txt'], ['Yes, change it', 'big', () => { nameSubmit(raw); return true }]]});
  return false;
}
function nameSubmit(raw) {
  if (typeof Net == 'object' && Net.kind == 'online' && ACCT.ready && ME.tok) {
    const w = NAMEUI.watch;
    NAMEUI.pending = true; NAMEUI.pendingName = raw;
    acct('rename', {name: raw, confirm: 1, q: w ? w.seq : 0});
    toast('Changing your name...', 2);
    return;
  }
  const s = nameState();
  if (s.left <= 0) { openNameFlow('You have used your name change for today. Try again tomorrow.'); return }
  const ns = {day: s.day, n: s.n + 1, max: s.max, left: s.left - 1, first: s.first};
  nameCommitLocal(raw, ns);
  toast('Your name is now ' + ME.name + '. ' + ns.left + (ns.left == 1 ? ' change' : ' changes') + ' left today.', 4);
}
function nameRenameReply(m) {
  NAMEUI.pending = false;
  if (!m.ok) { const msg = m.err || 'That name could not be used.'; if (m.state) nameSaveState(m.state); toast(msg, 4); openNameFlow(msg); return }
  if (m.me) {
    nameCommitLocal(m.me.name, m.me.nm || nameState());
    const left = m.me.nm ? m.me.nm.left : nameState().left;
    toast('Your name is now ' + m.me.name + '. ' + left + (left == 1 ? ' change' : ' changes') + ' left today.', 4);
  }
}
/* called from the account message handler (95-friends): returns true when it took the message */
function nameAcct(m) {
  if (!m || m.from != 'server') return false;
  if (m.op == 'namecheck') { nameCheckReply(m); return true }
  if (m.op == 'rename') {
    if (NAMEUI.pending) nameRenameReply(m);
    else if (m.ok && m.me) { nameCommitLocal(m.me.name, m.me.nm || nameState()) }
    return true;
  }
  if (m.op == 'save' && m.me) {
    if (m.me.nm) nameSaveState(m.me.nm);
    if (m.nameErr) { const msg = m.nameErr; toast(msg, 5); nameCommitLocal(m.me.name, m.me.nm || nameState()); nameAfterChange(); if (typeof accRedraw == 'function') accRedraw() }
    else if (m.me.name && m.me.name !== ME.name) nameCommitLocal(m.me.name, m.me.nm || nameState());
    return false;
  }
  return false;
}
function openNameFlow(msg) {
  if (!ME.name) { ME.name = randNameLocal(); store.set('name', ME.name) }
  NAMEUI.msg = msg || '';
  const s = nameState();
  const box = el('div', 'nmflow');
  const cur = limitText(ME.name, NAME_MAX);
  const inp = el('input', 'nminp'); inp.type = 'text'; inp.id = 'nameIn'; inp.maxLength = NAME_MAX; inp.value = cur; inp.placeholder = 'Your name'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.dataset.k = 'nmi'; inp.setAttribute('aria-label', 'Your name');
  const stat = el('p', 'nmstat'); stat.dataset.k = 'nmstat'; stat.setAttribute('role', 'status'); stat.setAttribute('aria-live', 'polite');
  box.append(inp, stat);
  const setStat = (txt, cls) => { stat.textContent = txt || ''; stat.className = 'nmstat' + (cls ? ' ' + cls : '') };
  const w = {inp, stat, setStat, seq: 0, timer: 0, checked: cur, ok: false};
  NAMEUI.watch = w;
  if (NAMEUI.msg) setStat(NAMEUI.msg, 'bad');
  else if (s.left <= 0) setStat('You have no name changes left today. Your name is taken by you.', 'bad');
  else setStat('That name is taken by you.', '');
  inp.oninput = () => {
    if (Array.from(inp.value).length > NAME_MAX) inp.value = Array.from(inp.value).slice(0, NAME_MAX).join('');
    w.checked = ''; w.ok = false; clearTimeout(w.timer);
    const raw = limitText(inp.value, NAME_MAX);
    if (raw.toLowerCase() == cur.toLowerCase()) { w.checked = raw; setStat('That name is taken by you.', ''); return }
    setStat('Checking...', ''); w.timer = setTimeout(nameRunCheck, 240);
  };
  inp.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); nameTryNext() } };
  const shown = dlgOpen({title: 'Please enter your name', text: '', body: box, cls: 'ask nmask', focus: inp,
    buttons: [['Cancel', 'txt'], ['OK', 'big', nameTryNext]], closed: () => { NAMEUI.watch = null; clearTimeout(w.timer), clearTimeout(openNameFlow.sel) }});
  if (!shown) NAMEUI.watch = null;
  else openNameFlow.sel = setTimeout(() => { try { if (inp.isConnected) { inp.focus({preventScroll: true}); inp.select() } } catch (e) {} }, 30);
}
/* the Name tab of the character screen */
function namePanel() {
  const w = el('div', 'cf namepane'); w.dataset.k = 'name';
  const cur = el('b', 'nmbig'), note = el('p', 'nmnote');
  const b = el('button', 'big nmchange', 'Change name'); b.type = 'button'; b.dataset.k = 'nmchange'; b.onclick = () => openNameFlow();
  w.append(el('span', 'cfl', 'Your name'), cur, note, b);
  namePanelFill(w);
  return w;
}
function namePanelFill(w) {
  const cur = w.querySelector('.nmbig'), note = w.querySelector('.nmnote');
  if (cur) cur.textContent = cleanName(ME.name) || 'Stranger';
  if (note) note.textContent = nameRuleText(nameState());
}
function nameUIUpdate() {
  const h = $('nm');
  /* (nl: its longest word, so a narrow header can make it fit) */
  if (h) { h.textContent = cleanName(ME.name) || 'Your name'; h.style.setProperty('--nl', Math.max(...h.textContent.split(' ').map(w => w.length))) }
  document.querySelectorAll('.namepane').forEach(namePanelFill);
}
/* everyone starts with a random name; the server gives the same kind of name to a new account (and keeps it unique) */
if (!ME.name) { ME.name = randNameLocal(); store.set('name', ME.name) }
if (typeof nameUIUpdate == 'function') nameUIUpdate();
