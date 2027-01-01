/* ===== Cutscenes and the results scene =====
   stageCam(dt) is the camera for every phase that is not play: the menu, the sunset intro ('cut'),
   the sunrise at the end of the night ('rise') and the results, over the night as it ended ('res': 92c, 92e).
   The sunset keeps the same framing every match, but the sun's place, how far it has set, the mist and
   the clouds come from the match seed, on top of the seeded land and props.
   The sunrise: the sky warms, low sun through the trunks, the mist thins away, and the survivors (or the
   monster, alone at first light) are shown. Then the results. */
function stageCam(dt) {
  if (G.phase == 'rise' || G.phase == 'res') fenced('night kept', keptTick, dt);
  if (G.phase == 'menu') return menuCam(dt);
  if (G.phase == 'cut') return cutCam(dt);
  if (G.phase == 'rise') return riseCam(dt);
  return resStage(dt);
}
/* lights (and mist) the stages add to the scene */
function stageLights(LC, parts, props, dt) {
  if (props) { finCar(props, LC, parts, dt); finFill(LC) }   // 92a
  if (G.phase == 'menu') menuLights(LC);
  else if (G.phase == 'res') { endMist(parts); endFill(LC) }
  else if (G.phase == 'rise') riseMist(parts);
}

/* ---------- sunset ---------- */
/* everything that changes between matches, from the match seed */
function cutLook(seed) {
  const h = codeSeed(String(seed) + 'dusk');
  const r = k => frac(sin(h * .0001 + k * 12.9898) * 43758.5453);
  return {
    az: (r(1) - .5) * .42,                // where along the horizon the sun goes down
    el: (r(2) - .5) * .024,               // how high it starts
    late: (r(3) - .5) * 1.6,              // seconds earlier or later into dusk
    mist: [1 + .4 * (r(4) - .5), 1 + .3 * (r(5) - .5), 1 + .5 * (r(6) - .5)],
    haze: .8 + .5 * r(7),
    clouds: floor(r(8) * 4000),           // shifts the cloud field
  };
}
function cutStart(s) {
  const L = G.cutL = cutLook(s.seed || s.mid);
  T0 += L.clouds;                         // the sky's clouds drift with time: a different patch each match
  /* every torch is already burning when the sunset starts: nothing bursts into flame on screen (owner, message 64) */
  for (const e of hunters()) if (e.lt && e.lt.k == 'torch') { e.lt.lit = 1; e.lit0 = 1 }
}
const rotY = (v, a) => [v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a)];
function cutCam(dt) {
  allStill();   /* (the one step of the night taken before the film left them a little speed: all of them shuffled on the spot through it) */
  const me = G.me, t = G.ct, L = G.cutL || cutLook(0), h = terrainH(6, 1) + 2.25;
  const tl = t + L.late;
  const el = lerp(HZ + .040, HZ - .045, clamp(tl / 8.4)) + L.el;
  setEnv(smooth(5.2, 12.2, tl), el);
  env.sunD = rotY(env.sunD, L.az); if (env.lightD !== env.moonD) env.lightD = rotY(env.lightD, L.az);
  env.fogC = env.fogC.map((v, i) => v * L.mist[i]); env.fd *= L.haze;
  const C0 = mix3([6.2, h, 2.4], [4.6, h - .15, 1.5], smooth(0, 9, t)), D0 = norm(rotY([-1, sin(HZ) + .045 - .02 * smooth(0, 8, t), -.02 - .03 * sin(t * .2)], L.az * .35));
  let fov = lerp(.30, .46, smooth(0, 9.5, t)), cam = C0, D = D0, fade = 1;
  const k = smooth(9.2, CUTL, t);
  /* (people who start apart, 55j, open their eyes at their own place, as a monster does) */
  const apart = me && !me.mon && sprOf() > 0;
  if (me && !me.mon && !apart) { IN.yaw = -PI / 2; IN.pitch = -.05; const [c, d] = camFor(me, .1); cam = mix3(C0, c, k); D = norm(mix3(D0, d, k)); fov = lerp(fov, .66, k) }
  else if (me) {
    if (t > 11) { if (!CAMV.mj) { CAMV.mj = 1; if (apart) fenced('apart', sprStart); IN.yaw = apart ? me.look : atan2(-me.pos[0], -me.pos[2]); IN.pitch = -.05 } [cam, D] = camFor(me, .1); fov = .7 }
    fade = t < 11 ? smooth(11, 10, t) : smooth(11, 12.5, t);
  }
  fade *= smooth(0, 1.4, t);
  skipBtn(solo() && t < CUTL - 1.5, () => { G.ct = max(G.ct, 9.2) });
  return {cam, D, fov, foc: me, fade};
}

