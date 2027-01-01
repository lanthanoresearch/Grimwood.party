/* ===== The flare gun and the hand flares (owner message 230) =====
   "Add a weapon that everybody can use and start with. This one actually starts with 3 shots in it, and you can always fill
   it up to 3. It should shoot that flare way high into the sky, bright, and burn for a couple seconds. Friends can use it to
   find each other, to signal where stuff is, to point ... and the ones you throw on the ground, which start burning really
   bright. You should find those around the map or be able to start with one."
   - The flare gun is everybody's own thing, beside whatever they chose to start with. It lives in a holster at the belt
     (e.pk.fg: the shells in it, 0..3; no number at all: this person has none) and is in the hand only while it is used.
   - Hand flares are in a pocket (e.pk.hf, three at most) until one is struck. Then it burns red for a minute, in the hand or
     on the ground, under a thin column of red smoke.
   - What is in the hand for the moment is e.fh: {k:'flaregun'} or the burning flare {id, k:'flare', fuel, lit}. It goes before
     e.tool, which stays exactly what it was and hangs at the belt meanwhile (inHand).
   A flare from the gun is white, because red smoke and red light mark the way out. Shot up, it climbs trailing smoke, bursts,
   and sinks slowly for some eight seconds, lighting everything under it; shot flat, it flies on, bounces and burns out on the
   ground. Its way is a few pieces of plain ballistics (S: [kind, since when, place, speed, pull]): 0 in the air, 1 sinking,
   2 lying still. Only the host decides where a new piece begins; every page works out the rest by the clock of the night, so
   everybody sees the same light in the same place. */
const FLG = {n: 3, max: 3, v: 100, g: 33.3, burst: 26, hang: 8.2, low: 9, sink: 3, smoke: 12, cd: 1.35, dmg: 6, hurt: 18, r: 400};
const HFL = {n: 1, max: 3, T: 60, r: 42};
/* what the hand they work with holds right now */
const inHand = e => e.fh || e.tool;
/* something in the hand that is brought up to the eye to aim (with the flare gun empty too: it only clicks) */
/* a shot still kicks: the gun stays up for it, the last round's too (owner message 389: a shotgun came down with every second shot) */
const kicks = e => { const t = e.anim && e.anim.n == 'shot' && inHand(e); return !!t && (t.k == 'flaregun' || !!GUNS[t.k]) };
const gunUp = e => { const t = inHand(e); return !!t && (t.k == 'flaregun' || GUNS[t.k] && t.ammo > 0) };
const fgHas = e => !e.mon && !!e.pk && e.pk.fg != null, fgN = e => fgHas(e) ? e.pk.fg | 0 : 0, hfN = e => e.pk && !e.mon ? e.pk.hf | 0 : 0;
/* What somebody starts with: only what they picked to have on their belt (their look's bo, 39e-wear-rules). (opt.fg is from
   when everybody had both: it still says that flares and flare shells lie in the woods, 39c-loot) */
const fgOn = o => !(o && o.fg === false);
function flareKit(e) { e.fh = null; if (e.mon || !e.pk) return; const bo = (e.ap || AP0).bo | 0; if (bo == 1) e.pk.fg = FLG.n; else delete e.pk.fg; e.pk.hf = bo == 2 ? HFL.max : 0 }

/* ---------- in the hand ---------- */
function fhAway(e) { if (!e.fh) return; e.fh = null; e.fgT = 0; refreshHold(e) }
/* one free hand is all it takes; with only one arm the light in it has to go down first */
function fhTake(e, it) {
  if (e.fh && e.fh.k == 'flare') dropItem(e, 'fh');
  if (e.lt && arms(e) < 2) dropItem(e, 'lt');
  e.fh = it; e.fgT = 0; refreshHold(e);
}
const fhFree = e => arms(e) > 0 && !e.use && !e.act && !e.anim && (e.state == 'ok' || e.state == 'crawl');
/* the two keys, and Drop while one of them is in the hand (40-sim miscKeys) */
function flareKeys(e, I) {
  if (e.mon) return;
  if (I.g && e.fh) { I.g = 0; if (e.fh.k == 'flare') dropItem(e, 'fh'); else { fhAway(e); emit('snd', {n: 'cloth', p: e.pos}) } }
  if (I.fk) { I.fk = 0; if (e.fh && e.fh.k == 'flaregun') { fhAway(e); emit('snd', {n: 'cloth', p: e.pos}) } else if (fgHas(e) && fhFree(e)) { fhTake(e, {k: 'flaregun'}); e.cd = max(e.cd, .25); emit('snd', {n: 'pick', p: e.pos}) } }
  if (I.hk) { I.hk = 0; if (e.fh && e.fh.k == 'flare') { if (e.cd <= 0 && !e.anim && !e.use && !e.act) { if (e.fh.lit) throwTool(e); else flareLight(e, e.fh) } } else if (hfN(e) > 0 && fhFree(e)) flareStrike(e) }
}
/* a hand flare burns only when it is used: lit stays 0 while it is merely held */
function flareLight(e, t) {
  if (!t || t.k != 'flare' || t.lit) return false;
  t.lit = 1; t.fuel = HFL.T; t.o = t.o || 1; e.cd = max(e.cd, .45);
  emit('fstr', {id: e.id, p: [...e.pos]}); flareNews(e.pos, 'flare', 60);
  return true;
}
function flareStrike(e) {
  if (hfN(e) < 1) return false;
  e.pk.hf--; const t = {id: G.nid++, k: 'flare', fuel: HFL.T, lit: 0, o: 1}; fhTake(e, t); flareLight(e, t); return true;
}
/* every step of a person (40-sim hunterStep): it burns down, goes away, or has to go because there is no hand for it */
function fhStep(e, dt) {
  const t = e.fh; if (!t) return;
  if (t.k == 'flare') {
    if (t.lit) { t.fuel -= dt; if (t.fuel <= 0) { fhAway(e); emit('snd', {n: 'snuff', p: e.pos}); return } }
  } else if (e.fgT > 0 && (e.fgT -= dt) <= 0 && fgN(e) < 1) { fhAway(e); return }   // the last one shot: back in its holster
  if (!arms(e) || e.state == 'dead') { if (t.k == 'flare') dropItem(e, 'fh'); else fhAway(e) }
}
/* Attack with it: true when it was ours to do (40-sim attack) */
function fhAttack(e) {
  const t = e.fh; if (!t) return false;
  if (t.k == 'flare') { if (!t.lit) flareLight(e, t); else throwTool(e) } else if (fgN(e) > 0) flareFire(e);
  else { e.cd = .4; e.fgT = 2.5; emit('snd', {n: 'click', p: e.pos}) }
  return true;
}
/* in the creature's grip: a flare in the face, no worse for it than a torch there (40-sim struggle). -> how much it loosens */
function fhStruggle(e, m, face) {
  const t = e.fh; if (!t || t.k == 'flaregun' && fgN(e) < 1 || t.k == 'flare' && !t.lit) return 0;
  if (t.k == 'flaregun') { e.pk.fg--; emit('fgun', {p: add(e.pos, [0, 1.2, 0]), id: e.id, near: 1}) } else emit('snd', {n: 'ignite', p: face, v: .6});
  hurtMon(m, FLG.dmg, e, 'fire'); return .24;
}

