/* ===== The lobby people area =====
   Ranks (a simple name from the nights a player has played, survived and won as the monster), and the open lobby as a
   party in the woods (docs/work/lobby-ring.md): a big fire in the clearing and everybody in one wide ring round it, in the
   loadout and the pose they picked (11e-poses, 94k). The ring opens up as people come: they walk in out of the dark and take
   their place, and walk off again when they leave. You stand nearest the camera, which fits the whole ring to the free part of
   the screen, drifts a little when nobody touches it, and goes round and up and down when the woods are dragged.
   The scene only lives while the lobby is open: the menu's own person and monster are kept as they are and restored
   when it closes. */

const LOB_RANKS = [
  {name: 'Newcomer', at: 0},
  {name: 'Wanderer', at: 30},
  {name: 'Woodsman', at: 80},
  {name: 'Tracker', at: 160},
  {name: 'Nightwatch', at: 280},
  {name: 'Survivor', at: 440},
  {name: 'Old Hand', at: 650},
  {name: 'Legend', at: 900},
];
function lobStClean(st) {
  st = st && typeof st == 'object' ? st : {};
  const c = v => { const n = Math.floor(+v); return Number.isFinite(n) ? Math.max(0, Math.min(1e9, n)) : 0 };
  return {n: c(st.n), s: c(st.s), k: c(st.k)};
}
/* your own totals, with the nights still waiting on this device to reach the server */
function lobStMine() {
  let st = typeof ME == 'object' && ME ? ME.st : null;
  try { if (typeof statWithQueue == 'function') st = statWithQueue(st || {}); } catch (e) {}
  return lobStClean(st);
}
/* nights played count, and surviving and killing as the monster count more */
function lobRank(st) {
  const s = lobStClean(st), pts = s.n * 6 + s.s * 8 + s.k * 10;
  let i = 0; while (i + 1 < LOB_RANKS.length && pts >= LOB_RANKS[i + 1].at) i++;
  const cur = LOB_RANKS[i], next = LOB_RANKS[i + 1] || null;
  const pct = next ? Math.max(0, Math.min(1, (pts - cur.at) / (next.at - cur.at))) : 1;
  return {name: cur.name, tier: i, pts, next: next ? next.name : '', pct, n: s.n, s: s.s, k: s.k};
}
const lobRankName = st => lobRank(st).name;

const LOB_SC = {on: 0, sig: '', roster: null, ents: new Map(), gone: [], mine: null, seq: 0, d: 0, R: 0, orb: {yaw: 0, pitch: 0}, idle: 0, sway: 0, fire: null};
const LOB_Z = 5.4;          // the fire: in front of the menu's lamp post

function lobSceneActive() {
  return typeof LB == 'object' && LB && typeof $ == 'function' && $('lobby') && $('lobStage')
    && !$('lobby').hidden && $('lobby').classList.contains('inlobby')
    && typeof G == 'object' && G.phase == 'menu' && Array.isArray(G.ents) && G.ents.length >= 2 && G.ents[0] && G.ents[0].mon && G.ents[1];
}
/* everybody here in the order of the lobby (the same on every page, so neighbours are neighbours for everyone), you first */
function lobRoster() {
  const P = Array.isArray(LB.players) ? LB.players.slice(0, GAME_MAX) : [], me = typeof Net == 'object' ? Net.id : null;
  const say = p => p.id == me ? (typeof myName == 'function' ? myName() : p.name) : (p.name || '');
  const L = P.map(p => ({id: String(p.id), me: p.id == me, name: say(p) || '', ap: p.ap && typeof p.ap == 'object' ? p.ap : (p.id == me ? ME.ap : null), st: lobStClean(p.st), po: p.id == me ? lobPo() : lobPoOf(p), li: P.indexOf(p)}));
  const i = L.findIndex(p => p.me); return i > 0 ? [...L.slice(i), ...L.slice(0, i)] : L;
}

/* ---------- the ring ----------
   In the fire's own frame (metres, +z towards the camera). It is as wide as the picture allows: wider than deep on a wide
   screen, deeper than wide on an upright phone. */
