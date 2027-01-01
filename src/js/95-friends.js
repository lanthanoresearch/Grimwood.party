/* ===== The account, friends, presence, invites and notifications =====
   The account is automatic: the first time the game reaches its server it says hello, and a device without an
   account gets one (no sign-up). It carries the name, look, settings and a few totals, the friend code and the
   friends. Settings, Account shows it and moves it to another device (a sign-in code, a QR code or a link that
   works once for ten minutes, or the permanent recovery code).
   Friends: requests by friend code, from a ?friend= link, or from anybody's profile (a tap on their name in the lobby,
   the pause screen's Friends panel, the results, recent players). The Friends panel shows who is online and where,
   with Join and Invite. Requests, invites and "is playing" arrive as cards wherever you are in the menus, and as
   push notifications when the game is closed (Settings, Notifications; the service worker shows them).
   The server side is server/social.js. Every name shown here goes through cleanName (family-friendly mode). */

/* the icons this part uses (added to the set in 80-settings) */
Object.assign(IC, {
  share: '<circle cx="17.5" cy="5.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="m8.7 10.7 6.6-3.9M8.7 13.3l6.6 3.9"/>',
  phone: '<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.2"/><path d="M10.5 18h3"/>',
  key: '<circle cx="8" cy="15" r="4.2"/><path d="m11 12 8.5-8.5M16.5 6.5l2.5 2.5M14.5 8.5l2 2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  frd: '<circle cx="9.5" cy="7.6" r="4.3"/><path d="M1.6 20.4c.6-4.7 3.7-7.2 7.9-7.2 1.5 0 2.9.3 4 1l-1.6 1.7 4.4 4.5z"/><path class="o" d="m14.4 16.3 2.9 2.9 5.1-6"/>',
  addp: '<circle cx="10" cy="8" r="3.4"/><path d="M3.5 19.5c.8-3.6 3.3-5.6 6.5-5.6 1.3 0 2.5.3 3.5.9M18 13.5v6M15 16.5h6"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.8 6.5 8.2 6.5 8.2-6.5"/>',
  tree: '<path d="M12 3 6 11h3l-4 6h14l-4-6h3z"/><path d="M12 17v4"/>',
  friends: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.7-3.4 3-5.4 6-5.4s5.3 2 6 5.4"/><circle cx="16.8" cy="9.2" r="2.6"/><path d="M16.2 14.2c2.6.1 4.3 1.9 4.8 4.8"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  more: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3.2"/>'});

/* ---------- the account ---------- */
const ACCT = {ready: false, msg: '', showRC: false, adopt: false, link: null, accs: store.get('accs', [])};
/* this device, whatever account it is signed in to: for the server alone, which keeps whoever is booted out of a game (94l) */
const DEV_ID = store.get('dv', '') || (() => { const d = rid(20); store.set('dv', d); return d })();
/* hello: this device's token, or make it an account. adopt: take the account's name, look and settings (after a switch) */
function acctHello(adopt) {
  if (Net.kind != 'online') return;
  ACCT.adopt = !!adopt;
  acct('hello', {name: ME.name, ap: outAp(ME.ap), lo: {at: ME.lat || ME.at || 1, ...lookAll()}, set: S, at: ME.at, dv: DEV_ID});
}
function acctSet(k, v) { ME[k] = v; if (v == null) store.del(k == 'st' ? 'acst' : k); else store.set(k == 'st' ? 'acst' : k, v) }
/* what the server says about the account */
function meFrom(me) {
  if (!me) return;
  acctSet('id', me.id); acctSet('fc', me.fc || ''); acctSet('st', me.st || null);
  ME.devices = me.devices || 1; ME.push = me.push || 0;
  if (me.pv && typeof me.pv == 'object') ME.pv = me.pv; if (me.made) ME.made = me.made;   // for your profile (95b-profiles)
  if (me.nm && typeof me.nm == 'object') { ME.nm = me.nm; store.set('nm', ME.nm) }   // name change allowance (95a-name)
}
/* the account's name, when it is newer than this device's (or after signing in to another account). The person and the loadouts have a
   time of their own (95a-same-look). Controls, graphics, sound and the rest stay as this device has them (owner messages 149, 394) */
function adopt(me) {
  if (me.name) ME.name = limitText(me.name, NAME_MAX);
  if (me.ap && !me.lo) { ME.ap = cleanAp(handKeep(me.ap)); if (typeof lookAdopt == 'function') lookAdopt(); ME.lks = lookSig() }
  if (me.set && typeof me.set == 'object') for (const k of SET_ACC) if (typeof me.set[k] == typeof SET0[k]) S[k] = me.set[k];
  if (me.set && me.set.np && typeof me.set.np == 'object') S.np = {...me.set.np};
  /* messages with friends on or off is the account's too: the server tells friends they are closed (server/chat.js) */
  if (me.set && me.set.vc && typeof me.set.vc == 'object' && 'dm' in me.set.vc) S.vc = {...(S.vc && typeof S.vc == 'object' ? S.vc : {}), dm: me.set.vc.dm ? 1 : 0};
  ME.at = me.at || Date.now(); store.set('at', ME.at);
  store.set('set', S); store.set('name', ME.name); lookStore();
  if (typeof menuSync == 'function') menuSync();
}
function syncData(me) {
  const sign = ACCT.adopt, mine = ME.at || 0, newer = me.at && me.at > mine; ACCT.adopt = false;
  if (sign || newer) adopt(me);
  const send = lookSync(me, sign, !newer && mine > (me.at || 0));
  if (send || !sign && mine > (me.at || 0)) acctSave();
}
/* other accounts this device has used, to switch back to */
function accsSave() { ACCT.accs = ACCT.accs.filter((a, i, L) => a && a.tok && a.id != ME.id && L.findIndex(b => b.id == a.id) == i).slice(0, 6); store.set('accs', ACCT.accs) }
const curAcc = () => ({tok: ME.tok, rc: ME.rc, id: ME.id, name: ME.name, fc: ME.fc, st: ME.st});
Net.on.acct = m => {
  if (m.from != 'server') return;
  if (typeof nameAcct == 'function' && nameAcct(m)) return;   // name checks, renames and save replies (95a-name)
  if (m.op == 'ach') { if (typeof achFromServer == 'function') achFromServer(m); return }   // achievements (96b-ach)
  /* signed out from another device ("Sign out the others"): this device gets an account of its own again */
  if (m.out) { if (ME.tok) { for (const k of ['tok', 'rc', 'id', 'fc']) acctSet(k, null); ACCT.ready = false; toast('This device was signed out of that account. It has an account of its own again.', 5); acctHello() } return }
  if (m.op == 'play') { if (m.other) twoOut(); return }   // the account plays on another device now (98b)
  if (m.op == 'lo') { if (m.ok && m.lo) lookTake(m.lo); return }   // changed on another device of yours
  const op = m.op;
  if (op == 'age' || op == 'forget') return;   // 96a-age.js, and accounts removed for good
  if (m.err) {
    ACCT.msg = m.err;
    if (op == 'signin' || op == 'login') signinErr(m.err);
    if (op == 'look') frLinkLook(m);
    accRedraw(); return;
  }
  if (!m.ok) return;
  if (op == 'hello' || op == 'me') {
    if (m.tok) { acctSet('tok', m.tok); acctSet('rc', m.code || null) }
    meFrom(m.me); if (!m.fresh) syncData(m.me); else if (!ME.lat) { ME.lat = Date.now(); store.set('lat', ME.lat); acctSave() }   // (a new account has this device's, whatever was changed while it was made)
    /* a new account gets its random name from the server (and a device with an older, taken name gets a free one) */
    if (m.me && m.me.name && m.me.name !== ME.name && typeof nameCommitLocal == 'function') nameCommitLocal(m.me.name, m.me.nm || nameState());
    else if (typeof nameUIUpdate == 'function') nameUIUpdate();
    DEV2.in = 0; ACCT.ready = true; frStart(); setTimeout(statFlush, 1500); if (typeof achSync == 'function') setTimeout(achSync, 2500);
  } else if (op == 'save') { if (ME.lat && m.me && m.me.lo && m.me.lo.at > ME.lat) lookTake(m.me.lo) }   // this device had older ones (never told of any yet: the answer to hello puts the two together, lookSync)
  else if (op == 'login' || op == 'signin') signedIn(m);
  else if (op == 'link') linkShow(m);
  else if (op == 'newcode') { acctSet('rc', m.code); ACCT.showRC = true; ACCT.msg = 'Here is your new recovery code. The old one no longer works.'; meFrom(m.me) }
  else if (op == 'others') { ACCT.msg = m.n ? (m.n == 1 ? 'One other device was' : m.n + ' other devices were') + ' signed out.' : 'No other device was signed in.'; meFrom(m.me) }
  else if (op == 'stat') {
    /* took 0: not counted yet (another device of this account sent a night just before): it stays in the queue for later */
    const x = statFlush.sent; statFlush.sent = null;
    if (x && m.took !== 0) store.set('statq', store.get('statq', []).filter(q => q && q.d && q.d.id != x.d.id));
    meFrom(m.me);
  }
  else if (op == 'look') frLinkLook(m);
  accRedraw();
};
function accRedraw() { if (!$('set').hidden && (setTab == 'account' || setTab == 'notify')) drawSet() }

/* ---------- using the account on another device ---------- */
const signinURL = c => shareUrl() + '?signin=' + c;
const fmtFc = c => c ? c.slice(0, 3) + '-' + c.slice(3) : '';
const fmtSc = c => c ? c.slice(0, 4) + '-' + c.slice(4) : '';
function linkAsk() { if (Net.kind != 'online' || !ME.tok) { toast('Connect to the game server first.'); return } acct('link') }
/* the code, its QR code and link, and how long it lasts */
function linkShow(m) {
  const exp = Date.now() + (+m.ms || 600e3), c = String(m.sc || ''), url = signinURL(c);
  const box = el('div', 'lnk'), q = el('div', 'qr'), side = el('div', 'lns'), code = el('b', 'lnc', fmtSc(c)), left = el('p', 'dim lnt');
  q.innerHTML = qrSvg(url);
  side.append(el('span', 'dim', 'Sign-in code'), code, left);
  box.append(q, side);
  const tick = () => { const s = max(0, round((exp - Date.now()) / 1000)); left.textContent = s ? 'Works once, for ' + floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' more' : 'This code has run out. Make a new one.'; box.classList.toggle('old', !s); if (!s) clearInterval(linkShow.t) };
  clearInterval(linkShow.t); tick(); linkShow.t = setInterval(() => { if (!DLG.on || DLG.on.o.cls != 'ask link') { clearInterval(linkShow.t); return } tick() }, 1000);
  dlgOpen({title: 'Use this account on another device', text: 'On the other device, scan this, or open Grimwood.Party and go to Settings, Account, Sign in with another account, and type the code.', body: box,
    buttons: [['Share the link', 'sm', () => { shareText({title: 'Grimwood.Party', text: 'Sign in to my Grimwood.Party account (works once, for ten minutes):', url, copy: url, copied: 'Link copied. Open it on your other device.', popTitle: 'Sign-in link', popText: 'Open this link on your other device. It works once, for ten minutes.'}); return false }], ['Done', 'big']], cls: 'ask link', focus: 1});
}
/* "Sign in with another account": a sign-in code (8) or the recovery code (16) */
function signinAsk(pre) {
  const box = el('div', 'shbox'), i = el('input'), msg = el('p', 'dim sim');
  i.type = 'text'; i.placeholder = 'Sign-in or recovery code'; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('autocapitalize', 'characters'); i.setAttribute('aria-label', 'Sign-in or recovery code');
  if (pre) i.value = fmtSc(pre);
  box.append(i);
  const wrap = el('div'); wrap.append(box, msg);
  const go = () => {
    const c = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length != 8 && c.length != 16) { msg.textContent = 'A sign-in code has 8 letters and numbers, a recovery code 16.'; msg.className = 'sim bad'; return false }
    if (Net.kind != 'online') { msg.textContent = 'You are offline. Try again when the game reaches its server.'; msg.className = 'sim bad'; return false }
    msg.textContent = 'Signing in...'; msg.className = 'sim';
    signinAsk.prev = curAcc(); pushMove(false);
    acct(c.length == 8 ? 'signin' : 'login', c.length == 8 ? {sc: c} : {rc: c});
    return false;
  };
  i.onkeydown = e => { if (e.key == 'Enter') go() };
  signinAsk.msg = msg;
  dlgOpen({title: 'Sign in with another account', text: 'Type the sign-in code from your other device (Settings, Account, Use this account on another device), or your recovery code.', body: wrap, buttons: [['Cancel', 'txt'], ['Sign in', 'big', go]], cls: 'ask signin', focus: pre ? 1 : i});
}
function signinErr(t) { if (signinAsk.msg && signinAsk.msg.isConnected) { signinAsk.msg.textContent = t; signinAsk.msg.className = 'sim bad' } else toast(t, 4); pushMove(true) }
/* in: the device's own account stays on the device (switch back under Account), or goes */
function signedIn(m) {
  const prev = signinAsk.prev && signinAsk.prev.tok ? signinAsk.prev : null; signinAsk.prev = null;
  if (prev && prev.id != m.me.id) { ACCT.accs.unshift(prev); }
  acctSet('tok', m.tok); acctSet('rc', null); meFrom(m.me); adopt(m.me); if (lookSync(m.me, 1)) acctSave(); accsSave();
  ACCT.ready = true; ACCT.msg = ''; frStart(); pushMove(true);
  const nm = cleanName(m.me.name) || 'your account';
  const btns = [['Done', 'big']];
  if (prev && prev.id != m.me.id) btns.unshift(['Remove the other one', 'txt', () => { accForget(prev) }]);
  dlgOpen({title: 'Signed in as ' + nm, text: 'Your friends, name, person and loadouts are on this device now. Screen, sound and controls are this device\'s own.' + (prev && prev.id != m.me.id ? ' The account this device had (' + (cleanName(prev.name) || 'no name') + ') is still here: switch back any time under Settings, Account.' : ''), buttons: btns, cls: 'ask', focus: btns.length - 1});
  accRedraw();
}
/* switch to another account this device has used */
function accSwitch(a) {
  pushMove(false);
  const cur = curAcc(); ACCT.accs = ACCT.accs.filter(x => x.id != a.id); if (cur.tok) ACCT.accs.unshift(cur);
  acctSet('tok', a.tok); acctSet('rc', a.rc || null); acctSet('id', a.id); acctSet('fc', a.fc || ''); accsSave();
  FR.fr = []; FR.rin = []; FR.rout = []; FR.inv = []; frChanged();
  ACCT.ready = false; acctHello(true); setTimeout(() => pushMove(true), 1200);
  toast('Switched to ' + (cleanName(a.name) || 'that account'));
}
/* remove an account from this device and from the server, for good (only for accounts made here and not wanted) */
function accForget(a) {
  dlgOpen({title: 'Remove ' + (cleanName(a.name) || 'that account') + '?', text: 'It is deleted for good, with its friends. Your other account is not touched.', buttons: [['Keep it', 'txt'], ['Remove', 'big', () => {
    Net.send('acct', {op: 'forget', tok: a.tok}); ACCT.accs = ACCT.accs.filter(x => x.id != a.id); accsSave(); accRedraw(); toast('Removed');
  }]], cls: 'ask', focus: 0});
}

/* ---------- Settings: Account ---------- */
function drawAccount(p) {
  const on = Net.kind == 'online';
  const head = el('div', 'acard');
  const nm = el('div', 'acn'); nm.append(el('b', null, ME.name || 'No name yet'), el('span', 'dim', ME.name ? 'Your name' : 'Set it in Customize'));
  const fc = el('div', 'acf'); fc.append(el('span', 'dim', 'Friend code'), el('b', 'fcode', ME.fc ? fmtFc(ME.fc) : on ? '...' : '------'));
  const share = el('button', 'sm ico'); share.innerHTML = svg('share'); share.append(el('span', null, 'Share')); share.disabled = !ME.fc; share.onclick = () => frShareMine();
  const st = ME.st && ME.st.n ? el('p', 'dim acs', ME.st.n + (ME.st.n == 1 ? ' night' : ' nights') + ' played, ' + ME.st.s + ' survived' + (ME.st.k ? ', ' + ME.st.k + (ME.st.k == 1 ? ' kill' : ' kills') + ' as the monster' : '')) : null;
  head.append(nm, fc, share); if (st) head.append(st);
  p.append(head);
  if (!on) p.append(setNote(Net.kind == 'tabs' ? 'There is no game server here, so there are no accounts or friends. Everything is saved on this device.' : 'You are offline. Your name, look and settings are saved on this device and reach your account when the game connects.'));
  if (ACCT.msg) p.append(el('p', 'amsg', ACCT.msg));   // (what the server said: up here, where it is seen)
  /* your profile: what other players see, and the switches for the optional details */
  const pr = btnCtl('Your profile', 'Open', () => profOpen('me'), 'Your look, name, friend code, totals and achievements, as other players see them, and what else they may see.', svg('user'));
  p.append(pr);
  p.append(setHead('Your devices'));
  const L = [
    btnCtl('Use this account on another device', 'Get a code', linkAsk, 'A code, a QR code and a link that sign another phone or computer in as you. Works once, for ten minutes.', svg('phone')),
    btnCtl('Sign in with another account', 'Sign in', () => signinAsk(), 'Use the account from another device here, with its sign-in code or your recovery code.', svg('key'))];
  for (const r of L) { r.querySelector('button').disabled = !on || !ACCT.ready; p.append(r) }
  /* the recovery code: permanent, shown on request */
  const rc = el('div', 'srb');
  if (ME.rc) {
    const sh = el('button', 'sm', ACCT.showRC ? 'Hide' : 'Show'); sh.onclick = () => { ACCT.showRC = !ACCT.showRC; drawSet() };
    const cp = el('button', 'sm', 'Copy'); cp.onclick = async () => { try { await navigator.clipboard.writeText(ME.rc); toast('Copied. Keep it somewhere safe.') } catch (e) { ACCT.showRC = true; drawSet(); toast('Select the code to copy it') } };
    rc.append(sh, cp);
  }
  const nw = el('button', 'sm', ME.rc ? 'New code' : 'Make one'); nw.disabled = !on || !ACCT.ready;
  nw.onclick = () => dlgOpen({title: ME.rc ? 'Make a new recovery code?' : 'Make a recovery code?', text: ME.rc ? 'The old code stops working at once.' : 'This device does not have your recovery code. A new one replaces any old one.', buttons: [['Cancel', 'txt'], ['Make it', 'big', () => acct('newcode')]], cls: 'ask', focus: 0});
  rc.append(nw);
  p.append(setRow('Recovery code', rc, 'Works for good: it brings your account back if you lose this device. Anyone who has it can sign in as you, so keep it to yourself.'));
  if (ME.rc && ACCT.showRC) p.append(el('div', 'rc', ME.rc));
  if (ME.devices > 1) p.append(btnCtl('Signed in on ' + ME.devices + ' devices', 'Sign out the others', () => dlgOpen({title: 'Sign out your other devices?', text: 'They get accounts of their own again. You can sign them back in with a new code.', buttons: [['Cancel', 'txt'], ['Sign them out', 'big', () => acct('others')]], cls: 'ask', focus: 0}), 'Every phone and computer that uses this account, except this one.'));
  if (ACCT.accs.length) {
    p.append(setHead('Other accounts on this device'));
    for (const a of ACCT.accs) {
      const b = el('div', 'srb'), sw = el('button', 'sm', 'Switch'), rm = el('button', 'sm', 'Remove');
      sw.disabled = !on; sw.onclick = () => accSwitch(a); rm.disabled = !on; rm.onclick = () => accForget(a);
      b.append(sw, rm);
      p.append(setRow(cleanName(a.name) || 'No name', b, a.fc ? 'Friend code ' + fmtFc(a.fc) : ''));
    }
  }
  drawAge(p);   // under 18 or not, the parent's code, resetting (96a-age)
}

/* ---------- friends ---------- */
const FR = {fr: [], rin: [], rout: [], inv: [], got: 0, pend: {}, invSent: {}, invTo: {}, t0: Date.now()};
const NP0 = {inv: 1, req: 1, play: 1, on: 1};
const np = k => (S.np && typeof S.np == 'object' ? S.np : NP0)[k] !== 0;
/* once signed in: the list, what we are doing, the notification choices, and this device's push subscription */
function frStart() {
  Net.send('fr', {op: 'list'}); hereSay(1); npSay();
  if (store.get('push', 0) && pushCan() && Notification.permission == 'granted') pushOn(true);
  setTimeout(linkRun, 300);
  frChanged();
}
function npSay() { Net.send('fr', {op: 'np', np: {inv: np('inv') ? 1 : 0, req: np('req') ? 1 : 0, play: np('play') ? 1 : 0, on: np('on') ? 1 : 0, ff: familyOn() ? 1 : 0, q: quietSay()}}) }
/* what the server cannot see by itself: a night alone, and whether this page is showing */
function hereSay(force) {
  const st = G.phase != 'menu' && G.setup && G.setup.solo ? 'solo' : '', vis = document.hidden ? 0 : 1;
  if (!force && hereSay.st == st && hereSay.vis == vis) return;
  hereSay.st = st; hereSay.vis = vis;
  if (Net.kind == 'online') Net.send('fr', {op: 'here', st, vis});
}
setInterval(() => { if (ACCT.ready) hereSay() }, 2000);
document.addEventListener('visibilitychange', () => { if (ACCT.ready) hereSay() });

const frById = id => FR.fr.find(f => f.id == id);
const frByFc = fc => fc && FR.fr.find(f => f.fc == fc);
/* how I stand with the person who has this friend code */
function frRel(fc) {
  if (!fc) return 'none';
  if (fc == ME.fc) return 'me';
  if (frByFc(fc)) return 'friend';
  if (FR.rin.some(r => r.fc == fc)) return 'asked';
  if (FR.rout.some(r => r.fc == fc) || FR.pend[fc]) return 'sent';
  return 'none';
}
function frAddFc(fc, name) {
  if (Net.kind != 'online' || !ACCT.ready) { toast('Friends need the game server.'); return }
  const r = FR.rin.find(x => x.fc == fc);
  if (r) { frAnswer(r, true); return }
  FR.pend[fc] = 1; FR.lastAdd = {fc, name}; Net.send('fr', {op: 'add', fc}); frChanged();
}
function frAnswer(r, yes) { Net.send('fr', {op: yes ? 'ok' : 'no', id: r.id}); FR.rin = FR.rin.filter(x => x.id != r.id); ncDrop('req' + r.id); frChanged() }
/* wherever a player's name is listed a friend's is gold, with a small sign right before it: the lobby, every list of people, the
   chat, the open games, the results, over their head in the woods; nobody else's says anything (owner messages 170, 172). It belongs to the name and keeps clear of the game's own signs (hunted, monster, host), which stay
   in their places at the end of the row. Asking somebody, whether they said yes, taking it back: all in their profile */
function frName(n, fc) {
  if (!n) return n;
  const is = !!fc && frRel(fc) == 'friend', m = n.querySelector(':scope>.fmk');
  n.classList.toggle('frn', is); if (m && !is) m.remove();
  if (is && !m) n.prepend(frSign());
  return n;
}
function frSign() { const k = el('i', 'fmk'); k.innerHTML = svg('frd'); k.setAttribute('role', 'img'); k.setAttribute('aria-label', 'Friend'); k.title = 'Your friend'; return k }
/* the game I am in, if I can bring people into it */
const myGameCode = () => !LB.solo && LB.code && (LB.host || LB.in) && Net.room == LB.code ? LB.code : '';
function frInvite(f) {
  const c = myGameCode(); if (!c) return;
  if (LB.kicked) { LB.kicked.delete('a' + f.id); LB.kicked.delete(f.id) }   // someone removed earlier, asked back in (the server lifts it too)
  FR.invSent[f.id] = Date.now(); FR.invTo[f.id] = {code: c, at: Date.now()}; Net.send('fr', {op: 'inv', id: f.id, code: c}); frChanged();
  if (typeof achGet == 'function') achGet('so_invite');   // achievements (96b-ach)
}
/* take an invite back: it goes from their notifications and their Friends panel */
function frUninvite(f) {
  const i = FR.invTo[f.id]; if (!i) return;
  delete FR.invTo[f.id]; Net.send('fr', {op: 'uninv', id: f.id, code: i.code}); toast('Invite to ' + (cleanName(f.name) || 'your friend') + ' taken back'); frChanged();
}
const invOut = (f, c) => { const i = FR.invTo[f.id]; return i && i.code == c && Date.now() - i.at < 900e3 };
/* a private game being set up: one box for all friends (owner message 374). It is on while everybody who is not here has an invite,
   so it is always true, whoever was invited or taken back by hand. Off for each new game: nobody is asked by surprise. */
const invOff = (f, c) => !invOut(f, c) && (FR.invNo && FR.invNo.code == c && FR.invNo.ids.includes(f.id) || LB.kicked && LB.kickedIn == c && LB.kicked.has('a' + f.id));   // (cannot come into this game)
function invLot(c) { const here = new Set(inGamePeople().map(p => p.fc)); return FR.fr.filter(f => !here.has(f.fc) && !(c && f.code == c) && !invOff(f, c)) }
function invAllUI() {
  const b = $('tInvAll'), c = myGameCode(), can = LB.host && !LB.solo && LB.stage && !LB.pub && !SET.open && Net.kind == 'online' && ACCT.ready, L = can ? invLot(c) : [], n = L.length, k = c ? L.filter(f => invOut(f, c)).length : 0, w = FR.lot;
  b.hidden = !n; { const t = can && FR.got && !FR.fr.length ? 'Add friends' : 'Invite friends'; $('bInvS').querySelector('span').textContent = t; $('bInvS').setAttribute('aria-label', t) }   // (none yet: the same button, and its page says how)
  if (!n) return;
  b.setAttribute('aria-pressed', w ? !!w.on : k == n); b.querySelector('small').textContent = w && w.on ? 'Inviting ' + n + '...' : k ? (k < n ? k + ' of ' + n : n > 1 ? n + ' friends' : '1 friend') + ' invited' : n + (n > 1 ? ' friends' : ' friend');
}
/* sent once the game has its code, as only then somebody can come in; the server does the lot in one go and says so once */
function invAllGo() {
  const w = FR.lot, c = myGameCode(); if (!w || w.sent) return;
  if (!LB.host || LB.solo || SET.open || w.key != LB.key) { FR.lot = null; return }
  if (!c) return;
  w.sent = c; Net.send('fr', w.on ? {op: 'invall', code: c} : {op: 'uninvall', code: c, ids: FR.fr.filter(f => invOut(f, c)).map(f => f.id)});
  setTimeout(() => { if (FR.lot == w) { FR.lot = null; if (myGameCode() == c) toast('That did not get through. Try again.', 4); frChanged() } }, 6000);
}
$('tInvAll').onclick = () => {
  if (FR.lot && FR.lot.sent) return;   // (on its way)
  FR.lot = FR.lot ? null : {on: $('tInvAll').getAttribute('aria-pressed') != 'true', key: LB.key}; invAllGo(); invAllUI();
};
function invAllGot(m) {
  FR.lot = null; if (m.code != myGameCode()) return;   // (an answer that took too long still counts)
  if (m.err) toast(m.err, 4);
  else if (m.op == 'uninvall') { for (const id in FR.invTo) if (FR.invTo[id].code == m.code) delete FR.invTo[id]; toast('Invites taken back') }
  else {
    const ids = Array.isArray(m.ids) ? m.ids : [], off = ids.filter(id => (frById(id) || {}).st == 'off').length, now = Date.now(); FR.invNo = {code: m.code, ids: Array.isArray(m.no) ? m.no : []};
    for (const id of ids) if (!(FR.invTo[id] && FR.invTo[id].code == m.code && now - FR.invTo[id].at < 900e3)) FR.invTo[id] = {code: m.code, at: now};
    toast(!m.n ? ids.length ? 'They all have an invite already.' : 'Nobody to invite right now.' : 'Invited ' + (m.n > 1 ? m.n + ' friends' : '1 friend') + '.' + (off ? ' ' + (off == ids.length ? 'They are' : off > 1 ? off + ' are' : 'One is') + ' offline: they get a notification if they turned them on.' : ''), off ? 5 : 3);
    if (m.n && typeof achGet == 'function') achGet('so_invite');
  }
  frChanged();
}
/* join a friend's game: from a card, the Friends panel or a notification. Leaving the game you are in asks first. */
function frJoin(code, who) {
  if (!/^[A-Z0-9]{4}$/.test(String(code))) return;
  if (myGameCode() == code) { toast('You are already in that game.'); return }
  const go = () => {
    frClose(true); ncDrop('inv' + code);
    joinStop(); if (LB.line) lineLeave(() => {});
    if (G.phase != 'menu' || Net.room) { store.del('match'); toMenu() }
    openPlay(); if (askFor) codeView(code, who); else joinCode(code);
  };
  const askFor = needsCode(code);   // a private game nobody asked us into: its code first (94d-join-go)
  const busy = G.phase != 'menu' && G.setup || !$('lobby').hidden && (LB.code || LB.solo);
  if (busy) dlgOpen({title: 'Join ' + (cleanName(who) || 'them') + '?', text: G.phase != 'menu' && G.setup && G.setup.solo ? 'Your night alone ends here.' : 'You leave the game you are in.' + (othersHere() ? ' It goes on for the others.' : ''), buttons: [['Stay', 'txt'], ['Join', 'big', go]], cls: 'ask', focus: 0});
  else go();
}
function frShareMine() {
  if (!ME.fc) return;
  shareText({title: 'Grimwood.Party', text: 'Add me as a friend on Grimwood.Party. My friend code is ' + fmtFc(ME.fc) + '.', url: shareUrl() + '?friend=' + ME.fc, copied: 'Link copied. Send it to a friend.', popTitle: 'Your friend link', popText: 'Send this to a friend. Your friend code is ' + fmtFc(ME.fc) + '.'});
}

/* where a friend is, in words; who hosts comes first, so it is there however narrow the row is:
   "Hosting Kestrel · In a lobby · 2 of 7", "In Kestrel, hosted by Dov · In the woods · 4 of 7", "In Dov's night · ..." */
/* when someone last played, in words (the server says when: social.js lpOf); an older server says nothing */
const lpTxt = p => p && +p.lp > 0 ? 'played ' + ago(max(0, Date.now() - p.lp)) : p && p.lp === 0 ? 'has not played yet' : '';
const PRES = {off: 'Offline', on: 'Online', solo: 'Playing alone', lobby: 'In a lobby', night: 'In the woods', res: 'Between nights'};
function presTxt(f) {
  if (f.st == 'off') return ['Offline', lpTxt(f) || (f.seen ? 'seen ' + ago(Date.now() - f.seen) : '')].filter(Boolean).join(' · ');
  if (f.st == 'on') return ['Online', lpTxt(f)].filter(Boolean).join(' · ');
  if (!f.g) return PRES[f.st] || 'Online';
  const n = f.g.cap ? (f.g.n || 1) + ' of ' + f.g.cap : (f.g.n || 1) + ' here', h = hostOf(f.g), named = cleanTitle(f.g.name);
  const own = !f.g.pub && (f.g.hfc ? f.g.hfc == f.fc : h.name == cleanName(f.name));
  const game = own ? 'Hosting ' + (named || 'a game') : h.rel == 'you' ? 'In your game' + (named ? ', ' + named : '') : 'In ' + gameTitle(f.g) + (named && h.name && !f.g.pub ? ', hosted by ' + h.name : '');
  const keep = t => String(t).replace(/ /g, '\u00a0');   // a line breaks after a dot, never inside "2 of 7"
  return [game, [PRES[f.st], f.g.full ? 'Full' : n].filter(Boolean).map(keep).join('\u00a0·\u00a0')].filter(Boolean).join('\u00a0· ');
}
/* the same for a row of a list that already says Online or Offline over it: one short line */
const upper1 = t => t.charAt(0).toUpperCase() + t.slice(1);
const rowTxt = f => f.st == 'off' ? upper1(lpTxt(f) || (f.seen ? 'seen ' + ago(max(0, Date.now() - f.seen)) : 'offline')) : f.st == 'on' ? upper1(lpTxt(f) || 'online') : presTxt(f);
const joinable = f => (f.st == 'lobby' || f.st == 'night' || f.st == 'res') && f.code && !(f.g && f.g.full) && !wasRemoved(f.code);
const RANKF = {night: 0, lobby: 0, res: 0, solo: 1, on: 2, off: 3};
/* friends: who is in a game, then who is on, then who is away; in each, whoever played last comes first */
const frLast = f => +f.lp || +f.seen || 0;
const frSorted = () => [...FR.fr].sort((a, b) => (RANKF[a.st] ?? 3) - (RANKF[b.st] ?? 3) || frLast(b) - frLast(a) || cleanName(a.name).localeCompare(cleanName(b.name)));

/* a friend changed: presence, name or mute. Cards: came online, went into a game (only for real changes). A game's
   card is one for the game, whoever of your friends are in it, and never the game you are in or just left (95d-hosts) */
function frUp(f) {
  gameTrack();   // a game just left counts as left before its news arrives
  const i = FR.fr.findIndex(x => x.id == f.id), old = i >= 0 ? FR.fr[i] : null;
  if (i >= 0) FR.fr[i] = {...old, ...f}; else FR.fr.push(f);
  const cur = FR.fr[i >= 0 ? i : FR.fr.length - 1];
  if (!('lp' in f)) cur.lp = undefined; if (!('seen' in f)) cur.seen = undefined;   // what they stopped showing is not kept from before
  if (!PLAYING.includes(cur.st)) cur.code = cur.g = undefined;   // out of the game: its code goes too (no stale Join)
  const back = frSeenIn(cur);
  if (old && hearOf(cur) == 'all' && Date.now() - FR.t0 > 4000) {
    const was = old.st, now = cur.st, nm = cleanName(cur.name) || 'A friend';
    const went = (now == 'lobby' || now == 'night') && (!PLAYING.includes(was) || old.code != cur.code) && !back;
    /* "is online" only after a real while away: a reload or a dropped link (back in seconds) is not news */
    const offAt = FR.offAt || (FR.offAt = {});
    if (was != 'off' && now == 'off') offAt[f.id] = Date.now();
    if (went && cur.code) frGameCard(cur.code, true, cur.id);
    else if (was == 'off' && now != 'off' && np('on') && Date.now() - (offAt[f.id] || 0) > 120e3) ncCard({id: 'on' + f.id, k: 'on', title: nm + ' is online', ttl: 5});
    if (cur.code && !went) frGameCard(cur.code, false);                     // the game's card keeps up (size, host)
    if (old.code && old.code != cur.code) frGameCard(old.code, false);       // and the one they left loses them
  }
  frChanged();
}
/* "invited you to Kestrel", "... to their game" (their own, with no name), "... to Dov's night" */
const invTxt = i => { const g = i.g || {}; return 'invited you to ' + (cleanTitle(g.name) || (hostsIt(g, i.fc) ? 'their game' : gameTitle(g))) };
/* the invites that still lead somewhere: ten minutes old at most, and whoever sent it is still in that game (not when they
   are only offline for a moment: a phone that went to sleep) */
const invLive = () => FR.inv.filter(i => { const f = frById(i.id); return Date.now() - i.at < 10 * 60e3 && (!f || f.st == 'off' || f.code == i.code) });
/* an invite into a friend's game */
function frInvIn(inv) {
  const f = frById(inv.id) || {name: inv.name};
  gameRemoved(inv.code, 1);   // the host who removed me asks me back in
  ncDrop('pl' + inv.code);   // "are in this game" says less than the invite into it
  FR.inv = [...FR.inv.filter(x => x.id != inv.id), {...inv, at: Date.now()}];
  if (f.mute || !np('inv')) { frChanged(); return }
  const nm = cleanName(inv.name) || 'A friend', g = inv.g || {};
  ncCard({id: 'inv' + inv.code, k: 'inv', title: nm + ' ' + invTxt(inv),
    text: [!cleanTitle(g.name) ? '' : hostsIt(g, inv.fc) ? 'Hosted by ' + nm : hostTxt(g), modeName(g), g.cap ? (g.n || 1) + ' of ' + g.cap : '', PHASE[g.ph] || PHASE.lobby].filter(Boolean).join(' · '),
    acts: [['Join', 'big', () => frJoin(inv.code, inv.name)], ['Not now', 'txt', () => { FR.inv = FR.inv.filter(x => x.code != inv.code); frChanged() }]], ttl: 14});
  sfxNote();
  frChanged();
}
function ncReq(r) {
  if (!np('req')) return;
  ncCard({id: 'req' + r.id, k: 'req', title: (cleanName(r.name) || 'Someone') + ' wants to be friends', text: r.fc ? 'Friend code ' + fmtFc(r.fc) : '',
    acts: [['Accept', 'big', () => frAnswer(r, true)], ['Decline', 'txt', () => frAnswer(r, false)]], ttl: 14});
  sfxNote();
}
/* a quiet knock for a card that wants an answer (the menus only; never over a night's sound) */
function sfxNote() { try { if (!quietNow() && G.phase == 'menu' && typeof accTestSound == 'function' && AU.ctx && AU.ctx.state == 'running') accTestSound() } catch (e) {} }
Net.on.fr = m => {
  if (m.from != 'server') return;
  const op = m.op;
  if (op == 'list' && !Array.isArray(m.fr)) return;   // the server could not say: what is known here stays
  if (op == 'list') { const prev = FR.fr; FR.fr = m.fr; frListed(prev); FR.rin = Array.isArray(m.rin) ? m.rin : []; FR.rout = Array.isArray(m.rout) ? m.rout : []; FR.blk = Array.isArray(m.blk) ? m.blk : []; for (const k in FR.pend) if (!FR.rout.some(r => r.fc == k)) delete FR.pend[k]; FR.got = 1; frChanged(); if (LINK.facc) linkRun(); return }
  if (op == 'up' && m.f) { frUp(m.f); return }
  /* the player directory, profiles, privacy and blocks (95b-profiles) */
  if (op == 'dir') { dirGot(m); return }
  if (op == 'prof') { profGot(m); return }
  if (op == 'pv') { if (m.ok && m.pv) { ME.pv = m.pv; if (PROF.p && PROF.want && PROF.want.me) PROF.p.pv = m.pv; profSync() } return }
  if (op == 'blk') { if (m.err) toast(m.err, 4); else if (m.ok) toast(m.v ? (cleanName(m.name) || 'They') + ' is blocked.' : 'Unblocked.'); return }
  if (op == 'gone') { FR.fr = FR.fr.filter(f => f.id != m.id); frChanged(); return }
  if (op == 'req' && m.r) { FR.rin = [...FR.rin.filter(r => r.id != m.r.id), m.r]; ncReq(m.r); frChanged(); return }
  if (op == 'yes' && m.f) {
    const t = (cleanName(m.f.name) || 'Someone') + ' accepted your friend request';
    if (!$('fr').hidden && PROF.view == 'friends') frMsg(t + '.', 'good'); else if (!$('fr').hidden) toast(t + '.', 4); else ncCard({id: 'yes' + m.f.id, k: 'yes', title: t, ttl: 6});   // the open panel says it itself
    pushAskSoon(m.f.name); return;
  }
  if (op == 'lo' || op == 'logive') { gftGot(m); return }   // loadouts from friends (95f)
  if (op == 'inv' && m.inv) { frInvIn(m.inv); return }
  /* a friend took their invite back */
  if (op == 'uninvd') { FR.inv = FR.inv.filter(x => !(x.id == m.id && x.code == m.code)); ncDrop('inv' + m.code); frChanged(); return }
  if (op == 'invall' || op == 'uninvall') { invAllGot(m); return }
  if (op == 'uninv') { if (m.err) toast(m.err, 4); return }
  if (op == 'inv') {
    if (m.err) { delete FR.invTo[m.id]; toast(m.err, 4); frChanged(); return }   // (not sent: the row and the box for all friends say so)
    if (FR.invNo) FR.invNo.ids = FR.invNo.ids.filter(id => id != m.id);
    toast('Invite sent to ' + (cleanName(m.name) || 'your friend') + (m.on ? '' : '. They are offline: they get a notification if they turned them on.'), m.on ? 3 : 5); return;
  }
  if (op == 'add') {
    const away = $('fr').hidden || PROF.view != 'friends';   // the Friends view says it in its own line
    if (m.err) { for (const k in FR.pend) delete FR.pend[k]; frMsg(m.err, 'bad'); if (away) toast(m.err, 4) }
    else { const t = 'Friend request sent to ' + (cleanName(m.name) || 'them') + '.'; frMsg(t, 'good'); if (away) toast(t) }
    frChanged(); return;
  }
  if (op == 'ok') { if (m.ok) { const t = 'You and ' + (cleanName(m.name) || 'them') + ' are friends now.'; frMsg(t, 'good'); toast(t); pushAskSoon(m.name) } else if (m.err) toast(m.err, 4); frChanged(); return }
  if (op == 'vapid') { if (PUSH.wait) { PUSH.wait(m.key || ''); PUSH.wait = null } return }
  if (op == 'sub' || op == 'unsub') { if (m.err) PUSH.msg = m.err; accRedraw(); return }
  if (op == 'test') { toast(m.ok ? 'Sent. It should show in a moment.' : m.err || 'No device of yours could be reached.', 4); return }
};

/* ---------- notification cards ----------
   A card says what happened and offers the answer (Accept, Join), then gets out of the way: actionable cards stay
   14 s, the rest 5 to 10 s, and the time stops while the pointer is on the card (a thin line shows what is left).
   Whatever a card offered stays in the Friends panel, counted on the Friends buttons. In the menus 95e-notices finds the
   place for them (the results: top left, over the logo); during a night at the top right. A phone shows one at a time
   (the next waits its turn). Nothing shows while the Friends panel is open (it already lists it). Nothing comes up during a night: it waits for the pause screen or the night's end (NC.later). */
const NC = {list: [], later: []};
const ncBusy = () => playing() && !paused;
const ncPassive = () => playing() && !paused && !TOUCH;
const NC_ICON = {inv: 'mail', req: 'addp', play: 'tree', yes: 'check', gft: 'shirt'};
function ncCard(o) {
  const box = $('nc'); if (!box) return;
  if (!$('fr').hidden && o.k != 'ask') return;   // the panel shows it already
  /* nothing pops up while you play (owner msg 135). Who came online or began to play is old news later; an invite, a
     request or a message waits for the pause screen or the end of the night */
  if (ncBusy()) { NC.later = NC.later.filter(x => x.id != o.id); if (o.k != 'on' && o.k != 'play') { NC.later.push({...o, at: Date.now()}); if (NC.later.length > 3) NC.later.shift() } return }
  ncDrop(o.id);
  const c = el('div', 'ncard k-' + (o.k || 'x')); c.dataset.id = o.id;
  const n = {id: o.id, k: o.k, o, el: c, pas: null, ttl: (o.ttl || 8) * 1000, left: (o.ttl || 8) * 1000, hold: false};
  ncFill(n);
  /* the time left, as a line that runs out (ncTick); it stops while the pointer is on the card */
  n.bar = el('i', 'ncp'); c.append(n.bar);
  c.onpointerenter = () => { n.hold = true }; c.onpointerleave = () => { n.hold = false };
  box.prepend(c);
  NC.list.unshift(n);
  while (NC.list.length > 3) ncDrop(NC.list[NC.list.length - 1].id);
  ncPlace();
}
/* a card's words and buttons (built again when the pointer is freed or locked) */
function ncFill(n) {
  const o = n.o, c = n.el, pas = ncPassive(), acts = o.acts && o.acts.length;
  n.pas = pas;
  c.querySelectorAll(':scope>:not(.ncp)').forEach(e => e.remove());
  c.setAttribute('role', acts && !pas ? 'alertdialog' : 'status');
  const ic = el('i', 'nci'); ic.innerHTML = svg(NC_ICON[o.k] || 'friends');
  const tx = el('div', 'nct'); tx.append(el('b', null, o.title)); if (o.text) tx.append(el('span', null, o.text));
  const parts = [ic, tx];
  if (acts && !pas) {
    const r = el('div', 'nca');
    for (const [t, cls, fn] of o.acts) { const b = el('button', cls == 'big' ? 'sm go' : 'txt', t); b.onclick = () => { ncDrop(o.id); fn && fn() }; r.append(b) }
    parts.push(r);
  } else if (acts) tx.append(el('small', null, DEV == 'pad' ? 'To answer: menu, then Friends.' : 'To answer: Esc, then Friends.'));
  const x = el('button', 'ncx'); x.setAttribute('aria-label', 'Dismiss'); x.innerHTML = svg('x'); x.onclick = () => { ncDrop(o.id); o.no && o.no() };
  parts.push(x);
  c.prepend(...parts);
  c.classList.toggle('act', !!(acts && !pas));
}
function ncDrop(id) { NC.later = NC.later.filter(x => x.id != id); const i = NC.list.findIndex(n => n.id == id); if (i < 0) return; const n = NC.list[i]; NC.list.splice(i, 1); n.el.classList.add('out'); setTimeout(() => n.el.remove(), 200) }
/* where the cards sit (a night or the menus), and their buttons once the pointer is free */
function ncPlace() {
  const b = $('nc'); if (!b) return;
  const night = playing() && !paused;
  b.classList.toggle('night', night);
  b.classList.toggle('left', !night && !$('end').hidden);   // the results: over the logo, clear of the list
}
/* every quarter second: the cards' time runs (only while a card is on screen: one waiting its turn keeps its time,
   and not while the pointer is on it or a button in it has focus) */
function ncTick() {
  const now = performance.now(), dt = min(1000, now - (ncTick.t || now)); ncTick.t = now;
  if (NC.later.length && !ncBusy()) { const L = NC.later; NC.later = []; for (const o of L) if (o.k != 'inv' || Date.now() - o.at < 9e5) ncCard(o) }
  /* a card still up when the night goes on would lie over the buttons of a touch screen: it waits again (322) */
  if (TOUCH && ncBusy()) for (const n of [...NC.list]) { ncDrop(n.id); ncCard(n.o) }
  if (!NC.list.length) return;
  ncPlace();
  for (const n of [...NC.list]) {
    if (n.pas != ncPassive()) ncFill(n);
    if (!n.el.getClientRects().length || n.hold || n.el.contains(document.activeElement)) continue;
    n.left -= dt; n.bar.style.transform = 'scaleX(' + max(0, n.left / n.ttl).toFixed(3) + ')';
    if (n.left <= 0) ncDrop(n.id);
  }
}
setInterval(ncTick, 250);

/* ---------- the Friends panel ---------- */
function frOpen(v) {
  audioInit && audioInit();
  if ($('fr').hidden) { FR.msg = ''; FR.msgK = '' }
  if (v != 'prof') PROF.ret = null;
  $('fr').hidden = false; frView(typeof v == 'string' ? v : 'friends'); frMeAv(); freePtr && freePtr();
  for (const n of [...NC.list]) if (n.k != 'ask') ncDrop(n.id);   // the panel lists what they said
  if (Net.kind == 'online' && ACCT.ready) Net.send('fr', {op: 'list'});
  if (DEV != 'touch' && v != 'prof') setTimeout(() => { const b = $('fr').querySelector('.frl button,#frCode'); b && b.focus({preventScroll: true}) }, 30);
}
/* Back: a profile opened from a list goes back to that list; otherwise the panel closes. quiet: close for good */
function frClose(quiet) {
  if ($('fr').hidden) return;
  if (!quiet && PROF.view == 'prof' && PROF.ret) {
    const r = PROF.ret, id = PROF.want && PROF.want.id; PROF.ret = null; frView(r);
    if (DEV != 'touch') setTimeout(() => { const b = id && $('fr').querySelector('[data-id="' + id + '"] button,[data-pid="' + id + '"]') || $('frTabs').querySelector('[aria-selected=true]'); b && b.focus({preventScroll: true}) }, 30);
    return;
  }
  $('fr').hidden = true; stageStop(); PROF.edit = false;
  const c = PROF.chat; PROF.chat = null; if (c && !quiet && typeof chpShow == 'function') { chpShow(c[0], c[1]); return }   // (a profile opened from the chat: 95b)
  if (!quiet && DEV != 'touch') { const b = !$('pause').hidden ? $('bFrP') : !$('lobby').hidden ? $($('bInv').hidden ? 'bInvS' : 'bInv') : !$('menu').hidden ? $('bFr') : null; b && !b.hidden && b.focus({preventScroll: true}) }
}
function frMsg(t, k) { FR.msg = t; FR.msgK = k || ''; const m = $('frMsg'); if (m) { m.textContent = t; m.className = 'frmsg ' + (k || '') } }
/* one person: a dot for where they are (green: here, ember: in a game), the name, a line under it, and what you can do */
/* who: someone with an id or a friend code: their look shows next to the name, and the name opens their profile */
function frRow(name, line, dot, acts, cls, who) {
  const r = el('div', 'frr' + (cls ? ' ' + cls : '') + (who ? ' pr' : '')); acts = acts.filter(Boolean);
  const d = el('i', 'dot ' + (dot || 'off'));
  const t = el(who ? 'button' : 'div', 'frt'); t.append(who ? frName(el('b', null, name), who.fc) : el('b', null, name)); if (line) t.append(el('span', null, line));
  if (who) {
    const av = portEl(who.ap, {w: 38, h: 38, frame: 'bust'}, 'av'); av.append(d);
    const w = el('div', 'frtw'); w.append(...t.childNodes); t.append(av, w);
    t.setAttribute('aria-label', name + (frRel(who.fc) == 'friend' ? ', your friend' : '') + (line ? ', ' + line : '') + '. Open their profile.');
    if (who.id) t.dataset.pid = who.id;
    t.onclick = () => profOpen(who);
    r.append(t);
  } else r.append(d, t);
  const a = el('div', 'fra'); a.append(...acts); if (who && !acts.length) a.append(goSign());
  r.append(a); return r;
}
/* the sign of a row that opens somebody's profile and has nothing else to press */
const goSign = () => { const i = el('i', 'gosign'); i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'; return i };
const frBtn = (t, cls, fn, ic, aria) => { const b = el('button', cls); if (ic) { b.innerHTML = svg(ic); b.append(el('span', null, t)) } else b.textContent = t; if (aria) b.setAttribute('aria-label', aria); b.onclick = fn; return b };
const sec = (t, n) => { const h = el('h3', 'frh', t); if (n != null) h.append(el('small', null, String(n))); return h };
function frDraw() {
  const L = $('frL'), R = $('frR'); if (!L || PROF.view != 'friends') return;
  const on = Net.kind == 'online' && ACCT.ready;
  $('frMy').textContent = ME.fc ? fmtFc(ME.fc) : '------'; $('bFrShare').disabled = !ME.fc;
  /* keep focus on the same control through a redraw */
  const fid = document.activeElement && $('fr').contains(document.activeElement) && document.activeElement.dataset.k, ls = L.scrollTop;
  L.textContent = '';
  /* the AI people of this game (95c): their profiles last only for the game, and work offline too */
  const AI = typeof aiPeople == 'function' ? aiPeople() : [];
  /* while you watch the others (dead), the one you are watching comes first and says so */
  const watching = G.me && !alive(G.me) && G.phase == 'play' ? CAMV.who : null;
  if (watching != null) AI.sort((x, y) => (y.ai == watching) - (x.ai == watching));
  const aiRows = () => { for (const a of AI) L.append(frRow(a.name, (a.ai == watching ? 'Watching · ' : '') + (a.mon ? 'AI monster · this game only' : 'AI player · this game only'), 'ai', [el('span', 'frtag ai', 'AI')], 'ai', a)) };
  if (!on) {
    if (AI.length) { L.append(sec('In this game', AI.length)); aiRows() }
    L.append(el('div', 'frempty', Net.kind == 'online' ? 'Signing in...' : Net.kind == 'tabs' ? 'Friends need the game server, and there is none here.' : 'You are offline. Friends come back when the game reaches its server.'));
  } else {
    const code = myGameCode();
    /* invites to answer */
    const inv = invLive();
    if (inv.length) {
      L.append(sec('Invites'));
      for (const i of inv) { const g = i.g || {}; L.append(frRow(cleanName(i.name) || 'A friend', [upper1(invTxt(i)), !cleanTitle(g.name) || hostsIt(g, i.fc) ? '' : hostTxt(g), PRES[g.ph == 'night' ? 'night' : g.ph == 'res' ? 'res' : 'lobby'].replace(/ /g, '\u00a0')].filter(Boolean).join('\u00a0· '), '',
        [code == i.code ? el('span', 'frtag ok', 'You are in') : frBtn('Join', 'sm go', () => frJoin(i.code, i.name)), frBtn('', 'ic1', () => { FR.inv = FR.inv.filter(x => x !== i); frChanged() }, 'x', 'Dismiss')], '', {id: i.id, fc: i.fc, name: i.name, ap: (frById(i.id) || {}).ap})) }
    }
    if (FR.rin.length) {
      L.append(sec('Friend requests', FR.rin.length));
      for (const r of FR.rin) L.append(frRow(cleanName(r.name) || 'Someone', 'Wants to be friends', '', [frBtn('Accept', 'sm go', () => frAnswer(r, true)), frBtn('Decline', 'sm', () => frAnswer(r, false))], 'rq', r));
    }
    /* the people in this game */
    const P = inGamePeople(), here = new Set(P.map(p => p.fc).filter(Boolean));
    if (P.length || AI.length) {
      L.append(sec('In this game', P.length + AI.length));
      /* someone disconnected (or who left) is still themselves: their name, their profile, a quiet note (94c-leave) */
      for (const p of P) L.append(frRow(cleanName(p.name) || 'Someone', typeof lvTag == 'function' ? lvTag(p) : p.host ? 'Hosting' : '', p.away ? 'away' : '', [typeof lvKick == 'function' ? lvKick(p) : null], p.away ? 'away' : '', p.fc ? {name: p.name, fc: p.fc, ap: p.ap} : null));
      aiRows();
    }
    /* friends who are in this game are listed above, once */
    const all = frSorted(), F = all.filter(f => !here.has(f.fc) && !(code && f.code == code));
    if (!F.length && here.size) L.append(sec('Other friends'));
    if (!F.length && all.length) L.append(el('div', 'frempty', 'All your friends are in this game.'));
    if (!all.length) {
      /* nobody yet: the two ways to get somebody */
      const e = el('div', 'frnone'), b = el('div', 'row'); e.append(el('b', null, 'No friends yet'), el('p', null, 'Find the people you play with, or send your friend code to somebody you know.'));
      const f = frBtn('Find players', 'sm go', () => $('frTD').click()), s = frBtn('Share your code', 'sm', () => frShareMine()); f.dataset.k = 'nfind'; s.dataset.k = 'nshare'; s.disabled = !ME.fc; b.append(f, s); e.append(b); L.append(e);
    }
    /* two groups, and in each whoever played last comes first (frSorted) */
    const nOn = F.filter(f => f.st != 'off').length; let grp = '';
    for (const f of F) {
      const g = f.st == 'off' ? 'Offline' : 'Online'; if (g != grp) { grp = g; L.append(sec(g, g == 'Online' ? nOn : F.length - nOn)) }
      /* one thing to press: bring them into my game, else go into theirs, else write to them. The rest is behind the dots */
      const acts = [], u = frCanMsg() && DM.unread[f.id] || 0, nm = cleanName(f.name);
      if (code) { const sent = invOut(f, code), b = sent ? frBtn('Cancel invite', 'sm', () => frUninvite(f), null, 'Take back the invite to ' + nm) : frBtn('Invite', 'sm go', () => frInvite(f), null, 'Invite ' + nm); b.dataset.k = (sent ? 'u' : 'i') + f.id; acts.push(b) }
      else if (joinable(f) && !inv.some(i => i.id == f.id && i.code == f.code)) { const b = frBtn(justLeft(f.code) ? 'Go back in' : 'Join', 'sm go', () => frJoin(f.code, f.name)); b.dataset.k = 'j' + f.id; acts.push(b) }
      if (frCanMsg() && (u || !acts.length)) {
        const mb = frBtn('Message', 'sm ico frmb' + (u ? ' unread' : '') + (acts.length ? ' icn' : ''), () => chpShow('dm', f.id), 'msg', 'Message ' + nm + (u ? ', ' + u + ' unread' : '')); if (u) mb.append(el('i', 'badge', String(u))); mb.dataset.k = 'c' + f.id; acts.push(mb);
      }
      const mo = frBtn('', 'ic1', () => frMore(f), 'more', 'More for ' + nm); mo.dataset.k = 'm' + f.id; acts.push(mo);
      const row = frRow(nm || 'No name', rowTxt(f), f.st, acts, f.st == 'off' ? 'off' : '', f);
      if (hearOf(f) != 'all') { const i = el('i', 'frmute'), t = f.mute ? 'Muted' : 'Only invites'; i.innerHTML = svg(f.mute ? 'bell0' : 'mail'); i.title = t; i.setAttribute('role', 'img'); i.setAttribute('aria-label', t); row.querySelector('.frt b').append(i) }
      L.append(row);
    }
  }
  L.scrollTop = ls;
  /* the right side: add by code, sent requests, recent players */
  R.querySelectorAll('.frdyn').forEach(e => e.remove());
  $('frCode').disabled = $('bFrAdd').disabled = !on;
  $('frMsg').textContent = FR.msg || ''; $('frMsg').className = 'frmsg ' + (FR.msgK || '');
  if (on && FR.rout.length) {
    const w = el('div', 'frdyn'); w.append(sec('Requests you sent', FR.rout.length));
    for (const r of FR.rout) w.append(frRow(cleanName(r.name) || 'Someone', 'Waiting for an answer', '', [], '', r));
    R.append(w);
  }
  const here = new Set(inGamePeople().map(p => p.fc));   // the people in this game are listed on the left already
  const rec = recentList().filter(r => frRel(r.fc) != 'friend' && !here.has(r.fc)).slice(0, 12);
  if (on && rec.length) {
    const w = el('div', 'frdyn'); w.append(sec('Played with recently'));
    for (const r of rec) w.append(frRow(cleanName(r.name) || 'Someone', upper1(ago(Date.now() - r.at)), '', [], '', {fc: r.fc, name: r.name, ap: r.ap}));
    R.append(w);
  }
  if (fid) { const b = $('fr').querySelector('[data-k="' + fid + '"]'); b && b.focus({preventScroll: true}) }
}
const frCanMsg = () => typeof chpShow == 'function' && !ageMinor() && !chatMon();
/* everything you can do with a friend (the three dots) */
function frMore(f) {
  const nm = cleanName(f.name) || 'this friend', code = myGameCode();
  dlgActs(nm, presTxt(f), [
    ['user', 'Open profile', () => profOpen(f)],
    joinable(f) && ['door', justLeft(f.code) ? 'Go back into their game' : 'Join their game', () => frJoin(f.code, f.name)],
    code && !invOut(f, code) && ['mail', 'Invite to your game', () => frInvite(f)],
    frCanMsg() && ['msg', 'Message', () => chpShow('dm', f.id)],
    [f.mute ? 'bell0' : 'bell', 'What you hear about them', () => hearAsk(f)],
    ['x', 'Remove friend', () => frRemove(f), 'bad']]);
}
function frRemove(f) {
  dlgOpen({title: 'Remove ' + (cleanName(f.name) || 'this friend') + '?', text: 'You stop seeing each other online. You can add each other again any time.', buttons: [['Keep', 'txt'], ['Remove', 'big', () => { Net.send('fr', {op: 'rm', id: f.id}); FR.fr = FR.fr.filter(x => x.id != f.id); frChanged() }]], cls: 'ask', focus: 0});
}
/* who is in the game I am in, with their friend codes (the host passes them on in 'lob') */
function inGamePeople() {
  if (!LB.code || LB.solo || !(LB.host || LB.in)) return [];
  const L = LB.players.filter(p => p.id != Net.id).map((p, i) => ({sid: p.id, name: p.name, fc: p.fc, ap: p.ap, host: LB.host ? false : p.id == LB.hostId || i == 0 && !LB.hostId}));
  /* in a night: who is disconnected, and who left (still themselves, 94c-leave) */
  return typeof lvPeople == 'function' ? lvPeople(L) : L;
}
$('bFr').onclick = () => frOpen();
$('bFrX').onclick = () => frClose();
$('bFrShare').onclick = () => frShareMine();
$('bFrAdd').onclick = () => {
  const c = $('frCode').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.length != 6) { frMsg('A friend code has six letters and numbers.', 'bad'); return }
  if (c == ME.fc) { frMsg('That is your own friend code.', 'bad'); return }
  frMsg('Sending...', ''); frAddFc(c); $('frCode').value = '';
};
$('frCode').oninput = () => { const i = $('frCode'), v = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); i.value = v.length > 3 ? v.slice(0, 3) + '-' + v.slice(3) : v };
$('frCode').onkeydown = e => { if (e.key == 'Enter') $('bFrAdd').click() };
/* Esc: steps back like Back, but first leaves what you are typing (a name being changed, a search) */
addEventListener('keydown', e => {
  if (e.code != 'Escape' || $('fr').hidden || DLG.on || !$('chP').hidden) return;   // (the chat over it steps back first)
  e.preventDefault(); e.stopImmediatePropagation();
  const t = e.target;
  if (PROF.edit && t && t.closest && t.closest('.pfne')) { PROF.edit = false; profDraw(); const b = $('frV3').querySelector('[data-k=name]'); b && b.focus({preventScroll: true}); return }
  if (t && t.id == 'frQ' && t.value) { $('frQX').click(); return }
  if (PROF.edit) { PROF.edit = false; profDraw() }   // never leave the panel to reopen half way through a rename
  frClose();
}, true);

