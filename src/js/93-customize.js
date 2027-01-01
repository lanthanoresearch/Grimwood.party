/* ===== Character screen =====
   Built only from LOOK_FIELDS (every appearance field, described for the UI) and FEAT (feats), so new fields appear
   here by themselves.
   One list per kind of thing (owner messages 134 and 317, docs/work/character-lists.md): whoever looks for a hat goes to
   Head, and everything for the head is there, the helmet too. One is picked, one is worn. Only In your hands has two
   lists, an ordinary thing and a gun, and which of the two you would rather start with. The camera frames what you are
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
  {k: 'hair', name: 'Hair', group: 'face', type: 'gear', opts: APN.hair, cam: 'face', ok: (ap, i) => hairOK(ap.sx, i)},
  {k: 'hc', name: 'Hair colour', group: 'face', type: 'colour', opts: HAIRC, cam: 'face'},
  {k: 'beard', name: 'Facial hair', group: 'face', type: 'gear', opts: APN.beard, cam: 'face', when: ap => !(ap.sx > .5)},
  /* what is worn and carried, a list per kind. list: the choices shown, in order; also: more of the same kind that a look
     keeps in a field of its own [field, its choices] (39e KIND_OF) */
  {k: 'hat', name: 'On your head', group: 'head', type: 'gear', opts: APN.hat, also: ['sg', [2]], more: [['f', [2, 3, 4, 9]]], cam: 'face'},
  {k: 'tc', name: 'Hat colour', group: 'head', type: 'colour', opts: CLOTH, cam: 'face', when: ap => ap.hat > 0},
  {k: 'f', name: 'On your face', group: 'mask', type: 'gear', opts: APN.f, list: [0, 5, 6, 7, 1, 8], also: ['fg', [1, 2]], cam: 'face'},
  {k: 'sc', name: 'Round your neck', group: 'mask', type: 'gear', opts: APN.sc, cam: 'face'},
  {k: 'bc', name: 'Scarf and bandana colour', group: 'mask', type: 'colour', opts: CLOTH, cam: 'face'},
  {k: 'top', name: 'Shirt', group: 'top', type: 'gear', opts: APN.top, cam: 'body'},
  {k: 'c1', name: 'Shirt colour', group: 'top', type: 'colour', opts: CLOTH, cam: 'body'},
  {k: 'ol', name: 'Over your shirt', group: 'top', type: 'gear', opts: APN.ol, list: [0, 1, 4, 3, 5, 8, 7, 2, 6], cam: 'body'},
  {k: 'oc', name: 'Its colour', group: 'top', type: 'colour', opts: OUTC, names: OUTCN, cam: 'body', when: ap => !!(WEAR.ol[ap.ol] || {}).col},
  {k: 'pc', name: 'Trousers', group: 'legs', type: 'colour', opts: TROU, cam: 'feet'},
  {k: 'gl', name: 'Gloves', group: 'hands', type: 'gear', opts: APN.gl},
  {k: 'sh', name: 'Shoes', group: 'feet', type: 'gear', opts: APN.sh, list: [3, 0, 1, 2], cam: 'feet'},
  /* (pg: which of the two you start with, 39e wornAp) */
  {k: 'pg', name: 'You start with', group: 'held', type: 'pref', opts: APN.pg, cam: 'hands'},
  {k: 'hp', name: 'Your gun', group: 'held', type: 'gear', opts: APN.hp, list: [1, 2, 4], cam: 'hands'},
  {k: 'st', name: 'Something else', group: 'held', type: 'gear', opts: APN.st, list: [1, 0, 4, 2, 3, 8, 9, 10, 11, 12, 13, 14], cam: 'hands'},
  {k: 'so', name: 'For when you need it', group: 'belt', type: 'gear', opts: APN.so, cam: 'belt'},
  {k: 'bo', name: 'To pull out', group: 'belt', type: 'gear', opts: APN.bo, cam: 'belt'},
];
const lookFields = () => typeof LOOK_FIELDS != 'undefined' && Array.isArray(LOOK_FIELDS) && LOOK_FIELDS.length ? LOOK_FIELDS : LOOK_FALLBACK;
/* the kinds: the name on its button, and in a sentence ("Randomize your hat?") */
const CTABS = [['name', 'Name', 'name'], ['body', 'Body', 'body'], ['points', 'Points', 'points'], ['face', 'Face and hair', 'face and hair'], ['head', 'Head', 'head'], ['mask', 'Mask', 'mask and goggles'], ['top', 'Clothing', 'shirt and coat'],
  ['hands', 'Hands', 'gloves'], ['legs', 'Legs', 'trousers'], ['feet', 'Feet', 'shoes'], ['held', 'In your hands', 'things in hand'], ['belt', 'Belt', 'belt']];
