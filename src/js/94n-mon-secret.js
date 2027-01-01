/* ===== The monsters stay secret (owner message 379; docs/work/mon-secret.md) =====
   SET.sec, off unless the host turns it on (owner message 396): nobody else can tell which kinds play, who plays them or how strong each one is.
   It is not only hidden on the screen: what the others get (lobCfg, the rows of the people) does not hold it.
   - secOut takes it out of the host's 'lob'; the others read cfg.sec and how many there are, no more.
   - Somebody the host named is told by a message of their own ('told', secTell): which one they are, and only that.
   - What a next host needs goes to the server alone ('sec'). It passes it on to nobody but whoever hosts next, with their 'mig'
     (secTake). If that is lost, the monsters are drawn by chance, and the new host reads so.
   - The night carries setup.sec: monVeil() is true for somebody hunted, still in it. The words around the night then say nothing
     of names, and a kind only once they have met it (MW.met, 96g). In the public game, where nobody can choose, everybody sees them. */
const secOn = () => !LB.solo && !LB.pub && SET.sec === true;
/* this page is one of those it is kept from */
function monHid() { return !LB.host && !!(LB.cfg && LB.cfg.sec) }
const secMine = () => LB.told && LB.told.of == LB.code ? LB.told : null;
/* what such a page knows of the plan: how many, and the one it plays itself */
function secPlan() { const T = secMine(); return Array.from({length: setMon(LB.cfg)}, (_, i) => T && T.i == i ? {w: 'p', id: Net.id, n: '', k: T.k, ...(T.x ? {x: T.x} : {})} : {w: '?', k: '?'}) }
const SEC_ART = '<path d="M7.600 8.800a4.400 4.400 0 1 1 6.900 3.700c-1.500 1-2.500 1.800-2.500 3.600"/><path stroke-width="2.800" d="M12 20.500h.01"/>';

/* ---------- the host: what goes out ---------- */
const SEC_OPT = ['tough', 'hard', 'mnv'];
/* the game as the others get it. ppl and cap: with the AI's places taken off they would say how many of them the AI plays.
   A page from before reads this as: anybody, any kind */
function secOut(c) {
  if (!secOn()) return {...c, sec: 0};
  const opt = {...c.opt}; for (const k of SEC_OPT) delete opt[k];
  return {...c, sec: 1, opt, ppl: CAP(), cap: CAP(), mk: 'r', who: 'rand', pickIds: [], cast: null, bar: [], no: []};
}
/* the people in it: who would like to be the monster goes first in the draw, so that is not told either */
const secRow = p => secOn() ? {...p, role: 'e', pw: undefined, mt: undefined} : p;
/* what the next host needs, for the server to keep. People by their connection */
function secKeep(c) {
  return {mk: c.mk, who: c.who, pickIds: c.pickIds, cast: c.cast || null, bar: c.bar || [], no: c.no || [], opt: Object.fromEntries(SEC_OPT.map(k => [k, SET.opt[k]]).filter(x => x[1] != null)),
    R: Object.fromEntries(LB.players.map(p => [p.id, [p.role, p.pw || 0, +p.mt || 0]]))};
}
/* after every 'lob': the server's part, and a word to each guest whose monster has changed (null: they are not to be one by name) */
function secSend(c) {
  if (Net.kind == 'online') Net.send('sec', {to: 'server', S: secOn() ? secKeep(c) : null});
  if (G.phase != 'menu' || LB.pub) return;
  const L = secOn() ? mcPlan(SET) : [], T = LB.toldTo && LB.toldTo.of == LB.code ? LB.toldTo : LB.toldTo = {of: LB.code, m: new Map()};
  for (const p of LB.players) if (p.id && p.id != Net.id) {
    const i = L.findIndex(s => (mcWho(s) || {}).id == p.id), k = i < 0 ? '' : JSON.stringify({i, k: L[i].k, x: L[i].x}); if (T.m.get(p.id) === k) continue;
    T.m.set(p.id, k); Net.send('told', {to: p.id, m: k ? JSON.parse(k) : null});
  }
}
/* they came in (again): they have not been told anything */
function secAgain(id) { if (LB.toldTo) LB.toldTo.m.delete(id) }