/* the badge on the menu's Friends button: requests and invites waiting; and how many friends are on */
function frChanged() {
  const n = FR.rin.length + invLive().length, on = FR.fr.filter(f => f.st != 'off').length;
  const b = $('frBadge'); b.textContent = n; b.hidden = !n;
  $('frOn').textContent = on ? on + ' online' : ''; $('frOn').hidden = !on;
  const pb = $('frBadgeP'); if (pb) { pb.textContent = n; pb.hidden = !n }
  const tb = $('frBadgeT'); if (tb) { tb.textContent = n; tb.hidden = !n }
  if (!$('fr').hidden) { frDraw(); dirDraw(); profSync() }
  if (!$('lobby').hidden && typeof lobbyUI == 'function') lobbyUI();
  if (FR.res && !$('end').hidden) frResSync();
}

/* ---------- people played with ---------- */
const recentList = () => store.get('recent', []).filter(r => r && /^[A-Z0-9]{6}$/.test(r.fc));
function recentNote() {
  if (!LB.code || LB.solo || !(LB.host || LB.in)) return;
  const L = recentList(), now = Date.now(); let ch = 0;
  for (const p of LB.players) {
    if (!p.fc || p.fc == ME.fc || p.id == Net.id) continue;
    const i = L.findIndex(r => r.fc == p.fc);
    const ap = p.ap ? cleanAp(p.ap) : undefined;   // their look, for the portrait
    if (i >= 0) { if (now - L[i].at > 60e3 || L[i].name != p.name) { L[i] = {fc: p.fc, name: p.name, ap, at: now}; ch = 1 } }
    else { L.push({fc: p.fc, name: p.name, ap, at: now}); ch = 1 }
  }
  if (ch) store.set('recent', L.sort((a, b) => b.at - a.at).slice(0, 30));
}
setInterval(recentNote, 5000);

