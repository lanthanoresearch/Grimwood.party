/* ===== Who stands how in the lobby's ring (docs/work/lobby-ring.md) =====
   Your pose is yours: the Pose button in your bar goes to the next one, held (or its arrow) it shows them all. It is remembered
   (store 'pose'), travels as a small number (`po`: 94-play-flow join and lob; at once: the message 'pose'), and everybody's page
   checks it (poseN, 11e-poses). A page from before knows nothing of it and shows people as they stood.
   Normal is the stand of the main screen, and nobody who chose it is ever put into anything else: no wave, no cheer, no partner.
   Whoever has not chosen (0: Surprise me) stands in one that fits what they hold and their neighbours do not have, another one now and then; the
   more people, the more they do together. Every page works this out from the same lobby, so everybody sees the same party. */

const P_NORMAL = POSES.findIndex(D => D && D.plain);
const LOBPO = new Map();                       // what somebody said themselves, till the host's list has it: id -> {v, t}
const lobPo = () => poseN(store.get('pose', 0));
const lobKit = p => START_KIT[(wornAp(cleanAp(p.ap || AP0 || {})).st | 0)] || 'none';
/* the ones to choose from with this in the hands, in the order of the list; a pose for two only when somebody else is here */
const lobPoseList = k => [P_NORMAL, ...POSES.map((_, i) => i).filter(i => i && i != P_NORMAL && poseFits(k, i) && (!POSES[i].pair || LB.players.length > 1))];
const lobPoseName = v => POSES[v] ? POSES[v].name : 'Surprise me';
function lobPoseSet(v) {
  v = poseN(v); store.set('pose', v); const me = LB.players.find(p => p.id == Net.id); if (me) me.po = v || undefined;
  /* said at once, but not more than a few times a second however quickly somebody taps */
  const say = () => { LOB_SC.poT = 0; LOB_SC.poAt = performance.now(); if (LB.code && !LB.solo && Net.room == LB.code) Net.send('pose', {po: lobPo()}) };
  if (!LOB_SC.poT) { const w = 350 - (performance.now() - (LOB_SC.poAt || -1e9)); if (w <= 0) say(); else LOB_SC.poT = setTimeout(say, w) }
  lobPoseUI(); if (LOB_SC.on) lobSceneSync();
}
/* (one that does not go with what you carry now is kept for later: the button names how you really stand) */
const lobPoseNow = () => { const p = LOB_SC.roster && LOB_SC.roster.find(p => p.me), v = lobPo(); return !v || lobPoseList(lobKit(p || {ap: ME.ap})).includes(v) ? v : p && p.pose || P_NORMAL };
/* the next one; the first after Surprise me, so the first tap of whoever never chose, is Normal */
function lobPoseNext(d = 1) { const me = LB.players.find(p => p.id == Net.id), L = [...lobPoseList(lobKit(me || {ap: ME.ap})), 0], i = L.indexOf(lobPoseNow()); lobPoseSet(L[(i + d + L.length) % L.length]) }
/* a host page from before Normal passes it on as no choice: whoever is new to its list hears it from us */
function lobPoseTell(P) {
  const ids = P.map(p => p && p.id).join(), me = P.find(p => p && p.id == Net.id); if (!me || lobPo() != P_NORMAL || poseN(me.po) == P_NORMAL || LOB_SC.told == ids) return;
  LOB_SC.told = ids; Net.send('pose', {po: P_NORMAL});
}
/* somebody said how they stand (70-net) */
Net.on.pose = m => {
  const p = LB.players.find(p => p.id == m.from); if (!p) return;
  const v = poseN(m.po); LOBPO.set(p.id, {v, t: performance.now()}); if (LOBPO.size > 40) LOBPO.delete(LOBPO.keys().next().value);
  p.po = v || undefined; if (LOB_SC.on) lobSceneSync();
};
/* what the host's list says of it; for a moment after somebody said it themselves, and with a host page that knows no poses, that counts
   (or what was known of them before such a page took the game over) */
