/* ===== Quick build: the pop-up of the character screen (owner message 141, docs/work/char-simple.md) =====
   The page itself is the sliders and the options. Everything that makes a whole person at once is in here, one tap away:
   - Build a simple one: six short questions with a picture for each answer, then the finished person;
   - Ready-made: the people of BUILDS (39-stats);
   - Random: the body or the whole person, rolled as often as you like.
   It lies over the panel of sliders only, so the person and their stats stay in view and change with every tap, and the
   page under it never moves. It is one of the game's own dialogs (96-dialog): Back, Escape and the controller's B go one
   step back and out of it at the start, exactly as they do elsewhere.
   While it is open the person is only tried on (QB.ap). ME.ap, what is saved and what others see do not change until Done
   or Wear it, so Cancel, a lost connection or a closed tab leave exactly who it was. */
const QB = {on: false, ap: null, base: null, way: '', step: 0, A: {}, seed: 0, look: 0, box: null, offer: null, btn: null};
/* who the character screen shows right now: the one being tried on, else yours (93b-stats-panel reads this) */
const custAp = () => QB.ap || ME.ap;

/* ---------- the questions ----------
   k: what it decides (qbPerson); the answers: [word, picture]. The middle answer is also what skipping gives */
const QB_Q = [
  {k: 'who', t: 'Who?', a: [['Woman', 'woman'], ['Man', 'man']]},
  {k: 'tall', t: 'How tall?', a: [['Short', 'short'], ['Average', 'middle'], ['Tall', 'tall']]},
  {k: 'pow', t: 'Fast or strong?', a: [['Fast', 'fast'], ['Both', 'both'], ['Strong', 'strong']]},
  {k: 'grit', t: 'Quiet or tough?', a: [['Quiet', 'quiet'], ['Both', 'b1'], ['Tough', 'tough']]},
  {k: 'wits', t: 'How sharp?', a: [['Carefree', 'head1'], ['Average', 'head2'], ['Sharp', 'head3']]},
  {k: 'dress', t: 'Dressed for?', a: [['Sneaking', 'dark'], ['The cold', 'warm'], ['Danger', 'guard']]},
];
/* The person the answers so far describe. A: {who, tall, pow, grit, wits, dress}, each the number of the answer, or
   nothing (not asked yet, or skipped: the middle, in plain clothes). seed: the little differences between two people who
   answer the same; look: face, hair and colours. Each answer has its own dice, so changing one leaves the rest alone.
   Always a person within their points (39-stats ptsOf), with every point spent. What was not asked stays: the kit */
