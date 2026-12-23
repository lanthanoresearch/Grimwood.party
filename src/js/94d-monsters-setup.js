/* ===== Setting up the monsters (docs/work/three-monsters.md, section 2) =====
   Advanced options has one group, Monsters: how many, then for each one what it is and who plays it. Any mix goes, two of
   a kind too. "Who is the monster" on the main setup screen is the first one's "who plays it", so the two always agree.
   The truth is SET.mk (what each one is: b the Beast, p the Pale One, r either, drawn at the start) and SET.mw (who plays
   each one: 'rand', 'me' the host, 'ai', 'p:' + the player's lasting id, or 'pick': a person still to be picked, the AI if
   nobody is). Alone with AI has its own list, SET.mwA (rand, me, ai).
   The older words for the same thing (SET.who, SET.pick, SET.soloWho) stay: reading them sums the rows up, writing them
   fills the rows. So older saves, saved setups and older pages in the same game keep working.
   94-play-flow calls in at a few places: monSetUI (lobbyUI), mwView (who is it), castMons (castNight), monCfg (lobCfg),
   monFromCfg (becomeHost). Everything else is here. */
const MW_WHO = ['rand', 'me', 'ai', 'pick'];
const mwOK = (w, solo) => typeof w == 'string' && (MW_WHO.includes(w) && !(solo && w == 'pick') || !solo && /^p:.{1,64}$/.test(w));
const mwIsP = w => w == 'me' || w.slice(0, 2) == 'p:';
const mwKey = p => p.pid || p.id;
/* the one after the first, when only the first was said (one monster, or the older settings): Random goes with Random, else the AI */
const mwRest = w => w == 'rand' ? 'rand' : 'ai';
const mwPer = () => LB.solo ? 'mwA' : 'mw';
/* the older words, from the rows */
function mwSum(L) {
  L = L.slice(0, SET.mon);
  if (L.length > 1 && L.some(w => mwIsP(w) || w == 'pick')) return L[0] == 'me' && L[1] == 'ai' ? 'me' : 'pick';
  return L[0].slice(0, 2) == 'p:' ? 'pick' : L.includes('rand') ? 'rand' : L[0];
}
/* what was saved, put right (and older saves, which have no rows yet) */
{
  const old = {who: SET.who, solo: SET.soloWho, pick: Array.isArray(SET.pick) ? SET.pick : []}, two = (L, solo) => Array.isArray(L) && mwOK(L[0], solo) && mwOK(L[1], solo);
  const fromWho = (w, pick) => w == 'pick' ? [pick[0] ? 'p:' + pick[0] : 'pick', pick[1] ? 'p:' + pick[1] : 'pick'] : [w, mwRest(w)];
  let mw = two(SET.mw) ? SET.mw : fromWho(old.who, old.pick), mwA = two(SET.mwA, 1) ? SET.mwA : fromWho(old.solo, []);
  /* (a save an older page changed since: its word is the newer one) */
  if (two(SET.mw)) { const s = mwSum(mw); if (s != old.who) mw = fromWho(old.who, old.pick) }
  for (const k of ['who', 'pick', 'soloWho', 'mw', 'mwA']) delete SET[k];
  const word = (k, get, set) => Object.defineProperty(SET, k, {get, set, enumerable: true, configurable: true});
  word('who', () => mwSum(SET.mw), v => { if (!MW_WHO.includes(v)) return; if (v == 'pick') SET.mw = SET.mw.map(w => w.slice(0, 2) == 'p:' ? w : 'pick'); else SET.mw = [v, mwRest(v)] });
  word('pick', () => SET.mw.slice(0, SET.mon).filter(mwIsP).map(w => w == 'me' ? myPid() : w.slice(2)), L => {
    if (!Array.isArray(L)) return;
    if (SET.mw.some(w => w == 'pick' || w.slice(0, 2) == 'p:')) SET.mw = [0, 1].map(i => L[i] ? 'p:' + L[i] : mwIsP(SET.mw[i]) || SET.mw[i] == 'pick' ? 'pick' : SET.mw[i]);
  });
  word('soloWho', () => { const L = SET.mwA.slice(0, SET.mon); return L.includes('me') ? 'me' : L.includes('rand') ? 'rand' : 'ai' }, v => { if (['rand', 'me', 'ai'].includes(v)) SET.mwA = [v, mwRest(v)] });
  SET.mw = [...mw]; SET.mwA = [...mwA];   // (after the older words: when a whole setup is put back over this one, the rows have the last say)
  SET_DEF.mw = ['rand', 'rand']; SET_DEF.mwA = ['ai', 'ai'];
  PRESET_KEYS.push('mk', 'mwA', 'mw');
}