function lobPoOf(p) {
  const s = LOBPO.get(String(p.id)); if ('po' in p) return s && (performance.now() - s.t < 4000 || s.v == P_NORMAL && !poseN(p.po)) ? s.v : poseN(p.po);   // (a host page from before Normal knows it only as no choice)
  if (s) return s.v; const q = LB.players.find(q => q.id == p.id); return q ? poseN(q.po) : 0;
}

/* ---------- everybody's pose ---------- */
const LOB_CALM = {torch: ['high', 'easy', 'wave', 'watch', 'kneel', 'sit', 'thumb'], flash: ['high', 'easy', 'look', 'thumb', 'sit', 'watch'],
  long: ['shoulder', 'lean', 'easy', 'kneel', 'high'], arm: ['shoulder', 'easy', 'kneel', 'high', 'wave'], small: ['easy', 'cross', 'kneel', 'belt', 'thumb'], none: ['cross', 'belt', 'warm', 'easy', 'hero', 'sit', 'stretch', 'wave', 'watch', 'thumb', 'kneel']};
const LOB_WILD = ['monster', 'dance', 'flex', 'salute', 'look', 'stretch', 'cheer', 'point'];
const poseOfK = {}; POSES.forEach((D, i) => { if (D) poseOfK[D.k] = i });
const LOB_EP = 26;                              // seconds: about how long somebody who chose nothing stays in one pose
function lobEpoch(h) { return Math.floor((LOB_SC.ep ?? Date.now() / 1000) / LOB_EP + h) }
/* the pose of each: P in the order of the lobby -> P[i].pose, .mate (their partner in P), .side (which way round the partner stands) */
function lobAssign(P) {
  const n = P.length, id = P.map(p => { let h = 7; for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }), H = (i, k) => hsh(id[i] % 9973, k, 31), K = P.map(lobKit), used = {};
  const nb = i => n > 1 ? [...new Set([(i + 1) % n, (i + n - 1) % n])].filter(j => j != i) : [], put = (i, v) => { P[i].pose = v; used[v] = (used[v] || 0) + 1 };
  P.forEach((p, i) => { p.pose = 0; p.mate = null; const v = poseN(p.po); if (v && !POSES[v].pair && poseFits(K[i], v)) put(i, v); else p.want = v && POSES[v].pair ? v : 0 });
  const pair = (i, j, v) => { put(i, v); put(j, v); P[i].mate = P[j]; P[j].mate = P[i] };
  /* who asked for a pose for two takes the neighbour who has not chosen, or who asked for one too */
  P.forEach((p, i) => { if (p.want && !p.pose) { const j = nb(i).find(j => !P[j].pose && P[j].want == p.want) ?? nb(i).find(j => !P[j].pose); if (j != null) pair(i, j, p.want); else put(i, poseOfK[p.want == poseOfK.back ? 'cross' : 'thumb']) } });
  /* and in a bigger party some do so by themselves */
  let two = n < 4 ? 0 : Math.round(n / 5); for (let q = 0; q < n && two; q++) {
    const i = (q * 5 + 1) % n, j = (i + 1) % n; if (P[i].pose || P[j].pose || i == j) continue;
    if (LONGT[K[i]] || LONGT[K[j]] || nb(i).some(a => a != j && P[a].mate) || nb(j).some(a => a != i && P[a].mate)) continue;
    pair(i, j, poseOfK[two % 2 ? 'mates' : 'back']); two--;
  }
  /* (crossed arms cut through what hangs loose over them, a poncho or a cloak: only for who asks for them) */
  const loose = p => { const o = wornAp(cleanAp(p.ap || AP0 || {})).ol | 0; return o == 1 || o == 6 };
  const wild = Math.floor(n / 3); let w = 0; P.forEach((p, i) => {
    if (p.pose) return; const lo = p.loose ?? (p.loose = loose(p)), k = K[i], e = lobEpoch(H(i, 1)), kind = k == 'torch' ? 'torch' : k == 'flashlight' ? 'flash' : k == 'shotgun' || k == 'fork' || k == 'spear' || k == 'axe' ? 'long' : SHOULDERED[k] ? 'arm' : k == 'none' || k == 'decoy' ? 'none' : 'small';
    const by = nb(i).map(j => P[j].pose), pool = [...LOB_CALM[kind], ...(n > 3 && w < wild && H(i, e) < .5 ? LOB_WILD : [])].map(k => poseOfK[k]).filter(v => poseFits(k, v) && !(lo && POSES[v].k == 'cross'));
    let b = 1, s = 1e9; pool.forEach((v, q) => { const c = H(i, e * 13 + v) * 2 + (used[v] || 0) * 3 + (by.includes(v) ? 90 : 0) + (v == 5 && (n < 3 || used[5] > 0) ? 50 : 0) + (q < LOB_CALM[kind].length ? .3 : 0); if (c < s) { s = c; b = v } });
    if (POSES[b] && LOB_WILD.includes(POSES[b].k)) w++; put(i, b);
  });
}
/* called with every change of the lobby: who stands how, and who has moved closer to whom */
function lobGroups() {
  const R = LOB_SC.roster; if (!R || !R.length) return; const n = R.length;
  const P = [...R].sort((a, b) => a.li - b.li); lobAssign(P); LOB_SC.epN = R.map(p => lobEpoch(0)).join();
  /* the ring is turned a little so that nobody is hidden from the front; as it was while that is good enough (nobody steps aside for nothing) */
  let L = null, best = -9; const now = LOB_PLC.n == n && LOB_SC.L ? LOB_PLC.off : null, st = TAU / n;
  for (const off of n < 3 ? [0] : [now ?? 0, ...[0, .06, -.06, .12, -.12, .18, -.18, .24, -.24, .3, -.3].map(k => k * st).filter(o => abs(o - st / 2) < 1.05)]) { const T = lobTogether(R, lobPlaces(n, off)), s = lobFree(T, n) - (off === now ? 0 : .012) - abs(off) / st * .01; if (s > best) { best = s; L = T; L.off = off } if (off === now && s > -.02) break }
  lobPlaces(n, L.off);
  /* somebody low behind somebody else, if they did not choose it, stands up instead */
  R.forEach((p, i) => { if (L[i].low && L[i].hid < -.02 && poseN(p.po) != p.pose) { const by = [R[(i + 1) % n].pose, R[(i + n - 1) % n].pose]; p.pose = ['easy', 'thumb', 'look'].map(k => poseOfK[k]).find(v => !by.includes(v) && poseFits(lobKit(p), v)) || 1; L[i].low = 0 } });
  LOB_SC.L = L; LOB_SC.ringOf = P;
}
/* the places with those who do something together moved to each other, and who faces where */
function lobTogether(R, at) {
  const L = at.map(q => ({...q, ox: 0, oz: 0, face: null, sd: null}));
  R.forEach((p, i) => { const D = POSES[p.pose], q = L[i]; q.low = D && (D.seat || D.k == 'kneel') ? 1 : 0;
    if (D && D.turn == 'fire') q.face = q.yaw + clamp(wrapA(atan2(-q.x, -q.z) - q.yaw), -1.05, 1.05);
    const m = p.mate, j = m ? R.indexOf(m) : -1; if (j < 0) return;
    /* two together: side by side as the camera sees them, half way between their places */
    const o = L[j], fy = atan2(sin(q.yaw) + sin(o.yaw), cos(q.yaw) + cos(o.yaw)), ax = [cos(fy), -sin(fy)], s = (o.x - q.x) * ax[0] + (o.z - q.z) * ax[1] || (i < j ? 1 : -1), g = s > 0 ? 1 : -1, back = D.k == 'back', w = back ? .20 : .27;
    /* in a small ring the middle between them can be right before the fire: they stand beside it, on the side with more room */
    let mx = (q.x + o.x) / 2; if (R.length < 6 && q.z + o.z > 0 && abs(mx) < 1.12) { const free = s => Math.min(9, ...L.filter(c => c !== q && c !== o && c.z > -1).map(c => abs(c.x - s * 1.12))); mx = (free(-1) >= free(1) - .05 ? -1 : 1) * 1.12 }
    q.sd = g > 0 ? 0 : 1; q.ox = mx - g * ax[0] * w - q.x; q.oz = (q.z + o.z) / 2 - g * ax[1] * w - q.z; q.face = back ? fy - g * 1.12 : fy;
  });
  return L;
}
/* where the walk (94j lobStep) takes somebody, once the poses are known */
const lobTarget = (i, n) => LOB_SC.L && LOB_SC.L.length == n ? LOB_SC.L[i] : lobPlaces(n)[i];

