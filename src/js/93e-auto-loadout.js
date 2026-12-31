/* ===== Loadouts that come on by themselves (owner message 355; docs/work/auto-loadout.md) =====
   In Customize each loadout says when it comes on: a season, a mode, any number of them (l.on, kept with the loadout; nothing
   by default). One loadout for each; a mode's goes before a season's.
   What somebody wears in a game is worked out anew each time it is asked (lobLoadNow, 94-play-flow), from three things: what
   they picked by hand for this game, what the kind of night asks for, and the loadout of the main menu. Nothing of theirs is
   changed by it, so when no loadout fits any more, or they leave, they simply wear what they had. */

/* everything a loadout can come on for, from the game's own lists: [key, name] */
const loWhens = () => [...SEA.names.map((n, i) => ['sea' + i, n]), ...MODE_LIST.map(k => [k, MODES[k].n])];
const loWhenName = k => (loWhens().find(x => x[0] == k) || ['', ''])[1];
/* loadouts from anywhere (kept on this device, or in an older or newer game): each season or mode once, the first has it. One
   this page does not know is kept as it is. (A function: 80-settings asks before this file has run) */
function loOnClean(L) {
  const seen = new Set();
  for (const l of L) {
    const on = (Array.isArray(l.on) ? l.on.slice(0, 40) : []).filter(k => typeof k == 'string' && /^[a-z0-9]{1,16}$/i.test(k) && !seen.has(k) && seen.add(k)).sort();
    if (on.length) l.on = on; else delete l.on;
  }
  return L;
}
/* give it to this loadout, or take it off again; whoever had it before, else null */
function loGive(L, id, k) {
  const l = L.find(l => l.id == id); if (!l) return null;
  const had = L.find(l => l.on && l.on.includes(k)), mine = had == l;
  if (had) had.on = had.on.filter(x => x != k);
  if (!mine) l.on = [...l.on || [], k];
  loOnClean(L); return mine ? null : had || null;
}
/* the loadout for this kind of night ({mode, sea}): the mode's, else the season's, else null */
function loFit(L, kd) {
  if (kd) for (const k of [String(kd.mode), 'sea' + kd.sea]) { const l = L.find(l => l.on && l.on.includes(k)); if (l) return {id: l.id, k} }
  return null;
}
/* what is worn: {id, k: what it came on for, '' when it did not come on by itself}.
   hand: {id, k: what would have come on when they picked it}. It stays until the night becomes one with another loadout of its
   own; back in the kind of night they picked it in, it is theirs again */
function loChoose(L, kd, hand, base) {
  const f = loFit(L, kd), by = hand && L.find(l => String(l.id) == String(hand.id));
  if (by && !(f && f.id == by.id) && (!f || f.k == (hand.k || ''))) return {id: by.id, k: ''};
  return f || {id: base, k: ''};
}

