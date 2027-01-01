/* ===== How strong the monsters are (owner messages 373, 427, 428; docs/work/mon-each.md) =====
   Simple by default: one level for all of them, in one row of four. With more than one monster a switch gives each its own, on its
   card. Details (a pop-up) has everything a level is made of, for all of them or for the one: what was set there apart from
   the level is lit. No numbers anywhere: the kinds are not alike, so a level means something else for each of them.
   What is chosen is x in the entries of the plan (39bb-mon-each has the numbers, 39ba the plan), for one level for all the
   same x in every entry, and SET.each says which of the two it is. */
const MX_N = ['Weak', 'Normal', 'Tough', 'Ridiculous'], MX_KN = {h: ['easy', 'normal', 'hard', 'brutal'], t: ['weak', 'normal', 'tough', 'ridiculous'], d: ['light', 'normal', 'hard', 'brutal'], r: ['slow', 'normal', 'fast', 'very fast'], s: ['dull', 'normal', 'sharp', 'very sharp']};
const MX_NSAY = [['Easier to kill and to fool. It hits softer and is slower.', 'Easier to kill and to fool. They hit softer and are slower.'], ['As it is meant to be.', 'Each kind as it is meant to be.'], ['Harder to kill and to fool. It hits harder and is faster.', 'Harder to kill and to fool. They hit harder and are faster.'], ['Nearly impossible to kill. It is fast, clever and cruel.', 'Nearly impossible to kill. They are fast, clever and cruel.']];
const mxUp = s => s.replace(/^./, c => c.toUpperCase()), mxC = () => LB.host ? SET : LB.cfg || {};
/* as it is right now: a level of its own for each (what is kept secret says nothing of it) */
const mxEachNow = () => !monHid() && mxEach(mxC());
/* does the AI play it: 1 yes, 0 no, .5 perhaps */
const mxAI = s => s.w == 'a' ? 1 : mcWho(s) ? 0 : .5;
/* the one a control is about: a monster by its number, or (-1) all of them as one */
function mxOf(i) {
  const L = mcNow(); if (i >= 0 || !L.length) return L[i]; const K = [...new Set(L.map(s => s.k))], A = L.map(mxAI);
  return {...L[0], k: K.length == 1 ? K[0] : 'r', K: K.length == 1 && K[0] != 'r' ? K : L.map(s => s.k), ai: A.every(a => a == 1) ? 1 : A.every(a => !a) ? 0 : .5, all: L.length > 1};
}
/* a step as it is for a plan's monster, the game's own with it */
const mxNow = (s, k) => { const o = mxC().opt || {}; return mxV({mx: s.x}, k) ?? (k == 't' ? o.tough ?? 1 : k == 'h' ? o.hard ?? 1 : k == 'p' ? +(o.mnv !== false) : k == 'b' ? +!!mxC().monBack : 1) };
/* the rows of Details: letter, name, its choices. Only what does something here */
function mxRows(s) {
  const P = powersIn(s.K || [s.k]), ai = s.ai ?? mxAI(s), R = [['t', 'Life'], ['d', s.all ? 'How hard they hit' : 'How hard it hits'], ['r', 'Speed'], ['s', 'Eyes and ears'], ...(ai ? [['h', 'How clever']] : [])].map(([k, n]) => [k, n, MX_KN[k].map(mxUp)]);
  R.push(['p', P.length == 1 ? P[0].n : s.all ? 'Their powers' : 'Its power', ['Off', 'On']]);
  /* (with one level for all there is a switch for this in the setup already: 94b tMonBack) */
  if (mxC().mode == 'night' && (mxEachNow() || $('lobby').classList.contains('inlobby'))) R.push(['b', s.all ? 'Come back when killed' : 'Comes back when killed', ['No', 'Yes']]); return R;
}
/* what a step comes to, in words */
const MX_SAY = {t: ['Dies sooner', 'As usual', 'Takes more to kill', 'Takes far more to kill'], d: ['Softer blows', 'As usual', 'Harder blows', 'Much harder blows'], r: ['A little slower', 'As usual', 'A little faster', 'Faster'],
  s: ['Sees and hears less far', 'As usual', 'Sees and hears further', 'Sees and hears much further'], h: ['Easy to fool', 'As usual', 'Hard to fool', 'Hardly ever fooled'], p: ['Not tonight', 'Can be used'], b: ['Killed is killed', 'A minute later']};