function qbPerson(A, seed, look, base) {
  const dice = n => rng(seed + n * 7919), off = (n, j) => (dice(n)() * 2 - 1) * j, lean = k => (A[k] ?? 1) - 1;
  const pw = lean('pow'), gr = lean('grit'), wi = lean('wits'), tl = lean('tall'), o = {...base};
  o.sx = A.who == null ? (dice(1)() < .5 ? 1 : 0) : A.who == 0 ? 1 : 0;
  o.h = hOfTall(1 + TALL_SPAN * (tl * .56 + off(2, .12)), o);
  o.b = clamp(pw * .42 + gr * .38 + off(3, .08), -1, 1);
  o.wi = wi * .6 + off(4, .1);
  /* feats: from two in each, towards what was asked for and away from its opposite; the rest of the points fill the others */
  const f = Object.fromEntries(FEAT.map(q => [q[0], 2])), up = [], down = [], r = dice(5), more = () => r() < .5 ? 3 : 2;
  if (pw < 0) { f.sp += 3; f.sta++; f.str = 0; up.push('sp'); down.push('str') }
  if (pw > 0) { f.str += more(); f.sp = 0; up.push('str'); down.push('sp') }
  if (gr < 0) { f.ft++; f.ey++; f.tg = 0; down.push('tg') }
  if (gr > 0) { f.tg += more(); f.ft--; up.push('tg') }
  if (wi > 0) f.ey++; if (wi < 0) f.sta++;
  const K = FEAT.map(q => q[0]).filter(k => !up.includes(k)), free = K.filter(k => !down.includes(k));
  const a = free[floor(r() * free.length)], b = free[floor(r() * free.length)]; f[a]++; f[b]--;
  const sum = () => FEAT.reduce((s, q) => s + f[q[0]], 0), max = ptsOf(o), best = L => L.reduce((x, k) => f[k] > f[x] ? k : x), least = L => L.reduce((x, k) => f[k] < f[x] ? k : x);
  for (const k in f) f[k] = clamp(f[k], 0, 5);
  while (sum() > max) f[best(K.some(k => f[k] > 0) ? K : up)]--;
  while (sum() < max) f[least(free)]++;
  Object.assign(o, f, qbLook(o.sx, A.dress, look));
  return cleanAp(o);
}
/* face, hair, colours and clothes. dress: 0 dark and quiet, 1 warm, 2 well protected, nothing: a shirt and trousers */
function qbLook(sx, dress, look) {
  const r = rng(look), pk = a => a[floor(r() * a.length)], i = n => floor(r() * n), H = APN.hair.length, extra = [...Array(max(0, H - 6)).keys()].map(k => k + 6);
  const o = {sk: i(SKINC.length), hc: i(7), hair: pk(sx ? [2, 3, 3, 4, 4, 5, ...extra] : [0, 1, 2, 2, 5, 5, ...extra]), beard: pk([0, 0, 1, 2, 2, 3])};
  /* the same number of dice for every way of dressing, so another answer keeps the face */
  const q = [r(), r(), r(), r(), r(), r(), r(), r()], of = (n, a) => a[floor(q[n] * a.length)], any = n => [...Array(n).keys()];
  const col = {c1: of(0, any(CLOTH.length)), pc: of(1, any(TROU.length)), tc: of(2, any(CLOTH.length)), bc: of(3, any(CLOTH.length)), oc: of(4, [0, 1, 2, 3, 4, 5, 6])};
  const wear = dress == 0 ? {c1: of(0, [1, 3, 11]), pc: of(1, [2, 4, 7]), tc: of(2, [1, 3, 11]), bc: of(3, [1, 3, 11]), top: 3, ol: of(5, [3, 3, 0]), hat: of(6, [3, 3, 1]), f: of(7, [0, 1, 4]), sc: 0, sh: 1}
    : dress == 1 ? {top: of(5, [1, 2]), ol: 5, hat: of(6, [5, 5, 1]), f: of(7, [0, 0, 1]), sc: 1, sh: of(5, [0, 2])}
    : dress == 2 ? {top: 0, ol: of(5, [0, 0, 3]), hat: 6, f: of(6, [2, 2, 3]), sc: 0, sh: 2}
    : {top: of(5, any(APN.top.length)), ol: 0, hat: of(6, [0, 0, 0, 1, 2, 8]), f: of(7, [0, 0, 0, 5]), sc: 0, sh: of(5, [0, 2])};
  return {...o, ...col, ...wear};
}

/* ---------- what a person is good at, in symbols ----------
   Named as in "Your stats", read from the same numbers. ap against an average person carrying the same (bare: and wearing
   the same, for the ready-made people, who are only a body). Returns {up: [stat...], down: [...]}, the biggest first.
   QB_BIG: how much of a difference is a big one for this stat (a tenth faster is a lot, a tenth louder is not) */