/* ---------- the results: the profile of each person you played with ---------- */
function frResults(R, hist) {
  FR.res = null;
  if (hist || !G.setup || !R) return;
  const own = id => { const d = G.setup.ents.find(d => d.id == id); return d && d.own }, rows = $('tbl').querySelectorAll(':scope>.rw');
  const online = !G.setup.solo && Net.kind == 'online' && ACCT.ready, AI = typeof aiPeople == 'function' ? aiPeople() : [];
  FR.res = [];
  [...R.P, ...R.M].forEach((p, i) => {
    const row = rows[i]; if (!row) return;
    /* the row stays one button (it shows that person); the buttons sit on it, at the right of its last line */
    const wrap = () => { const w = el('div', 'rwf'); row.replaceWith(w); w.append(row); return w };
    const a = AI.find(x => x.ai == p.id);
    if (a) { FR.res.push({w: wrap(), ai: a}); return }   // an AI: its profile, for this game only (95c)
    if (!online) return;
    /* someone who left: still themselves, from the night's own record of them (94c-leave) */
    const o = own(p.id), q = o && LB.players.find(x => x.id == o) || (typeof lvPast == 'function' ? lvPast(p.id) : null);
    if (!q || !q.fc || q.fc == ME.fc) return;
    FR.res.push({w: wrap(), fc: q.fc, name: q.name, ap: q.ap});
  });
  frResSync();
}
/* what each row offers, as things change */
function frResSync() {
  for (const r of FR.res || []) {
    /* their profile (adding them is in there); a friend's name is gold */
    r.w.querySelector(':scope>.rwfa')?.remove();
    const box = el('div', 'rwfa');
    if (r.ai) {
      /* an AI: marked as one, and its profile (no friend button) */
      const pb = el('button', 'rwp'); pb.append(el('i', 'aibadge', 'AI'), el('span', null, 'Profile')); pb.onclick = e => { e.stopPropagation(); profOpen(r.ai) };
      pb.setAttribute('aria-label', 'Profile of ' + r.ai.name + ', an AI ' + (r.ai.mon ? 'monster' : 'player'));
      box.append(pb);
    } else {
      const pb = frBtn('Profile', 'rwp', e => { e.stopPropagation(); profOpen({fc: r.fc, name: r.name, ap: r.ap}) }, 'user', 'Profile of ' + (cleanName(r.name) || 'this player'));
      box.append(pb); frName(r.w.querySelector('.ra b'), r.fc);
    }
    r.w.append(box); r.w.classList.add('has'); r.w.classList.toggle('ai', !!r.ai);
  }
}