/* the tabs that edit the person herself, shared by every loadout (80-settings PERSON_KEYS); the rest belong to one loadout */
const PERSON_TABS = new Set(['name', 'body', 'points', 'face']);
const tabGrp = v => PERSON_TABS.has(v) ? 'person' : 'loadout';
const TAB_CAM = {name: 'face', body: 'body', points: 'body', face: 'face', head: 'face', mask: 'face', top: 'body', hands: 'gloves', legs: 'feet', feet: 'feet', held: 'hands', belt: 'belt'};
const TAB_IC = {
  name: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="11" r="2"/><path d="M5.500 16.500c.500-1.800 1.500-2.700 3-2.700s2.500.900 3 2.700M13.500 10h5M13.500 13.500h3.500"/>',
  body: '<circle cx="12" cy="4.700" r="2.200"/><path d="M12 8c-2.600 0-4 1-4.400 3L7 15M12 8c2.600 0 4 1 4.400 3l.6 4M9.500 8.700V14L9 21M14.500 8.700V14l.5 7M12 14.500V16"/>',
  /* a row of pips being filled, and a plus */
  points: '<path d="M4 19v-4M9 19v-7M14 19V9.500" stroke-width="2.600"/><path d="M19 4v6M16 7h6M19 19v-4.500" stroke-width="2"/>',
  face: '<path d="M6.500 11c0-4.500 2.300-7 5.500-7s5.500 2.500 5.500 7c0 5-2.700 9-5.500 9s-5.500-4-5.500-9z"/><path d="M6.500 10c3.500-.3 6-1.600 7.200-3.600.7 1.900 2 3.100 3.800 3.600M9.700 12.500h.01M14.300 12.500h.01M10.300 16c1.100.8 2.300.8 3.400 0"/>',
  head: '<path d="M5.500 14.500c-.3-6 2.600-9 6.500-9s6.800 3 6.500 9"/><path d="M2.500 15.500c3.200-1.200 6.300-1.700 9.500-1.700s6.300.5 9.500 1.700c-1.500 2-5 2.700-9.500 2.700s-8-.7-9.500-2.700z"/>',
  mask: '<path d="M5 8.500c2.300-1.700 4.600-2.500 7-2.500s4.700.8 7 2.500c.4 6-2.600 10-7 10s-7.400-4-7-10z"/><path d="M8 11.300c1.100-.8 2.100-.8 3 0M13 11.300c.9-.8 1.900-.8 3 0M9.500 15h5"/>',
  top: '<path d="M8.500 4 4 6.500 2.500 11l3 1L7 10.500V20h10v-9.500l1.500 1.500 3-1L20 6.500 15.500 4c-.7 1.500-2 2.200-3.500 2.200S9.200 5.500 8.500 4z"/>',
  hands: '<path d="M8 12V6.500a1.500 1.500 0 0 1 3 0V11M11 10.500V5a1.500 1.500 0 0 1 3 0v5.500M14 10.500V6.500a1.500 1.500 0 0 1 3 0V14c0 4-2.200 6.500-5.500 6.500-2.800 0-4.200-1.300-5.500-3.700L4.200 13.500a1.400 1.400 0 0 1 2.400-1.400L8 14"/>',
  legs: '<path d="M7 3.500h10l1.500 17h-4.700L12 10.500l-1.800 10H5.500zM7 6.500h10"/>',
  feet: '<path d="M7 3.500h5.500v8c2.500 1.500 5 2 7 3.300 1 .7 1.300 1.700 1.300 3.200H7zM4.500 20.500h16.300M9.500 7H12M9.500 10H12.300"/>',
  held: '<path d="M12 2.500c2.200 2.500 3.300 4 3.300 6a3.300 3.300 0 0 1-6.600 0c0-1.300.8-2.300 1.500-3.400.6.600.9 1.200.9 1.800.8-1.300 1.200-2.600.9-4.400zM10.500 13h3l-.6 8.500h-1.800z"/>',
  belt: '<path d="M2.500 9h6M15.500 9h6M2.500 14.500h6M15.500 14.500h6M8.500 7.500h7V16h-7zM12 11.800h3.500"/><path d="M4.500 14.500v5h4v-5"/>',
};
/* want: the feats as you chose them, for the look in mine (see wantFeats) */
/* last: the field you touched last on this page: your person shows that */
const CUST = {last: null, lk: null, sk: null, want: null, mine: null, tab: 'name', grp: 'person', grpTab: {}, undo: [], pushT: 0, more: false};
/* the loadout switch lives in the Loadout section of the tabs; this keeps it while that section is rebuilt */
let LO_BAR_NODE = null;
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
  audioInit(); ensureCabUI();
  /* every time you come back it starts on the first page (Name); only an explicit page (a profile's Change look) goes elsewhere */
  CUST.tab = tab && TAB_CAM[tab] ? tab : 'name';
  CUST.grp = tabGrp(CUST.tab); CUST.grpTab = {}; CUST.grpTab[CUST.grp] = CUST.tab;
  CUST.last = null;
  MENU.mode = 'cust'; MENU.view = TAB_CAM[CUST.tab]; MENU.spinT = 0; MENU.freeT = 0;
  $('mHome').hidden = true; $('cust').hidden = false; $('bHot').hidden = true;
  $('menu').classList.add('cz'); gearSync();
  showAp(); custUI(); $('cbody').scrollTop = 0; statsReset(); statsUI(); qbOffer();
  if (DEV == 'pad' || DEV == 'kb') setTimeout(() => { const b = $('ctabs').querySelector('[aria-selected=true]'); b && b.focus() }, 50);
}
/* ---------- loadouts and Save (owner: person and loadout are separate; edits are a draft until Save) ---------- */
/* the icons a loadout can wear in its button and in the loadout list (line drawings, the same weight as the tab icons) */
const LO_ICONS = [
  ['snow', 'Snowflake', '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>'],
  ['leaf', 'Leaf', '<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19c3-5 6-8 10-10"/>'],
  ['flame', 'Fire', '<path d="M12 3c3 4 6 6.500 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2.500-5 .2 2 1.200 3 2.500 3.500C11 9.500 11 6 12 3z"/>'],
  ['moon', 'Moon', '<path d="M19 14.500A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500z"/>'],
  ['star', 'Star', '<path d="M12 3.500l2.600 5.300 5.900.9-4.300 4.200 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.9z"/>'],
  ['mark', 'Crosshair', '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'],
];
const loIconPick = (l, i) => LO_ICONS.find(x => x[0] == (l && l.ic)) || LO_ICONS[(i || 0) % LO_ICONS.length];
/* one fixed, simple loadouts window (owner: no resizing it: pick a loadout, or open Edit for its name and icon) */
const LO_POP = {open: false, edit: '', when: ''};   // when: the one whose own times are open (93e)
function ensureCabUI() {
  if ($('bCSave')) return;
  const h = document.querySelector('#cust .chead');
  const sv = el('button', 'sm save', 'Save'); sv.id = 'bCSave'; sv.type = 'button'; sv.onclick = saveDraft;
  h.insertBefore(sv, $('bMore'));
  /* the loadout button sits in the Loadout section of the tabs, above its kinds (custUI puts it there), so the lists keep the whole panel */
  const bar = el('div', 'lobar'); bar.id = 'loBar'; LO_BAR_NODE = bar;
  const wrap = el('div', 'lopopw'); wrap.id = 'loPopW'; wrap.hidden = true;
  const pop = el('div', 'lopop'); pop.id = 'loPop';
  pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.setAttribute('aria-labelledby', 'loPopT');
  wrap.append(pop); document.body.append(wrap);   // (a screen of its own to keys and controllers: 97b navTop)
  wrap.addEventListener('pointerdown', e => { if (e.target == wrap) loPopClose() });
}
function updateSaveBtn() {
  const b = $('bCSave'); if (!b) return; const d = lookDirty();
  b.disabled = !d; b.classList.toggle('on', d); b.setAttribute('aria-label', d ? 'Save changes' : 'No unsaved changes');
}
function loPopOpen() {
  ensureCabUI(); const w = $('loPopW'); if (!w) return;
  LO_POP.open = true; LO_POP.edit = LO_POP.when = ''; w.hidden = false; ncDrop('gft');
  const b = $('loBtn'); if (b) b.setAttribute('aria-expanded', 'true');
  buildLoadouts();
  loPopBuild(); /* always open clean: no editor left over from before it was closed */
  /* (at once: keys and the controller would start on Done) */
  if (GFT.L.length) $('loList').scrollTop = 0;   // (what friends sent stands at the top)
  if (DEV != 'touch') { const c = document.querySelector(GFT.L.length ? '#loPop .gftb button' : '#loPop .loPick[aria-pressed=true]'); c && c.focus({preventScroll: true}) }
}
function loPopClose() {
  const w = $('loPopW'); if (w) w.hidden = true;
  const was = LO_POP.open; LO_POP.open = false; LO_POP.edit = LO_POP.when = '';
  const b = $('loBtn'); if (b) { b.setAttribute('aria-expanded', 'false'); if (was && DEV != 'touch' && !$('cust').hidden) b.focus({preventScroll: true}) }
}
function loNameChanged(l, card) {
  const nm = l.name || 'Loadout';
  if (card) {
    const pn = card.querySelector('.loPickN'); if (pn) pn.textContent = nm;
    const pk = card.querySelector('.loPick'); if (pk) pk.setAttribute('aria-label', 'Use ' + nm);
    const ed = card.querySelector('.loEdit'); if (ed) ed.setAttribute('aria-label', 'Edit ' + nm);
    const del = card.querySelector('.loDel'); if (del) del.setAttribute('aria-label', 'Remove ' + nm);
  }
  if (l.id == ME.cur) {
    if ($('loBtnN')) $('loBtnN').textContent = nm;
    const b = $('loBtn'); if (b) b.setAttribute('aria-label', 'Loadout: ' + nm + '. Open the loadouts list.');
  }
}
let LO_BAR_KEY = '';
function loBarBuild() {
  const bar = $('loBar') || LO_BAR_NODE; if (!bar) return; bar.textContent = '';
  const cur = ME.loadouts.find(l => l.id == ME.cur) || ME.loadouts[0], idx = ME.loadouts.indexOf(cur), ic = loIconPick(cur, idx);
  const b = el('button', 'sm lobtn'); b.id = 'loBtn'; b.type = 'button'; b.dataset.lo = cur ? cur.id : '';
  b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', LO_POP.open ? 'true' : 'false'); b.setAttribute('aria-controls', 'loPop');
  const nm0 = cur ? cur.name || 'Loadout' : 'Loadout';
  b.setAttribute('aria-label', 'Loadout: ' + nm0 + '. Open the loadouts list.');
  b.title = 'Loadouts: pick, rename, add or remove';
  const icn = el('span', 'loIco'); icn.setAttribute('aria-hidden', 'true'); icn.innerHTML = '<svg viewBox="0 0 24 24">' + ic[2] + '</svg>';
  const nm = el('span', 'loBtnN', nm0); nm.id = 'loBtnN';
  const cv = el('span', 'loCv'); cv.setAttribute('aria-hidden', 'true'); cv.innerHTML = '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>';
  b.append(icn, nm, cv);
  b.onclick = () => LO_POP.open ? loPopClose() : loPopOpen();
  if (GFT.L.length) { const n = el('i', 'badge', String(GFT.L.length)); b.insertBefore(n, cv); b.setAttribute('aria-label', b.getAttribute('aria-label') + ' ' + GFT.L.length + ' from friends.') }
  bar.append(b);
}
function loPopBuild() {
  const pop = $('loPop'); if (!pop) return;
  const act = document.activeElement, inPop = !!(act && pop.contains(act)), fid = inPop ? act.id : '';
  if (LO_POP.edit && !ME.loadouts.some(l => l.id == LO_POP.edit)) LO_POP.edit = '';
  pop.textContent = '';
  const head = el('header', 'lopHead');
  const h = el('h2', null, 'Loadouts'); h.id = 'loPopT'; head.append(h);
  head.append(el('p', 'loNote', 'Changes are kept when you press Save.')); pop.append(head);
  const list = el('div', 'loList'); list.id = 'loList'; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Your loadouts');
  for (const [i, l] of ME.loadouts.entries()) {
    const ic = loIconPick(l, i), isCur = l.id == ME.cur, editing = LO_POP.edit == l.id, nmTxt = l.name || 'Loadout';
    const card = el('div', 'loCard' + (isCur ? ' cur' : '') + (editing ? ' editing' : '')); card.dataset.loId = l.id;
    const top = el('div', 'loTop');
    const pick = el('button', 'loPick'); pick.type = 'button'; pick.id = 'loPick-' + l.id; pick.dataset.lo = l.id; pick.setAttribute('aria-pressed', isCur ? 'true' : 'false'); pick.setAttribute('aria-label', 'Use ' + nmTxt);
    const pi = el('span', 'loIco'); pi.setAttribute('aria-hidden', 'true'); pi.innerHTML = '<svg viewBox="0 0 24 24">' + ic[2] + '</svg>';
    const pn = el('span', 'loPickN', nmTxt); pick.append(pi, pn);
    if (isCur) pick.append(el('span', 'loBadge', 'In use'));
    pick.onclick = () => pickLoadout(l.id); top.append(pick);
    const ed = el('button', 'sm loEdit', 'Edit'); ed.type = 'button'; ed.id = 'loEdit-' + l.id; ed.dataset.edit = l.id; ed.setAttribute('aria-label', 'Edit ' + nmTxt); ed.setAttribute('aria-expanded', editing ? 'true' : 'false');
    ed.onclick = () => { LO_POP.edit = editing ? '' : l.id; LO_POP.when = ''; loPopBuild(); if (LO_POP.edit) { const f = pop.querySelector('.loCard.editing .loNameIn'); if (f) f.focus() } };
    top.append(ed);
    const del = el('button', 'sm loDel', 'Remove'); del.type = 'button'; del.id = 'loDel-' + l.id; del.dataset.del = l.id; del.setAttribute('aria-label', 'Remove ' + nmTxt);
    if (ME.loadouts.length <= 1) del.disabled = true; else del.onclick = () => deleteLoadout(l.id);
    top.append(del); card.append(top);
    /* Edit opens the name box and the icons for this loadout; nothing changes until Set name */
    let pendIc = ic[0];
    const form = el('div', 'loForm');
    const nm = el('input', 'loNameIn'); nm.type = 'text'; nm.maxLength = TITLE_MAX; nm.placeholder = 'Loadout name'; nm.autocomplete = 'off'; nm.spellcheck = false; nm.dataset.name = l.id; nm.value = nmTxt;
    if (isCur) nm.id = 'loName';
    nm.setAttribute('aria-label', 'Name for ' + nmTxt);
    const setB = el('button', 'sm loSet', 'Set name'); setB.type = 'button'; setB.id = 'loSet-' + l.id; setB.dataset.set = l.id;
    const err = el('p', 'loErr'); err.id = 'loErr-' + l.id; err.setAttribute('role', 'status'); err.hidden = true;
    form.append(nm, setB); card.append(form, err);
    const ics = el('div', 'loIcos'); ics.setAttribute('role', 'group'); ics.setAttribute('aria-label', 'Icon for ' + nmTxt);
    for (const [iid, iname, ipath] of LO_ICONS) {
      const ib = el('button', 'loIc'); ib.type = 'button'; ib.id = 'loIc-' + l.id + '-' + iid; ib.dataset.ic = iid; ib.dataset.for = l.id;
      ib.title = iname; ib.setAttribute('aria-label', iname); ib.setAttribute('aria-pressed', ic[0] == iid ? 'true' : 'false');
      ib.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ipath + '</svg>';
      ib.onclick = () => { pendIc = iid; ics.querySelectorAll('.loIc').forEach(o => o.setAttribute('aria-pressed', o.dataset.ic == pendIc ? 'true' : 'false')) };
      ics.append(ib);
    }
    card.append(ics);
    const submitName = () => {
      const raw = limitText(String(nm.value || '').trim(), TITLE_MAX), clean = cleanTitle(raw);
      const same = !!clean && String(l.name || '').trim().toLowerCase() == clean.toLowerCase(), sameIc = (l.ic || ic[0]) == pendIc;
      let msg = '';
      if (!raw) msg = 'Type a loadout name first.';
      else if (!clean) msg = 'That name cannot be used. Pick another one.';
      else if (ME.loadouts.some(o => o.id != l.id && String(o.name || '').trim().toLowerCase() == clean.toLowerCase())) msg = 'Another loadout already has that name.';
      else if (same && sameIc) msg = 'That is already this loadout\'s name.';
      if (msg) { err.textContent = msg; err.hidden = false; nm.focus(); return }
      if (!same) l.name = clean;
      if (pendIc) l.ic = pendIc;
      LO_POP.edit = '';
      loNameChanged(l); buildLoadouts(); updateSaveBtn();
      toast('Loadout set to ' + (l.name || 'Loadout') + '. Press Save to keep it.');
    };
    nm.oninput = () => { err.hidden = true };
    nm.onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); submitName() } if (e.key == 'Escape') { e.preventDefault(); LO_POP.edit = ''; loPopBuild() } };
    setB.onclick = submitName;
    loWhenUI(l, card);
    list.append(card);
  }
  gftCards(list);   // what friends sent (95f)
  pop.append(list); loWhenPaint();
  const foot = el('footer', 'loFoot');
  const add = el('button', 'sm loAdd', ME.loadouts.length >= LO_MOST ? LO_MOST + ' loadouts (the most)' : '+ New loadout'); add.id = 'loNew'; add.type = 'button'; add.setAttribute('aria-label', 'New loadout');
  add.disabled = ME.loadouts.length >= LO_MOST; add.onclick = newLoadout;
  const x = el('button', 'big', 'Done'); x.id = 'loClose'; x.type = 'button'; x.onclick = loPopClose;
  foot.append(add, x); pop.append(foot);
  if (inPop && fid) { const f = document.getElementById(fid); if (f) f.focus({preventScroll: true}) }
  /* the one being edited, else the one in use, whole and in sight */
  { const c = list.querySelector('.editing,.whening') || list.querySelector('.cur'); if (c) list.scrollTop = c.offsetTop - list.offsetTop - max(8, list.clientHeight - c.offsetHeight - 8) }
}
function buildLoadouts() {
  ensureCabUI(); const bar = $('loBar') || LO_BAR_NODE; if (!bar) return;
  const key = JSON.stringify([ME.cur, GFT.L.length, ME.loadouts.map(l => [l.id, l.ic || '', l.name || ''])]);
  if (key == LO_BAR_KEY && $('loBtn') && bar.contains($('loBtn'))) { updateSaveBtn(); return }
  LO_BAR_KEY = key; loBarBuild(); loPopBuild(); updateSaveBtn();
}
addEventListener('keydown', e => {
  if (e.key == 'Escape' && LO_POP.open && !DLG.on && !(e.target && e.target.closest && e.target.closest('#loPop input, #loPop textarea'))) {
    e.preventDefault(); e.stopImmediatePropagation(); loPopClose();
  }
}, true);
function refreshDraftView() {
  CUST.mine = null; CUST.want = null; CUST.undo = []; CUST.last = null; CUST.page = null;
  showAp(1); custUI(); statsUI(); updateSaveBtn(); if (typeof nameUIUpdate == 'function') nameUIUpdate();
}
function draftGate(fn) {
  if (!lookDirty()) { fn(); return }
  dlgOpen({ title: 'Unsaved changes', text: 'Your person or loadout has changes that are not saved yet.',
    buttons: [['Cancel', 'txt'], ['Discard', 'txt', () => { lookRestore(); refreshDraftView(); fn(); }], ['Save', 'big', () => { saveDraft(); fn(); }]] });
}
function pickLoadout(id) {
  if (id == ME.cur) return;
  draftGate(() => { if (!loadoutUse(id)) return; refreshDraftView(); loPopClose(); });
}
function newLoadout() {
  if (ME.loadouts.length >= LO_MOST) { toast('You can have up to ' + LO_MOST + ' loadouts.'); return }
  draftGate(() => {
    const sp = splitAp(ME.saved || ME.ap), base = JSON.parse(JSON.stringify(splitAp(ME.ap).l || {}));
    let n = 1; const names = new Set(ME.loadouts.map(l => String(l.name || '').toLowerCase()));
    while (names.has(('loadout ' + n).toLowerCase())) n++;
    let k = ME.loadouts.length + 1, id; const used = new Set(ME.loadouts.map(l => l.id));
    do { id = 'l' + k++; } while (used.has(id));
    const usedIc = new Set(ME.loadouts.map((l, i) => loIconPick(l, i)[0]));   // (an old one has none of its own: what it shows counts)
    const ic = (LO_ICONS.find(x => !usedIc.has(x[0])) || LO_ICONS[ME.loadouts.length % LO_ICONS.length])[0];
    ME.loadouts.push({ id, name: 'Loadout ' + n, ic, ap: base });
    ME.cur = id; ME.ap = joinAp(sp.p, base); CUST.mine = null; refreshDraftView();
    toast('New loadout added. Press Save to keep it.');
  });
}
function deleteLoadout(id) {
  if (ME.loadouts.length <= 1) { toast('You need at least one loadout.'); return }
  draftGate(() => {
    const i = ME.loadouts.findIndex(x => x.id == id); if (i < 0) return;
    const wasCur = id == ME.cur;
    ME.loadouts.splice(i, 1);
    if (wasCur) {
      const next = ME.loadouts[Math.min(i, ME.loadouts.length - 1)], sp = splitAp(ME.saved || ME.ap);
      ME.cur = next.id; ME.person = sp.p; ME.ap = joinAp(sp.p, next.ap);
    }
    refreshDraftView();
    toast('Loadout removed. Press Save to keep it.');
  });
}
function saveDraft() {
  const l = ME.loadouts.find(x => x.id == ME.cur); if (l && !String(l.name || '').trim()) l.name = 'Loadout';
  if (CUST && CUST.want) store.set('apw', CUST.want);
  lookSave(); buildLoadouts(); if (!$('cust').hidden) showAp(); toast('Saved');
}
function closeCustNow() {
  MENU.mode = 'home'; MENU.view = 'home'; MENU.spinT = 0; custMore(false); loPopClose(); qbFirstOff();
  CUST.last = null; $('cust').hidden = true; showAp();
  $('mHome').hidden = false; $('menu').classList.remove('cz'); gearSync();
  if (DEV != 'touch') $('bCust').focus();
}
function closeCust() {
  if (lookDirty()) {
    dlgOpen({ title: 'Save your changes?', text: 'Your person or loadout changes are not saved yet. Save them before you leave?',
      buttons: [['Cancel', 'txt'], ['Discard', 'txt', () => { lookRestore(); refreshDraftView(); closeCustNow(); }], ['Save', 'big', () => { saveDraft(); closeCustNow(); }]] });
    return;
  }
  closeCustNow();
}
$('bCust').onclick = () => openCust(); $('bHot').onclick = () => openCust(); $('bCDone').onclick = closeCust;