const QB_BIG = {speed: .1, stamina: .22, health: .25, strength: .28, footing: .22, night: .22, hearing: .25, hide: .28, noise: .18, heat: .3, guard: 30};
const QB_SYM = {
  speed: '<circle cx="15.500" cy="4.200" r="1.900"/><path d="M13.600 8.200 9.600 12l3.800 2.600-1.600 5.600M13.600 8.200l2.600 3 3.400.4M13.600 8.200 9.400 7.400 6.600 10M9.800 14.400 8 17.200H4"/>',
  stamina: '<path d="M13 3 5.500 13.500H11L10 21l8-11h-5.500z"/>',
  health: '<path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z"/>',
  strength: '<path d="M8 12h8M5.500 7.500v9M8 6v12M16 6v12M18.500 7.500v9M3 10.500v3M21 10.500v3"/>',
  footing: '<path d="M8 3.500h5.500v8c3 .8 6 2 6.500 5V19H6.500c0-3 1.500-5 1.500-8zM6.500 19v1.500H20V19"/>',
  night: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
  hearing: '<path d="M7.500 9a5 5 0 0 1 10 .3c0 3.700-3 4.200-3.700 7-.5 2-1.600 3.700-3.500 3.700A2.800 2.800 0 0 1 7.500 17"/><path d="M10.500 9.500a2 2 0 0 1 4 0c0 1.700-2 1.800-2 3.700"/>',
  hide: '<path d="M5 19C5 10 10 5 19.500 4.500 19.500 14 14 19 8 18M5 20.500 13 11.500"/>',
  noise: '<path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4z"/><path d="M15.500 9.200a4 4 0 0 1 0 5.600M18 6.700a7.500 7.500 0 0 1 0 10.600"/>',
  heat: '<path d="M7 20c-2.500-2.700 2-4.300 0-8s1-5 0-8M12 20c-2.500-2.700 2-4.300 0-8s1-5 0-8M17 20c-2.500-2.700 2-4.300 0-8s1-5 0-8"/>',
  guard: '<path d="M12 3.500 5 6v5.500c0 4.300 2.800 7.300 7 9 4.200-1.700 7-4.700 7-9V6z"/>',
  even: '<path d="M5 9.500h14M5 14.500h14"/>',
};
const qbSvg = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
function qbTraits(ap, bare) {
  const kit = kitOfAp(ap), P = heroStats(ap, kit).by, Z = heroStats(bare ? {...ap, h: hOfTall(1, ap), b: 0, wi: 0, ...featsOf(AP0)} : {...AP0, st: ap.st, sg: ap.sg, so: ap.so}, kit).by, L = [];
  for (const k in QB_SYM) {
    const s = P[k]; if (!s) continue;
    const d = (s.total - Z[k].total) / (k == 'guard' ? 1 : Z[k].total) / QB_BIG[k]; if (abs(d) > .2) L.push({k, name: s.name, more: d > 0, good: (d > 0) != statLower(s), d: abs(d)});
  }
  L.sort((a, b) => b.d - a.d);
  return {up: L.filter(x => x.good), down: L.filter(x => !x.good)};
}
const QB_ARROW = {up: '<path d="M5 1.2 9 5.6H6.500V9h-3V5.600H1z"/>', down: '<path d="M5 8.800 1 4.400h2.500V1h3v3.400H9z"/>'};
/* the few biggest, each a symbol, its name and an arrow (which way the number goes; solid is better, hollow is worse) */
function qbTraitRow(ap) {
  const box = el('div', 'qbt'), T = qbTraits(ap), L = [...T.up.slice(0, 3), ...T.down.slice(0, 2)];
  for (const x of L) {
    const r = el('span', x.good ? 'good' : 'bad'); r.innerHTML = qbSvg(QB_SYM[x.k]); r.append(el('b', null, x.name));
    const a = el('i'); a.innerHTML = '<svg viewBox="0 0 10 10" aria-hidden="true">' + QB_ARROW[x.more ? 'up' : 'down'] + '</svg>'; a.append(el('u', 'said', x.good ? 'better' : 'worse')); r.append(a); box.append(r);
  }
  if (!L.length) { const r = el('span'); r.innerHTML = qbSvg(QB_SYM.even); r.append(el('b', null, 'Average')); box.append(r) }
  return box;
}

/* ---------- pictures ----------
   The figures of 93c-quick-art, side by side on one ground (wide: room for the widest of a row of pictures, so that they
   are all to one scale): they are shapes in the page, so there is nothing to wait for */
