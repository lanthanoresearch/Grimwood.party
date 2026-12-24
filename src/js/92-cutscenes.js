/* ===== Cutscenes and the results scene =====
   stageCam(dt) is the camera for every phase that is not play: the menu, the sunset intro ('cut'),
   the sunrise at the end of the night ('rise') and the results lineup ('res').
   The sunset keeps the same framing every match, but the sun's place, how far it has set, the mist and
   the clouds come from the match seed, on top of the seeded land and props.
   The sunrise: the sky warms, low sun through the trunks, the mist thins away, and the survivors (or the
   monster, alone at first light) are shown. Then the results. */
function stageCam(dt) {
  if (G.phase == 'menu') return menuCam(dt);
  if (G.phase == 'cut') return cutCam(dt);
  if (G.phase == 'rise') return riseCam(dt);
  return resStage(dt);
}
/* lights (and mist) the stages add to the scene */
function stageLights(LC, parts) {
  if (G.phase == 'menu') menuLights(LC);
  else if (G.phase == 'res') resLights(LC);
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
  const me = G.me, t = G.ct, L = G.cutL || cutLook(0), h = terrainH(6, 1) + 2.25;
  const tl = t + L.late;
  const el = lerp(HZ + .040, HZ - .045, clamp(tl / 8.4)) + L.el;
  setEnv(smooth(5.2, 12.2, tl), el);
  env.sunD = rotY(env.sunD, L.az); if (env.lightD !== env.moonD) env.lightD = rotY(env.lightD, L.az);
  env.fogC = env.fogC.map((v, i) => v * L.mist[i]); env.fd *= L.haze;
  const C0 = mix3([6.2, h, 2.4], [4.6, h - .15, 1.5], smooth(0, 9, t)), D0 = norm(rotY([-1, sin(HZ) + .045 - .02 * smooth(0, 8, t), -.02 - .03 * sin(t * .2)], L.az * .35));
  let fov = lerp(.30, .46, smooth(0, 9.5, t)), cam = C0, D = D0, fade = 1;
  const k = smooth(9.2, CUTL, t);
  if (me && !me.mon) { IN.yaw = -PI / 2; IN.pitch = -.05; const [c, d] = camFor(me, .1); cam = mix3(C0, c, k); D = norm(mix3(D0, d, k)); fov = lerp(fov, .66, k) }
  else if (me) {
    if (t > 11) { if (!CAMV.mj) { CAMV.mj = 1; IN.yaw = atan2(-me.pos[0], -me.pos[2]); IN.pitch = -.05 } [cam, D] = camFor(me, .1); fov = .7 }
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
  const H = store.get('hist', []); H.unshift(R); store.set('hist', H.slice(0, 40));
  if (typeof acctStat == 'function') fenced('account totals', acctStat, R);   // the account's totals (95-friends); never stops the sunrise
  if (typeof lvCred == 'function') fenced('totals of those who left', lvCred, R);   // ...and those of anyone who left part way (94c-leave)
  /* who to show: the survivors around you (or the biggest group), else the monster */
  const live = hunters().filter(e => alive(e) && !e.kst);
  let subj = [], mon = null;
  if (live.length) {
    const me = G.me && live.includes(G.me) ? G.me : null;
    let best = me || live[0], bn = 0;
    if (!me) for (const a of live) { const n = live.filter(b => dist(a.pos, b.pos) < 18).length; if (n > bn) { bn = n; best = a } }
    subj = live.filter(b => dist(best.pos, b.pos) < 18);
  } else {
    mon = monsters().find(alive) || monsters()[0];
    if (mon) subj = [mon];
  }
  if (!subj.length) subj = [G.ents[0]];
  const C = subj.reduce((a, e) => add(a, mul(e.pos, 1 / subj.length)), [0, 0, 0]);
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
  Object.assign(RISE, {t: 0, subj, C, cam0: best, mon, go, live: live.length, shown: 0});
  for (const e of subj) { e.vel = [0, 0, 0]; if (!e.mon) { e.anim = null; e.use = null; e.act = null } }
  G.phase = 'rise'; G.ct = 0;
  show(null); $('hud').hidden = true; $('touch').hidden = true; $('pz').hidden = true;
  /* the pause screen goes with the night (online it ended while you were in it): so does the pause, and the sound that
     stopped when you went away and came back (97-life) comes back for the sunrise, as Resume would have */
  paused = false; if (!LIFE.away) lifeUnmute();
  capShow('', '');
}
function riseCam(dt) {
  const s = RISE; s.t += dt; const t = s.t;
  /* the sky warms and the sun climbs out of the trees */
  const u = smooth(0, 9, t);
  setEnv(lerp(.97, .18, u), lerp(HZ - .07, HZ + .09, smooth(1, 11, t)), true);
  env.fd *= lerp(1.6, .55, smooth(2, 10, t));          // the mist burns off
  env.ex *= lerp(1, 1.12, u);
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
      if (e.lt && e.lt.k == 'torch' && e.lt.lit && t > 6.5 + e.id % 3) { e.lt.lit = 0; FX.parts.length < 400 && part({p: e.lp || e.pos, v: [0, .5, 0], life: 2, s: .15, gr: .3, t: 3, c: [.05, .05, .05, .3]}) }
    }
  }
  /* slow crane up and in */
  const C = add(s.C, [0, 1.15, 0]);
  const c0 = s.cam0 || add(C, [-6, .4, 0]);
  const dir = norm(sub(c0, C)), side = norm(cross(dir, [0, 1, 0]));
  const k = smooth(0, RISEL, t);
  let cam = add(C, add(mul(dir, lerp(dist(c0, C) * 1.15, dist(c0, C) * .82, k)), add(mul(side, lerp(-.9, .6, k)), [0, lerp(-.55, .35, k), 0])));
  cam[1] = max(cam[1], terrainH(cam[0], cam[2]) + .45);
  /* and nobody stands in the camera, whoever they are */
  for (const e of G.ents) { if (!e.pos || e.out) continue; const r = e.mon ? 2.6 : .8, x = cam[0] - e.pos[0], z = cam[2] - e.pos[2], d = hypot(x, z); if (d < r && abs(cam[1] - e.pos[1]) < (e.mon ? 4 : 2.2)) { const q = d > .01 ? 1 / d : 0; cam[0] = e.pos[0] + (q ? x * q : dir[0]) * r; cam[2] = e.pos[2] + (q ? z * q : dir[2]) * r; cam[1] = max(cam[1], terrainH(cam[0], cam[2]) + .45) } }
  const aim = add(C, [0, lerp(-.05, -.4, k), 0]);   // low aim: they sit high in the frame, the caption below
  const D = norm(sub(aim, cam));
  const fade = smooth(0, 1.6, t) * smooth(RISEL, RISEL - 1.2, t);
  if (t > 3.5 && !s.shown) { s.shown = 1; const R = G.R; capShow(riseHead(R), riseLine(R)) }
  if (t > RISEL - 1.6) capHide();
  skipBtn(t < RISEL - 1, () => { s.t = max(s.t, RISEL - 1) });
  if (t >= RISEL) { capHide(); skipBtn(false); resScene(G.R, false) }
  return {cam, D, fov: lerp(.5, .42, k), foc: s.subj[0], fade};
}
/* the results' words; with more than one monster they speak of them all */
const riseHead = R => lvHead(R) || modeHead(R) || (R.w == 'monster' ? 'Nobody left' : R.w == 'people' ? ((R.M || []).length > 1 ? 'The monsters bled out' : 'It bled out') : 'Dawn');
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
addEventListener('keydown', e => { if (!$('bSkip').hidden && (e.code == 'Escape' || e.code == 'Space' || e.code == 'Enter') && (G.phase == 'rise' || G.phase == 'cut')) { e.preventDefault(); $('bSkip').click() } });