/* ---------- the shot ---------- */
/* the flares in the air and what is left of them, for this night only */
const FLS = {su: null, L: []};
const skyFlares = () => { if (FLS.su !== G.setup) { FLS.su = G.setup; FLS.L = [] } return FLS.L };
const flPull = d => FLG.g * (.3 + .7 * smooth(0, .6, d[1]));   // shot flat it reaches some fifty metres, not twelve
function flareFire(e) {
  e.pk.fg--; e.cd = FLG.cd; e.rl = 0; e.fgT = fgN(e) ? 0 : 1.6; e.anim = {n: 'shot', t: 0, len: .5}; if (!e.at) e.yaw = e.look; e.aim = true;
  const o = add(e.pos, [0, e.state == 'crawl' ? .4 : eyeY(e, 1.45), 0]), s = .012 + shakeAim(e) * .6, a = norm(add(aimFrom(e, o), [(random() - .5) * s, (random() - .5) * s, (random() - .5) * s]));
  /* out of the barrel, to where the eye aims; with the barrel in a wall, from the eye */
  const W = e.rig && e.rig.w, i = workI(e) ? 'R' : 'L', H = W && W['ha' + i]; let p = madd(o, a, .6);
  if (H && dist(H, o) < 1.4) { const q = madd(H, a, .3), v = sub(q, o), l = len(v), w = l > .05 ? solidRay(o, mul(v, 1 / l), l) : null; if (w == null || w > l) p = q }
  const d = norm(sub(madd(o, a, 45), p));
  flareLaunch(p, d, e.id); flareNews(e.pos, 'fgun', 420);
}
function flareLaunch(p, d, by) {
  const W = wxAt(), wd = WX.wd || [1, 0], w = .4 + 2.2 * clamp(W.w || 0), f = {u: G.nid++, id: by, t: G.t, S: [[0, G.t, [...p], mul(d, FLG.v), flPull(d)]], w: [wd[0] * w, wd[1] * w], end: 0, roof: wxUnder(p) ? surf(p[0], p[2], p[1]) + 2.7 : 0, nb: 0};
  skyFlares().push(f);
  emit('fgun', {u: f.u, id: by, t: f.t, p: v3r(p), v: v3r(f.S[0][3]), g: f.S[0][4], w: v3r(f.w)}); return f;
}
function flareAt(f, t) {
  let s = f.S[0]; for (const q of f.S) if (q[1] <= t) s = q;
  const a = max(0, t - s[1]), [m, , p, v, g] = s;
  if (m == 2) return [...p];
  if (m == 1) return [p[0] + v[0] * a + sin(a * 1.9) * .5, p[1] - FLG.sink * a, p[2] + v[2] * a + cos(a * 1.6) * .5 - .5];
  return [p[0] + v[0] * a, p[1] + v[1] * a - .5 * g * a * a, p[2] + v[2] * a];
}
/* how bright: a hard point on the way up, the burst, a steady hiss of light, and out over the last second and a half */
function flareLum(f, t) {
  if (t < f.t) return 0; const s = f.S[f.S.length - 1], T0_ = s[0] == 1 && t >= s[1] ? s[1] : null, end = f.end || 1e9;
  const k = T0_ == null ? f.S.length > 1 ? .8 : lerp(.35, f.S[0][3][1] > 45 ? .45 : .8, smooth(.1, .6, t - f.t)) : lerp(.3, 1, smooth(0, .22, t - T0_)) + .35 * smooth(.1, .3, t - T0_) * smooth(.9, .3, t - T0_);
  return k * smooth(0, 1.5, end - t) * (.93 + .07 * sin(t * 31 + f.u) * sin(t * 13.7));
}
/* a new piece of its way: the host says so, everybody plays it */
function flareSeg(f, m, p, v, g, end) { const s = [m, G.t, v3r(p), v3r(v), g]; f.S.push(s); if (end) f.end = end; emit('fseg', {u: f.u, id: f.id, t: G.t, m, p: s[2], v: s[3], g, end: f.end}) }
const flNormal = (p, d) => { const y = terrainH(p[0], p[2]); if (p[1] < y + .25) return norm([terrainH(p[0] - .4, p[2]) - terrainH(p[0] + .4, p[2]), .8, terrainH(p[0], p[2] - .4) - terrainH(p[0], p[2] + .4)]); const h = norm([-d[0], 0, -d[2]]); return d[1] < -.8 ? [0, 1, 0] : h };
function flareStep(dt) {
  const L = skyFlares(); if (!L.length) return;
  for (const f of L) {
    const s = f.S[f.S.length - 1]; if (f.end && G.t > f.end) continue;
    const a = flareAt(f, G.t - dt), b = flareAt(f, G.t);
    if (s[0] == 2) continue;
    if (s[0] == 1) { const y = surf(b[0], b[2], b[1] + .5) + .06; if (b[1] < y) flareSeg(f, 2, [b[0], y, b[2]], [0, 0, 0], 0); continue }
    const v = sub(b, a), l = len(v), ab = G.t - f.t; if (l < 1e-4) continue; const d = mul(v, 1 / l);
    /* somebody in the way: it burns the creature a little and it turns from the light; it hurts a person */
    let hit = null, ht = l;
    if (!f.hit && ab > .02) {
      for (const m of monsters()) if (alive(m)) { const as = skinIs(m), [q, tt] = raySeg(a, d, ...(as ? [add(m.pos, [0, .5, 0]), add(m.pos, [0, 1.7, 0])] : monCol(m))); if (q < (as ? .45 : .7) && tt >= 0 && tt < ht) { hit = {m}; ht = tt } }
      const by = G.ents.find(x => x.id == f.id);
      if (by && ffOn()) { const h = shotHit(by, a, d, ht, 0); if (h && h.t < ht) { hit = h; ht = h.t } }
      { const wa = wilRay(a, d, ht, .08); if (wa) { f.hit = 1; emit('snd', {n: 'thud', p: wa.p, v: .7}); wilHurt(wa, 45, by, d); flareSeg(f, 0, wa.p, [-d[0] * 3, 2.2, -d[2] * 3], 17, G.t + FLG.low - 2); continue } }   // an animal (88w)
      if (hit) {
        f.hit = 1; const p = madd(a, d, ht);
        if (hit.m) flareBurn(hit.m, by); else { friendly(by, hit.h); hit.h.killer = by.id; hit.h.fallK = mul(d, 1.6); blowTo(hit.h, FLG.hurt * (hit.part == 'head' ? 1.4 : 1), by, 'burn') }
        emit('snd', {n: 'thud', p, v: .7}); flareSeg(f, 0, p, [-d[0] * 3 + random() - .5, 2.2, -d[2] * 3 + random() - .5], 17, G.t + FLG.low - 2); continue;
      }
    }
    /* trunks, walls, the ground, the roof over whoever shot: above the treetops there is nothing */
    let w = null; const gy = terrainH(b[0], b[2]);
    if (f.roof && b[1] > f.roof && d[1] > 0) w = max(0, (f.roof - a[1]) / max(.01, v[1]) * l);
    else if (min(a[1], b[1]) < gy + 46) { w = solidRay(a, d, l); if (w != null && w > l) w = null; if (w == null && b[1] < gy) w = l }
    const wl = wQ(b[0], b[2]);
    if (wl && b[1] < wl.L && w == null) { f.end = min(f.end || 1e9, G.t + .35); emit('snd', {n: 'hiss', p: b, v: .8}); flareSeg(f, 2, [b[0], wl.L - .15, b[2]], [0, 0, 0], 0, f.end); continue }
    if (w != null) {
      const p = madd(a, d, max(0, w - .08)), sp = len(s[3]) ? hypot(s[3][0], s[3][1] - s[4] * (G.t - s[1]), s[3][2]) : 0, n = f.roof && p[1] > f.roof - .3 && d[1] > 0 ? [0, -1, 0] : flNormal(p, d);
      f.nb++; const u = min(sp, 34) * .42, r = sub(d, mul(n, 2 * dot(d, n))), nv = add(mul(r, u), [(random() - .5) * u * .4, 0, (random() - .5) * u * .4]);
      if (!f.end) f.end = f.t + FLG.low;
      if (sp > 1.5) emit('snd', {n: 'thud', p, v: clamp(sp / 40, .1, .6)});
      if (n[1] > .5 && (sp < 5 || f.nb > 5) || f.nb > 9) flareSeg(f, 2, [p[0], surf(p[0], p[2], p[1] + .4) + .05, p[2]], [0, 0, 0], 0); else flareSeg(f, 0, p, nv, 17);
      continue;
    }
    /* the top of its climb: high enough, it bursts and hangs there; low, it just comes down again */
    if (s[3][1] - s[4] * (G.t - s[1]) <= 0 && f.S.length == 1 && b[1] - gy > FLG.burst) flareSeg(f, 1, b, [f.w[0], 0, f.w[1]], 0, G.t + FLG.hang);
    else if (ab > 12) { f.end = G.t }
  }
  flareDrop();
}
/* (its smoke hangs about for a while after it is out) */
function flareDrop() { FLS.L = skyFlares().filter(f => G.t < (f.end || f.t + 14) + FLG.smoke) }
/* the creature hit by one, or with a burning one in its face: it flinches and turns away for a moment, like from a torch */
function flareBurn(m, by) {
  hurtMon(m, FLG.dmg, by, 'fire'); m.stag = max(m.stag, .5); m.slow = max(m.slow, .8); emit('snd', {n: 'growl', p: m.pos, id: m.id});
  if (m.ai) { m.ai.dz = G.t + .9; m.ai.dy = m.yaw + (random() < .5 ? 1 : -1) * 1.5 }
}
/* the AI creature for that moment (50-ai aiThink) */
function flareDazed(m, A, I) { if (!(A.dz > G.t)) return; I.atk = I.grab = I.ah = I.jump = I.jumpHeld = 0; I.mx = sin(A.dy) * .7; I.mz = cos(A.dy) * .7; I.run = 0; A.wy = A.dy; A.wp = -.4 }

