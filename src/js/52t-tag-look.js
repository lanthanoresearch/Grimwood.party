/* ===== Who was it? Looking at the tag of the dead (docs/work/names.md, owner msg 168) =====
   Nothing says who died. Close to a body, hold Use: a hand lifts the steel tag from its neck into the light and the name
   on it can be read (14t-tags draws it). Then one press tells the others: "I found Sam." Whoever is near hears it, the
   phone carries it to the rest; until somebody looks, nobody knows. AI people do the same when they come upon someone.
   Runs on the host, like every use of the hands. Events: 'tag' {a: who looked, b: the dead}, 'found' {a, b}.
     e.fnd   on whoever looked: {id, t: when, told}
     h.tagK  on the dead (host): the ids of those who know who it is */
const TAG_T = 1.1, TAG_TELL = 25, TAG_HEAR = 20;
/* the body in front of e whose tag it could look at, or null. A thing on the ground that is looked at more directly comes first */
const tagBodyPos = h => h.rig && h.rig.w && h.rig.w.che ? h.rig.w.che : h.pos;
const tagHas = h => !h.mon && h.state == 'dead' && !h.out && !h.gib && !(h.rig && !h.rig.w);
function tagFor(e, it) {
  if (e.mon || arms(e) < 1 || e.ai && e.ai.tagG == null) return null;
  const eye = [e.pos[0], e.pos[1] + (e.state == 'crawl' || e.prone ? .35 : e.crouch ? 1.05 : 1.6), e.pos[2]], q = clamp(e.pitch || 0, -1.4, 1.2), D = [sin(e.look) * cos(q), sin(q), cos(e.look) * cos(q)];
  /* how far off the middle of the view something is */
  const off = p => { const v = sub(p, eye); return 1 - dot(v, D) / (len(v) || 1) };
  let b = null, bo = 9;
  for (const h of hunters()) {
    if (h === e || !tagHas(h) || e.ai && e.ai.tagG != h.id) continue;
    /* however they lie (owner message 248): the nearest part of them counts, up in a branch or down a ditch too, and it need
       not be looked at closely. A tag that lies by itself (52w) comes up as soon as one looks about near it */
    const p = tagPos(h), W = !h.tagAt && h.rig && h.rig.w, d = W && W.pel ? min(dist2(p, e.pos), dist2(W.pel, e.pos), dist2(W.hea || p, e.pos)) : dist2(p, e.pos);
    if (d > (h.tagAt ? 2.3 : 2.4) * reachOf(e) || abs(p[1] - e.pos[1]) > 2.4) continue;
    /* (one whose name is known already waits behind one that is not) */
    const o = (W && W.pel ? min(off(p), off(W.pel)) : off(p)) * (d < .7 ? .5 : 1) + (h.tagK && h.tagK[e.id] ? .3 : 0); if (o > .95 || o > bo || wallCut(eye, add(p, [0, .15, 0]))) continue; b = h; bo = o;
  }
  if (!b || it && !e.ai && off(it.p) < bo - .002) return null;
  return {a: 'tag', b, t: TAG_T, p: tagPos(b), s: 'Hold to look at the tag'};
}
/* they have just read a name: one press tells it. now: still at the body, it comes before anything else there */
function tagTellFor(e, now) {
  const f = e.fnd; if (!f || f.told || e.ai || G.t - f.t > (now ? 7 : TAG_TELL) || G.t < f.t - 1) return null;
  const b = entById(f.id); if (!b || b.state != 'dead') return null;
  if (now && dist2(tagPos(b), e.pos) > 3.2) return null;
  return {a: 'tell', b, t: 0, s: 'Tell the others who it is'};
}
/* host: the name has been read */
function tagRead(e, b) { if (!b) return; e.fnd = {id: b.id, t: G.t, told: 0}; (b.tagK = b.tagK || {})[e.id] = 1; emit('tag', {a: e.id, b: b.id}); emit('snd', {n: 'cloth', p: tagPos(b)}) }
/* host: and said. Everyone alive knows now, or will have it on their phone */
function tagTell(e) {
  const f = e.fnd, b = f && entById(f.id); if (!b || f.told) return; f.told = 1;
  b.tagK = b.tagK || {}; for (const h of hunters()) if (alive(h)) b.tagK[h.id] = 1;
  emit('found', {a: e.id, b: b.id});
}
/* on every page */
function tagFx(ev) {
  const me = G.me, a = entById(ev.a), b = entById(ev.b); if (!a || !b) return;
  if (ev.type == 'tag') {
    if (!G.host) a.fnd = {id: b.id, t: G.t, told: 0};
    if (a === me && tagName(b)) { tagSaid(tagName(b)); TAG.till = performance.now() / 1000 + 3.2 }
    return;
  }
  if (a.fnd) a.fnd.told = 1;
  /* never to a monster, nor to the dead (they know what they saw) */
  if (!me || me.mon || !alive(me)) return;
  const line = 'I found ' + (tagName(b) || 'somebody') + '.', near = a === me || dist(a.pos, me.pos) < TAG_HEAR;
  if (near && a !== me) atAnswer(a, 'talk');
  if (near && a !== me) ASKUI.msg = {id: a.id, line, until: T0 + 4};
  /* the phone, for those out of earshot (and your own line in it): where chat is allowed at all (96b) */
  if (typeof chatGame == 'function' && chatGame() && ageState() == 'a' && vcs('chat') && !chatMon() && !chatDead() && (a === me || !near)) {
    const id = a === me ? Net.id : a.own || 'ai' + a.id; if (a !== me && a.own && pplGet(a.own, 'mc')) return;
    chatAdd({me: a === me ? 1 : 0, id, name: cleanName(a.name) || 'Someone', x: line, k: 'all', st: 'ok'});
  }
}
/* for a screen reader: what the tag says (the picture shows it to everyone else) */
function tagSaid(n) { let d = $('tagsay'); if (!d) { d = el('div'); d.id = 'tagsay'; d.setAttribute('aria-live', 'polite'); d.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; document.body.append(d) } d.textContent = 'The tag says ' + n }