/* ---------- a person's own moments ----------
   Which pose they are in now (a wave when they arrive, a cheer when the lobby is full or the night begins), what they put
   away or take up for it, where they look. */
/* where a torch is stuck in the ground or a stone laid: beside them, behind two who stand together */
function lobDown(h) {
  const m = h._p && h._p.mate, y = m ? menuR.yaw : h.yaw, lf = [cos(y), 0, -sin(y)], fw = [sin(y), 0, cos(y)]; let g = lobKitHand(h) ? -1 : 1; if (m && cos(h.yaw - y) < 0) g = -g;
  const p = madd(madd(h.pos, lf, g * (m ? .42 : .50)), fw, m ? -.42 : -.04); p[1] = terrainH(p[0], p[2]); return p;
}
function lobKitHand(h) { return h.kit0 && h.kit0.lt ? 0 : 1 }
function lobTake(h, id, now) {
  const K = h.kit0 || (h.kit0 = {lt: h.lt, tool: h.tool}), was = [h.lt, h.tool]; h.psx.id0 = id;
  if (now || !h.rig.w || !h.rig.w.pel) { poseHold(h, id); h.psx.id = id; return }
  /* what the pose wants in the hands, tried and put back: only then a hand goes to the belt, the back or the ground */
  const st = h.psx.stuck, hl = h.hold; poseHold(h, id); const same = !!h.lt == !!was[0] && !!h.tool == !!was[1], n2 = h.psx.stuck;
  if (same || !K.lt && !K.tool) { h.psx.id = id; return }
  h.lt = was[0]; h.tool = was[1]; h.psx.stuck = st; h.hold = hl; h.wt = h.tool || !K.tool ? null : K.tool; h.psx.id = 0;
  const g = K.lt && K.lt.k == 'torch' || (n2 || st) == 'rock', w = lobKitHand(h), sg = w ? -1 : 1, lf = [cos(h.yaw), 0, -sin(h.yaw)];
  if (g) { const p = lobDown(h); h.useP = [p[0], terrainH(p[0], p[2]) + .30, p[2]]; h.act = {k: 'take', w, t: 0, len: 1.05, y: .2} }
  else { const back = K.tool && (LONGT[K.tool.k] || K.tool.k == 'stick'); h.act = {k: 'swap', w, t: 0, len: .8, sl: back ? 'back' : 'belt', y: 1} }
  h._act = id;
}
function lobMind(h, w, dt) {
  const p = h._p, x = h.psx || (h.psx = {id: 0, r: hsh(h.id, 3, 77)}), q = LOB_SC.L && LOB_SC.L[h._i];
  if (w.out || !p) { if (x.id || x.id0) { h.act = null; h.useP = null; h._act = null; h.seat = null; lobTake(h, 0, true) } h.look = h.yaw; return }
  if (w.new == null) w.new = w.come ? 1 : 0;
  if (w.new == 1 && w.at) { w.new = 2; w.hi = T0 + 4.2; LOB_SC.news = {h, t: T0} }
  /* now: their own, a wave on arriving, or everybody's cheer */
  let id = p.pose || 1; x.m = null; x.sd = null; x.go = 1; const kit = lobKit(p), busy = LOB_SC.cheer > T0;
  if (busy && !S.calm && id != P_NORMAL) { id = poseOfK.cheer; x.go = smooth(LOB_SC.cheer, LOB_SC.cheer - .8, T0) }
  else if (w.hi > T0 && !(p.po > 0) && !TWO[kit]) id = poseOfK.wave;
  else if (p.mate && q) { const m = lobScenePlayerEnt(p.mate); if (m && m._w && !m._w.come) { x.m = m; x.sd = q.sd; x.go = 1 } else id = poseOfK[id == poseOfK.back ? 'cross' : 'easy'] }
  if (h._act != null) { const A = h.act; if (A) { A.t += dt; if (A.t > A.len * .5 && !A.mid) { A.mid = 1; const ps = x.stuck; poseHold(h, h._act); if (ps && x.stuck != ps) x.fade = null } if (A.t >= A.len) { h.act = null; h.useP = null } } if (!h.act) { x.id = h._act; h._act = null } }
  else if (!w.at && (w.v > .3 || w.far > .5)) { if (x.id) x.id = 0 }                      // (on the way: arms at the sides, what they set down is taken along when they stop)
  else if (x.id0 !== id || !x.id) lobTake(h, id, w.set || S.calm);
  if (w.at || w.v < .3) w.set = 0;
  x.key = id + '|' + (x.sd ?? '');
  const sit = x.id && POSES[x.id].seat && w.at; h.seat = sit ? [h.pos[0], terrainH(h.pos[0], h.pos[2]) + .415, h.pos[2], h.yaw] : null; if (sit) h.seat.bk = .42;
  x.log = damp(x.log || 0, sit ? 1 : 0, sit ? 7 : 5, dt); x.pl = damp(x.pl || 0, x.stuck ? 1 : 0, 12, dt); if (x.stuck) x.was = x.stuck;
  /* eyes: whoever just came; else now and then a neighbour, the fire, mostly out to you */
  let to = null; const N = LOB_SC.news, D = POSES[x.id];
  if (N && T0 - N.t < 3.4 && N.h !== h && G.ents.includes(N.h)) to = N.h.rig.w && N.h.rig.w.hea; else for (const a of G.ents) if (a._w && a._w.come && a !== h && a._w.k * LOB_SC.R < LOB_SC.R + 5) to = a.rig.w && a.rig.w.hea;
  if ((w.lt = (w.lt || 0) - dt) < 0) { w.lt = 2.5 + random() * 4.5; const r = random(), nb = LOB_SC.roster.length > 1 ? lobScenePlayerEnt(LOB_SC.roster[(h._i + (random() < .5 ? 1 : LOB_SC.roster.length - 1)) % LOB_SC.roster.length]) : null; w.see = r < .30 && nb && nb !== h ? nb : r < .42 ? 'fire' : null }
  if (!to && w.see && !p.mate) to = w.see == 'fire' ? add(lobAt(0, 0), [0, .7, 0]) : w.see.rig && w.see.rig.w && w.see.rig.w.hea;
  if (!to || D && D.gaze) to = D && D.gaze ? null : add(lobAt(0, LOB_SC.R * 2.4 + 2), [0, 1.9, 0]);
  const hd = h.rig.w && h.rig.w.hea; let ly = h.yaw, lp = 0;
  if (to && hd && w.v < .6) { const v = sub(to, hd); ly = h.yaw + clamp(wrapA(atan2(v[0], v[2]) - h.yaw), -1.05, 1.05); lp = clamp(atan2(v[1], hypot(v[0], v[2])), -.35, .35) }
  h.look = w.first ? ly : h.yaw + damp(wrapA((h.look ?? h.yaw) - h.yaw), wrapA(ly - h.yaw), 3.2, dt); h.pitch = damp(h.pitch || 0, lp, 3.2, dt);
}
/* once a frame: a full lobby and the start of the night are cheered, once; and who chose nothing changes now and then */
function lobParty(dt) {
  const R = LOB_SC.roster; if (!R) return; const n = R.length, full = n > 1 && n >= (LB.host ? ROOM() : clamp(+(LB.cfg && LB.cfg.ppl) || GAME_MAX, 1, GAME_MAX));
  const all = !LOB_SC.gone.length && R.every(p => { const h = lobScenePlayerEnt(p); return h && h._w && !h._w.come });
  if (full && all && !LOB_SC.full) { LOB_SC.full = 1; if (LOB_SC.ready) LOB_SC.cheer = T0 + 3.6 } else if (!full) LOB_SC.full = 0;
  if (LB.cd && !LOB_SC.cd) { LOB_SC.cd = 1; LOB_SC.cheer = T0 + 3.2 } else if (!LB.cd) LOB_SC.cd = 0;
  LOB_SC.ready = 1; if ((LOB_SC.epT = (LOB_SC.epT || 0) - dt) < 0) { LOB_SC.epT = 1.5; const k = LOB_SC.ringOf ? LOB_SC.ringOf.map(p => p.pose).join() : ''; lobGroups(); if (k && k != LOB_SC.ringOf.map(p => p.pose).join()) lobPoseUI() }
}
/* the logs people sit on, and what they stuck in the ground or laid beside them (from lobDraw, 94j) */
function lobThings(cam, LC, dt, props, flame) {
  for (const h of G.ents) { const x = h.psx; if (!x || !h._w) continue; const fw = [sin(h.yaw), 0, cos(h.yaw)], lf = [fw[2], 0, -fw[0]];
    if (x.log > .02) { const p = madd(h.pos, fw, -.40), k = x.log, g = terrainH(p[0], p[2]); props.push({m: 'lobSeat', p: [p[0], g - .42 * (1 - k), p[2]], q: qY(h.yaw + .06), s: [1, 1, 1], ts: 1}) }
    if (x.pl > .02 && x.was) { const t = x.was == 'torch', p = lobDown(h);
      if (!t) { if (x.stuck) props.push({m: 'rock1', p: add(p, [0, .04, 0]), q: [0, 0, 0, 1], s: [.066, .054, .062], ts: 1}); continue }
      if (!x.stuck) continue; const g = norm([lf[0] * .10, 1, lf[2] * .10]), b = madd(p, g, .22); props.push({m: 'torch', p: b, q: m3q(basis(g, fw)), ts: 0});
      const f = madd(b, g, .47), F = flick(h.id); LC.push({p: add(f, [0, .1, 0]), c: [13 * F, 6.2 * F, 2.2 * F], r: 20, i: h.id, tor: 1}); flame(f, .21, h.id);
    }
  }
}

