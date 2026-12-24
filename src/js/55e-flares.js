/* ===== Red flares out in the woods: several places, and nobody says where (docs/work/hard-find.md, owner messages 155-158) =====
   Escape has a few places where red flares burn, far apart, each of them a way out. The host picks how far they are
   (opt.far). Nobody is told where: you know a place when you have seen its red glow yourself, or when someone who saw it
   tells everyone over the phone. From then on the finder on your phone has it (96i-finder).
   - Who knows what is the host's: G.md.kn (each person's own places, a bit for each) and G.md.tl (those told to everyone).
     It goes out with every 'mode' event and in the full state, so someone who drops out and comes back still knows.
   - AI people see and tell by the same rules, wander while nobody knows, and go where they are told.
   - How you are shown the way (opt.way) counts in every mode, and there is as little of it on the screen as can be (owner
     message 161). 0 Shown the way: the corner keeps the goal with an arrow and its distance, as it was. Otherwise the goal
     stands there in words for a few seconds when it is new, then it is gone: the phone has it, and its finder points with
     1 a strong or 2 a weak signal, or 3 with none at all: then there are only words, a compass, your eyes and each other.
   A night set up without opt.far or opt.way (from before this) plays as it did: one place, an arrow, everyone knows it. */
const FARS = [['Near', 220, 340], ['Far', 420, 560], ['Very far', 640, 820], ['The far edge', 900, 1040]];
const WAYS = ['Shown the way', 'Strong signal', 'Weak signal', 'No signal'];
const optN = (k, n) => { const o = G.setup && G.setup.opt; return o && o[k] != null ? clamp(o[k] | 0, 0, n) : null };
const wayOf = () => optN('way', 3) ?? 0;
/* the distance of a choice, from the middle where everyone starts, in the player's own units */
const farTxt = k => fmtDist((FARS[k][1] + FARS[k][2]) / 2);

/* metres of water too deep to wade on the straight way from the start (every river can be crossed somewhere, so this only
   makes the drier of two places the better one) */
function wetWay(x, z) {
  const n = ceil(hypot(x, z) / 6); let w = 0;
  for (let i = 1; i < n; i++) { const a = x * i / n, b = z * i / n, y = waterAt(a, b); if (y != null && y - terrainH(a, b) > .8) w += 6 }
  return w;
}
/* the places themselves, spread evenly round the middle: three when near, one more for each step further out */
function flarePlaces(rnd, k) {
  const [, r0, r1] = FARS[k], n = 3 + k, turn = rnd() * TAU, L = [];
  for (let i = 0; i < n; i++) {
    let best = null, bw = 1e9;
    for (let t = 0; t < 60 && !(best && (bw < 12 || t > 14)); t++) {
      const a = turn + (i + (rnd() - .5) * (t < 30 ? .5 : .8)) * TAU / n, r = lerp(r0, r1, rnd()), x = cos(a) * r, z = sin(a) * r;
      if (rimDist(x, z) > -70 || !spotOK(x, z)) continue;
      const w = wetWay(x, z); if (w < bw) { bw = w; best = [x, terrainH(x, z), z] }
    }
    if (best) L.push(best);
  }
  return L.length ? L : [openFar(rnd, 220)];
}
/* Escape's one stage */
const flareStage = (rnd, k) => ({k: 'reach', T: flarePlaces(rnd, k).map(p => tk('reach', p, 'the flares')), need: 1e9, esc: 1, hid: 1, say: 'Red flares burn somewhere in these woods, in more than one place. Find any of them and you are out.'});

/* ---------- words for a place ---------- */
const WAY8 = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];   // north is -z, as on the maps
const dir8 = (dx, dz) => WAY8[(round(atan2(dx, -dz) / (PI / 4)) + 8) % 8];
/* what lies on the way there or right beside it: 'by the barn', 'past the campsite' ('' in the middle of nowhere) */
function pastWhat(p) {
  const d = hypot(p[0], p[2]) || 1; let w = '', bs = 200;
  for (const r of REGL) {
    const n = PLACE_NM[r.t]; if (!n) continue;
    const q = hypot(r.x - p[0], r.z - p[2]), al = (r.x * p[0] + r.z * p[2]) / d, off = abs(r.x * p[2] - r.z * p[0]) / d;
    if (q < 70 && q * .5 < bs) { bs = q * .5; w = 'by ' + n }
    else if (al > d * .3 && al < d - 40 && off < 90 && 60 + off + (d - al) * .2 < bs) { bs = 60 + off + (d - al) * .2; w = 'past ' + n }
  }
  return w;
}
/* where a goal lies from here, roughly: 'The barn lies to the north-east.' */
const goalNm = x => x.k == 'reach' ? 'The flares' : x.k == 'fire' ? 'The cold campfire' : x.nm ? x.nm[0].toUpperCase() + x.nm.slice(1) : 'It';
const goalWay = (me, x) => { const dx = x.p[0] - me.pos[0], dz = x.p[2] - me.pos[2]; return hypot(dx, dz) < 12 ? goalNm(x) + (x.k == 'reach' ? ' are' : ' is') + ' right here.' : goalNm(x) + (x.k == 'reach' ? ' burn' : ' lies') + ' to the ' + dir8(dx, dz) + '.' };
function flareWords(x) {
  const w = x.wd ??= pastWhat(x.p);
  return 'Flares to the ' + dir8(x.p[0], x.p[2]) + (w ? ', ' + w : '') + ', ' + fmtDist(hypot(x.p[0], x.p[2])) + ' from where we started.';
}

