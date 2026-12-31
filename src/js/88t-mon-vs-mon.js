/* ===== Monsters and each other (owner message 300: "make sure the monsters can contact each other, and they can also hurt each other and stuff
   like that unless friendly fire is turned off") =====
   They have bodies: they no longer walk through one another. What a player's creature swings, rams with, drops both fists on or throws
   reaches another creature as it reaches a person, with a creature's weight against it: it is shoved, it staggers, only a charge or a boulder
   takes it off its feet, and the one who charges is stopped by it. That is the host's switch 'Friendly fire: monsters' (opt.ffm, off unless
   turned on: message 383), beside the one for people (opt.ff). Off, nothing of this hurts: they only bump and shove.
   The computer's creatures start nothing: they never aim at one another, and a blow of theirs meant for a person only shoves one that is in the
   way. All of it is wrapped round the blows in 46c and 46, so those stay as they are. Only the host decides. */
const MVM = {k: 1.55, reach: 1.0, apart: 1.65, far: 2.4, down: 8};
const ffMon = () => !!(G.setup && G.setup.opt && G.setup.opt.ffm === true);
const mvmPulls = m => !!m.ai && !m.human;   // the computer's: a shove, no harm
const mvmList = m => monsters().filter(o => o !== m && alive(o) && !o.sub && !o.out && o.state != 'tree' && abs(o.pos[1] - m.pos[1]) < 2.6);
const mvmSee = (m, o) => !wallCut(add(m.pos, [0, 1.7, 0]), add(o.pos, [0, o.state == 'down' ? .6 : 1.5, 0]));
/* dmg as a person would take it; kn as in 46c monHitH */
function mvmHit(m, o, dmg, dir, kn, how) {
  const hurt = ffMon() && !mvmPulls(m), P = o.rig && o.rig.w, at = P && P.che ? [...P.che] : add(o.pos, [0, 1.8, 0]);
  if (hurt) { hurtMon(o, dmg * mtOf(m).hit * monBlow(m) * MVM.k, m, how, bloodOf(how)); m.hs = max(m.hs || 0, .06) }
  emit('snd', {n: 'thud', p: at, v: min(1, .5 + dmg / 50)}); if (!alive(o)) return;
  o.vel = add(o.vel, mul([dir[0], 0, dir[2]], (hurt ? 1.5 : 1) * (1 + 2.6 * kn))); if (o.state != 'ok') return; o.stag = max(o.stag || 0, min(.8, (.2 + .3 * kn) * mtOf(o).stag));
  /* off its feet: only something with real weight behind it, and not again and again */
  if (hurt && kn >= 1.35 && G.t > (o.noDown || 0)) { o.noDown = G.t + MVM.down; o.downT = 1.2; o.anim = null; o.charge = 0; setState(o, 'down'); o.deadDir = 1; o.fallK = [dir[0] * 1.6, .25, dir[2] * 1.6]; emit('snd', {n: 'growl', p: o.pos, id: o.id}) }
}
/* the claws: the same slice of the arc as for people (46c swipeStep) */
{ const f = swipeStep; swipeStep = (m, a) => {
    const b0 = a.bp ?? swipeBearing(a, .26), r = f(m, a); if (a.t < mfOf(m, 'claw').from || a.t > .58 || a.bp == null) return r; const lo = min(b0, a.bp), hi = max(b0, a.bp), fw = dirOf(m.yaw), lf = [fw[2], 0, -fw[0]], sg = Math.sign(a.bp - b0) || 1;
    for (const o of mvmList(m)) {
      const L = a.mm || (a.mm = []); if (L.includes(o.id)) continue; const v = sub(o.pos, m.pos), d = hypot(v[0], v[2]); if (d > MC.reach + MVM.reach) continue;
      const hb = atan2(v[0] * lf[0] + v[2] * lf[2], v[0] * fw[0] + v[2] * fw[2]), pad = atan2(.75, max(d, .6)); if (hb + pad < lo || hb - pad > hi || !mvmSee(m, o)) continue;
      L.push(o.id); a.hit = 1; const D = a.v == 3 ? MC.backD : MC.swipeD, th = clamp(hb, -1.6, 1.6);
      mvmHit(m, o, rnd(D[0], D[1]) * mfOf(m, 'claw').D[a.v - 1], norm(add(add(mul(fw, cos(th) - .6 * sin(th) * sg), mul(lf, sin(th) + .6 * cos(th) * sg)), [0, 0, 0])), a.v == 3 ? 1 : .55, 'claw');
    }
    return r } }
/* both fists: what is under them, and round it */
{ const f = smashHit; smashHit = (m, a) => {
    const r = f(m, a), fw = dirOf(m.yaw), K = mfOf(m, 'smash'), C = add(m.pos, [fw[0] * K.at, 0, fw[2] * K.at]), ch = a.ch || 0, R = MC.smashR * (.85 + .25 * ch) + .5;
    for (const o of mvmList(m)) { const v = sub(o.pos, C), d = hypot(v[0], v[2]); if (d > R || !mvmSee(m, o)) continue; mvmHit(m, o, lerp(MC.smashD[0], MC.smashD[1], ch) * (1 - .55 * clamp((d - .9) / (R - .9))), d > .2 ? norm([v[0], 0, v[2]]) : fw, .7 + .6 * ch, 'smash') }
    return r } }