const lobRingR = n => clamp(1.55 + .2 * n, 1.8, 4);
function lobRingKx() {
  const r = LOB_SC.st0, a = r ? r.width / max(1, r.height) : innerWidth / max(1, innerHeight);
  return clamp(.08 + .57 * a, .68, 1.06);
}
const LOB_FEW = {3: [-.98, 1.06, 3.62], 4: [-.84, 1.0, 2.56, 3.73], 5: [-.66, .76, 1.84, 2.66, 3.95]};   // (so few: evenly round, one would stand right behind the fire or behind you)
const LOB_PLC = {k: '', L: [], n: 0, off: 0};
/* where each of n stand: you first, a little to the side of the middle, the rest to the left of you and on round the fire.
   All of them face a point just before the ring, so every face is turned to you and none away from the fire. */
function lobPlaces(n, off = LOB_PLC.n == n ? LOB_PLC.off : 0) {
  const kx = lobRingKx(), key = n + '|' + kx.toFixed(2) + '|' + off.toFixed(3); if (LOB_PLC.k == key) return LOB_PLC.L;
  const R = lobRingR(n), rx = R * kx, rz = R / sqrt(kx), step = n == 2 ? 1.75 : TAU / n, a0 = n == 1 ? -.62 : -step / 2 + off, few = LOB_FEW[n], L = [];
  /* (behind the fire they stand a little closer, so that those at the sides are not one behind the other) */
  for (let i = 0; i < n; i++) { let a = few ? few[i] + off : wrapA(a0 + i * step); const s = abs(a) - PI / 2; if (s > 0 && n > 5) a += sign(a) * .15 * sin(2 * s); const x = sin(a) * rx, z = cos(a) * rz; L.push({a, x, z, yaw: atan2(-x, rz * 1.9 - z), rx, rz}) }
  Object.assign(LOB_PLC, {k: key, n, off}); return LOB_PLC.L = L;
}
/* how free everybody is seen from the front with the ring turned by this much: the least room between any two and the fire, as
   parts of the picture (P: their places, two together where they really stand) */
function lobFree(P, n) {
  const R = lobRingR(n), el = lobRise(), d = R * 2.5 + 2.2, cz = cos(el) * d, cy = .85 + sin(el) * d, V = P.map(q => { const x = q.x + (q.ox || 0), z = q.z + (q.oz || 0), D = cz - z; return {x: x / D, D, top: ((q.low ? 1.35 : 1.8) - cy) / D, face: ((q.low ? 1.15 : 1.62) - cy) / D, q} });
  let s = .12; for (const a of V) a.q.hid = 9; for (const a of V) { if (a.D > cz) s = min(s, abs(a.x) - .62 / cz - .2 / a.D + .03); for (const b of V) if (a.D < b.D - .3) { const o = abs(a.x - b.x) - .33 / a.D - .26 / b.D, up = b.face - a.top; const f = max(o, up > 0 ? min(up, .015) + o * .5 : -9); b.q.hid = min(b.q.hid, f); s = min(s, f) } }
  return s;
}
/* the ring stands in a glade: no tree so near that its branches hang before the lens, nothing lying about where people stand
   and walk, and the plants there go down as the ring opens (30-render, 34, 85, 54d mfPlant) */
const LOB_GLADE = 21;
const lobGlade = (x, z, r = LOB_GLADE) => LOB_SC.on && G.phase == 'menu' && LOB_SC.at && (x - LOB_SC.at[0]) ** 2 + (z - LOB_SC.at[2]) ** 2 < r * r;
const lobPlant = o => lobGlade(o[1], o[3], 9) ? smooth(-.1, .7, hypot(o[1] - LOB_SC.at[0], o[3] - LOB_SC.at[2]) - (LOB_SC.R || 0) * 1.06 - (o[0] == 3 || o[0] == 4 ? .9 : .35)) : 1;
const lobAt = (x, z) => menuAt(x - 2.6, LOB_Z + z);   // (beside the menu's lamp post, which is not drawn while they stand here: 30-render)

/* ---------- who is here, and where they are going ----------
   Every person has a walker h._w: where they are on the ring (a: the way round, k: 1 on it, more outside), how fast, and
   whether they come or go. Places change, people walk there on their own feet (lobStep). */