/* ---------- sunrise ---------- */
const RISEL = 12.5;
const RISE = {t: 0, subj: [], C: null, cam0: null, look: null, mon: null};
function startRise() {
  store.del('match');
  document.exitPointerLock && document.pointerLockElement && document.exitPointerLock();
  const R = G.R || result(G.winner); R.me = G.me ? G.me.id : 0; R.seed = G.setup && G.setup.seed; R.opt = G.setup && G.setup.opt;
  G.R = R;
  const H = store.get('hist', []); H.unshift(keptLight(R)); store.set('hist', H.slice(0, 40));
  RS.hist = false; keptStart();   // the night stays as it is now (92c)
  if (typeof acctStat == 'function') fenced('account totals', acctStat, R);   // the account's totals (95-friends); never stops the sunrise
  if (typeof lvCred == 'function') fenced('totals of those who left', lvCred, R);   // ...and those of anyone who left part way (94c-leave)
  const W = lightWho(), L = lightSet(W.subj, W.mon);
  Object.assign(RISE, {...L, t: 0, ft: 0, hold: 0, live: W.live, shown: 0, T: finLen(R), film: null, shot: -1, car: null, fill: null});
  /* what ended it, in a scene of its own (92a); the plain sunrise when there is none */
  RISE.film = fenced('ending', finPlan, R) || null;
  if (RISE.film) RISE.C = RISE.film[0].foc && RISE.film[0].foc.pos ? [...RISE.film[0].foc.pos] : L.C;
  for (const e of G.ents) if (!e.mon) { e.anim = null; e.use = null; e.act = null }
  allStill();
  G.phase = 'rise'; G.ct = 0;
  show(null); $('hud').hidden = true; $('touch').hidden = true; $('pz').hidden = true;
  /* the pause screen goes with the night (online it ended while you were in it): so does the pause, and the sound that
     stopped when you went away and came back (97-life) comes back for the sunrise, as Resume would have */
  paused = false; if (!LIFE.away) lifeUnmute();
  capShow('', '');
}
/* who the plain sunrise is about: the living round you, or the biggest group of them; else (or when it got away) the monster. only: the living alone */
function lightWho(only) {
  /* who to show: the survivors around you (or the biggest group), else the monster */
  const live = hunters().filter(e => alive(e) && !e.kst);
  let subj = [], mon = null;
  /* (the hunt is over and it is still alive: it is the one who got away, owner message 240) */
  const off = !only && (G.R || {}).w == 'time' && monsters().find(alive);
  if (live.length && !off) {
    const me = G.me && live.includes(G.me) ? G.me : null;
    let best = me || live[0], bn = 0;
    if (!me) for (const a of live) { const n = live.filter(b => dist(a.pos, b.pos) < 18).length; if (n > bn) { bn = n; best = a } }
    subj = live.filter(b => dist(best.pos, b.pos) < 18);
  } else {
    mon = off || monsters().find(alive) || monsters()[0];
    if (mon) subj = [mon];
  }
  if (!subj.length && !only) subj = [G.ents[0]];
  return {subj, mon, live: live.length};
}
/* the plain sunrise for these people (or this monster): where the camera is, and which way the monster goes */
function lightSet(subj, mon) {
  const C = subj.reduce((a, e) => add(a, mul((orbLip(e) || {a: e.pos}).a/* (gone over the edge: where they stood) */, 1 / subj.length)), [0, 0, 0]);
  /* camera on the side away from the sunrise, looking toward it through the trees; the clearest of a few angles */
  const sun = [1, 0, .25], base = atan2(-sun[0], -sun[2]), rad = mon ? 9 : 6.5 + subj.length * .5;
  let best = null, bs = -1e9;
  for (let k = 0; k < 9; k++) {
    const a = base + (k - 4) * .24, f = [sin(a), 0, cos(a)], p = add(C, mul(f, rad)); p[1] = terrainH(p[0], p[2]) + 1.5;
    let sc = sweep(p, add(C, [0, 1.2, 0]), .4) * 3 - abs(k - 4) * .15 - (structAt(p[0], p[2]) ? 2 : 0);
    if (rimDist(p[0], p[2]) > -12) sc -= 5;
    if (sc > bs) { bs = sc; best = p }
  }
  /* the way the monster goes off: out of the light, close past the camera and never through it (owner msgs 158, 159); the clearest of a few */
  let go = null, gs = -1e9;
  if (mon) {
    const cy = atan2(best[0] - C[0], best[2] - C[2]);
    for (const k of [-.5, .5, -.62, .62, -1.1, 1.1, -1.75, 1.75, -2.5, 2.5]) {
      const f = [sin(cy + k), 0, cos(cy + k)], q = madd(C, f, 13), v = 13 * sweep(add(C, [0, 1.2, 0]), [q[0], terrainH(q[0], q[2]) + 1.2, q[2]], .8) - abs(k) * 1.5 - (rimDist(q[0], q[2]) > -4 ? 30 : 0);
      if (v > gs) { gs = v; go = f }
    }
  }
  return {subj, C, cam0: best, mon, go};
}
/* in the films nobody is moved by the night's own rules: whoever was on the way somewhere stands still, all of them, not only
   those the camera is on; else their legs go on running where they stand (owner message 275) */
