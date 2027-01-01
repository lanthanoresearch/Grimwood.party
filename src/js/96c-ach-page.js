/* ===== Achievements: the page, the toast and its sound =====
   The page opens from its own button on the main menu and from the pause screen (over the night, which goes on
   behind it online). Categories down the side (across the top on an upright phone), every achievement as a tile:
   unlocked ones lit in ember with the day they came, locked ones dim with their progress, secret ones as ???.
   A filter in the header (owner msg 96): All, Done or Not yet, together with the category, remembered between visits.
   Back, Esc, the controller's B and the browser's Back close it (98-back), like the other pages.
   The toast: a small card at the top that says what you unlocked, with a soft bell, one at a time, then gone. */
const ACHP = {cat: 'all', f: ['done', 'todo'].includes(store.get('achf')) ? store.get('achf') : 'all', open: [], seen: +store.get('achseen', 0) || 0, q: [], showing: 0};
/* does an achievement pass the filter (a secret not yet found is a Not yet, still shown as ???) */
const achPass = a => ACHP.f == 'all' || (ACHP.f == 'done') == achHas(a.id);
/* the filter: All, Done, Not yet; a press redraws the list from the top and keeps the choice for next time */
for (const b of $('achF').children) b.onclick = () => {
  const f = b.dataset.f; if (ACHP.f == f) return;
  ACHP.f = f; store.set('achf', f); ACHP.open = []; achDraw(); $('achL').scrollTop = 0;
};