function lobDress(h, ap, sig) {
  h._apSig = sig; h.ap = wornAp(ap); h.lt = null; h.tool = null; h.act = null; h.useP = null; h._act = null;
  menuEquip(h, h.ap.st, true); menuHeadGear(h); refreshHold(h); h.kit0 = {lt: h.lt, tool: h.tool}; if (h.psx) { h.psx.id0 = -1; h.psx.stuck = null; if (h._w) h._w.set = 1 }
}
function lobSceneSync() {
  if (!lobSceneActive()) { lobSceneClear(); return }
  const P = lobRoster();
  if (!P.length) { lobSceneClear(); return }
  const own = G.ents[1], open = !LOB_SC.on, again = !open && (!LOB_SC.mine || LOB_SC.mine.e !== own);
  if (open || again) {
    /* (again: the menu stage was built anew after a night: this is the person to dress and put back) */
    LOB_SC.on = 1; LOB_SC.mine = {e: own, pos: [...own.pos], yaw: own.yaw, look: own.look, apSig: ''};
    if (typeof MENU == 'object' && MENU) MENU.swap = null;
    G.ents = G.ents.filter(e => !e._lob); LOB_SC.ents.clear(); LOB_SC.gone = []; own._w = null; LOB_SC.R = 0;
  }
  LOB_SC.roster = P; LOB_SC.at = lobAt(0, 0); LOB_SC.sig = P.map(p => [p.id, p.name, JSON.stringify(p.st), JSON.stringify(p.ap || null)].join('|')).join('~');
  const keep = new Set(), L = lobPlaces(P.length);
  P.forEach((p, i) => {
    const ap = cleanAp(p.ap || (p.me ? ME.ap : AP0 || {})), sig = JSON.stringify(ap); let h = own;
    keep.add(p.id);
    if (p.me && (open || again)) { own.pos = lobAt(L[i].x, L[i].z); own.yaw = own.look = menuR.yaw + L[i].yaw; own.vel = [0, 0, 0]; if (own.rig) own.rig.first = 1 }
    if (p.me) { if (LOB_SC.mine.apSig !== sig) { LOB_SC.mine.apSig = sig; lobDress(own, ap, sig) } }
    else {
      h = LOB_SC.ents.get(p.id);
      if (!h || !G.ents.includes(h)) {
        h = mkHunter({id: 300 + (++LOB_SC.seq), ap, name: '', show: 1});
        h._lob = 1; h.state = 'ok'; h.ground = true; h.vel = [0, 0, 0]; const come = !open && !again && !S.calm, w = come ? lobWalker(L[i], 1 + 7.5 / lobRingR(P.length), 1) : null; h.pos = w ? lobAt(sin(w.a) * L[i].rx * w.k, cos(w.a) * L[i].rz * w.k) : lobAt(L[i].x, L[i].z);
        lobDress(h, ap, sig); G.ents.push(h); LOB_SC.ents.set(p.id, h);
        /* whoever was here when the lobby opened stands in it; who comes later walks in out of the dark */
        if (w) { h._w = w; h.yaw = h.look = w.yaw }
      } else if (h._apSig !== sig) lobDress(h, ap, sig);
    }
    h._p = p; h._i = i;
  });
  for (const [id, h] of [...LOB_SC.ents]) if (!keep.has(id)) {
    LOB_SC.ents.delete(id); h._p = null;
    if (S.calm || !h._w || LOB_SC.gone.length > 2) G.ents = G.ents.filter(e => e !== h); else { h._w.out = 1; LOB_SC.gone.push(h) }
  }
  lobGroups(); lobPoseUI();
}
/* (a joiner starts in the dark behind the fire, where everybody can see them come, whatever is at the side of the screen, and goes
   round outside the ring to their place) */
const LOB_BACK = 2.45;
const lobWalker = (q, k = 1, come = 0) => { const w0 = wrapA(q.a), a = come && abs(w0) < LOB_BACK ? q.a + (w0 < 0 ? -1 : 1) * (LOB_BACK - abs(w0)) : q.a;
  return {a, k, va: 0, vk: 0, come, out: 0, yaw: k > 1 ? menuR.yaw + atan2(-sin(a) * q.rx, -cos(a) * q.rz) : q.yaw, ox: come ? 0 : q.ox || 0, oz: come ? 0 : q.oz || 0, p: null, set: 1} };
