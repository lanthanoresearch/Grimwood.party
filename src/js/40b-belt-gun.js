/* ===== The legendary gun (docs/work/gear-rules.md, owner message 134) =====
   A heavy automatic gun with a belt of a hundred rounds in a drum on its side. Most nights there is none in the woods;
   when there is one, it lies in one of the old crates, a good way from where everybody starts (gunCrates, gunInCrate), and somebody
   has circled roughly where on the paper maps (39q rareMarks).
   Every round is worse than a revolver's, so whoever holds it owns the woods until the belt is empty (owner message 244),
   and the creature knows it (mgDread). No other ammunition fits.
   It climbs and wanders while it fires, turns slowly, needs both hands and is heard all over the woods.

   Who does what: the host counts the rounds, picks where each goes and does the harm (mgStep); the wire only carries
   whether it is firing (packEnt fi). Every page plays the rounds itself: flash, light, sound, smoke, brass, belt and
   what they hit (mgFx), so ten rounds a second cost the network nothing. One quiet 'shot' event a second tells
   the animals, the ears of the AI and the creature's map how loud it is.
   What it looks like is in 40c-belt-gun-mesh. */
const MG = {
  rate: .1,          // seconds from round to round
  hit: 150,          // what one round does to the creature: more than a revolver's (owner message 244)
  man: 85,           // and to a person's body (the head kills; an arm or a leg: 40e)
  raise: .3,         // how long the hands need before the first round
  climb: .0085, wander: .0092, // how far the view goes with each round, radians
  spread: .011, hot: .034,     // how far rounds stray: the first, and this much more in a long burst
  far: 230,            // it is never nearer to the start than this
  near: 420,         // and the crates are not further out than this (they lay 900 m away, by the edge of the map: owner message 475)
};
GUNS.lmg = {cap: 100, cd: MG.rate, one: 'round', many: 'rounds', auto: 1};
GUN_R.lmg = 90; MON_GUN.lmg = MG.hit; TWO.lmg = 1; NAMES.lmg = 'Gatling gun';
WPN.lmg = {d: 24, r: 2.2, t: 1.3}; THROWD.lmg = 20; MON_MELEE.lmg = 14; MON_THROW.lmg = 8;
ROD.lmg = [.55, .055, .2];
CARRY.lmg = {name: 'Gatling gun', mass: 11, spd: .84, sta: .8, noise: .12};
/* it takes two hands, and stays where it is without them */
const mgHeld = e => !!(e && e.tool && e.tool.k == 'lmg'), mgLive = e => mgHeld(e) && e.tool.ammo > 0;
const mgNo = (e, it) => it.k == 'lmg' && arms(e) < 2;