/* ---------- found in the woods ----------
   Shells go straight into the gun, hand flares into the pocket; one that is burning is picked up in the hand. */
const flareFull = (e, it) => it.k == 'fshell' ? !fgHas(e) || fgN(e) >= FLG.max : it.lit ? false : !(it.fuel > 0) || hfN(e) >= HFL.max;
function flareTakes(e, it) {
  if (it.k == 'flare') { if (it.lit) fhTake(e, it); else e.pk.hf = hfN(e) + 1; return true }
  const n = it.n ?? 1, t = min(n, FLG.max - fgN(e)); e.pk.fg = fgN(e) + t; if (t) emit('snd', {n: 'load', p: e.pos, id: e.id});
  if (n > t) { it.n = n - t; G.items.push(it); G.dirty.set(it.id, it) } return true;
}
const flareTxt = it => it.k == 'fshell' ? 'Load the flare gun' : it.k == 'flare' ? it.lit ? 'Pick up the burning flare' : 'Pick up flare' : null;
/* how many lie about: shells go by the host's Ammunition, flares by the Lights (39c-amounts). On top of the other things and
   with numbers of their own, so that everything else lies exactly where it always lay, on every page. {how many at Normal} */
const FL_AMT = {fshell: ['na', 6], flare: ['nl', 7]};
function flareItems(o) {
  if (lootOn(o)) return;   // there they are among the ammunition and the lights of every place (39c-loot)
  if (!amtOn(o) || o.fg == null) return;   // (a host from before the flares: there are none)
  const S = REGL.filter(r => r.S && rimDist(r.x, r.z) < -40); let id = 47000;
  for (const k in FL_AMT) {
    if ((o.items || {})[k] === false || k == 'fshell' && !fgOn(o)) continue;
    for (let n = round(FL_AMT[k][1] * AMT_X[amtLv(o, FL_AMT[k][0])]); n > 0; n--) {
      id++; let p = null; if (S.length && n % 5) p = amtSpot(S[floor(hsh(id, 1, 78) * S.length)], id, 4 + n);
      if (p = p || amtWild(id)) ITEMS.push({id, k, p, yaw: hsh(id, 2, 3) * TAU, ...(k == 'flare' ? {fuel: HFL.T, lit: 0} : {n: 1 + (hsh(id, 4, 6) < .35 ? 1 : 0)})});
    }
  }
}
/* lying about (40-sim itemsStep): a minute, then out. Under water it burns on, with bubbles */
function flareLies(it, dt) { if (it.k == 'flare' && it.lit) { it.fuel -= dt; if (it.fuel <= 0) { it.fuel = 0; it.lit = 0; emit('snd', {n: 'snuff', p: it.p, v: .7}); itemDirty(it) } } }

