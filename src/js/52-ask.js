/* ===== Asking a teammate for something, and teammates who help =====
   Walk up to someone who carries what you have not got, and under the place of their name it says "Hold E  Ask for the
   flashlight" (52v-at-person). A player gets a clear prompt (E to give, G to refuse, it lapses after a few seconds); an AI weighs it up:
   how much you need it, how much it needs it, how close the creature is. Nobody is ever forced.
   A yes passes the thing hand to hand (or drops it at your feet if your hands are full by then).
   Host-authoritative: the asker's E goes up as ordinary input; the answer is the target's input on the host.

   e.ask    on the person being asked: {by: asker id, sl: 'lt'|'tool', k: item kind, t: seconds, dec: AI thinking time}
   e.asking on the asker: id of the person asked
   events   'ask' {a: asker, b: asked, k}   'askr' {a: asker, b: asked, ok: 1|0, k} */

const ASK_WAIT = 6, ASK_R = 2.3;
const entById = id => G.ents.find(x => x.id === id);
const nameOf = e => e.name || (e.ap && e.ap.name) || 'Them';

/* what h carries that e has no equivalent of */
function askable(e, h) {
  if (h.lt && !e.lt && okL(e, 0) + okL(e, 1) > (e.tool && TWO[e.tool.k] ? 1 : 0)) return {sl: 'lt', k: h.lt.k};
  if (h.tool && !h.tool.o && !e.tool && !e.wt && h.tool.k != 'rock' && arms(e) > (TWO[h.tool.k] ? 1 : 0)) return {sl: 'tool', k: h.tool.k};
  return null;
}

/* the teammate in front of e that e could ask, or null */
function askFor(e) {
  if (e.mon || e.state != 'ok' || e.asking) return null;
  const f = dirOf(e.look);
  let best = null, bd = ASK_R;
  for (const h of hunters()) {
    if (h === e || !alive(h) || h.state != 'ok' || h.ask || h.away /* disconnected: nobody there to answer (94c-leave) */) continue;
    const v = sub(h.pos, e.pos), d = hypot(v[0], v[2]);
    if (d > bd || abs(v[1]) > 1.6 || (d > .7 && (v[0] * f[0] + v[2] * f[2]) / d < .35)) continue;
    const a = askable(e, h);
    if (a) { bd = d; best = {h, ...a} }
  }
  return best;
}

function askStart(e, h, sl) {
  if (!h || h.ask || h.away || !h[sl] || !alive(h)) return;
  h.ask = {by: e.id, sl, k: h[sl].k, t: 0, dec: h.ai ? .8 + random() * 1.1 : 0};
  e.asking = h.id;
  emit('ask', {a: e.id, b: h.id, k: h[sl].k});
}

/* asked or asking, and disconnected: it is dropped without an answer (nobody 'keeps the axe') */
function askDrop(e) {
  if (e.ask) { const r = entById(e.ask.by); if (r) r.asking = null; e.ask = null }
  if (e.asking != null) { const h = entById(e.asking); if (h && h.ask && h.ask.by == e.id) h.ask = null; e.asking = null }
}

function askEnd(h, ok) {
  const A = h.ask; if (!A) return;
  const r = entById(A.by);
  h.ask = null; if (r) r.asking = null;
  emit('askr', {a: A.by, b: h.id, ok: ok ? 1 : 0, k: A.k});
}

/* would this AI hand it over? */
function aiWillGive(h, r, sl) {
  const A = h.ai || {}, th = A.threat, age = th ? G.t - th.t : 99;
  const danger = th && age < 8 ? clamp(1 - dist(th.p, h.pos) / 30) : 0;
  const light = sl == 'lt';
  /* how much they need it, how much I do */
  const need = light ? (r.lt ? .2 : .9) : (r.tool ? .1 : .55);
  const mine = light ? (gogOn(h) ? .25 : hunters().some(o => o !== h && o !== r && alive(o) && o.lt && dist(o.pos, h.pos) < 8) ? .45 : .75)
                     : (h.tool && h.tool.ammo > 0 ? .8 : .5);
  const hurt = injuryOf(r) > injuryOf(h) + .25 ? .15 : 0;
  const p = clamp(.35 + .55 * need - .5 * mine + .3 * (A.loyal ?? .5) + hurt - .7 * danger, .03, .95);
  return r01() < p;
}