/* ---------- the Pose button and its list ---------- */
const lobPoseOpen = () => !$('poseBox').hidden;
function lobPoseBox(on) {
  const B = $('poseBox'); if (on == !B.hidden) return; B.hidden = !on; $('bPoseAll').setAttribute('aria-expanded', !!on); lobPoseUI();
  if (on) { const a = B.querySelector('[aria-pressed=true]') || B.firstChild; if (a) { a.scrollIntoView({block: 'nearest', inline: 'center'}); if (DEV != 'touch') a.focus({preventScroll: true}) } } else if (DEV != 'touch' && B.contains(document.activeElement)) $('bPoseAll').focus({preventScroll: true});
}
function lobPoseUI() {
  const b = $('bPose'); if (!b || $('poseRow').hidden) return; const me = LB.players.find(p => p.id == Net.id), k = lobKit(me || {ap: ME.ap}), now = lobPoseNow(), name = lobPoseName(now);
  $('poseN').textContent = name; b.setAttribute('aria-label', 'Pose: ' + name + '. Next pose.');
  const B = $('poseBox'); if (B.hidden) return; const L = lobPoseList(k); L.splice(1, 0, 0); const sig = L.join() + '|' + now; if (B.dataset.sig == sig) return; const had = B.contains(document.activeElement) ? document.activeElement.dataset.v : null;
  if (B.dataset.l != L.join()) { B.textContent = ''; for (const i of L) { const c = el('button', 'poseb', lobPoseName(i)); c.type = 'button'; c.dataset.v = i; B.append(c) } B.dataset.l = L.join(); if (had) B.querySelector(`[data-v="${had}"]`)?.focus({preventScroll: true}) }
  B.dataset.sig = sig; for (const c of B.children) c.setAttribute('aria-pressed', c.dataset.v == now);
}
(function lobPoseBind() {
  const b = $('bPose'), B = $('poseBox'); if (!b) return; let t = 0, held = 0;
  const off = () => { clearTimeout(t); t = 0 };
  b.addEventListener('pointerdown', () => { held = 0; off(); t = setTimeout(() => { held = 1; lobPoseBox(true) }, 430) });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, off);
  b.addEventListener('contextmenu', e => { e.preventDefault(); off(); held = 1; lobPoseBox(true); setTimeout(() => held = 0, 400) });
  b.onclick = () => { off(); if (held) { held = 0; return } lobPoseNext(1) };
  $('bPoseAll').onclick = () => lobPoseBox(!lobPoseOpen());
  B.addEventListener('click', e => { const c = e.target.closest('.poseb'); if (c) lobPoseSet(+c.dataset.v) });
})();