/* ---------- the wire ----------
   A page from before the flares gets things it knows: a hand flare as a torch, a flare shell as shotgun shells, each with a
   mark by which a page of today turns it back (70-net itWire, putItem). */
function flareOut(o) { if (o.k == 'flaregun' && o.p) { o.k = 'revolver'; o.fg = 1 } else if (o.k == 'flare') { o.k = 'torch'; o.hf = 1; o.fuel = ceil(o.fuel || 0) } else if (o.k == 'fshell') { o.k = 'shells'; o.fs = 1 } else if (o.k == 'fkit') { o.k = 'tq'; o.fk = 1 } else if (o.k == 'walkie') { o.k = 'tq'; o.wk = 1 } else if (o.k == 'armor') { o.k = 'helm'; o.am = 1 } else if (o.k == 'duo') { o.k = 'nvg'; o.du = 1 } else if (o.k == 'rifle') { o.k = 'shotgun'; o.rf = 1 } else if (o.k == 'rrounds') { o.k = 'shells'; o.rf = 1 } /* (39q) */ return o }
function flareIn(v) { if (v && v.fg && v.k == 'revolver') { v.k = 'flaregun'; delete v.fg } else if (v && v.hf && v.k == 'torch') { v.k = 'flare'; delete v.hf } else if (v && v.fs && v.k == 'shells') { v.k = 'fshell'; delete v.fs } else if (v && v.fk && v.k == 'tq') { v.k = 'fkit'; delete v.fk } else if (v && v.wk && v.k == 'tq') { v.k = 'walkie'; delete v.wk } else if (v && v.am && v.k == 'helm') { v.k = 'armor'; delete v.am } else if (v && v.du && v.k == 'nvg') { v.k = 'duo'; delete v.du } else if (v && v.rf && (v.k == 'shotgun' || v.k == 'shells')) { v.k = v.k == 'shells' ? 'rrounds' : 'rifle'; delete v.rf } return v }
const flarePack = () => skyFlares().map(f => [f.u, f.id, f.t, f.w, f.end, f.S]);
function flareUnpack(L) { skyFlares().length = 0; if (Array.isArray(L)) for (const a of L) if (Array.isArray(a) && Array.isArray(a[5]) && a[5].length) skyFlares().push({u: a[0], id: a[1], t: a[2], w: a[3] || [0, 0], end: a[4] || 0, S: a[5], nb: 5, roof: 0}) }
/* the events: one shot, one turning somewhere, one struck (85 fxHook). Your own come at once, a moment before the clock of
   the night says so on this page: they start now */