/* ---------- push notifications (Settings, Notifications) ---------- */
const PUSH = {wait: null, msg: ''};
const pushCan = () => typeof Notification != 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && window.isSecureContext && /^https?:$/.test(location.protocol);
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform == 'MacIntel' && navigator.maxTouchPoints > 1;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)) };
function vapidKey() { return new Promise(r => { if (Net.kind != 'online') return r(''); PUSH.wait = r; Net.send('fr', {op: 'vapid'}); setTimeout(() => { if (PUSH.wait == r) { PUSH.wait = null; r('') } }, 6000) }) }
/* turn push on for this device: ask the browser (only now), then hand the subscription to the account */
async function pushOn(quiet) {
  PUSH.msg = '';
  if (!pushCan()) { PUSH.msg = isIOS() && !standalone() ? 'On iPhone and iPad, add Grimwood.Party to your Home Screen first (Share, then Add to Home Screen), and turn this on there.' : 'This browser cannot show notifications from the game.'; return false }
  try {
    let perm = Notification.permission;
    if (perm == 'default' && !quiet) perm = await Notification.requestPermission();
    if (perm != 'granted') { PUSH.msg = perm == 'denied' ? 'Notifications are blocked for this site. Allow them in your browser\'s site settings, then try again.' : 'Notifications were not allowed.'; return false }
    const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    const key = await vapidKey(); if (!key) { PUSH.msg = 'The game server cannot send notifications right now.'; return false }
    let sub = await reg.pushManager.getSubscription();
    const same = sub && sub.options && sub.options.applicationServerKey && b64uStr(sub.options.applicationServerKey) == key;
    if (sub && !same) { try { await sub.unsubscribe() } catch (e) {} sub = null }
    if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64u(key)});
    Net.send('fr', {op: 'sub', sub: sub.toJSON()});
    store.set('push', 1); return true;
  } catch (e) {
    /* the browser's own words are for developers: say what the player can do */
    const m = String(e && e.message || e); console.warn('push:', m);
    PUSH.msg = /permission|denied|not ?allowed/i.test(m) ? 'This browser did not let the game turn notifications on. Check that notifications are allowed for this site, and that this is not a private window.'
      : /network|fetch|timeout|abort/i.test(m) ? 'The browser\'s notification service could not be reached. Check the connection and try again.'
      : 'This browser could not turn notifications on. Try again later, or in another browser.';
    return false;
  }
}
const b64uStr = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function pushOff() {
  store.set('push', 0);
  try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); if (sub) { Net.send('fr', {op: 'unsub', sub: {endpoint: sub.endpoint}}); await sub.unsubscribe() } } catch (e) {}
}
/* switching accounts: this device's notifications go with it (off for the old account, on for the new) */
async function pushMove(on) {
  if (!store.get('push', 0) || !pushCan()) return;
  try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); if (!sub) return; Net.send('fr', on ? {op: 'sub', sub: sub.toJSON()} : {op: 'unsub', sub: {endpoint: sub.endpoint}}) } catch (e) {}
}
/* the moment to ask: just after making a friend, once, and only if this device can show notifications */
function pushAskSoon(name) {
  if (store.get('push', 0) || store.get('npAsk', 0) || !pushCan() || Notification.permission == 'denied') return;
  store.set('npAsk', 1);
  setTimeout(() => ncCard({id: 'ask', k: 'friends', title: 'Know when ' + (cleanName(name) || 'friends') + ' invites you?', text: 'Get a notification even when the game is closed.', acts: [['Turn on', 'big', async () => { const ok = await pushOn(); toast(ok ? 'Notifications are on. Change them in Settings, Notifications.' : PUSH.msg, ok ? 4 : 6) }], ['Not now', 'txt']], ttl: 16}), 1500);
}

