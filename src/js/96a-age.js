/* ===== Are you 18 or older? (owner msg 87) =====
   Asked once, the first time the game opens (right after the "Before you go in" warning), before any chat.
   - Yes: text chat and voice chat with everyone are available (each can still be turned off in Settings).
   - No: the birthday is asked. Under 18: voice chat and chat with people who are not your friends are off and
     cannot be turned on; messages with friends still work. Only the answer is kept, and for a minor the first day
     of the month after the one they turn 18 in (so it opens by itself then) - never the birthday, not even its day. The account keeps the same, so another device signed
     in to it knows too, and the server refuses game chat and voice to anyone who is not an adult (server/chat.js).
   - Nobody can flip it back in the menus: Settings only shows the state. An adult may say they are under 18. */
const AGE = {v: '', at: '', asked: false};
/* 'YYYY-MM-DD' -> the 1st of the next month ('YYYY-MM-01' stays): what is kept says only the month */
const ageMonth = at => { const [y, m, d] = at.split('-').map(Number); if (d == 1) return at; const t = new Date(y, m, 1); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-01' };
{ const a = store.get('age', null); if (a && (a.v == 'a' || a.v == 'm' && /^\d{4}-\d{2}-\d{2}$/.test(a.at))) { AGE.v = a.v; AGE.at = a.v == 'm' ? ageMonth(a.at) : ''; if (AGE.at != (a.at || '')) store.set('age', {v: AGE.v, at: AGE.at}) } }
const ageToday = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
/* when someone born on y-m-d counts as 18 here: the 1st of the month after the one they turn 18 in (a few weeks
   late at most, and the day of their birthday is never kept) */
function age18(y, m, d) { const t = new Date(y + 18, m, 1); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-01' }
function ageSave() { store.set('age', AGE.v ? {v: AGE.v, at: AGE.v == 'm' ? AGE.at : undefined} : null) }
/* 'a' adult, 'm' minor, '' not answered yet. A minor's day coming makes them an adult. */
function ageState() {
  if (AGE.v == 'm' && AGE.at && AGE.at <= ageToday()) { AGE.v = 'a'; AGE.at = ''; ageSave(); ageTell() }
  return AGE.v;
}
const ageAdult = () => ageState() == 'a';
/* tell the account (the server is the one that enforces it) */
function ageTell() { if (Net.kind == 'online' && ME.tok && AGE.v) Net.send('acct', {op: 'age', tok: ME.tok, v: AGE.v, at: AGE.v == 'm' ? AGE.at : undefined}) }
/* what the account says (hello, or another device answered): the stricter answer wins */
function ageFrom(g) {
  const was = AGE.v;
  if (g && g.v == 'm') { AGE.v = 'm'; AGE.at = g.at && /^\d{4}-\d{2}-\d{2}$/.test(g.at) ? ageMonth(g.at) : AGE.at }
  else if (g && g.v == 'a') { if (AGE.v != 'm') AGE.v = 'a' }
  else if (AGE.v) ageTell();                       // the account has no answer yet: give it this device's
  if (AGE.v == 'm' && g && g.v != 'm') ageTell();  // this device knows they are under 18: the account must too
  ageSave();
  if (was != AGE.v && typeof chatAgeChanged == 'function') chatAgeChanged();
}
{ const f0 = Net.on.acct; Net.on.acct = m => { f0 && f0(m); if (m.from != 'server' || !m.ok) return; if ((m.op == 'hello' || m.op == 'me' || m.op == 'login' || m.op == 'signin') && m.me) ageFrom(m.me.age); if (m.op == 'age' && m.age) ageFrom(m.age) } }

/* the question */
function ageAsk(then) {
  if (ageState() == 'm') { then && then(); return }
  AGE.asked = true;
  const body = el('div', 'agebox');
  body.append(el('p', 'agep', 'Grimwood.Party has text chat and voice chat with other players. Voice is heard by the people near you in the woods.'),
    el('p', 'agep dim', 'Under 18: you can still play with everyone and message your friends, but voice chat and chat with strangers stay off.'));
  dlgOpen({title: 'Are you 18 or older?', body, cls: 'agedlg', focus: 1, buttons: [
    ['I am under 18', 'sm', () => { setTimeout(() => ageBirthday(then), 30) }],
    ['Yes, I am 18 or older', 'big', () => { AGE.v = 'a'; AGE.at = ''; ageSave(); ageTell(); if (typeof chatAgeChanged == 'function') chatAgeChanged(); then && then() }]],
    cancel: () => { then && then() }});
}
function ageBirthday(then) {
  const now = new Date(), body = el('div', 'agebox'), row = el('div', 'agerow');
  const mk = (label, opts, v) => { const s = el('select'); s.setAttribute('aria-label', label); s.append(el('option', null, label)); s.firstChild.value = ''; s.firstChild.disabled = true; for (const [val, t] of opts) { const o = el('option', null, t); o.value = val; s.append(o) } s.value = v ?? ''; return s };
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const mS = mk('Month', MON.map((t, i) => [i + 1, t])), dS = mk('Day', Array.from({length: 31}, (_, i) => [i + 1, i + 1]));
  const yS = mk('Year', Array.from({length: 100}, (_, i) => [now.getFullYear() - i, now.getFullYear() - i]));
  const msg = el('p', 'agemsg', '');
  row.append(mS, dS, yS);
  body.append(el('p', 'agep', 'When is your birthday?'), row,
    el('p', 'agep dim', 'Only the month you turn 18 is kept, so chat can open by itself after it. Your birthday is not stored or sent anywhere.'), msg);
  const done = () => {
    const y = +yS.value, m = +mS.value, d = +dS.value;
    if (!y || !m || !d) { msg.textContent = 'Pick the month, the day and the year.'; return false }
    const real = new Date(y, m - 1, d);
    if (real.getMonth() != m - 1 || real > now) { msg.textContent = 'That date does not exist.'; return false }
    const at = age18(y, m, d);
    if (at <= ageToday()) { AGE.v = 'a'; AGE.at = '' } else { AGE.v = 'm'; AGE.at = at }
    ageSave(); ageTell(); if (typeof chatAgeChanged == 'function') chatAgeChanged();
    setTimeout(() => {
      if (AGE.v == 'm') dlgOpen({title: 'Thanks', text: 'Until ' + ageDay(AGE.at) + ', voice chat and chat with people who are not your friends stay off. You can still play with anyone, and send messages to your friends.', buttons: [['OK', 'big', () => { then && then() }]], cancel: () => { then && then() }});
      else then && then();
    }, 30);
  };
  dlgOpen({title: 'Your birthday', body, cls: 'agedlg', focus: mS, buttons: [['Back', 'txt', () => { setTimeout(() => ageAsk(then), 30) }], ['Done', 'big', done]], cancel: () => { then && then() }});
}
const ageDay = at => { const [y, m, d] = at.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, {year: 'numeric', month: 'long', day: 'numeric'}) };
/* first launch: after the warning, or at the menu for players from before this question existed (not in tests) */
$('wY').addEventListener('click', () => { if (!ageState() && !window.__T) setTimeout(() => ageAsk(), 350) });
setTimeout(function ageFirst() {
  if (window.__T || ageState() || AGE.asked) return;
  if ($('menu').hidden || DLG.on || !$('warn').hidden || (typeof G != 'undefined' && G.phase != 'menu')) { setTimeout(ageFirst, 1500); return }
  ageAsk();
}, 2500);