/* the goal in a few words, with how much of it is done: the corner of the screen, and the phone */
function goalLine(S) {
  const n = G.md.d.filter(v => v == 1).length, sec = max(0, ceil((G.md.wt || 0) - G.t)), cap = w => w ? w[0].toUpperCase() + w.slice(1) : '', w = S.T && S.T[0] && S.T[0].w;
  return S.k == 'search' ? 'Search for ' + ({fuse: 'fuses', part: 'fuel and a battery', sup: 'the supplies', pack: 'the pack', keys: 'the keys'}[S.what] || 'what is needed') + (S.need > 1 ? ' · ' + n + ' of ' + S.need : '')
    : S.k == 'fix' ? cap(w) || 'Fix it' : S.k == 'call' ? cap(w) || 'Make the call'
    : S.k == 'fire' ? 'Light the ' + (S.T.length > 1 ? 'signal fires · ' + n + ' of ' + S.T.length : 'cold campfire')
    : S.k == 'reach' ? S.hid && !(G.me && seenTasks(S, G.me).length) ? 'Find a way out' : S.esc ? 'Get to the flares' : 'Check the flares' : S.k == 'wait' ? 'Hold out · ' + sec + ' s' : S.k == 'board' ? 'Get to the ' + (S.veh || 'truck') + ' · it leaves in ' + sec + ' s' : '';
}
/* is the goal in the corner now? Always when the night shows you the way; otherwise for a few seconds when it is new or
   something was done, while a note stands under it, and for as long as a clock runs down */
const GOAL_S = 9;
function goalShown(S, st) {
  const k = G.md.st + '|' + st + '|' + G.md.d.join() + '|' + (S && S.hid && G.me ? seenTasks(S, G.me).length : 0);
  if (goalShown.md !== G.md || goalShown.k != k) { goalShown.md = G.md; goalShown.k = k; goalShown.u = T0 + GOAL_S }
  return !wayOf() || st != 'play' || !S || !S.T || S.k == 'board' || T0 < goalShown.u || !!(modeNote.n && T0 < modeNote.n.u);
}

/* ---------- who knows a place (host) ---------- */
const flKnows = (e, i) => { const D = G.md; return !!(D && e && ((D.tl | 0) | ((D.kn && D.kn[e.id]) | 0)) >> i & 1) };
/* the tasks this person may be pointed to: all that are open, but of hidden places only those they know */
const seenTasks = (S, e) => S.hid ? S.T.filter((x, i) => flKnows(e, i)) : openTasks(S);
/* the places they found themselves and nobody else has been told of */
const untold = e => { const D = G.md; return D && e ? ((D.kn && D.kn[e.id]) | 0) & ~(D.tl | 0) : 0 };
/* how far the glow over the trees can be told for what it is: about 150 m on a clear night, 45 in thick fog or hard rain */
const glowR = () => { const W = wxAt(); return lerp(150, 45, clamp(max(W.f, W.r * .75))) };
function flareSeen(h, x) {
  const dx = x.p[0] - h.pos[0], dz = x.p[2] - h.pos[2], d = hypot(dx, dz);
  if (d < 14) return true;
  if (d > glowR() || abs(wrapA(atan2(dx, dz) - (h.look ?? h.yaw))) > .9) return false;
  /* a hill between: the glow stands some twenty-five metres over the flares */
  const y0 = h.pos[1] + 1.5, y1 = x.p[1] + 25;
  for (let s = 12; s < d; s += 12) { const t = s / d; if (terrainH(h.pos[0] + dx * t, h.pos[2] + dz * t) > lerp(y0, y1, t)) return false }
  return true;
}
function flareStep(S, dt) {
  const D = G.md, H = hunters().filter(h => alive(h) && !h.kst);
  /* a person sends what they found (one press in the finder, 96i) */
  for (const h of H) if (G.inp && G.inp[h.id] && G.inp[h.id].tell) { G.inp[h.id].tell = 0; flareTell(h) }
  /* an AI person has the phone out a few seconds after finding one */
  for (const h of H) if (h.ai && h.ai.flT && G.t > h.ai.flT) { h.ai.flT = 0; if (h.state != 'held' && h.state != 'pinned') flareTell(h); else h.ai.flT = G.t + 3 }
  D.flt = (D.flt || 0) - dt; if (D.flt > 0) return; D.flt = .4;
  for (const h of H) S.T.forEach((x, i) => {
    if (flKnows(h, i) || !flareSeen(h, x)) return;
    (D.kn ||= {})[h.id] = ((D.kn[h.id]) | 0) | 1 << i;
    if (h.ai) h.ai.flT = G.t + 3 + random() * 5;
    modeSend({e: 'know', i, by: h.id});
  });
}
/* everyone is told every place this person found and has not told yet */
function flareTell(h) {
  const D = G.md, m = untold(h); if (!m) return;
  D.tl = (D.tl | 0) | m; modeSend({e: 'told', by: h.id, w: m});
}