/* ---------- Settings: Notifications ---------- */
function drawNotify(p) {
  const can = pushCan(), on = !!store.get('push', 0) && can && typeof Notification != 'undefined' && Notification.permission == 'granted';
  const sv = (k, v) => { S.np = {...NP0, ...(S.np || {}), [k]: v ? 1 : 0}; saveAll(); npSay() };
  p.append(setHead('When the game is closed'));
  const t = togCtl('Notifications on this device', on, async v => { if (v) { const ok = await pushOn(); if (ok) toast('Notifications are on.') } else { await pushOff(); toast('Notifications are off on this device.') } drawSet() },
    ['What you choose below reaches this phone or computer even with the game closed.', 'Nothing reaches this phone or computer while the game is closed.']);
  if (!can && !isIOS()) t.disabled = true;
  p.append(t);
  if (PUSH.msg || !can) p.append(setNote(PUSH.msg || (isIOS() && !standalone() ? 'On iPhone and iPad, add Grimwood.Party to your Home Screen first (Share, then Add to Home Screen), and turn this on there.' : 'This browser cannot show notifications from the game.')));
  if (on) p.append(btnCtl('Test it', 'Send one', () => Net.send('fr', {op: 'test'}), 'A notification to every device of yours that has them on.', svg('bell')));
  /* these choices count in the game too (the cards), so they stay lit; the heading says where they arrive */
  p.append(setHead(on ? 'Tell me when (in the game and as notifications)' : 'Tell me when (in the game)'),
    togCtl('A friend invites me', np('inv'), v => sv('inv', v), ['You are told, and Join takes you straight into their game.', 'You are not told.']),
    togCtl('Someone wants to be friends', np('req'), v => sv('req', v), ['You are told, and accept or decline in one tap.', 'You are not told.']),
    togCtl('A friend starts playing', np('play'), v => sv('play', v), ['You are told when a friend opens a lobby or goes into the woods. As a notification at most once every half hour for each friend.', 'You are not told.']),
    togCtl('A friend comes online', np('on'), v => sv('on', v), ['You are told when a friend opens the game after a while away. As a notification at most once every three hours for each friend.', 'You are not told.']),
    setNote((on ? '' : 'While notifications are off on this device, these show only while the game is open. ')+ 'What you hear about one friend is below.'));
  drawQuiet(p); drawHears(p);
}

