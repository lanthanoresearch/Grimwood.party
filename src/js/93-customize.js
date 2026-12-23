/* ===== Character screen =====
   Built only from LOOK_FIELDS (every appearance field, described for the UI) and FEAT (feats), so new fields appear
   here by themselves.
   One list per kind of thing (owner message 134): whoever looks for a hat goes to Head, and every hat is there, the
   ordinary ones and then the power items (39e-wear-rules): you pick one of each. The camera frames what you are
   changing, your person wears what you are looking at (lookAp), and you can drag to turn them. Every choice is a name and nothing more (owner message 108): what it does shows in
   your stats beside them, as it changes (93b-stats-panel). */

/* until the appearance data ships its own LOOK_FIELDS, the same description built from APN/APM */
const LOOK_FALLBACK = [
  /* the three that shape what you can do (39-stats BODY_K). get/put: the slider shows the true height whatever the body */
  {k: 'h', name: 'Height', group: 'body', type: 'slider', min: 1 - TALL_SPAN, max: 1 + TALL_SPAN, step: .001, cam: 'body', get: tallOf, put: hOfTall, mid: 1, fmt: v => fmtHeight(HUMAN_H * v)},
  {k: 'b', name: 'Build', group: 'body', type: 'slider', min: -1, max: 1, step: .05, cam: 'body', mid: 0, fmt: v => wordOf(v, ['Very thin', 'Thin', 'Slim', 'Average', 'Solid', 'Heavy', 'Very heavy'])},
  {k: 'wi', name: 'Wits', group: 'body', type: 'slider', min: -1, max: 1, step: .05, cam: 'body', mid: 0, fmt: v => wordOf(v, ['Very unwary', 'Unwary', 'Carefree', 'Average', 'Alert', 'Sharp', 'Very sharp'])},
  {k: 'sx', name: 'Body', group: 'body', type: 'choice', opts: ['Male', 'Female'], cam: 'body'},
  {k: 'sk', name: 'Skin tone', group: 'body', type: 'colour', opts: SKINC, cam: 'body'},
  {k: 'hair', name: 'Hair', group: 'face', type: 'gear', opts: APN.hair, cam: 'face'},
  {k: 'hc', name: 'Hair colour', group: 'face', type: 'colour', opts: HAIRC, cam: 'face'},
  {k: 'beard', name: 'Facial hair', group: 'face', type: 'gear', opts: APN.beard, cam: 'face', when: ap => !(ap.sx > .5)},
  /* what is worn and carried, a list per kind. list: the choices shown, in order (the others are power items and have a
     list of their own, marked pow, after the ordinary things) */
  {k: 'hat', name: 'Hats', group: 'head', type: 'gear', opts: APN.hat, cam: 'face'},
  {k: 'sg', name: 'Power items', group: 'head', type: 'gear', pow: 1, opts: APN.sg, list: [0, 2], cam: 'face'},
  {k: 'tc', name: 'Hat colour', group: 'head', type: 'colour', opts: CLOTH, cam: 'face', when: ap => ap.hat > 0},
  {k: 'f', name: 'On your face', group: 'mask', type: 'gear', opts: APN.f, list: [0, 5, 6, 7, 1, 8, 2, 3, 4, 9], cam: 'face'},
  {k: 'fg', name: 'Power items: goggles', group: 'mask', type: 'gear', pow: 1, opts: APN.fg, cam: 'face'},
  {k: 'sc', name: 'Round your neck', group: 'mask', type: 'gear', opts: APN.sc, cam: 'face'},
  {k: 'bc', name: 'Scarf and bandana colour', group: 'mask', type: 'colour', opts: CLOTH, cam: 'face'},
  {k: 'top', name: 'Shirt', group: 'top', type: 'gear', opts: APN.top, cam: 'body'},
  {k: 'c1', name: 'Shirt colour', group: 'top', type: 'colour', opts: CLOTH, cam: 'body'},
  {k: 'ol', name: 'Over your shirt', group: 'over', type: 'gear', opts: APN.ol, list: [0, 1, 3, 4, 5, 7], cam: 'body'},
  {k: 'op', name: 'Power items', group: 'over', type: 'gear', pow: 1, opts: APN.op, cam: 'body'},
  {k: 'oc', name: 'Its colour', group: 'over', type: 'colour', opts: OUTC, names: OUTCN, cam: 'body', when: ap => !!(WEAR.ol[ap.ol] || {}).col},
  {k: 'pc', name: 'Trousers', group: 'legs', type: 'colour', opts: TROU, cam: 'feet'},
  {k: 'gl', name: 'Gloves', group: 'hands', type: 'gear', opts: APN.gl},
  {k: 'sh', name: 'Shoes', group: 'feet', type: 'gear', opts: APN.sh, list: [3, 0, 1, 2], cam: 'feet'},
  {k: 'st', name: 'In your hands', group: 'held', type: 'gear', opts: APN.st, list: [1, 0, 4, 2, 3], cam: 'hands'},
  {k: 'hp', name: 'Power items', group: 'held', type: 'gear', pow: 1, opts: APN.hp, cam: 'hands'},
  {k: 'so', name: 'On your belt', group: 'belt', type: 'gear', opts: APN.so, list: [0, 1], cam: 'belt'},
  {k: 'bp', name: 'Power items', group: 'belt', type: 'gear', pow: 1, opts: APN.bp, cam: 'belt'},
];
const lookFields = () => typeof LOOK_FIELDS != 'undefined' && Array.isArray(LOOK_FIELDS) && LOOK_FIELDS.length ? LOOK_FIELDS : LOOK_FALLBACK;
/* the kinds: the name on its button, and in a sentence ("Randomize your hat?") */
const CTABS = [['body', 'Body', 'body and feats'], ['face', 'Face and hair', 'face and hair'], ['head', 'Head', 'head'], ['mask', 'Mask', 'mask and goggles'], ['top', 'Top', 'shirt'], ['over', 'Over it', 'coat'],
  ['hands', 'Hands', 'gloves'], ['legs', 'Legs', 'trousers'], ['feet', 'Feet', 'shoes'], ['held', 'In your hands', 'things in hand'], ['belt', 'Belt', 'belt']];
