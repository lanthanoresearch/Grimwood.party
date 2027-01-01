/* ===== How strong the monsters are (owner messages 373, 427, 428, 438; docs/work/mon-each.md) =====
   Two rows: Life, and how brutal the AI plays it. Simple by default: the same for all of them; with more than one monster a switch
   gives each its own, on its card. More (a pop-up) has whether it has its power, and in Survive the night whether it comes back.
   No numbers anywhere: the kinds are not alike, so a step means something else for each of them.
   What is chosen is x in the entries of the plan (39bb-mon-each has the letters, 39ba the plan), for one setting for all the
   same x in every entry, and SET.each says which of the two it is. */
const MX_N = ['Weak', 'Normal', 'Tough', 'Ridiculous'], MX_AI = ['Easy', 'Normal', 'Hard', 'Brutal'];
const mxC = () => LB.host ? SET : LB.cfg || {};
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
/* the rows of More: letter, name, its choices. Only what does something here */
function mxRows(s) {
  const P = powersIn(s.K || [s.k]), R = [['p', P.length == 1 ? P[0].n : s.all ? 'Their powers' : 'Its power', ['Off', 'On']]];
  /* (with one setting for all there is a switch for this in the setup already: 94b tMonBack) */
  if (mxC().mode == 'night' && (mxEachNow() || $('lobby').classList.contains('inlobby'))) R.push(['b', s.all ? 'Come back when killed' : 'Comes back when killed', ['No', 'Yes']]); return R;
}
const MX_SAY = {p: ['Not tonight', 'Can be used'], b: ['Killed is killed', 'A minute later']}, mxSay = (s, k) => MX_SAY[k][mxNow(s, k)] || '';
/* what of More is not as usual, in a few words */
const mxOwn = s => [(s.x || {}).p === 0 ? 'no power' : '', (s.x || {}).b != null && mxC().mode == 'night' && mxEachNow() && s.x.b != +!!mxC().monBack ? s.x.b ? 'comes back' : 'stays dead' : ''].filter(Boolean);
/* all of it on one line, for whoever only reads: 'Normal', 'Weak, brutal AI' */
function mxLine(s) {
  const t = mxNow(s, 't'), h = mxNow(s, 'h'), L = [t != 1 ? MX_N[t] : '', h != 1 && (s.ai ?? mxAI(s)) ? MX_AI[h] + ' AI' : '', ...mxOwn(s)].filter(Boolean);
  return L.map((w, i) => i ? lowA(w) : w.replace(/^./, c => c.toUpperCase())).join(', ') || 'Normal';
}
const mxAny = c => mcPlan(c).some(s => s.x && mxLine(s) != 'Normal');
/* a saved setup's strength in a word ('' for the usual one; t: what an older one says) */
function mxWord(c, t) {
  const L = mcPlan(c), x = (L[0] || {}).x || {}; if (!L.some(s => s.x)) return t; if (mxEach(c)) return 'Mixed';
  return (x.t ?? 1) != 1 ? MX_N[x.t] : (x.h ?? 1) != 1 ? MX_AI[x.h] + ' AI' : x.p === 0 ? 'No power' : '';
}

/* ---------- writing it down ---------- */
/* what is as usual is not kept */
function mxStep(x, k, v) { x = {...x}; if (k != 'b' && v == 1) delete x[k]; else x[k] = v; return mxClean(x) }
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
/* the game's own strength, AI and power (opt.tough, hard, mnv) were one setting for all in Advanced options: an older save's become each monster's */
function mxFold() {
  if (!LB.host || LB.pub || !setMon(SET)) return; const o = SET.opt || {}, t = o.tough ?? 1, h = o.hard ?? 1, p = o.mnv === false;
  /* (one of its own on coming back, and now one for all: what the first has goes for the game) */
  if (SET.mode == 'night' && !mxEach(SET) && mcPlan(SET, LB.solo).some(s => s.x && s.x.b != null)) { const L = mcPlan(SET, LB.solo), b = mxNow(L[0], 'b'); SET.monBack = !!b; mcPut(mxNoB(L)); saveSet() }
  if (t != 1 || h != 1 || p) mxFolded(o, t, h, p);
  if (typeof SET.each != 'boolean') SET.each = mxEach(SET);   // (said once, so that another monster joins the one level they have)
}
function mxFolded(o, t, h, p) {
  const L = mcPlan(SET, LB.solo).map(s => { const x = {...mxClean(s.x)}; if (t != 1 && x.t == null) x.t = t; if (h != 1 && x.h == null) x.h = h; if (p && x.p == null) x.p = 0; return mxGive(s, mxClean(x)) });
  SET.opt = {...o, tough: 1, hard: 1}; delete SET.opt.mnv; mcPut(L); saveSet();
}