function mxSay(s, k) { const t = MX_SAY[k][mxNow(s, k)] || '', sure = k != 'h' || (s.ai ?? mxAI(s)) == 1; return sure ? t : 'If the AI plays ' + (s.all ? 'one' : 'it') + ': ' + lowA(t) }
/* what of it was set apart from its level, in a few words */
function mxOwn(s) {
  const x = s.x || {}, W = {t: v => 'life ' + MX_KN.t[v], d: v => MX_KN.d[v] + ' blows', r: v => v == 1 ? 'normal speed' : MX_KN.r[v], s: v => MX_KN.s[v] + ' senses', h: v => MX_KN.h[v] + ' AI', p: v => v ? '' : 'no power', b: v => v ? 'comes back' : 'stays dead'};
  return Object.keys(W).filter(k => x[k] != null && !(MXL.includes(k) && x[k] == (x.l ?? 1)) && !(k == 'b' && (mxC().mode != 'night' || !mxEachNow() || x[k] == +!!mxC().monBack)) && !(k == 'h' && (s.ai ?? mxAI(s)) == 0)).map(k => W[k](x[k])).filter(Boolean);
}
const mxLevel = s => MX_N[(s.x || {}).l ?? 1];
/* all of it on one line, for whoever only reads: 'Normal', 'Weak, fast' */
const mxLine = s => [mxLevel(s), ...mxOwn(s)].join(', ');
const mxAny = c => mcPlan(c).some(s => s.x && (s.x.l != null || mxOwn(s).length));
/* a saved setup's level in a word ('' for the usual one; t: what an older one says) */
const mxWord = (c, t) => { const L = mcPlan(c); return !L.some(s => s.x) ? t : mxEach(c) ? 'Mixed' : Object.keys(L[0].x || {}).some(k => k != 'l' && k != 'b') ? 'Changed' : (L[0].x || {}).l == null ? '' : mxLevel(L[0]) };

/* ---------- writing it down ---------- */
/* k null: as its level has it again. A level (l) begins anew: what was set apart goes. What is as the level has it is not kept */
function mxStep(x, k, v) {
  x = {...x}; if (k == null || k == 'l') { for (const q of MXL) delete x[q]; if (k == null) delete x.p; else if (v == 1) delete x.l; else x.l = v }
  else if (MXL.includes(k) ? v == (x.l ?? 1) : k == 'p' && v == 1) delete x[k]; else x[k] = v; return mxClean(x);
}
const mxGive = (s, x) => { const o = {...s}; delete o.x; return x ? {...o, x} : o };
/* with one rule for all of them (tMonBack) none has one of its own on whether it comes back */
const mxNoB = L => L.map(s => { const x = {...s.x}; delete x.b; return mxGive(s, mxClean(x)) });
let mxWas = null;   // (what each had before they got one level for all, for whoever turns the switch back)
function mxPut(i, k, v) {
  if (!mcCan()) return; const L = mcNow(); if (!L.length || i >= 0 && !L[i]) return;
  if (i < 0) { mxWas = null; if (k == 'b') { SET.monBack = !!v; mcSet(mxNoB(L)); return } SET.each = false; const x = mxStep(L[0].x, k, v); mcSet(L.map(s => mxGive(s, x))); return }
  L[i] = mxGive(L[i], mxStep(L[i].x, k, v)); if (L.length > 1) SET.each = true; mcSet(L);
}
/* the switch: one level for all, or each its own. To each: they begin with what they had, or with the one for all */
function mxFlip() {
  if (!mcCan()) return; const L = mcNow(), each = mxEach(SET); if (L.length < 2) return;
  if (each) { const b = mxNow(L[0], 'b'); mxWas = L.map(s => SET.mode == 'night' ? {...s.x, b: mxNow(s, 'b')} : s.x || null); SET.each = false; if (SET.mode == 'night') SET.monBack = !!b; const x = {...L[0].x}; delete x.b; mcSet(L.map(s => mxGive(s, mxClean(x)))) }
  else { const W = mxWas; mxWas = null; SET.each = true; mcSet(W && W.length == L.length ? L.map((s, i) => mxGive(s, W[i])) : L) }
}
/* the game's own strength, AI and power (opt.tough, hard, mnv) were one setting for all in Advanced options: an older save's become the level */
function mxFold() {
  if (!LB.host || LB.pub || !setMon(SET)) return; const o = SET.opt || {}, t = o.tough ?? 1, h = o.hard ?? 1, p = o.mnv === false;
  /* (one of its own on coming back, and now one for all: what the first has goes for the game) */
  if (SET.mode == 'night' && !mxEach(SET) && mcPlan(SET, LB.solo).some(s => s.x && s.x.b != null)) { const L = mcPlan(SET, LB.solo), b = mxNow(L[0], 'b'); SET.monBack = !!b; mcPut(mxNoB(L)); saveSet() }
  if (t != 1 || h != 1 || p) mxFolded(o, t, h, p);
  if (typeof SET.each != 'boolean') SET.each = mxEach(SET);   // (said once, so that another monster joins the one level they have)
}
function mxFolded(o, t, h, p) {
  const L = mcPlan(SET, LB.solo).map(s => { const x = {...s.x}; if (x.l == null) { if (t != 1) x.l = t; if (h != t && x.h == null) x.h = h } if (p && x.p == null) x.p = 0; return mxGive(s, mxClean(x)) });
  SET.opt = {...o, tough: 1, hard: 1}; delete SET.opt.mnv; mcPut(L); saveSet();
}