const TAB_CAM = {body: 'body', face: 'face', head: 'face', mask: 'face', top: 'body', over: 'body', hands: 'gloves', legs: 'feet', feet: 'feet', held: 'hands', belt: 'belt'};
const TAB_IC = {
  body: '<circle cx="12" cy="4.700" r="2.200"/><path d="M12 8c-2.600 0-4 1-4.400 3L7 15M12 8c2.600 0 4 1 4.400 3l.6 4M9.500 8.700V14L9 21M14.500 8.700V14l.5 7M12 14.500V16"/>',
  face: '<path d="M6.500 11c0-4.500 2.300-7 5.500-7s5.500 2.500 5.500 7c0 5-2.700 9-5.500 9s-5.500-4-5.500-9z"/><path d="M6.500 10c3.500-.3 6-1.600 7.200-3.600.7 1.900 2 3.100 3.800 3.600M9.700 12.500h.01M14.300 12.500h.01M10.300 16c1.100.8 2.300.8 3.400 0"/>',
  head: '<path d="M5.500 14.500c-.3-6 2.600-9 6.500-9s6.800 3 6.500 9"/><path d="M2.500 15.500c3.200-1.200 6.300-1.700 9.500-1.700s6.300.5 9.500 1.700c-1.500 2-5 2.700-9.500 2.700s-8-.7-9.500-2.700z"/>',
  mask: '<path d="M5 8.500c2.300-1.700 4.600-2.500 7-2.500s4.700.8 7 2.500c.4 6-2.600 10-7 10s-7.400-4-7-10z"/><path d="M8 11.300c1.100-.8 2.100-.8 3 0M13 11.300c.9-.8 1.900-.8 3 0M9.500 15h5"/>',
  top: '<path d="M8.500 4 4 6.500 2.500 11l3 1L7 10.500V20h10v-9.500l1.500 1.500 3-1L20 6.500 15.500 4c-.7 1.500-2 2.200-3.500 2.200S9.200 5.500 8.500 4z"/>',
  over: '<path d="M9 3.500 5 6 3 19h3.500l1-6v8h9v-8l1 6H21L19 6l-4-2.500M9 3.500 12 8l3-4.500M12 8v13"/>',
  hands: '<path d="M8 12V6.500a1.500 1.500 0 0 1 3 0V11M11 10.500V5a1.500 1.500 0 0 1 3 0v5.500M14 10.500V6.500a1.500 1.500 0 0 1 3 0V14c0 4-2.200 6.500-5.500 6.500-2.800 0-4.200-1.300-5.500-3.700L4.200 13.500a1.400 1.400 0 0 1 2.400-1.400L8 14"/>',
  legs: '<path d="M7 3.500h10l1.500 17h-4.700L12 10.500l-1.800 10H5.500zM7 6.500h10"/>',
  feet: '<path d="M7 3.500h5.500v8c2.500 1.500 5 2 7 3.300 1 .7 1.300 1.700 1.300 3.200H7zM4.500 20.500h16.300M9.500 7H12M9.500 10H12.300"/>',
  held: '<path d="M12 2.500c2.200 2.500 3.300 4 3.300 6a3.300 3.300 0 0 1-6.600 0c0-1.300.8-2.300 1.500-3.400.6.600.9 1.200.9 1.800.8-1.300 1.200-2.600.9-4.400zM10.500 13h3l-.6 8.500h-1.800z"/>',
  belt: '<path d="M2.500 9h6M15.500 9h6M2.500 14.500h6M15.500 14.500h6M8.500 7.500h7V16h-7zM12 11.800h3.500"/><path d="M4.500 14.500v5h4v-5"/>',
};
const BOLT = '<svg class="bolt" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 2 5 13.500h5.500L9 22l9.500-12.500H13z"/></svg>';
/* want: the feats as you chose them, for the look in mine (see wantFeats) */
/* peek: the power fields left off for the moment, because the ordinary things they stand in for are being looked at */
const CUST = {peek: null, last: null, lk: null, sk: null, want: null, mine: null, tab: 'body', undo: [], pushT: 0, more: false};
/* a person at height 1 is this tall, in metres (shown in feet and inches or metres, see 97-units.js) */
const HUMAN_H = 1.76;
/* a slider's place in words: seven of them, the middle one only right at the middle */
const wordOf = (v, W) => W[abs(v) < .06 ? 3 : v < 0 ? v < -.7 ? 0 : v < -.32 ? 1 : 2 : v > .7 ? 6 : v > .32 ? 5 : 4];
const css = c => typeof c == 'string' ? c : 'rgb(' + c.map(v => round(255 * pow(min(1, v * 1.25), 1 / 2.2))).join() + ')';
const fieldsOf = g => lookFields().filter(f => f.group == g);
const visible = f => !f.when || f.when(ME.ap);

