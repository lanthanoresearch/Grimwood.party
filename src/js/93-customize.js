/* ===== Character screen =====
   Built only from LOOK_FIELDS (every appearance field, described for the UI), FEAT (feats) and
   START_KIT / CARRY / heroStats (kit and the numbers), so new fields appear here by themselves.
   Categories: Body, Face, Hair, Clothing, Kit, Feats. The camera frames what you are changing, you can
   drag to turn your person, and the stats panel beside them shows what feats and kit do, with every
   change highlighted. */

/* until the appearance data ships its own LOOK_FIELDS, the same description built from APN/APM */
const LOOK_FALLBACK = [
  {k: 'sx', name: 'Body', group: 'body', type: 'choice', opts: ['Male', 'Female'], cam: 'body'},
  {k: 'sk', name: 'Skin tone', group: 'body', type: 'colour', opts: SKINC, cam: 'body'},
  {k: 'h', name: 'Height', group: 'body', type: 'slider', min: .92, max: 1.08, step: .01, cam: 'body'},
  {k: 'b', name: 'Build', group: 'body', type: 'slider', min: -1, max: 1, step: .05, cam: 'body'},
  {k: 'f', name: 'On your face', group: 'face', type: 'gear', opts: APN.f, cam: 'face'},
  {k: 'hair', name: 'Hair', group: 'hair', type: 'choice', opts: APN.hair, cam: 'face'},
  {k: 'hc', name: 'Hair colour', group: 'hair', type: 'colour', opts: HAIRC, cam: 'face'},
  {k: 'beard', name: 'Facial hair', group: 'hair', type: 'choice', opts: APN.beard, cam: 'face', when: ap => !(ap.sx > .5)},
  /* clothing: the shirt and trousers are the base; every other piece is optional and shows what it does (39b-gear) */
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
const FEAT_TXT = {sp: 'Faster on your feet', str: 'Hit harder, break free, carry more', ey: 'See further in the dark', tg: 'Take more before you go down', sta: 'Run longer before you run out of breath', ft: 'Trip and fall less'};
const KIT_TXT = {torch: 'Light, and fire to light others. They see you coming.', none: 'Empty hands. You run faster.', stick: 'Something to swing.', rock: 'Something to throw.',
  flashlight: 'A beam to search with. It shows where you look.', revolver: 'Six shots once you find rounds. Empty to start.', shotgun: 'Two shells, a ton of harm, once you find some. Empty to start.',
  decoy: 'Set it down and it warms up like a person standing there. It fools heat sight for a while.'};
/* head gear you can start with (APN.sg) */
const SG_TXT = ['Nothing extra.', 'See in the dark. Its glow shows to the creature.', 'Turns one blow to the head. Heavy.'];
/* on your belt or in a pouch (APN.so) */
const SO_TXT = ['Nothing extra.', 'Ties off a bleeding arm or leg. Ready on your belt.', 'Treats your wounds and stops the bleeding. It does not give life back.'];
const CUST = {tab: 'body', undo: [], prev: null, pushT: 0, built: '', more: false};
/* a person at height 1 is this tall, in metres (shown in feet and inches or metres, see 97-units.js) */
const HUMAN_H = 1.76;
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
  CUST.prev = null; custUI(); statsUI();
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
  if ($('nm').value != ME.name && document.activeElement != $('nm')) $('nm').value = ME.name;
  const c = menuChar();
  if (c && c.ap !== ME.ap) { const st = c.ap.st; c.ap = ME.ap; if (st != ME.ap.st) menuEquip(c, ME.ap.st, true) }
  if (!$('cust').hidden) { custUI(); statsUI() }
}