/* protected: a shield before the chest */
const QB_SHIELD = '<path class="aw" style="fill:#160f0ad9" d="M8-140c9 7 17 9 25 9 0 26-6 41-25 51-19-10-25-25-25-51 8 0 16-2 25-9z"/>';
function qbArt(N, wide = 0) {
  if (!Array.isArray(N)) N = [N];
  const h = /^head(\d)$/.exec(N[0]);
  if (h) {
    /* how much this head hears: the same head, with one to three waves reaching it */
    const [, , a, m, l] = QB_ART.middle; let w = '';
    for (let i = 0; i < +h[1]; i++) { const r = 32 + i * 12; w += `M${(r * .8).toFixed(1)} ${(-162 - r * .6).toFixed(1)}a${r} ${r} 0 0 1 0 ${(r * 1.2).toFixed(1)}M${(-r * .8).toFixed(1)} ${(-162 - r * .6).toFixed(1)}a${r} ${r} 0 0 0 0 ${(r * 1.2).toFixed(1)}` }
    return `<svg class="qba" viewBox="-60 -196 120 118" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><linearGradient id="qbF" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="qbM" maskUnits="userSpaceOnUse" x="-60" y="-200" width="120" height="118"><rect x="-60" y="-200" width="120" height="118" fill="url(#qbF)"/></mask></defs><g mask="url(#qbM)"><path class="a0" d="${a}"/><path class="a1" d="${m}"/><path class="a2" d="${l}"/></g><path class="aw" d="${w}"/></svg>`;
  }
  const gap = 12, W = N.reduce((s, n) => s + QB_ART[n][0], 0) + gap * (N.length - 1); let x = -W / 2, s = '';
  for (const n of N) { const [w, , a, m, l] = QB_ART[n]; s += `<g transform="translate(${(x + w / 2).toFixed(1)})"><ellipse cx="0" cy="0" rx="${(w * .62).toFixed(1)}" ry="5"/><path class="a0" d="${a}"/><path class="a1" d="${m}"/><path class="a2" d="${l}"/>${n == 'guard' ? QB_SHIELD : ''}</g>`; x += w + gap }
  const V = max(96, W + 16, wide + 16);
  return `<svg class="qba" viewBox="${(-V / 2).toFixed(1)} -216 ${V.toFixed(1)} 223" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${s}</svg>`;
}

/* ---------- trying someone on ----------
   The person in the scene and the stats show ap (null: your own again). Clothes change with the same wipe as on the page,
   and what they hold is put away and taken out by hand */
function qbTry(ap) {
  const c = menuChar(), was = custAp(); QB.ap = ap; const now = custAp();
  if (c) {
    if (now.st != was.st || MENU.swap && MENU.swap.st != now.st) { if (MENU.swap) { MENU.swap = null; c.act = c.useP = null } menuSwapKit(now.st) }
    const F = lookFields(), wipe = F.some(f => f.type != 'slider' && WIPE_GROUPS.includes(f.group) && now[f.k] !== was[f.k]);
    if (wipe && !MENU.wipe) menuWipe(was);
    c.ap = now; if (now.sg != was.sg) menuHeadGear(c);
  }
  statsUI();
}
/* what stays yours whatever the dice say: which hand is your best one (once there is such a choice) */
const qbMine = ap => 'lh' in ME.ap ? cleanAp({...ap, lh: ME.ap.lh}) : ap;
function qbRoll(all) {
  const o = custAp();
  qbTry(all ? qbMine(randAp(random, 1)) : cleanAp({...o, ...randBody(random, 1, o.sx)}));   // height, build, wits and every point; or all of it
  if (typeof achGet == 'function') achGet('l_rand');   // achievements (96b-ach)
}
const qbSimple = () => qbTry(qbPerson(QB.A, QB.seed, QB.look, ME.ap));