/* ---------- the page ---------- */
function achOpen(cat) {
  try { audioInit() } catch (e) {}
  if (typeof freePtr == 'function') freePtr();
  if (cat) ACHP.cat = cat;
  ACHP.open = [];
  $('ach').hidden = false;
  achDraw();
  /* what came since you last looked is marked New this time; after that it is just unlocked */
  ACHP.seenWas = ACHP.seen; ACHP.seen = Date.now(); store.set('achseen', ACHP.seen); achBtnSync();
  if (DEV != 'touch') setTimeout(() => { const b = $('achCats').querySelector('[aria-selected=true]'); b && b.focus({preventScroll: true}) }, 30);
}
function achClose() {
  if ($('ach').hidden) return;
  $('ach').hidden = true;
  if (DEV != 'touch') { const b = !$('pause').hidden ? $('bAchP') : !$('menu').hidden ? $('bAch') : null; b && !b.hidden && b.focus({preventScroll: true}) }
}
const achShown = a => !a.hid || achHas(a.id);
/* progress of a counted one: [have, need] */
function achProg(a) {
  if (!a.c || !a.n) return null;
  return [min(achVal(a.c), a.n), a.n];
}
const achFmtN = (a, v) => a.m ? (v < 200 ? fmtLen(v) : fmtDist(v)) : a.t ? (v >= 3600 ? (v / 3600).toFixed(v % 3600 ? 1 : 0).replace(/\.0$/, '') + ' h' : round(v / 60) + ' min') : String(v);
const achDay = t => { try { return new Date(t).toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'}) } catch (e) { return '' } };
/* the summary in the header, and the counts on the buttons */
function achSum() {
  const n = achDone() + (achHas('n_achall') ? 1 : 0), all = ACH.length, pct = round(100 * n / all);
  $('achPct').textContent = pct + '%';
  $('achCnt').textContent = n + ' of ' + all + ' unlocked';
  $('achBar').style.width = (100 * n / all) + '%';
}
function achBtnSync() {
  const n = achDone() + (achHas('n_achall') ? 1 : 0), all = ACH.length;
  for (const id of ['achN', 'achNP']) { const s = $(id); if (s) s.textContent = n + '/' + all }
  const fresh = Object.values(ACHS.got).filter(t => +t > ACHP.seen).length, b = $('achBadge');
  if (b) { b.hidden = !fresh; b.textContent = fresh > 9 ? '9+' : fresh }
}
/* something changed (an unlock, another device's arriving): the page and the buttons follow */
function achPageSync() { achBtnSync(); if (!$('ach').hidden) achDraw() }

function achDraw() {
  achSum();
  /* the categories, with how many of each */
  const C = $('achCats'), cats = [['all', 'All', 'trophy'], ...ACH_CATS];
  if (C.children.length != cats.length) {
    C.textContent = '';
    for (const [k, name, ic] of cats) {
      const b = el('button', 'achcat'); b.dataset.v = k; b.setAttribute('role', 'tab');
      const i = el('i'); i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ACH_IC[ic] + '</svg>';
      b.append(i, el('span', null, name), el('small'));
      b.onclick = () => { if (ACHP.cat != k) { ACHP.cat = k; ACHP.open = []; achDraw(); $('achL').scrollTop = 0 } };
      C.append(b);
    }
  }
  for (const b of C.children) {
    const k = b.dataset.v, L = k == 'all' ? ACH : ACH.filter(a => a.cat == k), n = L.filter(a => achHas(a.id)).length;
    b.querySelector('small').textContent = n + '/' + L.length;
    const on = k == ACHP.cat; b.setAttribute('aria-selected', on); b.classList.toggle('done', n == L.length);
  }
  for (const b of $('achF').children) b.setAttribute('aria-pressed', b.dataset.f == ACHP.f);
  /* the list: by category, unlocked first (newest first), then the nearest to done, the secrets last;
     only what passes the filter, and in All a category's heading only when something of it is left */
  const Lst = $('achL'), top = Lst.scrollTop, foc = document.activeElement && Lst.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  Lst.textContent = '';
  const groups = ACHP.cat == 'all' ? ACH_CATS : ACH_CATS.filter(c => c[0] == ACHP.cat);
  let shown = 0;
  for (const [k, name] of groups) {
    const C = ACH.filter(a => a.cat == k), L = C.filter(achPass);
    if (!L.length) continue;
    shown += L.length;
    const rank = a => achHas(a.id) ? 2e13 + (+ACHS.got[a.id] || 0) : !achShown(a) ? -1 : (p => p ? p[0] / p[1] : 0)(achProg(a));
    L.sort((a, b) => rank(b) - rank(a) || ACH.indexOf(a) - ACH.indexOf(b));
    if (ACHP.cat == 'all') {
      const h = el('h3', 'achh'); h.append(el('span', null, name), el('small', null, C.filter(a => achHas(a.id)).length + ' of ' + C.length)); Lst.append(h);
    }
    const g = el('div', 'achg2');
    for (const a of L) g.append(achTile(a));
    Lst.append(g);
  }
  /* nothing left: say so plainly */
  if (!shown) Lst.append(el('p', 'ache', ACHP.f == 'todo' ? 'All done here' : 'Nothing done here yet'));
  Lst.scrollTop = top;
  if (foc) {
    /* the focused one left the list (it unlocked under Not yet): the nearest tile, or the category, takes the focus */
    const t = Lst.querySelector('[data-id="' + foc + '"]') || Lst.querySelector('.acht') || C.querySelector('[aria-selected=true]');
    t && t.focus({preventScroll: true});
  }
}
/* one achievement */
function achTile(a) {
  const got = achHas(a.id), shown = achShown(a), p = achProg(a), fresh = got && +ACHS.got[a.id] > (ACHP.seenWas ?? ACHP.seen);
  const t = el('button', 'acht' + (got ? ' on' : shown ? '' : ' hid') + (ACHP.open.includes(a.id) ? ' open' : ''));
  t.dataset.id = a.id; t.setAttribute('role', 'listitem');
  const m = el('i', 'achm'); m.innerHTML = shown ? achIcon(a, got) : '<svg viewBox="0 0 24 24" aria-hidden="true">' + ACH_IC.question + '</svg>';
  if (!got) m.insertAdjacentHTML('beforeend', '<svg class="achlk" viewBox="0 0 24 24" aria-hidden="true">' + ACH_IC.lock + '</svg>');
  const tx = el('span', 'achtx');
  tx.append(el('b', null, shown ? a.name : '???'), el('span', 'achds', shown ? achDesc(a) : 'A secret. It shows itself when you find it.'));
  if (got) tx.append(el('small', 'achday', 'Unlocked ' + achDay(+ACHS.got[a.id])));
  else if (p && shown) {
    const r = el('span', 'achp'), bar = el('i'), u = el('u'); u.style.width = (100 * p[0] / p[1]) + '%'; bar.append(u);
    r.append(bar, el('small', null, achFmtN(a, p[0]) + ' of ' + achFmtN(a, p[1]))); tx.append(r);
  }
  t.append(m, tx);
  if (fresh) t.append(el('em', 'achnew', 'New'));
  t.setAttribute('aria-label', (shown ? a.name + '. ' + achDesc(a) : 'Secret achievement') + (got ? ' Unlocked.' : p && shown ? ' ' + achFmtN(a, p[0]) + ' of ' + achFmtN(a, p[1]) + '.' : ' Locked.'));
  /* a tap opens the whole description on small screens (it is cut to one line there) */
  t.onclick = () => { const i = ACHP.open.indexOf(a.id); if (i < 0) ACHP.open.push(a.id); else ACHP.open.splice(i, 1); t.classList.toggle('open', i < 0) };
  return t;
}
$('bAch').onclick = () => achOpen();
$('bAchP').onclick = () => achOpen();
$('bAchX').onclick = () => achClose();
/* Esc: closes the page (first, before the night's own Esc handling sees it) */
addEventListener('keydown', e => {
  if (e.code != 'Escape' || $('ach').hidden || (typeof DLG != 'undefined' && DLG.on)) return;
  e.preventDefault(); e.stopImmediatePropagation(); achClose();
}, true);
/* the night carried on (the pause screen closed under it, a new screen came up): the page goes with it */
setInterval(() => { if (!$('ach').hidden && G.phase != 'menu' && $('pause').hidden) achClose() }, 300);
achBtnSync();

/* ---------- the toast ----------
   Unlocks that come together (the end of a night brings ten at once) are gathered into ONE card: the biggest
   one's name, and how many came with it. Never more than a card at a time, never over the sunrise, never over a
   friend's invite (in the menus they make one pile: 95e-notices). Settings (game tab): pop-ups during the
   night, only after it, or off; the bell on or off. With the Achievements page open the page itself shows them. */
/* how much a moment matters: the monster's fall and the rare ones go first and give the card its name */
const ACH_BIG = new Set(['t_kill', 't_kgun', 't_krev', 't_kaxe', 't_kstick', 'x_fist', 'x_david', 't_ridic', 'm_sweep', 's_last', 's_all', 'n_achall', 'e_rim']);
const achRank = a => ACH_BIG.has(a.id) ? 3 : a.hid ? 2 : a.n ? 1 : 0;
function achToast(a) {
  const mode = S.achT || 'on';
  if (mode == 'off') return;
  if (!$('ach').hidden) { if (S.achSnd !== false) achChime(); return }   // the page shows it (marked New)
  /* it would say at once that somebody is dead (owner message 480): this card comes when your night is over */
  if (ACHP.quiet && G.phase == 'play' && G.me && alive(G.me)) { (ACHP.late || (ACHP.late = [])).push(a); return }
  ACHP.q.push(a);
  achToastPump();
}
/* what is earned in f is earned now, and its card waits */
function achQuiet(f) { ACHP.quiet = 1; try { return f() } finally { ACHP.quiet = 0 } }
/* can a card come up now? Not during the sunrise or a cutscene, not over your stats while you change them on a phone, not in a night when the player wants them after it */
function achToastOK() {
  if (G.phase == 'rise' || G.phase == 'cut') return false;
  if ((S.achT || 'on') == 'end' && G.phase == 'play') return false;
  /* falling off the world: that view first (21c rimFallCam) */
  if (G.phase == 'play' && G.me && !alive(G.me) && (G.me.deadT || 0) < 11 && rimOver(G.me.pos)) return false;
  /* a phone shows one card at a time (95e-notices): a friend's card first */
  if (noteMenus() && noteSmall() && (NC.list.length || DLG.on || !$('chP').hidden)) return false;
  /* you are writing on the phone in your hand (96h): not over that on a small screen; when it is put away */
  if (PH.st == 'type' && noteSmall()) return false;
  /* on a phone the character screen has no room for it: it would lie over the stats you are watching, or over the
     choices. It comes when you are done there */
  if (!$('cust').hidden && (innerWidth < 700 || innerHeight < 501)) return false;
  return true;
}
function achToastPump() {
  if (ACHP.late && !(G.phase == 'play' && G.me && alive(G.me))) { ACHP.q.push(...ACHP.late); ACHP.late = null }
  if (ACHP.showing || !ACHP.q.length || ACHP.gT) return;
  if (!$('ach').hidden) { ACHP.q = []; return }
  if (!achToastOK()) return;
  /* a short breath first, so a burst of unlocks lands in one card */
  ACHP.gT = setTimeout(() => { ACHP.gT = 0; achToastNext() }, 220);
}
setInterval(achToastPump, 400);
function achToastNext() {
  const B = ACHP.q.splice(0), T = $('achT');
  if (!B.length || !$('ach').hidden) { ACHP.showing = 0; return }
  if (!achToastOK()) { ACHP.q.unshift(...B); return }   // the sunrise began in the meantime: they wait for the results
  ACHP.showing = 1;
  /* the biggest first (in the order they came among equals) */
  const R = B.map((x, i) => [x, i]).sort((p, q) => achRank(q[0]) - achRank(p[0]) || p[1] - q[1]).map(p => p[0]), a = R[0], more = B.length - 1;
  T.textContent = '';
  const m = el('i', 'achm'); m.innerHTML = achIcon(a, true);
  if (more) m.append(el('em', 'achplus', '+' + more));
  const tx = el('div', 'achtt');
  tx.append(el('span', null, more ? (more + 1) + ' achievements unlocked' : a.hid ? 'Secret unlocked' : 'Achievement unlocked'), el('b', null, a.name));
  if (more) tx.append(el('small', null, 'Also ' + R.slice(1).map(x => x.name).join(', ')));   // cut with … when long
  T.append(m, tx);
  T.setAttribute('aria-label', more ? (more + 1) + ' achievements unlocked: ' + B.map(x => x.name).join(', ') : 'Achievement unlocked: ' + a.name);
  T.classList.remove('out'); T.hidden = false;
  achToastPlace(1);
  if (S.achSnd !== false) achChime();
  const dur = (G.phase == 'play' ? 3200 : 3800) + (more ? 900 : 0);
  clearTimeout(ACHP.tT); clearInterval(ACHP.pT);
  /* friend cards can come and go while it is up: keep it clear of them */
  ACHP.pT = setInterval(achToastPlace, 200);
  ACHP.tT = setTimeout(() => {
    T.classList.add('out');
    setTimeout(() => { clearInterval(ACHP.pT); T.hidden = true; T.classList.remove('out'); setTimeout(() => { ACHP.showing = 0; achToastPump() }, 450) }, 260);
  }, dur);
}
/* in a night: top centre, below the context prompt (#tip). In the menus it is one of the pile (95e-notices) */
function achToastPlace(now) {
  const T = $('achT'); if (T.hidden) return;
  if (noteMenus()) { notePlace(); return }
  if (HUDP.on && G.phase == 'play') return;   // (on a touch screen, in a night: a free place of its own, 86c)
  if (G.phase == 'res' && EN.mode == 'map') { T.style.top = ''; return }   // (over the edge of the map, off the heading: social6-end.css)
  const w = T.offsetWidth, x0 = (innerWidth - w) / 2, x1 = x0 + w;
  let y = 0;
  const avoid = r => { if (r.height > 0 && r.right > x0 - 8 && r.left < x1 + 8) y = max(y, r.bottom + 8) };
  const tip = $('tip'); if (tip && !tip.hidden && G.phase == 'play' && !$('hud').hidden) avoid(tip.getBoundingClientRect());
  const nc = $('nc'); if (nc) for (const c of nc.children) avoid(c.getBoundingClientRect());
  if (!$('cust').hidden) avoid(document.querySelector('#cust .chead').getBoundingClientRect());
  const top = y ? y + 'px' : '';
  if (T.style.top != top) { T.classList.toggle('mv', !now); T.style.top = top }
}
/* the settings for it: Settings, Notifications, under the friends' ones (drawNotify is 95-friends.js) */
{
  const f0 = drawNotify;
  drawNotify = p => {
    f0(p);
    const sv = f => v => { f(v); saveAll() };
    p.append(setHead('Achievements'),
      segCtl('Pop-ups', [['on', 'Right away'], ['end', 'After the night'], ['off', 'Off']], S.achT || 'on', sv(v => S.achT = v),
        {on: 'A small card the moment you unlock one.', end: 'The woods stay clear. The results show what you unlocked.', off: 'You find them on the Achievements page.'}[S.achT || 'on']),
      togCtl('Bell', S.achSnd !== false, sv(v => S.achSnd = v), ['A soft bell with each card.', 'The cards come without a sound.']));
  };
}
/* a soft, low bell, the second note a fourth above */
function achChime() { auBell('ach', [[392, 1, 0, 1.5], [523.25, .79, .14, 1.5]], .07) }
