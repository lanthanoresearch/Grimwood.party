/* ===== Messages with friends, end-to-end encrypted (owner msg 87) =====
   Any time, in or out of a game, between grown-ups: nobody under 18 writes or gets messages (owner msg 183; the server
   holds to it, and tells the other side only that messages are closed).
   - Every device has its own key pair (ECDH P-256, WebCrypto). The private key is made non-extractable and kept in
     this browser's IndexedDB; only the public key goes to the server, which hands it to friends.
   - A message is sealed once with a fresh AES-GCM key, and that key is sealed for each of the friend's devices
     and for your own other devices (ECDH + HKDF + AES-GCM). The server routes the sealed box between friends and
     can never open it (server/chat.js); the box is tied to who sent it to whom (additional data), so it cannot be
     replayed into another conversation.
   - Personal details are stopped before sealing (piiFind), as in game chat.
   - The conversation is kept on this device only (the last 150 messages per friend).
   - None is lost without a word: what got no answer goes again by itself, also after a dropped connection or a reload
     (dmPump), and what waits for a friend who is away goes again after the server was started anew (it keeps them in
     memory only). Each has a number (n), so it is kept once however often it comes; and a device says what it has
     ('got'): until then the server keeps it, and its writer reads that it waits. */
const DM_MAX = 500;
const DM = {dev: store.get('dmdev', '') || (() => { const d = rid(12); store.set('dmdev', d); return d })(), kp: null, pub: '', ready: false,
  keys: {}, keyWait: {}, wraps: new Map(), T: {}, unread: store.get('dmu', {}), out: store.get('dmo', {}), typing: {}, seq: 0, err: '', up: 0, busy: 0};
