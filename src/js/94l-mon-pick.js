/* ===== Picking the monsters (owner message 341; docs/work/monster-picker.md) =====
   One card for each monster of the night: who plays it, and which kind it is. The same cards stand in the setup (#mcSet) and,
   in the open lobby, behind the button under the list of people (#lwho, #lobMon), where everybody sees them and only the
   host changes them. With somebody still to be drawn there is also who could be: a switch by each person.
   What is chosen is SET.cast, SET.bar and the older SET.who, SET.mk, SET.pick (39ba-mon-cast, which also has the draw). */
const mcSolo = () => !!(LB.host && LB.solo), mcCan = () => !!LB.host && !LB.pub && !LB.cd;
const mcNow = () => monHid() ? secPlan() : mcPlan(LB.host ? SET : LB.cfg || {}, mcSolo());
const mcOut = () => mcNo((LB.host ? SET : LB.cfg || {}).no);
const mcBar = () => (LB.host ? SET.bar : (LB.cfg || {}).bar) || [];
/* who is named for it, if they are here (the older pages' "me" is whoever hosts) */
const mcWho = s => s.w == 'm' ? LB.players.find(p => LB.host ? p.id == Net.id : p === LB.players[0]) : s.w == 'p' ? LB.players.find(p => LB.host ? (p.pid || p.id) == s.p : p.id == s.id) : null;
/* somebody is to be drawn: by choice, or because the one who was named has gone */
const mcOpen = s => s.w == 'r' || s.w != 'a' && !mcWho(s), mcChance = () => mcNow().some(mcOpen);
const mcMayAI = () => mcNow().some(s => s.w == 'a' || mcOpen(s));
/* which of the quick choices says it all: Random, Me, AI ('' for a mix) */
function mcQuick() { const L = mcNow(), al = w => L.every(s => s.w == w); return al('a') ? 'ai' : mcSolo() ? L.some(s => s.w == 'm') ? 'me' : 'rand' : al('r') ? 'rand' : L.length && L[0].w == 'm' && L.slice(1).every(s => s.w == 'a') ? 'me' : '' }
/* in a few words: 'random', 'you play it', 'Mara and AI play them' */
function mcWhoSay() {
  const L = mcNow(), al = mcSolo(); if (al && L.some(s => s.w == 'r')) return 'you or the AI'; if (L.every(mcOpen)) return 'random';
  const na = L.filter(s => s.w == 'a').length, W = L.filter(s => mcWho(s)).map(s => mcWho(s).id == Net.id ? 'you' : cleanName(mcWho(s).name)), one = W.length + na == 1 && L.length == 1;
  if (L.some(mcOpen)) W.push('somebody by chance'); if (na) W.push('AI');
  return (W.length > 1 ? W.slice(0, -1).join(', ') + ' and ' + W[W.length - 1] : W[0]) + (one && W[0] != 'you' ? ' plays ' : ' play ') + (L.length > 1 ? 'them' : 'it');
}

/* ---------- writing it down ---------- */
function mcPut(L) { Object.assign(SET, mcOld(L, myPid(), LB.solo)); SET.cast = {w: mcW(SET, LB.solo), k: SET.mk, L} }
/* (also in the open lobby, where the rest of the setup is locked: people come there, so that is where they are picked) */
function mcSet(L) { if (!mcCan()) return; mcPut(L); mcSend() }
function mcSend() { saveSet(); pushLobby(); lobbyUI() }
/* a saved setup keeps the kinds and the ways, not the names; so does a new game */
function mcSaved() {
  const L = mcNameless(mcPlan(SET, LB.solo)), o = {...SET, ...mcOld(L, myPid(), LB.solo)}; if (o.who == 'pick') { o.who = 'rand'; o.pick = [] }
  return {who: o.who, mk: o.mk, cast: L.length ? {w: mcW(o, LB.solo), k: o.mk, L} : null};
}
function mcFresh() {
  mxWas = null;   SET.bar = []; if (SET.who == 'pick' && !(SET.pick || []).length && !(SET.cast && SET.cast.L)) SET.who = 'rand';   // (kept from before, with nobody named: by chance, not the AI, who would take a person's place)
  if (SET.who == 'pick' || SET.cast && SET.cast.L && SET.cast.L.some(s => s.w == 'p')) Object.assign(SET, {pick: []}, mcSaved()) }
