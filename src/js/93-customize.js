/* ===== Character screen =====
   Built only from LOOK_FIELDS (every appearance field, described for the UI), FEAT (feats) and
   START_KIT (kit), so new fields appear here by themselves.
   Categories: Body, Face, Hair, Clothing, Kit, Feats. The camera frames what you are changing, you can
   drag to turn your person. Every choice is a name and nothing more (owner message 108): what it does shows in
   your stats beside them, as it changes (93b-stats-panel). */

/* until the appearance data ships its own LOOK_FIELDS, the same description built from APN/APM */
const LOOK_FALLBACK = [
  /* the three that shape what you can do (39-stats BODY_K). get/put: the slider shows the true height whatever the body */
  {k: 'h', name: 'Height', group: 'body', type: 'slider', min: 1 - TALL_SPAN, max: 1 + TALL_SPAN, step: .001, cam: 'body', get: tallOf, put: hOfTall, mid: 1, fmt: v => fmtHeight(HUMAN_H * v)},
  {k: 'b', name: 'Build', group: 'body', type: 'slider', min: -1, max: 1, step: .05, cam: 'body', mid: 0, fmt: v => wordOf(v, ['Very thin', 'Thin', 'Slim', 'Average', 'Solid', 'Heavy', 'Very heavy'])},
  {k: 'wi', name: 'Wits', group: 'body', type: 'slider', min: -1, max: 1, step: .05, cam: 'body', mid: 0, fmt: v => wordOf(v, ['Very unwary', 'Unwary', 'Carefree', 'Average', 'Alert', 'Sharp', 'Very sharp'])},
  {k: 'sx', name: 'Body', group: 'body', type: 'choice', opts: ['Male', 'Female'], cam: 'body'},
  {k: 'lh', name: 'Best hand', group: 'body', type: 'hand', opts: ['Right', 'Left'], cam: 'hands'},
  {k: 'sk', name: 'Skin tone', group: 'body', type: 'colour', opts: SKINC, cam: 'body'},
  {k: 'f', name: 'On your face', group: 'face', type: 'gear', opts: APN.f, cam: 'face'},
  {k: 'hair', name: 'Hair', group: 'hair', type: 'choice', opts: APN.hair, cam: 'face'},
  {k: 'hc', name: 'Hair colour', group: 'hair', type: 'colour', opts: HAIRC, cam: 'face'},
  {k: 'beard', name: 'Facial hair', group: 'hair', type: 'choice', opts: APN.beard, cam: 'face', when: ap => !(ap.sx > .5)},
  /* clothing: the shirt and trousers are the base; every other piece is optional (39b-gear) */
  {k: 'top', name: 'Shirt', group: 'clothing', type: 'choice', opts: APN.top, cam: 'body', sub: 'Body'},
  {k: 'c1', name: 'Shirt colour', group: 'clothing', type: 'colour', opts: CLOTH, cam: 'body', sub: 'Body'},
  {k: 'ol', name: 'Over your shirt', group: 'clothing', type: 'gear', opts: APN.ol, cam: 'body', sub: 'Body'},
  {k: 'oc', name: 'Its colour', group: 'clothing', type: 'colour', opts: OUTC, names: OUTCN, cam: 'body', sub: 'Body', when: ap => !!(WEAR.ol[ap.ol] || {}).col},
  {k: 'hat', name: 'Hat', group: 'clothing', type: 'gear', opts: APN.hat, cam: 'face', sub: 'Head'},
  {k: 'tc', name: 'Hat colour', group: 'clothing', type: 'colour', opts: CLOTH, cam: 'face', sub: 'Head', when: ap => ap.hat > 0},
  {k: 'sc', name: 'Scarf', group: 'clothing', type: 'gear', opts: APN.sc, cam: 'face', sub: 'Neck'},
  {k: 'bc', name: 'Scarf and bandana colour', group: 'clothing', type: 'colour', opts: CLOTH, cam: 'face', sub: 'Neck'},
  {k: 'pc', name: 'Trousers', group: 'clothing', type: 'colour', opts: TROU, cam: 'feet', sub: 'Legs'},
  {k: 'sh', name: 'Shoes', group: 'clothing', type: 'gear', opts: APN.sh, cam: 'feet', sub: 'Legs'},
  {k: 'st', name: 'In your hands', group: 'kit', type: 'choice', opts: APN.st, cam: 'hands'},
  {k: 'sg', name: 'On your head', group: 'kit', type: 'gear', opts: APN.sg, cam: 'face'},
  {k: 'so', name: 'On your belt', group: 'kit', type: 'gear', opts: APN.so, cam: 'body'},
];
const lookFields = () => typeof LOOK_FIELDS != 'undefined' && Array.isArray(LOOK_FIELDS) && LOOK_FIELDS.length ? LOOK_FIELDS : LOOK_FALLBACK;
const CTABS = [['body', 'Body'], ['face', 'Face'], ['hair', 'Hair'], ['clothing', 'Clothing'], ['kit', 'Kit'], ['feats', 'Feats']];
const TAB_CAM = {body: 'body', face: 'face', hair: 'face', clothing: 'body', kit: 'hands', feats: 'body'};
/* want: the feats as you chose them, for the look in mine (see wantFeats) */
const CUST = {want: null, mine: null, tab: 'body', undo: [], pushT: 0, built: '', more: false};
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
  if (tab) CUST.tab = tab;
  MENU.mode = 'cust'; MENU.view = TAB_CAM[CUST.tab]; MENU.spinT = 0; MENU.freeT = 0;
  $('mHome').hidden = true; $('cust').hidden = false; $('bHot').hidden = true;
  $('menu').classList.add('cz'); gearSync();
  custUI(); $('cbody').scrollTop = 0; statsReset(); statsUI();
  if (DEV == 'pad' || DEV == 'kb') setTimeout(() => { const b = $('ctabs').querySelector('[aria-selected=true]'); b && b.focus() }, 50);
}
function closeCust() {
  MENU.mode = 'home'; MENU.view = 'home'; MENU.spinT = 0; custMore(false);
  $('cust').hidden = true; $('mHome').hidden = false; $('menu').classList.remove('cz'); gearSync();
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
  const c = menuChar();
  if (c && c.ap !== ME.ap) { const st = c.ap.st; c.ap = ME.ap; if (st != ME.ap.st) menuEquip(c, ME.ap.st, true) }
  if (!$('cust').hidden) { custUI(); statsUI() }
}

