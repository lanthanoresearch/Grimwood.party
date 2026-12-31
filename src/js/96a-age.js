/* ===== Are you 18 or not? (owner msgs 87, 182, 183) =====
   The one question the game asks, before anything else, once. No birthday, no name.
   - 18 or older: everything is on; each thing can be turned off in Settings.
   - Under 18: no chat of any kind, rude words always hidden, less blood and gore (80b-age says what follows). It cannot
     be changed afterwards.
   - A parent setting it up for their child: the same, with a code of the parent's own. The code is the only way back,
     other than resetting the whole account.
   Why a child cannot get round it: the answer is kept here and in the account, and either one locks. The server never
   takes 'under 18' back without the code (server/social.js), so another device, a cleared browser entry or a changed
   page still finds the account locked, and the server itself passes no chat, voice or message to it (server/chat.js).
   The code is never kept or sent: it is stretched (PBKDF2) into a key; this device and the server keep only a hash of
   that key, and the key itself is sent just to open. */
const ageHex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const ageCan = () => !!(window.crypto && crypto.subtle);
const AGE_MIN = 4, ageNorm = s => String(s || '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
async function ageKey(code) {
  const t = new TextEncoder(), m = await crypto.subtle.importKey('raw', t.encode(ageNorm(code)), 'PBKDF2', false, ['deriveBits']);
  return ageHex(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: t.encode('grimwood.party parent 1'), iterations: 200000}, m, 256));
}
const ageHash = async s => ageHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

/* ---------- this device and the account ---------- */
function ageTell() {
  if (Net.kind != 'online' || !ME.tok || !AGE.v) return;
  if (AGE.v == 'a') Net.send('acct', {op: 'age', tok: ME.tok, v: 'a', key: AGE.o || undefined});
  else Net.send('acct', {op: 'age', tok: ME.tok, v: 'm', ver: AGE.k || undefined, at: !AGE.k && AGE.at || undefined});
}
/* what the account says (g: {v, pin, n}, or null when it has no answer yet). said: this is its answer to op 'age', and so
   the last word: only signing in may make this device say something, or the two would go on answering each other for ever */
function ageFrom(g, said) {
  /* (no account noted yet: an answer from an older version, given while this account was in use) */
  const was = ageState(), id = ME.id || '', same = !!id && (AGE.acc == id || !AGE.acc);
  if (!g || g.v != 'a' && g.v != 'm') { if (AGE.v) { AGE.d = 1; ageTell() } return ageAfter(was) }
  const n = +g.n || 0;
  if (g.v == 'm') {
    if (AGE.v == 'a' && AGE.o && same && !said) { ageTell(); return ageAfter(was) }   // opened here with the code while there was no connection
    if (!AGE.v) { AGE.v = 'm'; AGE.at = typeof g.at == 'string' ? g.at : '' }
    if (AGE.v == 'a') AGE.lk = id; else { AGE.d = 0; AGE.acc = id; AGE.n = n }
    /* an account that was under 18 before, without a code, takes none now (a child could give it one). So the code set on
       this device opens nothing: better said now than when it is typed */
    if (!g.pin && (AGE.k || AGE.o && same)) { AGE.k = ''; toast('This account was set to under 18 without a code. Your code does not open it.', 9) }
    AGE.p = g.pin ? 1 : 0; AGE.o = '';
  } else {
    if (AGE.lk == id) AGE.lk = '';
    if (AGE.v == 'm') {
      if (AGE.d) { if (!said) ageTell() }                                    // locked here since: the account hears it now
      else if (same && n > AGE.n) Object.assign(AGE, {v: 'a', at: '', k: '', p: 0, n});   // a parent opened it on another device
      /* any other account that is 18 or older: this device stays under 18 (and the account is left as it is) */
    } else Object.assign(AGE, {v: 'a', acc: id, n, d: 0, o: '', p: 0});
  }
  ageSave(); ageAfter(was);
}
/* something changed: everything that shows or hides with it */
function ageAfter(was) {
  if (AGE.v && !$('warn').hidden && $('load').hidden) show('menu');
  const now = ageState(); if (now == was) return;
  if (typeof chatAgeChanged == 'function') chatAgeChanged();
  if (typeof npSay == 'function' && ACCT.ready) npSay();
  if (typeof frChanged == 'function') frChanged();
  if (typeof newsTile == 'function') newsTile();
  if (typeof menuSync == 'function') menuSync();
  if (!$('set').hidden) drawSet();
}
function ageSet(v, k) {
  const was = ageState();
  Object.assign(AGE, {v, at: '', k: k || '', p: k ? 1 : 0, d: v == 'm' ? 1 : AGE.d, o: '', w: []});
  /* 18 or older, said just now: chat, voice and private messages with friends are on (owner message 357); each can be switched off */
  if (v == 'a' && was != 'a') { S.vc = {...(S.vc && typeof S.vc == 'object' ? S.vc : {}), chat: 1, feed: 1, dm: 1, voice: 1}; saveAll() }
  ageSave(); ageTell(); ageAfter(was);
}
let ageWait = null;                                                          // who waits for the server's answer to a code
{ const f0 = Net.on.acct; Net.on.acct = m => {
  f0 && f0(m); if (m.from != 'server') return;
  if (m.op == 'age' && ageWait) { const w = ageWait; ageWait = null; w(m) }
  if (m.op == 'age' && m.err && AGE.o) { const was = ageState(); Object.assign(AGE, {v: 'm', o: '', d: 0, p: 1}); ageSave(); ageAfter(was) }   // (the account has another code by now)
  if (!m.ok) return;
  if ((m.op == 'hello' || m.op == 'me' || m.op == 'login' || m.op == 'signin') && m.me) { ageFrom(m.me.age); ageLeft() }
  if (m.op == 'age' && m.age) ageFrom(m.age, 1);
} }