/* ---------- the controls ---------- */
/* a row of choices. pics: their pictures, for the level */
function mxSeg(names, say, fn, pics) {
  const g = el('div', pics ? 'tl sym mxs mxlv' : 'tl num mxs'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', say);
  names.forEach((n, i) => { const b = el('button'); b.type = 'button'; b.dataset.v = i; if (pics) b.innerHTML = pics[i]; b.append(el('span', 'tn', n)); b.onclick = () => fn(i); g.append(b) }); return g;
}
const mxMark = (g, v, can, own) => { for (const b of g.children) { b.setAttribute('aria-pressed', +b.dataset.v === v ? 'true' : 'false'); b.disabled = !can } g.classList.toggle('own', !!own) };
const mxPics = () => (setupArt.L || (setupArt.L = setupArtList())).sTough;
/* the level with Details: on a card for the one (i), under the cards for all of them (-1) */
function mxCard(i) {
  const c = el('div', 'mxc'), h = el('span', 'mxh', 'Level'), n = el('small', 'mxn'), g = mxSeg(MX_N, '', v => mxPut(i, 'l', v), mxPics()), b = el('button', 'sm mxm', 'Details');
  b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.onclick = () => mxAsk(i); c.append(h, n, b, g); return c;
}
function mxCardUI(c, s, nm, can) {
  const [, n, b, g] = c.children, own = mxOwn(s), l = (s.x || {}).l ?? 1, t = can ? own.length ? 'Changed: ' + own.join(', ') : MX_NSAY[l][+!!s.all] : s.k == '?' ? 'Secret' : mxLine(s);
  c.classList.toggle('ro', !can); g.hidden = b.hidden = b.disabled = !can; g.setAttribute('aria-label', nm + ', level'); mxMark(g, l, can);
  b.setAttribute('aria-label', 'Details of ' + lowA(nm)); if (n.textContent != t) n.textContent = t; n.classList.toggle('own', can && !!own.length);
}
/* under the cards: the switch, and the level for all of them */
function mxAll() {
  const c = el('div', 'mxall'), b = el('button', 'tog mxt'), t = el('span', null, 'One level for all'); b.type = 'button'; t.append(el('small')); b.append(t, el('i')); b.onclick = mxFlip; c.append(b, mxCard(-1)); return c;
}
function mxAllUI(c, L, each, can) {
  const [b, x] = c.children, n = L.length, hid = monHid(), t = b.querySelector('small'), w = each ? 'Each monster has a level of its own' : 'The same level for every monster'; c.hidden = hid || each && !can; b.hidden = b.disabled = n < 2 || !can; if (hid) return;   // (what is kept secret: nothing of it is there)
  b.setAttribute('aria-pressed', each ? 'false' : 'true'); if (t.textContent != w) t.textContent = w;
  x.hidden = each; mxCardUI(x, mxOf(-1), n > 1 ? 'The monsters' : 'The monster', can);
}
/* everything a level is made of, for one monster or for all */
function mxAsk(i) {
  const s = mcCan() && mxOf(i); if (!s) return; const B = el('div', 'mxl'), n = mcNow().length;
  for (const [k, w, C] of mxRows(s)) { const r = el('div', 'mxr'), t = el('span', 'mcpt'); r.dataset.k = k; t.append(el('b', null, w), el('small')); r.append(t, mxSeg(C, w, v => mxPut(i, k, v))); B.append(r) }
  B.dataset.i = i; mxAskUI(B);
  dlgOpen({title: i < 0 && n > 1 ? 'All the monsters' : mcNth(i < 0 ? 0 : i, n) + (mcKind(s.k) >= 0 ? ': ' + mcKindN(s.k) : ''), text: ' ', body: B, buttons: [['Undo changes', 'txt', () => { mxPut(i, null); return false }], ['Done', 'big']], cls: 'ask mxd', focus: DEV == 'touch' ? undefined : B.querySelector('button[aria-pressed=true]')});
  mxAskUI(B);
}
function mxAskUI(B) {
  const i = +B.dataset.i, s = mcCan() && mxOf(i); if (!s) { if (DLG.on && B.isConnected) dlgClose(); return }
  const own = k => (s.x || {})[k] != null && !(MXL.includes(k) && s.x[k] == (s.x.l ?? 1)) && k != 'b'; let any = false;
  for (const r of B.children) { const k = r.dataset.k, t = r.querySelector('small'), x = mxSay(s, k), o = own(k); any = any || o; mxMark(r.querySelector('.mxs'), mxNow(s, k), true, o); r.classList.toggle('own', o); if (t.textContent != x) t.textContent = x }
  if (B.isConnected) { const t = 'Level: ' + mxLevel(s) + (any ? ', with your changes' : ''); if ($('dlgP').textContent != t) $('dlgP').textContent = t; const u = [...$('dlgR').children].find(b => b.textContent == 'Undo changes'); if (u) u.disabled = !any }
}