/* (after a saved setup is loaded) only what the rows offer */
function monFix() {
  SET.mk = [0, 1].map(i => ['b', 'p', 'r'].includes((SET.mk || [])[i]) ? SET.mk[i] : 'b');
  for (const [k, solo] of [['mw', 0], ['mwA', 1]]) SET[k] = [0, 1].map(i => mwOK((SET[k] || [])[i], solo) ? SET[k][i] : SET_DEF[k][i]);
}

/* ---------- one way to read it, for the host and for everyone else ----------
   Each monster: {mk, w, id}: w is 'rand', 'ai', 'pick' (nobody picked yet) or 'i' (a person here, with their connection id). */
function mwView() {
  if (LB.host) {
    const L = SET[mwPer()];
    return L.slice(0, SET.mon).map((w, i) => {
      const v = {mk: SET.mk[i], w};
      if (w == 'me') { v.w = 'i'; v.id = (LB.players[0] || {id: Net.id}).id }
      else if (mwIsP(w)) { const p = LB.players.find(p => mwKey(p) == w.slice(2)); if (p) { v.w = 'i'; v.id = p.id } else v.w = 'pick' }
      return v;
    });
  }
  const c = LB.cfg || {}, n = clamp(round(+c.mon) || 1, 1, MON_MAX), out = [], P = Array.isArray(c.pickIds) ? c.pickIds.map(String) : [];
  for (let i = 0; i < n; i++) {
    const mk = Array.isArray(c.mk) && ['b', 'p', 'r'].includes(c.mk[i]) ? c.mk[i] : 'b';
    let w = Array.isArray(c.mw) ? String(c.mw[i]) : c.who == 'pick' ? P[i] ? 'i:' + P[i] : 'pick' : c.who == 'me' ? i ? 'ai' : 'i:' + (LB.players[0] || {}).id : c.who == 'ai' ? 'ai' : 'rand';
    let id, was; if (w.slice(0, 2) == 'i:') { id = w.slice(2); if (LB.players.some(p => p.id == id)) w = 'i'; else { was = id; id = undefined; w = 'pick' } } else if (!['rand', 'ai', 'pick'].includes(w)) w = 'rand';
    out.push({mk, w, id, was});   // (was: they are not here any more)
  }
  return out;
}
/* what the lobby tells everyone: people by their connection, never by their lasting id; the older words for older pages */
const monCfg = () => ({mon: SET.mon, mk: SET.mk, mw: mwView().map(v => v.w == 'i' ? 'i:' + v.id : v.w), who: SET.who, pickIds: mwView().filter(v => v.w == 'i').map(v => v.id)});
/* the game is ours to host now: the same monsters, played by the same people; the one who left is drawn again */
function monFromCfg(c, old, pidOf) {
  const h = LB.host; LB.host = false; const V = mwView(); LB.host = h;
  SET.mk = [0, 1].map(i => V[i] ? V[i].mk : 'b');
  const w = v => v.was == old || v.id == old && v.id ? 'rand' : v.w != 'i' ? v.w : v.id == Net.id ? 'me' : 'p:' + pidOf(v.id);
  const a = w(V[0]); SET.mw = [a, V[1] ? w(V[1]) : mwRest(a)];
}
/* how many places the AI's monsters keep for themselves */
const mwAIs = () => mwView().filter(v => v.w == 'ai').length;

