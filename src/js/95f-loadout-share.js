/* ===== Loadouts from friends (owner message 370; docs/work/loadout-share.md) =====
   In the loadouts window every loadout has Share: to one friend or more, who get a copy: at once, or when they are here next. It waits
   for them as a quiet card and at the top of their loadouts window: Look, Keep, No thanks. Only the loadout goes, never the body, the
   face or the name of whoever sends it; the server asks whether the two are friends at that moment (server/social.js loGive). */
const GFT = {L: [], gone: new Set()};   // L: what waits for me, [{g, id: who sent it, by: their name, name, as: what it is called when kept, ic, ap}]; gone: answered already
const GFT_MANY = 10;               // friends at a time (the server's LO_MANY)

/* what comes in is somebody else's: a loadout made for my own person, by the rules of my own page, and clean words */
function gftIn(x) {
  if (!x || typeof x != 'object' || typeof x.g != 'string' || !x.ap || typeof x.ap != 'object') return null;
  const by = cleanName(x.n) || 'a friend', nm = ageState() == 'a' && typeof x.nm == 'string' ? cleanTitle(x.nm) : '';   // (no words from anybody under 18, or to them: msg 183)
  return {g: x.g, id: String(x.id || ''), by, name: nm || 'Loadout', as: nm || limitText('Loadout from ' + by, TITLE_MAX), ic: LO_ICONS.some(i => i[0] == x.ic) ? x.ic : LO_ICONS[0][0], ap: gftAp(x.ap)};
}
const gftAp = ap => { const o = {}; for (const k in ap) if ((Object.hasOwn(AP0, k) || k == 'gn') && !PERSON_KEYS.has(k)) o[k] = ap[k]; return splitAp(joinAp(splitAp(ME.saved || ME.ap).p, o)).l };
function gftGot(m) {
  if (m.op == 'logive') {
    const n = (Array.isArray(m.sent) ? m.sent : []).length, no = Array.isArray(m.no) ? m.no.filter(t => typeof t == 'string') : [];
    if (!n) toast(m.err || no[0] || 'That did not work. Try again.', 5);
    else toast('Shared with ' + (n == 1 ? cleanName(m.sent[0]) || 'your friend' : n + ' friends') + '.' + (no.length ? ' ' + no[0] : ''), no.length ? 6 : 3);
    return;
  }
  GFT.L = (Array.isArray(m.L) ? m.L : []).slice(0, 40).map(gftIn).filter(Boolean);
  for (const x of GFT.L) if (GFT.gone.has(x.g)) Net.send('fr', {op: 'lodone', g: x.g});   // (the line was down when I answered)
  GFT.L = GFT.L.filter(x => !GFT.gone.has(x.g));
  /* told once for each, on this device; a muted friend's only waits in the window */
  const seen = store.get('gftseen', []), was = new Set(Array.isArray(seen) ? seen : []), nw = GFT.L.filter(x => !was.has(x.g) && hearsAll(x.id));
  store.set('gftseen', GFT.L.map(x => x.g));
  if (LO_POP.open) ncDrop('gft');   // (the window shows it already)
  else if (nw.length == 1) ncCard({id: 'gft', k: 'gft', title: nw[0].name + ' from ' + nw[0].by, text: 'A loadout for you.', acts: [['Look', 'big', () => gftLook(nw[0].g)], ['Later', 'txt']], ttl: 12});
  else if (nw.length) ncCard({id: 'gft', k: 'gft', title: nw.length + ' loadouts from friends', text: 'They wait in Customize, Loadouts.', acts: [['Look', 'big', () => { if (G.phase == 'menu' && !$('mHome').hidden && !$('menu').hidden) { openCust('top'); loPopOpen() } else gftLook(nw[0].g) }], ['Later', 'txt']], ttl: 12});
  if (!GFT.L.length) ncDrop('gft');
  gftDraw();
}
/* the loadouts window and its button, wherever they are open (never while a name is being typed) */
function gftDraw() {
  if (!$('loPop')) return;
  if (LO_POP.open && LO_POP.edit) { loBarBuild(); return }   // (the list is built when they are done)
  const at = $('loList'), top = at ? at.scrollTop : 0, h = at ? at.scrollHeight : 0;
  buildLoadouts(); if (!LO_POP.open) return;
  loPopBuild(); const L = $('loList'); L.scrollTop = top < 5 ? 0 : max(0, top + L.scrollHeight - h);   // what they were looking at stays where it is
}
/* answered: gone here at once, and from the server */
function gftDone(g) { GFT.gone.add(g); GFT.L = GFT.L.filter(x => x.g != g); Net.send('fr', {op: 'lodone', g}); ncDrop('gft'); gftDraw() }