/* called when the look changes from outside (account login, settings closed) */
function menuSync() {
  if (!lookDirty()) lookAdopt();
  wantFeats();   // a look from outside: its own feats, not the ones chosen for the last one
  CUST.last = null; showAp(1);
  if (typeof nameUIUpdate == 'function') nameUIUpdate();
  if (!$('cust').hidden) { custUI(); statsUI() }
  if ($('bCSave')) { buildLoadouts(); updateSaveBtn() }
  menuLoadoutUI();
  qbSync();
}
/* the loadout picker on the main menu: the person standing there is shown in each saved loadout */
function menuLoadoutUI() {
  const bar = $('mloPick'); if (!bar || typeof myLoadouts != 'function') return;
  const L = myLoadouts(), l = L.find(x => x.id == ME.cur) || L[0];
  /* with one loadout there is nothing to switch */
  bar.hidden = !l || L.length < 2; if (bar.hidden) return;
  const n = $('mloName'); if (n.textContent != l.name) n.textContent = l.name;
  bar.setAttribute('aria-label', 'Loadout to show: ' + l.name);
}
function menuLoadoutGo(d) {
  const L = myLoadouts(); if (L.length < 2) return;
  let i = L.findIndex(x => x.id == ME.cur); if (i < 0) i = 0;
  const n = L[(i + d + L.length) % L.length];
  if (loadoutUse(n.id)) { menuSync(); const b = $('mloPick'); if (b) { b.classList.remove('bump'); b.classList.add('bump'); clearTimeout(menuLoadoutGo.t); menuLoadoutGo.t = setTimeout(() => b.classList.remove('bump'), 180) } if (typeof toast == 'function') toast('Loadout: ' + n.name); }
}
if ($('mloPrev')) $('mloPrev').onclick = () => menuLoadoutGo(-1);
if ($('mloNext')) $('mloNext').onclick = () => menuLoadoutGo(1);