/* a speed that sets off and stops softly over the way that is left */
const lobPace = (v, left, top, acc, dt) => { const w = min(top, sqrt(2 * acc * abs(left))) * sign(left); return v + clamp(w - v, -acc * 1.6 * dt, acc * 1.6 * dt) };
function lobStep(dt) {
  const P = LOB_SC.roster, n = P.length, R0 = lobRingR(n), still = S.calm;
  /* the whole ring opens and closes softly */
  LOB_SC.R = !LOB_SC.R || still ? R0 : damp(LOB_SC.R, R0, 1.5, dt); const rk = LOB_SC.R / R0;
  const walk = (h, q) => {
    let w = h._w; if (!w) w = h._w = lobWalker(q);
    const rx = q.rx * rk, rz = q.rz * rk, r = (rx + rz) / 2, ta = w.out ? w.a : w.a + wrapA(q.a - w.a), da = ta - w.a, tk = w.out ? 1 + 9 / r : w.come ? 1 + min(1.15, max(0, abs(da) * r - .35)) / r : 1, dk = tk - w.k;
    if (still && !w.out) { w.a = q.a; w.k = 1; w.va = w.vk = 0; w.ox = q.ox || 0; w.oz = q.oz || 0 }
    else {
      /* first up from the knee or the log, then off */
      const lo = h.rig.px ? max(h.rig.px.b.kn || 0, h.rig.seatK || 0) : 0, go = 1 - smooth(.08, .35, lo);
      w.va = lobPace(w.va, da * r, (w.come ? 1.8 / max(1, w.k) * smooth(3.6, 1.4, (w.k - 1) * r) : 1.15) * go, 1.3, dt); w.a += clamp(w.va * dt / r, -abs(da), abs(da));
      w.vk = lobPace(w.vk, dk * r, (w.come ? sqrt(max(.1, 1.85 ** 2 - (w.va * w.k) ** 2)) : w.out ? 1.75 : .9) * go, 1.5, dt); w.k += clamp(w.vk * dt / r, -abs(dk), abs(dk));
      /* nearer to somebody for a pose together, and back */
      const ex = (w.out ? 0 : q.ox || 0) - w.ox, ez = (w.out ? 0 : q.oz || 0) - w.oz, el = hypot(ex, ez); if (el > 1e-4) { const s = min(el, .8 * dt, el * 3 * dt + .0004); w.ox += ex / el * s; w.oz += ez / el * s }
    }
    if (w.come && w.k < 1.02 && abs(da) * r < .1) w.come = 0;
    const p = lobAt(sin(w.a) * rx * w.k + w.ox, cos(w.a) * rz * w.k + w.oz), o = w.p, first = !o || hypot(p[0] - o[0], p[2] - o[2]) > (still ? .2 : .6);
    w.p = p; w.first = first; h.pos = p; h.state = 'ok'; h.ground = true; h.tt = 0;
    h.vel = first || !(dt > 0) ? [0, 0, 0] : [(p[0] - o[0]) / dt, 0, (p[2] - o[2]) / dt];
    const v = hypot(h.vel[0], h.vel[2]), far = w.out ? 9 : hypot(da * r, dk * r);
    /* on the way they look where they go; the last steps are taken facing the others */
    const ty = v > .55 && far > .8 ? atan2(h.vel[0], h.vel[2]) : menuR.yaw + (q.face ?? q.yaw), y0 = first ? ty : h.yaw;
    h.yaw = first ? ty : y0 + clamp(wrapA(ty - y0) * (1 - exp(-4.5 * dt)), -3.2 * dt, 3.2 * dt); w.v = v; w.far = far; w.at = !w.out && far < (w.at ? .14 : .05) && v < .2 && abs(wrapA(ty - h.yaw)) < .5;
    if (first) { h.rig.first = 1; h.look = h.yaw }
    lobMind(h, w, dt);
  };
  P.forEach((p, i) => { const h = lobScenePlayerEnt(p); if (h) walk(h, lobTarget(i, n)) });
  LOB_SC.gone = LOB_SC.gone.filter(h => { if (!G.ents.includes(h)) return false; walk(h, {...lobPlaces(1)[0], a: h._w.a}); if (h._w.k * (LOB_SC.R || 1) < LOB_SC.R + 8.3) return true; G.ents = G.ents.filter(e => e !== h); return false });
}
function lobSceneClear() {
  if (LOB_SC.on && typeof G == 'object' && Array.isArray(G.ents)) {
    const own = LOB_SC.mine && LOB_SC.mine.e;
    G.ents = G.ents.filter(e => !e._lob);
    if (own) {
      for (const k of ['_w', '_p', '_i', '_act', 'psx', 'kit0']) delete own[k];
      if (G.phase == 'menu' && G.ents[1] === own) {
        own.pos = [...LOB_SC.mine.pos]; own.yaw = LOB_SC.mine.yaw; own.look = LOB_SC.mine.look; own.vel = [0, 0, 0]; own.pitch = 0; own.show = 1; own.seat = null; own.act = null; own.useP = null; own.wt = null;
        if (own.rig) own.rig.first = 1;
        menuEquip(own, own.ap.st, true);
        try { menuSync() } catch (e) {}
      }
    }
  }
  LOB_SC.ents.clear(); LOB_SC.gone = []; LOB_SC.on = 0; LOB_SC.sig = ''; LOB_SC.roster = null; LOB_SC.mine = null; LOB_SC.d = LOB_SC.R = LOB_SC.idle = LOB_SC.sway = 0; LOB_SC.orb.yaw = LOB_SC.orb.pitch = 0; LOB_SC.fit = LOB_SC.L = LOB_SC.news = LOB_SC.kx = null; LOB_SC.cheer = LOB_SC.full = LOB_SC.ready = LOB_SC.cd = 0; if (typeof lobPoseBox == 'function' && $('poseBox')) lobPoseBox(false);
}
function lobScenePlayerEnt(p) { return p.me ? (G.ents && G.ents[1]) : LOB_SC.ents.get(p.id) }