/* ---------- changing the look ---------- */
const WIPE_GROUPS = ['clothing', 'hair', 'face'];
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
  const c = menuChar();
  if (c) {
    const ch = Object.keys(ME.ap).filter(k => ME.ap[k] !== old[k]);
    const F = lookFields(), wipe = ch.some(k => { const f = F.find(x => x.k == k); return f && WIPE_GROUPS.includes(f.group) && f.type != 'slider' });
    if (ch.includes('st')) menuSwapKit(ME.ap.st);
    if (wipe && !MENU.wipe) menuWipe(c.ap);
    c.ap = ME.ap;
    if (ch.includes('sg')) menuHeadGear(c);
    if (ch.includes('lh')) menuHands(c);
  }
  $('bUndo').disabled = !CUST.undo.length;
  custValues(); statsUI();
  if (ME.ap.lh && !old.lh && keys == 'lh') handOffer();
}
/* the first time someone picks Left on a touch screen: the left-handed buttons, with one tap (Settings has them too) */
function handOffer() {
  if (DEV != 'touch' || S.lho || S.tly == 'left') return; S.lho = 1; saveAll();
  dlgOpen({title: 'Left-handed buttons too?', buttons: [['No', 'txt'], ['Yes', 'big', () => { S.tly = 'left'; Object.assign(S, JSON.parse(JSON.stringify(TLY.left[1]))); saveAll(); buildTouch() }]], cls: 'ask'});
}
function custUndo() {
  const a = CUST.undo.pop(); if (!a) return;
  CUST.pushT = performance.now(); const old = ME.ap; ownAp(a, a.want);
  const c = menuChar(); if (c) { if (old.st != ME.ap.st) menuSwapKit(ME.ap.st); c.ap = ME.ap; menuHeadGear(c); if (old.lh != ME.ap.lh) menuHands(c) }
  $('bUndo').disabled = !CUST.undo.length; custUI(); statsUI();
}
const tabKeys = t => t == 'feats' ? FEAT.map(f => f[0]) : fieldsOf(t).map(f => f.k);
/* Undo, Randomize and Reset live in a small menu behind the ⋮ button, and Randomize and Reset ask first */
const bodyTab = () => CUST.tab == 'body' || CUST.tab == 'feats';
const tabName = () => (CTABS.find(t => t[0] == CUST.tab) || ['', 'look'])[1].toLowerCase();
function custReset() { const o = {...ME.ap}; for (const k of tabKeys(CUST.tab)) o[k] = AP0[k]; CUST.pushT = 0; setAp(o); custUI() }
function custRand() {
  const r = randAp(random, 1), o = {...ME.ap};
  if (CUST.tab == 'feats' || CUST.tab == 'body') Object.assign(o, randBody(random, 1, ME.ap.sx));   // height, build, wits and every point; the looks stay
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
  const t = tabName(), feats = CUST.tab == 'feats';
  const Q = {
    rand: bodyTab() ? ['Randomize body and feats?', 'A new height, build, wits and feats. Your looks and clothes stay. You can undo it.', 'Randomize', custRand] : ['Randomize your ' + t + '?', 'Everything under ' + t + ' gets a new random pick. You can undo it.', 'Randomize', custRand],
    reset: ['Reset ' + (feats ? 'your feats' : 'your ' + t) + '?', 'Everything under ' + t + ' goes back to the start. You can undo it.', 'Reset', custReset],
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
  const page = CUST.tab + '|' + ((CUST.sub || {})[CUST.tab] || '');
  if (CUST.page == page && $('cbody').childElementCount) { custHead(); custValues(); return }
  UPD.length = 0;
  const tb = $('ctabs'); tb.textContent = '';
  for (const [v, n] of CTABS) {
    if (v != 'feats' && !fieldsOf(v).length) continue;
    const b = el('button', null, n); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', v == CUST.tab); b.dataset.v = v;
    b.onclick = () => { if (CUST.tab == v) return; CUST.tab = v; MENU.view = TAB_CAM[v]; MENU.spinT = 0; custUI(); $('cbody').scrollTop = 0 };
    tb.append(b);
  }
  custHead();
  const d = $('cbody'); d.textContent = ''; d.dataset.tab = CUST.tab;
  if (bodyTab()) d.append(ptsBar());
  if (CUST.tab == 'body') d.append(readyUI());
  if (CUST.tab == 'feats') featsUI(d);
  else {
    /* a category with sub-sections (Clothing: Head, Body, Legs...) shows them as small tabs, one at a time,
       so the panel stays short; the camera frames the part being changed */
    const F = fieldsOf(CUST.tab), subs = [...new Set(F.map(f => f.sub).filter(Boolean))];
    let only = null;
    if (subs.length > 1) {
      CUST.sub = CUST.sub || {};
      only = subs.includes(CUST.sub[CUST.tab]) ? CUST.sub[CUST.tab] : subs[0];
      const bar = el('div', 'csubs'); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', tabName());
      for (const n of subs) {
        const b = el('button', null, n); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', n == only);
        b.onclick = () => { if (CUST.sub[CUST.tab] == n) return; CUST.sub[CUST.tab] = n; const f = F.find(f => f.sub == n); if (f && f.cam) { MENU.view = f.cam; MENU.spinT = 0 } custUI(); $('cbody').scrollTop = 0 };
        bar.append(b);
      }
      d.append(bar);
    }
    let sub = null;
    for (const f of F) {
      if (only && f.sub && f.sub != only) continue;
      if (!only && f.sub && f.sub != sub) { sub = f.sub; d.append(el('h4', 'csub', sub)) }
      d.append(f.k == 'st' ? kitField(f) : f.type == 'gear' ? gearField(f) : fieldUI(f));
    }
  }
  CUST.page = CUST.tab + '|' + ((CUST.sub || {})[CUST.tab] || '');
  custValues(); custMoreBelow();
}
function custHead() {
  $('bRandT').textContent = 'Randomize ' + (bodyTab() ? 'body and feats' : tabName()); $('bResetT').textContent = 'Reset ' + tabName();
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
const HAND_IC = left => '<svg viewBox="0 0 24 24" aria-hidden="true"' + (left ? ' style="transform:scaleX(-1)"' : '') + '><path d="M8.2 12.6V5.4a1.25 1.25 0 0 1 2.5 0v5.2V3.7a1.25 1.25 0 0 1 2.5 0v6.9-5.7a1.25 1.25 0 0 1 2.5 0v6.3-3.6a1.2 1.2 0 0 1 2.4 0v7.2c0 3.9-2.3 6.2-5.6 6.2-2.6 0-4-1.1-5.3-3.2l-3-4.9c-.9-1.5.9-2.7 2-1.6z"/></svg>';
function fieldUI(f) {
  const r = el('div', 'cf'); r.dataset.k = f.k;
  const head = el('div', 'cfh'), lab = el('span', 'cfl', f.name), val = el('span', 'cfv');
  head.append(lab, val); r.append(head);
  const focus = () => { MENU.view = f.cam || TAB_CAM[CUST.tab] };
  r.addEventListener('focusin', focus); r.addEventListener('pointerdown', focus);
  const set = v => setAp({...ME.ap, [f.k]: v});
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
  } else if (f.type == 'hand') {
    /* two hands to tap, the mirror image of each other, as you see your own (the backs of them) */
    const w = el('div', 'hands'); w.setAttribute('role', 'radiogroup'); w.setAttribute('aria-label', f.name);
    const B = [1, 0].map(i => { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', f.opts[i]); b.innerHTML = HAND_IC(i); b.onclick = () => setAp({...ME.ap, [f.k]: i}, 'lh'); w.append(b); b.v = i; return b });
    r.append(w); UPD.push(() => { const v = ME.ap[f.k] | 0; B.forEach(b => b.setAttribute('aria-checked', b.v == v)); val.textContent = f.opts[v] });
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
/* the start kit: a card per choice, its picture and its name */
function kitField(f) {
  const r = el('div', 'cf kit'); r.append(el('div', 'cfh', f.name));
  const g = el('div', 'kitg'); g.setAttribute('role', 'radiogroup');
  const B = (f.opts || APN.st).map((n, i) => {
    const k = START_KIT[i] || 'none', b = el('button', 'kc'); b.setAttribute('role', 'radio');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (KIT_IC[k] || '') + '</svg>';
    b.append(el('b', null, n));
    b.onclick = () => setAp({...ME.ap, [f.k]: i});
    b.addEventListener('focusin', () => MENU.view = 'hands');
    g.append(b); return b;
  });
  r.append(g);
  UPD.push(() => B.forEach((b, i) => b.setAttribute('aria-checked', i == ME.ap[f.k])));
  return r;
}
/* clothing, head gear and the belt: a card per choice with its name */
function gearField(f) {
  const r = el('div', 'cf kit gear'); r.dataset.k = f.k; r.append(el('div', 'cfh', f.name));
  const g = el('div', 'kitg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', f.name);
  const B = (f.opts || []).map((n, i) => {
    const b = el('button', 'kc wc'); b.setAttribute('role', 'radio');
    b.append(el('b', null, n));
    b.onclick = () => setAp({...ME.ap, [f.k]: i});
    b.addEventListener('focusin', () => MENU.view = f.cam || TAB_CAM[CUST.tab]);
    g.append(b); return b;
  });
  r.append(g);
  UPD.push(() => B.forEach((b, i) => b.setAttribute('aria-checked', i == (ME.ap[f.k] | 0))));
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
function custTab(n) { const T = CTABS.filter(([v]) => v == 'feats' || fieldsOf(v).length).map(t => t[0]); const i = T.indexOf(CUST.tab); CUST.tab = T[(i + n + T.length) % T.length]; MENU.view = TAB_CAM[CUST.tab]; MENU.spinT = 0; custUI(); const b = $('ctabs').querySelector('[aria-selected=true]'); b && b.focus() }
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
  else if (e.target && e.target.getAttribute && e.target.getAttribute('role') == 'tab' && (e.code == 'ArrowRight' || e.code == 'ArrowLeft')) { e.preventDefault(); custTab(e.code == 'ArrowRight' ? 1 : -1) }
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