function flareFx(e) {
  const me = G.me, mine = me && e.id == me.id, t = min(e.t ?? G.t, G.t);
  if (e.type == 'fgun') {
    if (!G.host && e.u != null && !skyFlares().some(f => f.u == e.u)) skyFlares().push({u: e.u, id: e.id, t, w: e.w || [0, 0], end: 0, S: [[0, t, e.p, e.v, e.g]], nb: 0, roof: 0, lag: e.t - t});
    sfx('fthump', e.p, 1, {mine}); if (!e.near) sfx('fhiss', e.p, 1, {mine});
    const d = e.v ? norm(e.v) : [0, .3, 0];
    FX.lights.push({p: e.p, c: [70, 58, 42], r: 36, t: .09}); part({p: madd(e.p, d, .1), life: .07, s: .5, t: 0, c: [16, 12, 8, 1]});
    for (let i = 0; i < 12; i++) part({p: madd(e.p, d, .15), v: madd([(random() - .5) * .9, random() * .5, (random() - .5) * .9], d, 3 * random()), life: 1.8, s: .12, gr: .6, t: 3, c: [.09, .088, .085, .4]});
    if (mine) { FX.shake = max(FX.shake, .3); rumble(.7, 160) }
  } else if (e.type == 'fseg') {
    const f = skyFlares().find(f => f.u == e.u); if (!f) return;
    if (!G.host) { const l = f.lag || 0; f.S.push([e.m, min(e.t - l, G.t), e.p, e.v, e.g]); if (e.end) f.end = e.end - l }
    if (e.m == 1) sfx('fpop', e.p, 1);
  } else if (e.type == 'fstr') { sfx('ignite', add(e.p, [0, 1.1, 0]), .7, {mine}); if (mine) rumble(.3, 90) }
}

/* ---------- who notices ----------
   A light and a bang like that call everyone. The creature comes to look at where it went up, roughly, and has no idea who it
   was. People who are free turn their heads, and one or two of them go there. */
/* somebody who has something to do: the task of the night (55 modeCrew), or a fire to reach before they freeze. They look up, and go on */
const flareBusy = e => !!e.ai && (!!e.ai.warm || e.ai.why == 'task' || modeOnCrew(e));
function flareNews(p, k, R) {
  noiseMade(p, k == 'fgun' ? 120 : 16, k);
  if (!G.host) return; const T = G.t, up = k == 'fgun'; let go = 0;
  const near = G.ents.filter(e => e.ai && alive(e)).map(e => [dist2(e.pos, p), e]).sort((a, b) => a[0] - b[0]);
  for (const [d, e] of near) {
    if (d > R || d < 1) continue; const A = e.ai;
    if (!up && !los(add(e.pos, [0, e.mon ? 2.8 : 1.6, 0]), add(p, [0, 1.4, 0]))) continue;
    if (e.mon) {
      const W = wildMind(A); if (r01() > [.95, .85, .7, .6][hardOf(e)]) continue;
      const er = 4 + d * .1; W.go = {g: 'flare', p: [p[0] + (r01() - .5) * 2 * er, p[1], p[2] + (r01() - .5) * 2 * er], t0: T, until: T + 20 + d / 4, fr: 0}; W.known.delete('flare'); continue;
    }
    if (up && !A.gz) A.gz = {p: add(p, [0, clamp(d * .5, 2, 60), 0]), t: 2 + r01()};
    if (up && go < 2 && d > 14 && d < 300 && e.state == 'ok' && !flareBusy(e) && !(A.gone > T) && !(A.threat && T - A.threat.t < 12) && !bleeding(e) && r01() < .35 + .5 * A.loyal) { go++; A.goal = {k: 'flare', p: [...p], t0: T}; A.gt = T + 25 + d / 1.5 }
  }
}
/* An AI person who has been alone for a while, or is hurt with nobody near, sends one up: hardly ever two in a night from
   the same person, and never two people at once (50-ai aiThink, after everything else it wanted this moment) */
function flareAI(e, A, I, dt) {
  const T = G.t, q = A.fgo;
  if (q) {
    if (T > q.t + 7 || !fgHas(e) || e.state != 'ok' && e.state != 'crawl' || A.threat && T - A.threat.t < 2) { A.fgo = null; if (e.fh && e.fh.k == 'flaregun') I.fk = 1; return }
    I.mx = I.mz = 0; I.run = I.atk = I.thr = I.use = I.h = 0; A.wy = q.y; A.wp = 1.2; A.why = 'flare';
    if (!e.fh) { if (!(q.k > T)) { q.k = T + .8; I.fk = 1 } }
    else if (!q.shot && e.pitch > .95 && T - q.t > 1 && e.cd <= 0) I.atk = 1
    if (q.shot ??= fgN(e) < q.n ? T : undefined) { I.atk = 0; if (T - q.shot > 1.6) { A.fgo = null; if (e.fh) I.fk = 1 } }
    return;
  }
  if ((A.fgk = (A.fgk || 0) - dt) > 0) return; A.fgk = 1 + r01();
  const H = hunters().filter(h => h !== e && alive(h) && !h.out && !h.kst); let nr = 1e9; for (const h of H) nr = min(nr, dist2(h.pos, e.pos));
  A.fal = nr > 45 ? (A.fal || 0) + 1.5 : 0;   /* (sent off on a task they are alone on purpose) */
  if (fgN(e) < 1 || !H.length || e.fh || e.use || e.act || e.seat || e.wsw || nr < 45 || A.threat && T - A.threat.t < 20 || A.goal && A.goal.k == 'flare') return;
  if (T < (G.flAI || 45) || T < (A.fgn || 0) || wxUnder(e.pos)) return;
  const need = bleeding(e) || e.life < maxLife(e) * .4 || e.state == 'crawl'; if (!(need && A.fal > 9 || A.fal > 70 && !flareBusy(e)) || r01() > .4) return;
  G.flAI = T + 100; A.fgn = T + 300; A.fgo = {t: T, y: e.look, n: fgN(e)};
}
/* what the eyes of the AI make of it (53-sense): how much light falls on a place, and how bright it is all around (31) */
const FL_E = 1.7;   // how bright the ground under one in the sky is, from any height
function flareLit(p) {
  let L = 0;
  for (const f of skyFlares()) { const k = flareLum(f, G.t); if (k > .05) { const q = flareAt(f, G.t), s = f.S[f.S.length - 1][0] == 1, d = s ? dist2(q, p) : dist(q, p), R = s ? 170 : 22; if (d < R) L += .95 * k * (1 - d / R) } }
  for (const i of G.items) if (i.k == 'flare' && i.lit) { const d = dist(i.p, p); if (d < 16) L += 1.2 * (1 - d / 16) }
  for (const h of hunters()) if (h.fh && h.fh.lit) { const d = dist(h.pos, p); if (d < 16) L += 1.3 * (1 - d / 16) }
  return L;
}
const flSkyC = h => FL_E * (3.2 + .38 * h * h);   // the lamp it takes to light the ground that much from h metres up
function flareNight(L) {
  for (const f of skyFlares()) { const k = flareLum(f, G.t); if (k < .05) continue; const p = flareAt(f, G.t), up = f.S[f.S.length - 1][0] == 1, h = max(4, p[1] - terrainH(p[0], p[2])); L.push(up ? {p, I: .4 * flSkyC(h) * k, r: FLG.r} : {p, I: 60 * k, r: 40}) }
  for (const i of G.items) if (i.k == 'flare' && i.lit) L.push({p: add(i.p, [0, .3, 0]), I: 40, r: HFL.r});
  for (const e of G.ents) if (e.fh && e.fh.lit && e.state != 'dead') L.push({p: e.flp && dist(e.flp, e.pos) < 2.5 ? e.flp : add(e.pos, [0, 1.3, 0]), I: 40, r: HFL.r});
}