/* ---------- on the host: rounds ---------- */
/* one step of whoever holds it; true: the gun has the hands, nothing else is done with them this step */
function mgStep(e, I, dt) {
  if (!mgHeld(e)) return false;
  if (arms(e) < 2 && !e.act) { dropItem(e, 'tool'); return true }
  const t = e.tool, on = I.hf && t.ammo > 0 && canUse(e) && !e.use && !e.act && !(e.dis > 0) && !(e.stum > .4) && !e.lt && !e.wsw;
  e.mgR = on ? (e.mgR || 0) + dt : 0;
  e.mgH = clamp((e.mgH || 0) + (on ? dt * .55 : -dt * .9));      // how hot the burst has run: it strays more and more
  if (!on) { if (e.mgD) mgPay(e); return t.ammo > 0 }
  e.aim = true;
  if (e.mgR < MG.raise * (2 - min(1.3, strOf(e)))) return true;
  e.mgC = (e.mgC || 0) + dt;
  while (e.mgC >= MG.rate - 1e-4 && t.ammo > 0) { e.mgC -= MG.rate; mgFire(e, t) }
  if (t.ammo <= 0) { if (e.mgD) mgPay(e); itemDirty(t) }
  return true;
}
function mgFire(e, t) {
  t.ammo--; e.shotT = e.mgT = G.t; e.cd = MG.rate;
  e.yaw = dampA(e.yaw, e.look, 20, MG.rate);
  /* a person's own view climbs on their page (mgKick) and so does where they aim; whoever has no page climbs here */
  if (e.ai && !e.human) e.pitch = min(1, e.pitch + .05 * e.mgH);
  const o = add(e.pos, [0, e.state == 'crawl' || e.prone ? .4 : eyeY(e, 1.45), 0]), d = mgDir(e, aimFrom(e, o)/* to the dot: 40b-aim-turn */, random), R = GUN_R.lmg;
  let best = null, bt = solidRay(o, d, R) ?? R;
  for (const m of monsters()) {
    if (!alive(m)) continue;
    const [q, k] = monRay(m, o, d, .55);
    if (q && k < bt + .2) { best = m; bt = k }
  }
  const hp = ffOn() ? shotHit(e, o, d, bt, false) : null;
  const wa = wilRay(o, d, hp ? hp.t : bt, .04); if (wa) wilHurt(wa, 26, e, d, .5);   // an animal in the way (88w)
  else if (hp) mgPerson(e, hp, d);
  else if (best) {
    if (e.mgV !== best.id) mgPay(e);
    e.mgV = best.id; { const pt = monPart(best, o, d); e.mgD = (e.mgD || 0) + monShotD(best, MG.hit, pt); e.mgF = (e.mgF || 0) | (pt == 'head' || pt == 'torso' ? 1 : 0) } e.mgN = (e.mgN || 0) + 1; if (e.mgN >= 3) mgPay(e);
  }
  /* how loud it is: animals, the AI's ears and the creature's map, once a second */
  if (G.t - (e.mgL ?? -9) > 1) { e.mgL = G.t; emit('shot', {p: add(e.pos, [0, 1.3, 0]), id: e.id, bg: 1}) }
  G.lastShot = {p: [...e.pos], t: G.t};
}
/* its harm goes to the creature three rounds at a time: ten flinches a second would be ten events a second */
function mgPay(e) {
  const m = G.ents.find(x => x.id == e.mgV), f = e.mgF, d0 = e.mgD, d = m && !f ? min(d0, max(0, m.life - 1)) : d0; e.mgD = e.mgN = e.mgF = 0; e.mgV = null;/* (arms and legs alone never take the last of it: 40e) */
  if (m && d) hurtMon(m, d, e, 'lmg');
}
function mgPerson(e, hp, d) {
  const h = hp.h; friendly(e, h); h.killer = e.id; h.fallK = mul(d, 1.2);
  if (hp.part == 'head') { shotPerson(h, 'head', 0, e, false); return }
  achNote(e, 'sp', {t: h.id}); if (hp.part == 'torso') blowTo(h, MG.man, e, 'shot'); else shotLimb(h, hp.part, MG.man, e, false);
}
/* where a round goes: straighter lying down or crouched, wilder on the move and in a long burst */
function mgDir(e, base, rnd) {
  const low = e.prone || e.state == 'crawl' ? .45 : e.crouch ? .72 : 1;
  const s = (MG.spread + MG.hot * (e.mgH || 0)) * low + (e.vel && hypot(e.vel[0], e.vel[2]) > .5 ? .03 : 0) + (typeof shakeAim == 'function' ? shakeAim(e) : 0);
  return norm(add(base, [(rnd() - .5) * 2 * s, (rnd() - .5) * 2 * s, (rnd() - .5) * 2 * s]));
}
/* in the creature's hands there is only room for a short burst into its face */
function mgClose(t) { const n = min(6, t.ammo + 1); t.ammo -= n - 1; return n * MG.hit }
/* The creature is terrified of it: at the first burst it hears, or the moment it sees one with rounds left pointed its
   way, it lets go of whatever it was at and runs, far, with the trunks between. It comes nowhere near again while there
   are rounds in the belt, and looks for people who stand away from it. Only from behind, unseen, with the gun silent, does
   it dare. (50-ai monAI; set: its change of mind) */