function allStill(but) { for (const e of G.ents) if (e !== but && e.state != 'dead') { e.vel = [0, 0, 0]; e.aim = 0; e.run = 0 } }
/* one frame of the plain sunrise at t of T seconds, on what s says (lightSet) */
function lightCam(s, dt, t, T) {
  /* the people stand and look toward the light; the monster turns away from it and goes */
  for (const e of s.subj) {
    if (e.mon) {
      if (t > 3.2 && alive(e)) {
        const away = s.go || norm([-1, 0, -.3]), sp = smooth(3.2, 5, t) * 1.6 * max(.12, cos(wrapA(e.yaw - atan2(away[0], away[2]))));/* (it turns first, then walks) */
        e.vel = mul(away, sp); e.pos = madd(e.pos, e.vel, dt); e.pos[1] = terrainH(e.pos[0], e.pos[2]);
        e.yaw = dampA(e.yaw, atan2(away[0], away[2]), 2, dt); e.look = e.yaw; e.eye = damp(e.eye || 0, 0, 2, dt);
      } else { e.look = dampA(e.look ?? e.yaw, atan2(1, .25), 1.2, dt); e.vel = [0, 0, 0] }
    } else if (e.state == 'ok') {
      const toSun = atan2(1, .25) + (e.id % 3 - 1) * .2;
      e.yaw = dampA(e.yaw, toSun, .7, dt); e.look = dampA(e.look ?? e.yaw, toSun + .2 * sin(t * .4 + e.id), 1.2, dt); e.pitch = .08;
    }
  }
  /* slow crane up and in */
  const C = add(s.C, [0, 1.15, 0]);
  const c0 = s.cam0 || add(C, [-6, .4, 0]);
  const dir = norm(sub(c0, C)), side = norm(cross(dir, [0, 1, 0]));
  const k = smooth(0, T, t);
  let cam = add(C, add(mul(dir, lerp(dist(c0, C) * 1.15, dist(c0, C) * .82, k)), add(mul(side, lerp(-.9, .6, k)), [0, lerp(-.55, .35, k), 0])));
  cam[1] = max(cam[1], terrainH(cam[0], cam[2]) + snowQ(cam[0], cam[2]) + .45);
  /* and nobody stands in the camera, whoever they are */
  for (const e of G.ents) { if (!e.pos || e.out) continue; const r = e.mon ? 2.6 : .8, x = cam[0] - e.pos[0], z = cam[2] - e.pos[2], d = hypot(x, z); if (d < r && abs(cam[1] - e.pos[1]) < (e.mon ? 4 : 2.2)) { const q = d > .01 ? 1 / d : 0; cam[0] = e.pos[0] + (q ? x * q : dir[0]) * r; cam[2] = e.pos[2] + (q ? z * q : dir[2]) * r; cam[1] = max(cam[1], terrainH(cam[0], cam[2]) + .45) } }
  const aim = add(C, [0, lerp(-.05, -.4, k), 0]);   // low aim: they sit high in the frame, the caption below
  const D = norm(sub(aim, cam));
  return {cam, D, fov: lerp(.5, .42, k)};
}
function riseCam(dt) {
  if (!RISE.film) allStill(RISE.mon);
  /* (it takes as long on every phone: the frame loop counts no frame as more than .05 s, and a slow phone came to the results when
     they were nearly over) */
  const s = RISE, T = s.T || RISEL, n = performance.now(), real = s.ft ? min(1, (n - s.ft) / 1000) : 0; s.ft = n; s.t += running && dt >= .05 ? max(dt, real) : dt; const t = s.t;
  if (t > .3) fenced('night map', endLand, G.R);   // the map is drawn while the sun comes up (a little a frame)
  fenced('birds', endBirds, t > 5 ? dt : 0);
  /* the sky warms and the sun climbs out of the trees */
  const u = smooth(0, 9, t), dn = G.inf ? 0 : smooth(.955, 1, nightGone());   /* (a night that ran to its end is light already: it goes on from there, never dark again) */
  setEnv(lerp(lerp(.97, .2, dn), .18, u), lerp(lerp(HZ - .07, HZ + .03, dn), HZ + .09, smooth(1, 11, t)), true);
  env.fd *= lerp(1.6, .55, smooth(2, 10, t));          // the mist burns off
  env.ex *= lerp(1, 1.12, u);
  wxMorningEnv();                                       // after rain, fog or a closed sky (31b)
  let v = fenced('ending', finFilm, dt, t); if (!v && s.film) finOver();   // (it failed: the plain one from here on)
  v = v || {...lightCam(s, dt, t, T), foc: s.subj[0]}; const {cam, D} = v; if (v.air) env.fd *= .8;
  const fade = smooth(0, 1.6, t) * smooth(T, T - 1.2, t) * (v.cut ?? 1);
  if (t > min(3.5, T * .3) && !s.shown) { s.shown = 1; const R = G.R; capShow(riseHead(R), riseLine(R)) }
  if (t > T - 1.6) capHide();
  skipBtn(t < T - 1, () => { s.t = max(s.t, T - 1) });
  if (t >= T) { capHide(); skipBtn(false); finOver(); resScene(G.R, false); return endStage(dt) }
  return {cam, D, fov: v.fov, foc: v.foc, fade};
}
/* the results' words; with more than one monster they speak of them all */
const riseHead = R => lvHead(R) || modeHead(R) || (R.w == 'monster' ? 'Nobody left' : R.w == 'people' ? ((m => { const b = !m.length || m.some(x => x.g == null || x.g > .1); return m.length > 1 ? b ? 'The monsters bled out' : 'The monsters are dead' : b ? 'It bled out' : 'It is dead' })(R.M || [])) : 'Dawn');
function riseLine(R) {
  const ml = lvLine(R) || modeLine(R); if (ml) return ml;
  const s = R.P.filter(p => p.ok).length, two = (R.M || []).length > 1;
  if (R.w == 'monster') return (two ? 'It took them ' : 'It took ') + clk(R.t) + (!R.len ? two ? '. Then they were gone.' : '. Then it was gone.' : two ? '. At first light they left.' : '. At first light it left.');
  if (R.w == 'people') return (two ? 'They killed ' + (R.M.length > 2 ? 'all ' + (['', '', '', 'three'][R.M.length] || R.M.length) : 'both') + ' in ' : 'They killed it in ') + clk(R.t) + '. ' + (lvOut(R) == s ? s + (s == 1 ? ' walked out.' : ' walked out together.') : lvOut(R) + ' walked out.');
  return s + (s == 1 ? ' person' : ' people') + ' lived to see the sun.';
}
/* ground mist that thins as the sun gets up */
function riseMist(parts) {
  const s = RISE, a = (1 - smooth(1.5, 9, s.t)) * .22; if (a < .005 || !s.C) return;
  for (let i = 0; i < 14; i++) {
    const q = h3(i, 5, 3) * TAU, r = 2 + h3(i, 6, 1) * 12, x = s.C[0] + cos(q + s.t * .01) * r, z = s.C[2] + sin(q + s.t * .01) * r;
    parts.push({p: [x, terrainH(x, z) + .5 + s.t * .03, z], s: 4 + h3(i, 2, 8) * 3, r: .3, a: 0, t: 3, c: [env.fogC[0] * 1.6 + .02, env.fogC[1] * 1.5 + .015, env.fogC[2] * 1.4 + .01, a], sd: h3(i, 9, 4)});
  }
}