/* ---------- open and close ---------- */
function openCust(tab) {
  if (G.phase != 'menu') return;
  audioInit();
  if (tab && TAB_CAM[tab]) CUST.tab = tab;
  CUST.peek = CUST.last = null;
  MENU.mode = 'cust'; MENU.view = TAB_CAM[CUST.tab]; MENU.spinT = 0; MENU.freeT = 0;
  $('mHome').hidden = true; $('cust').hidden = false; $('bHot').hidden = true;
  $('menu').classList.add('cz'); gearSync();
  showAp(); custUI(); $('cbody').scrollTop = 0; statsReset(); statsUI();
  if (DEV == 'pad' || DEV == 'kb') setTimeout(() => { const b = $('ctabs').querySelector('[aria-selected=true]'); b && b.focus() }, 50);
}
function closeCust() {
  MENU.mode = 'home'; MENU.view = 'home'; MENU.spinT = 0; custMore(false);
  CUST.peek = null; $('cust').hidden = true; showAp();
  $('mHome').hidden = false; $('menu').classList.remove('cz'); gearSync();
  ME.name = limitText($('nm').value, NAME_MAX); $('nm').value = ME.name; saveAll();
  if (DEV != 'touch') $('bCust').focus();
}
$('bCust').onclick = () => openCust(); $('bHot').onclick = () => openCust(); $('bCDone').onclick = closeCust;
$('nm').oninput = () => { const v = $('nm').value, l = limitText(v, NAME_MAX); if (Array.from(v).length > NAME_MAX) $('nm').value = Array.from(v).slice(0, NAME_MAX).join(''); ME.name = l; saveAll() };
$('nm').onblur = () => { $('nm').value = ME.name };
$('nm').onkeydown = e => { if (e.key == 'Enter') $('nm').blur() };
$('nm').onfocus = () => { MENU.view = 'face' };

/* called when the look changes from outside (account login, settings closed) */
function menuSync() {
  wantFeats();   // a look from outside: its own feats, not the ones chosen for the last one
  if ($('nm').value != ME.name && document.activeElement != $('nm')) $('nm').value = ME.name;
  CUST.peek = null; showAp(1);
  if (!$('cust').hidden) { custUI(); statsUI() }
}

/* ---------- changing the look ---------- */
/* the look in the picture and in the numbers: what your person wears in a night with power items, or, while you are
   looking at the ordinary things of a kind, with that kind's power item left off */
function lookAp() {
  const L = CUST.lk; if (L && L.of === ME.ap && L.peek === CUST.peek) return L.ap;
  const a = CUST.peek ? {...ME.ap} : ME.ap; for (const f of CUST.peek || []) a[f] = 0; const ap = wornAp(a);
  CUST.lk = {of: ME.ap, peek: CUST.peek, ap}; return ap;
}
/* what hides the things on a page: your person takes it off while you are on it, so that a shirt under a ghillie suit or
   hair under a hat is always in the picture. Only in the picture: your numbers are still those of all you wear */