/* at the top of the loadouts window: what friends sent */
function gftCards(list) {
  for (const x of [...GFT.L].reverse()) {
    const c = el('div', 'gftc'), t = el('div', 'gftt'), w = el('div', 'gftw'), i = el('span', 'loIco'), r = el('div', 'gftb'), id = k => 'gft-' + k + '-' + x.g;
    i.setAttribute('aria-hidden', 'true'); i.innerHTML = '<svg viewBox="0 0 24 24">' + loIconPick(x)[2] + '</svg>';
    w.append(el('b', 'loPickN', x.name), el('small', null, 'From ' + x.by)); t.append(i, w);
    const B = (k, n, cls, fn) => { const b = el('button', cls, n); b.type = 'button'; b.id = id(k); b.dataset.k = k; b.setAttribute('aria-label', n + ': ' + x.name + ' from ' + x.by); b.onclick = fn; r.append(b) };
    B('look', 'Look', 'sm', () => gftLook(x.g)); B('keep', 'Keep', 'sm', () => gftKeep(x.g)); B('no', 'No thanks', 'sm', () => gftNo(x.g));
    c.append(t, r); list.prepend(c);
  }
}
/* the window's focus, when the card under it has gone */
const gftFocus = () => { if (LO_POP.open && DEV != 'touch' && !DLG.on && !$('loPop').contains(document.activeElement)) { const f = $('loPop').querySelector('.gftb [data-k=keep]') || $('loPop').querySelector('.loPick[aria-pressed=true]'); f && f.focus({preventScroll: true}) } };
function gftNo(g) { gftDone(g); gftFocus() }

/* what is in it, in the character screen's own words: only what is something */
function gftThings(ap) {
  const a = cleanAp(joinAp(splitAp(ME.saved || ME.ap).p, ap)), L = [];
  for (const k of ['sg', 'hat', 'fg', 'f', 'sc', 'ol', 'top', 'gl', 'sh', a.pg ? 'hp' : 'st', 'so', 'bo']) {
    const n = APN[k] && APN[k][a[k]]; if (typeof n == 'string' && !/^(no|none|nothing|bare|barefoot)\b/i.test(n) && !L.includes(n)) L.push(n);
  }
  return L;
}
/* Look: my own person in it, and what it is made of */
function gftLook(g) {
  const x = GFT.L.find(x => x.g == g); if (!x) { toast('It is not here any more.'); return }
  ncDrop('gft');
  const ap = joinAp(splitAp(ME.saved || ME.ap).p, x.ap), box = el('div', 'gftl'), st = el('div', 'port stage'), fr = el('div', 'gftst'), L = el('ul', 'gftth');
  st.setAttribute('aria-label', 'You in ' + x.name + '. Drag, or use the arrow keys, to turn.');
  for (const n of gftThings(x.ap)) L.append(el('li', null, n));
  fr.append(st); box.append(fr, L);
  const act = fn => () => { dlgClose(true); fn(); return false };
  if (!dlgOpen({title: x.name, text: 'From ' + x.by + '. This is you in it.', body: box, buttons: [['No thanks', 'txt', act(() => gftNo(g))], ['Keep', 'big', act(() => gftKeep(g))]], cls: 'gft', focus: 1})) return;
  portStage(st, ap, {frame: 'full'});
}
/* Keep: a copy among my own. With no room left I choose which one goes; nothing of mine is ever lost in silence */
function gftKeep(g) {
  const x = GFT.L.find(x => x.g == g); if (!x) { toast('It is not here any more.'); return }
  draftGate(() => { if (ME.loadouts.length < LO_MOST) gftPut(x, ''); else gftFull(x) });
}
function gftFull(x) {
  const L = el('div', 'actl');
  ME.loadouts.forEach((l, i) => {
    const b = el('button'), ic = el('span', 'loIco'), n = l.name || 'Loadout'; b.type = 'button'; ic.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + loIconPick(l, i)[2] + '</svg>';
    const w = el('span', 'gftw'), on = l.on ? loOnTxt(l) : 'Never'; w.append(el('span', 'loPickN', n)); if (on != 'Never') w.append(el('small', null, 'Comes on for ' + on));   // (that goes with it)
    b.append(ic, w); if (l.id == ME.cur) b.append(el('span', 'loBadge', 'In use'));
    b.setAttribute('aria-label', 'Replace ' + n + (on != 'Never' ? ', comes on for ' + on : '')); b.onclick = () => { dlgClose(true); gftPut(x, l.id) }; L.append(b);
  });
  /* (from the button inside another pop-up: that one closes first) */
  setTimeout(() => dlgOpen({title: 'Which one goes?', text: 'You have ' + LO_MOST + ' loadouts, the most there can be. ' + x.as + ' takes the place of the one you choose.', body: L, buttons: [['Cancel', 'txt']], cls: 'ask acts gftf', focus: DEV == 'touch' ? undefined : L.firstChild}), 0);
}
function gftPut(x, over) {
  const at = ME.loadouts.findIndex(l => l.id == over); if (over && at < 0 || !over && ME.loadouts.length >= LO_MOST) return;
  const rest = ME.loadouts.filter(l => l.id != over), names = new Set(rest.map(l => String(l.name || '').trim().toLowerCase())), ids = new Set(ME.loadouts.map(l => l.id));
  let name = x.as, id; for (let n = 2; names.has(name.toLowerCase()); n++) name = limitText(x.as, TITLE_MAX - 3) + ' ' + n;
  let k = 1; do { id = 'l' + k++ } while (ids.has(id));
  const l = {id, name, ic: x.ic, ap: JSON.parse(JSON.stringify(x.ap))}, worn = over && over == ME.cur, was = at >= 0 && ME.loadouts[at].name;
  if (at >= 0) ME.loadouts.splice(at, 1, l); else ME.loadouts.push(l);
  if (worn) { ME.cur = id; ME.ap = joinAp(splitAp(ME.saved || ME.ap).p, l.ap) }   // (the one in use was replaced: this one is in use)
  lookSave(); gftDone(x.g);
  if (!$('cust').hidden) refreshDraftView(); else { if (typeof menuSync == 'function') menuSync(); if (!$('lobby').hidden) lobbyUI() }
  toast(name + ' is one of your loadouts now' + (was ? ', in place of ' + was : '') + '.', 4); gftFocus();
}

