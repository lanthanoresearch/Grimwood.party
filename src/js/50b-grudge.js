/* ===== When your own people turn on you (owner message 218) =====
   "They shouldn't turn on you for an accident. But if you keep hurting them, if it can't be an accident, especially when
   the monster isn't around, they will turn on you and club you to death."
   Everybody who hurts people carries a tally (e.wrg): how much harm, in how many separate blows, over how long, and how
   many it killed. It counts as meant only when all of it adds up: enough harm, more than a blow or two, spread over more
   than a moment. The last blow that kills somebody counts for a little extra, not for the whole: alone it is an
   accident. Harm done while the monster is close counts for less than half (you were swinging at that). Left alone, the
   tally fades. Then those who were hurt or saw it go for whoever did it, with what they have in their hands, until that
   person is dead or has got away. The timid ones run instead. The host decides; everybody sees it. */
const WRONG = {need: 85, blows: 3, span: 2.5, kill: 22, mon: .4, monNear: 26, wait: 14, fade: 1.6, see: 32, hear: 13, lose: 48, calm: 75};
/* src hurt h by d points (before it is taken off); dead: that was the last of them */
function wrongDone(src, h, d, dead) {
  if (!src || src === h || src.mon || h.mon || src.ai || d <= 0) return;
  /* hitting back is no wrong: at one who came for you, at one the others have turned on (you are helping them), or at
     somebody who hurt you first, for as long as it stays in proportion to what they did */
  if (h.ai && h.ai.mad && h.ai.mad.id == src.id && G.t - h.ai.mad.t < 60) return;
  if (hunters().some(o => o !== h && alive(o) && madAt(o, h))) return;
  if (h.wrg && h.wrg.who.has(src.id) && (h.wrg.back = (h.wrg.back || 0) + d) <= h.wrg.v * 1.5 + 30) return;
  const w = src.wrg || (src.wrg = {v: 0, n: 0, k: 0, t0: G.t, t: -99, who: new Set()});
  if (G.t - w.t > .35) { if (!w.n) w.t0 = G.t; w.n++ }
  const near = monsters().some(m => alive(m) && dist(m.pos, src.pos) < WRONG.monNear);
  w.v += (min(d, 100) + (dead ? WRONG.kill * (1 + w.k) : 0)) * (near ? WRONG.mon : 1);
  if (dead && !near) w.k++;
  w.t = G.t; w.who.add(h.id);
  const T = G.t - w.t0, long = T >= WRONG.span && w.n >= (w.k > 1 ? 2 : WRONG.blows);
  /* somebody healthy cut down in two or three quick blows is dead before it can have lasted: that was no accident either */
  if (w.v >= WRONG.need && (long || dead && !near && w.n >= 2 && T >= 1)) turnOn(src, near);
}
/* a tally left alone fades (from simStep, a few times a second is enough) */
function wrongFade(dt) {
  for (const e of G.ents) { const w = e.wrg; if (!w || G.t - w.t < WRONG.wait) continue; w.v -= WRONG.fade * dt; if (w.v <= 0) e.wrg = null }
}
/* everybody who knows of it takes a side */
function turnOn(src, near) {
  let k = 0;
  for (const o of hunters()) {
    const A = o.ai; if (!A || o === src || !alive(o) || A.mad && A.mad.id == src.id) continue;
    const d = dist(o.pos, src.pos), was = src.wrg.who.has(o.id);
    if (!was && d > WRONG.hear && !(d < WRONG.see && los(add(o.pos, [0, 1.6, 0]), add(src.pos, [0, 1.2, 0])))) continue;
    if (A.brave < .3 && !was || near && A.brave < .55) { A.gone = G.t + 14; A.ga = atan2(o.pos[0] - src.pos[0], o.pos[2] - src.pos[2]); continue }
    A.mad = {id: src.id, t: G.t, go: G.t + .5 + r01() * 1.1 + k++ * .35, seen: G.t}; A.gone = 0; A.hide = 0; A.goal = null;
  }
  if (k) emit('snd', {n: 'shout', p: src.pos});
}
const madAt = (e, h) => !!(e.ai && e.ai.mad && e.ai.mad.id == h.id);
/* somebody who has turned on another: after them and at them. true: that is all they do now */
function madAI(e, A, I, H, dt) {
  const M = A.mad; if (!M) return false;
  const f = H.find(h => h.id == M.id), th = A.threat;
  if (!f || !ffOn() || G.t - M.t > WRONG.calm) { A.mad = null; return false }
  /* the monster comes first, just as far off and as long as it always counts (humAI), and so does getting out of deep water */
  if (e.state != 'ok' || e.wsw && (e.tired || e.en <= 22 || e.drown)) return false;
  if (th && G.t - th.t < 7 && dist(th.p, e.pos) < (th.see && G.t - th.t < .5 && hypot(th.v[0], th.v[2]) > 4 ? 40 : 27)) return false;
  const d = dist2(f.pos, e.pos), see = d < 6 || d < WRONG.lose && los(add(e.pos, [0, 1.6, 0]), add(f.pos, [0, 1.1, 0]));
  if (see) { M.seen = G.t; M.p = [...f.pos] }
  if (d > WRONG.lose || G.t - M.seen > 12) { A.mad = null; return false }
  const at = M.p || f.pos, [ya, pi] = [atan2(at[0] - e.pos[0], at[2] - e.pos[2]), 0];
  A.why = 'mad'; A.fl = G.t; A.snap = 1; A.wy = ya;
  A.wp = clamp(atan2((f.state == 'ok' && !f.prone ? 1.15 : .3) + f.pos[1] - e.pos[1] - eyeY(e, 1.55), max(.6, d)), -.9, .5);
  /* a moment to take it in, staring */
  if (G.t < M.go) return true;
  if (!M.cry) { M.cry = 1; emit('snd', {n: 'shout', p: e.pos, id: e.id}) }
  /* empty hands: whatever lies close by and hits harder than a fist */
  if (!e.tool && !(M.no > G.t)) {
    let b = null, bd = min(8, d); for (const i of G.items) { const q = dist2(i.p, e.pos); if (!i.fly && ['axe', 'fork', 'spear', 'machete', 'bat', 'bar', 'knife', 'stick'].includes(i.k) && q < bd) { bd = q; b = i } }
    if (b) { if (M.it != b.id) { M.it = b.id; M.itT = G.t } if (G.t - M.itT > 5) M.no = G.t + 20; else if (bd < 1.2) { A.wy = atan2(b.p[0] - e.pos[0], b.p[2] - e.pos[2]); A.wp = -.8; if (interact(e)) I.use = 1; return true } else { go(e, I, b.p, 1, .8); return true } }
  }
  const t = e.tool, gun = t && t.ammo > 0, W = WPN[t ? t.k : e.lt ? e.lt.k : 'none'], R = W.r * reachOf(e) * .82 - .12, off = abs(wrapA(A.wy - I.yaw));
  if (gun) { if (see && d < 14) { I.aim = 1; M.at = off < .06 ? (M.at || 0) + dt : 0; if (M.at > .7) { I.atk = 1; M.at = 0 } if (d < 5) { I.mx = -sin(ya); I.mz = -cos(ya) } return true } }
  if (d > R) go(e, I, at, d > 2.6 && e.en > 6 ? 1 : 0, .5);
  else if (d < .75) { I.mx = -sin(ya); I.mz = -cos(ya) }                                            // not on top of them: room to swing
  else if (e.cd > .15) { const s = (A.off || 0) % 2 < 1 ? .5 : -.5; I.mx = cos(ya) * s; I.mz = -sin(ya) * s }   // round them between two blows
  if (d <= R && see && off < .35 && !(e.cd > 0) && !e.anim) I.atk = 1;
  return true;
}