/* ---------- changing it (the host) ---------- */
const mwSame = (a, b) => a == b || mwIsP(a) && mwIsP(b) && (a == 'me' ? myPid() : a.slice(2)) == (b == 'me' ? myPid() : b.slice(2));
/* who plays monster i. Someone who already plays the other one changes places with them */
function mwSet(i, w) {
  const k = mwPer(), L = [...SET[k]], o = 1 - i;
  if (mwIsP(w) && mwSame(w, L[o])) L[o] = L[i] == 'pick' ? mwRest('ai') : L[i];
  L[i] = w; if (SET.mon < 2 && !i) L[1] = mwRest(w);
  SET[k] = L;
}
/* "Who is the monster" on the main screen: the first row. Alone it is "You play as", which sums up both */
function mwOuter(v) {
  if (!LB.solo) { if (v != 'pick' || SET.mw[0].slice(0, 2) != 'p:') mwSet(0, v); return }
  const L = SET.mwA.slice(0, SET.mon), me = L.indexOf('me');
  if (v == 'me') { if (me < 0) SET.mwA = ['me', 'ai'] }
  else SET.mwA = v == 'ai' ? ['ai', 'ai'] : ['rand', SET.mon > 1 ? 'ai' : 'rand'];
}
/* ... and what it shows. (To someone who joined, "Me" is themselves, not the host) */
function mwOuterVal() {
  if (LB.host) return LB.solo ? SET.soloWho : SET.mw[0].slice(0, 2) == 'p:' ? 'pick' : SET.mw[0];
  const v = mwView()[0]; return v.w == 'i' ? v.id == Net.id ? 'me' : 'pick' : v.w;
}
/* Pick: the host taps people in the list. The first tap fills the first monster, the next the second; tapping them again lets them go */
function mwTap(p) {
  const k = 'p:' + mwKey(p), V = mwView(), i = V.findIndex(v => v.w == 'i' && v.id == p.id);
  if (i >= 0) mwSet(i, 'pick'); else mwSet(SET.mon > 1 && V[0].w == 'i' ? 1 : 0, k);
}

/* ---------- drawing them when the night starts ----------
   Each monster keeps what it is, whoever plays it. Random: those who asked to be the monster first, then sometimes someone
   who does not mind; nobody left: the AI. With a full table (nobody over the Players number) Random asks people before an
   AI takes a place, and then there are fewer AI monsters. Always one monster and one hunted at least.
   Gives [{i: which row, p: the person or null}]. */
