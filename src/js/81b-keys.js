/* ===== The Controls lists: every key and every controller button, in one place =====
   (owner msg 103: reassign any job, on the keyboard and on a controller; owner: "in voice settings is not where you
   assign a button to the voice chat. That should be assigned in settings")
   - Keys: the game's own (S.keys), and the two that belong to voice and text chat (kept in S.vc, where they always were,
     so what a player had picked stays). A key that is taken trades places, and the game says with what.
   - Controller: the ready-made layout, with what the player changed on top (S.padk). Nothing talks on a controller until a
     button is picked for it: every button already has a job. The menu button can move but never be lost. */
const KEYX = {phone: 'Phone (text chat in a night)', talk: 'Talk (voice chat)'};
const keyActs = () => ({...KEYN, ...KEYX});
const keyOf = a => a == 'talk' ? pttKey() : a == 'phone' ? chatKey() : S.keys[a];
const keyPut = (a, c) => { if (a == 'talk') vcSet('key', c); else if (a == 'phone') vcSet('ckey', c); else S.keys[a] = c };
const keyHead = n => n.replace(/[:(.,].*$/, '').trim();
/* the key pressed for the job that waits (capt) */
function keyTake(a, c) {
  const all = keyActs(), old = keyOf(a); if (c == old) return;
  const o = Object.keys(all).filter(k => k != a && keyOf(k) == c);
  keyPut(a, c); for (const k of o) keyPut(k, old);
  saveAll(); if (o.length) toast(keyName(c) + ' was "' + keyHead(all[o[0]]) + '". That is on ' + keyName(old) + ' now.', 5);
}
/* a ready-made layout brings its own keys: a talk or phone key that one of them uses goes back to a free one */
function keySet0(l) {
  S.kbl = l; S.keys = {...KEYS0, ...KBL[l][1]};
  const u = Object.values(S.keys); for (const k of ['key', 'ckey']) if (vcs(k) && u.includes(vcs(k))) vcSet(k, '');
}
function drawKeys(p, sv) {
  p.append(segCtl('Layout', Object.entries(KBL).map(([k, v]) => [k, v[0]]), S.kbl, sv(keySet0), 'Ready-made key layouts. Pick one, then change any key below.'),
    btnCtl('All keys', 'Put back', () => { vcSet('key', ''); vcSet('ckey', ''); keySet0(S.kbl); saveAll(); drawSet(); toast('Every key is back to how this layout has it.', 3) }, 'Every key goes back to how the layout above has it.'),
    setNote('Left mouse uses what is in your hands. Right mouse aims a gun or throws. With only a light in hand, hold left mouse to put it out. Without a mouse: ' + klkWords() + '.'));
  const all = keyActs();
  for (const a in all) {
    const two = Object.keys(all).find(k => k != a && keyOf(k) == keyOf(a)), b = el('button', 'key' + (capt == a ? ' w' : two ? ' two' : ''), capt == a ? 'Press a key' : keyName(keyOf(a))); b.dataset.a = a;
    b.onclick = () => { capt = capt == a ? null : a; drawSet() };
    const r = setRow(all[a], b, capt == a ? 'Press the key you want. Esc keeps the old one.' : two ? 'The same key as "' + keyHead(all[two]) + '". Pick another for one of them.' : 'Select, then press the key you want. A key that is taken trades places.', 'kr');
    if (two) r.firstChild.append(el('small', 'bad', 'Same key as "' + keyHead(all[two]) + '"')); p.append(r);
  }
}
addEventListener('keydown', e => { if (captP && e.code == 'Escape') { captP = null; e.preventDefault(); e.stopImmediatePropagation(); drawSet(); return } if (!capt) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.code != 'Escape') keyTake(capt, e.code); capt = null; drawSet() }, true);

