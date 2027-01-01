/* ===== How many people are left: never the news of a death (owner message 480) =====
   Nobody is told that somebody has just died, and least of all whoever did it. The count (55 modeClock, modePause) only follows a while later,
   and while it is not sure it says so, from so many to so many. Whoever is badly hurt, dragged down or taken hold of makes it unsure as
   well, also when they get away; so a count that turns unsure proves nothing. A few seconds after it happened the low end goes down, and
   within half a minute it is settled: one fewer, or as before. Then it is one plain number again. Whoever is dead or out of it themselves,
   and only watches, sees the real one. The people are sure of each other sooner than a monster is (owner message 484): within about 11 seconds. Each page works it out for itself from what it knows anyway. */
const ROUGH = {key: null, at: -1, P: new Map()}, ROUGH_T = {from: [2, 7], dead: [14, 28], fine: [11, 24], know: [5, 10], own: .4};
const roughIn = e => !e.out && !e.left && (modeId() == 'classic' && !pubEndT() ? inIt(e)/* (55e: also who is coming back) */ : alive(e)), roughR = ([a, b]) => lerp(a, b, Math.random()) * (G.me && !G.me.mon ? ROUGH_T.own : 1);
function roughTick() {
  const k = G.setup, D = ROUGH; if (!k || G.phase != 'play') { D.key = null; return } const first = D.key !== k || G.t < D.at - 2; if (first) { D.key = k; D.P.clear() } D.at = G.t;
  const H = hunters(); if (D.P.size > H.length) { const ids = new Set(H.map(h => h.id)); for (const id of D.P.keys()) if (!ids.has(id)) D.P.delete(id) }   // (an AI person who made room for somebody)
  for (const h of H) {
    let q = D.P.get(h.id); const on = roughIn(h); if (!q) { D.P.set(h.id, {on, say: on, life: h.life, u: 0, a: 0, b: 0}); continue }
    const bad = on && (h.state == 'held' || h.state == 'pinned' || h.state == 'down' && q.st != 'down' || q.life - h.life > 22); q.life = h.life; q.st = h.state;
    /* (who got out, or left the game, is no secret) */
    if (!on && (h.out || h.left) && q.on) { q.on = q.say = false; q.u = 0; continue }
    if (on && !q.on) { q.on = q.say = true; q.u = q.k = 0 }/* up again */
    else if (!on && q.on) { q.on = false; if (!q.u) q.a = G.t + roughR(ROUGH_T.from); q.b = max(q.u ? q.b : 0, G.t + roughR(ROUGH_T.dead)); q.k = G.t + roughR(ROUGH_T.know); q.u = 1 }/* (k: from when on the number leans to one fewer. Never at the blow) */
    else if (bad && !q.u) { q.u = 1; q.a = G.t + roughR(ROUGH_T.from); q.b = G.t + roughR(ROUGH_T.fine) }
    if (q.u && G.t >= q.b) { q.u = 0; q.say = q.on }
  }
}
/* [fewest, most] of them, as far as anybody can tell by now */
function roughLeft() { let a = 0, b = 0; for (const q of ROUGH.P.values()) { if (!q.say) continue; b++; if (!(q.u && G.t >= q.a)) a++ } return [max(1, a), max(1, b)] }
/* what is shown meanwhile (owner message 483): one number that cannot make up its mind, any of those it could be, over and over, coarse and broken up.
   As it settles the right one comes up more often, it changes more slowly and gets clearer, until it stays. {n: now, a, b, u: how settled, 0 to 1} */
