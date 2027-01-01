/* ===== What you hear about each friend, and quiet hours (owner msg 126) =====
   For every friend: everything, only invites, or nothing. Friends (the dots), their profile and Settings, Notifications ask it with the
   same three words. The server keeps it (social.js 'mute': 0 all, 1 nothing, 2 only invites) and never tells the friend.
   Quiet hours: S.np.q {on, a, b: from and to, minutes of the day}, kept with the account like the other choices (S.np). Between them no
   push goes out (the server decides, by the time zone sent with it: npSay) and nothing that is news from a friend makes a sound here;
   a card still shows, silent, if you have the game open. The sounds of the game itself are not touched. */
const QH0 = {on: 0, a: 1320, b: 480};
const quietSet = () => ({...QH0, ...(S.np && typeof S.np == 'object' && S.np.q && typeof S.np.q == 'object' ? S.np.q : {})});
const quietZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch (e) { return '' } };
function quietNow(at) {
  const q = quietSet(); if (!q.on || q.a == q.b) return false;
  const d = at ? new Date(at) : new Date(), m = d.getHours() * 60 + d.getMinutes();
  return (m - q.a + 1440) % 1440 < (q.b - q.a + 1440) % 1440;
}
/* what goes to the server with the other choices */
const quietSay = () => { const q = quietSet(); quietSay.z = quietZone(); return {on: q.on ? 1 : 0, a: q.a, b: q.b, tz: quietSay.z, of: new Date().getTimezoneOffset()} };
/* the device moved to another time zone while the game is open: the server's clock moves along */
setInterval(() => { if (Net.kind == 'online' && ACCT.ready && quietSet().on && quietSay.z != null && quietSay.z != quietZone()) npSay() }, 60e3);
const quietT = m => { const d = new Date(2024, 0, 1, 0, m % 1440); return d.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'}) };

const HEARS = [['all', 'Everything'], ['inv', 'Only invites'], ['no', 'Nothing']];
const hearOf = f => !f ? 'all' : f.mute ? 'no' : f.oi ? 'inv' : 'all';
/* a message or a loadout from them, or where they are: told only when you hear everything */
const hearsAll = id => hearOf(frById(id)) == 'all';
/* news from this friend may make a sound now */
const mayRing = id => !quietNow() && hearsAll(id);
function hearPut(f, v, quiet) {
  const c = frById(f.id) || f, nm = cleanName(c.name) || 'this friend';
  if (Net.kind != 'online') { toast('You are not connected right now.'); return }
  c.mute = v == 'no' ? 1 : 0; c.oi = v == 'inv' ? 1 : 0;
  Net.send('fr', {op: 'mute', id: f.id, v: v == 'no' ? 1 : v == 'inv' ? 2 : 0});
  if (!quiet) toast(v == 'no' ? 'No more notifications about ' + nm + '.' : v == 'inv' ? 'You only hear when ' + nm + ' invites you.' : 'You hear everything about ' + nm + '.');
  frChanged();
}
function hearAsk(f) {
  const c = frById(f.id) || f, now = hearOf(c), nm = cleanName(c.name) || 'this friend', L = el('div', 'actl hearl');
  const say = {all: 'Invites, messages, who is on and plays.', inv: 'A message still waits in Friends.', no: 'Invites and messages still wait in Friends.'};
  let cur = null;
  for (const [v, t] of HEARS) {
    const b = el('button'); b.innerHTML = svg(v == 'all' ? 'bell' : v == 'inv' ? 'mail' : 'bell0'); const s = el('span', null, t); s.append(el('small', null, say[v])); b.append(s);
    b.dataset.v = v; b.setAttribute('aria-pressed', v == now ? 'true' : 'false'); if (v == now) cur = b;
    b.onclick = () => { dlgClose(); if (v != now) hearPut(c, v) }; L.append(b);
  }
  dlgOpen({title: 'What you hear about ' + nm, text: 'They are not told.', body: L, buttons: [['Close', 'txt']], cls: 'ask acts', focus: DEV == 'touch' ? undefined : cur});
}
/* ---------- in Settings, Notifications ---------- */
function drawQuiet(p) {
  const q = quietSet(), sv = o => { S.np = {...NP0, ...(S.np || {}), q: {...quietSet(), ...o}}; saveAll(); npSay() };
  const later = o => { S.np = {...NP0, ...(S.np || {}), q: {...quietSet(), ...o}}; clearTimeout(drawQuiet.t); drawQuiet.t = setTimeout(() => { saveAll(); npSay() }, 400); say() };
  const note = setNote(''), say = () => { const c = quietSet(); note.textContent = c.a == c.b ? 'From and to are the same: there are no quiet hours.' : quietNow() ? 'It is quiet now, until ' + quietT(c.b) + '.' : 'Every day, by the clock of this device. What comes in waits in Friends.' };
  p.append(setHead('Quiet hours'), togCtl('Quiet hours', q.on, v => sv({on: v ? 1 : 0}), ['Between two times no notification comes and nothing from a friend makes a sound.', 'Notifications and sounds come at any time.']));
  if (!q.on) return;
  const step = (l, k) => sldCtl(l, 0, 1410, 30, round(q[k] / 30) * 30, v => later({[k]: v}), quietT);
  say(); p.append(step('From', 'a'), step('To', 'b'), note);
}
function drawHears(p) {
  const F = [...FR.fr].sort((a, b) => cleanName(a.name).localeCompare(cleanName(b.name))); if (!F.length) return;
  p.append(setHead('About each friend'));
  if (Net.kind != 'online') { p.append(setNote('You can choose this when you are connected.')); return }
  for (const f of F) { const r = segCtl(cleanName(f.name) || 'No name', HEARS, hearOf(f), v => hearPut(f, v, true)); r.dataset.fid = f.id; p.append(r) }
  p.append(setNote('Your friends are not told what you choose.'));
}