/* ---------- links: ?friend=CODE, ?signin=CODE, ?fr (the Friends panel), ?facc=ID (accept a request) ----------
   They wait until the game has loaded and is signed in. A notification tapped while the game is open sends the
   same thing through the service worker. */
const LINK = (() => { try { const q = new URLSearchParams(location.search), o = {}; for (const k of ['friend', 'signin', 'fr', 'facc']) if (q.has(k)) o[k] = q.get(k) || '1'; return o } catch (e) { return {} } })();
function linkClean() { try { const u = new URL(location.href); for (const k of ['friend', 'signin', 'fr', 'facc']) u.searchParams.delete(k); history.replaceState(history.state, '', u.pathname + u.search + u.hash) } catch (e) {} }
if (Object.keys(LINK).length) linkClean();
function linkRun() {
  if (!Object.keys(LINK).length || !ACCT.ready || !$('load').hidden || !$('warn').hidden || DLG.on) return;
  /* Accept from a notification: the request is in the friends list, which comes a moment after signing in */
  if (LINK.facc && !FR.got && Date.now() - FR.t0 < 15e3) return;
  const o = {...LINK}; for (const k in LINK) delete LINK[k];
  const fc = String(o.friend || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (fc.length == 6) { if (fc == ME.fc) toast('That is your own friend link. Send it to a friend.', 4); else acct('look', {fc}) }
  const sc = String(o.signin || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (sc.length == 8) dlgOpen({title: 'Sign in on this device?', text: 'This link signs this device in to the account from your other device: its friends, name and person. Screen, sound and controls stay this device\'s own. The account this device has now stays here, and you can switch back.', buttons: [['Not now', 'txt'], ['Sign in', 'big', () => { signinAsk.prev = curAcc(); pushMove(false); signinAsk.msg = null; acct('signin', {sc}) }]], cls: 'ask', focus: 1});
  if (o.facc) { const r = FR.rin.find(r => r.id == o.facc); if (r) frAnswer(r, true); else frOpen() }
  else if (o.fr) frOpen();
}
/* ?friend=: who it is, then ask */
function frLinkLook(m) {
  if (m.err) { toast(m.err, 4); return }
  const rel = frRel(m.fc), nm = cleanName(m.name) || 'this player';
  if (rel == 'friend') { toast(nm + ' is already your friend.'); return }
  /* someone new without a name yet: ask for one here, so the request says who it is from */
  let body = null, i = null;
  if (!ME.name) { body = el('div', 'shbox nmbox'); i = el('input'); i.type = 'text'; i.maxLength = NAME_MAX; i.placeholder = 'Your name'; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'Your name'); body.append(i) }
  dlgOpen({title: 'Add ' + nm + ' as a friend?', text: 'Friend code ' + fmtFc(m.fc) + '. You will see when you are both online and can invite each other.' + (i ? ' First, what should ' + nm + ' call you?' : ''), body,
    buttons: [['Not now', 'txt'], [rel == 'asked' ? 'Accept' : 'Send request', 'big', () => {
      if (i) { const n = limitText(i.value, NAME_MAX); if (!n) { i.focus(); i.placeholder = 'Type your name first'; return false } ME.name = n; saveAll(); acct('save', {name: n, ap: outAp(ME.ap), set: S, at: ME.at}); if (typeof menuSync == 'function') menuSync() }
      frAddFc(m.fc, m.name);
    }]], cls: 'ask', focus: i || 1});
}
setInterval(linkRun, 700);
/* a notification tapped while the game is open: the service worker passes its link on */
try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', e => {
  const d = e.data; if (!d || d.gw != 'open' || typeof d.q != 'string') return;
  const q = new URLSearchParams(d.q);
  if (q.get('join') && /^[A-Za-z0-9]{4}$/.test(q.get('join'))) { frJoin(q.get('join').toUpperCase(), q.get('n') || 'your friend'); return }
  for (const k of ['friend', 'signin', 'fr', 'facc']) if (q.has(k)) LINK[k] = q.get(k) || '1';
  linkRun();
}) } catch (e) {}