/* a charge: body against body. Whoever charges is stopped by it, and shaken */
{ const f = bargeStep; bargeStep = (m, a) => {
    if (a.t >= .04 && a.t <= .5 && !a.mm && a.vid == null) { const fw = dirOf(m.yaw), lf = [fw[2], 0, -fw[0]], sp = hypot(m.vel[0], m.vel[2]);
      for (const o of mvmList(m)) { const v = sub(o.pos, m.pos), ah = v[0] * fw[0] + v[2] * fw[2], sd = v[0] * lf[0] + v[2] * lf[2]; if (ah < -.1 || ah > 2.3 || abs(sd) > 1.5 || !mvmSee(m, o)) continue;
        a.mm = [o.id]; a.hit = 1; mvmHit(m, o, rnd(MC.bargeD[0], MC.bargeD[1]) * clamp(sp / 8, .7, 1.15), norm(add(mul(fw, .85), mul(lf, (sd >= 0 ? 1 : -1) * .4))), sp > 7 ? 1.4 : .9, 'ram');
        m.vel[0] *= .3; m.vel[2] *= .3; m.stag = max(m.stag || 0, .3); a.t = max(a.t, .47); break } }
    return f(m, a) } }
/* a thing swung as a club (46 bashHit) */
{ const f = bashHit; bashHit = m => {
    const k = m.tool && m.tool.k, r = f(m), fw = dirOf(m.yaw); if (!k) return r;
    for (const o of mvmList(m)) { const v = sub(o.pos, m.pos), d = hypot(v[0], v[2]); if (d > 3.6 || (v[0] * fw[0] + v[2] * fw[2]) / max(d, .3) < .5 || !mvmSee(m, o)) continue; mvmHit(m, o, (BASHD[k] || 20) * rnd(.85, 1.15), norm([v[0], 0, v[2]]), k == 'boulder' ? 1.4 : .9, 'mb_' + k) }
    return r } }
/* thrown things (40-sim itemsStep asks): does it strike this creature, and how hard */
const mvmThrown = (it, o) => { const m = src_(it); return !!m && m !== o && ffMon() && !mvmPulls(m) && !skinIs(o) };
function mvmStruck(it, o, src) { const k = it.k, big = bigCarry(k) || hurlOf(k), v = norm([it.v[0], 0, it.v[2]]); mvmHit(src, o, max(MON_THROW[k] ?? 5, THROWD[k] || 0) * .8, v, k == 'boulder' ? 1.4 : big ? 1 : .4, 't_' + k) }
/* somebody it threw comes down against another creature: the flight ends there */
{ const f = thrownStep; thrownStep = (m, dt) => {
    for (const h of hunters()) { if (!(h.flyT > 0) || h.flyBy != m.id || !alive(h)) continue; for (const o of mvmList({...m, pos: h.pos})) if (o.id != m.id && hypot(o.pos[0] - h.pos[0], o.pos[2] - h.pos[2]) < 1.2 && h.pos[1] < o.pos[1] + 2.8) { mvmHit(m, o, 22, norm([h.vel[0], 0, h.vel[2]]), .8, 't_body'); h.flyT = 0; h.flyP = null; h.vel = [-h.vel[0] * .15, 1, -h.vel[2] * .15]; break } }
    return f(m, dt) } }
/* what a creature does to a creature is no feat of a hunter's (96b) */
{ const f = achNote; achNote = (e, k, o) => e && e.mon && (k == 'hm' || k == 'mk') ? undefined : f(e, k, o) }
/* ---------- bodies ---------- */
function mvmApart() {
  const L = monsters().filter(m => alive(m) && !m.sub && !m.out && m.state != 'tree'); if (L.length < 2) return;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], small = skinIs(a) || skinIs(b); let dx = b.pos[0] - a.pos[0], dz = b.pos[2] - a.pos[2], d = hypot(dx, dz); const R = a.state == 'down' || b.state == 'down' ? 1.1 : small ? 1.15 : MVM.apart; if (d >= R || abs(a.pos[1] - b.pos[1]) > (small ? 1.7 : MVM.far)) continue;
    if (d < .02) { dx = sin(a.id); dz = cos(a.id); d = 1 } const n = [dx / d, dz / d], q = min(.16, (R - min(d, R)) * .5), rv = (a.vel[0] - b.vel[0]) * n[0] + (a.vel[2] - b.vel[2]) * n[1];
    for (const [m, s] of [[a, -1], [b, 1]]) { if (m.state == 'hold' || m.state == 'kill') continue; const p = collide([m.pos[0] + n[0] * q * s, m.pos[1], m.pos[2] + n[1] * q * s], .8); m.pos[0] = p[0]; m.pos[2] = p[2]; const v = (m.vel[0] * n[0] + m.vel[2] * n[1]) * -s; if (v > 0) { m.vel[0] += n[0] * v * s * .7; m.vel[2] += n[1] * v * s * .7 } }
    if (rv > 4.5 && G.t > (a.mvB || 0)) { a.mvB = b.mvB = G.t + .8; for (const m of [a, b]) m.stag = max(m.stag || 0, min(.45, .1 + rv * .035)); emit('snd', {n: 'thud', p: mix3(a.pos, b.pos, .5), v: min(1, rv / 9)}); emit('snd', {n: 'growl', p: b.pos, id: b.id, v: .6}) }
  }
}
{ const f = carHost; carHost = () => { f(); fenced('monsters apart', mvmApart) } }