/* ---------- the game you are in ---------- */
/* told: what the others were last told you wear. why, name: what it came on for, and what it is called. said: the last one you were told about */
const LOA = {told: '', why: '', name: '', said: '', ask: null, t: 0, used: null, hand: store.get('lohand', null)};
/* the kind of night this is or will be, as far as it is known here */
function loKind() {
  const of = c => ({mode: c.mode || 'classic', sea: c.opt && typeof c.opt == 'object' ? seaOf(c.opt) : +c.sea ? WINTER : SUMMER});
  const pub = n => of({...pubGame(n), opt: SET_DEF.opt});
  if (LB.host) return of(SET);
  const c = LB.in && LB.code && LB.cfg;
  if (LB.joining && !(c && c.of == LB.joining)) {   // on the way in: the next public game when we are held for it, else what the server said of it
    if (LB.hold && PB.wait) return pub(PB.wait.n);
    const p = LB.peek; return p && p.code == LB.joining && p.meta && p.meta.mode ? of(p.meta) : null;
  }
  if (!c) return null;
  /* the public game goes from its results straight into the next one: dressed for that one already (also who came in during
     them and still stands at the door; not when the next one is on and this page is behind) */
  if (c.pub) {
    const door = G.phase == 'menu', left = door ? +c.left || 0 : PB.at ? max(0, (PB.at - performance.now()) / 1000) : 0;
    if (door ? c.ph == 'res' : (G.winner || G.phase == 'rise' || G.phase == 'res') && !(G.setup && G.setup.pub && +c.pn > +G.setup.pub.n)) return pub(pubStartAt(pubTime() + left, +c.pn || 0).n);
  }
  return of(c);
}
/* what was picked by hand in this game (kept with its code, so it is still so after a reload or going back in) */
function loHand() {
  if (LB.loadId) return {id: LB.loadId, k: LB.loadK || ''};
  const h = LOA.hand; return h && h.c && h.c == LB.code && Date.now() - h.at < 12 * 3600e3 ? h : null;
}
function loHandSet(id) {
  const f = loFit(lobLoadList(), loKind());
  if (f && f.id == id) { LB.loadId = ''; LOA.hand = null; store.del('lohand'); return }   // (the one that comes on by itself: as if nothing was picked)
  LB.loadId = String(id); LB.loadK = f ? f.k : '';
  if (LB.code && !LB.solo) store.set('lohand', LOA.hand = {c: LB.code, id: LB.loadId, k: LB.loadK, at: Date.now()});
}
const loNow = L => loChoose(L, loKind(), loHand(), ME.savedCur || ME.cur || '');
const loSig = l => l.id + '|' + l.name + '|' + JSON.stringify(outAp(l.ap));
/* this is what the others are being told now (lobLoadAp) */
function loTold(l) {
  LOA.told = loSig(l); LOA.why = loNow(lobLoadList()).k; LOA.name = l.name; if (!LOA.why) LOA.said = '';
}
/* in step with the kind of night: your own page shows what you wear at once, whatever older list the host still sends, and the others
   are told once for each change (never again for the same thing, so nothing can go back and forth over the net) */
function loSync() {
  if (!LB.host && (!LB.in || LB.hold || LB.joining && G.phase == 'menu' && !(LB.cfg && LB.cfg.ph == 'res'))) return;
  const me = LB.players.find(p => p.id == Net.id), l = me && lobLoadNow(); if (!l) return;
  me.ap = cleanAp(l.ap); me.load = limitText(String(l.name || 'Loadout'), TITLE_MAX);
  if (LOA.told == loSig(l)) return;
  loTold(l); if (LB.host) pushLobby(); else Net.send('load', {ap: me.ap, load: me.load});
}
/* the line was down, or somebody else hosts now: what we said last may never have arrived, so it is said once more */
const loAgain = () => { LOA.told = '' };
{ const u0 = netUp; netUp = () => { loAgain(); u0() } }
/* going in by a code, a link or a friend, with loadouts that come on by themselves: what kind of night it is is asked first, or
   somebody who comes into a running one would stand there in the wrong clothes. No answer: in we go */
function loAsk(c, then) {
  const p = LB.peek, known = p && p.code == c && p !== LOA.used; LOA.used = p; LOA.ask = null; clearTimeout(LOA.t);
  if (known || Net.kind != 'online' || !lobLoadList().some(l => l.on)) { then(); return }
  LOA.ask = {c, then}; Net.send('peek', {code: c, pid: myPid()}); LOA.t = setTimeout(() => loAsked(), 1500);
}
/* m: the server's answer, or nothing when it took too long. True when it was ours */
function loAsked(m) {
  const a = LOA.ask; if (!a || m && m.code != a.c) return false;
  LOA.ask = null; clearTimeout(LOA.t);
  if (m && m.meta) LOA.used = LB.peek = {code: a.c, meta: m.meta};
  if (LB.joining == a.c) a.then(); return true;
}