/* ---------- the camera ----------
   It looks at the ring from the side you stand on, a little from above so that those behind are seen between and over those in
   front, and just far enough to have all of them in the free part of the screen. */
function lobRise() { const n = LOB_SC.roster ? LOB_SC.roster.length : 1, r = LOB_SC.st0, a = r ? r.width / max(1, r.height) : 1.6, q = clamp((n - 1) / 9); return lerp(lerp(.16, .44, q), lerp(.085, .345, q ** .8), smooth(.8, 1.7, a)) }
/* the way there and the distance for one view of the ring: the points to have in the picture, in the free part of it */
function lobFit(yaw, el, C, pts, V) {
  const back = [sin(yaw) * cos(el), sin(el), cos(yaw) * cos(el)], {hx, hy, nx, ny, w, h} = V; let lo = 2.6, hi = 60, D = null, cam = null;
  const look = d => {
    cam = madd(C, back, d); D = mul(back, -1); let X0, X1, Y0, Y1;
    for (let q = 0; q < 5; q++) {
      const R = norm(cross(D, [0, 1, 0])), U = cross(R, D); X0 = Y0 = 1e9; X1 = Y1 = -1e9;
      for (const p of pts) { const v = sub(p, cam), z = max(.3, dot(v, D)), x = dot(v, R) / z, y = dot(v, U) / z; X0 = min(X0, x); X1 = max(X1, x); Y0 = min(Y0, y); Y1 = max(Y1, y) }
      const ex = (X0 + X1) / 2 - nx * hx, ey = (Y0 + Y1) / 2 - ny * hy; if (abs(ex) + abs(ey) < 3e-4) break;
      D = norm(add(D, add(mul(R, ex), mul(U, ey))));
    }
    return max((X1 - X0) / (2 * hx * w), (Y1 - Y0) / (2 * hy * h));
  };
  for (let i = 0; i < 13; i++) { const m = (lo + hi) / 2; if (look(m) > 1) lo = m; else hi = m }
  look(hi); return hi;
}
function lobStageBox() { const s = $('lobStage'); return s && s.getBoundingClientRect ? s.getBoundingClientRect() : null }
function lobCamTick(dt) {
  if (!LOB_SC.roster) lobSceneSync();
  const own = G.ents[1], P = LOB_SC.roster || []; if (!own || !P.length) return {cam: [0, 10, 20], D: [0, 0, -1], fov: .5, foc: own};
  const r = lobStageBox(), W = innerWidth, H = innerHeight, has = r && r.width > 40 && r.height > 30;
  const s0 = LOB_SC.st0 = has ? r : {left: W * .3, top: H * .1, width: W * .68, height: H * .7}, pb = lobPoseOpen() ? $('poseBox').offsetHeight || 0 : 0;
  const st = LOB_SC.st = pb ? {left: s0.left, top: s0.top, width: s0.width, height: max(60, s0.height - pb)} : s0;   // (over the open row of poses)
  if (has) { const f = Math.round(H - st.top - st.height) + 'px'; if (f != LOB_SC.foot) document.documentElement.style.setProperty('--wfoot', LOB_SC.foot = f) }   // the news and the countdown stand on the foot of the woods (ui-play2-lobby.css)
  /* another shape of screen, another shape of ring; on opening they stand in it at once */
  const kx = lobRingKx(); if (LOB_SC.kx != kx) { LOB_SC.kx = kx; if (!LOB_SC.d) for (const e of G.ents) if (e._w && !e._w.come) e._w = null; lobGroups() }
  lobEnv(); lobPadTurn(dt || .016); lobParty(dt); lobStep(dt);
  /* the free part of the screen, in the lens' own terms (draw works out hx, hy from the screen the same way) */
  const fov = .44; let hy = fov, hx = fov * (W / max(1, H)); if (W / max(1, H) < 1) { hy = fov * 1.18; hx = hy * (W / max(1, H)) }
  const top = 14, foot = 10, V = {hx, hy, w: st.width / W * .95, h: max(40, st.height - top - foot) / H, nx: (st.left + st.width / 2) / W * 2 - 1, ny: 1 - (st.top + top + (st.height - top - foot) / 2) / H * 2};
  /* nobody touches it: a slow drift from side to side */
  const orb = LOB_SC.orb, rise = lobRise(); LOB_SC.idle = LOB_SC.held ? 0 : LOB_SC.idle + dt; LOB_SC.sway = damp(LOB_SC.sway, S.calm || LOB_SC.idle < 3 ? 0 : 1, .7, dt);
  orb.lo = -(rise - .035) / 1.05; orb.pitch = max(orb.pitch, orb.lo);
  const n = P.length, yaw = menuR.yaw + orb.yaw + LOB_SC.sway * .07 * sin(T0 * .16), el = clamp(rise + orb.pitch * 1.05 + LOB_SC.sway * .008 * sin(T0 * .11 + 1), .03, 1.2), C = lobAt(0, 0); C[1] += .85;
  /* what has to be in it: the places themselves (people on their way to them walk into the picture) */
  const hi = n < 5 && P.map((p, i) => { const h = lobScenePlayerEnt(p), t = POSES[p.pose]; return h && h.kit0 && t && t.k == 'high' ? 1 : 0 }), sd = [cos(yaw), 0, -sin(yaw)], pts = []; lobPlaces(n).forEach((q, i) => { const m = LOB_SC.L && LOB_SC.L[i] || q, p = lobAt(q.x + (m.ox || 0), q.z + (m.oz || 0)), w = n < 6 ? .66 : .55; for (const s of [-w, w]) for (const y of [-.02, hi && hi[i] ? 2.75 : 1.98]) pts.push([p[0] + sd[0] * s, p[1] + y, p[2] + sd[2] * s]) });
  for (const s of [-.8, .8]) { const p = lobAt(0, 0); pts.push([p[0] + sd[0] * s, p[1], p[2] + sd[2] * s]) }
  const key = [n, hi, yaw.toFixed(3), el.toFixed(3), hx.toFixed(3), hy, V.w.toFixed(3), V.h.toFixed(3), V.nx.toFixed(3), V.ny.toFixed(3)].join();
  if (!LOB_SC.fit || LOB_SC.fit.key != key) LOB_SC.fit = {key, d: lobFit(yaw, el, C, pts, V)};
  const fresh = !LOB_SC.d; LOB_SC.d = fresh ? LOB_SC.fit.d : damp(LOB_SC.d, LOB_SC.fit.d, 2.2, dt || .016);
  const d = LOB_SC.d, back = [sin(yaw) * cos(el), sin(el), cos(yaw) * cos(el)], cam = madd(C, back, d); cam[1] = max(cam[1], terrainH(cam[0], cam[2]) + .5);
  /* the middle of them in the middle of the free part, wherever the camera is on its way */
  let D = mul(back, -1), X0, X1, Y0, Y1; for (let q = 0; q < 5; q++) {
    const R = norm(cross(D, [0, 1, 0])), U = cross(R, D); X0 = Y0 = 1e9; X1 = Y1 = -1e9;
    for (const p of pts) { const v = sub(p, cam), z = max(.3, dot(v, D)), x = dot(v, R) / z, y = dot(v, U) / z; X0 = min(X0, x); X1 = max(X1, x); Y0 = min(Y0, y); Y1 = max(Y1, y) }
    D = norm(add(D, add(mul(R, (X0 + X1) / 2 - V.nx * hx), mul(U, (Y0 + Y1) / 2 - V.ny * hy))));
  }
  MENU.camInfo = {cam, D, hx, hy}; lobNames(dt);
  /* (a phone draws those farther off as far as they are: 12-human) */
  for (const h of G.ents) if (h._w) { const far = dist(h.pos, cam); h.show = Q !== QUAL.low || far < (h.show ? 6.3 : 5.9) ? 1 : 0 }
  DOF.focus = d; DOF.amt = 0; DOF.on = 1;
  const m = G.ents[0]; if (m && typeof monTick == 'function') { try { monTick(m, cam, dt) } catch (e) {} }
  return {cam, D, fov, foc: {pos: lobAt(0, 0), id: -1, rig: own.rig}};
}