/* --- controller --- */
let captP = null;
const PADN = {use: 'Use what is in your hands', aim: 'Aim a gun, throw', act: 'Pick up, climb, help, drop', jump: 'Jump', run: 'Run', crouch: 'Crouch', cancel: 'Cancel a throw, leap or smash you are holding', light: 'Light. Monster: night sight', drop: 'Drop', dropl: 'Drop your light', bind: 'Tie off your wound', roar: 'Monster: roar', torch: 'Torch higher or lower', view: 'First or third person', head: 'Goggles on or off (hold: take off goggles or helmet)', phone: 'Phone (text chat in a night). While it is up: d-pad picks a text, A sends, B puts it away', talk: 'Talk (voice chat)', menu: 'Menu'};
/* these two may share a button: one works only while something is being held back */
const padPair = (a, b) => a == 'cancel' && b == 'crouch' || a == 'crouch' && b == 'cancel';
function padTake(a, i) {
  const M = padMap(), old = M[a]; if (old === i) return;
  const o = Object.keys(PADN).filter(k => k != a && M[k] === i && !padPair(k, a));
  if (o.includes('menu') && !(old >= 0)) { toast(padName(i) + ' opens the menu. Pick another button, or move Menu first.', 5); return }
  const n = {...S.padk, [a]: i}; for (const k of o) n[k] = old >= 0 && !Object.keys(PADN).some(q => q != a && q != k && !o.includes(q) && M[q] === old && !padPair(q, k)) ? old : -1;
  S.padk = n; saveAll();
  if (o.length) toast(padName(i) + ' was "' + keyHead(PADN[o[0]]) + '". ' + (n[o[0]] >= 0 ? 'That is on ' + padName(n[o[0]]) + ' now.' : 'That has no button now.'), 5);
}
function drawPad(p, sv) {
  const g = padOf(), M = padMap();
  p.append(setNote(g ? 'Connected: ' + g.id.replace(/\(.*$/, '').trim().slice(0, 40) : 'Connect a controller and press any button on it.'),
    segCtl('Layout', Object.entries(PLY).map(([k, v]) => [k, v[0]]), S.ply, sv(v => { S.ply = v; S.padk = {} }), 'Ready-made button layouts. Pick one, then change any button below.'),
    btnCtl('All buttons', 'Put back', () => { S.padk = {}; saveAll(); drawSet() }, 'Every button goes back to how the layout above has it.'));
  for (const a in PADN) {
    const w = captP == a, two = M[a] >= 0 && Object.keys(PADN).find(k => k != a && M[k] === M[a] && !padPair(k, a)), b = el('button', 'key' + (w ? ' w' : two || !(M[a] >= 0) && a != 'talk' ? ' two' : ''), w ? 'Press a button' : M[a] >= 0 ? padName(M[a]) : 'Not set'); b.dataset.a = a;
    b.onclick = () => { if (!padOf()) { toast('Connect a controller and press any button on it.', 4); return } captP = w ? null : a; capt = null; drawSet() };
    const r = setRow(PADN[a], b, w ? 'Press the button you want. Esc, or a tap here, keeps the old one.' : 'Select, then press the button you want. A button that is taken trades places.', 'kr');
    if (two) r.firstChild.append(el('small', 'bad', 'Same button as "' + keyHead(PADN[two]) + '"')); p.append(r);
  }
}
/* called by padPoll with the buttons that went down: true while a job waits for its button */
function padCapt(B, was) {
  if (!captP) return false;
  if ($('set').hidden || setTab != 'controls') { captP = null; return false }
  /* the press that chose the row does not count: it has to come up first */
  if (padCapt.a != captP) { padCapt.a = captP; padCapt.up = 0 }
  if (!padCapt.up) { if (!B.some(Boolean)) padCapt.up = 1; return true }
  const i = B.findIndex((v, k) => v && !was[k]); if (i < 0) return true;
  if (i < 16) padTake(captP, i); captP = padCapt.a = null; drawSet(); return true;
}
/* the talk button: down only in a night (in the menus the buttons move around); up always counts */
function padTalk(B, was, ui) {
  const i = padMap().talk; if (!(i >= 0)) return;
  if (B[i] && !was[i] && !ui && chatGame() && !chatMon() && vcs('mode') != 'open') vPttDown();
  if (!B[i] && was[i]) vPttUp();
}