/* to the others: people by their connection, never by their account */
const mcCfg = () => ({cast: {L: mcPlan(SET).map(s => { const p = mcWho(s); return s.w == 'm' || s.w == 'p' ? {w: 'p', id: p ? p.id : '-', n: p ? nOK(p.name) : s.n, k: s.k, x: s.x} : s })}, bar: LB.players.filter(p => SET.bar.includes(p.pid || p.id)).map(p => p.id), no: SET.no});
function mcClean(c) {
  const L = c.cast && Array.isArray(c.cast.L) ? c.cast.L.slice(0, MON_MAX).filter(s => s && typeof s == 'object') : null;
  return {cast: L ? {L: L.map(s => ({w: ['r', 'a', 'p'].includes(s.w) ? s.w : 'r', id: String(s.id || '-').slice(0, 60), n: nOK(s.n), k: String(s.k || 'b').slice(0, 2), x: mxClean(s.x)}))} : null, bar: Array.isArray(c.bar) ? c.bar.slice(0, 16).map(x => String(x).slice(0, 60)) : [], no: mcNo(c.no), pickIds: Array.isArray(c.pickIds) ? c.pickIds.slice(0, 16).map(String) : []};
}
/* the host has gone and we host now: the same plan. Whoever was the host has gone, so theirs is drawn by chance */
function mcTake(c, pidOf) {
  if (LB.pub || !c.cast) return;
  mxWas = null; delete SET.each; mcPut(c.cast.L.map(s => ({x: s.x, k: s.k, ...(s.w != 'p' ? {w: s.w} : s.id == Net.id ? {w: 'm'} : {w: 'p', p: pidOf(s.id), n: s.n})})));
  SET.each = mxEach(SET);   // (kept with the game: a page loaded again does not take its own for it)
  SET.bar = (c.bar || []).map(id => id == Net.id ? myPid() : pidOf(id)); saveSet();
}
/* what somebody who comes in says about themselves. A page from before Hunted meant "rather not" says it for everybody who never
   chose, so there it only counts once they choose it here in the lobby (Net.on.role) */
const roleIn = (m, was) => m.rv || m.role != 'h' ? rOK(m.role) : was && was.role || 'e';
/* somebody left the lobby: what becomes of the monster they were to play */
function mcLeft(p) {
  const L = mcPlan(SET), i = L.findIndex(s => s.w == 'p' && s.p == (p.pid || p.id)); if (i < 0 || LB.pub) return '';
  const t = mcNth(i, L.length); return mcFree().length ? ' ' + t + ' is drawn by chance now.' : ' The AI plays ' + lowA(t) + ' now.';
}