/* ---------- who is who ----------
   A name over the head of whoever it fits: never over another name nor over anybody's face; at the feet if there is no room above.
   First whoever talks, just came or is pointed at, then those nearest to you. A tap on a person is a tap on their row. */
const LOBN = {el: new Map(), sig: '', at: []};
function lobNameEls() {
  const B = $('lobNames'), R = LOB_SC.roster || [], c = LB.host ? SET : LB.cfg || SET, wish = (LB.host ? SET.who : c.who || 'rand') == 'rand' && setMon(c) > 0;
  const boss = LB.players[0] && LB.players[0].id, sig = JSON.stringify(R.map(p => [p.id, p.name, p.role, p.id == boss, monWill(p)])) + wish; if (sig == LOBN.sig) return; LOBN.sig = sig;
  const was = LOBN.el; LOBN.el = new Map(); B.textContent = '';
  for (const p of R) { const o = was.get(p.id) || {on: 0, pos: 0}, e = el('span', 'wn' + (p.me ? ' me' : '')); e.append(el('span', 'wnt', p.me ? 'You' : p.name)); if (p.id == boss && R.length > 1) e.append(lobHost());
    const m = monWill(p); if (m || wish && p.role == 'm') e.append(lobMark('m', m ? 'Monster' : 'Wants to be the monster', m ? 'pm' : 'pw')); o.e = e; o.w = 0; o.cls = ''; B.append(e); LOBN.el.set(p.id, o) }
}
/* a point of the world in the window: [x, y, how far] */
function lobPx(p) { const I = MENU.camInfo, v = sub(p, I.cam), z = dot(v, I.D), R = norm(cross(I.D, [0, 1, 0])), U = cross(R, I.D); return z < .2 ? null : [(dot(v, R) / z / I.hx + 1) / 2 * innerWidth, (1 - dot(v, U) / z / I.hy) / 2 * innerHeight, z] }
function lobNames(dt) {
  const R = LOB_SC.roster, B = $('lobNames'), st = LOB_SC.st; if (!R || !B || !MENU.camInfo || !st) return; lobNameEls();
  const L = []; for (const p of R) { const h = lobScenePlayerEnt(p), o = LOBN.el.get(p.id); if (!h || !o || !h.rig.w || !h.rig.w.hea) { if (o) o.e.classList.remove('on'); continue }
    const a = lobPx(add(h.rig.w.hea, [0, .10, 0])), b = lobPx([h.rig.w.hea[0], h.pos[1], h.rig.w.hea[2]]); if (!a || !b) continue; const u = innerHeight / (2 * MENU.camInfo.hy * a[2]), P = VC.peers.get(p.id), talk = p.me ? VC.talk : !!(P && P.talk);
    if (!o.w) { o.w = o.e.offsetWidth; o.h = o.e.offsetHeight }
    /* hands held up over the head carry the name up with them */
    let up = 0; for (const s of ['haL', 'haR']) { const q = h.rig.w[s]; if (!q || q[1] < h.rig.w.hea[1] + .12) continue; const c = lobPx(add(q, [0, .10, 0])); if (c && abs(c[0] - a[0]) < o.w / 2 + u * .07) up = max(up, a[1] - u * .19 - c[1]) }
    o.up = o.on && o.up != null ? damp(o.up, up, 5, dt) : up;
    L.push({p, o, h, x: a[0], y: a[1], fy: b[1], z: a[2], u, talk, pr: (LOB_SC.hov == p.id ? 40 : 0) + (talk ? 20 : 0) + (h._w && h._w.hi > T0 ? 10 : 0) + (o.on ? 1.2 : 0) - a[2] * .5}) }
  LOBN.at = L; const heads = L.map(q => [q.x - q.u * .13, q.y - q.u * .14, q.x + q.u * .13, q.y + q.u * .16, q]), put = [], hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  /* the fire is no place for a name; a small picture has only those of the nearest */
  const f0 = lobPx(add(lobAt(0, 0), [0, .1, 0])), f1 = lobPx(add(lobAt(0, 0), [0, 1.5, 0])); if (f0 && f1) { const w = (f0[1] - f1[1]) * .42; heads.push([f0[0] - w, f1[1], f0[0] + w, f0[1] + w * .4, null]) }
  let left = clamp(Math.round(st.width / 62), 4, GAME_MAX);
  for (const q of L.sort((a, b) => b.pr - a.pr)) { const {o} = q, w = o.w / 2 + 3, ya = q.y - q.u * .19 - o.up - o.h, yb = q.fy + q.u * .05 + 2, sh = min(q.u * .3, o.w * .45), tryAt = [[ya, 0], [ya, -sh], [ya, sh], [yb, 0]]; let y = null, k = 0;
    o.dn = o.pos > 2 ? (o.dn || 0) + dt : 0;   /* (under the feet only while there is no room over the head) */
    if (left > 0 || q.pr > 5) for (const i of o.pos < 3 ? [o.pos, 0, 1, 2, 3] : o.dn > .9 ? [0, 1, 2, 3] : [3, 0, 1, 2]) { const [Y, dx] = tryAt[i], x = clamp(q.x + dx, st.left + w, st.left + st.width - w), r = [x - w, Y - 1, x + w, Y + o.h + 1]; if (abs(x - q.x) > w || r[1] < st.top - 4 || r[3] > st.top + st.height + 2 || heads.some(b => b[4] !== q && hit(r, b)) || put.some(b => hit(r, b))) continue; y = Y; k = i; left--; put.push(r); q.nx = x; break }
    const c = (y != null ? ' on' : '') + (q.talk ? ' tk' : '') + (LOB_SC.hov == q.p.id ? ' hov' : ''); if (c != o.cls) { o.cls = c; o.e.className = 'wn' + (q.p.me ? ' me' : '') + c } o.on = y != null; if (y == null) continue; o.pos = k;
    o.e.style.transform = `translate(${(q.nx - o.w / 2 - st.left).toFixed(1)}px,${(y - st.top).toFixed(1)}px)`;
  }
}
/* whose body is at this point of the window; the nearest one */
function lobWho(x, y) { let b = null; for (const q of LOBN.at) if (abs(x - q.x) < max(16, q.u * .30) && y > q.y - q.u * .22 && y < q.fy + q.u * .10 && (!b || q.z < b.z)) b = q; return b && b.p }
function lobTap(x, y) {
  const p = lobWho(x, y); if (!p) return; const li = [...$('plist').children].find(li => li.dataset.id == p.id), b = li && li.querySelector('.prow,.pnb');
  if (b) b.click(); else if (p.me) lobPoseNext(1); else { LOB_SC.hov = p.id; setTimeout(() => { if (LOB_SC.hov == p.id) LOB_SC.hov = null }, 1800) }
}
/* pointing at somebody's row points at them in the ring */
for (const [ev, on] of [['pointerover', 1], ['pointerleave', 0], ['focusin', 1], ['focusout', 0]]) $('plist').addEventListener(ev, e => { if (ev == 'pointerover' && e.pointerType == 'touch') return; const li = on && e.target.closest('li'); LOB_SC.hov = li ? li.dataset.id : null });
