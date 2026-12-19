/* ===== Achievements: the page, the toast and its sound =====
   The page opens from its own button on the main menu and from the pause screen (over the night, which goes on
   behind it online). Categories down the side (across the top on an upright phone), every achievement as a tile:
   unlocked ones lit in ember with the day they came, locked ones dim with their progress, secret ones as ???.
   Back, Esc, the controller's B and the browser's Back close it (98-back), like the other pages.
   The toast: a small card at the top that says what you unlocked, with a soft bell, one at a time, then gone. */
const ACHP = {cat: 'all', open: [], seen: +store.get('achseen', 0) || 0, q: [], showing: 0};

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
  /* the list: by category, unlocked first (newest first), then the nearest to done, the secrets last */
  const Lst = $('achL'), top = Lst.scrollTop, foc = document.activeElement && Lst.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  Lst.textContent = '';
  const groups = ACHP.cat == 'all' ? ACH_CATS : ACH_CATS.filter(c => c[0] == ACHP.cat);
  for (const [k, name] of groups) {
    const L = ACH.filter(a => a.cat == k);
    const rank = a => achHas(a.id) ? 2e13 + (+ACHS.got[a.id] || 0) : !achShown(a) ? -1 : (p => p ? p[0] / p[1] : 0)(achProg(a));
    L.sort((a, b) => rank(b) - rank(a) || ACH.indexOf(a) - ACH.indexOf(b));
    if (ACHP.cat == 'all') {
      const h = el('h3', 'achh'); h.append(el('span', null, name), el('small', null, L.filter(a => achHas(a.id)).length + ' of ' + L.length)); Lst.append(h);
    }
    const g = el('div', 'achg2');
    for (const a of L) g.append(achTile(a));
    Lst.append(g);
  }
  Lst.scrollTop = top;
  if (foc) { const t = Lst.querySelector('[data-id="' + foc + '"]'); t && t.focus({preventScroll: true}) }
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

/* ---------- the toast ---------- */
function achToast(a) {
  ACHP.q.push(a);
  if (!ACHP.showing) achToastNext();
}
function achToastNext() {
  const a = ACHP.q.shift(), T = $('achT');
  if (!a) { ACHP.showing = 0; return }
  ACHP.showing = 1;
  T.textContent = '';
  const m = el('i', 'achm'); m.innerHTML = achIcon(a, true);
  const tx = el('div', 'achtt'); tx.append(el('span', null, a.hid ? 'Secret unlocked' : 'Achievement unlocked'), el('b', null, a.name));
  T.append(m, tx);
  /* out of the way of the context prompt at the top of the screen in a night */
  const tip = $('tip'), tr = tip && !tip.hidden && G.phase != 'menu' ? tip.getBoundingClientRect() : null;
  T.style.marginTop = tr && tr.height ? (tr.bottom + 6) + 'px' : '';
  T.classList.remove('out'); T.hidden = false;
  achChime();
  const dur = G.phase == 'play' ? 3200 : 3800;
  clearTimeout(ACHP.tT);
  ACHP.tT = setTimeout(() => { T.classList.add('out'); setTimeout(() => { T.hidden = true; T.classList.remove('out'); setTimeout(achToastNext, 350) }, 260) }, dur);
}
/* a soft, low bell: three partials of a struck bowl, the second note a fourth above (quiet, through the master volume) */
function achChime() {
  try {
    const c = AU.ctx; if (!c || c.state != 'running' || !AU.m) return;
    const t0 = c.currentTime + .02;
    const ring = (t, f, v) => {
      for (const [k, g, d] of [[1, 1, 1.5], [2.76, .32, .7], [5.4, .12, .35]]) {
        const o = c.createOscillator(), e = c.createGain();
        o.type = 'sine'; o.frequency.value = f * k;
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * g, t + .006); e.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(e); e.connect(AU.m); o.start(t); o.stop(t + d + .05);
      }
    };
    ring(t0, 392, .07); ring(t0 + .14, 523.25, .055);
  } catch (e) {}
}
