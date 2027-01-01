/* ===== How many people are left: never the news of a death (owner message 480) =====
   Nobody is told that somebody has just died, and least of all whoever did it. The count (55 modeClock, modePause) only follows a while later,
   and while it is not sure it says so, from so many to so many. Whoever is badly hurt, dragged down or taken hold of makes it unsure as
   well, also when they get away; so a count that turns unsure proves nothing. A few seconds after it happened the low end goes down, and
   within half a minute it is settled: one fewer, or as before. Then it is one plain number again. Whoever is dead or out of it themselves,
   and only watches, sees the real one. Each page works it out for itself from what it knows anyway. */
const ROUGH = {key: null, at: -1, P: new Map()}, ROUGH_T = {from: [2, 7], dead: [14, 28], fine: [11, 24]};
const roughIn = e => alive(e) && !e.out && !e.left, roughR = ([a, b]) => lerp(a, b, Math.random());
function roughTick() {
  const k = G.setup, D = ROUGH; if (!k || G.phase != 'play') { D.key = null; return } const first = D.key !== k || G.t < D.at - 2; if (first) { D.key = k; D.P.clear() } D.at = G.t;
  for (const h of hunters()) {
    let q = D.P.get(h.id); const on = roughIn(h); if (!q) { D.P.set(h.id, {on, say: on, life: h.life, u: 0, a: 0, b: 0}); continue }
    const bad = on && (h.state == 'held' || h.state == 'pinned' || h.state == 'down' && q.st != 'down' || q.life - h.life > 22); q.life = h.life; q.st = h.state;
    /* (who got out, or left the game, is no secret) */
    if (!on && (h.out || h.left) && q.on) { q.on = q.say = false; q.u = 0; continue }
    if (on && !q.on) { q.on = q.say = true; q.u = 0 }/* up again */
    else if (!on && q.on) { q.on = false; if (!q.u || q.b < G.t + 3) { if (!q.u) q.a = G.t + roughR(ROUGH_T.from); q.b = G.t + roughR(ROUGH_T.dead) } q.u = 1 }
    else if (bad && !q.u) { q.u = 1; q.a = G.t + roughR(ROUGH_T.from); q.b = G.t + roughR(ROUGH_T.fine) }
    if (q.u && G.t >= q.b) { q.u = 0; q.say = q.on }
  }
}
/* [fewest, most] of them, as far as anybody can tell by now */
function roughLeft() { let a = 0, b = 0; for (const q of ROUGH.P.values()) { if (!q.say) continue; b++; if (!(q.u && G.t >= q.a)) a++ } return [max(1, a), max(1, b)] }
/* n: how many there really are, for whoever only watches; more: to be counted as well (who got out, and is alive) */
function roughTxt(n, w, more = 0) { const me = G.me; if (!me || !alive(me) || me.out || G.phase != 'play' || !ROUGH.P.size) return n + ' ' + w; const [a, b] = roughLeft().map(v => v + more); return a < b ? 'Roughly ' + a + ' to ' + b + ' ' + w : b + ' ' + w }
{ const f = hud; hud = dt => { fenced('rough count', roughTick); f(dt) } }