/* ---------- what you see of it ---------- */
/* 'For Winter', under its name where the loadout is shown in a game ('' when it did not come on by itself) */
function loWhy() { const k = loNow(lobLoadList()).k; return k ? 'For ' + loWhenName(k) : '' }
/* it stands on the screen now: nobody has to be told again (the page behind the way into the public game does not count) */
function loSeen() { if (!$('lobby').hidden && !$('loadRow').hidden) { const k = loNow(lobLoadList()).k; if (k) LOA.said = LB.code + k } }
/* alone, the button with your loadout stands over Start; in a lobby it is in your bar */
function loRowAt(al) { const r = $('loadRow'), B = $('lbar'); if (al == (r.parentNode == B)) (al ? $('bGo') : $('poseRow')).before(r) }
/* into a night without having seen it (the public game, one that is running): said once */
function loLine() {
  if (!LOA.why || LOA.said == LB.code + LOA.why || !G.me || G.me.mon) return '';
  LOA.said = LB.code + LOA.why; return cleanTitle(LOA.name) + ' is on for ' + loWhenName(LOA.why) + '.';
}
{ const m0 = modeIntro; modeIntro = () => { m0(); const t = loLine(); if (t) toast(t, 5) } }

/* Customize, Loadouts: when each comes on, a row in its card that opens to a button for each season and mode */
const loOnTxt = l => (l.on || []).map(loWhenName).filter(Boolean).length ? loWhens().filter(x => l.on.includes(x[0])).map(x => x[1]).join(', ') : 'Never';
function loWhenUI(l, card) {
  const open = LO_POP.when == l.id, nm = l.name || 'Loadout', b = el('button', 'loWhen'), box = el('div', 'loWhens');
  card.classList.toggle('whening', open);
  b.type = 'button'; b.id = 'loWhen-' + l.id; b.setAttribute('aria-expanded', open); b.setAttribute('aria-controls', 'loWhens-' + l.id);
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'; b.prepend(el('span', 'loWhenL', 'Comes on by itself'), el('b', 'loWhenV'));
  b.onclick = () => { LO_POP.when = open ? '' : l.id; LO_POP.edit = ''; loPopBuild() };
  box.id = 'loWhens-' + l.id; box.hidden = !open; box.setAttribute('role', 'group'); box.setAttribute('aria-label', nm + ' comes on by itself for');
  if (open) {
    const grp = L => { const g = el('div', 'loWg'); for (const [k, n] of L) {
      const w = el('button', 'loWb'); w.type = 'button'; w.dataset.when = k; w.id = 'loW-' + l.id + '-' + k; w.append(el('span', null, n), el('small'));
      w.onclick = () => { const from = loGive(ME.loadouts, l.id, k); loWhenPaint(from ? n + ' moved here from ' + (from.name || 'Loadout') + '.' : ''); updateSaveBtn() };
      g.append(w);
    } return g }, W = loWhens(), sea = W.filter(x => /^sea\d/.test(x[0]));
    const say = el('p', 'loWs'); say.setAttribute('role', 'status');
    box.append(say, grp(sea), grp(W.filter(x => !sea.includes(x))));
  }
  const low = el('div', 'loLow'), sh = gftShareBtn(l); low.append(b); if (sh) low.append(sh);   // (to a friend: 95f)
  card.append(low, box);
}
/* what is chosen, in every card as it is now. (Never built anew under the finger: the list would jump) */
function loWhenPaint(said) {
  for (const l of ME.loadouts) {
    const v = $('loWhen-' + l.id); if (!v) continue;
    const t = loOnTxt(l); v.children[1].textContent = t; v.classList.toggle('any', t != 'Never'); v.setAttribute('aria-label', (l.name || 'Loadout') + ' comes on by itself: ' + t);
    for (const w of $('loWhens-' + l.id).querySelectorAll('.loWb')) {
      const o = ME.loadouts.find(o => o.on && o.on.includes(w.dataset.when)); w.setAttribute('aria-pressed', o == l);
      w.lastChild.textContent = o && o != l ? o.name || 'Loadout' : ''; w.classList.toggle('theirs', !!o && o != l);
    }
  }
  const s = document.querySelector('#loPop .loWs'); if (s) s.textContent = said || 'One loadout for each. A mode goes before a season.';
}