const DREAD = {hear: 180, see: 85, for: 30, keep: 60};
function mgDread(m, A, H, set) {
  let o = null, bd = 1e9, loud = false;
  for (const h of H) {
    if (!mgLive(h) || m.state == 'hold' && m.vic == h.id) continue;
    const d = dist(h.pos, m.pos), fires = G.t - (h.mgT ?? -9) < 1.2, K = A.know.get(h.id);
    const faces = dot(dirOf(h.look), norm([m.pos[0] - h.pos[0], 0, m.pos[2] - h.pos[2]])) > -.1;
    if ((fires && d < DREAD.hear || K && K.q == 2 && G.t - K.t < 1.5 && faces && d < DREAD.see) && d < bd) { bd = d; o = h; loud = fires }
  }
  if (o) {
    const fresh = !(A.dread > G.t); A.dread = G.t + DREAD.for * (loud ? 1.6 : 1); A.dreadP = [...o.pos]; aiBad(A, 'h' + o.id, DREAD.for);
    if (fresh) { emit('snd', {n: 'mdown', p: m.pos, id: m.id}); A.sel = 0 }
    if (A.mode != 'flee' || fresh) set('flee', {hurt: 0, fa: atan2(m.pos[0] - o.pos[0], m.pos[2] - o.pos[2]), pt: null});
    A.rest = max(A.rest, loud ? 34 : 18);
  } else if (A.dread > G.t && dist2(A.dreadP, m.pos) < DREAD.keep * 2) {/* not far enough yet */
    if (A.mode != 'flee') set('flee', {fa: atan2(m.pos[0] - A.dreadP[0], m.pos[2] - A.dreadP[2]), pt: null}); else if (A.mt > 8) A.mt = 1;
  }
  /* those who stand beside the gun are as good as out of reach */
  if (A.dread > G.t) for (const h of H) if (dist2(h.pos, A.dreadP) < 22) aiBad(A, 'h' + h.id, 4);
  return A.dread > G.t;
}
/* an AI hunter fires in bursts and lets it settle in between, never through a friend */
function mgAI(e, A, I, err, tp) {
  if (!mgLive(e)) return false;
  const k = G.t + e.id * .37, o = add(e.pos, [0, 1.4, 0]), d = aimDir(e), D = dist(e.pos, tp);
  const friend = hunters().some(h => { if (h === e || !alive(h)) return false; const [q, t] = raySeg(o, d, add(h.pos, [0, .2, 0]), add(h.pos, [0, 1.7, 0])); return q < .8 && t < D });
  /* somebody in the way: a few steps to the side they are not on */
  if (friend) { const h = hunters().find(h => h !== e && alive(h) && dist(h.pos, e.pos) < D) || e, w = sub(h.pos, e.pos), sd = w[0] * d[2] - w[2] * d[0] > 0 ? -1 : 1; I.mx = d[2] * sd; I.mz = -d[0] * sd }
  I.aim = 1; I.hf = err < .16 && !friend && A.threat && G.t - A.threat.t < .7 && k % 2.6 < 1.7 ? 1 : 0; return true;
}
/* how much of a turn of the mouse or the thumb comes through with it in the hands */
const mgTurn = e => mgHeld(e) ? e.tool.ammo > 0 && (MGL.get(e.id) || {}).on ? .5 : .68 : 1;

/* ---------- the crates it can lie in (22-props puts them down; they are always there) ---------- */
let GCRATES = [];
/* R: the world's own random numbers. One stands by a building, a wreck or a camp, the others out in the trees next to
   a fire that went out years ago */