const LONG_OVER = [1, 2, 5, 6];
const PEEL = {
  /* (a ghillie suit has a hood of its own that covers the hair) */
  face: a => ({hat: 0, sg: 0, f: 0, fg: 0, sc: 0, ...(a.ol == 2 ? {ol: 0} : {})}),
  top: a => ({ol: 0}),
  legs: a => LONG_OVER.includes(a.ol) ? {ol: 0} : null,
  feet: a => LONG_OVER.includes(a.ol) ? {ol: 0} : null,
  /* (the hands empty: a gun held low hangs across the belt) */
  belt: a => ({ol: 0, st: 1}),
};
function seenAp() {
  const w = lookAp(), off = PEEL[CUST.tab] && !$('cust').hidden && PEEL[CUST.tab](w), L = CUST.sk;
  if (!off || Object.keys(off).every(k => (w[k] | 0) == off[k])) return w;
  if (L && L.w === w && L.tab == CUST.tab) return L.ap;
  const ap = {...w, ...off}; Object.defineProperty(ap, '_p', {value: ap});
  CUST.sk = {w, tab: CUST.tab, ap}; return ap;
}
/* the person in the picture takes on the look: clothes change with a wipe, things in the hands by the hands. now: at once */
const WIPE_KEYS = ['gl', 'hat', 'tc', 'f', 'sc', 'bc', 'top', 'c1', 'ol', 'oc', 'pc', 'sh', 'hair', 'hc', 'beard'];
function showAp(now) {
  const c = menuChar(), a = seenAp(), old = c && c.ap; if (!c || old === a) return;
  if (old.st != a.st) now ? (c.ap = a, menuEquip(c, a.st, true)) : menuSwapKit(a.st);
  if (!now && !MENU.wipe && WIPE_KEYS.some(k => old[k] !== a[k])) menuWipe(old);
  c.ap = a; menuHeadGear(c);
}
/* something of this field was picked: it is what you are looking at now */
function custSee(k) {
  const f = lookFields().find(f => f.k == k); if (!f || f.group != CUST.tab) return;
  CUST.last = k;
  if (f.pow) { CUST.peek = null; return }
  /* its own power item, and whatever else would keep it off (goggles, for a hat with a brim) */
  const o = k == 'tc' ? 'hat' : k == 'oc' ? 'ol' : k, off = new Set(NOT_WITH.filter(r => r.off == o && clash(r, ME.ap)).map(r => r.by));
  if (POWER_OF[o] && ME.ap[POWER_OF[o]]) off.add(POWER_OF[o]);
  CUST.peek = off.size ? [...off] : null;
}
const FEATK = FEAT.map(f => f[0]), featsOf = ap => Object.fromEntries(FEATK.map(k => [k, clamp(round(ap[k] ?? 2), 0, 5)]));
/* The feats as you chose them. A body that gets fewer points takes some back (39-stats trimFeats); they are remembered
   here, and in the store, so sliding back returns them. They belong to one look only: when the look is replaced from
   outside this page (signing in, a newer one from the server), what was chosen for the old one is forgotten, with its Undo */
function wantFeats() {
  if (CUST.mine === ME.ap) return CUST.want;
  const first = !CUST.mine, w = first && store.get('apw', null), f = featsOf(ME.ap);
  CUST.mine = ME.ap; CUST.want = f; CUST.undo = [];
  /* the page has just loaded: the remembered feats count if they are what this look was cut down from */
  if (w && typeof w == 'object') { const full = featsOf(w), cut = trimFeats({...ME.ap, ...full}); if (FEATK.every(k => cut[k] == f[k])) CUST.want = full }
  if (!first) store.set('apw', null);
  return CUST.want;
}
/* a look made on this page, with the feats chosen for it */
function ownAp(ap, want) { ME.ap = cleanAp(ap); CUST.want = want; CUST.mine = ME.ap; store.set('apw', want); saveAll() }
function setAp(next, keys) {
  const old = ME.ap, was = {...old, want: {...wantFeats()}};
  next = {...next};
  /* another body with the same height: ap.h is the rig's own scale, which differs (39-stats tallOf) */
  if ((next.sx > .5) != (old.sx > .5) && next.h === old.h) next.h = hOfTall(tallOf(old), next);
  /* the body changed and the feats did not: start again from the feats you chose, and take back only what this body does not get */
  let want = wantFeats();
  if (FEATK.some(k => next[k] !== old[k])) want = featsOf(next); else Object.assign(next, want);
  if (performance.now() - CUST.pushT > 650) { CUST.undo.push(was); if (CUST.undo.length > 60) CUST.undo.shift() }
  CUST.pushT = performance.now();
  ownAp(next, want);
  for (const k of keys || Object.keys(ME.ap).filter(k => ME.ap[k] !== old[k])) custSee(k);
  showAp();
  $('bUndo').disabled = !CUST.undo.length;
  custValues(); statsUI();
}
function custUndo() {
  const a = CUST.undo.pop(); if (!a) return;
  CUST.pushT = performance.now(); const old = ME.ap; ownAp(a, a.want);
  CUST.peek = null; for (const k in ME.ap) if (ME.ap[k] !== old[k]) custSee(k);
  showAp();
  $('bUndo').disabled = !CUST.undo.length; custUI(); statsUI();
}
const tabKeys = t => [...fieldsOf(t).map(f => f.k), ...(t == 'body' ? FEATK : [])];
/* Undo, Randomize and Reset live in a small menu behind the ⋮ button, and Randomize and Reset ask first */
const bodyTab = () => CUST.tab == 'body';
const tabName = () => (CTABS.find(t => t[0] == CUST.tab) || ['', '', 'look'])[2];
function custReset() { const o = {...ME.ap}; for (const k of tabKeys(CUST.tab)) o[k] = AP0[k]; CUST.pushT = 0; setAp(o); custUI() }
function custRand() {
  const r = randAp(random, 1), o = {...ME.ap};
  if (bodyTab()) Object.assign(o, randBody(random, 1, ME.ap.sx));   // height, build, wits and every point; the looks stay
  else for (const k of tabKeys(CUST.tab)) if (k in r) o[k] = r[k];
  CUST.pushT = 0; setAp(o); custUI();
  if (typeof achGet == 'function') achGet('l_rand');   // achievements (96b-ach)
}
function custRandAll() { CUST.pushT = 0; setAp(randAp(random, 1)); custUI(); if (typeof achGet == 'function') achGet('l_rand') }
function custMore(v) {
  v = v ?? !CUST.more; CUST.more = !!v;
  const m = $('cMore'); m.hidden = !v; $('bMore').setAttribute('aria-expanded', !!v);
  if (v) {
    $('bUndo').disabled = !CUST.undo.length;
    custHead();
    if (DEV != 'touch') setTimeout(() => (m.querySelector('button:not(:disabled)') || m).focus({preventScroll: true}), 20);
  }
}
/* "Randomize your look?" with Cancel and Randomize; nothing changes until you say so, and Undo brings it back */
function custAsk(k) {
  custMore(false);
  const t = tabName();
  const Q = {
    rand: bodyTab() ? ['Randomize body and feats?', 'A new height, build, wits and feats. Your looks and clothes stay. You can undo it.', 'Randomize', custRand] : ['Randomize your ' + t + '?', 'Everything under ' + t + ' gets a new random pick. You can undo it.', 'Randomize', custRand],
    reset: ['Reset your ' + t + '?', 'Everything under ' + t + ' goes back to the start. You can undo it.', 'Reset', custReset],
    all: ['Randomize the whole person?', 'Looks, clothes, body and feats all get new random picks. You can undo it.', 'Randomize', custRandAll],
  }[k];
  if (!Q) return;
  /* only ever on a yes: if the question cannot be shown, nothing changes */
  dlgOpen({title: Q[0], text: Q[1], buttons: [['Cancel', 'txt'], [Q[2], 'big', Q[3]]], cls: 'ask'});
}
$('bUndo').onclick = () => { custUndo(); $('bUndo').disabled = !CUST.undo.length; if (!CUST.undo.length) custMore(false) };
$('bReset').onclick = () => custAsk('reset');
$('bRand').onclick = () => custAsk('rand');
$('bDice').onclick = () => custAsk('all');
$('bMore').onclick = e => { e.stopPropagation(); custMore() };
addEventListener('pointerdown', e => { if (CUST.more && !e.target.closest('#cMore,#bMore')) custMore(false) }, true);