/* ---------- changing the look ---------- */
/* the look in the picture and in the numbers: your person as they start a night; while you are looking at the guns or at
   the ordinary things, with the one you touched last in their hands */
function lookAp() {
  /* (or whoever is being tried on in Quick build, 93d) */
  const M = custAp(), H = M === ME.ap && (CUST.last == 'hp' ? 1 : CUST.last == 'st' ? 0 : M.pg), L = CUST.lk; if (L && L.of === M && L.H === H) return L.ap;
  const ap = wornAp(H === false || H == M.pg ? M : {...M, pg: H});
  CUST.lk = {of: M, H, ap}; return ap;
}
/* what hides the things on a page: your person takes it off while you are on it, so that a shirt under a ghillie suit or
   hair under a hat is always in the picture. Only in the picture: your numbers are still those of all you wear */
const LONG_OVER = [1, 2, 5, 6];
const PEEL = {
  /* (a ghillie suit has a hood of its own that covers the hair) */
  face: a => ({hat: 0, sg: 0, f: 0, fg: 0, sc: 0, ...(a.ol == 2 ? {ol: 0} : {})}),
  top: a => CUST.last == 'top' || CUST.last == 'c1' ? {ol: 0} : null,
  legs: a => LONG_OVER.includes(a.ol) ? {ol: 0} : null,
  feet: a => LONG_OVER.includes(a.ol) ? {ol: 0} : null,
  /* (the hands empty: a gun held low hangs across the belt) */
  belt: a => ({ol: 0, st: 1}),
};
function seenAp() {
  const w = lookAp(), off = PEEL[CUST.tab] && !QB.on && !$('cust').hidden && PEEL[CUST.tab](w), L = CUST.sk, key = off && CUST.tab + JSON.stringify(off);
  if (!off || Object.keys(off).every(k => (w[k] | 0) == off[k])) return w;
  if (L && L.w === w && L.key == key) return L.ap;
  const ap = {...w, ...off}; Object.defineProperty(ap, '_p', {value: ap});
  CUST.sk = {w, key, ap}; return ap;
}
/* the person in the picture takes on the look: clothes change with a wipe, things in the hands by the hands. now: at once */
const WIPE_KEYS = ['gl', 'hat', 'tc', 'f', 'sc', 'bc', 'top', 'c1', 'ol', 'oc', 'pc', 'sh', 'hair', 'hc', 'beard'];
function showAp(now) {
  const c = menuChar(), a = seenAp(), old = c && c.ap; if (!c || old === a) return;
  /* (picked again before the hands are done: they turn back half way) */
  if ((MENU.swap ? MENU.swap.st : old.st) != a.st) { if (MENU.swap) { MENU.swap = null; c.act = c.useP = null } now ? (c.ap = a, menuEquip(c, a.st, true)) : menuSwapKit(a.st) }
  if (!now && !MENU.wipe && WIPE_KEYS.some(k => old[k] !== a[k])) menuWipe(old);
  c.ap = a; menuHeadGear(c);
}
/* something of this field was picked: it is what you are looking at now */
function custSee(k) {
  if (tabKeys(CUST.tab).includes(k)) CUST.last = k;
}
const FEATK = FEAT.map(f => f[0]), featsOf = ap => Object.fromEntries(FEATK.map(k => [k, clamp(round(ap[k] ?? featMid(k)), 0, 5)]));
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
function ownAp(ap, want) { ME.ap = cleanAp(ap); CUST.want = want; CUST.mine = ME.ap; updateSaveBtn() }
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
  CUST.last = null; for (const k in ME.ap) if (ME.ap[k] !== old[k]) custSee(k);
  showAp();
  $('bUndo').disabled = !CUST.undo.length; custUI(); statsUI();
}
const tabKeys = t => t == 'name' ? ['name'] : t == 'points' ? FEATK : fieldsOf(t).flatMap(f => [f.k, ...(f.also ? [f.also[0]] : []), ...((f.more || []).map(m => m[0]))]);
/* Undo, Randomize and Reset live in a small menu behind the ⋮ button, and Randomize and Reset ask first */
const bodyTab = () => CUST.tab == 'body';
const tabName = () => (CTABS.find(t => t[0] == CUST.tab) || ['', '', 'look'])[2];
function custReset() { if (CUST.tab == 'name') return; const o = {...ME.ap}; for (const k of tabKeys(CUST.tab)) o[k] = AP0[k]; CUST.pushT = 0; setAp(o); custUI() }
function custRand() {
  if (CUST.tab == 'name') return;
  const r = randAp(random, 1), o = {...ME.ap}, B = randBody(random, 1, ME.ap.sx);
  if (bodyTab()) for (const k of ['h', 'b', 'wi']) o[k] = B[k];   // the looks stay
  else if (CUST.tab == 'points') { for (const k of FEATK) o[k] = 0; for (let n = ptsOf(o); n > 0;) { const k = FEATK[floor(random() * 6)]; if (o[k] < 5) { o[k]++; n-- } } }
  else {
    const K = tabKeys(CUST.tab); for (const k of K) if (k in r) o[k] = r[k];
    for (const q of NOT_WITH) if (clash(q, o)) o[K.includes(q.by) ? q.by : q.off] = 0;   // (what is on another page stays on)
  }
  CUST.pushT = 0; setAp(o); custUI();
  if (typeof achGet == 'function') achGet('l_rand');   // achievements (96b-ach)
}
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
  if (CUST.tab == 'name') { openNameFlow(); return }
  const t = tabName();
  /* (body: its looks stay when it is a random one) */
  const what = k == 'rand' && bodyTab() ? 'your height, build and wits' : 'everything under ' + CTABS.find(t => t[0] == CUST.tab)[1], back = ' Undo brings yours back, and nothing is kept until you press Save.';
  const Q = {
    rand: ['Randomize your ' + t + '?', 'This picks ' + what + ' at random.' + back, 'Randomize', custRand],
    reset: ['Reset your ' + t + '?', 'This puts ' + what + ' back to the starting choice.' + back, 'Reset', custReset],
  }[k];
  if (!Q) return;
  /* only ever on a yes: if the question cannot be shown, nothing changes */
  dlgOpen({title: Q[0], text: Q[1], buttons: [['Cancel', 'txt'], [Q[2], 'big', Q[3]]], cls: 'ask'});
}
$('bUndo').onclick = () => { custUndo(); $('bUndo').disabled = !CUST.undo.length; if (!CUST.undo.length) custMore(false) };
$('bReset').onclick = () => custAsk('reset');
$('bRand').onclick = () => custAsk('rand');
$('bDice').onclick = () => { custMore(false); dlgOpen({ title: 'Open Quick build?', text: 'It makes a new person for you to try on. Yours is kept until you press Save.', returnFocus: $('bMore'), buttons: [['Cancel', 'txt'], ['Open', 'big', () => { qbOpen(); return false }]] }) };   // Quick build: whole people (93d)
$('bMore').onclick = e => { e.stopPropagation(); custMore() };
addEventListener('pointerdown', e => { if (CUST.more && !e.target.closest('#cMore,#bMore')) custMore(false) }, true);