/* ---------- how it looks ---------- */
/* a hand flare burning at p: a white-red point, its glare, sparks, a real light, and a thin column of red smoke */
function flareBurns(p, i, fuel, cam, LC, parts, dt, hand) {
  const d = dist(p, cam), fu = .35 + .65 * smooth(0, 5, fuel), fl = fu * (.9 + .07 * sin(T0 * 27 + i) * sin(T0 * 11.3 + i * 3) + .05 * sin(T0 * 61 + i)), wq = wQ(p[0], p[2]), wet = wq && p[1] < wq.L;
  if (d < 170) LC.push({p: add(p, [sin(T0 * 19 + i) * .015, hand ? .05 : .16, cos(T0 * 23 + i) * .015]), c: [44 * fl, 7.2 * fl, 4.4 * fl], r: HFL.r, i, hnd: hand, fl: 1});   // fl: no moths round it (34d)
  const k = farClear(d, 900, 120); if (k < .01) return; const q = k * fl, near = hand ? .55 : 1;
  parts.push({p, s: .05 + d * .0022, t: 0, c: [22 * q, 9 * q, 7 * q, 1]}); parts.push({p, s: (.34 + d * .012) * near, t: 0, c: [3.2 * q, .32 * q, .2 * q, 1]}); if (d > 12) parts.push({p: add(p, [0, .5, 0]), s: 1.4 + d * .02, t: 0, c: [.5 * q, .035 * q, .02 * q, 1]});
  if (d < 40 && random() < dt * (wet ? 26 : 34)) part(wet ? {p: madd(p, [random() - .5, 0, random() - .5], .1), v: [0, .7 + random() * .5, 0], life: max(.1, (wq.L - p[1]) / .9), s: .01 + random() * .02, t: 3, c: [.5, .2, .18, .5]} : {p: [...p], v: [(random() - .5) * 1.6, .5 + random() * 1.7, (random() - .5) * 1.6], g: 6, life: .3 + random() * .5, s: hand > 1 ? .0008 + random() * .0012 : .004 + random() * .006, t: 2, c: [9, 3.4, 1.8, 1]});
  if (wet) return;
  const W = wxAt(), wd = WX.wd, lean = .15 + .6 * clamp(W.w), in_ = wxUnder(p), N = hand || in_ ? 12 : 28, top = in_ ? 2.4 : hand ? 5 : 26, rise = hand || in_ ? 1.5 : 2.4;
  for (let n = 0; n < N; n++) {   /* close together at the foot, where it is thin */
    const u = frac(G.t * rise / top + n / N + i * .37), y = u ** 1.7 * top, a = smooth(0, .05, u) * (1 - smooth(.55, 1, u)), g = hsh(n, i, 95), h = hsh(n, i, 96), x = lean * y * (.6 + .4 * u) + (g - .5) * 1.1 * u, z = (h - .5) * 1.1 * u + sin(y * .3 + G.t * .4) * .35 * u, b = exp(-y / 6) * fl;
    parts.push({p: [p[0] + wd[0] * x - wd[1] * z, p[1] + .12 + y, p[2] + wd[1] * x + wd[0] * z], s: .1 + (hand ? .5 : 1.5) * u ** .8, t: 3, r: 1.2, a: (g - .5) * 1.4, sd: h, c: [.07 + .6 * b, .016 + .05 * b, .014 + .036 * b, (hand ? .22 : .5) * a * k * (hand > 1 ? .5 * smooth(.5, 2, y) : 1)]});
  }
}
/* everything of it in the picture (85 draw), after things in hands have been placed */
function flareLights(cam, LC, parts, dt, props) {
  for (const e of G.ents) if (e.fh && e.fh.lit && e.state != 'dead' && !e.out && dist(e.pos, cam) < 700) { if (!(e.flp && dist(e.flp, e.pos) < 2.6)) e.flp = add(e.pos, [0, 1.2, 0]); flareBurns(e.flp, e.id, e.fh.fuel, cam, LC, parts, dt, e === CAMV.hide ? 2 : 1) }
  for (const it of G.items) if (it.k == 'flare' && it.lit) flareBurns(madd(it.p, itAxis(it), .1), it.id, it.fuel, cam, LC, parts, dt, 0);
  FLS.sky = null; const t = G.t, W = wxAt(); let best = 0;
  for (const f of skyFlares()) {
    const lum = flareLum(f, t), s = f.S[f.S.length - 1], sky = s[0] == 1;
    const p = flareAt(f, t), d = dist(p, cam), k = farClear(d, 2200, 260);
    if (lum > .01) {
      const h = max(4, p[1] - terrainH(p[0], p[2])), up = f.S.length == 1 && s[3][1] > 45, c = sky || up ? lerp(up ? 60 : flSkyC(h) * .4, flSkyC(h), up ? smooth(0, .5, t - f.t) : smooth(0, .25, t - s[1])) * lum : 95 * lum;   /* on its way up it lights the ground already */
      LC.push({p: sky ? p : add(p, [0, .12, 0]), c: [1.08 * c, c, .88 * c], r: sky || up ? FLG.r : 46, sky: sky || up && h > 20 ? 1 : 0, i: f.u, fl: 1}); if ((sky || up && h > 20) && c > best) { best = c; FLS.sky = f.u }
      const q = lum * k, z = .08 + d * .0048; parts.push({p, s: z, t: 0, c: [30 * q, 28 * q, 24 * q, 1]}, {p, s: z * 4.5, t: 0, c: [2.6 * q, 2.4 * q, 2 * q, 1]}); if (sky) parts.push({p, s: 3 + d * .045, t: 0, c: [.5 * q, .48 * q, .44 * q, 1]}, {p, s: 9 + d * .15, t: 0, c: [.20 * q, .195 * q, .18 * q, 1]});
      if (d < 260 && random() < dt * (sky ? 40 : 60)) part({p: [...p], v: [(random() - .5) * 3, sky ? -1 - random() * 3 : random() * 2, (random() - .5) * 3], g: 5, life: .5 + random() * .9, s: .01 + d * .0009, t: 2, c: [10, 8, 5, 1]});
    }
    /* the smoke it leaves, each puff where the flare was then, lit by it and drifting off */
    /* close together on the way up, where it is fast, wider apart as it sinks: one line of smoke, not beads */
    const end = min(t, f.end || t), up = f.S.length > 1 ? f.S[1][1] - f.t : 3, N1 = 60, n1 = end - f.t < up ? N1 : N1 + floor((end - f.t - up) / .28);
    for (let n = 0; n <= n1; n++) {
      const w1 = min(1, n / N1), tk = f.t + (n <= N1 ? up * w1 * (.55 + .45 * w1) : up + (n - N1) * .28), a = t - tk; if (a < 0 || tk > end || a > FLG.smoke) continue; const o = flareAt(f, tk), g = hsh(n, f.u, 97), v = hsh(n, f.u, 98), b = lum * clamp(1.4 - dist(o, p) / 80);
      const low = tk - f.t < .5 ? .5 : 1; parts.push({p: [o[0] + f.w[0] * a + (g - .5) * .5 * a, o[1] + .35 * a, o[2] + f.w[1] * a + (v - .5) * .5 * a], s: (n < N1 ? .9 : .5) + .5 * a, t: 3, r: 1.25, a: g * 3, sd: v, c: [.05 + .8 * b, .05 + .78 * b, .054 + .73 * b, .62 * low * smooth(0, .15, a) * (1 - a / FLG.smoke) ** 1.4 * farClear(d, 1200, 200)]});
    }
  }
  flareDrop();
}
/* the light of one in the sky throws real shadows: it takes over the one lamp that has them (85 draw, 30-render). i: which
   lamp it is, foc: the ground the shadows are worked out for */