/* ---------- the controls ---------- */
/* a row of choices. pics: their pictures, for life */
function mxSeg(names, say, fn, pics) {
  const g = el('div', pics ? 'tl sym mxs mxlv' : 'tl num mxs'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', say);
  names.forEach((n, i) => { const b = el('button'); b.type = 'button'; b.dataset.v = i; if (pics) b.innerHTML = pics[i]; b.append(el('span', 'tn', n)); b.onclick = () => fn(i); g.append(b) }); return g;
}
const mxMark = (g, v, can, own) => { for (const b of g.children) { b.setAttribute('aria-pressed', +b.dataset.v === v ? 'true' : 'false'); b.disabled = !can } g.classList.toggle('own', !!own) };
const mxPics = () => (setupArt.L || (setupArt.L = setupArtList())).sTough;
/* the two rows with More: on a card for the one (i), under the cards for all of them (-1) */
function mxCard(i) {
  const c = el('div', 'mxc'), h = el('span', 'mxh', 'Life'), n = el('small', 'mxn'), b = el('button', 'sm mxm', 'More'), g = mxSeg(MX_N, '', v => mxPut(i, 't', v), mxPics()), a = el('span', 'mxh mxha', 'When AI plays it'), q = mxSeg(MX_AI, '', v => mxPut(i, 'h', v));
  b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.onclick = () => mxAsk(i); g.dataset.k = 't'; q.dataset.k = 'h'; c.append(h, n, b, g, a, q); return c;
}
function mxCardUI(c, s, nm, can) {
  const [h, n, b, g, a, q] = c.children, own = mxOwn(s).join(', '), t = can ? own.replace(/^./, x => x.toUpperCase()) : s.k == '?' ? 'Secret' : mxLine(s), w = can ? 'Life' : 'Strength', ai = s.ai ?? mxAI(s);
  c.classList.toggle('ro', !can); g.hidden = b.hidden = b.disabled = !can; a.hidden = q.hidden = !can || !ai; if (h.textContent != w) h.textContent = w; { const y = s.all ? 'When AI plays them' : 'When AI plays it'; if (a.textContent != y) a.textContent = y } n.hidden = !t;
  g.setAttribute('aria-label', nm + ', life'); q.setAttribute('aria-label', nm + ', when AI plays it'); mxMark(g, mxNow(s, 't'), can); mxMark(q, mxNow(s, 'h'), can && !!ai);
  b.setAttribute('aria-label', 'More about ' + lowA(nm)); if (n.textContent != t) n.textContent = t; n.classList.toggle('own', can && !!own);
}
/* under the cards: the switch, and the rows for all of them */
function mxAll() {
  const c = el('div', 'mxall'), b = el('button', 'tog mxt'), t = el('span', null, 'The same for all'); b.type = 'button'; t.append(el('small')); b.append(t, el('i')); b.onclick = mxFlip; c.append(b, mxCard(-1)); return c;
}
function mxAllUI(c, L, each, can) {
  const [b, x] = c.children, n = L.length, hid = monHid(), t = b.querySelector('small'), w = each ? 'Each monster has its own settings' : 'One setting for every monster'; c.hidden = hid || each && !can; b.hidden = b.disabled = n < 2 || !can; if (hid) return;   // (what is kept secret: nothing of it is there)
  b.setAttribute('aria-pressed', each ? 'false' : 'true'); if (t.textContent != w) t.textContent = w;
  x.hidden = each; mxCardUI(x, mxOf(-1), n > 1 ? 'The monsters' : 'The monster', can);
}
/* the rest about one monster, or about all */
function mxAsk(i) {
  const s = mcCan() && mxOf(i); if (!s) return; const B = el('div', 'mxl'), n = mcNow().length;
  for (const [k, w, C] of mxRows(s)) { const r = el('div', 'mxr'), t = el('span', 'mcpt'); r.dataset.k = k; t.append(el('b', null, w), el('small')); r.append(t, mxSeg(C, w, v => mxPut(i, k, v))); B.append(r) }
  B.dataset.i = i; mxAskUI(B);
  dlgOpen({title: i < 0 && n > 1 ? 'All the monsters' : mcNth(i < 0 ? 0 : i, n) + (mcKind(s.k) >= 0 ? ': ' + mcKindN(s.k) : ''), body: B, buttons: [['Done', 'big']], cls: 'ask mxd', focus: DEV == 'touch' ? undefined : B.querySelector('button[aria-pressed=true]')});
}
function mxAskUI(B) {
  const i = +B.dataset.i, s = mcCan() && mxOf(i); if (!s) { if (DLG.on && B.isConnected) dlgClose(); return }
  for (const r of B.children) { const k = r.dataset.k, t = r.querySelector('small'), x = mxSay(s, k); mxMark(r.querySelector('.mxs'), mxNow(s, k), true); if (t.textContent != x) t.textContent = x }
}