/* ---------- the parent's code ---------- */
/* wrong tries are slow here as well: five in ten minutes, thirty in a day (the account counts its own) */
const ageSlow = () => { const now = Date.now(); AGE.w = AGE.w.filter(t => now - t < 864e5); return AGE.w.length >= 30 ? 'Too many tries. Try again tomorrow.' : AGE.w.filter(t => now - t < 600e3).length >= 5 ? 'Too many tries. Wait ten minutes.' : '' };
const AGE_NONE = 'No code was ever set here. The only way back is to reset the account.';
/* open it with the code: '' when it is open, else why not */
async function ageOpen(code) {
  const slow = ageSlow(); if (slow) return slow;
  if (!ageCan()) return 'This browser cannot check the code. Try another one.';
  if (ageNorm(code).length < AGE_MIN) return 'The code has at least ' + AGE_MIN + ' letters or numbers.';
  const bad = () => { AGE.w.push(Date.now()); ageSave(); return ageSlow() || 'That is not the code.' };
  const key = await ageKey(code), here = !!AGE.k && await ageHash(key) == AGE.k, online = Net.kind == 'online' && ACCT.ready && ME.tok;
  if (online) {
    const r = await new Promise(ok => { ageWait = ok; setTimeout(() => { if (ageWait === ok) { ageWait = null; ok(null) } }, 9000); Net.send('acct', {op: 'age', tok: ME.tok, v: 'a', key}) });
    if (!r) return 'No answer from the server. Try again.';
    if (r.wrong) return bad();
    if (r.err) return r.err;
    /* 'kept' with 18 or older: that account was never locked and did not look at the code, so this device does. A server
       from before the codes says yes to anything: only one that opened the account for a code counts it (n) */
    if (!r.age || r.age.v != 'a') return AGE_NONE;
    if (!here && (r.kept || !(+r.age.n > 0))) return AGE.k ? bad() : AGE_NONE;
    const was = ageState(); Object.assign(AGE, {v: 'a', at: '', k: '', p: 0, lk: '', o: '', d: 0, n: +r.age.n || AGE.n, acc: ME.id || '', w: []});
    ageSave(); ageAfter(was); return '';
  }
  if (!AGE.k) return AGE.p ? 'This needs a connection. Go online and try again.' : AGE_NONE;
  if (!here) return bad();
  const was = ageState(); Object.assign(AGE, {v: 'a', at: '', k: '', p: 0, d: 0, o: ME.tok ? key : '', w: []});
  ageSave(); ageAfter(was); return '';
}
/* a box to type a code into. Plain text drawn as dots, not a password box: the browser must not offer to keep it (it
   would then fill it in for the child) */