/* ---------- in and out ---------- */
function qbOpen(way = '') {
  if (QB.on || G.phase != 'menu' || $('cust').hidden) return;
  if (CUST.more) { custMore(false); $('bMore').focus({preventScroll: true}) } qbOfferOff();   // (the focus comes back there)
  Object.assign(QB, {on: true, ap: null, base: ME.ap, way, step: 0, A: {}});
  qbSeeds();
  QB.box = el('div', 'qb');
  /* the page under it is out of reach but still there; the numbers beside the person mark changes with arrows */
  const w = $('dlg'); w.classList.add('qbw'); qbPlace(); document.querySelector('#cust .cpanel').inert = true; $('spanel').classList.add('qb');
  MENU.view = 'body'; MENU.spinT = 0;
  qbDraw(true);
  if (!dlgOpen({title: qbTitle(), body: QB.box, buttons: [], cls: 'quick', focus: DEV == 'touch' ? null : qbFirst(), back: qbBack, outside: () => { if (!QB.ap && !QB.way) dlgCancel() }, closed: qbClosed})) qbClosed();
}
const qbSeeds = () => { QB.seed = floor(random() * 1e9); QB.look = floor(random() * 1e9) };
/* closed by anything but Done or Wear it: your own person again */
function qbClosed() {
  if (!QB.on) return;
  QB.on = false; if (QB.ap) qbTry(null);
  $('dlg').classList.remove('qbw'); document.querySelector('#cust .cpanel').inert = false; $('spanel').classList.remove('qb');
  MENU.view = MENU.mode == 'cust' ? TAB_CAM[CUST.tab] : 'home'; QB.box = null;
}
/* Done: the one tried on is yours, as one change that Undo takes back */
function qbKeep() {
  const ap = QB.ap; QB.ap = null;
  if (ap) {
    CUST.pushT = 0; setAp(ap);
    /* setAp keeps feats and height that were chosen before when only the body changes; here all of it was chosen */
    if (JSON.stringify(ME.ap) != JSON.stringify(ap)) { ownAp(ap, featsOf(ap)); const c = menuChar(); if (c) c.ap = ME.ap; custValues(); statsUI() }
  }
  dlgClose();
}
/* Change details: straight to the sliders, with this person */
function qbDetails() {
  CUST.tab = 'body'; qbKeep(); custUI(); $('cbody').scrollTop = 0; MENU.view = 'body';
  const i = $('cbody').querySelector('.cf.sl input'); if (i && DEV != 'touch') i.focus({preventScroll: true});
}
/* Wear it: that is who you are, back to the main menu */
function qbWear() { qbKeep(); closeCust() }
/* one step back inside the pop-up; false when there is nowhere to go back to (then it closes: Cancel) */
function qbBack() {
  if (!QB.way) return false;
  if (QB.way == 'simple' && QB.step) QB.step--; else QB.way = '';
  qbDraw(); return true;
}
/* your look changed from outside while this was open (signing in, a newer one from the server): start again from that one */
function qbSync() {
  if (!QB.on) return;
  if (ME.ap !== QB.base) { QB.base = ME.ap; QB.ap = null; QB.way = ''; QB.A = {}; qbDraw(); statsUI() }
  else if (QB.ap) { const ap = QB.ap; QB.ap = null; qbTry(ap) }
}
/* over the panel of sliders, wherever that is (at the side, or a sheet at the foot of an upright phone); if the character
   screen goes away under it (a game starts), it goes too */
function qbPlace() {
  const r = restRect(document.querySelector('#cust .cpanel')), s = $('dlg').style;
  if (!r.width || !r.height) { if (QB.on && DLG.on && DLG.on.o.closed == qbClosed) dlgClose(true); return }
  s.setProperty('--qx', r.left + 'px'); s.setProperty('--qy', r.top + 'px'); s.setProperty('--qw', r.width + 'px'); s.setProperty('--qh', r.height + 'px');
}
if (typeof ResizeObserver != 'undefined') new ResizeObserver(() => { qbOfferOff(true); if (QB.on) qbPlace() }).observe(document.querySelector('#cust .cpanel'));