/* ---------- the cards ---------- */
const MC_AI = () => (setupArt.L || (setupArt.L = setupArtList())).sWho.ai.replace(/<\/svg>[^]*/, '</svg>').replace('"ti fr"', '"ti"') /* (alone it has a second picture, for Hunted) */, mcIc = k => { const s = el('span', 'mci'); s.innerHTML = k; return s };
const mcFace = p => { const f = p.ap ? portEl(cleanAp(p.ap), {w: 34, h: 34, frame: 'bust'}, 'av') : portEl(null, null, 'av'); return f };
const mcKindN = k => k == '?' ? 'Secret' : (MTYPES[mcKind(k)] || {n: 'Random'}).n, mcKindI = k => mcIc(artSvg(k == '?' ? SEC_ART : monArt(k), 24, 24, 'ti'));
/* (a friend's name has their sign here too: 95-friends) */
const mcMark = (n, p) => p && p.id != Net.id ? frName(n, p.fc) : n;
const mcName = p => (p.id == Net.id ? myName() : cleanName(p.name)) + (p.id == Net.id ? ' (you)' : '');
/* one button of a card: a picture and a name. It is written only when it has changed, so that the focus stays on it */
function mcBtn(b, sig, pic, name, say, can) {
  b.disabled = !can; b.setAttribute('aria-label', say + ': ' + name); if (b.dataset.k == sig) return;
  b.dataset.k = sig; b.textContent = ''; b.append(pic(), el('span', 'mcn', name)); b.insertAdjacentHTML('beforeend', '<svg class="mcv" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
}
function mcCards(B, inLob) {
  const L = mcNow(), n = L.length, can = mcCan(), can0 = can;
  if (!B._mc || B._mc.length != n || !B.firstChild) {
    B.textContent = ''; B._mc = [];
    L.forEach((s, i) => {
      const c = el('div', 'mcard'), w = el('button', 'mcb mcwho'), k = el('button', 'mcb mckind'); w.type = k.type = 'button'; w.setAttribute('aria-haspopup', 'dialog'); k.setAttribute('aria-haspopup', 'dialog');
      w.onclick = () => mcAskWho(i); k.onclick = () => mcAskKind(i); const E = [el('b', 'mct'), w, k, el('small', 'mcw'), mxCard(i)]; c.append(...E); B.append(c); B._mc.push([c, ...E]);
    });
    B.append(B._mck = el('div', 'mccould'), B._mcc = el('div', 'mccould')); B._mxa = mxAll();
    /* (the switch stands over the cards: what it changes is under it, and nothing jumps) */if (n > 1) B.prepend(B._mxa); else B._mck.before(B._mxa);
  }
  if (!Array.isArray(B._mc)) return;   // (no page: the tests without a browser)
  const each = mxEachNow();
  L.forEach((s, i) => {
    const [c, t, w, k, note, mx] = B._mc[i], p = mcWho(s), nm = mcNth(i, n), gone = s.w == 'p' && !p;
    t.textContent = nm; c.setAttribute('role', 'group'); c.setAttribute('aria-label', nm);
    const can = can0 && !(s.w == 'm' && LB.host && setHn(SET) == 0);   // (no humans: whoever hosts is a monster)
    if (p) { mcBtn(w, 'p' + p.id + mcName(p) + JSON.stringify(p.ap || 0), () => mcFace(p), mcName(p), nm + ', who plays it', can); mcMark(w.querySelector('.mcn'), p) }
    else if (s.w == 'a') mcBtn(w, 'a', () => mcIc(MC_AI()), 'AI', nm + ', who plays it', can);
    else if (s.w == '?') mcBtn(w, '?', () => mcKindI('?'), 'Secret', nm + ', who plays it', can);
    else mcBtn(w, 'r', () => mcIc(artSvg(ACH_IC.dice, 24, 24, 'ti')), mcSolo() ? 'You or AI' : 'Random person', nm + ', who plays it', can);
    mcBtn(k, s.k, () => mcKindI(s.k), mcKindN(s.k), nm + ', which kind', can);
    const x = gone ? (s.n ? cleanName(s.n) : 'They') + ' left. ' + (mcFree().length ? 'Somebody is drawn by chance.' : 'The AI plays it.') : ''; if (note.textContent != x) note.textContent = x; note.hidden = !x; mx.hidden = !(each && n > 1 || monHid() && s.k != '?')/* (their own, told to them alone) */; mxCardUI(mx, s, nm, can);
  });
  /* what Random can be: a line that opens the list */
  const R = B._mck, rk = !monHid() && L.some(s => s.k == 'r'); R.hidden = !rk; if (rk) mcLine(R, 'Random can be', mcNoSay(mcOut()), mcAskNo, can);
  mxAllUI(B._mxa, L, each, can);   // (94m: one level for all of them, or the switch to set each)
  /* who could be: in the setup one line that opens the list, in the lobby the list itself */
  const C = B._mcc, on = !mcSolo() && !monHid() && L.some(mcOpen) && !!LB.players.length; C.hidden = !on; if (!on) return;
  if (inLob) { if (!C.firstChild) C.append(el('h3', null, 'Who could be'), el('div', 'mcpl')); mcPeople(C.lastElementChild) }
  else mcLine(C, 'Who could be', mcCouldSay(), mcAskCould, can);
}
function mcLine(C, t, v, fn, can) { if (!C.firstChild) { const b = el('button', 'mcb'); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.onclick = fn; C.append(b) } mcBtn(C.firstChild, 'c' + v, () => el('b', 'mct', t), v, t, can) }
/* who the draw can still take: those who may, and the last one who is not a monster only if they asked for it (mcDraw) */
const mcFree = () => { const L = mcNow(), R = LB.players.filter(p => !L.some(s => (mcWho(s) || {}).id == p.id)); return R.filter(p => mcMay(p, mcBar()) && (R.length > 1 || p.role == 'm')) };
function mcCouldSay() { const n = LB.players.length, m = LB.players.filter(p => mcMay(p, mcBar())); return m.length == n ? 'Everybody' : !m.length ? 'Nobody, so the AI' : m.length == 1 ? mcName(m[0]) : m.length + ' of ' + n }
/* a row for each person: may they be drawn? Whoever said they would rather be hunted is left alone */
function mcPeople(B) {
  const bar = mcBar(), can = mcCan(), L = mcNow(), old = new Map([...B.children].map(b => [b.dataset.id, b])), k = p => p.pid || p.id;
  LB.players.forEach((p, i) => {
    let b = old.get(p.id); const ap = JSON.stringify(p.ap || 0); if (b && b.dataset.ap != ap) { b.remove(); b = null } old.delete(p.id);
    if (!b) {
      b = el('button', 'mcp'); b.type = 'button'; b.dataset.id = p.id; b.dataset.ap = ap; const t = el('span', 'mcpt'); t.append(el('b'), el('small')); b.append(mcFace(p), t, el('i'));
      b.onclick = () => { if (!mcCan()) return; const q = LB.players.find(q => q.id == b.dataset.id); if (!q || q.role == 'h') return; SET.bar = SET.bar.includes(k(q)) ? SET.bar.filter(x => x != k(q)) : [...SET.bar, k(q)]; mcSend() };
    }
    const at = L.findIndex(s => (mcWho(s) || {}).id == p.id), no = p.role == 'h', on = at >= 0 || mcMay(p, bar), t = b.querySelector('small'), x = at >= 0 ? 'Picked as ' + lowA(mcNth(at, L.length)) : no ? 'Would rather be hunted' : !on ? 'Not tonight' : p.role == 'm' ? 'Wants to be the monster' : '';
    frName(b.querySelector('b'), ''); if (b.querySelector('b').textContent != mcName(p)) b.querySelector('b').textContent = mcName(p); mcMark(b.querySelector('b'), p); if (t.textContent != x) t.textContent = x; t.hidden = !x;
    b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.disabled = !can || no || at >= 0; b.classList.toggle('no', !on);
    if (B.children[i] !== b) B.insertBefore(b, B.children[i] || null);
  });
  for (const b of old.values()) b.remove();
}

/* ---------- the lists that a card's buttons open ---------- */
function mcList(title, text, rows) {
  const L = el('div', 'actl mcl'); let cur = null;
  for (const [pic, name, note, on, fn, p] of rows) { const b = el('button'), t = el('span', 'mcpt'); b.type = 'button'; t.append(mcMark(el('b', null, name), p)); if (note) t.append(el('small', null, note)); b.append(pic, t); b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (on) cur = b; b.onclick = () => { dlgClose(); fn() }; L.append(b) }
  dlgOpen({title, text, body: L, buttons: [['Close', 'txt']], cls: 'ask acts', focus: DEV == 'touch' ? undefined : cur || L.firstChild});
}
function mcAskWho(i) {
  if (!mcCan()) return; const L = mcNow(), s = L[i], al = mcSolo(), n = L.length, me = p => p.id == Net.id, cur = mcWho(s);
  /* somebody who is another of the monsters already changes places with this one */
  const put = o => () => { const L = mcNow(); if (!L[i]) return; const j = o.w == 'r' || o.w == 'a' ? -1 : L.findIndex((x, q) => q != i && x.w == o.w && x.p == o.p); if (j >= 0) L[j] = {...L[i], k: L[j].k, x: L[j].x}; L[i] = {...o, k: L[i].k, x: L[i].x}; mcSet(L) };
  mcList('Who plays ' + lowA(mcNth(i, n)) + '?', '', [
    ...(al ? [] : [[mcIc(artSvg(ACH_IC.dice, 24, 24, 'ti')), 'Random person', 'Drawn when the night starts', mcOpen(s), put({w: 'r'})]]),
    [mcIc(MC_AI()), 'AI', '', s.w == 'a', put({w: 'a'})],
    ...LB.players.map(p => { const j = L.findIndex((x, q) => q != i && (mcWho(x) || {}).id == p.id); return [mcFace(p), mcName(p), j >= 0 ? mcNth(j, n) + ' now' : al ? '' : p.role == 'h' ? 'Would rather be hunted' : p.role == 'm' ? 'Wants to be the monster' : '', !!cur && cur.id == p.id, put(me(p) ? {w: 'm'} : {w: 'p', p: p.pid || p.id, n: nOK(p.name)}), p] }),
    ...(al && !i ? [[mcIc(artSvg(ACH_IC.dice, 24, 24, 'ti')), 'You or AI', 'Drawn when the night starts', s.w == 'r', put({w: 'r'})]] : [])]);
}
function mcAskKind(i) {
  if (!mcCan()) return; const L = mcNow(), k = L[i].k, put = k => () => { const L = mcNow(); if (L[i]) { L[i] = {...L[i], k}; mcSet(L) } };
  const all = L.length > 1 && !L.every(s => s.k == 'r');   // (a kind for every one of them by chance, in one press)
  mcList('Which is ' + lowA(mcNth(i, L.length)) + '?', '', [[mcKindI('r'), 'Random', mcNoSay(mcOut()), k == 'r', put('r')], ...(all ? [[mcKindI('r'), 'Random for all of them', '', false, () => mcSet(mcNow().map(s => ({...s, k: 'r'})))]] : []), ...MTYPES.filter(t => !t.soon || k == t.k).map(t => [mcKindI(t.k), t.n, t.s, k == t.k, put(t.k)])]);
}
function mcAskCould() {
  const B = el('div', 'mcpl'); mcPeople(B); dlgOpen({title: 'Who could be the monster?', body: B, buttons: [['Done', 'big']], cls: 'ask acts', focus: DEV == 'touch' ? undefined : B.querySelector('button:not(:disabled)') || undefined});
}

/* which kinds Random can be: a switch by each, and two of them always stay on */
function mcNoRows(B) {
  const A = mtPool().map(t => MTYPES[t]), no = mcOut(), can = mcCan();
  if (!B.firstChild) for (const t of A) {
    const b = el('button', 'mcp'), x = el('span', 'mcpt'); b.type = 'button'; x.append(el('b', null, t.n), el('small')); b.append(mcKindI(t.k), x, el('i')); B.append(b);
    b.onclick = () => { if (!mcCan()) return; const n = mcOut(), on = !n.includes(t.k); if (on && n.length >= A.length - 2) return; SET.no = on ? [...n, t.k] : n.filter(k => k != t.k); mcSend(); mcNoRows(B) };
  }
  A.forEach((t, i) => { const b = B.children[i], on = !no.includes(t.k), last = on && no.length >= A.length - 2, s = b.querySelector('small'), x = last ? 'Two have to stay on' : on ? '' : 'Not tonight'; s.textContent = x; s.hidden = !x; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-disabled', last ? 'true' : 'false'); b.disabled = !can; b.classList.toggle('no', !on) });
}
function mcAskNo() {
  const B = el('div', 'mcpl mcnl'); mcNoRows(B); dlgOpen({title: 'Random can be', text: '', body: B, buttons: [['Done', 'big']], cls: 'ask acts', focus: DEV == 'touch' ? undefined : B.firstChild});
}

/* the button's place: under the list; on an upright phone, where the list has little room, small in the line above it */
const MC_UP = matchMedia('(max-width:699.98px) and (max-aspect-ratio:4/5)');
function mcPlace() { const E = $('lwho'); if (E) MC_UP.matches ? $('bInv').before(E) : $('pbox').append(E) }
MC_UP.addEventListener?.('change', mcPlace);

/* ---------- on the page (called by lobbyUI on every change) ---------- */
function mcUI() {
  const inl = $('lobby').classList.contains('inlobby'), L = mcNow(), n = L.length;
  $('castRow').hidden = !n; $('castL').hidden = n > 1; for (const i of ['mcSet', 'mcLob']) $(i).classList.toggle('one', n == 1);
  if (n && !inl) mcCards($('mcSet'), 0);
  if (inl && !LB.pub) { if (n) mcCards($('mcLob'), 1); else $('mcLob').textContent = 'No monster tonight.' }
  secUI(n);   // (94n: the switch, and what the others read)
  if (n) $('lobMonT').textContent = n > 1 ? 'The monsters' : 'The monster';
  { const d = DLG.on && $('dlgB').querySelector('.mcpl'); if (d) (d.classList.contains('mcnl') ? mcNoRows : mcPeople)(d); const x = DLG.on && $('dlgB').querySelector('.mxl'); if (x) mxAskUI(x) }   // (the open list of who could be)
  /* the button under the people: one line for each monster */
  let E = $('lwho'); if (!E) { E = el('button', 'mwho'); E.id = 'lwho'; E.type = 'button'; E.setAttribute('aria-haspopup', 'dialog'); E.setAttribute('aria-controls', 'lobMon'); E.onclick = () => lobPop('lobMon'); $('pbox').append(E); mcPlace() }
  E.hidden = !inl; if (!inl) return; E.disabled = !n || !!LB.pub;
  const rows = L.map((s, i) => [s.k, n > 1 ? ORDS[i] + ' monster' : 'monster', mcWho(s) ? mcName(mcWho(s)) : s.w == 'a' ? 'AI' : s.w == '?' ? 'Secret' : 'Random', mcWho(s) && frRel(mcWho(s).fc) == 'friend' ? mcWho(s).fc : '']), sig = JSON.stringify(rows); if (E.dataset.k == sig) return;
  E.dataset.k = sig; E.textContent = ''; if (!n) { E.append(el('span', 'mcr', 'No monster tonight')); return }
  for (const [k, t, w, fc] of rows) { const r = el('span', 'mcr'), i = mcKindI(k), T = el('span', 'mcrt', t.replace(/^./, x => x.toUpperCase()).replace(/ monster$/, '')); if (/ monster$/.test(t)) T.append(el('span', null, ' monster'));/* (First, Second: enough beside its picture where there is little room) */ i.title = mcKindN(k); r.append(i, T, frName(el('b', null, w), fc)); E.append(r) }
  E.insertAdjacentHTML('beforeend', '<svg class="mcv" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>');
  E.title = mwText(mwLobby()); E.setAttribute('aria-label', E.title + (LB.host ? '. Change it.' : '.'));
}