/* ---------- captions and the skip button ---------- */
function capShow(t, s) { const c = $('cap'); $('capT').textContent = t; $('capS').textContent = s; c.hidden = !t; c.classList.remove('on'); if (t) requestAnimationFrame(() => c.classList.add('on')) }
function capHide() { $('cap').classList.remove('on') }
let skipFn = null;
function skipBtn(on, fn) { const b = $('bSkip'); if (on) { skipFn = fn; if (b.hidden) b.hidden = false } else if (!b.hidden) { b.hidden = true; skipFn = null } }
$('bSkip').onclick = () => { if (skipFn) skipFn(); $('bSkip').hidden = true };
addEventListener('keydown', e => { if (!e.repeat && !$('bSkip').hidden && (e.code == 'Escape' || e.code == 'Space' || e.code == 'Enter') && (G.phase == 'rise' || G.phase == 'cut' || heliOwn())) { e.preventDefault(); $('bSkip').click() } });

/* ---------- results ---------- */
const RS = {R: null, f: -1, hist: false}, clk = v => floor(v / 60) + ':' + String(floor(v % 60)).padStart(2, '0'), km = v => fmtDist(v);
const fate = (p, R) => {
  if (p.out) return 'Got out at ' + clk(p.out);
  if (p.ok && p.aw) return 'Disconnected, but alive';   // frozen where they stood: they walked out of nothing (94c-leave)
  if (p.ok) {
    const a = 2 - p.lb[0] - p.lb[1], l = 2 - p.lb[2] - p.lb[3], L = [];
    if (a) L.push(a == 2 ? 'both arms' : 'an arm'); if (l) L.push(l == 2 ? 'both legs' : 'a leg');
    const B = p.bk.some((b, i) => b && p.lb[i]);
    return L.length ? 'Survived without ' + L.join(' and ') : B ? 'Survived with broken bones' : p.lf > 85 ? (R && /^(away|esc|lost)$/.test(R.w) ? 'Unhurt, still in the woods' /* nobody walked out of that night */ : 'Walked out without a scratch') : p.g == null || p.g > .2 ? 'Survived, badly cut up' : 'Survived, bruised and worn out';
  }
  return p.ov ? 'Fell off the world' : dieTxt({how: p.how, kb: p.kb});
};
const monFate = m => m.ov ? 'Fell off the world' : m.aw && m.ok ? 'Disconnected' : m.ok ? m.lf > m.ml * .8 ? 'Barely hurt' : m.lf > m.ml * .4 ? 'Wounded' : 'Nearly dead' : m.lv ? 'Left the game' : 'Killed';
function resStats(p) { const L = []; if (p.sd) L.push([p.sd, 'damage dealt']); if (p.sh) L.push([p.sh, p.sh == 1 ? 'hit landed' : 'hits landed']); L.push([km(p.wl), 'on foot']); if (p.dn) L.push([p.dn, p.dn == 1 ? 'death' : 'deaths']); if (p.ok) L.push([p.lf, 'life left']); else L.push([clk(p.at), 'lasted']); return L }
function monStats(m) { const L = [[m.k, m.k == 1 ? 'kill' : 'kills']]; if (m.k) L.push([clk(m.k1), 'first kill']); if (m.k > 1) L.push([clk(m.k2 - m.k1), 'first to last']); if (m.sl) L.push([m.sl, m.sl == 1 ? 'limb taken' : 'limbs taken']); L.push([m.sd, 'damage dealt'], [km(m.wl), 'covered']); L.push(m.ok ? [m.lf + ' / ' + m.ml, 'life left'] : ['Dead', '']); return L }
/* the end of the night: sunrise first, then the results */
function showEnd() { if (G.phase == 'rise' || G.phase == 'res') return; startRise() }
/* The results: the night as it ended (92c-night-kept), seen from its map first (92e-end-screen). A night that has just
   ended is still all there and is not touched; one from the history (or one this page was not in, KEPT.guest) is made
   again from its seed and its record. */
