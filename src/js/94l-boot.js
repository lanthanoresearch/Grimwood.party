/* ===== Boot or forgive (owner message 361) =====
   When a real player on your own side kills you, you are asked once: boot them from this game, or forgive them. Booted: out
   until the game closes. Forgiven: they stay, and you are not asked about them again. Never for a monster, played or not,
   nor for the AI, a fall, the cold or your own doing. Two switches of the setup (opt.boot, on; opt.autob, off: whoever
   kills a teammate is out at once). In a public game it always asks, and neither can be changed.
   The host's page only says who killed whom ('slew', once for each kill); the server asks, takes the answer and keeps them
   out (server/doors.js), so no page can boot anybody by itself. Whoever made a private game is never asked about.
   Booted by three different people within a day in public games: out of those for a week (server/boots.js; owner message 372). */
const bootSet = c => !!c && (!!c.pub || (c.opt || {}).ff !== false && (!!c.open || (c.opt || {}).boot !== false)), autobSet = c => !!c && !c.pub && !c.open && (c.opt || {}).ff !== false && (c.opt || {}).autob === true;

/* ---------- the host: who did it ---------- */
const BF = {src: null, q: [], el: null, at: 0, hold: null, key: '', was: false, told: 0};
const bfReal = e => !!e && !e.mon && !e.ai && !!(e.own || e.away || e.left) && !aiIsBot(e.id);   // (left: whoever shot somebody and walked out before they bled to death)
/* whoever's blow is landing just now, and who opened each wound: bleeding to death is theirs only when every open wound is,
   and nothing else has got at them since */
{
  const b0 = blowTo; blowTo = (h, d, src, how) => { const p = BF.src; BF.src = src || null; try { return b0(h, d, src, how) } finally { BF.src = p } };
  const s0 = shotPerson; shotPerson = (h, part, d, by, close) => { const p = BF.src; BF.src = by || null; try { return s0(h, part, d, by, close) } finally { BF.src = p } };
  const l0 = shotLimb; shotLimb = (h, part, d, by, close) => { const w = h.wound[part]; l0(h, part, d, by, close); if (h.wound[part] > w) (h.wby || (h.wby = []))[part] = w > .05 && h.wby[part] !== by.id ? null : by.id };
  const w0 = wound; wound = (h, i) => { w0(h, i); (h.wby || (h.wby = []))[i] = null };
  const k0 = killH; killH = (h, how, dir) => { const was = h.state; k0(h, how, dir); if (was != 'dead' && h.state == 'dead') fenced('boot', () => bfKilled(h, h.how || how)) };
}
function bfWho(h, how) {
  if (/^(shot|m_|t_|burn)/.test(how) && BF.src) return BF.src;
  if (/^(shot|bled)/.test(how) && h.killer != null && h.wound && h.wby && h.wound.some(w => w > 0) && h.wound.every((w, i) => !(w > 0) || h.wby[i] === h.killer)) return G.ents.find(e => e.id == h.killer);
  return null;
}
function bfKilled(h, how) {
  if (!G.host || !LB.host || LB.solo || !LB.code || G.winner || !G.setup || G.setup.solo || Net.kind != 'online' || h.mon) return;
  const c = {pub: LB.pub, open: G.setup.open, opt: G.setup.opt}; if (!bootSet(c) && !autobSet(c)) return;
  const k = bfWho(h, how); if (!k || k === h || !bfReal(k) || !bfReal(h) || h.left) return;
  const P = Object.keys(G.pids || {}), say = e => ({i: e.own || e.ex || '', p: P.find(p => p[0] != '-' && G.pids[p] == e.id) || (P.find(p => p[0] == '-' && G.pids[p] == e.id) || '').slice(1) || (e.own == Net.id ? myPid() : '')});
  Net.send('slew', {v: say(h), k: say(k), vn: h.name, kn: k.name});
}