/* Nothing moves (owner message 105): changing anything on this page only changes what its numbers and bars say, never the
   height of a row or of the page, or where it is scrolled to. So a line whose words change is one line whatever it says.
   scripts/test-cust-still.mjs drags every slider and presses every choice, and fails on any movement. */

/* ---------- building the panel ---------- */
function custUI() {
  /* the same page as already shown: new values in the same controls, nothing rebuilt */
  if (CUST.page == CUST.tab && $('cbody').childElementCount) { custHead(); custValues(); return }
  UPD.length = 0;
  const tb = $('ctabs'); tb.textContent = '';
  for (const [v, n] of CTABS) {
    if (!fieldsOf(v).length) continue;
    const b = el('button'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + TAB_IC[v] + '</svg>'; b.append(el('span', null, n));
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', v == CUST.tab); b.dataset.v = v;
    b.onclick = () => { if (CUST.tab != v) custGo(v) };
    tb.append(b);
  }
  tb.style.setProperty('--k', tb.childElementCount);
  custHead();
  const d = $('cbody'); d.textContent = ''; d.dataset.tab = CUST.tab;
  if (bodyTab()) d.append(ptsBar(), readyUI());
  for (const f of fieldsOf(CUST.tab)) d.append(f.type == 'gear' ? gearField(f) : fieldUI(f));
  if (bodyTab()) { d.append(el('h4', 'csub', 'Feats')); featsUI(d) }
  CUST.page = CUST.tab;
  custValues(); custMoreBelow();
}
/* to another kind of thing: your person is back in what they wear with power items */
function custGo(v) {
  CUST.tab = v; CUST.peek = CUST.last = null; MENU.view = TAB_CAM[v]; MENU.spinT = 0;
  showAp(); custUI(); statsUI(); $('cbody').scrollTop = 0;
}
function custHead() {
  $('bRandT').textContent = 'Randomize ' + tabName(); $('bResetT').textContent = 'Reset ' + tabName();
  $('bUndo').disabled = !CUST.undo.length;
}
/* more below: the list fades at its foot until you reach its end (nothing changes its place, and only while it scrolls) */
function custMoreBelow() { const c = $('cbody'); c.parentElement.classList.toggle('below', c.scrollHeight - c.clientHeight - c.scrollTop > 6) }
$('cbody').addEventListener('scroll', custMoreBelow, {passive: true});
if (typeof ResizeObserver != 'undefined') new ResizeObserver(custMoreBelow).observe($('cbody'));
/* every control knows how to show the current value */
const UPD = [];
function custValues() { for (const u of UPD) u() }
/* a field that has nothing to change right now (a hat colour with no hat on) keeps its place, dimmed, and says why */
const OFF_WHY = {tc: 'No hat on', oc: 'Nothing to colour', beard: 'Not with this body'};
function fieldUI(f) {
  const r = el('div', 'cf'); r.dataset.k = f.k;
  const head = el('div', 'cfh'), lab = el('span', 'cfl', f.name), val = el('span', 'cfv');
  head.append(lab, val); r.append(head);
  const focus = () => { MENU.view = f.cam || TAB_CAM[CUST.tab] };
  r.addEventListener('focusin', focus); r.addEventListener('pointerdown', focus);
  const set = v => setAp({...ME.ap, [f.k]: v}, [f.k]);
  if (f.type == 'slider') {
    r.classList.add('sl');
    const i = el('input'); i.type = 'range'; i.min = f.min; i.max = f.max; i.step = f.step || .01; i.setAttribute('aria-label', f.name);
    const get = f.get || (ap => +(ap[f.k] ?? 0)), put = f.put || (v => v);
    const fmt = f.fmt || (v => (v > 0 ? '+' : v < 0 ? '−' : '') + abs(v).toFixed(abs(f.max - f.min) > 3 ? 0 : 2).replace(/\.?0+$/, ''));
    const show = v => { val.textContent = fmt(v); i.setAttribute('aria-valuetext', fmt(v)) };
    /* the middle of a body slider is easy to hit: it catches the last little way */
    const snap = v => f.mid != null && abs(v - f.mid) < (f.max - f.min) * .018 ? f.mid : v;
    i.oninput = () => { const v = snap(+i.value); set(put(v, ME.ap)); show(v) };
    i.ondblclick = () => { set(put(f.mid ?? AP0[f.k] ?? (f.min + f.max) / 2, ME.ap)); custValues() };
    r.append(i);
    UPD.push(() => { const v = get(ME.ap); if (snap(+i.value) != v && abs(+i.value - v) > 1e-9) i.value = v; show(v) });
  } else if (f.type == 'colour') {
    const w = el('div', 'sw'); w.setAttribute('role', 'radiogroup'); w.setAttribute('aria-label', f.name);
    const B = (f.opts || []).map((c, i) => {
      const b = el('button'); b.style.setProperty('--c', css(c)); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', f.name + ' ' + (f.names ? f.names[i] : i + 1));
      b.onclick = () => set(i); w.append(b); return b;
    });
    if (f.none != null) { const b = el('button', 'none', ''); b.setAttribute('aria-label', f.none); b.title = f.none; b.onclick = () => set(-1); w.prepend(b); B.unshift(b); B.none = 1 }
    r.append(w);
    UPD.push(() => { const v = ME.ap[f.k]; B.forEach((b, i) => b.setAttribute('aria-checked', (B.none ? i - 1 : i) == v)); val.textContent = v < 0 && f.none ? f.none : f.names ? f.names[v] || '' : '' });
  } else {
    const opts = f.opts || [], w = el('div', 'chips'); w.setAttribute('role', 'radiogroup'); w.setAttribute('aria-label', f.name);
    const B = opts.map((n, i) => { const b = el('button', null, n); b.setAttribute('role', 'radio'); b.onclick = () => set(i); w.append(b); return b });
    r.append(w);
    UPD.push(() => { const v = ME.ap[f.k]; B.forEach((b, i) => b.setAttribute('aria-checked', i == v)); val.textContent = '' });
  }
  if (f.when) UPD.push(() => { const off = !visible(f); r.classList.toggle('off', off); r.inert = off; if (off) val.textContent = OFF_WHY[f.k] || '' });
  return r;
}
/* ---------- the points, and people to start from ----------
   The points this body gets to spend on feats (39-stats bodyPts) and how many are left, on one line that stays at the top
   of Body and Feats. When a body gets fewer than you had spent, it says how many were taken back; the feats show which
   ones (the hollow marks), and a body that gets them again brings them back */
function ptsBar() {
  const box = el('div', 'pbar'), n = el('b', 'pbn'), left = el('span', 'pbl');
  left.setAttribute('role', 'status'); box.append(n, left);
  UPD.push(() => {
    const max = ptsOf(ME.ap), L = max - ptsUsed(ME.ap), want = wantFeats(), back = FEATK.reduce((s, k) => s + max0(want[k] - ME.ap[k]), 0);
    const t = back ? back + ' taken back' : L > 0 ? L + ' left' : 'None left';
    n.textContent = max + ' feat points'; if (left.textContent != t) left.textContent = t;
    left.className = 'pbl' + (back || L > 0 ? ' some' : '');
  });
  return box;
}
const max0 = v => max(0, v);
const DICE_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/></svg>';
/* ready-made people (39-stats BUILDS) and the dice: the first thing on Body, the quickest way to be someone */
function readyUI() {
  const g = el('div', 'ready'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Ready-made people');
  const B = BUILDS.map(b => {
    const c = el('button', null, b.n);
    c.onclick = () => { CUST.pushT = 0; setAp(apOfBuild(b, ME.ap)) };
    g.append(c); return {b, c};
  });
  const dice = (t, k) => { const b = el('button', 'dice'); b.innerHTML = DICE_IC; b.append(el('span', null, t)); b.setAttribute('aria-label', 'Random ' + t.toLowerCase()); b.onclick = () => custAsk(k); g.append(b) };
  dice('Body', 'rand'); dice('Person', 'all');
  /* the one you are right now, if you are one of them */
  UPD.push(() => B.forEach(({b, c}) => { const a = apOfBuild(b, ME.ap); c.setAttribute('aria-pressed', FEATK.every(k => a[k] == ME.ap[k]) && abs(tallOf(a) - tallOf(ME.ap)) < .004 && abs(a.b - ME.ap.b) < .01 && abs(a.wi - (ME.ap.wi || 0)) < .01) }));
  return g;
}
/* what you wear and carry: a card per choice with its picture and a word (93d-thing-pics). Where a kind has power
   items, the line under each heading says when that pick is the one in use, and the pick that is not in the picture
   steps back; it can be tapped all the same, and then your person puts it on */
function gearField(f) {
  const r = el('div', 'cf kit gear' + (f.pow ? ' pow' : '')); r.dataset.k = f.k;
  const pf = f.pow ? f.k : POWER_OF[f.k], h = el('div', 'cfh'), when = el('span', 'cfw');
  if (f.pow) h.innerHTML = BOLT;
  h.append(el('span', 'cfl', f.name)); if (pf || f.when) h.append(when); r.append(h);
  const g = el('div', 'kitg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', f.name);
  const B = (f.list || f.opts.map((_, i) => i)).map(i => {
    const b = picBtn(f.k, i, f.opts[i]); b.setAttribute('role', 'radio');
    /* (one that was half under the edge of the list comes up into sight) */
    b.onclick = () => { setAp({...ME.ap, [f.k]: i}, [f.k]); b.scrollIntoView({block: 'nearest', behavior: S.calm ? 'auto' : 'smooth'}) };
    b.addEventListener('focusin', () => MENU.view = f.cam || TAB_CAM[CUST.tab]);
    g.append(b); return [b, i];
  });
  r.append(g);
  UPD.push(() => {
    /* What is marked is what your person has on in the picture. Something that does not go with the rest is greyed, each
       one by itself; picking it is allowed all the same: it is what you wear on nights without the other, so it keeps a
       dashed edge while the other is worn, and while you look at it your person has the other one off */
    const own = ME.ap[f.k] | 0, peek = !!CUST.peek && (CUST.peek.includes(pf) || CUST.last == f.k), off = !f.pow && !peek ? takenOff(ME.ap, f.k) : '', on = off ? 0 : own; let why = '';
    for (const [b, i] of B) {
      b.setAttribute('aria-checked', i == on); b.classList.toggle('kept', i == own && i != on);
      /* greyed, with a small picture of what it does not go with in its corner, and the words on the line above */
      const r = !f.pow && !peek && i != on && notWith(ME.ap, f.k, i); if (r) why = why || r.why;
      b.classList.toggle('no', !!r); picBar(b, r ? POWER[r.by].keys[ME.ap[r.by]] : '');
      const t = r ? f.opts[i] + ' (' + r.why.toLowerCase() + ')' : f.opts[i]; if (b.title != t) { b.title = t; b.setAttribute('aria-label', t) }
    }
    /* a power item worn instead of the whole list (a gun for what is in your hands): the list steps back */
    const inst = pf && !!ME.ap[pf], all = inst && (f.pow ? peek : !!POWER[pf].as && !peek);
    r.classList.toggle('idle', !!all);
    const t = off || why || (!pf ? '' : f.pow ? own ? 'With power items' : '' : inst ? 'Without power items' : '');
    if (when.textContent != t) when.textContent = t;
    if (f.when) { const no = !visible(f); r.classList.toggle('off', no); r.inert = no; if (no) when.textContent = OFF_WHY[f.k] || '' }
  });
  return r;
}
const KIT_IC = {
  torch: '<path d="M12 3c2 2.4 3.2 3.9 3.2 5.8a3.2 3.2 0 0 1-6.4 0c0-1.3.8-2.2 1.4-3.3.6.6.9 1.2.9 1.8.8-1.3 1.2-2.5.9-4.3zM10.5 12.5h3l-.6 8.5h-1.8z"/>',
  none: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v5.5M14 10.5V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.2 6.5-5.5 6.5-2.8 0-4.2-1.3-5.5-3.7L4.2 13.5a1.4 1.4 0 0 1 2.4-1.4L8 14"/>',
  stick: '<path d="M5 20 18 5M14 9l3 1M10 13l-2.5-.5"/>',
  rock: '<path d="M5 16c-1-3 1-7 4-8.5 3-1.5 7-1 9 1.5s1.5 6.5-1 8-9 2-12-1z"/>',
  flashlight: '<path d="M9 3h6v4l-1.5 2.5V20a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V9.5L9 7zM9 7h6M12 13v2"/>',
  revolver: '<path d="M3 9h12l1-2h3v3l-2 1v1H9l-1 2-1 4H4l1-5H3zM9 12v2.5h2.5L12 12M17 8h4"/>',
  shotgun: '<path d="M2 11h15l2-1h3v2h-3l-1 1H9l-2 1-3 4H2l2-5H2z"/>',
  decoy: '<path d="M12 3a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 12 3zM8.5 9h7l1 6h-1.6l-.4 6h-5l-.4-6H7.5zM12 21v1.5M9 22.5h6"/>',
};
/* feats: points added on top of the base, five at most in one thing */
function featsUI(d) {
  const rows = FEAT.map(([k, n]) => {
    const r = el('div', 'feat'); r.dataset.k = k;
    const t = el('div', 'fn'); t.append(el('b', null, n));
    const pts = el('div', 'pips'); for (let i = 0; i < 5; i++) pts.append(el('i'));
    const v = el('span', 'fv');
    const mk = (s, lab) => { const b = el('button', 'fb', s); b.setAttribute('aria-label', lab + ' ' + n); b.onclick = () => bump(k, lab == 'More' ? 1 : -1); return b };
    const minus = mk('−', 'Less'), plus = mk('+', 'More');
    r.append(t, minus, pts, v, plus); d.append(r);
    return {k, pts, v, minus, plus};
  });
  function bump(k, s) {
    const x = ME.ap[k] + s;
    if (x < 0 || x > 5 || s > 0 && ptsUsed(ME.ap) >= ptsOf(ME.ap)) return;
    CUST.pushT = 0; setAp({...ME.ap, [k]: x});
  }
  UPD.push(() => {
    const L = ptsOf(ME.ap) - ptsUsed(ME.ap), want = wantFeats();
    for (const r of rows) {
      const v = ME.ap[r.k]; r.v.textContent = '+' + v; r.v.classList.toggle('was', v < want[r.k]);
      [...r.pts.children].forEach((p, i) => p.className = i < v ? 'on' : i < want[r.k] ? 'was' : '');
      r.minus.disabled = v <= 0; r.plus.disabled = v >= 5 || L <= 0;
    }
  });
}

/* ---------- keyboard and controller ---------- */
const custOpen = () => G.phase == 'menu' && !$('menu').hidden && MENU.mode == 'cust' && $('set').hidden;
function custTab(n) { const T = CTABS.filter(([v]) => fieldsOf(v).length).map(t => t[0]), i = T.indexOf(CUST.tab); custGo(T[(i + n + T.length) % T.length]); const b = $('ctabs').querySelector('[aria-selected=true]'); b && b.focus() }
addEventListener('keydown', e => {
  if (!custOpen()) return;
  if (DLG.on) return;
  if (e.code == 'Escape') { e.preventDefault(); if (CUST.more) { custMore(false); $('bMore').focus() } else if (document.activeElement == $('nm')) $('nm').blur(); else closeCust() }
  else if (CUST.more && (e.code == 'ArrowDown' || e.code == 'ArrowUp')) {
    /* up and down through the More menu */
    e.preventDefault();
    const L = [...$('cMore').querySelectorAll('button:not(:disabled)')], i = L.indexOf(document.activeElement);
    const n = L[(i + (e.code == 'ArrowDown' ? 1 : -1) + L.length) % L.length]; n && n.focus();
  }
  else if (e.target && e.target.getAttribute && e.target.getAttribute('role') == 'tab' && /^Arrow/.test(e.code)) { e.preventDefault(); custTab(/Right|Down/.test(e.code) ? 1 : -1) }
  else if ((e.ctrlKey || e.metaKey) && e.code == 'KeyZ') { e.preventDefault(); custUndo() }
});
addEventListener('keydown', e => { if (G.phase == 'menu' && MENU.mode == 'home' && !$('menu').hidden && $('set').hidden && e.code == 'KeyC' && document.activeElement.tagName != 'INPUT') openCust() });
/* controller extras on the character screen: B goes back, the bumpers change category, the right stick turns your person */
let custPad = [];
function custPadTick(dt) {
  const g = padOf(); if (!g) return;
  const B = g.buttons.map(b => b.pressed), P = i => B[i] && !custPad[i]; custPad = B;
  /* B that just closed the settings over this screen should not also close the screen */
  const setWas = CUST.setOpen; CUST.setOpen = !$('set').hidden || !$('how').hidden || !!DLG.on || CUST.more;
  if (!custOpen()) return;
  if (P(1) && !setWas) closeCust();
  if (P(4)) custTab(-1); if (P(5)) custTab(1);
  if (P(3) && !setWas) custAsk('rand');
  const x = g.axes[2] || 0; if (abs(x) > .2) { MENU.spin += x * 2.4 * dt; MENU.spinT = MENU.spin }
}