/* ---------- results ---------- */
const RS = {R: null, f: -1, x: 0, z: 0, hist: false}, clk = v => floor(v / 60) + ':' + String(floor(v % 60)).padStart(2, '0'), km = v => fmtDist(v);
const fate = (p, R) => {
  if (p.out) return 'Got out at ' + clk(p.out);
  if (p.ok && p.aw) return 'Disconnected, but alive';   // frozen where they stood: they walked out of nothing (94c-leave)
  if (p.ok) {
    const a = 2 - p.lb[0] - p.lb[1], l = 2 - p.lb[2] - p.lb[3], L = [];
    if (a) L.push(a == 2 ? 'both arms' : 'an arm'); if (l) L.push(l == 2 ? 'both legs' : 'a leg');
    const B = p.bk.some((b, i) => b && p.lb[i]);
    return L.length ? 'Survived without ' + L.join(' and ') : B ? 'Survived with broken bones' : p.lf > 85 ? (R && /^(away|esc|lost)$/.test(R.w) ? 'Unhurt, still in the woods' /* nobody walked out of that night */ : 'Walked out without a scratch') : 'Survived, badly cut up';
  }
  return dieTxt({how: p.how, kb: p.kb});
};
const monFate = m => m.aw && m.ok ? 'Disconnected' : m.ok ? m.lf > m.ml * .8 ? 'Barely hurt' : m.lf > m.ml * .4 ? 'Wounded' : 'Nearly dead' : m.lv ? 'Left the game' : 'Killed';
function resStats(p) { const L = []; if (p.sd) L.push([p.sd, 'damage dealt']); if (p.sh) L.push([p.sh, p.sh == 1 ? 'hit landed' : 'hits landed']); L.push([km(p.wl), 'on foot']); if (p.dn) L.push([p.dn, p.dn == 1 ? 'death' : 'deaths']); if (p.ok) L.push([p.lf, 'life left']); else L.push([clk(p.at), 'lasted']); return L }
function monStats(m) { const L = [[m.k, m.k == 1 ? 'kill' : 'kills']]; if (m.k) L.push([clk(m.k1), 'first kill']); if (m.k > 1) L.push([clk(m.k2 - m.k1), 'first to last']); if (m.sl) L.push([m.sl, m.sl == 1 ? 'limb taken' : 'limbs taken']); L.push([m.sd, 'damage dealt'], [km(m.wl), 'covered']); L.push(m.ok ? [m.lf + ' / ' + m.ml, 'life left'] : ['Dead', '']); return L }
/* the end of the night: sunrise first, then the results */
function showEnd() { if (G.phase == 'rise' || G.phase == 'res') return; startRise() }
/* the light the results are shown in: morning if anyone lived, a cold grey dawn if nobody did */
const resLight = R => monWon(R) ? {dk: .5, el: HZ + .03} : {dk: .22, el: HZ + .1};
function resScene(R, hist) {
  RS.R = R; RS.f = -1; RS.hist = hist; RS.x = 0; RS.z = 0; RS.T = null;
  G.phase = 'res'; G.me = null; G.winner = null;
  const code = R.seed || 'DUSK7';
  if (G.worldCode != code) { loadWorld(code, R.opt); G.worldCode = code }
  /* a spot with nothing between the camera and them */
  let bo = -1e9, O = null, y0 = 0;
  for (const r of REGL) {
    if (!/field|dead|lamp/.test(r.t) || hypot(r.x, r.z) > 330) continue;
    for (let k = 0; k < 4; k++) {
      const o = [r.x + (k - 1.5) * 2.5, 0, r.z + (k % 2) * 3]; o[1] = terrainH(o[0], o[2]);
      if (rimDist(o[0], o[2]) > -25) continue;
      for (let a = 0; a < 12; a++) {
        const y = a / 12 * TAU, f = [sin(y), 0, cos(y)], sd = [cos(y), 0, -sin(y)];
        let q = 0; for (const u of [-2.4, 0, 2.4, 4.5]) q += sweep(add(o, add(mul(sd, u), [0, 1.1, 0])), add(o, add(mul(f, 9), add(mul(sd, u * .6 + 1.5), [0, 1.7, 0]))), .9);
        let tr = 0; treesNear(o[0] - f[0] * 1.2, o[2] - f[2] * 1.2, t => { if (hypot(t.x - o[0] + f[0] * 1.2, t.z - o[2] + f[2] * 1.2) < 3.4 + t.r) tr++ });
        /* facing the sunrise a little: the light falls across them */
        const sc = q - tr * 1.2 - abs(terrainH(o[0] + f[0] * 4, o[2] + f[2] * 4) - o[1]) * .5 - (structAt(o[0], o[2]) ? 3 : 0) + .4 * max(0, f[0]);
        if (sc > bo) { bo = sc; O = o; y0 = y }
      }
    }
  }
  if (!O) { O = [0, terrainH(0, 0), 0]; y0 = 0 }
  RS.O = O; RS.yaw = y0;
  const at = (x, z) => { const X = O[0] + cos(y0) * x + sin(y0) * z, Z = O[2] - sin(y0) * x + cos(y0) * z; return [X, terrainH(X, Z), Z] };
  const n = R.P.length, E = []; RS.at = [];
  /* the dead lie in front, everyone still breathing stands behind them */
  const dead = R.P.filter(p => !p.ok).length, live = n - dead; let di = 0, li = 0;
  const sd_ = min(1.9, 5.4 / max(1, dead)), sl_ = 1.05;
  RS.W = max(2.6, (dead - 1) * sd_ + 1.9, (live - 1) * sl_ + 1.2, R.M.length > 1 ? 5 * (R.M.length - 1) : 0);
  G.blood = [];
  R.P.forEach((p, i) => {
    const x = p.ok ? (li++ - (live - 1) / 2) * sl_ : (di++ - (dead - 1) / 2) * sd_, e = mkHunter({id: p.id, ap: cleanAp(p.ap), name: p.n});
    e.pos = at(x, p.ok ? legs({limb: p.lb, brk: p.bk}) < 2 ? .9 : .1 : 1.7); e.yaw = e.look = y0 + (i % 3 - 1) * .14; e.lt = null;
    e.limb = [...p.lb]; e.brk = [...p.bk]; e.wound = [...p.wd]; e.cut = p.lb.map(b => b ? 0 : 1); e.gore = p.g; e.belt = 1; e.life = p.ok ? max(8, p.lf) : 0;
    e.helm = p.hm ? {id: 900 + i, k: 'helm'} : null; e.nvg = p.nv ? {id: 920 + i, k: 'nvg'} : null;
    if (p.tl && p.ok && arms(e)) e.tool = {id: 940 + i, k: p.tl, ammo: 0, use: 0};
    refreshHold(e); RS.at.push([...e.pos]);
    for (let k = 0; k < 8; k++) e.rig.update(e, .033, surf);
    if (!p.ok) {
      e.headless = p.hl; if (p.tn) { e.torn = [0, -.02, 0]; e.tornG = 1 }
      /* (someone who left the game: no blood that was not theirs already, 94c-leave) */
      const left = p.how == 'left'; if (!left) e.gore = 1;
      e.state = 'dead'; e.deadDir = i % 2 ? 1 : -1; e.fallK = [(random() - .5) * 1.2, 0, (random() - .5) * 1.2]; if (!left) pool(e.pos, .5);
      for (let k = 0; k < 75; k++) { e.rig.update(e, .033, surf); e.deadT = (e.deadT || 0) + .033 }
      e.frozen = 1; const P = e.rig.w; if (!left) pool(P.che || e.pos, /bled|half|head|neck/.test(p.how) ? 1.1 : .7);
    } else if (legs(e) < 2) { e.state = 'crawl'; e.prone = 0; for (let k = 0; k < 20; k++) e.rig.update(e, .033, surf) }
    else if (p.wd.some(v => v > .1)) pool(e.pos, .25);
    E.push(e);
  });
  R.M.forEach((m, i) => {
    const e = mkMonster({id: m.id, pos: at((i - (R.M.length - 1) / 2) * 5 + (R.M.length < 2 ? 1.6 : 0), -9 - i), yaw: y0, life: m.lf || 1, maxLife: m.ml, skin: m.sk});
    e.look = y0; e.gore = m.g; e.vel = [0, 0, 0]; RS.at.push([...e.pos]);
    for (let k = 0; k < 6; k++) e.rig.update(e, .033, surf);
    E.push(e);
    if (!m.ok) { e.pos[1] -= 60; e.rig.first = 1; e.rig.update(e, .033, surf) }
  });
  G.blood.forEach(b => b.k = 1); G.ents = E; G.gibs = [];
  /* words */
  const s = R.P.filter(p => p.ok).length;
  $('ek').textContent = new Date(R.at).toLocaleDateString(undefined, {weekday: 'long', day: 'numeric', month: 'long'}) + ' · ' + clk(R.t) + (R.len ? ' of ' + clk(R.len) : '') + (R.md && R.md.m && MODES[R.md.m] ? ' · ' + MODES[R.md.m].n : '');
  $('et').textContent = riseHead(R);
  $('es').textContent = riseLine(R);
  endButtons(hist);   /* Play again / Change settings / Back to the lobby / Leave (94-play-flow) */
  const t = $('tbl'); t.textContent = '';
  const row = (i, n, txt, st, mon, me, ok, aw) => {
    const b = el('button', 'rw' + (ok ? ' ok' : ' gone') + (mon ? ' mon' : '') + (aw ? ' aw' : ''));
    const a = el('div', 'ra'); a.append(el('b', null, n + (me ? ' (you)' : '')), el('span', null, txt));
    const g = el('div', 'rs'); for (const [v, l] of st) { const q = el('span'); q.append(el('b', null, String(v)), l ? ' ' + l : ''); g.append(q) }
    b.append(a, g); b.style.animationDelay = (.25 + i * .08) + 's';
    b.onclick = () => { RS.f = RS.f == i ? -1 : i; t.querySelectorAll('.rw').forEach((x, k) => x.setAttribute('aria-pressed', k == RS.f)) };
    b.setAttribute('aria-pressed', 'false'); t.append(b);
  };
  R.P.forEach((p, i) => row(i, cleanName(p.n) || 'Someone', fate(p, R), resStats(p), 0, p.id == R.me, p.ok, p.aw));
  R.M.forEach((m, i) => row(R.P.length + i, cleanName(m.n) || monName(m.sk ?? i, R.M.length), monFate(m), monStats(m), 1, m.id == R.me, m.ok, m.aw));
  if (typeof frResults == 'function') frResults(R, hist);   /* Add friend on the people you played with (95-friends) */
  $('end').dataset.w = R.w;
  show('end');
}
function resCam(dt) {
  const asp = canvas.clientWidth / max(1, canvas.clientHeight), pt = asp < .9, f = [sin(RS.yaw), 0, cos(RS.yaw)], sd = [cos(RS.yaw), 0, -sin(RS.yaw)], fo = .42, hy = pt ? fo * 1.18 : fo, hx = pt ? hy * asp : fo * asp;
  const O = RS.O; let T = O, ds, hh = 1.0; const W = RS.W;
  if (RS.f < 0) { ds = max(W / 2 / (hx * (pt ? 1 : .56)), 4.2) + .4; hh = 1.2 }
  else {
    const e = G.ents[RS.f], P = e.rig.w;
    T = e.state == 'dead' && P.pel ? [P.pel[0], terrainH(P.pel[0], P.pel[2]), P.pel[2]] : e.pos;
    if (e.mon) T = RS.O;
    hh = e.mon ? 1.7 : e.state == 'ok' ? .95 : .35; ds = e.mon ? 5.2 : e.state == 'ok' ? 2.9 : 2.8;
  }
  const k = 1 - exp(-4 * dt);
  if (!RS.T) { RS.T = [...T]; RS.ds = ds * 1.25; RS.h = hh + .4 }
  RS.T = mix3(RS.T, T, k); RS.ds = lerp(RS.ds, ds, k * .8); RS.h = lerp(RS.h, hh, k);
  const ox = pt ? 0 : .46 * hx * RS.ds, oy = pt ? -.42 * hy * RS.ds : 0;
  const aim = add(RS.T, add(mul(sd, ox), [0, RS.h + oy, 0]));
  const up = RS.f >= 0 && G.ents[RS.f].state != 'ok' ? 1.1 : .35; RS.u = lerp(RS.u ?? up, up, k);
  const drift = sin(T0 * .11) * .25;
  const cam = add(aim, add(mul(f, RS.ds), add(mul(sd, drift), [0, RS.u, 0]))); cam[1] = max(cam[1], terrainH(cam[0], cam[2]) + .3);
  return [cam, norm(sub(aim, cam)), fo];
}
function resStage(dt) {
  const L = resLight(RS.R || {w: 'dawn'});
  setEnv(L.dk, L.el, true);
  const [cam, D, fov] = resCam(dt);
  for (const e of G.ents) if (e.state != 'dead') { e.look = e.yaw + .22 * sin(T0 * .3 + e.id * 2); e.pitch = .04 * sin(T0 * .45 + e.id); if (e.mon) e.eye = .3 + .15 * sin(T0 * .6) }
  return {cam, D, fov, foc: G.ents[max(0, RS.f)] || G.ents[0], fade: 1};
}
function resLights(LC) {
  const f = [sin(RS.yaw), 0, cos(RS.yaw)], sd = [cos(RS.yaw), 0, -sin(RS.yaw)], C = RS.O, k = RS.R && monWon(RS.R) ? .7 : .35;
  LC.push({p: add(C, add(mul(f, 4.2), add(mul(sd, 2.6), [0, 2.8, 0]))), c: mul([34, 25, 17], k), r: 12});
  LC.push({p: add(C, add(mul(f, 3.2), add(mul(sd, -3.6), [0, 2.2, 0]))), c: mul([11, 11.5, 13], k), r: 12});
  LC.push({p: add(C, add(mul(f, -3.4), add(mul(sd, -3), [0, 3.2, 0]))), c: mul([9, 13, 19], k * 1.4), r: 8});
}