/* Nothing moves (owner message 105): changing anything on this page only changes what its numbers and bars say, never the
   height of a row or of the page, or where it is scrolled to. So a line whose words change is one line whatever it says.
   scripts/test-cust-still.mjs drags every slider and presses every choice, and fails on any movement. */

/* ---------- building the panel ---------- */
function custUI() {
  buildLoadouts();
  /* the same page as already shown: new values in the same controls, nothing rebuilt */
  if (CUST.page == CUST.tab && $('cbody').childElementCount) { custHead(); custValues(); return }
  UPD.length = 0;
  const tb = $('ctabs'); const loBar = $('loBar') || LO_BAR_NODE; tb.textContent = '';
  const grp = CUST.grp = tabGrp(CUST.tab); (CUST.grpTab = CUST.grpTab || {})[grp] = CUST.tab;
  tb.dataset.grp = grp; $('cust').dataset.sec = grp;
  /* your person and your loadouts, two clear sections. A phone has room for two tabs, Person and Loadouts, and shows the kinds
     of the one that is on; a computer has both in one rail, split by a line (the CSS decides). The loadout switch is part of the
     Loadout section, above its kinds. */
  const sec = el('div', 'csec'); sec.setAttribute('role', 'group'); sec.setAttribute('aria-label', 'Person or loadouts');
  for (const [g, n] of [['person', 'Person'], ['loadout', 'Loadouts']]) {
    const b = el('button'); b.type = 'button'; b.dataset.sec = g; b.setAttribute('aria-pressed', g == grp ? 'true' : 'false'); b.append(el('span', null, n));
    b.onclick = () => custSec(g); sec.append(b);
  }
  tb.append(sec);
  for (const [g, gn, gt] of [['person', 'Person', 'for every loadout'], ['loadout', 'Loadout', 'clothes and gear']]) {
    let first = true;
    for (const [v, n] of CTABS) {
      if (!tabKeys(v).length || tabGrp(v) != g) continue;
      if (first) {
        const lab = el('div', 'ctglabel'); lab.append(el('b', null, gn), gt); lab.dataset.grp = g; lab.setAttribute('aria-hidden', 'true'); tb.append(lab);
        if (g == 'loadout' && loBar) tb.append(loBar);
        first = false;
      }
      const b = el('button'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + TAB_IC[v] + '</svg>'; b.append(el('span', null, n));
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', v == CUST.tab); b.dataset.v = v; b.dataset.grp = g;
      b.onclick = () => { if (CUST.tab != v) custGo(v) };
      tb.append(b);
    }
  }
  custHead();
  const d = $('cbody'); d.textContent = ''; d.dataset.tab = CUST.tab;
  if (CUST.tab == 'name') d.append(namePanel());
  else {
    if (bodyTab() || CUST.tab == 'points') d.append(ptsBar());
    if (CUST.tab == 'points') featsUI(d);
    for (const f of fieldsOf(CUST.tab)) d.append(f.type == 'gear' ? gearField(f) : f.type == 'pref' ? prefField(f) : fieldUI(f));
  }
  CUST.page = CUST.tab;
  custValues(); custMoreBelow();
}
/* to another kind of thing: your person is back in what they start a night with */
function custGo(v) {
  CUST.tab = v; CUST.grp = tabGrp(v); (CUST.grpTab = CUST.grpTab || {})[CUST.grp] = v;
  CUST.last = null; MENU.view = TAB_CAM[v]; MENU.spinT = 0;
  showAp(); custUI(); statsUI(); $('cbody').scrollTop = 0;
}
/* the two phone tabs have to say the same thing (no tabs on a computer) */
function custSec(g) {
  if (g == CUST.grp) return;
  const had = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.sec ? 1 : 0;
  const ok = v => v && TAB_CAM[v] && tabKeys(v).length && tabGrp(v) == g;
  let v = CUST.grpTab && CUST.grpTab[g];
  if (!ok(v)) v = (CTABS.find(([t]) => ok(t)) || [])[0];
  if (v) custGo(v);
  if (had) { const b = $('ctabs').querySelector('.csec [data-sec=' + g + ']'); b && b.focus({preventScroll: true}) }
}
function custHead() {
  $('bRandT').textContent = 'Randomize ' + tabName(); $('bResetT').textContent = 'Reset ' + tabName();
  const nmt = CUST.tab == 'name'; $('bRand').disabled = nmt; $('bReset').disabled = nmt;
  $('bUndo').disabled = !CUST.undo.length; updateSaveBtn();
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
    /* (ok: which of them go with this body; the others are not there to pick) */
    /* what only a man's or a woman's body has stands in a line of its own at the end, so the rest stays where it is when the body changes */
    if (f.ok) { const own = el('div', 'chips'); own.style.flexBasis = '100%'; B.forEach((b, i) => { if (!f.ok({sx: 0}, i) || !f.ok({sx: 1}, i)) own.append(b) }); w.append(own) }
    UPD.push(() => { const v = ME.ap[f.k]; B.forEach((b, i) => { b.setAttribute('aria-checked', i == v); if (f.ok) b.hidden = !f.ok(ME.ap, i) }); val.textContent = '' });
  }
  if (f.when) UPD.push(() => { const off = !visible(f); r.classList.toggle('off', off); r.inert = off; if (off) val.textContent = OFF_WHY[f.k] || '' });
  return r;
}
/* ---------- the points ----------
   The points this body gets to spend (39-stats bodyPts) and how many are left, on one line that stays at the top of Points,
   where they are spent, and of Body, whose sliders give and take them. When a body gets fewer than you had spent, it says how many were taken back; the feats show which
   ones (the hollow marks), and a body that gets them again brings them back */