/* ---------- whoever died: the question ---------- */
Net.on.boot = m => {
  if (m.from != 'server' || m.code != LB.code && m.code != Net.room) return;
  if (m.op == 'ask') { if (!BF.q.some(q => q.n === m.n)) BF.q.push({n: m.n, name: cleanName(m.name) || 'Someone', code: m.code, mid: '', t: performance.now()}) }
  else if (m.op == 'drop') BF.q = BF.q.filter(q => q.n !== m.n);
  else if (m.op == 'done') toast((cleanName(m.name) || 'They') + ' is out of this game.', 4);
  bfUI();
};
function bfSay(yes) {
  const q = BF.q.shift(); if (!q) return; BF.hold = null; BF.at = 0;
  Net.send('boot', {code: q.code, n: q.n, yes: yes ? 1 : 0}); if (!yes) toast(q.name + ' is forgiven.', 3);
  const inb = BF.el.contains(document.activeElement); bfUI(); if (inb && DEV != 'touch') { const T = navTop(); T && T.list[0] && navFocus(T.list[0], true) }
}
/* where it can be answered now: while you watch the others (not over an open phone), on the results, and in the pause */
const bfWhere = () => !$('pause').hidden && !DLG.on && $('set').hidden && $('fr').hidden ? 'pause' : !$('end').hidden && !DLG.on && $('fr').hidden ? 'end' : watching() && !navUi() && $('phP').hidden ? 'watch' : '';
/* the key or button to hold for each answer while watching: two that do nothing for the dead (81-binds) */
function bfToks() {
  const dev = DEV == 'pad' ? 'pad' : 'kb', live = ACTS.filter(a => /^(spec|look|phone|talk|pause)/.test(a.id)).flatMap(a => bindsOf(dev, a.id)), out = [];
  for (const a of [...bindsOf(dev, 'left'), ...bindsOf(dev, 'right')]) live.push(a);
  for (const a of ['act', 'light', 'drop', 'crouch', 'fwd', 'back']) for (const t of bindsOf(dev, a)) if (t && !live.includes(t) && !out.includes(t) && (dev == 'pad' ? /^b\d+$/.test(t) : !/^(M\d|W[UD])$/.test(t)) && out.length < 2) { out.push(t); break }
  return out;
}
const BF_HOLD = 650, BF_WAIT = 700;   // held this long (ms); and nothing counts in the card's first moment, so no press meant for something else answers it
function bfMake() {
  const b = BF.el = el('div'); b.id = 'bfc'; b.hidden = true; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Boot or forgive');
  b.append(el('b', 'bft'), el('small', 'bfs', 'Boot them from this game, or forgive?'));
  const r = el('div', 'bfr'); for (const [c, y] of [['bfy', 1], ['bfn', 0]]) { const x = el('button', 'sm ' + c); x.type = 'button'; x.append(el('i', 'bfh'), el('span', 'bfk'), el('span', 'bfl')); x.onclick = () => { if (performance.now() - BF.at > 350) bfSay(y) }; r.append(x) }
  b.append(r); document.body.append(b);
}
function bfUI() {
  if (!BF.el) bfMake();
  /* the game was left, or another night has begun: the question is over */
  const mid = G.setup && G.phase != 'menu' ? G.setup.mid || '' : '';
  BF.q = BF.q.filter(q => (q.code == LB.code || q.code == Net.room) && !(q.mid && mid && q.mid != mid)); for (const q of BF.q) if (!q.mid && mid) q.mid = mid;
  const q = BF.q[0], w = q ? bfWhere() : '', b = BF.el;
  if (b.hidden == !!w) { b.hidden = !w; BF.at = performance.now(); BF.hold = null }
  /* alive again before it was answered (a mode with lives): it waits in the pause. (Not in the moment after the shot: the
     question can be here before this page hears that you are dead) */
  if (q && G.me && !alive(G.me)) q.dead = 1;
  if (q && !q.told && G.phase == 'play' && G.me && alive(G.me) && !G.winner && (q.dead || performance.now() - q.t > 5000)) { q.told = 1; toast('Pause to boot or forgive ' + q.name + '.', 5, 1) }
  if (!w) return;
  /* part of the page in the pause (over the game's code) and on the results (first in the list): over nothing there. By
     itself, over the lower edge, only while watching */
  const home = w == 'pause' ? $('pcBox').parentNode : w == 'end' ? $('tbl') : document.body, next = w == 'pause' ? $('pcBox') : w == 'end' ? home.firstChild : null;
  if (b.parentNode != home) { home.insertBefore(b, next); BF.at = performance.now(); if (w == 'end') home.scrollTop = 0 }
  const T = w == 'watch' && DEV != 'touch' ? bfToks() : [], k = [w, q.n, DEV, T.join(), innerWidth, innerHeight, w == 'end' ? $('end').className + G.phase : ''].join('|');
  if (k == BF.key) return; BF.key = k; BF.at = performance.now(); BF.hold = null;
  b.dataset.at = w; b.querySelector('.bft').textContent = q.name + ' killed you';
  b.querySelectorAll('button').forEach((x, i) => {
    const g = x.querySelector('.bfk'); g.textContent = ''; g.hidden = !T[i]; if (T[i]) g.append(DEV == 'pad' ? navGlyph(+T[i].slice(1)) : el('kbd', null, tokName('kb', T[i])));
    x.querySelector('.bfl').textContent = i ? 'Forgive' : 'Boot ' + q.name; x.setAttribute('aria-label', (T[i] ? 'Hold ' + tokName(DEV == 'pad' ? 'pad' : 'kb', T[i]) + ': ' : '') + (i ? 'Forgive ' : 'Boot ') + q.name);
  });
  b.querySelector('.bfs').textContent = T.length ? 'Hold to choose' : 'Boot them from this game, or forgive?';
}
/* holding a key or a button while watching */
const BFK = new Set();
addEventListener('keydown', e => { if (!e.repeat && !(e.target && e.target.closest && e.target.closest('input,textarea'))) BFK.add(e.code) }, true); addEventListener('keyup', e => BFK.delete(e.code), true); addEventListener('blur', () => BFK.clear());
function bfTick() {
  bfUI(); if (!BF.el || BF.el.hidden) { BF.down = null; return }
  const now = performance.now(), T = BF.el.dataset.at == 'watch' && DEV != 'touch' ? bfToks() : [], g = DEV == 'pad' && padOf();
  const on = T.map(t => DEV == 'pad' ? !!(g && g.buttons[+t.slice(1)] && g.buttons[+t.slice(1)].pressed) : BFK.has(t)), was = BF.down || on; BF.down = on;
  const i = on.indexOf(true), H = BF.hold;
  if (i < 0 || on[0] && on[1]) BF.hold = null; else if (!H || H.i != i) BF.hold = !was[i] && now - BF.at > BF_WAIT ? {i, t: now} : null;
  const h = BF.hold, f = h ? min(1, (now - h.t) / BF_HOLD) : 0;
  BF.el.querySelectorAll('button').forEach((x, j) => x.style.setProperty('--h', h && h.i == j ? f.toFixed(3) : '0'));
  if (f >= 1) bfSay(h.i == 0);
}
{ const s0 = specHud; specHud = () => { s0(); bfTick() } }
setInterval(() => { if (BF.q.length || BF.el && !BF.el.hidden) bfUI() }, 300);   // (the pause and the results: no frame of the night runs there)