/* each step for someone being asked: wait for an answer (player) or make up its mind (AI) */
function askStep(h, I, dt) {
  const A = h.ask, r = entById(A.by);
  A.t += dt;
  if (!r || !alive(r) || !alive(h) || h.state != 'ok' || (r.state != 'ok' && r.state != 'crawl') || dist(r.pos, h.pos) > 4 || !h[A.sl] || h[A.sl].k != A.k) { askEnd(h, 0); return }
  if (h.ai) {
    if (A.t >= A.dec) { if (aiWillGive(h, r, A.sl)) askGive(h, r, A.sl); else askEnd(h, 0) }
    return;
  }
  /* a player answers: E gives, G refuses (and does not drop anything), or it lapses */
  if (I.use && !h.usedE) { h.usedE = 1; I.use = 0; askGive(h, r, A.sl); return }
  if (I.g) { I.g = 0; askEnd(h, 0); return }
  if (A.t > ASK_WAIT) askEnd(h, 0);
}

const chestOf = e => e.rig && e.rig.w && e.rig.w.che ? add(e.rig.w.che, [0, -.05, 0]) : add(e.pos, [0, 1.15, 0]);
const handOfSlot = (e, sl) => { const i = (e.hold || []).findIndex(q => q && q.r == (sl == 'lt' ? 'light' : 'tool')); return i < 0 ? handI(e) : i };

/* yes: both reach out, the thing changes hands half way */
function askGive(h, r, sl) {
  askEnd(h, 1);
  cancelAct(h); cancelAct(r); h.use = r.use = null;
  const mid = mix3(chestOf(h), chestOf(r), .5);
  h.act = {k: 'give', t: 0, len: .9, p: mid, w: handOfSlot(h, sl), sl, to: r.id};
  r.act = {k: 'recv', t: 0, len: .9, p: mid, w: sl == 'lt' ? (okL(r, 1 - handI(r)) ? 1 - handI(r) : handI(r)) : workI(r)};
  emit('snd', {n: 'cloth', p: h.pos, id: h.id});
}

/* half way through the giving: hand it across, or drop it at their feet if they cannot take it now */
function askHand(g, A) {
  const r = entById(A.to), it = g[A.sl];
  if (!it) return;
  const room = r && alive(r) && dist(r.pos, g.pos) < 3.2 && !r[A.sl] && !(A.sl == 'tool' && r.wt) && (A.sl == 'lt' ? okL(r, 0) || okL(r, 1) : arms(r) > 0);
  if (room) {
    g[A.sl] = null; delete it.o; r[A.sl] = it; settle(g); settle(r);
    if (A.sl == 'tool' && r.lt && (TWO[it.k] || arms(r) < 2)) ltAway(r);
    emit('snd', {n: 'pick', p: r.pos});
  } else {
    const d = r ? norm(sub(r.pos, g.pos)) : dirOf(g.yaw);
    dropItem(g, A.sl, [d[0] * 1.2, .8, d[2] * 1.2]);
  }
}

/* ---------- teammates that help ---------- */

/* AI teammates: hold still for someone asking or lighting a torch off theirs, go to someone who is down.
   Returns true when it has decided what to do this step. In danger they look after themselves first. */