function ptsBar() {
  const box = el('div', 'pbar'), n = el('b', 'pbn'), left = el('span', 'pbl');
  left.setAttribute('role', 'status'); box.append(n, left);
  UPD.push(() => {
    const max = ptsOf(ME.ap), L = max - ptsUsed(ME.ap), want = wantFeats(), back = FEATK.reduce((s, k) => s + max0(want[k] - ME.ap[k]), 0);
    const t = back ? back + ' taken back' : L > 0 ? L + ' left' : 'None left';
    n.textContent = max + ' points'; if (left.textContent != t) left.textContent = t;
    left.className = 'pbl' + (back || L > 0 ? ' some' : '');
  });
  return box;
}
const max0 = v => max(0, v);
/* what you wear and carry: a card per choice with its picture and a word (93d-thing-pics). One is picked, and it is the one
   your person has on. A choice that would take off something of another kind (a cap: the goggles) shows that thing,
   struck through, in its corner; picking it does so (39e putOn) */
/* (is the thing a choice would take off shown in this same tab? Then it is picked in this list, one thing at a time,
   and no "doesn't work with" mark is needed: owner: inside one tab you can only pick one thing) */
function fieldShowsChoice(f, k, i) {
  if (f.k == k) return (f.list || (f.opts || []).map((_, n) => n)).includes(i);
  return [...(f.also ? [f.also] : []), ...(f.more || [])].some(([ek, ids]) => ek == k && ids.includes(i));
}
function gearField(f) {
  const r = el('div', 'cf kit gear'); r.dataset.k = f.k;
  const h = el('div', 'cfh'), when = el('span', 'cfw'); h.append(el('span', 'cfl', f.name)); if (f.when) h.append(when); r.append(h);
  const g = el('div', 'kitg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', f.name);
  const EX = [...(f.also ? [f.also] : []), ...(f.more || [])];
  const L = [...(f.list || f.opts.map((_, i) => i)).map(i => [f.k, i]), ...EX.flatMap(([ek, ids]) => ids.map(i => [ek, i]))];
  const B = L.map(([k, i]) => {
    const n = APN[k][i], b = picBtn(k, i, n); b.setAttribute('role', 'radio');
    b.onclick = () => setAp(putOn(ME.ap, k, i), [k]);
    b.addEventListener('focusin', () => MENU.view = k == 'so' && BELT_KIT[i] == 'walkie' ? 'near' : f.cam || TAB_CAM[CUST.tab]);   // (that one is on the chest)
    g.append(b); return [b, k, i, n];
  });
  r.append(g);
  UPD.push(() => {
    /* (nothing picked is the ordinary field's own None: the other field of the kind is empty then too) */
    for (const [b, k, i, n] of B) {
      const on = ME.ap[k] == i && !(EX.some(([ek]) => ek == f.k) && ME.ap[f.k] > 0), x0 = on ? null : takesOff(ME.ap, k, i), x = x0 && !fieldShowsChoice(f, x0[0], x0[1]) ? x0 : null;
      b.setAttribute('aria-checked', on); picBar(b, x ? picKeyOf(x[0], x[1]) : '');
      const t = x ? n + ' \u2014 doesn\'t work with ' + APN[x[0]][x[1]].toLowerCase() : n; if (b.title != t) { b.title = t; b.setAttribute('aria-label', t) }
    }
    if (f.when) { const no = !visible(f); r.classList.toggle('off', no); r.inert = no; when.textContent = no ? OFF_WHY[f.k] || '' : '' }
  });
  return r;
}
/* Which of the two things for your hands you start with: the very two you picked, side by side; the lit one is it. (A game
   that does not allow it gives you the other: 39e wornAp) */