function flareShadow(near, foc) {
  const i = near.findIndex(l => l.sky && l.i === FLS.sky); if (i < 0) return null;
  const l = near[i], q = [foc[0], terrainH(foc[0], foc[2]) + 1, foc[2]], v = sub(q, l.p), n = len(v); return n < 20 ? null : {p: l.p, d: mul(v, 1 / n), i, q, n};
}
/* in its holster at the hip, and the flares stuck in the belt beside it (85 heldProps) */
function flareBelt(e, P, props) {
  if (e.mon || !e.pk || !P.pel || e === CAMV.hide) return;
  if (e.ap && (e.ap.ol == 1 || e.ap.ol == 6)) return;   // under a poncho or a cloak: out of sight, not poking through it
  const f = norm([P.fw[0], 0, P.fw[2]]), r = norm(cross([0, 1, 0], f)), w = (e.ap && e.ap.h || 1) * .17;
  if (fgHas(e)) { const g = norm([f[0] * .10, -1, f[2] * .10]), p = add(P.pel, add(mul(r, -w - .012), add(mul(f, .03), [0, -.02, 0]))), q = dirQ(g, f), s = [.92, .92, .92]; props.push({m: 'fholster', p, q, s, ts: 1}); if (!(e.fh && e.fh.k == 'flaregun')) { props.push({m: 'flaregun', p, q, s, ts: 1}); if (fgN(e)) props.push({m: 'fgs' + min(3, fgN(e)), p, q, s, ts: 1}) } }
  for (let i = 0; i < min(3, hfN(e)); i++) props.push({m: 'flare', p: add(P.pel, add(mul(r, w * .8 - i * .036), add(mul(f, -.092 - .006 * i), [0, .02, 0]))), q: dirQ(norm([r[0] * .12, 1, r[2] * .12])), s: [.9, .9, .9], ts: 1});
}