/* ---------- the AI people ---------- */
/* the nearest place they know; while they know none, the leader of a crew looks for one and the rest keep with them */
function flareAI(e, A, I, S, face, scan) {
  const K = seenTasks(S, e).sort((a, b) => dist2(a.p, e.pos) - dist2(b.p, e.pos))[0];
  A.why = 'task';
  if (K) { const d = dist2(K.p, e.pos); A.fs = null; if (d > 3) go(e, I, K.p, d > 25 && e.en > 25, 2); else scan(); return true }
  const c = crewOf(e), L = c && ent(c.lead);
  if (L && L !== e && alive(L) && !L.out && dist2(L.pos, e.pos) < 120) {
    if (!L.ai) return false;   // a person leads: they come along with you (51-team)
    const d = dist2(L.pos, e.pos), a = (A.off || 0) * 1.7;
    if (d > 7 || A.mvg && d > 4) { A.mvg = 1; go(e, I, [L.pos[0] + cos(a) * 3, L.pos[1], L.pos[2] + sin(a) * 3], d > 14 && e.en > 25, 1.2) } else A.mvg = 0;
    scan(); return true;
  }
  if (!A.fs || dist2(A.fs.p, e.pos) < 9 || G.t > A.fs.t || A.nogo > G.t - .1) A.fs = {p: flareGuess(e, A, S), t: G.t + 80};
  go(e, I, A.fs.p, 0, 3); scan(); return true;   // (looking about, not running: they are company, and leave the finding to you if you are quick)
}
/* where to look next: with a signal, some way along where the finder seems to point (it is as wrong for them as for you);
   without one, out to where they think such a place would be, then round the woods at that distance */
function flareGuess(e, A, S) {
  const w = wayOf(), [x, , z] = e.pos, r = hypot(x, z), k = optN('far', 3) ?? 1, band = (FARS[k][1] + FARS[k][2]) / 2;
  let q = null;
  for (let t = 0; t < 12; t++) {
    let nx, nz;
    if (w < 3) {
      const T = S.T.map(o => o.p).sort((a, b) => dist2(a, e.pos) - dist2(b, e.pos))[0], err = (1 - .7 * sigAt(e.pos)) * (1.8 + t * .1), a = atan2(T[0] - x, T[2] - z) + (random() - .5) * 2 * err, s = 60 + random() * 70;
      nx = x + sin(a) * s; nz = z + cos(a) * s;
    } else {
      if (A.fsd == null) { A.fsd = random() < .5 ? -1 : 1; A.fsa = r > 60 ? atan2(z, x) : random() * TAU }
      const R = min(band + (random() - .5) * 80, r + 130); if (R > band - 60 && r > band - 130) A.fsa = atan2(z, x) + A.fsd * 130 / R;
      nx = cos(A.fsa + (random() - .5) * .08 * t) * R; nz = sin(A.fsa + (random() - .5) * .08 * t) * R;
    }
    if (rimDist(nx, nz) > -50) continue;
    q = [nx, terrainH(nx, nz), nz]; if (spotOK(nx, nz)) break;
  }
  return q || [x * .7, terrainH(x * .7, z * .7), z * .7];
}

/* ---------- the signal ----------
   0 to 1 where you stand: best high up and in the open; worse in a hollow, under thick trees, indoors, in hard rain and
   with the monster near. A strong-signal night gives everyone more of it. */