/* the heading: when it was, who won, one line. n: how short the date is said, 0 to 3 (92e takes what fits on one line) */
function resWords(R, n = 0) {
  const w = n ? 'short' : 'long', D = {day: 'numeric', month: w}; if (n < 2) D.weekday = w;
  $('ek').textContent = new Date(R.at).toLocaleDateString(undefined, D) + ' · ' + clk(R.t) + (R.len && n < 3 ? ' of ' + clk(R.len) : '') + (n < 4 && R.md && R.md.m && MODES[R.md.m] ? ' · ' + MODES[R.md.m].n : '');
  $('et').textContent = riseHead(R); $('es').textContent = riseLine(R);
}
function resScene(R, hist) {
  R = nmClean(R && typeof R == 'object' ? R : result(G.winner || 'dawn')); RS.R = R; RS.f = -1; RS.hist = hist; RS.T = null;
  G.phase = 'res'; G.me = null; G.winner = null; allStill();
  if (hist || KEPT.guest) {
    const K = KEPT.guest || keptLoad(R), code = R.seed || 'DUSK7';
    fenced('night of the results', loadWorld, code, R.opt); G.worldCode = code; G.warm = 0;   // (made round the bodies while the map shows: 92e endReady)
    WIL.g = []; WIL.dg = WIL.dp = null; WIL.s = G.setup;           // (the animals of the night played last live in other woods)
    try { keptBuild(R, K) } catch (x) { oops('night of the results', x); G.ents = []; G.gibs = []; G.blood = [] }   /* (then the map and the list alone) */ KEPT.made = 1; KEPT.laid = 1; KEPT.K = K;
  } else {
    if (G.R !== R || KEPT.at != R.at) { G.R = R; keptStart() }   // (straight here without a sunrise)
    for (const e of G.ents) fenced('night kept', () => { if (!e.out && alive(e) && e.end) { e.pos = [...e.end.p]; keptStand(e, e.end.y) } });
  }
  /* words */
  /* (whatever fails here is left out: the screen itself always comes, with its buttons) */
  fenced('results', resWords, R);
  fenced('results', endButtons, hist);   /* Play again / Change settings / Back to the lobby / Leave (94-play-flow) */
  const t = $('tbl'); t.textContent = '';
  const row = (i, n, txt, st, mon, me, ok, aw) => {
    const b = el('button', 'rw' + (ok ? ' ok' : ' gone') + (mon ? ' mon' : '') + (aw ? ' aw' : ''));
    const a = el('div', 'ra'); a.append(el('b', null, n + (me ? ' (you)' : '')), el('span', null, txt));
    const g = el('div', 'rs'); for (const [v, l] of st) { const q = el('span'); q.append(el('b', null, String(v)), l ? ' ' + l : ''); g.append(q) }
    b.append(a, g); b.style.animationDelay = (.25 + i * .08) + 's';
    b.setAttribute('aria-pressed', 'false'); t.append(b);
  };
  const say = (f, d) => { try { return f() } catch (x) { oops('results', x); return d } };
  R.P.forEach((p, i) => row(i, cleanName(p.n) || 'Someone', say(() => fate(p, R), ''), say(() => resStats(p), []), 0, p.id == R.me, p.ok, p.aw));
  R.M.forEach((m, i) => row(R.P.length + i, cleanName(m.n) || kindName(m.sk ?? i, resKinds(R)), say(() => monFate(m), ''), say(() => monStats(m), []), 1, m.id == R.me, m.ok, m.aw));
  if (typeof frResults == 'function') fenced('results', frResults, R, hist);   /* the profiles of the people you played with (95-friends) */
  $('end').dataset.w = R.w;
  show('end'); t.scrollTop = 0; fenced('results', endOpen, R, hist);
}
function resStage(dt) {
  if (EN.mode != 'map' || EN.peek || !EN.lit) { fenced('results', endLight_); EN.lit = 1 }   // full morning (92e): bright enough under the trees to see everyone
  fenced('results', rimSkySound, 0, T0);   // (nothing is drawn under the map: whatever the edge of the world still sang ends here, 31e)
  if (EN.mode != 'map' || EN.peek) fenced('night kept', keptLive, dt); fenced('birds', endBirds, dt);
  return endStage(dt);
}