function gunCrates(R, spot, sites, free, slope) {
  GCRATES = [];
  /* (a night with an older mark, 20c: where they always were, for the pages from before) */
  const near = XS.v >= 4 ? MG.near : 1e5, out = s => max(near, hypot(s.x, s.z));
  /* (from mark 5 on each stands behind a building somewhere, far from the others, anywhere but the last stretch to the edge: owner message 491) */
  if (XS.v > 4) {
    const L = sites.filter(s => HOUSE[s.t] && hypot(s.x, s.z) > 190 && hypot(s.x, s.z) < 760 && rimDist(s.x, s.z) < -140).sort((a, b) => hsh(a.i, a.j, 88) - hsh(b.i, b.j, 88));
    for (const D of [520, 320, 0]) for (const s of L) {
      if (GCRATES.length > 2) return; if (GCRATES.some(c => hypot(c.x - s.x, c.z - s.z) < max(D, 60))) continue;
      for (let k = 0; k < 14; k++) { const a = R() * TAU, d = (s.R || 8) + 3 + R() * 5, x = s.x + sin(a) * d, z = s.z + cos(a) * d; if (free(x, z, 1.2) && slope(x, z) < (k < 9 ? .5 : 1.1)) { GCRATES.push(addProp('gcrate', x, z, R() * TAU)); break } }
    }
    if (GCRATES.length) return;
  }
  const add_ = (x, z) => { const p = addProp('gcrate', x, z, R() * TAU); GCRATES.push(p) };
  const S = sites.filter(s => s.t != 'lamp' && hypot(s.x, s.z) > MG.far + 20).sort((a, b) => out(a) - out(b) || hsh(a.i, a.j, 88) - hsh(b.i, b.j, 88));
  for (const s of S) { let ok = 0; for (let k = 0; k < 14 && !ok; k++) { const a = R() * TAU, d = (s.R || 8) + 6 + R() * 5, x = s.x + sin(a) * d, z = s.z + cos(a) * d; if (hypot(x, z) > MG.far && free(x, z, 1.2) && slope(x, z) < (k < 9 ? .5 : 1.1)) { add_(x, z); ok = 1 } } if (ok) break }
  for (let k = 0; k < 2; k++) {
    let s = null; for (let i = 0; i < 24 && !s; i++) { const q = spot(MG.far + 20, min(near, max(MG.far + 60, WORLD_R - 150)), 4, 20); if (q && slope(q[0], q[1]) < (i < 18 ? .5 : 1)) s = q }
    if (!s) continue; add_(s[0], s[1]);
    const a = R() * TAU, x = s[0] + sin(a) * 2.9, z = s[1] + cos(a) * 2.9; if (free(x, z, .2) || slope(x, z) < 1.2) addProp('fireCold', x, z, a);
  }
}
/* it stands on the highest ground under it, so that no grass comes up through its floor; its lowest boards reach down
   into the slope (40c) */
const crateY = p => { let y = -1e9; for (const x of [-.3, 0, .3]) for (const z of [-.66, -.33, 0, .33, .66]) { const q = pW(p, x, z); y = max(y, terrainH(q[0], q[1])) } return y - .012 };
/* how many of the legendary things lie out there in a night (opt.leg, in the order it is shown): one setting for the gun, the suit and the
   goggles together (owner message 479; which of them: 39q rareSet). 1 is what a game has unless its host says otherwise */
const MG_ODDS = [[0, 0, 'Off'], [3, .35, 'Very rare'], [1, 1.25, 'Rare'], [4, 2, 'Often'], [2, 3, 'All']];
const mgOdds = o => (MG_ODDS.find(x => x[0] == (o.rr ?? o.leg ?? 1)) || MG_ODDS[2])[1];
/* is this a night with the gun? By the world's own number, so everybody's page says the same */
const mgLuck = o => rareSet(o).includes('lmg');
/* for the night's setup as it is sent: leg says yes (2) or no (0) to the gun, which every page knows how to read, one from before too;
   rr: the host's choice itself */
function legNow(o, code) { const s = SEED; SEED = codeSeed(code); try { return mgLuck(o) ? 2 : 0 } finally { SEED = s } }
/* what lies in them this night: once in a great while the gun (mgLuck), else something small */
function gunInCrate(o, put) {
  if (!GCRATES.length) return;
  const n = mgLuck(o) ? floor(hsh(SEED & 4095, 5, 78) * GCRATES.length) : -1;
  GCRATES.forEach((c, i) => {
    const at = (x, z, y) => { const w = pW(c, x, z); return [w[0], c.y + y, w[1]] };
    if (i == n) put('lmg', at(0, -.06, .2), {ammo: GUNS.lmg.cap, yaw: c.yaw, d: [sin(c.yaw), 0, cos(c.yaw)]});
    else { const q = hsh(i, SEED & 4095, 79); q < .4 ? put('med', at(0, .1, .2), {}) : q < .7 ? put('tq', at(0, -.2, .2), {}) : q < .85 && put('flash', at(.02, 0, .2), {}) }
  });
}

/* ---------- on every page: what the rounds look and sound like ---------- */
const MGL = new Map();                       // by person: {on, t, n (rounds so far), h (hot), air (since it stopped)}
const MGS = [];                              // empty cases and links in the air and on the ground
const mgFlow = new Map();                    // whose belt has moved how far (0..1 of a round)
/* is it firing? the host knows; your own page does not wait for the host to answer your finger */
function mgFiring(e, L, dt) {
  if (!mgLive(e) || !alive(e)) { L.w = 0; return false }
  if (e === G.me && !e.ai) { L.w = IN.d.auto && canUse(e) && !e.act && !e.use && !paused ? L.w + dt : 0; return G.host ? G.t - (e.mgT ?? -9) < .15 : L.w > MG.raise }
  return G.host ? G.t - (e.mgT ?? -9) < .15 : !!e.fi;
}
/* where the gun is in the world: its middle, from the fist round its grip (15g-grip GRIPS), and its axes (x left, y up, z
   where it points) */