function ageInput(label) {
  const i = el('input', 'agein'); i.type = 'text'; i.maxLength = 40; i.placeholder = label; i.setAttribute('aria-label', label);
  for (const [k, v] of Object.entries({autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', name: 'gw' + rid(4), 'data-lpignore': 'true', 'data-1p-ignore': ''})) i.setAttribute(k, v);
  i.addEventListener('keydown', e => { if (e.code != 'Escape') e.stopPropagation() }); return i;
}
/* setting a code: two boxes; go() -> true when it is done */
function ageForm() {
  const box = el('div', 'agebox'), a = ageInput('Your code'), b = ageInput('The same code again'), msg = el('p', 'agemsg', ''); msg.setAttribute('role', 'alert');
  box.append(el('p', 'agep', 'No chat of any kind, no rude words, less blood. It stays that way until you type your code.'),
    a, b, el('p', 'agep agekeep', 'Write the code down. If you lose it, the only way back is to reset the whole account.'), msg);
  let busy = 0;
  const go = async () => {
    if (busy) return false;
    if (ageNorm(a.value).length < AGE_MIN) { msg.textContent = 'Use at least ' + AGE_MIN + ' letters or numbers.'; a.focus(); return false }
    if (ageNorm(a.value) != ageNorm(b.value)) { msg.textContent = b.value ? 'The two codes are not the same.' : 'Type the same code again below.'; b.focus(); return false }
    busy = 1; msg.textContent = 'One moment...';
    try { ageSet('m', await ageHash(await ageKey(a.value))) } catch (e) { busy = 0; msg.textContent = 'This browser cannot keep a code. Try another one.'; return false }
    toast('All set. Keep your code safe.', 5); return true;
  };
  a.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); b.focus() } };
  b.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); box.go() } };
  return {box, first: a, go, set on(f) { box.go = f }};
}

/* ---------- the first question: a screen of its own, with no way past it but an answer ---------- */
const AGE_SURE = 'It cannot be changed later.';
function ageStep(step) {
  const C = $('warn').querySelector('.card'); C.textContent = ''; C.dataset.step = step;
  const row = L => { const r = el('div', 'agebtns'); for (const [t, cls, fn, id] of L) { const b = el('button', cls, t); if (id) b.id = id; b.onclick = fn; if (t == 'Back') b.dataset.goback = 1; r.append(b) } return r };
  let first = null;
  const logo = el('p', 'logo lsm', 'Grimwood'); logo.append(el('em', null, 'Party')); logo.setAttribute('aria-hidden', 'true'); C.append(logo);
  if (step == 'sure') C.append(el('h2', null, 'You are under 18. Is that right?'), el('p', null, AGE_SURE), row([['Yes, that is right', 'sm', () => ageSet('m')], ['Back', 'txt', () => ageStep('ask')]]));
  else if (step == 'parent') {
    const f = ageForm(), done = () => f.go(); f.on = done; first = DEV == 'touch' ? null : f.first;
    C.append(el('h2', null, 'Set it up for your child'), f.box, row([['Done', 'big', done], ['Back', 'txt', () => ageStep('ask')]]));
  } else C.append(el('h2', null, 'Are you 18 or older?'), el('p', null, 'This game is meant to be scary. Your answer sets it up for you.'),
    row([['I am 18 or older', 'sm', () => ageSet('a'), 'wY'], ['I am under 18', 'sm', () => ageStep('sure'), 'wM'], ...(ageCan() ? [['I am a parent setting this up for my child', 'txt', () => ageStep('parent'), 'wP']] : [])]));
  if (step != 'ask' && !first && DEV != 'touch') first = C.querySelector('button');
  if (first) setTimeout(() => first.isConnected && first.focus({preventScroll: true}), 30);
}
ageStep('ask');