function sigAt(p) {
  const w = wayOf(); if (w > 2) return 0;
  let s = 0; for (let k = 0; k < 6; k++) { const a = k * TAU / 6; s += terrainH(p[0] + cos(a) * 70, p[2] + sin(a) * 70) }
  let n = 0; treesNear(p[0], p[2], q => { if (hypot(q.x - p[0], q.z - p[2]) < 14) n++ });
  const W = wxAt(), M = monsters().reduce((d, m) => alive(m) ? min(d, dist2(m.pos, p)) : d, 1e9);
  return clamp((w > 1 ? .3 : .58) + clamp((terrainH(p[0], p[2]) - s / 6) / 14, -.4, .6) - .03 * min(n, 8) - .16 * W.r - .18 * W.s - (structAt(p[0], p[2]) ? .12 : 0) - .5 * clamp(1 - M / 65), .04, 1);
}

/* ---------- what is told, on every page ---------- */
function flareFx(ev) {
  const me = G.me, S = curStage(); if (!me || me.mon || !S || !S.hid || !alive(me)) return;
  if (ev.e == 'know') {
    const x = S.T[ev.i]; if (ev.by != me.id || !x || (G.md.tl | 0) >> ev.i & 1) return;
    modeTone('find', ev.i);
    const alone = !hunters().some(h => h !== me && alive(h));
    modeNote('You see the red glow of flares.' + (wayOf() ? '' : ' ' + dirTxt(me, x)) + (alone ? '' : ' ' + fnTellHow()), 9);
    if (typeof fnButton == 'function') fnButton();
    return;
  }
  /* told: the words come over the phone, never across the screen */
  const by = G.ents.find(h => h.id == ev.by); S.T.forEach((x, i) => { if (ev.w >> i & 1) fnGot(by, flareWords(x), i) });
  modeHud.t = 1;
}

/* ---------- the glow and the hiss ---------- */
/* over the trees, red on the low air: seen from far on a clear night where the woods open up, hardly at all in fog */
function flareGlow(p, d, parts, i, lamp) {
  const W = wxAt(), R = lerp(lamp ? 260 : 620, lamp ? 70 : 110, clamp(max(W.f, W.r * .8))), k = clamp(1 - d / R) * smooth(8, 60, d); if (k < .01) return;
  const f = .86 + .14 * sin(T0 * 5.3 + i * 2) * sin(T0 * 2.1 + i);
  /* (a goal's lantern: a smaller, warm one) */
  if (lamp) { for (const [y, s, c] of [[5, 6, .16], [13, 11, .08]]) parts.push({p: [p[0], p[1] + y, p[2]], s, t: 0, c: [c * k * f, c * .55 * k * f, c * .2 * k * f, 1]}); return }
  for (const [y, s, c] of [[7, 9, .34], [17, 17, .2], [30, 26, .1]]) parts.push({p: [p[0], p[1] + y, p[2]], s, t: 0, c: [c * k * f, c * .09 * k * f, c * .05 * k * f, 1]});
}
/* one loop of hissing, spitting fire that sits at the nearest flares */
const FLH = {n: null, t: 0};
function flareHiss(T, ear) {
  const c = AU.ctx; if (!c || c.state != 'running' || !AU.m || c.currentTime - FLH.t < .2) return; FLH.t = c.currentTime;
  const x = T.map(x => x.p).sort((a, b) => dist(a, ear) - dist(b, ear))[0], d = x ? dist(x, ear) : 1e9;
  if (!FLH.n) {
    if (d > 80) return;
    const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), o = b.getChannelData(0); let m = .5, s = 0;
    for (let i = 0; i < n; i++) { if (i % 900 == 0) m = .35 + random() * .5; if (random() < .0006) s = 1; s *= .995; o[i] = (random() * 2 - 1) * (m * .5 + s) }
    for (let i = 0; i < 2000; i++) { const t = i / 2000; o[i] = o[i] * t + o[n - 2000 + i] * (1 - t) }
    const src = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain(), p = c.createPanner();
    src.buffer = b; src.loop = true; src.loopEnd = (n - 2000) / c.sampleRate; hp.type = 'bandpass'; hp.frequency.value = 3400; hp.Q.value = .5; g.gain.value = 0;
    p.panningModel = 'HRTF'; p.distanceModel = 'exponential'; p.refDistance = 4; p.rolloffFactor = 1.25; p.maxDistance = 400;
    src.connect(hp); hp.connect(g); g.connect(p); p.connect(AU.m); src.start(); FLH.n = {src, g, p};
  }
  const {g, p} = FLH.n; if (x) { p.positionX ? (p.positionX.value = x[0], p.positionY.value = x[1] + .3, p.positionZ.value = x[2]) : p.setPosition(x[0], x[1] + .3, x[2]) }
  g.gain.setTargetAtTime(d < 80 ? .55 : 0, c.currentTime, .2);
  if (d > 140) { const N = FLH.n; FLH.n = null; setTimeout(() => { try { N.src.stop(); N.p.disconnect() } catch (e) {} }, 900) }
}