/* ---------- the one who is named ---------- */
Net.on.told = m => {
  if (LB.host || !LB.code || m.to != Net.id || LB.hostId && m.from != LB.hostId) return;
  const was = JSON.stringify(secMine()), q = m.m && typeof m.m == 'object' ? m.m : null;
  LB.told = q ? {of: LB.code, i: clamp(q.i | 0, 0, MON_MAX - 1), k: mcKind(q.k) >= 0 ? q.k : 'r', x: mxClean(q.x)} : null;
  if (JSON.stringify(LB.told) == was || G.phase != 'menu' || !LB.cfg && !q) return;
  if (LB.cfg && LB.cfg.sec) toast(q ? secSay() : 'You are not picked as a monster any more.', q ? 6 : 4);
  if (LB.in && !$('lobby').hidden) lobbyUI();
};
/* 'You will be the second monster: the Pale One.' */
function secSay() { const T = secMine(), n = setMon(LB.cfg || {}); return 'You will be ' + lowA(mcNth(T.i, n)) + (mcKind(T.k) >= 0 ? ': ' + lowA(mcKindN(T.k)) : '') + '. Nobody else is told.' }

/* ---------- the next host ---------- */
/* the game as the last host had it: what everybody knew, and what the server kept. lost: there was a secret, and it is gone */
function secTake(c, S) {
  LB.told = null; LB.toldTo = null; if (!c.sec) return {c, lost: false};
  S = S && typeof S == 'object' ? S : null; if (!S) return {c, lost: !c.pub && setMon(c) > 0};
  const o = S.opt && typeof S.opt == 'object' ? S.opt : {}, R = S.R && typeof S.R == 'object' ? S.R : {};
  for (const p of LB.players) { const r = R[p.id]; if (Array.isArray(r)) Object.assign(p, {role: rOK(r[0]), pw: roleOK(r[1]) ? r[1] : undefined, mt: +r[2] || undefined}) }
  return {c: {...c, mk: S.mk, who: S.who, ...mcClean(S), opt: {...c.opt, ...Object.fromEntries(SEC_OPT.filter(k => o[k] != null).map(k => [k, o[k]]))}}, lost: false};
}

/* ---------- the switch: with the monsters in the setup, and in the open lobby's pop-up ---------- */
const SEC_SAY = ['Everybody sees who plays which monster', 'Others only see how many. Who you pick is told'];
for (const id of ['tSec', 'tSecL']) $(id).onclick = () => { if (!mcCan()) return; SET.sec = SET.sec !== true; mcSend() };
function secUI(n) {
  for (const id of ['tSec', 'tSecL']) {
    const b = $(id), on = SET.sec === true, t = b.querySelector('small'); b.hidden = !n || !LB.host || LB.solo || !!LB.pub; tog(id, on); b.disabled = !mcCan();
    if (t.textContent != SEC_SAY[+on]) t.textContent = SEC_SAY[+on];
  }
  const w = $('secNote'), T = monHid() && secMine(), x = !n || !monHid() ? '' : T ? 'Only you and the host know this.' : 'The host keeps ' + (n > 1 ? 'them' : 'it') + ' secret. You find out when you meet ' + (n > 1 ? 'one.' : 'it.'); w.hidden = !x; if (w.textContent != x) w.textContent = x;
}

/* ---------- in the night ---------- */
/* this page must not say who or what is out there: hunted, and still in it (whoever watches sees it all) */
function monVeil() { return !!(G.setup && G.setup.sec && G.me && !G.me.mon && alive(G.me) && !G.me.out && (G.phase == 'cut' || G.phase == 'play') && !G.winner) }
/* the monsters this page may speak of: those it has met */
const monKnown = () => monVeil() ? monsters().filter(m => MW.met.has(m.id)) : monsters();