function prefField(f) {
  const r = el('div', 'cf kit gear pref'); r.dataset.k = f.k;
  const h = el('div', 'cfh'); h.append(el('span', 'cfl', f.name)); r.append(h);
  const g = el('div', 'prefg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', f.name);
  const B = [[1, 'hp'], [0, 'st']].map(([v, k]) => {
    const b = el('button', 'kc pk pf'), p = el('span', 'pfp'), n = el('b'); b.setAttribute('role', 'radio'); b.append(p, n);
    b.onclick = () => setAp({...ME.ap, pg: v}, ['pg']);
    b.addEventListener('focusin', () => MENU.view = f.cam);
    g.append(b); return [b, v, k, p, n];
  });
  r.append(g);
  UPD.push(() => { for (const [b, v, k, p, n] of B) {
    const i = ME.ap[k] | 0, key = picKeyOf(k, i), t = THWORD[k][i];
    b.setAttribute('aria-checked', ME.ap.pg == v); b.setAttribute('aria-label', t);
    if (p.dataset.p != key) { p.dataset.p = key; const q = picEl(key), o = p.firstChild; if (o) { o.className = q.className; o.style.cssText = q.style.cssText; o.innerHTML = q.innerHTML } else p.append(q) }   // (the same element: nothing on the page is new)
    if (n.textContent != t) n.textContent = t;
  } });
  return r;
}
const KIT_IC = {
  torch: '<path d="M12 3c2 2.4 3.2 3.9 3.2 5.8a3.2 3.2 0 0 1-6.4 0c0-1.3.8-2.2 1.4-3.3.6.6.9 1.2.9 1.8.8-1.3 1.2-2.5.9-4.3zM10.5 12.5h3l-.6 8.5h-1.8z"/>',
  none: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v5.5M14 10.5V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.2 6.5-5.5 6.5-2.8 0-4.2-1.3-5.5-3.7L4.2 13.5a1.4 1.4 0 0 1 2.4-1.4L8 14"/>',
  stick: '<path d="M5 20 18 5M14 9l3 1M10 13l-2.5-.5"/>',
  rock: '<path d="M5 16c-1-3 1-7 4-8.5 3-1.5 7-1 9 1.5s1.5 6.5-1 8-9 2-12-1z"/>',
  flashlight: '<path d="M9 3h6v4l-1.5 2.5V20a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1V9.5L9 7zM9 7h6M12 13v2"/>',
  revolver: '<path d="M3 9h12l1-2h3v3l-2 1v1H9l-1 2-1 4H4l1-5H3zM9 12v2.5h2.5L12 12M17 8h4"/>',
  rifle: '<path d="M2 12h9v-1h11v2h-8v1h-2v4h-2.500v-4H8l-2 1-2.500 3H2zM9 7.500h6V10H9zM10.500 10v1M13.500 10v1"/>',
  shotgun: '<path d="M2 11h15l2-1h3v2h-3l-1 1H9l-2 1-3 4H2l2-5H2z"/>',
  map: '<path d="M3 6.5 9 4l6 2.5L21 4v13.500L15 20l-6-2.500L3 20zM9 4v13.500M15 6.500V20"/><path d="M5.500 14.500c1.500-2 2.500.5 3.500-1.500M11 9l2.500 2.500M13.500 9 11 11.500"/>',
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
      /* (still there for keys and a controller: one that went away under the frame would throw it somewhere else) */
      r.minus.setAttribute('aria-disabled', v <= 0); r.plus.setAttribute('aria-disabled', v >= 5 || L <= 0);
    }
  });
}