/* ---------- changing the look ---------- */
const WIPE_GROUPS = ['clothing', 'hair', 'face'];
function setAp(next, keys) {
  const old = ME.ap;
  if (performance.now() - CUST.pushT > 650) { CUST.undo.push(old); if (CUST.undo.length > 60) CUST.undo.shift() }
  CUST.pushT = performance.now();
  ME.ap = cleanAp(next); saveAll();
  const c = menuChar();
  if (c) {
    const ch = Object.keys(ME.ap).filter(k => ME.ap[k] !== old[k]);
    const F = lookFields(), wipe = ch.some(k => { const f = F.find(x => x.k == k); return f && WIPE_GROUPS.includes(f.group) && f.type != 'slider' });
    if (ch.includes('st')) menuSwapKit(ME.ap.st);
    if (wipe && !MENU.wipe) menuWipe(c.ap);
    c.ap = ME.ap;
    if (ch.includes('sg')) menuHeadGear(c);
  }
  $('bUndo').disabled = !CUST.undo.length;
  custValues(); statsUI();
}
function custUndo() {
  const a = CUST.undo.pop(); if (!a) return;
  CUST.pushT = performance.now(); const old = ME.ap; ME.ap = cleanAp(a); saveAll();
  const c = menuChar(); if (c) { if (old.st != ME.ap.st) menuSwapKit(ME.ap.st); c.ap = ME.ap; menuHeadGear(c) }
  $('bUndo').disabled = !CUST.undo.length; custUI(); statsUI();
}
const tabKeys = t => t == 'feats' ? FEAT.map(f => f[0]) : fieldsOf(t).map(f => f.k);
/* Undo, Randomize and Reset live in a small menu behind the ⋮ button, and Randomize and Reset ask first */
const tabName = () => (CTABS.find(t => t[0] == CUST.tab) || ['', 'look'])[1].toLowerCase();
function custReset() { const o = {...ME.ap}; for (const k of tabKeys(CUST.tab)) o[k] = AP0[k]; CUST.pushT = 0; setAp(o); custUI() }
function custRand() {
  const r = randAp(), o = {...ME.ap};
  if (CUST.tab == 'feats') for (const [k] of FEAT) o[k] = r[k];
  else for (const k of tabKeys(CUST.tab)) if (k in r) o[k] = r[k];
  CUST.pushT = 0; setAp(o); custUI();
  if (typeof achGet == 'function') achGet('l_rand');   // achievements (96b-ach)
}
function custRandAll() { CUST.pushT = 0; setAp(randAp()); custUI(); if (typeof achGet == 'function') achGet('l_rand') }
function custMore(v) {
  v = v ?? !CUST.more; CUST.more = !!v;
  const m = $('cMore'); m.hidden = !v; $('bMore').setAttribute('aria-expanded', !!v);
  if (v) {
    $('bUndo').disabled = !CUST.undo.length;
    $('bRandT').textContent = 'Randomize ' + tabName(); $('bResetT').textContent = 'Reset ' + tabName();
    if (DEV != 'touch') setTimeout(() => (m.querySelector('button:not(:disabled)') || m).focus({preventScroll: true}), 20);
  }
}
/* "Randomize your look?" with Cancel and Randomize; nothing changes until you say so, and Undo brings it back */
function custAsk(k) {
  custMore(false);
  const t = tabName(), feats = CUST.tab == 'feats';
  const Q = {
    rand: ['Randomize ' + (feats ? 'your feats' : 'your ' + t) + '?', 'Everything under ' + t + ' gets a new random pick. You can undo it.', 'Randomize', custRand],
    reset: ['Reset ' + (feats ? 'your feats' : 'your ' + t) + '?', 'Everything under ' + t + ' goes back to the start. You can undo it.', 'Reset', custReset],
    all: ['Randomize your look?', 'Your whole look and your feats get new random picks. You can undo it.', 'Randomize', custRandAll],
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

/* ---------- nothing moves (owner message 105) ----------
   Changing anything on this page only changes what its text and bars say: never the height of a row, of the page,
   or where it is scrolled to. So a line whose words change is given the room of its longest wording from the start:
   the longest versions sit in the same grid cell, unseen, and the shown one lies over them. The browser lays them
   out like any text, so it holds at every width and text size. scripts/test-cust-still.mjs drags every slider and
   presses every choice, and fails on any movement. */
function steadyText(cls, longest) {
  const box = el('div', 'steady ' + cls), show = el('span');
  for (const t of new Set(longest)) { const g = el('i', null, t); g.setAttribute('aria-hidden', 'true'); box.append(g) }
  box.append(show); box.show = show; return box;
}
/* the few longest of many wordings (the one with the most letters is not always the widest) */
const longestOf = (L, n = 3) => [...new Set(L)].sort((a, b) => b.length - a.length).slice(0, n);

/* ---------- building the panel ---------- */
function custUI() {
  /* the same page as already shown: new values in the same controls, nothing rebuilt */
  const page = CUST.tab + '|' + ((CUST.sub || {})[CUST.tab] || '');
  if (CUST.page == page && $('cbody').childElementCount) { custHead(); custValues(); return }
  UPD.length = 0;
  const tb = $('ctabs'); tb.textContent = '';
  for (const [v, n] of CTABS) {
    if (v != 'feats' && !fieldsOf(v).length) continue;
    const b = el('button', null, n); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', v == CUST.tab); b.dataset.v = v; symBtn(b, TAB_IC[v]);
    b.onclick = () => { if (CUST.tab == v) return; CUST.tab = v; MENU.view = TAB_CAM[v]; MENU.spinT = 0; custUI(); $('cbody').scrollTop = 0 };
    tb.append(b);
  }
  custHead();
  const d = $('cbody'); d.textContent = ''; d.dataset.tab = CUST.tab;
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
  custValues();
}
function custHead() {
  $('bRandT').textContent = 'Randomize ' + tabName(); $('bResetT').textContent = 'Reset ' + tabName();
  $('bUndo').disabled = !CUST.undo.length;
}
/* every control knows how to show the current value */
const UPD = [];
function custValues() { for (const u of UPD) u() }
/* a field that has nothing to change right now (a hat colour with no hat on) keeps its place, dimmed, and says why */
const OFF_WHY = {tc: 'No hat on', oc: 'Nothing over your shirt', beard: 'Not with this body'};
function fieldUI(f) {
  const r = el('div', 'cf'); r.dataset.k = f.k;
  const head = el('div', 'cfh'), lab = el('span', 'cfl', f.name), val = el('span', 'cfv');
  head.append(lab, val); r.append(head);
  const focus = () => { MENU.view = f.cam || TAB_CAM[CUST.tab] };
  r.addEventListener('focusin', focus); r.addEventListener('pointerdown', focus);
  const set = v => setAp({...ME.ap, [f.k]: v});
  if (f.type == 'slider') {
    const i = el('input'); i.type = 'range'; i.min = f.min; i.max = f.max; i.step = f.step || .01; i.setAttribute('aria-label', f.name);
    const fmt = v => f.k == 'h' ? fmtHeight(HUMAN_H * v) : f.fmt ? f.fmt(v) : (v > 0 ? '+' : v < 0 ? '−' : '') + abs(v).toFixed(abs(f.max - f.min) > 3 ? 0 : 2).replace(/\.?0+$/, '') ;
    i.oninput = () => { set(+i.value); val.textContent = fmt(+i.value) };
    i.ondblclick = () => { set(AP0[f.k] ?? (f.min + f.max) / 2); custValues() };
    r.append(i);
    /* height and build change the stats a little (39-stats bodyMul): say how, right under the slider */
    const nt = (f.k == 'h' || f.k == 'b') && typeof bodyMul == 'function' ? steadyText('cfn', longestOf(Array.from({length: 33}, (_, q) => bodyNote({...ME.ap, [f.k]: +f.min + (f.max - f.min) * q / 32}, f.k)))) : null;
    if (nt) r.append(nt);
    UPD.push(() => { const v = +(ME.ap[f.k] ?? 0); if (+i.value != v) i.value = v; val.textContent = fmt(v); if (nt) nt.show.textContent = bodyNote(ME.ap, f.k) });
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
/* what this slider alone does to the stats, e.g. "Run speed +3% · Footing −5% · Strength −3%" (nothing at the middle) */
function bodyNote(ap, k) {
  const solo = k == 'h' ? {...AP0, h: ap.h ?? 1, b: 0} : {...AP0, h: 1, b: ap.b ?? 0}, M = bodyMul(solo), N = {speed: 'Run speed', stamina: 'Stamina', health: 'Toughness', strength: 'Strength', sight: 'Eyesight', footing: 'Footing', noise: 'Noise'};
  const L = Object.keys(N).map(q => [q, round((M[q] - 1) * 100)]).filter(x => x[1]).sort((x, y) => abs(y[1]) - abs(x[1]));
  return L.length ? L.map(([q, v]) => N[q] + ' ' + (v > 0 ? '+' : '−') + abs(v) + '%').join(' · ') : 'Average: no change to your stats';
}
/* the start kit: cards with what each choice does to you */
function kitField(f) {
  const r = el('div', 'cf kit'); r.append(el('div', 'cfh', f.name));
  const g = el('div', 'kitg'); g.setAttribute('role', 'radiogroup');
  const B = (f.opts || APN.st).map((n, i) => {
    const k = START_KIT[i] || 'none', b = el('button', 'kc'); b.setAttribute('role', 'radio');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (KIT_IC[k] || '') + '</svg>';
    b.append(el('b', null, n), el('span', null, KIT_TXT[k] || ''));
    b.onclick = () => setAp({...ME.ap, [f.k]: i});
    b.addEventListener('focusin', () => MENU.view = 'hands');
    g.append(b); return b;
  });
  r.append(g);
  UPD.push(() => B.forEach((b, i) => b.setAttribute('aria-checked', i == ME.ap[f.k])));
  return r;
}
/* clothing and head gear: a card per choice with a line about it and what it changes, measured against wearing
   nothing there (39b-gear wearOf): easier or harder to see, heat, speed, noise, footing, protection */
function wearTags(k, i, ap = ME.ap) {
  const a = {...ap, [k]: i}, z = {...ap, [k]: 0}, W = wearOf(a), Z = wearOf(z), out = [];
  const pct = (v, w) => round((v / w - 1) * 100), add_ = (t, good) => out.push([t, good]);
  if (k == 'sg') { if (i == 1) add_('see in the dark', 1); if (i == 2) add_('turns a blow to the head', 1), add_('heavier', 0); return out }
  if (k == 'so') { if (i == 1) add_('stops a limb bleeding', 1); if (i == 2) add_('treats wounds', 1), add_('no life back', 0); return out }
  const sd = pct(W.see, Z.see); if (abs(sd) >= 2) add_(sd < 0 ? 'harder to see ' + abs(sd) + '%' : 'easier to see +' + sd + '%', sd < 0);
  const hd = pct(W.heatAll, Z.heatAll); if (abs(hd) >= 2) add_('heat ' + (hd < 0 ? '−' + abs(hd) : '+' + hd) + '%', hd < 0);
  const vd = pct(W.spd, Z.spd); if (abs(vd) >= 1) add_('speed ' + (vd < 0 ? '−' + abs(vd) : '+' + vd) + '%', vd > 0);
  const nd = round((W.noise - Z.noise) * 100); if (abs(nd) >= 2) add_(nd > 0 ? 'louder +' + nd + '%' : 'quieter ' + abs(nd) + '%', nd < 0);
  const fd = pct(W.foot, Z.foot); if (abs(fd) >= 1) add_('footing ' + (fd < 0 ? '−' + abs(fd) : '+' + fd) + '%', fd > 0);
  const gd = round((max(W.head, W.neck) - max(Z.head, Z.neck)) * 100); if (gd >= 1) add_('protection +' + gd + '%', 1);   // (39b biteGuard: what the creature's finish actually rolls)
  return out;
}
/* every tag a card could ever show, whatever else is worn, each at its longest: the card keeps room for all of them */
const TAGS_ALL = {};
function tagRoom(k, i) {
  const id = k + i; if (TAGS_ALL[id]) return TAGS_ALL[id];
  const M = new Map(), r = rng(7 + i);
  for (let n = 0; n < 70; n++) for (const [t] of wearTags(k, i, n ? randAp(r) : ME.ap)) {
    const kind = /see/.test(t) && k != 'sg' ? 'see' : /louder|quieter/.test(t) ? 'noise' : t.split(' ')[0], o = M.get(kind);
    if (!o || t.length > o.length) M.set(kind, t);
  }
  return TAGS_ALL[id] = [...M.values()].map(t => t.replace(/\d+/, '88'));
}
function gearField(f) {
  const r = el('div', 'cf kit gear'); r.dataset.k = f.k; r.append(el('div', 'cfh', f.name));
  const g = el('div', 'kitg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', f.name);
  const txt = i => f.k == 'sg' ? SG_TXT[i] : f.k == 'so' ? SO_TXT[i] : ((WEAR[f.k] || [])[i] || {}).txt || '';
  const B = (f.opts || []).map((n, i) => {
    const b = el('button', 'kc wc'); b.setAttribute('role', 'radio');
    const tg = el('span', 'wtags'), room = el('span', 'wtags room'), hold = el('span', 'wtagh');
    room.setAttribute('aria-hidden', 'true'); for (const t of tagRoom(f.k, i)) room.append(el('i', null, t));
    hold.append(room, tg);
    b.append(el('b', null, n), el('span', null, txt(i)), hold);
    b.onclick = () => setAp({...ME.ap, [f.k]: i});
    b.addEventListener('focusin', () => MENU.view = f.cam || TAB_CAM[CUST.tab]);
    g.append(b); return {b, tg, i};
  });
  r.append(g);
  /* tags depend on the rest of the look (a coat's colour, the skin that shows), so they are redrawn with it */
  UPD.push(() => B.forEach(({b, tg, i}) => {
    b.setAttribute('aria-checked', i == (ME.ap[f.k] | 0));
    const T = wearTags(f.k, i), sig = JSON.stringify(T);
    if (tg.dataset.s != sig) { tg.dataset.s = sig; tg.textContent = ''; for (const [t, good] of T) tg.append(el('i', good ? 'good' : 'bad', t)) }
  }));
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
  const full = 'All ' + FPTS + ' points added. Take one away to move it.', left = steadyText('fleft', [full, FPTS + ' points left to add']); d.append(left);
  const rows = FEAT.map(([k, n]) => {
    const r = el('div', 'feat'); r.dataset.k = k;
    const t = el('div', 'fn'); t.append(el('b', null, n), el('span', null, FEAT_TXT[k] || ''));
    const pts = el('div', 'pips'); for (let i = 0; i < 5; i++) pts.append(el('i'));
    const v = el('span', 'fv');
    const mk = (s, lab) => { const b = el('button', 'fb', s); b.setAttribute('aria-label', lab + ' ' + n); b.onclick = () => bump(k, lab == 'More' ? 1 : -1); return b };
    const minus = mk('−', 'Less'), plus = mk('+', 'More');
    r.append(t, minus, pts, v, plus); d.append(r);
    return {k, pts, v, minus, plus};
  });
  const used = () => FEAT.reduce((s, f) => s + ME.ap[f[0]], 0);
  function bump(k, s) {
    const u = used(), x = ME.ap[k] + s;
    if (x < 0 || x > 5 || s > 0 && u >= FPTS) return;
    CUST.pushT = 0; setAp({...ME.ap, [k]: x});
  }
  UPD.push(() => {
    const u = used(), L = FPTS - u;
    left.show.textContent = L > 0 ? L + (L == 1 ? ' point' : ' points') + ' left to add' : full;
    left.classList.toggle('done', L == 0);
    for (const r of rows) {
      const v = ME.ap[r.k]; r.v.textContent = '+' + v;
      [...r.pts.children].forEach((p, i) => p.className = i < v ? 'on' : '');
      r.minus.disabled = v <= 0; r.plus.disabled = v >= 5 || L <= 0;
    }
  });
}

/* ---------- the stats panel ---------- */
const STAT_LOWER_BETTER = {noise: 1, seen: 1, heat: 1};
const kitOfAp = ap => [START_KIT[ap.st] || 'none', ...(ap.sg == 1 ? ['nvg'] : ap.sg == 2 ? ['helm'] : []), ...(ap.so == 1 ? ['tq'] : ap.so == 2 ? ['med'] : [])];
/* the base is a person with no points in that feat; heroStats gives what kit adds on top */
/* which feat moves a stat (heroStats overwrites 'feat' with the amount the feats add) */
const featKey = k => { const d = typeof STAT_DEF != 'undefined' && STAT_DEF.find(d => d.k == k); return d && typeof d.feat == 'string' ? d.feat : null };
function statParts(ap) {
  const H = heroStats(ap, kitOfAp(ap)), out = {};
  for (const s of H.list) {
    const fk = featKey(s.k), z = fk ? heroStats({...ap, [fk]: 0}, kitOfAp(ap)).by[s.k] : s;
    const base = z.base + z.feat, withPts = s.base + s.feat;
    /* height and build (39-stats bodyMul) are shown with the kit as what changes you on top of your points */
    out[s.k] = {s, base, pts: withPts - base, body: s.body || 0, kit: s.kit + (s.body || 0), kitOnly: s.kit, total: s.total};
  }
  return out;
}
/* a scale per stat: the most it can be with every point in it and the lightest kit */
function statMax(k, ap) { if (k == 'seen' || k == 'heat') return 160; if (k == 'guard') return 100; const fk = featKey(k), m = heroStats(fk ? {...ap, [fk]: 5} : ap).by[k]; return k == 'noise' ? (m.base + m.feat) * 1.6 : (m.base + m.feat) * 1.2 }
const fmtStat = (s, v) => s.fmt ? v.toFixed(s.fmt) : String(round(v));
function statsUI() {
  const box = $('stats'); if (!box || $('cust').hidden) return;
  const P = statParts(ME.ap), prev = CUST.prev;
  if (box.dataset.built != Object.keys(P).join()) {
    box.textContent = ''; box.dataset.built = Object.keys(P).join();
    for (const k in P) {
      const s = P[k].s, r = el('div', 'st'); r.dataset.k = k;
      const h = el('div', 'sth'); h.append(el('span', 'stn', s.name), el('b', 'stv'), el('i', 'std'));
      const bar = el('div', 'sbar'); bar.append(el('i', 'sb0'), el('i', 'sb1'), el('i', 'sb2'));
      const br = el('div', 'stb');
      r.append(h, bar, br); box.append(r);
    }
  }
  for (const k in P) {
    const p = P[k], s = p.s, r = box.querySelector('[data-k="' + k + '"]'); if (!r) continue;
    const M = statMax(k, ME.ap), [tv, u] = statVal(s, p.total), cv = v => statVal(s, v)[0];
    r.querySelector('.stv').textContent = fmtStat(s, tv) + u;
    const w = v => clamp(v / M * 100, 0, 100) + '%';
    const b0 = r.querySelector('.sb0'), b1 = r.querySelector('.sb1'), b2 = r.querySelector('.sb2');
    const kitUp = p.kit >= 0;
    b0.style.width = w(p.base); b1.style.left = w(p.base); b1.style.width = w(max(0, p.pts));
    const kb = p.base + max(0, p.pts);
    b2.style.left = kitUp ? w(kb) : w(kb + p.kit); b2.style.width = w(abs(p.kit));
    b2.className = 'sb2 ' + (kitUp == !STAT_LOWER_BETTER[k] ? 'good' : 'bad') + (abs(p.kit) < 1e-6 ? ' z' : '');
    const parts = ['base ' + fmtStat(s, cv(p.base))], shown = x => +fmtStat(s, cv(abs(x))) != 0;   // a part that rounds to nothing is not shown
    if (shown(p.pts)) parts.push((p.pts > 0 ? '+' : '−') + fmtStat(s, cv(abs(p.pts))) + ' feats');
    if (abs(p.body) > (s.fmt ? .004 : .4)) parts.push((p.body > 0 ? '+' : '−') + fmtStat(s, cv(abs(p.body))) + ' height and build');
    /* what you carry and what you wear, each on its own (height and build are in p.body, 39-stats bodyMul) */
    const bare = heroStats(ME.ap, kitOfAp(ME.ap), 1).by[k].total, kitPart = bare - (p.base + p.pts + p.body), wearPart = p.total - bare;
    if (shown(kitPart)) parts.push((kitPart > 0 ? '+' : '−') + fmtStat(s, cv(abs(kitPart))) + ' ' + kitOfAp(ME.ap).map(x => (CARRY[x] || {name: 'kit'}).name.toLowerCase()).join(', '));
    if (shown(wearPart)) parts.push((wearPart > 0 ? '+' : '−') + fmtStat(s, cv(abs(wearPart))) + ' clothes');
    r.querySelector('.stb').textContent = parts.join('  ·  ');
    /* what just changed, and which way */
    if (prev && prev[k]) {
      const dv = p.total - prev[k].total;
      if (abs(dv) > (s.fmt ? .049 : .5)) {
        const good = (dv > 0) == !STAT_LOWER_BETTER[k], d = r.querySelector('.std');
        d.textContent = (dv > 0 ? '▲ +' : '▼ −') + fmtStat(s, cv(abs(dv))) + (s.unit == '%' ? '%' : '');
        d.className = 'std show ' + (good ? 'good' : 'bad'); void d.offsetWidth; d.classList.add('go');
        r.classList.remove('flash', 'good', 'bad'); void r.offsetWidth; r.classList.add('flash', good ? 'good' : 'bad');
        clearTimeout(d.t); d.t = setTimeout(() => { d.className = 'std' }, 2600);
      }
    }
  }
  $('sNote').textContent = 'Kit: ' + (CARRY[kitOfAp(ME.ap)[0]] || CARRY.none).name + '. ' + (FPTS - FEAT.reduce((s, f) => s + ME.ap[f[0]], 0) || 'No') + ' feat points left.';
  CUST.prev = P;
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