const b64e = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
const b64d = s => { const t = String(s).replace(/-/g, '+').replace(/_/g, '/'); const b = atob(t + '='.repeat((4 - t.length % 4) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u };
const dmCan = () => !!(window.crypto && crypto.subtle && window.isSecureContext !== false);
/* the device key: from IndexedDB, or made now (and kept there) */
function dmIdb(fn) {
  return new Promise((ok, no) => {
    let r; try { r = indexedDB.open('gw-keys', 1) } catch (e) { no(e); return }
    r.onupgradeneeded = () => r.result.createObjectStore('k');
    r.onerror = () => no(r.error);
    r.onsuccess = () => { const db = r.result, tx = db.transaction('k', 'readwrite'), st = tx.objectStore('k'); const q = fn(st); tx.oncomplete = () => { db.close(); ok(q && q.result) }; tx.onerror = () => { db.close(); no(tx.error) } };
  });
}
async function dmKeyInit() {
  if (DM.kp || !dmCan()) return DM.kp;
  try {
    let kp = await dmIdb(st => st.get('dev'));
    if (!kp || !kp.privateKey) {
      kp = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, false, ['deriveBits']);
      try { await dmIdb(st => st.put(kp, 'dev')) } catch (e) {}
    }
    DM.kp = kp; DM.pub = b64e(await crypto.subtle.exportKey('raw', kp.publicKey));
  } catch (e) { DM.err = 'Messages need a browser with WebCrypto.'; DM.kp = null }
  return DM.kp;
}
/* the key that seals a message key between two devices */
async function dmWrapKey(theirPub, myDev, theirDev) {
  const id = theirPub + '|' + myDev + '|' + theirDev;
  if (DM.wraps.has(id)) return DM.wraps.get(id);
  const p = (async () => {
    const pub = await crypto.subtle.importKey('raw', b64d(theirPub), {name: 'ECDH', namedCurve: 'P-256'}, false, []);
    const bits = await crypto.subtle.deriveBits({name: 'ECDH', public: pub}, DM.kp.privateKey, 256);
    const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name: 'HKDF', hash: 'SHA-256', salt: new TextEncoder().encode('grimwood-dm-1'), info: new TextEncoder().encode([myDev, theirDev].sort().join('|'))},
      hk, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  })();
  DM.wraps.set(id, p); if (DM.wraps.size > 200) DM.wraps.delete(DM.wraps.keys().next().value);
  return p;
}
const dmAad = (from, to) => new TextEncoder().encode('gw-dm|' + from + '>' + to);
async function dmSeal(to, text, devs) {
  const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ck = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']);
  const c = await crypto.subtle.encrypt({name: 'AES-GCM', iv, additionalData: dmAad(ME.id, to)}, ck, new TextEncoder().encode(JSON.stringify({x: text, at: Date.now()})));
  const w = {};
  for (const {d, k: pub} of devs) {
    if (d == DM.dev) continue;
    const wk = await dmWrapKey(pub, DM.dev, d), wiv = crypto.getRandomValues(new Uint8Array(12));
    w[d] = [b64e(wiv), b64e(await crypto.subtle.encrypt({name: 'AES-GCM', iv: wiv}, wk, k))];
  }
  return {v: 1, s: DM.dev, k: DM.pub, iv: b64e(iv), c: b64e(c), w};
}
async function dmOpen(m) {
  const b = m.box || {}, w = b.w && b.w[DM.dev];
  if (!w || !DM.kp) throw new Error('not for this device');
  const wk = await dmWrapKey(b.k, DM.dev, b.s);
  const k = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b64d(w[0])}, wk, b64d(w[1]));
  const ck = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['decrypt']);
  const p = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b64d(b.iv), additionalData: dmAad(m.f, m.id)}, ck, b64d(b.c));
  return JSON.parse(new TextDecoder().decode(p));
}
/* a friend's device keys (and mine), fetched now and then */
function dmKeys(id, fresh) {
  const k = DM.keys[id]; if (k && !fresh && Date.now() - k.at < 120e3) return Promise.resolve(k);
  return new Promise(ok => {
    (DM.keyWait[id] = DM.keyWait[id] || []).push(ok);
    Net.send('dm', {op: 'keys', id});
    setTimeout(() => { const L = DM.keyWait[id]; if (L && L.includes(ok)) { L.splice(L.indexOf(ok), 1); ok(null) } }, 6000);
  });
}
/* ---------- conversations, kept on this device ---------- */
const dmThread = id => DM.T[id] || (DM.T[id] = store.get('dm_' + id, []).filter(l => l && typeof l.x == 'string'));
function dmPut(id, l) {
  const T = dmThread(id);
  if (T.some(x => l.mid && x.mid == l.mid || l.n && x.n == l.n && !!x.me == !!l.me)) return null;
  T.push(l); T.sort((a, b) => a.at - b.at); if (T.length > 150) T.splice(0, T.length - 150);
  dmSave(id);
  return l;
}
function dmSave(id) {
  const T = dmThread(id); store.set('dm_' + id, T.map(({me, x, at, mid, n, st, bad, err, net, by}) => ({me, x, at, mid, n, st, bad, by, err: err || undefined, net: net || undefined})));
  /* the friends something is still on its way to (also after a reload) */
  const o = T.some(l => l.me && (l.st == 'send' || l.st == 'wait')); if (o != !!DM.out[id]) { if (o) DM.out[id] = 1; else delete DM.out[id]; store.set('dmo', DM.out) }
}
const dmUnreadN = () => ageMinor() ? 0 : Object.entries(DM.unread).reduce((n, [id, v]) => n + (frById(id) ? v : 0), 0);
function dmRead(id) { if (DM.unread[id]) { delete DM.unread[id]; store.set('dmu', DM.unread); chatButtons() } }
/* can I message this friend, and if not, why */
function dmWhy(f) {
  if (!f) return 'You can only message friends.';
  if (!ACCT.ready) return 'Messages need the game server. Waiting for it...';   // (gone for a moment only: what you write waits for it)
  if (!vcs('dm')) return 'Messages with friends are off in Settings.';
  if (!dmCan()) return 'This browser cannot encrypt messages.';
  /* dead in the night they are still in: no telling them from beyond (owner msg 132) */
  if (chatDead() && f.fc && LB.players.some(p => p.fc == f.fc && p.id != Net.id)) return CHAT_OUT;
  return '';
}
/* why this cannot go to them ('': it can) */
function dmNo(id, x) {
  const why = dmWhy(frById(id)); if (why) return why;
  const p = piiFind(x); return p ? 'Not sent: that looks like ' + p.why + '. Personal details stay out of messages, to keep everyone safe.' : '';
}
async function dmSend(id, text) {
  const x = limitText(text, DM_MAX), why = dmNo(id, x); if (why || !x) return why;
  const at = Date.now(); dmPut(id, {me: 1, x, at, by: ME.id, n: 'd' + (++DM.seq).toString(36) + rid(6), st: 'send'});
  dmPump(); chatChanged(); return '';
}
/* seal it and hand it to the server. again: it waits for them already, and only goes again in case the server forgot */
async function dmTry(id, l, again) {
  const fail = (t, net) => { if (again || l.st != 'send') return; l.st = 'err'; l.err = t; l.net = net; chatFail(l, id); dmSave(id); chatChanged() };
  l.tries = (l.tries || 0) + 1; l.next = Date.now() + 9000;
  try {
    if (!await dmKeyInit()) return fail(DM.err || 'Could not make a key on this device.', 1);
    const K = await dmKeys(id, true);
    if (!K) return;   // (no answer: dmPump tries again)
    if (K.err) return K.err == 'sign' ? void (l.next = Date.now() + 1500) : fail(K.err == 'friend' ? DM_NOFR : 'Not sent.', 0);
    if (K.shut) return fail('Not sent: their messages are closed.', 0);
    if (!K.keys.length) return fail((cleanName((frById(id) || {}).name) || 'They') + ' needs to open the game once on a newer version to get messages.', 1);
    const box = await dmSeal(id, l.x, [...K.keys, ...(K.mine || [])]);
    Net.send('dm', {op: 'send', id, n: l.n, box});
  } catch (e) { fail('Could not encrypt the message.', 1) }
}
const DM_NOFR = 'Not sent: you are not friends any more.';
/* on their way: one at a time to each friend, in their order. DM.up: since when we are signed in on this connection */
function dmPump() {
  if (Net.kind != 'online' || !ACCT.ready || !DM.up) return dmSlow();
  const now = Date.now();
  for (const id in DM.out) {
    if (chatDead() && dmWhy(frById(id)) == CHAT_OUT) continue;   // (dead in the night they are in: it goes when that is over)
    /* (by: another account on this device wrote it. It never goes under this one's name) */
    const T = dmThread(id).filter(l => !l.by || l.by == ME.id), l = T.find(l => l.me && l.st == 'send');
    if (l && now >= (l.next || 0)) { if (l.tries > 4) { l.st = 'err'; l.err = NO_NET; l.net = 1; chatFail(l, id); dmSave(id); chatChanged() } else dmTry(id, l) }
    /* waiting for them: once on each connection */
    else if (!l && now - DM.up > 4000 && now - DM.busy > 1200) { const w = T.find(l => l.me && l.st == 'wait' && l.on != DM.up && now - l.at < 3 * 864e5); if (w) { w.on = DM.up; DM.busy = now; dmTry(id, w, 1) } }
  }
  dmSlow();
}
setInterval(dmPump, 500);
/* (said again when it changes) */
function dmSlow() { const k = Object.keys(DM.out).map(id => dmThread(id).map(l => l.me ? chatSlow(l) || dmWaits(l) : '').join('')).join(); if (k != DM.slow) { DM.slow = k; chatChanged() } }
/* they have not had it yet (said only when it is not on their screen within moments) */
const dmWaits = l => l.st == 'wait' && Date.now() - l.at > 2500 ? 'waiting for them' : '';
function dmRetry(id, l) { for (const x of l ? [l] : chatFailed(dmThread(id))) Object.assign(x, {st: 'send', err: '', net: 0, tries: 0, next: 0, t0: Date.now()}); dmSave(id); dmPump(); chatChanged() }
/* a sealed message for me (from a friend, or one I sent from another device) */
async function dmGot(m) {
  if (!m.f || !m.id || ageMinor()) return;
  const mine = m.f == ME.id, who = mine ? m.id : m.f;
  if (!mine && !vcs('dm')) return;
  const have = () => { if (!mine && m.mid) Net.send('dm', {op: 'got', ids: [m.mid]}) };
  let x = '', at = m.at || Date.now(), bad = 0;
  try { if (!await dmKeyInit()) throw 0; const o = await dmOpen(m); x = limitText(o.x, DM_MAX) } catch (e) { x = 'This message could not be opened on this device.'; bad = 1 }
  /* (sealed for other devices of yours only: it goes on waiting for those) */
  const l = dmPut(who, {me: mine ? 1 : 0, x, at, mid: m.mid, n: m.n, st: 'ok', bad}); if (!bad || (m.box || {}).w?.[DM.dev]) have();
  if (!l) return;
  if (!mine && !chpOpen('dm', who)) {
    DM.unread[who] = (DM.unread[who] || 0) + 1; store.set('dmu', DM.unread);
    /* a monster has no phone in a night (owner msg 94): the message waits, unread, until the night is over */
    if (chatMon()) { chatChanged(); return }
    /* a hunter in a night: it comes in on the phone (96h), not as a card over the game */
    if (typeof phDm == 'function' && phDm(who)) { delete DM.typing[who]; chatChanged(); return }
    const f = frById(who), nm = cleanName(f && f.name) || 'A friend';
    if (typeof ncCard == 'function' && hearsAll(who)) ncCard({id: 'dm' + who, k: 'msg', title: nm, text: chatNight() ? 'Sent you a message' : bad ? x : cleanText(x, 90), ttl: 8, acts: [['Reply', 'big', () => chpOpen('dm', who, true)]]});
    if (typeof sfx == 'function' && AU.ctx && mayRing(who)) sfx('click', null, .3);
  }
  delete DM.typing[who];
  chatChanged();
}
Net.on.dm = m => {
  if (m.from != 'server') return;
  if (m.op == 'keys') { const L = DM.keyWait[m.id] || []; delete DM.keyWait[m.id]; const k = m.ok ? {at: Date.now(), keys: m.keys || [], mine: m.mine || [], shut: m.shut} : {err: m.err || 'no'}; if (!k.err && !k.shut) DM.keys[m.id] = k; for (const f of L) f(k); return }   // (closed is asked again each time)
  if (m.op == 'msg') { dmGot(m); return }
  if (m.op == 'send') {
    for (const id in DM.T) { const l = DM.T[id].find(l => l.n == m.n && l.me); if (!l || l.st == 'ok') continue;
      if (m.err == 'sign') { l.next = Date.now() + 1500; continue }
      if (m.ok) { if (!m.live && l.st != 'wait') setTimeout(dmSlow, 2600); l.st = m.live ? 'ok' : 'wait'; l.mid = m.mid; l.err = ''; l.on = DM.up }
      else if (l.st != 'wait' || /^(friend|closed)$/.test(m.err)) { l.st = 'err'; l.net = m.err == 'no' || m.err == 'full' ? 1 : 0; l.err = m.err == 'friend' ? DM_NOFR : m.err == 'closed' ? 'Not sent: their messages are closed.' : m.err == 'big' ? 'Too long.' : m.err == 'full' ? 'Not sent: a lot is waiting for them already.' : 'Not sent.'; chatFail(l, id) }
      dmSave(id); }
    dmPump(); chatChanged(); return;
  }
  if (m.op == 'typing' && m.f && !ageMinor()) { DM.typing[m.f] = Date.now(); chatChanged(); setTimeout(chatChanged, 4200); return }
};
/* publish this device's key, then collect what waited: once signed in, and when a parent's code or the first answer opens
   messages (96f chatAgeChanged), or they are switched on again. A device that takes no messages says nothing: the server
   then lets them wait for one that does */