/* ---------- the models ----------
   A break-open signal pistol, along z like the revolver: a short fat barrel of orange plastic with a dark ring at the mouth, a
   worn steel frame with its latch and hammer, a trigger in its guard and a ribbed dark grip. The hand flare: a stick of red
   paper with a pale label, a striker cap at one end and the burning end at the other (+z). */
function flareMeshes() {
  const M = 26, OR = 49, RD = 50, D = 24, g = new Mesh();
  loft(g, [[.030, .040, .0195, .0200, 2.2], [.040, .040, .0215, .0220, 2.1], [.060, .040, .0208, .0212, 2], [.150, .040, .0200, .0204, 2], [.158, .040, .0222, .0226, 2], [.172, .040, .0222, .0226, 2]], OR, {n: 22, cap: D});
  g.tube([[0, .040, .1722], [0, .040, .1735]], [.0168, .0150], 18, D, {ur: 1, cap: D}); for (let i = 0; i < 4; i++) g.tube([[0, .040, .078 + i * .016], [0, .040, .082 + i * .016]], [.0212, .0212], 18, OR, {ur: 1});
  box(g, [0, .0645, .163], [.0018, .0035, .006], I3, D);                                                        /* the sight */
  loft(g, [[-.040, .030, .0115, .0150, 2.6], [-.030, .034, .0150, .0220, 2.8], [-.004, .034, .0165, .0260, 3.2], [.030, .036, .0172, .0255, 3.2], [.036, .037, .0165, .0235, 3]], M, {n: 20});
  g.tube([[-.0185, .018, .022], [.0185, .018, .022]], [.0052, .0052], 10, M, {ur: 1, cap: D});                  /* the hinge it breaks open on */
  box(g, [0, .0625, -.012], [.0042, .0040, .015], rotYXZ(0, .12, 0), D);                                          /* the latch */
  box(g, [0, .058, -.040], [.0040, .0125, .0070], rotYXZ(0, -.55, 0), M); box(g, [0, .0705, -.0465], [.0052, .0022, .0060], rotYXZ(0, -.35, 0), M);
  const q = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI * 1.2 - .15; q.push([0, .006 - sin(a) * .0245, .000 + cos(a) * .0245]) } g.tube(q, q.map(() => .0030), 6, OR); box(g, [0, -.004, .001], [.0022, .0110, .0030], rotYXZ(0, .3, 0), D);
  const h = [[0, .022, -.026], [0, -.012, -.039], [0, -.046, -.053], [0, -.076, -.067], [0, -.090, -.074]]; g.tube(h, [.0140, .0148, .0152, .0150, .0128], 12, OR, {ur: 1, cap: OR});
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(g, [s * .0142, -.020 - i * .0115, -.0425 - i * .0050], [.0016, .0030, .0085], rotYXZ(0, .40, 0), D);
  g.tube([[0, -.088, -.0735], [0, -.097, -.078]], [.0062, .0046], 8, M, {ur: 1, cap: M});                        /* the ring for a lanyard */
  const f = new Mesh(); f.tube([[0, 0, -.115], [0, 0, .098]], [.0145, .0145], 14, RD, {ur: 1, cap: RD}); f.tube([[0, 0, -.030], [0, 0, .030]], [.0149, .0149], 14, 29, {ur: 1});
  f.tube([[0, 0, -.146], [0, 0, -.140], [0, 0, -.112]], [.0150, .0164, .0164], 14, D, {ur: 1, cap: D}); f.tube([[0, 0, .098], [0, 0, .110]], [.0120, .0098], 12, D, {ur: 1, cap: 29});
  /* two shells side by side: brass ends, orange cases */
  const s = new Mesh(); for (const x of [-1, 1]) { s.tube([[x * .017, .0145, -.030], [x * .017, .0145, .026]], [.0142, .0142], 12, OR, {ur: 1, cap: 29}); s.tube([[x * .017, .0145, -.038], [x * .017, .0145, -.034], [x * .017, .0145, -.026]], [.0160, .0160, .0148], 12, M, {ur: 1, cap: M}) }
  /* Its shells ride in three loops on the left of the barrel, where whoever holds it sees them: that is the only place that
     says how many shots are left (owner message 238: nothing on the screen for people). fgs1..3: so many are left */
  const at = i => { const a = [.98, .16, -.66][i]; return [.0315 * cos(a), .040 + .0315 * sin(a)] }, S = {};
  for (let i = 0; i < 3; i++) { const [x, y] = at(i); g.tube([[x, y, .086], [x, y, .102]], [.0112, .0112], 10, 21, {ur: 1}); g.tube([[x, y, .086], [x, y, .102]], [.0100, .0100], 10, 21, {ur: 1}) }
  for (let n = 1; n <= 3; n++) { const c = new Mesh(); for (let i = 0; i < n; i++) { const [x, y] = at(i); c.tube([[x, y, .070], [x, y, .128]], [.0098, .0098], 12, RD, {ur: 1, cap: 29}); c.tube([[x, y, .0615], [x, y, .0645], [x, y, .0715]], [.0110, .0110, .0101], 12, 24, {ur: 1, cap: 24}) } S['fgs' + n] = c.build() }
  /* the holster at the hip: a dark sleeve round the barrel, a strap to the belt */
  const o = new Mesh(); loft(o, [[.185, .038, .0215, .0225, 2.4], [.180, .038, .0262, .0270, 2.4], [.100, .038, .0268, .0280, 2.6], [.030, .037, .0262, .0300, 2.8], [.018, .037, .0250, .0290, 2.8]], 21, {n: 18}); box(o, [-.0275, .044, -.010], [.0022, .016, .045], I3, 21); box(o, [0, .037, .060], [.0278, .0290, .0040], I3, 24);
  return {flaregun: g.build(), flare: f.build(), fshell: s.build(), fholster: o.build(), ...S};
}