function roughNow() {
  const [a, b] = roughLeft(); if (a >= b) { ROUGH.g = null; return {n: b, a, b, u: 1} }
  let t0 = 1e9, t1 = 0, end = 0; for (const q of ROUGH.P.values()) { if (q.on || G.t < (q.k || 0)) end++; if (q.say && q.u && G.t >= q.a) { t0 = min(t0, q.a); t1 = max(t1, q.b) } }
  const g = ROUGH.g || (ROUGH.g = {n: b, at: -9, k: 0, u: 0, t: G.t}), v = clamp((G.t - t0) / max(1, t1 - t0)), u = g.u = max(v, min(g.u, 1) - .05 * clamp(G.t - g.t, 0, 1)); g.t = G.t;   // (it never turns unclear again all at once)
  end = clamp(end, a, b); if (g.at > G.t + 2) g.at = G.t;
  if (G.t >= g.at) { let n = end; if (Math.random() > u * u * .9) { const L = []; for (let i = a; i <= b; i++) if (i != g.n) L.push(i); n = L[Math.floor(Math.random() * L.length)] } g.n = n; g.k++; g.at = G.t + (S.calm ? .8 : lerp(.07, .5, u * u) * (.6 + .8 * Math.random())) }
  return {n: clamp(g.n, a, b), a, b, u, k: g.k};
}
/* n: how many there really are, for whoever only watches; more: to be counted as well (who got out, and is alive). An unsure number stands between two
   marks, for roughPut */
function roughTxt(n, w, more = 0) {
  const me = G.me; if (!me || !alive(me) || me.out || G.phase != 'play' || !ROUGH.P.size) return n + ' ' + w;
  const r = roughNow(); return r.u < 1 || r.a < r.b ? '\x01' + (r.n + more) + ',' + (r.a + more) + ',' + (r.b + more) + ',' + r.u.toFixed(2) + ',' + r.k + '\x01 ' + w : r.n + more + ' ' + w;
}
/* such a line into the page: the number as a small picture of itself, drawn coarse and torn */
function roughPut(el_, t) {
  const P = String(t).split('\x01'); if (P.length < 3) { if (el_.rgC || el_.textContent != t) { el_.rgC = null; el_.textContent = t } return }
  const [n, a, b, u, k] = P[1].split(',').map(Number); let c = el_.rgC;
  if (!c || c.parentNode !== el_ || el_.firstChild.data !== P[0] || el_.lastChild.data !== P[2]) { c = el_.rgC = document.createElement('canvas'); c.className = 'glt'; c.setAttribute('role', 'img'); el_.replaceChildren(document.createTextNode(P[0]), c, document.createTextNode(P[2])) }
  const lb = 'Somewhere from ' + a + ' to ' + b; if (c.getAttribute('aria-label') != lb) c.setAttribute('aria-label', lb);
  const key = n + '|' + k + '|' + b; if (c.rgK === key) return; c.rgK = key; roughDraw(c, n, String(b).length, u);
}
function roughDraw(c, n, len_, u) {
  const now = performance.now(); if (!c.rgS || now - c.rgS.t > 1000) { const q = getComputedStyle(c.parentNode); c.rgS = {t: now, c: q.color, f: q.fontFamily, h: parseFloat(q.fontSize) || 14} }
  const st = c.rgS, dp = min(3, devicePixelRatio || 1), full = st.h * 1.25 * dp, h = round(lerp(13, max(13, full), u ** 1.5)), w = max(4, round(h * .5 * len_)), v = 1 - u, x = c.getContext('2d');
  c.width = w; c.height = h; c.style.width = (.62 * len_).toFixed(2) + 'em'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = (u < .6 ? '700 ' : '400 ') + round(h * .86) + 'px ' + st.f;
  const put = (col, dx, al) => { x.globalAlpha = al; x.fillStyle = col; x.fillText(n, w / 2 + dx, h * .54) }, o = max(.6, h * .09) * v;
  if (v > .15 && !S.calm) { put('#ff3b4e', -o, .75 * v); put('#35d6ff', o, .75 * v) } put(st.c, 0, 1);
  /* torn: a few of its rows pushed aside, some gone */
  if (!S.calm) { const m = Math.round(3 * v); for (let i = 0; i < m; i++) { const y = Math.floor(Math.random() * h), t = max(1, Math.round(h * (.08 + .14 * Math.random()))), d = Math.round((Math.random() - .5) * w * .5 * v), im = x.getImageData(0, y, w, min(t, h - y)); x.clearRect(0, y, w, t); if (Math.random() > .25 * v) x.putImageData(im, d, y) } }
  c.style.opacity = (.72 + .28 * u).toFixed(2);
}
{ const f = hud; hud = dt => { fenced('rough count', roughTick); f(dt) } }