/* ---------- Share ---------- */
/* its button on a loadout: only where there are friends to share with (signed in, on the game's server) */
function gftShareBtn(l) {
  if (!frOnline()) return null;
  const b = el('button', 'sm loShare', 'Share'); b.type = 'button'; b.id = 'loShare-' + l.id; b.setAttribute('aria-label', 'Share ' + (l.name || 'Loadout') + ' with friends');
  b.onclick = () => gftAsk(l.id); return b;
}
function gftAsk(id) {
  const l = ME.loadouts.find(l => l.id == id); if (!l) return;
  const nm = cleanTitle(l.name) || 'Loadout', ap = l.id == ME.cur ? splitAp(ME.ap).l : l.ap;   // (as it looks now, saved or not)
  if (!FR.fr.length) {
    dlgOpen({title: 'Share ' + nm, text: 'Loadouts go to friends only, and you have none here yet.', buttons: [['Not now', 'txt'], ['Find friends', 'big', () => { dlgClose(true); draftGate(() => { loPopClose(); closeCustNow(); frOpen() }); return false }]], cls: 'ask'}); return;
  }
  const on = new Set(), box = el('div', 'gfts'), list = el('div', 'gftp'), none = el('p', 'dim', 'Nobody by that name.');
  const fr = [...FR.fr].map(f => ({f, n: cleanName(f.name) || 'No name yet', up: f.st && f.st != 'off' ? 1 : 0})).sort((a, b) => b.up - a.up || a.n.localeCompare(b.n));
  const go = () => { const b = $('dlgR').querySelector('.big'); if (!b) return; b.disabled = !on.size; b.textContent = on.size > 1 ? 'Share with ' + on.size : 'Share' };
  for (const x of fr) {
    const b = el('button', 'gftr'), av = portEl(x.f.ap, {w: 34, h: 34, frame: 'bust'}, 'av'), c = el('i', 'gftk'); c.innerHTML = svg('check');
    b.type = 'button'; b.dataset.id = x.f.id; b.setAttribute('aria-pressed', 'false'); if (x.up) av.append(el('i', 'dot on'));
    b.append(av, frName(el('b', 'pnm', x.n), x.f.fc), c); x.b = b;
    b.onclick = () => {
      if (!on.delete(x.f.id)) { if (on.size >= GFT_MANY) { toast('Up to ' + GFT_MANY + ' friends at a time.'); return } on.add(x.f.id) }
      b.setAttribute('aria-pressed', on.has(x.f.id) ? 'true' : 'false'); go();
    };
    list.append(b);
  }
  none.hidden = true; list.append(none); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Your friends');
  if (fr.length > 8) {
    const q = el('input'), lb = el('label', 'frs'); q.type = 'text'; q.maxLength = 20; q.placeholder = 'Find a friend'; q.autocomplete = 'off'; q.spellcheck = false; q.setAttribute('aria-label', 'Find a friend');
    lb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>'; lb.append(q); box.append(lb);
    q.oninput = () => { const s = q.value.trim().toLowerCase(); let n = 0; for (const x of fr) { const hit = !s || x.n.toLowerCase().includes(s); x.b.hidden = !hit; n += hit } none.hidden = !!n };
  }
  box.append(list);
  dlgOpen({title: 'Share ' + nm, text: 'They get a copy to look at and keep. Yours stays as it is.', body: box, cls: 'gftd', focus: DEV == 'touch' ? undefined : list.firstChild,
    buttons: [['Cancel', 'txt'], ['Share', 'big', () => {
      if (!frOnline()) { toast('You are offline. Try again in a moment.'); return false }
      Net.send('fr', {op: 'logive', ids: [...on], nm: limitText(l.name, TITLE_MAX), ic: loIconPick(l, ME.loadouts.indexOf(l))[0], ap: outAp(ap)});
    }]]});
  go();
}