function mgFrame(e) {
  const W = e.rig && e.rig.w, i = e.hold && e.hold[1] && e.hold[1].r == 'tool' ? 'R' : 'L'; if (!W || !W['ha' + i]) return null;
  const z = norm(W['gr' + i] || aimDir(e)), x = norm(cross([0, 1, 0], z)), y = cross(z, x), c = mul(GRIPS.lmg.c, e.rig.k || 1), p = sub(W['ha' + i], add(mul(x, c[0]), add(mul(y, c[1]), mul(z, c[2]))));
  return {p, x, y, z, at: q => add(p, add(mul(x, q[0]), add(mul(y, q[1]), mul(z, q[2]))))};
}
function mgFx(dt) {
  for (const e of G.ents) {
    if (e.mon) continue; let L = MGL.get(e.id);
    if (!mgHeld(e) && !L) continue; if (!L) MGL.set(e.id, L = {on: 0, t: 0, n: 0, h: 0, air: 9, w: 0, k: [0, 0]});
    const on = mgFiring(e, L, dt), F = (on || L.air < 3) && mgFrame(e);
    /* the barrels: they wind up the moment the trigger is pulled and run down after it. (3.2 turns a second: faster, and six of them seem to stand still) */
    { const go = on || mgLive(e) && L.w > 0 || G.host && e.mgR > 0, w0 = L.sw || 0; L.sw = go ? min(20, w0 + dt * 60) : max(0, w0 - dt * 11); L.sa = ((L.sa || 0) + L.sw * dt) % TAU;
      if (go && !L.go) sfx('mgspin', e.pos, .5, {mine: e === G.me}); if (!go && L.go) sfx('mgslow', e.pos, .45, {mine: e === G.me}); L.go = go }
    if (on || L.fl) mgGlow(e, L, F, on, dt);
    L.h = clamp(L.h + (on ? dt * .5 : -dt * .35)); if (e === G.me && !G.host) e.mgH = L.h;
    if (!on) {
      if (L.on && F) sfx('mgend', F.at([0, 0, .8]), .35 + .65 * min(1, L.n / 12), {mine: e === G.me});
      L.on = 0; L.air += dt; if (L.n && L.air > .05) L.n = 0;
      if (e === G.me) mgSettle(L, dt);
      /* the barrel smokes on for a while */
      if (F && L.h > .15 && L.air < 3 && random() < dt * 14 * L.h) part({p: F.at([0, .05, .5 + .3 * random()]), v: [(random() - .5) * .08, .28 + .2 * random(), (random() - .5) * .08], life: 1.3 + random(), s: .02, gr: .1, t: 3, c: [.05, .05, .052, .3 * L.h]});
      continue;
    }
    L.air = 0; if (!L.on) { L.on = 1; L.t = MG.rate }
    L.t += dt; let c = 0; while (L.t >= MG.rate && c++ < 2) { L.t -= MG.rate; if (F) mgRound(e, L, F) } if (L.t > MG.rate) L.t = 0;
  }
  mgBrassStep(dt);
}
/* the light of the burst on the woods round it. It carries over from round to round: it leaps with each one and sinks
   to half before the next, never to nothing, or the whole picture would flip between night and day ten times a second */
function mgGlow(e, L, F, on, dt) {
  const calm = S.calm, lo = calm ? .8 : .52;
  L.fl = max(on && L.n ? lo : 0, (L.fl || 0) * exp(-dt * (on ? 9 : 16))); if (L.fl < .03 || !F) { L.fl = 0; return }
  const k = L.fl * (calm ? .45 : .85), p = F.at([0, MGAXIS, 1.12]);
  if (!L.gl || !FX.lights.includes(L.gl)) FX.lights.push(L.gl = {r: 46});
  Object.assign(L.gl, {p, c: [74 * k, 45 * k, 19 * k], t: .05});
}
/* how it is held: in both hands, always. The right one has the grip beside the hip, the left one the wood under the
   barrels, and the body stands turned a little away from it (mgBlade), so that the far arm reaches. Carried, it points
   ahead and a little down across the front; fired from the hip it points where you look; lying down its butt is in the
   shoulder. Through your own eyes it is up in the lower corner of the view (nearer the middle on a narrow screen), always
   in sight. o: from 11-rig, the chest P.che, the way they aim D and face fw, left lf, the side sg, what the walk does sw,
   bob, run */