function coopAI(e, A, I, H, td, face) {
  const safe = td > 16;
  /* being asked: stand and look at them while thinking it over */
  if (e.ask) { const r = entById(e.ask.by); if (r) { A.why = 'ask'; face(add(r.pos, [0, 1.5, 0]), .3); I.mx = I.mz = 0; return true } }
  if (!safe) return false;
  /* someone lighting their torch from mine: hold it still and close */
  if (e.lt && e.lt.k == 'torch' && e.lt.lit) {
    const o = H.find(o => o !== e && o.use && o.use.k == 'relight' && dist(o.pos, e.pos) < 3);
    /* (a few seconds is enough: someone who never gets it lit is not waited for all night) */
    if (!o) A.lws = 0; else if (!A.lws) A.lws = G.t;
    if (o && G.t - A.lws < 7) { A.why = 'light'; face(add(o.pos, [0, 1.4, 0]), .3); I.mx = I.mz = 0; I.stance = 0; return true }
  }
  /* a teammate on the ground: go and help them up */
  const dn = H.filter(o => o !== e && o.state == 'down' && o.lie != null && (!o.helpBy || o.helpBy == e.id) && dist(o.pos, e.pos) < 15)
    .sort((a, b) => dist(a.pos, e.pos) - dist(b.pos, e.pos))[0];
  if (dn) {
    const d = dist(dn.pos, e.pos);
    /* kneel beside them, an arm's length off (within reach: 42-body counts a helper up to 1.6 m), not on top of them */
    if (d > 1.4) { go(e, I, dn.pos, d > 6, 1.2); if (d < 3) dn.helpBy = e.id; return true }
    dn.helpBy = e.id; face(add(dn.pos, [0, .5, 0]), .3); I.mx = I.mz = 0; I.stance = 1;
    return true;
  }
  /* somebody dead here: who was it? (52t-tag-look) */
  return tagAI(e, A, I, td, face);
}

/* ---------- the small in-world hints (only for the local player) ---------- */
const ASKUI = {msg: null};
/* asked, and answered: a nod or a shake of the head and a murmur; what can be done stands at them (52v-at-person) */
function askFx(e) {
  const me = G.me; if (!me) return;
  if (e.type == 'askr') atAnswer(entById(e.b), e.ok ? 'yes' : 'no', e.a === me.id ? e.ok ? 'Here, take it.' : 'I need that.' : '');
  if (e.type == 'ask') atAnswer(entById(e.a), 'talk', e.b === me.id ? 'Can I have that?' : '');
  if (e.type == 'ask' && e.b === me.id) emit0snd(me);
}
const emit0snd = me => { if (typeof sfx == 'function') sfx('click', null, .5) };
/* keep the line on the screen, and clear of the names of who is talking at the left edge (96f): beside them if it fits
   there, else under them. at: the middle of its bottom edge */
function askPlace([x, y], [w, h]) {
  const E = 8, lo = E + w / 2, hi = innerWidth - E - w / 2, fit = v => lo > hi ? innerWidth / 2 : clamp(v, lo, hi);
  x = fit(x); y = max(y, h + E);
  const T = $('vT'), n = T ? T.childElementCount : 0; if (!n) return [x, y];
  /* (measured only when the list or the screen changed) */
  const key = T.textContent + innerWidth + 'x' + innerHeight;
  if (askPlace.k != key) { askPlace.k = key; askPlace.r = T.getBoundingClientRect() }
  const r = askPlace.r; if (!r.width || x - w / 2 > r.right + 10 || y < r.top - 4 || y - h > r.bottom + 4) return [x, y];
  const bx = r.right + 12 + w / 2;
  return bx <= hi ? [bx, y] : [x, r.bottom + 8 + h];
}
function askProject(p) {
  const v = sub(p, CAMV.pos), z = dot(v, CAMV.D);
  if (z < .3) return null;
  const x = dot(v, CAMV.rt) / (z * CAMV.hx), y = dot(v, CAMV.up) / (z * CAMV.hy);
  if (abs(x) > 1.1 || abs(y) > 1.1) return null;
  return [(x * .5 + .5) * innerWidth, (.5 - y * .5) * innerHeight];
}