/* ---------- the fire and the light ----------
   The fire is the light of the place: warm on everybody, long shadows behind them. Two soft lights from where you look, low so
   that they reach faces and hardly the ground, keep every face readable, and a cold one from behind parts people from the dark.
   A torch or a flashlight here is only a glow beside whoever holds it: twelve of them as strong as in a night burnt the ground
   out and took the places of the lights that show the faces. */
function lobEnv() {
  menuEnv(); env.amU = [.115, .125, .15]; env.amD = [.06, .062, .07];
}
function lobMeshes() {
  if (LOB_SC.ms === MS.torch && MS.lobFire) return; LOB_SC.ms = MS.torch;
  const m = new Mesh(), r = rng(47); stones(m, 0, 0, .74, 14, .19, 9, -.05);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + r() * .3, l = .56 + r() * .14, t = .46 + r() * .16; m.tube([[cos(a) * l, .05, sin(a) * l], [cos(a + .12) * .07, t, sin(a + .12) * .07]], [.062 + r() * .018, .042], 7, i % 3 ? 21 : L.OAK, {ur: 1, cap: 21}) }
  m.tube([[0, -.02, 0], [0, .025, 0]], [.62, .55], 14, 21, {ur: 1, cap: 21}); MS.lobFire = m.build();
  const s = new Mesh(); s.tube([[-.62, .2, .01], [-.2, .215, 0], [.25, .21, .015], [.64, .2, 0]], [.215, .205, .2, .19], 12, L.OAK, {ur: 2, vs: .4, cap: L.RINGS}); MS.lobSeat = s.build();
}
function lobLights(LC) {
  const P = LOB_SC.roster; if (!P || !P.length) return;
  const R = LOB_SC.R || lobRingR(P.length), f = lobAt(0, 0), cam = MENU.camInfo && MENU.camInfo.cam, F = flick(771) * .6 + .42;
  const ux = cam ? cam[0] - f[0] : 0, uz = cam ? cam[2] - f[2] : 1, ul = hypot(ux, uz) || 1, u = [ux / ul, 0, uz / ul], sd = [u[2], 0, -u[0]];
  const at = (z, x, y) => [f[0] + u[0] * z + sd[0] * x, f[1] + y, f[2] + u[2] * z + sd[2] * x], k = .86 + R * .13;
  for (const l of LC) if (l.tor || l.own) { l.c = l.c.map(v => v * .3); l.r *= .6 }
  LC.push({p: [f[0] + sin(T0 * 7) * .03, f[1] + 1.2, f[2] + cos(T0 * 9) * .03], c: [8.4 * F * k, 3.7 * F * k, 1.3 * F * k], r: R + 15, i: 771, keep: 1});
  LC.push({p: at(R + 6, 2.8, 1.45), c: [13 * k, 10.8 * k, 8.6 * k], r: R * 2 + 16, keep: 1});
  LC.push({p: at(R + 6, -3.2, 1.45), c: [9.4 * k, 9.2 * k, 9.2 * k], r: R * 2 + 16, keep: 1});
  LC.push({p: at(-R - 3.4, .6, 3.4), c: [3.0 * k, 3.9 * k, 5.6 * k], r: R * 2 + 10, keep: 1});
}
/* the fire itself, the logs people sit on and what they set down (85 draw; flame: its own drawing of a flame) */
function lobDraw(cam, LC, parts, dt, props, flame) {
  if (!LOB_SC.on || !LOB_SC.roster || !lobSceneActive()) return;
  lobMeshes(); const f = lobAt(0, 0), i = 771;
  props.push({m: 'lobFire', p: f, q: qY(.4), ts: 0}, {m: 'mfcoal', p: add(f, [0, .02, 0]), q: qY(1), s: [1.7, 1.5, 1.7], ts: 0});
  flame(add(f, [0, .30, 0]), .92, i); flame(add(f, [.24, .16, .12]), .66, i + 5); flame(add(f, [-.23, .16, .06]), .62, i + 9); flame(add(f, [.02, .16, -.24]), .58, i + 13);
  if (random() < dt * (S.calm ? 1.5 : 4)) { const a = random() * TAU; part({p: add(f, [cos(a) * .12, 1.0, sin(a) * .12]), v: [.05 + WX.wd[0] * .22 + cos(a) * .06, .85, WX.wd[1] * .22 + sin(a) * .06], life: 4.5, s: .13, gr: .34, t: 3, c: [.085, .074, .066, .20]}) }
  lobThings(cam, LC, dt, props, flame);
}