function mgHold(e, o) {
  const {P, D, fw, lf, sg, gun, fpv, sw, bob, run} = o, j = .16 * mgJolt(e), rt = mul(lf, sg), low = e.prone || e.state == 'crawl';
  if (fpv && !low) {
    const as = clamp(canvas.clientWidth / max(1, canvas.clientHeight) / 1.6, .6, 1), up = norm(cross(cross(D, [0, 1, 0]), D)), E = add(P.hea, [0, .115 * sizeOf(e), 0]);
    const at = (f, r, u) => add(E, add(mul(D, f), add(mul(rt, r * as), mul(up, u))));
    return gun ? {t: at(.43 - .07 * j, .165, -.185 + .012 * j), grip: norm(add(add(D, mul(up, j * .35)), mul(rt, -.05 * as))), pole: add(mul(rt, .9), [0, -.6, 0])}
      : {t: add(at(.42 + sw * .02, .165, -.205), [0, bob * .3, 0]), grip: norm(add(D, add(mul(rt, -.34 * as), mul(up, -.10 + .04 * run * sw)))), pole: add(mul(rt, .9), [0, -.7, 0])};
  }
  if (gun && low) return {t: add(P.che, add(mul(D, .305 - .09 * j), add(mul(rt, .115), [0, .045, 0]))), grip: norm(add(D, [0, j * .5, 0])), pole: add(mul(rt, .8), [0, -.7, 0])};
  const fat = .04 * (e.fat || 0), out = add(add(mul(rt, .25), [0, -1, 0]), mul(fw, -.55));
  if (gun) return {t: add(add(P.che, mul(fw, .15 - .09 * j)), add(mul(rt, .23 + fat), [0, -.09, 0])), grip: norm(add(add(D, mul(rt, -.06)), [0, j * .5, 0])), pole: out};
  return {t: add(add(P.che, mul(fw, .16 + sw * .02)), add(mul(rt, .255 + fat), [0, -.105 + .02 * run + bob * .4, 0])), grip: norm(add(fw, add([0, -.14 + .05 * sw * run, 0], mul(rt, -.46)))), pole: out};
}
/* how far the body is turned away from it, radians: more while it fires */
const mgBlade = e => mgHeld(e) && e.state == 'ok' && !e.prone && !e.fpv && !e.use && !e.act ? e.aim ? .86 : .72 : 0;
/* one round on this page */
function mgRound(e, L, F) {
  L.n++; mgFlow.set(e.id, G.t);
  const mine = e === G.me, mz = F.at([0, MGAXIS + .024, .885]), cam = CAMV.pos || mz, D = dist(mz, cam);
  sfx('mg', mz, 1, {mine});
  if (D > 220) return;
  /* the flash: a star out of the brake's slots, and for a moment the woods round it */
  L.fl = 1;   // (the light itself: mgGlow)
  const lit = (q, s, h) => part({p: q, v: mul(F.z, .8), life: .05, s, t: 0, c: [34 * h, 17 * h, 5 * h, .9]});
  lit(mz, .06, 1); const far_ = .14 + .16 * random(), tilt = random() * TAU;
  for (let i = 1; i <= 6; i++) lit(madd(mz, F.z, far_ * i / 6), .088 * (1 - i / 8.5), 1 - i * .13);
  for (let k = 0; k < 5; k++) { const a = tilt + k / 5 * TAU, w = add(add(mul(F.x, cos(a)), mul(F.y, sin(a))), mul(F.z, .35)), l = .06 + .09 * random(); for (let i = 1; i <= 3; i++) lit(madd(mz, w, l * i / 3), .046 * (1 - i / 4.6), .8 - i * .2) }
  if (L.n % 2) part({p: madd(mz, F.z, .2), v: add(mul(F.z, 1.6 + random()), [0, .25, 0]), life: .8 + .5 * random(), s: .06, gr: .55, t: 3, c: [.075, .072, .07, .17]});
  if (D < 40) mgBrass(F, e);
  if (mine) mgKick(e, L);
  /* where it goes. The host's own dice decide what is hit; these only show dirt, bark and water where one like it lands */
  const o = add(e.pos, [0, e.state == 'crawl' || e.prone ? .4 : eyeY(e, 1.45), 0]), d = mgDir(e, aimFrom(e, o), random), R = GUN_R.lmg;
  let far = R, mon = false; for (const m of monsters()) if (alive(m)) { const as = skinIs(m), [q, k] = raySeg(o, d, ...(as ? [add(m.pos, [0, .5, 0]), add(m.pos, [0, 1.6, 0])] : monCol(m))); if (q < (as ? .35 : .55) && k < far) { far = k; mon = true } }
  const wall = solidRay(o, d, far), hit = wall ?? (mon ? far : null);
  /* every fourth round burns: a thread of light to where it lands */
  if (L.n % 4 == 1) { const Z = min(hit ?? R, 70); for (let i = 0; i < 7; i++) part({p: madd(mz, d, max(.5, Z * (i + random()) / 7)), v: mul(d, 60), life: .04, s: .035 + .02 * (i / 7), t: 2, c: [9, 3.2, .8, .8]}) }
  if (hit != null) mgImpact(o, d, hit, wall == null, cam);
}
function mgImpact(o, d, t, flesh, cam) {
  let p = madd(o, d, t); if (dist(p, cam) > 75) return;
  const w = waterAt(p[0], p[2]), back = mul(d, -1);
  if (w != null && p[1] < w - .02 && d[1] < -.01) { t = max(.5, (w - o[1]) / d[1]); p = madd(o, d, t); wSplash(p[0], w, p[2], .22 + .12 * random()); for (let i = 0; i < 4; i++) part({p, v: [(random() - .5) * .7, 1.6 + 1.6 * random(), (random() - .5) * .7], g: 9.8, life: .6, s: .02 + .02 * random(), t: 3, c: [.09, .1, .11, .5]}); return }
  if (flesh) return;                         // the creature bleeds by the host's word (hitm)
  const q = madd(p, back, .06);
  if (p[1] - terrainH(p[0], p[2]) < .1) {    // earth: a spurt of dirt and a little dust
    for (let i = 0; i < 5; i++) part({p: q, v: [(random() - .5) * 1.1 + back[0] * .6, 1.2 + 1.9 * random(), (random() - .5) * 1.1 + back[2] * .6], g: 9.8, life: .7, s: .012 + .016 * random(), t: 4, c: [.018, .013, .009, .95], land: -1});
    part({p: add(q, [0, .06, 0]), v: [0, .6, 0], life: .9, s: .1, gr: .5, t: 3, c: [.026, .021, .016, .34]});
  } else {                                   // wood (or tin): splinters fly back, bark dust hangs
    for (let i = 0; i < 4; i++) part({p: q, v: add(mul(back, 1 + 1.6 * random()), [(random() - .5) * 1.8, random() * 1.4, (random() - .5) * 1.8]), g: 9.8, life: .8, s: .008 + .013 * random(), t: 4, c: [.07, .045, .024, .95], land: -1});
    part({p: q, v: mul(back, .5), life: .7, s: .06, gr: .32, t: 3, c: [.05, .038, .026, .3]});
    if (random() < .3) sfx('knock', p, .35);
  }
}
/* how far the hands jump with the round just fired, 0..1 (11-rig) */
const mgJolt = e => { const L = MGL.get(e.id); return L && L.on ? smooth(.65, 0, L.t / MG.rate) : 0 };
/* the view goes up and wanders with every round, more as the burst runs on; strong arms, and lying down, hold it better */
function mgKick(e, L) {
  const k = (e.prone || e.state == 'crawl' ? .45 : IN.d.crouch || e.crouch ? .75 : 1) * clamp(1.5 - .5 * strOf(e), .6, 1.4) * (.75 + .6 * L.h);
  L.wd = clamp((L.wd || 0) * .8 + (random() - .5) * 1.1, -1, 1);
  const up = MG.climb * k * (.8 + .4 * random()), sd = MG.wander * k * L.wd;
  IN.pitch = clamp(IN.pitch + up, -1.25, 1.25); IN.yaw = wrapA(IN.yaw + sd); L.k[0] += up; L.k[1] += sd;
  FX.shake = max(FX.shake, S.calm ? .03 : .1);
}
/* and sinks back a third of the way once it is quiet */
function mgSettle(L, dt) {
  if (abs(L.k[0]) + abs(L.k[1]) < .001) return; if (L.air < .02) { L.k[0] = min(L.k[0], .5) * .33; L.k[1] *= .33 }
  const q = 1 - exp(-6 * dt), a = L.k[0] * q, b = L.k[1] * q; IN.pitch = clamp(IN.pitch - a, -1.25, 1.25); IN.yaw = wrapA(IN.yaw - b); L.k[0] -= a; L.k[1] -= b;
}
/* an empty case out of the right side, and the link that held it. They fall, bounce once or twice and lie there a while */
function mgBrass(F, e) {
  const n = Q === QUAL.low ? 10 : 30; while (MGS.length >= n) MGS.shift();
  const link = MGS.length && !MGS[MGS.length - 1].link && random() < .5, v = add(add(mul(F.x, -(1.6 + .9 * random())), mul(F.y, 1.1 + .7 * random())), add(mul(F.z, (random() - .6) * .8), e.vel || [0, 0, 0]));
  MGS.push({p: F.at([-.04, .04, .05]), v, a: [random() * TAU, random() * TAU], w: [9 + 12 * random(), 8 * (random() - .5)], t: 0, link});
}
function mgBrassStep(dt) {
  for (let i = MGS.length - 1; i >= 0; i--) {
    const b = MGS[i]; b.t += dt; if (b.t > 16) { MGS.splice(i, 1); continue } if (b.rest) continue;
    b.v[1] -= 9.8 * dt; b.p = madd(b.p, b.v, dt); b.a[0] += b.w[0] * dt; b.a[1] += b.w[1] * dt;
    const g = terrainH(b.p[0], b.p[2]) + .012; if (b.p[1] > g) continue;
    b.p[1] = g; if (b.v[1] < -1.2 && !(b.n > 1)) { b.n = (b.n || 0) + 1; b.v = [b.v[0] * .45, -b.v[1] * .28, b.v[2] * .45]; b.w = mul([...b.w, 0], .6) } else { b.rest = 1; b.a[1] = 0 }
  }
}
/* the gun in somebody's hands: the body, the bolt where it is, and the belt climbing out of the drum */
function mgProps(e, p, g, props) {
  const L = MGL.get(e.id), F = mgFrame(e); if (!F) { props.push({m: 'lmg', p, q: dirQ(g), ts: 1}); return }
  const on = L && L.on, u = on ? L.t / MG.rate : 0, q = dirQ(F.z), n = e.tool.ammo | 0;
  /* the recoil: the whole gun jumps back a finger's breadth */
  const J = on ? -.014 * smooth(.6, 0, u) : 0, at = v => F.at([v[0], v[1], v[2] + J]);
  props.push({m: 'lmgB', p: at([0, 0, 0]), q, ts: 1});
  props.push({m: 'lmgS', p: at([0, MGAXIS, 0]), q: m3q(m3m([...F.x, ...F.y, ...F.z], rotYXZ(0, 0, L && L.sa || 0))), ts: 1});
  /* the bolt flies back in the first half and home in the second; it stays back when the belt is gone */
  props.push({m: 'lmgK', p: at([0, 0, n ? -.075 * (on ? sin(PI * min(1, u * 1.15)) : 0) : -.075]), q, ts: 1});
  const N = min(MGBELT, n), many = []; for (let i = 0; i < N; i++) { const [c, r] = mgBeltAt(i - (on ? u : 0)); many.push([at(c), m3q(m3m([...F.x, ...F.y, ...F.z], rotYXZ(0, 0, r))), [1, 1, 1]]) }
  if (N) props.push({m: 'mgBelt', p: at([.05, .03, .1]), many, ts: 0});
}
/* what lies and flies of it: one drawing for all cases, one for all links */
function mgLoose(props, cam) {
  const A = {mgCase: [], mgLink: []}; for (const b of MGS) if (dist(b.p, cam) < 18) A[b.link ? 'mgLink' : 'mgCase'].push([b.p, m3q(rotYXZ(b.a[1] * 3, b.rest ? 0 : b.a[0], 0)), [1, 1, 1]]);
  for (const m in A) if (A[m].length) props.push({m, p: A[m][A[m].length - 1][0], many: A[m], ts: 0});
}