/* ---------- whoever is booted ---------- */
WHY.booted = 'You killed somebody in that game and are out of it.';
{ const k0 = Net.on.kicked; Net.on.kicked = m => {
  k0(m); if (m.from != 'server' || m.why != 'boot') return;
  BF.q = []; const who = cleanName(m.n) || 'Somebody', n = +m.b || 0;
  if (+m.till > Date.now()) { $('toast').hidden = true; weekTell(+m.till, 1); return }
  toast(who + ' booted you for killing them. You are out of this game.' + (n == 2 ? ' One more today and you are out of public games for a week.' : ''), n == 2 ? 10 : 7);
} }
/* out of public games for a week: said on the way out, and again whenever they press to join or make one */
function weekTell(till, now) {
  const at = new Date(till), day = at.toLocaleDateString(undefined, {weekday: 'long', month: 'long', day: 'numeric'}), t = at.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});
  dlgOpen({title: 'No public games for ' + (now ? 'a week' : 'now'), text: (now ? 'You were booted by three people in one day.' : 'Three people booted you in one day.') + ' You can play public games again on ' + day + ' at ' + t + '. Private games and playing alone still work.', cls: 'ask', buttons: [['OK', 'big']]});
}
{ const n0 = Net.on.no; Net.on.no = m => {
  if (m.why != 'week') { n0(m); return }
  if (m.from != 'server') return;
  clearTimeout(askCode.t); clearTimeout(pubFind.t); pubFind.at = 0; store.del('party'); const c = m.code;   // (party: the way back in after a reload)
  if (G.phase != 'menu' || !$('wait').hidden) { store.del('match'); toMenu(1) }
  else if (c && c == $('codeIn').value && !LB.joining && pView == 'join') joinMsg('That is a public game.', 'bad');   // (a code typed: only looked up so far)
  else if (LB.host && LB.code && c != LB.code) return;
  else { joinStop(); pubOff(); LB.host = false; LB.in = 0; LB.code = ''; Net.room = null; openPlay() }
  weekTell(+m.till || Date.now());
} }