/* each frame, for the one who plays: the tag comes up while they hold Use, and stays a moment to be read (longer while they
   keep holding); a step away and it slips back */
function tagLookTick() {
  const me = G.me, l = TAG.look; if (!me || G.phase != 'play') { if (l) TAG.look = null; return }
  const now = performance.now() / 1000;
  if (alive(me) && me.use && me.use.k == 'tag') {
    if (me.use.t > .28) { const b = entById(me.use.b); if (b) { tagLookAt(b, me); TAG.till = now + .25 } }
  } else if (l && !l.t1) {
    const b = entById(l.id), away = !b || b.state != 'dead' || !alive(me) || dist2(tagPos(b), me.pos) > 3.2 || me.state != 'ok' && me.state != 'crawl';
    if (IN.d.act && !away && TAG.till > now - .1) TAG.till = max(TAG.till, now + .1);
    if (away || now > (TAG.till || 0)) tagLookAt(null);
  }
}

/* ---------- AI people who come upon somebody ----------
   In a quiet moment they go to a body they do not know yet, kneel by it, look at the tag and tell the others. One goes, not
   all; someone frightened, or in a hurry after a player, leaves it. Returns true when that is what it does this step */
function tagAI(e, A, I, td, face) {
  if (A.tagS != null && G.t < A.tagS) { A.why = 'tag'; I.mx = I.mz = 0; I.stance = 1; return true }   // a breath, after reading it
  if (e.fnd && !e.fnd.told) { tagTell(e); return false }
  if (A.tagG != null) {
    const b = entById(A.tagG), d = b ? dist2(tagPos(b), e.pos) : 99, stop = () => { A.tagG = null; if (b && b.tagW == e.id) b.tagW = null };
    if (!b || !tagHas(b) || td < 26 || G.t - A.tagT > 26 || arms(e) < 1) { if (b) (A.tagN = A.tagN || {})[b.id] = 1; stop(); return false }
    if (b.tagK && b.tagK[e.id]) { stop(); A.tagS = G.t + 1.6; return true }
    A.why = 'tag';
    if (d > 1.25) { go(e, I, tagPos(b), 0, 1); return true }
    face(tagPos(b), .3); I.mx = I.mz = 0; I.stance = 1; I.use = !e.usedE || e.use ? 1 : 0; return true;
  }
  if (G.t < (A.tagC || 0)) return false; A.tagC = G.t + 1 + r01();
  if (td < 40 || e.state != 'ok' || arms(e) < 1 || bleeding(e) || e.fw && dist(e.pos, (entById(e.fw) || e).pos) > 12 || e.lt && e.lt.k == 'torch' && e.lt.lit && e.lt.fuel < 12) return false;
  for (const h of hunters()) {
    if (!tagHas(h) || h.tagK && h.tagK[e.id] || A.tagN && A.tagN[h.id] || h.tagW != null && h.tagW != e.id && alive(entById(h.tagW) || h) || G.t - (h.deadAt || 0) < 6) continue;
    const p = tagPos(h), d = dist2(p, e.pos); if (d > 13 || abs(p[1] - e.pos[1]) > 2.5 || waterAt(p[0], p[2]) != null && waterAt(p[0], p[2]) > p[1]) continue;
    A.tagG = h.id; A.tagT = G.t; h.tagW = e.id; return false;
  }
  return false;
}