function dmStart() {
  if (ageState() != 'a' || !vcs('dm') || Net.kind != 'online' || !ACCT.ready) return;
  /* what failed for want of a connection goes once more, by itself */
  DM.up = Date.now();
  for (const id in DM.T) for (const l of DM.T[id]) if (l.me && l.st == 'send') { l.tries = 0; l.next = 0 } else if (l.me && l.st == 'err' && l.net && l.err == NO_NET && !l.auto) { Object.assign(l, {st: 'send', err: '', net: 0, auto: 1, tries: 0, next: 0, t0: Date.now()}); dmSave(id) }
  dmKeyInit().then(kp => { if (kp && Net.kind == 'online' && ageState() == 'a') { Net.send('dm', {op: 'key', dev: DM.dev, pub: DM.pub, acks: 1}); Net.send('dm', {op: 'pull'}) } });
}
{ const f0 = Net.on.acct; Net.on.acct = m => { f0 && f0(m); if (m.from == 'server' && m.ok && (m.op == 'hello' || m.op == 'login' || m.op == 'signin')) dmStart() } }
let dmTypingAt = 0;
function dmTypingSay(id) { if (Date.now() - dmTypingAt > 3000 && Net.kind == 'online') { dmTypingAt = Date.now(); Net.send('dm', {op: 'typing', id}) } }