/* ---------- keyboard and controller ---------- */
const custOpen = () => G.phase == 'menu' && !$('menu').hidden && MENU.mode == 'cust' && $('set').hidden;
function custTab(n) { const T = CTABS.filter(([v]) => tabKeys(v).length).map(t => t[0]), i = T.indexOf(CUST.tab); custGo(T[(i + n + T.length) % T.length]); const b = $('ctabs').querySelector('[aria-selected=true]'); b && b.focus() }
addEventListener('keydown', e => {
  if (!custOpen() || DLG.on || e.defaultPrevented) return;
  if (e.code == 'Escape') { e.preventDefault(); if (CUST.more) { custMore(false); $('bMore').focus() } else closeCust() }
  else if (CUST.more && (e.code == 'ArrowDown' || e.code == 'ArrowUp')) {
    /* up and down through the More menu */
    e.preventDefault();
    const L = [...$('cMore').querySelectorAll('button:not(:disabled)')], i = L.indexOf(document.activeElement);
    const n = L[(i + (e.code == 'ArrowDown' ? 1 : -1) + L.length) % L.length]; n && n.focus();
  }
  else if (e.target && e.target.dataset && e.target.dataset.sec && /^Arrow/.test(e.code)) { e.preventDefault(); custSec(e.target.dataset.sec == 'person' ? 'loadout' : 'person') }
  else if (e.target && e.target.getAttribute && e.target.getAttribute('role') == 'tab' && /^Arrow/.test(e.code)) { e.preventDefault(); custTab(/Right|Down/.test(e.code) ? 1 : -1) }
  else if ((e.ctrlKey || e.metaKey) && e.code == 'KeyZ') { e.preventDefault(); custUndo() }
});
addEventListener('keydown', e => { if (G.phase == 'menu' && MENU.mode == 'home' && !$('menu').hidden && $('set').hidden && e.code == 'KeyC' && !e.repeat && document.activeElement.tagName != 'INPUT' && navTop()?.screen == $('menu')) openCust() });
/* controller extras on the character screen: Y picks at random, the right stick turns your person */
let custPad = [];
function custPadTick(dt) {
  const g = padOf(); if (!g) return;
  const B = g.buttons.map(b => b.pressed), was = custPad, P = i => B[i] && !was[i]; custPad = B;
  /* B that just closed the settings over this screen should not also close the screen */
  const setWas = CUST.setOpen; CUST.setOpen = !$('set').hidden || !$('how').hidden || !!DLG.on || CUST.more;
  if (!custOpen()) return;
  /* (B, the bumpers and the triggers are the same on every screen: 97b navPad) */
  if (P(3) && !setWas && !LO_POP.open && CUST.tab != 'name') custAsk('rand');
  const x = g.axes[2] || 0; if (abs(x) > .2) { MENU.spin += x * 2.4 * dt; MENU.spinT = MENU.spin }
}