function castMons(P) {
  const V = mwView(), sh = a => a.map(v => [random(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  const out = V.map(() => null), used = new Set(), give = (i, p) => { out[i] = p; used.add(p) }, free = () => P.filter(p => !used.has(p));
  V.forEach((v, i) => { const p = v.w == 'i' && P.find(p => p.id == v.id); if (p && !used.has(p)) give(i, p) });
  let open = sh(V.map((_, i) => i).filter(i => V[i].w == 'rand'));
  if (LB.solo) { if (open.length && !used.size && P[0] && random() < .5) give(open.shift(), P[0]) }   // alone: a coin toss
  else {
    for (const p of sh(free().filter(p => p.role == 'm'))) if (open.length) give(open.shift(), p);
    if (P.length > 1) for (const p of sh(free().filter(p => p.role == 'e'))) if (open.length && random() < .5) give(open.shift(), p);
    while (open.length && free().length > 1 && P.length + out.filter(p => !p).length > CAP()) {
      const f = free(), e = f.filter(p => p.role == 'e'), L = e.length ? e : f; give(open.shift(), L[floor(random() * L.length)]);
    }
  }
  const R = out.map((p, i) => ({i, p}));
  while (R.length > 1 && (R.length > CAP() - 1 || P.length + R.filter(r => !r.p).length > CAP())) {
    let k = -1; R.forEach((r, i) => { if (!r.p) k = i });
    if (k < 0) { if (R.length <= CAP() - 1) break; k = R.length - 1 }
    R.splice(k, 1);
  }
  return R;
}

/* ---------- symbols: a shaggy head, a long blind face with sound round it, a die ---------- */
const MON_IC = {
  b: '<path class="fl" fill-rule="evenodd" d="M3.4 3.6c2 .1 3.7 1 4.8 2.5C9.4 5.5 10.7 5.2 12 5.2s2.6.3 3.8.9c1.1-1.5 2.8-2.4 4.8-2.5.4 2.5-.1 4.7-1.2 6.2.7 1.3 1 2.7 1 4.1l1.2 2.6-2.3-.3-.6 2.5-2-1.1L15.2 21H8.8l-1.5-3.4-2 1.1-.6-2.5-2.3.3 1.2-2.6c0-1.4.3-2.8 1-4.1C3.5 8.3 3 6.1 3.4 3.6zM7 11.4c.4 1.7 1.6 2.5 3.5 2.5C10.2 12.6 9 11.7 7 11.4zM17 11.4c-2 .3-3.2 1.2-3.5 2.5 1.9 0 3.1-.8 3.5-2.5zM9.3 16.6l.9 2.2.9-1.5h1.8l.9 1.5.9-2.2z"/>',
  p: '<path class="fl" fill-rule="evenodd" d="M12 2.3c3.4 0 5.4 2.5 5.4 5.9 0 2.9-1 4.5-1.7 7-.6 2.3-1.5 6.5-3.7 6.5s-3.1-4.2-3.7-6.5c-.7-2.5-1.7-4.1-1.7-7 0-3.4 2-5.9 5.4-5.9zM8.5 8.7c.1 1.4.8 2.2 2.3 2.4C10.7 9.7 9.9 8.9 8.5 8.7zM15.5 8.7c-1.4.2-2.2 1-2.3 2.4 1.5-.2 2.2-1 2.3-2.4zM12 14.2c-.9 0-1.3.8-1.3 2s.5 2.6 1.3 2.6 1.3-1.4 1.3-2.6-.4-2-1.3-2z"/><path class="ln" d="M4.6 7.7a9 9 0 0 0 0 6.6M19.4 7.7a9 9 0 0 1 0 6.6M2 5.9a13.5 13.5 0 0 0 0 10.2M22 5.9a13.5 13.5 0 0 1 0 10.2"/>',
  r: '<rect class="ln" x="4" y="4" width="16" height="16" rx="3.6"/><g class="fl"><circle cx="8.6" cy="8.6" r="1.5"/><circle cx="15.4" cy="8.6" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="8.6" cy="15.4" r="1.5"/><circle cx="15.4" cy="15.4" r="1.5"/></g>'
};
const MK_KEY = ['b', 'p'];
/* one symbol; which: 0 or 1, its own colour (the second Beast is the dark one, the second Pale One the ashen one: skin) */
function monSym(k, which = 0, cls = '') { const s = el('i', 'msym k-' + k + (which ? ' s2' : '') + (cls ? ' ' + cls : '')); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<svg viewBox="0 0 24 24">' + MON_IC[k] + '</svg>'; return s }
const MK_NAME = {b: 'Beast', p: 'Pale One', r: 'Random'}, MK_COL = {b: ['Brown', 'Dark'], p: ['White', 'Ashen']};
/* what each one can do, in a few words */
const mkSub = (k, o) => k == 'b' ? o && o.mnv === false ? 'No heat sight' : MTYPES[0].blurb : k == 'p' ? MTYPES[1].blurb : 'Either one';
/* tonight's monsters in a few words, for the Advanced button and saved setups */
function monSum(s) {
  const n = clamp(round(+s.mon) || 1, 1, MON_MAX), K = [0, 1].slice(0, n).map(i => (s.mk || [])[i] || 'b');
  if (n < 2) return K[0] == 'b' ? '' : K[0] == 'p' ? 'Pale One' : 'Random monster';
  return K[0] == K[1] ? K[0] == 'r' ? 'Two monsters' : 'Two ' + MK_NAME[K[0]] + 's' : K.map(k => k == 'r' ? 'random' : MK_NAME[k]).join(' and ').replace(/^r/, 'R');
}

/* ---------- the group in Advanced options ---------- */
{
  const S_ = $('monsec'), seg = (id, lab, cls) => { const d = el('div', 'f'), s = el('div', 'seg ' + cls); s.id = id; s.setAttribute('role', 'group'); s.setAttribute('aria-label', lab); d.append(el('span', null, lab), s); return d };
  for (const i of [0, 1]) {
    const R = el('div', 'mrow'); R.id = 'mRow' + i;
    const h = el('div', 'mrh'); h.append(el('span', 'mrs'), el('b'), el('small'));
    const a = seg('sMk' + (i + 1), 'What it is', 'mk'), b = seg('sMw' + (i + 1), 'Who plays it', 'mw');
    R.append(h, a, b); S_.append(R);
    const K = a.lastChild;
    for (const k of ['b', 'p', 'r']) { const q = el('button'); q.type = 'button'; q.dataset.v = k; q.append(monSym(k, i), el('span', null, MK_NAME[k]), el('small')); K.append(q) }
    stepify(K); stepify(b.lastChild);
    K.onclick = e => { const v = segV(e); if (v && LB.host) { SET.mk = [...SET.mk]; SET.mk[i] = v; svL() } };
    b.lastChild.onclick = e => {
      const v = segV(e); if (!v || !LB.host || v == 'pick') return;
      const p = v.slice(0, 2) == 'i:' && LB.players.find(p => p.id == v.slice(2));
      mwSet(i, p ? p.id == Net.id ? 'me' : 'p:' + mwKey(p) : v); svL();
    };
  }
  $('sMon').onclick = e => { const v = segV(e); if (v && LB.host) { SET.mon = clamp(+v || 1, 1, MON_MAX); svL() } };
}
/* called at the end of lobbyUI: the rows as they are now */
function monSetUI(c, al) {
  const V = mwView(), o = c.opt || {}, two = V.length > 1;
  pressed('sMon', V.length);
  for (const i of [0, 1]) {
    const v = V[i], R = $('mRow' + i); R.hidden = !v; if (!v) continue;
    const alike = two && V[0].mk == V[1].mk && v.mk != 'r';
    const s = R.querySelector('.mrs'); if (s.dataset.k != v.mk) { s.dataset.k = v.mk; s.textContent = ''; s.append(monSym(v.mk, i)) }
    R.querySelector('.mrh b').textContent = two ? ['First monster', 'Second monster'][i] : 'The monster';
    R.querySelector('.mrh small').textContent = alike ? MK_COL[v.mk][i] : '';
    const K = $('sMk' + (i + 1)); pressed(K.id, v.mk);
    K.querySelectorAll('button[data-v]').forEach(b => { b.lastChild.textContent = mkSub(b.dataset.v, o) });
    /* who can play it: Random, the people here (you first), the AI */
    const W = $('sMw' + (i + 1)), me = LB.players.find(p => p.id == Net.id), others = al ? [] : LB.players.filter(p => p.id != Net.id);
    const L = [['rand', 'Random'], ...(me || al ? [['i:' + Net.id, 'Me']] : []), ...others.map(p => ['i:' + p.id, cleanName(p.name) || 'Someone']), ['ai', 'AI']];
    if (v.w == 'pick') L.splice(1, 0, ['pick', 'Not picked']);
    const key = JSON.stringify(L); if (W.dataset.k != key) {
      W.dataset.k = key; const had = W.contains(document.activeElement) ? document.activeElement.dataset.v : null;
      W.querySelectorAll('button[data-v]').forEach(b => b.remove());
      const end = [...W.children].pop();   // (the arrows of the compact rows stay either side)
      for (const [k, n] of L) { const b = el('button', null, n); b.type = 'button'; b.dataset.v = k; end ? W.insertBefore(b, end) : W.append(b) }
      if (had != null) { const b = [...W.querySelectorAll('button[data-v]')].find(b => b.dataset.v == had); if (b) b.focus({preventScroll: true}) }
    }
    const on = v.w == 'i' ? 'i:' + v.id : v.w;
    W.classList.toggle('many', L.length > 5);
    W.querySelectorAll('button[data-v]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.v == on); b.disabled = !LB.host || b.dataset.v == 'pick' });
    K.querySelectorAll('button').forEach(b => { b.disabled = !LB.host });
  }
}
/* someone's tag in the list of people: what they will be */
function mwTag(p) {
  const V = mwView(), i = V.findIndex(v => v.w == 'i' && v.id == p.id); if (i < 0) return null;
  const s = el('span', 'mtag'); s.append(monSym(V[i].mk, i), document.createTextNode(V[i].mk == 'r' ? 'Monster' : MK_NAME[V[i].mk])); return s;
}