/* the player's own choice for what they drag with (Settings, Controls: flip up and down) */
const lobFlip = t => ctlOf('i', t == 'pad' ? 'pad' : t == 'touch' || t == 'pen' ? 'touch' : 'kb') ? -1 : 1;
/* a controller: the right stick does the same, the same way round, while nothing is open over the lobby; pressed, it turns back to the front */
const lobTurns = () => !!LOB_SC.on && !$('lobStage').hidden && !lobPopOn() && navTop()?.screen == $('lobby');
function lobPadTurn(dt) {
  const g = NV.mode == 'pad' && padOf(); if (!g || !lobTurns()) return;
  const [x, y] = stickOut(...padRest(g, 1), .15), o = LOB_SC.orb, v = clamp(ctlOf('s', 'pad'), .5, 2);
  if (g.buttons[11] && g.buttons[11].pressed) { o.yaw = o.pitch = 0; return }
  o.yaw -= x * 1.9 * v * dt; o.pitch = clamp(o.pitch + y * .8 * v * dt * lobFlip('pad'), o.lo ?? -.5, .55);
}

/* the camera walks around the group: drag the people area to see everyone from every side */
(function lobOrbitBind() {
  const st = $('lobStage'); if (!st || st._orb) return; st._orb = 1;
  let drag = null;
  st.addEventListener('pointerdown', e => {
    if (e.button != null && e.button !== 0) return;
    if (e.target.closest && e.target.closest('button')) return;
    drag = {id: e.pointerId, x: e.clientX, y: e.clientY, yaw: LOB_SC.orb.yaw, pitch: LOB_SC.orb.pitch, x0: e.clientX, y0: e.clientY, far: 0}; LOB_SC.held = 1;
    st.classList.add('dragging');
    try { st.setPointerCapture(e.pointerId) } catch (err) {}
    e.preventDefault();
  });
  st.addEventListener('pointermove', e => {
    if (!drag && e.pointerType == 'mouse') { const p = lobWho(e.clientX, e.clientY); LOB_SC.hov = p ? p.id : null; st.classList.toggle('one', !!p) }
    if (!drag || e.pointerId !== drag.id) return; drag.far = max(drag.far, hypot(e.clientX - drag.x0, e.clientY - drag.y0)); if (drag.far < 7) return;   // (a tap that trembles is still a tap)
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    LOB_SC.orb.yaw = drag.yaw - dx * .006;
    /* up and down as in a night: dragging down looks down on them (the camera rises), dragging up looks up (owner message 336);
       turned round for whoever flips up and down in Controls */
    LOB_SC.orb.pitch = clamp(drag.pitch + dy * .0035 * lobFlip(e.pointerType), LOB_SC.orb.lo ?? -.5, .55);
    if (LOB_SC.orb.pitch != drag.pitch + dy * .0035 * lobFlip(e.pointerType)) { drag.pitch = LOB_SC.orb.pitch; drag.y = e.clientY }   // at the end of the way: back again from here
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const tap = e.type == 'pointerup' && drag.far < 7 && hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7; drag = null; LOB_SC.held = 0; LOB_SC.idle = 0; st.classList.remove('dragging');
    if (tap) { lobTap(e.clientX, e.clientY) }
  };
  st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  st.addEventListener('pointerleave', () => { LOB_SC.hov = null; st.classList.remove('one') });
  st.addEventListener('dblclick', e => { if (lobWho(e.clientX, e.clientY)) return; LOB_SC.orb.yaw = 0; LOB_SC.orb.pitch = 0 });
})();