/* ---------- the screens ---------- */
const qbTitle = () => QB.way == 'ready' ? 'Ready-made' : QB.way == 'random' ? 'Random' : QB.way == 'simple' ? (QB_Q[QB.step] ? QB_Q[QB.step].t : 'Your person') : 'Quick build';
/* where keys and the controller start: the answer given before, else the first thing to press */
const qbFirst = () => QB.box.querySelector('.qbm [aria-pressed=true]') || QB.box.querySelector('.go') || QB.box.querySelector('.qbm button');
/* built: before the dialog is up (it sets the title and the focus itself) */
function qbDraw(built) {
  const d = QB.box, m = el('div', 'qbm'), f = el('div', 'qbf'); d.textContent = '';
  d.dataset.way = QB.way || 'home'; if (QB.way == 'simple') d.dataset.way = QB_Q[QB.step] ? 'ask' : 'end';
  const back = el('button', 'back qbb1'); back.innerHTML = svg('back'); back.setAttribute('aria-label', 'Back'); back.hidden = !QB.way; back.onclick = qbBack;
  const x = el('button', 'txt qbx', 'Cancel'); x.onclick = () => { if (DLG.on) { DLG.on.cancelled = 1; dlgClose() } };
  d.append(back, m, f, x);
  const done = () => { const b = el('button', 'big', 'Done'); b.onclick = qbKeep; b.disabled = !QB.ap; f.append(b); return b };
  ({'': qbHome, ready: qbReady, random: qbRandom, simple: QB_Q[QB.step] ? qbAsk : qbEnd})[QB.way](m, f, done);
  f.hidden = !f.childElementCount;
  if (built) return;
  $('dlgT').textContent = qbTitle();
  if (DEV != 'touch') { const e = qbFirst(); e && e.focus({preventScroll: true}) }
  else { const t = $('dlgT'); t.tabIndex = -1; t.focus({preventScroll: true}) }   // a screen reader reads the new question
}
/* a big button with a picture */
function qbCard(cls, art, name, fn) { const b = el('button', 'qbc' + (cls ? ' ' + cls : '')); b.innerHTML = art; b.append(el('b', null, name)); b.onclick = fn; return b }
const QB_DICE = '<svg class="qbd" viewBox="0 0 60 48" aria-hidden="true"><g transform="rotate(-12 20 27)"><rect x="6" y="13" width="28" height="28" rx="6"/><path d="M13 20h.01M27 20h.01M20 27h.01M13 34h.01M27 34h.01"/></g><g transform="rotate(14 43 18)"><rect x="33" y="8" width="20" height="20" rx="4.500"/><path d="M38.500 13.500h.01M43 18h.01M47.500 22.500h.01"/></g></svg>';
/* the three ways, the guided one first and biggest */
function qbHome(m, f, done) {
  const go = w => () => { QB.way = w; QB.step = 0; if (w == 'simple') { QB.A = {}; qbSeeds() } qbDraw() };
  m.append(qbCard('go', qbArt(['woman', 'fast', 'tough']), 'Build a simple one', go('simple')), qbCard('', qbArt(['b4', 'b5']), 'Ready-made', go('ready')), qbCard('', QB_DICE, 'Random', go('random')));
  if (QB.ap) done();
}
function qbReady(m, f, done) {
  const B = BUILDS.map((b, i) => {
    const c = qbCard('', qbArt('b' + i), b.n, () => { qbTry(apOfBuild(b, custAp())); ok.disabled = false; mark() });
    const T = qbTraits(apOfBuild(b, AP0), 1).up.slice(0, 3), s = el('span', 'qbs'); s.innerHTML = T.length ? T.map(x => qbSvg(QB_SYM[x.k])).join('') : qbSvg(QB_SYM.even);
    const say = T.length ? T.map(x => x.name).join(', ') : 'Average'; s.title = say; c.append(s); c.setAttribute('aria-label', b.n + ': ' + say); m.append(c); return {b, c};
  });
  const ok = done();
  /* the one you are right now, if you are one of them */
  const mark = () => { const o = custAp(); for (const {b, c} of B) { const a = apOfBuild(b, o); c.setAttribute('aria-pressed', FEATK.every(k => a[k] == o[k]) && abs(tallOf(a) - tallOf(o)) < .004 && abs(a.b - o.b) < .01 && abs(a.wi - (o.wi || 0)) < .01) } };
  mark();
}
function qbRandom(m, f, done) {
  let row = qbTraitRow(custAp());
  const roll = all => () => { qbRoll(all); const r = qbTraitRow(custAp()); row.replaceWith(r); row = r; ok.disabled = false; for (const d of m.querySelectorAll('.qbd')) { d.classList.remove('roll'); void d.getBoundingClientRect(); } (all ? b2 : b1).firstElementChild.classList.add('roll') };
  const b1 = qbCard('', QB_DICE, 'Body', roll(0)), b2 = qbCard('', QB_DICE, 'Whole person', roll(1));
  m.append(b1, b2, row); const ok = done();
}
function qbAsk(m, f) {
  const q = QB_Q[QB.step], next = v => () => { if (v == null) delete QB.A[q.k]; else QB.A[q.k] = v; QB.step++; qbSimple(); qbDraw() };
  m.classList.toggle('two', q.a.length == 2);
  const wide = max(...q.a.map(([, a]) => QB_ART[a] ? QB_ART[a][0] : 0));
  q.a.forEach(([n, a], i) => { const b = qbCard('', qbArt(a, wide), n, next(i)); b.setAttribute('aria-pressed', QB.A[q.k] === i); m.append(b) });
  const dots = el('div', 'qbo'); dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', 'Question ' + (QB.step + 1) + ' of ' + QB_Q.length);
  QB_Q.forEach((_, i) => dots.append(el('i', i < QB.step ? 'was' : i == QB.step ? 'on' : '')));
  const skip = el('button', 'txt', 'Skip'); skip.onclick = next(null); f.append(dots, skip);
}
function qbEnd(m, f) {
  let row = qbTraitRow(custAp());
  const b = el('button', 'sm ico'); b.innerHTML = svg('dice'); b.append(el('span', null, 'New look'));
  b.onclick = () => { QB.look = floor(random() * 1e9); qbSimple(); const r = qbTraitRow(custAp()); row.replaceWith(r); row = r; if (typeof achGet == 'function') achGet('l_rand') };
  m.append(row, b);
  const c = el('button', 'sm', 'Change details'), w = el('button', 'big go', 'Wear it'); c.onclick = qbDetails; w.onclick = qbWear; f.append(c, w);
}