/* ---------- Settings, Account ---------- */
const ageAsk1 = (title, text, yes, fn) => dlgOpen({title, text, cls: 'ask', focus: 0, buttons: [['Cancel', 'txt'], [yes, 'big', fn]]});
function drawAge(p) {
  if (!ageMinor()) {
    p.append(setHead('Age'), setRow('Your age', el('b', 'chage', AGE.v == 'a' ? '18 or older' : 'Not answered yet')));
    if (ageCan()) p.append(btnCtl('Set up for my child', 'Set up', () => {
      const f = ageForm(), done = () => { f.go().then(ok => { if (ok) dlgClose(1) }); return false }; f.on = done;
      dlgOpen({title: 'Set it up for your child', body: f.box, cls: 'agedlg', focus: DEV == 'touch' ? 1 : f.first, buttons: [['Cancel', 'txt'], ['Done', 'big', done]]});
    }, 'No chat of any kind, no rude words, less blood and gore. Only your own code turns it back.'));
    p.append(btnCtl('I am under 18', 'Change', () => ageAsk1('You are under 18. Is that right?', AGE_SURE, 'Yes, that is right', () => ageSet('m')), 'If you gave the wrong answer.'));
    return;
  }
  const code = !!(AGE.p || AGE.k);
  p.append(setHead('For parents'));
  if (code) p.append(btnCtl('Parent\'s code', 'Enter code', ageCodeAsk, 'Opens the settings for grown-ups.', svg('lock')));
  p.append(btnCtl('Reset account', 'Reset', ageResetAsk, code ? 'If the code is lost. Everything is deleted and the game starts over.' : 'Deletes everything and starts over with the first question.'));
}
function ageCodeAsk() {
  const box = el('div', 'agebox'), i = ageInput('Your code'), msg = el('p', 'agemsg', ''); msg.setAttribute('role', 'alert'); box.append(i, msg);
  let busy = 0;
  const go = () => { if (busy) return false; busy = 1; msg.textContent = 'One moment...';
    ageOpen(i.value).then(why => { busy = 0; if (why) { msg.textContent = why; i.select(); return } if (box.isConnected) dlgClose(1); toast('Open. This is a grown-up\'s game again.', 4) }, () => { busy = 0; msg.textContent = 'That did not work. Try again.' }); return false };
  i.onkeydown = e => { if (e.key == 'Enter') go() };
  dlgOpen({title: 'Parent\'s code', text: 'Type the code you chose when you set this up.', body: box, cls: 'agedlg', focus: i, buttons: [['Cancel', 'txt'], ['Open', 'big', go]]});
}

/* ---------- reset: the account and everything on this device ---------- */
function ageResetAsk() {
  const box = el('div', 'agebox'), i = ageInput('Type RESET'), msg = el('p', 'agemsg', ''); i.classList.add('plain'); msg.setAttribute('role', 'alert');
  box.append(el('p', 'agep', 'Friends, looks, records and achievements are deleted for good. Nobody can bring them back.'), el('p', 'agep', 'To go on, type RESET.'), i, msg);
  const go = () => { if (ageNorm(i.value) != 'reset') { msg.textContent = 'Type RESET first.'; i.focus(); return false } msg.textContent = 'Deleting...'; ageReset(); return false };
  i.onkeydown = e => { if (e.key == 'Enter') go() };
  dlgOpen({title: 'Reset this account?', body: box, cls: 'agedlg', focus: DEV == 'touch' ? 0 : i, buttons: [['Keep it', 'txt'], ['Delete everything', 'big', go]]});
}
async function ageReset() {
  if (ageReset.on) return; ageReset.on = 1;
  const tok = ME.tok; let gone = !tok;
  if (tok && Net.kind == 'online') gone = await new Promise(ok => {
    const f = Net.on.acct; Net.on.acct = m => { if (m.from == 'server' && m.op == 'forget') { Net.on.acct = f; ok(true) } else f(m) };
    Net.send('acct', {op: 'forget', tok}); setTimeout(() => ok(false), 5000);
  });
  /* nothing may be written back between here and the reload */
  store.set = store.del = () => {};
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('gw_')) localStorage.removeItem(k) } catch (e) {}
  /* no connection: the account goes the next time there is one */
  if (!gone) try { localStorage.setItem('gw_fgt', JSON.stringify([tok])) } catch (e) {}
  await new Promise(ok => { try { const r = indexedDB.deleteDatabase('gw-keys'); r.onsuccess = r.onerror = r.onblocked = ok } catch (e) { ok() } setTimeout(ok, 1500) });
  try { indexedDB.deleteDatabase('gw-port') } catch (e) {}
  location.replace(location.pathname);
}
/* a reset that had no connection: that account is deleted now */
function ageLeft() { const L = store.get('fgt', []); if (!L.length) return; store.del('fgt'); for (const tok of L) if (typeof tok == 'string' && tok != ME.tok) Net.send('acct', {op: 'forget', tok}) }