/* ---------- totals that follow the account ---------- */
/* Every night counts, even one played offline or before signing in: it waits on this device (store 'statq') and
   goes to the account once the game reaches its server. The server takes one night a minute, so a backlog goes
   out one at a time. A night leaves the queue only when the server has it; d.id says which night it is, and the server
   counts a night once for each account, however often it hears of it (sent again, another tab, the host's word: 94c lvCred). */
function acctStat(R) {
  if (!R) return;
  const p = R.P.find(p => p.id == R.me), m = R.M.find(p => p.id == R.me);
  if (!p && !m) return;
  const q = p || m, map = R.opt && R.opt.map;
  const d = {n: 1, s: lived(p) && R.M.length ? 1 : 0 /* (nothing to survive without a monster) */, k: m ? m.k || 0 : 0, m: m ? 1 : 0, t: +R.t || 0, w: q.wl || 0, x: p ? p.sh || 0 : 0, mp: map != null ? +map : 1, v: nightWin(R, R.me), mo: R.md && R.md.m || undefined /* who won, and the mode: 79-levels */, ...nightRole(R, R.me, G.setup && G.setup.wake), id: G.setup && G.setup.mid || 'q' + rid(20)};
  const Q = store.get('statq', []).filter(x => x && x.d); Q.push({d, id: ME.id || null, at: Date.now()});
  store.set('statq', Q.slice(-30));
  statFlush();
}
function statFlush() {
  if (!ACCT.ready || !ME.tok || Net.kind != 'online') return;
  if (Date.now() - (statFlush.last || 0) < 55e3) return;
  const Q = store.get('statq', []).filter(x => x && x.d), x = Q.find(x => !x.id || x.id == ME.id);   // another account's nights wait for it
  if (!x) return;
  if (!x.d.id) x.d.id = 'q' + rid(20);   // (from before nights had one)
  x.id = ME.id || null; store.set('statq', Q);   // (this account's from now on: it may have counted already when another one signs in)
  statFlush.last = Date.now(); statFlush.sent = x;
  acct('stat', {d: x.d, ago: x.at ? max(0, Date.now() - x.at) : 0, ach: typeof achMine == 'function' ? achMine() : undefined});   // achievements, when the game has them (typeof guard)
}
setInterval(statFlush, 15e3);