/* the way in: one button at the top of Body */
function qbButton() {
  const b = el('button', 'qbb'); QB.btn = b; b.setAttribute('aria-haspopup', 'dialog');
  b.innerHTML = qbSvg('<circle cx="9" cy="7" r="3.200"/><path d="M3 20c.4-4.600 2.600-7.200 6-7.200 1.300 0 2.500.4 3.400 1.100"/><path d="M17.500 10.500l1.400 3.600 3.600 1.400-3.600 1.400-1.400 3.600-1.400-3.600-3.600-1.400 3.600-1.400z"/>');
  b.append(el('span', null, 'Quick build')); b.onclick = () => qbOpen(); return b;
}

/* ---------- offered once ----------
   The first time somebody opens this screen with the person the game rolled for them, a small note under the button offers
   to build one. It shows once ever, whatever is done with it. qb0: that first person, as they were (0: shown) */
if (store.get('apw', null) == null && store.get('qb0', null) == null) store.set('qb0', JSON.stringify(ME.ap));
function qbOffer() {
  const at = QB.btn; if (!at || !at.isConnected || QB.offer || store.get('qb0', 0) !== JSON.stringify(ME.ap)) return;
  store.set('qb0', 0);
  const n = QB.offer = el('div', 'qbn'), go = el('button', 'big', 'Start'), no = el('button', 'txt', 'Not now'); n.setAttribute('role', 'group'); n.setAttribute('aria-label', 'Quick build');
  go.onclick = () => qbOpen('simple'); no.onclick = () => { qbOfferOff(); if (DEV != 'touch') at.focus({preventScroll: true}) };
  n.append(el('p', null, 'Your person in six taps'), no, go); $('cust').append(n);
  /* the panel and the button may still be sliding in: where they will be, not where they are */
  const P = document.querySelector('#cust .cpanel'), z = restRect(P);
  n.style.left = z.left + at.offsetLeft + 'px'; n.style.top = z.top + at.offsetTop + at.offsetHeight + 9 + 'px'; n.style.width = at.offsetWidth + 'px'; QB.offerAt = innerWidth + 'x' + innerHeight;
}
/* resized: only when the screen really is another one than it was placed for */
function qbOfferOff(resized) { if (!QB.offer || resized && QB.offerAt == innerWidth + 'x' + innerHeight && !$('cust').hidden) return; QB.offer.remove(); QB.offer = null }
addEventListener('pointerdown', e => { if (QB.offer && !e.target.closest('.qbn')) qbOfferOff() }, true);
