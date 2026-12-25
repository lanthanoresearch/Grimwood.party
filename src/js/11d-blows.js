/* ===== Blows with force (owner message 279) =====
   Every blow a person strikes: bare fists, a club, a blade, an axe, a stab, a thing in the fist, the butt of a gun.
   Short wind-up with the whole body, the feet set; then hips, shoulders and arm one after the other, faster and faster
   until it lands; there everything stops for a few hundredths of a second; then the weight goes on through what gave way,
   bounces off what did not, or, on nothing, carries on past. A stab sticks for a moment and is pulled out.
   Used by Rig.pose2 for people (11-rig). The rules (when it lands, on whom, how hard) are the host's: 40-sim melee, 88q.

   e.anim of a blow: {n: 'stab', t, len, sl, w: which arm, ht: when it lands, v: which way it comes (0, 1),
     q: [how far off the surface it is meant for, how high above the feet], hw: what it met (0 nothing, 1 somebody,
     2 something solid it bounces off, 3 wood it bites into; not there: nobody has said yet)} */

/* s: the way it is struck; w: its weight, 0..1 (longer back, harder through); t: when it lands, seconds; l: from the hand
   to the part that strikes */
const BLOWS = {
  none: {s: 'fist', w: .22, t: .27, l: .02}, tq: {s: 'fist', w: .2, t: .27, l: .03}, knife: {s: 'stab', w: .15, t: .25, l: .12}, flash: {s: 'club', w: .25, t: .27, l: .12},
  torch: {s: 'club', w: .35, t: .28, l: .42}, stick: {s: 'club', w: .4, t: .28, l: .52}, bat: {s: 'club', w: .6, t: .30, l: .55}, bar: {s: 'club', w: .65, t: .30, l: .50},
  machete: {s: 'club', w: .5, t: .29, l: .42}, rock: {s: 'fistful', w: .4, t: .28, l: .06}, decoy: {s: 'fistful', w: .4, t: .28, l: .08}, revolver: {s: 'fistful', w: .4, t: .28, l: .10}, flaregun: {s: 'fistful', w: .35, t: .28, l: .10},
  fork: {s: 'pole', w: .65, t: .31, l: .92}, spear: {s: 'pole', w: .6, t: .31, l: 1.02}, axe: {s: 'axe', w: 1, t: .34, l: .55}, shotgun: {s: 'butt', w: .7, t: .31, l: .14}, lmg: {s: 'butt', w: .9, t: .33, l: .16},
};
const blowOf = k => BLOWS[k] || BLOWS.none;
/* when a blow lands (an animation from before this, or a jab from the ground: .3 s) */
const hitAt = a => a.ht ?? .3 * (a.sl || 1);
/* the arm's way: [out to its own side, up, ahead] in metres from the middle of the chest, and which way the thing points.
   A: drawn back (turns with the chest); M: over what it passes on the way; C: where it lands (across from the chest; how
   high and how far ahead it is comes from what it is meant for); F: gone on through somebody; O: past, through nothing */
const BLOWP = {
  fist: [{A: [.24, -.07, .07], C: [.0, .12, .56], F: [-.05, .09, .58], O: [-.24, -.06, .54], a: [-.25, .9, .35], c: [-.86, .5, .05], f: [-.86, .5, .05], o: [-.86, .5, .1], p: [.7, -.75, -.5], q: [.75, -.7, -.1]},
    {A: [.36, .02, .0], M: [.50, .13, .36], C: [.02, .13, .47], F: [-.16, .08, .44], O: [-.32, .0, .34], a: [-.3, .9, .3], m: [-.5, .85, .2], c: [-.55, .8, .1], f: [-.5, .8, -.2], o: [-.4, .8, -.45], p: [.9, -.35, -.5], q: [.95, .10, -.25]}],
  stab: [{A: [.27, -.15, -.07], C: [.05, .0, .54], F: [.04, .0, .58], O: [.0, -.02, .60], P: [.24, -.13, .10], a: [.02, -.02, 1], c: [-.05, .04, 1], f: [-.05, .04, 1], o: [-.12, .02, 1], p: [.6, -.45, -.9], q: [.6, -.8, -.2]},
    {A: [.32, .24, -.10], M: [.30, .34, .20], C: [.04, .06, .50], F: [.02, -.02, .52], O: [-.08, -.22, .50], P: [.26, .12, .16], a: [.05, .35, .95], m: [0, .1, 1], c: [-.1, -.35, .93], f: [-.1, -.4, .9], o: [-.15, -.6, .8], p: [.95, -.3, -.4], q: [.8, -.6, -.1]}],
  pole: [{A: [.29, -.10, -.24], C: [.13, -.05, .50], F: [.12, -.05, .56], O: [.10, -.08, .60], P: [.26, -.08, .02], a: [-.06, -.02, 1], c: [-.10, .0, 1], f: [-.10, .0, 1], o: [-.12, -.06, 1], p: [.7, -.4, -.9], q: [.75, -.65, -.3]}],
  club: [{A: [.35, .30, -.15], M: [.36, .44, .24], C: [.03, .10, .48], F: [-.20, -.12, .43], O: [-.36, -.36, .24], a: [.30, .72, -.62], m: [.24, 1, .12], c: [-.14, .26, .95], f: [-.45, -.22, .86], o: [-.80, -.52, .28], p: [.95, -.35, -.35], q: [.8, -.65, -.15]},
    {A: [.45, .12, -.13], M: [.53, .18, .28], C: [.08, .08, .47], F: [-.22, .02, .40], O: [-.42, -.08, .18], a: [.62, .50, -.62], m: [.96, .32, .25], c: [-.02, .16, .98], f: [-.68, .02, .72], o: [-1, -.06, .02], p: [.95, -.45, -.3], q: [.85, -.55, -.2]}],
  axe: [{A: [.13, .17, .21], M: [.19, .40, .17], C: [.06, .02, .47], F: [-.04, -.22, .44], O: [-.14, -.44, .32], P: [.16, -.02, .22], a: [.62, .74, -.24], m: [.22, 1, .02], c: [-.08, .26, .96], f: [-.14, -.42, .90], o: [-.28, -.86, .42], p: [.95, -.35, -.2], q: [.9, -.6, -.1]}],
  fistful: [{A: [.32, .34, -.09], M: [.30, .46, .22], C: [.03, .14, .47], F: [-.12, -.10, .43], O: [-.26, -.34, .26], a: [.10, .92, -.35], m: [.05, 1, .15], c: [-.30, .52, .80], f: [-.45, .0, .88], o: [-.6, -.45, .65], p: [.95, -.35, -.35], q: [.8, -.65, -.15]}],
  butt: [{A: [.27, -.12, .06], C: [.05, .09, .50], F: [-.10, .05, .60], O: [-.16, .03, .60], a: [-.55, -.16, .82], c: [-.84, .24, -.42], f: [-.84, .30, -.42], o: [-.80, .30, -.5], p: [.95, -.4, -.3], q: [.95, -.35, -.1]}],
};
/* the last of a wind-up's way is run through faster and faster */
const quick = (x, n) => pow(clamp(x), n), easeOut = x => 1 - (1 - clamp(x)) ** 2;

/* where a blow stands. Its clock is e.anim's; what is left of it after the animation is over (the arm coming down)
   runs on by itself, so nothing snaps. -> this.blS or null */
Rig.prototype.blowStep = function (e, dt, tele) {
  const a = e.anim && e.anim.n == 'stab' ? e.anim : null; let S = this.blS;
  if (tele || e.mon || e.state != 'ok' && e.state != 'crawl') { this.blS = null; if (!a || e.mon || tele) return null; S = null }
  if (a && (!S || S.over || a.t < S.t - .12)) {
    const w = a.w ?? 1, H = (e.hold || [])[w], k = H && H.r != 'off' ? H.k : 'none', B = blowOf(k); let s = B.s;
    /* a two-handed thing swung with one hand is swung like a club */
    if ((s == 'butt' || s == 'axe') && ((e.hold || [])[1 - w] || {}).r != 'off') s = 'club';
    const L = BLOWP[s]; S = this.blS = {k, i: w, s, w: B.w, l: B.l, P: L[(a.v || 0) % L.length], t: a.t, ht: hitAt(a), end: (a.len || .6) + .1, q: null, x: 0, jab: a.jab, two: s == 'pole' || s == 'butt' || s == 'axe'};
  }
  if (!S) return null;
  if (a) { S.t = a.t; S.hw = a.hw; S.q = a.q ? S.q && dt > 0 ? [damp(S.q[0], a.q[0], 24, dt), damp(S.q[1], a.q[1], 24, dt)] : [...a.q] : S.t < S.ht ? null : S.q } else { S.over = 1; S.t += dt; if (S.t < S.ht + .05) S.x = 1 }
  /* called off half way (struck, or down on the ground): let go of over a moment */
  if (S.x) { S.fd = (S.fd || 0) + dt / .14; if (S.fd >= 1) return this.blS = null }
  if (S.t >= S.end) return this.blS = null;
  const ts = .10 + .035 * S.w, tA = S.ht - ts, t = S.t, th = t - S.ht;
  /* nobody has said yet what it met (another page, a snapshot behind): it waits there a moment */
  const wait = S.hw == null && S.q && th > 0 && th < .09;
  S.hs = S.hw == 1 ? (S.P.P ? .075 : .045) + .035 * S.w : S.hw == 2 ? .03 : S.hw == 3 ? .13 : 0;
  S.u = smooth(0, tA, t);                                      // drawn back
  S.a = quick((t - tA) / ts, S.s == 'fist' || S.s == 'stab' ? 2.3 : 2.6);                             // the arm's way to where it lands
  S.c = quick((t - tA + .014) / ts, 1.6);                     // the shoulders, ahead of it
  S.h = smooth(0, 1, (t - tA + .055) / (ts + .012));           // the hips, ahead of them
  const tf = .13 + .06 * S.w, q = wait || th <= S.hs ? 0 : th - S.hs;
  S.f = S.hw == 1 && !S.P.P ? easeOut(q / tf) : 0;             // gone on through
  S.o = !S.hw && !wait ? easeOut(q / (.14 + .08 * S.w)) : 0;   // gone past
  S.b = S.hw == 2 ? easeOut(q / .085) : 0;                     // thrown back
  S.in = S.hw && S.P.P ? smooth(0, .05, th) : 0;               // sunk in,
  S.p = S.hw && S.P.P && S.hw != 2 ? smooth(0, 1, q / .15) : 0;   // pulled out again
  S.held = th > -.004 && th <= S.hs || wait ? 1 : 0;           // the stop itself
  S.jar = S.hw && th > 0 ? exp(-th * 26) * sin(th * 105) * (.5 + .5 * S.w) * (S.hw == 1 ? .6 : 1) : 0;   // the jolt through the arms
  const r0 = min(S.ht + S.hs + (S.hw ? .10 : .16) + .05 * S.w, S.end - .16);
  S.r = (1 - smooth(r0, S.end, t)) * (1 - smooth(0, 1, S.fd || 0));
  return S;
};
/* what it does to the body: the trunk's turn, the hips', the lean forward, how far the hips go ahead and down */
Rig.prototype.blowBody = function (e, S, low) {
  const w = S.w, sg = S.i ? 1 : -1, r = S.r * (1 - low), th = S.P.P && S.s != 'axe', un = S.o, on = S.f * .5 + S.o, bk = S.b;
  const mix = (b, c, p) => b * S.u * (1 - p) + c * p;
  /* a target a little further off than the arm reaches: the body goes after it */
  /* (and is held back from one that is nearer than that) */const lean = (th ? .16 : .12) + .19 * w; S.ln = S.q ? clamp(S.q[0] / (this.k || 1) - .085 - (S.s == 'butt' ? S.l : S.l * .95) - .59 - .06 * w - .42 * lean, -.12, .18) : .04;
  let tw = mix(-(.40 + .28 * w), .44 + .20 * w, S.c) + (th ? .05 : .22 + .10 * w) * on - .30 * bk - .30 * S.p;
  let hip = mix(-(.16 + .20 * w), .34 + .16 * w, S.h) + .10 * on - .10 * bk - .12 * S.p;
  let cp = mix(-(.05 + .13 * w), (th ? .16 : .12) + .19 * w, S.c) + (.10 + .12 * w) * S.f + (th ? .20 + .12 * w : .12 + .14 * w) * un - (.10 + .08 * w) * bk - .16 * S.p;
  let fwd = mix(-(.055 + .05 * w), .09 + .06 * w + S.ln, S.h) + .03 * S.f + (th ? .15 : .06) * un + .03 * S.in - .05 * bk - .09 * S.p;
  const dn = mix(.02 + .03 * w, .045 + .06 * w, S.h) + (th ? 0 : .04 * w) * on + .03 * un;
  /* a run or a walk already turns the hips */
  hip *= 1 - .45 * (this.runK || 0);
  return {tw: tw * sg * r, hip: hip * sg * r, cp: (cp + .03 * S.jar) * r, fwd: fwd * r, dn: dn * r, pr: (.07 * S.u * (1 - S.c) - .05 * S.c - .08 * un) * sg * r};
};
/* the arms. t0, g0, p0: where the hand, the thing and the elbow would be without the blow */
Rig.prototype.blowArm = function (e, S, i, sg, t0, g0, p0, CR, Rc, fw, lf, lk, held) {
  const P = S.P, k = this.k || 1, c = this.P.che, F = [sin(lk), 0, cos(lk)], Lt = [cos(lk), 0, -sin(lk)], pt = clamp(e.pitch || 0, -.9, .7);
  const W = (x, y, z) => [c[0] + Lt[0] * sg * x + F[0] * z, c[1] + y, c[2] + Lt[2] * sg * x + F[2] * z];
  const D = v => norm([Lt[0] * sg * v[0] + F[0] * v[2], v[1] + sin(pt) * .5, Lt[2] * sg * v[0] + F[2] * v[2]]), B = v => norm(m3v(Rc, [sg * v[0], v[1], v[2]]));
  if (i != S.i) {
    if (held) return null;
    /* the empty hand: up in front for balance, then pulled in as the other goes out (a fist's other: at the chin) */
    const up = S.s == 'fist' ? [.13, .15, .27] : [.20, .04, .34], a = CR([sg * up[0], up[1], up[2]]), b = CR(S.s == 'fist' ? [sg * .15, .12, .20] : [sg * .31, -.17, .03]);
    const m = S.u * S.r; return {t: mix3(t0, mix3(a, b, S.h), m), grip: norm(mix3(g0 || F, B([-.35, .85, .4]), m)), pole: mix3(p0, m3v(Rc, [sg * .75, -.75, -.5]), m), k: m};
  }
  /* where it lands: on what it is meant for, the part that strikes on the surface of it */
  const gc = D(P.c), dn = clamp(-pt / .7); let C = [P.C[0], P.C[1], P.C[2]];
  /* (the hand itself no higher than one strikes from: beyond that the thing points up at it) */
  if (S.q && S.s != 'butt' && S.s != 'fist') { const T1 = e.pos[1] + S.q[1] / k - c[1], h = clamp(T1 - S.l * gc[1], -.62, S.s == 'axe' ? .12 : .30), v = clamp((T1 - h) / S.l, -.85, .85), n = hypot(gc[0], gc[2]) || 1, m = sqrt(1 - v * v) / n; gc[0] *= m; gc[2] *= m; gc[1] = v }
  if (S.q) { const z = S.q[0] / k - ((e.pos[0] - c[0]) * -F[0] + (e.pos[2] - c[2]) * -F[2]) - .085 - (S.s == 'butt' ? S.l : S.l * (gc[0] * F[0] + gc[2] * F[2])), y = e.pos[1] + S.q[1] / k - c[1] - (S.s == 'butt' ? 0 : S.l * gc[1]); C = [C[0], clamp(y, -.62, .42), clamp(z, S.two ? -.12 : .16, .60)] }
  else C[1] += .42 * sin(pt);
  /* (struck far down, a shaft goes by the shoulder, not the face) */if (S.s == 'pole') C[0] = lerp(C[0], .26, dn);
  /* a thrust goes at it in a straight line, up or down as well */
  if (S.q && (S.s == 'stab' || S.s == 'pole')) { const T1 = e.pos[1] + S.q[1] / k - c[1], h = clamp(P.C[1] + .35 * (T1 - P.C[1]), -.5, .25), z = max(.12, hypot(gc[0], gc[2]) * S.l), l = clamp((T1 - h) / z, -1.3, .9), n = hypot(1, l); C[1] = h; gc[0] /= n; gc[2] /= n; gc[1] = l / n; const m = norm(gc); gc[0] = m[0]; gc[1] = m[1]; gc[2] = m[2] }
  const dy = C[1] - P.C[1], dz = C[2] - P.C[2], off = q => W(q[0], q[1] + dy * .7, q[2] + dz);
  const thr = S.s == 'stab' || S.s == 'pole', A = CR([sg * P.A[0], P.A[1], P.A[2] + (S.s == 'pole' ? clamp(dz, -.22, 0) * .6 : 0)]), pC = W(C[0], C[1], C[2]), M = P.M ? mix3(CR([sg * P.M[0], P.M[1], P.M[2]]), W(P.M[0], P.M[1], P.M[2]), .5) : mix3(A, pC, .5);
  const way = u => mix3(mix3(A, M, u), mix3(M, pC, u), u), gA = thr ? norm(add(B(P.a), [0, gc[1] * .7, 0])) : B(P.a), gM = P.m ? norm(add(B(P.m), D(P.m))) : norm(add(gA, gc)), gw = u => norm(mix3(mix3(gA, gM, u), mix3(gM, gc, u), u));
  /* off something solid it is thrown back the way it came */
  /* so much of the way, not of the curve: it gets faster right up to where it lands */let u = S.a;
  if (u > 0 && u < 1) { const N = 6, l = [0]; let q = way(0); for (let j = 1; j <= N; j++) { const z = way(j / N); l.push(l[j - 1] + hypot(z[0] - q[0], z[1] - q[1], z[2] - q[2])); q = z } const T = u * l[N]; let j = 1; while (j < N && l[j] < T) j++; u = (j - 1 + (T - l[j - 1]) / max(l[j] - l[j - 1], 1e-6)) / N }
  u *= 1 - .34 * S.b;
  const ug = pow(S.a, 1.25) * (1 - .30 * S.b);
  let t = way(u), g = gw(ug);
  if (S.f > 0) { t = mix3(t, off(P.F), S.f); g = norm(mix3(g, D(P.f), S.f)) }
  if (S.o > 0) { t = mix3(t, off(P.O), S.o); g = norm(mix3(g, D(P.o), S.o)) }
  if (S.in > 0) t = madd(t, gc, (S.s == 'axe' ? .02 : .055) * S.in * (S.hw == 3 ? .4 : 1));
  if (S.p > 0) { t = mix3(t, CR([sg * P.P[0], P.P[1], P.P[2]]), S.p); if (S.s == 'axe') g = norm(mix3(g, B([-.1, .45, .9]), S.p)) }
  /* the jolt that comes back up the arm */
  if (S.jar) { t = add(t, [F[0] * -.022 * S.jar, .016 * S.jar, F[2] * -.022 * S.jar]); g = norm(add(g, [0, .07 * S.jar, 0])) }
  const m = S.u * S.r + (1 - S.u) * 0, q = B(P.p), z = B(P.q);
  return {t: mix3(t0, t, m), grip: norm(mix3(g0 || F, g, m)), pole: mix3(p0, mix3(q, z, S.a), m), k: m};
};

/* ===== Whoever is struck shows it =====
   where (hx.h: 0 the legs, 1 the trunk, 2 the head), which way it drives them (hx.a, a direction in the world) and how hard
   (hx.n). The head snaps, the trunk folds or twists round the blow and goes with it, a foot goes out to catch them. Told by
   the event 'struck' (88q), the same on every page; the creature shows it too, less. The balance they lose is 42-body's. */
Rig.prototype.struckStep = function (e, yaw, dt) {
  const H = e.hx; if (!H) return null;
  if (H.on !== this) { H.on = this; H.t = 0 } else H.t += dt;
  const n = H.n, t = H.t, hs = .035 + .03 * n, end = .42 + .30 * n; if (t > end) { e.hx = null; return null }
  /* at once, held for the stop, a little further, and slowly back */
  const x = easeOut((t + .008) / .042) * (.80 + .20 * smooth(hs + .02, hs + .11, t)) * (1 - smooth(hs + .10, end, t)), ra = wrapA(H.a - yaw), f = cos(ra), s = sin(ra), k = x * n, o = {k: x, tw: 0, cp: 0, pr: 0, hp: 0, hy: 0, hr: 0, d: .10 * k, dn: 0, dir: H.a, held: t < hs ? 1 : 0};
  const front = clamp(.35 - 1.3 * f, -1, 1);   // struck on the front the chest turns with it, on the back against it
  if (H.h == 2) { o.hp = (f < 0 ? .95 : .70) * k * f; o.hy = 1.0 * k * s; o.hr = .45 * k * s; o.cp = .30 * k * f; o.tw = .55 * k * s * front; o.d = .10 * k }
  else if (H.h == 1) { o.cp = f < 0 ? -.52 * k * f : -.26 * k * f; o.hp = f < 0 ? -.35 * k * f : -.45 * k * f; o.tw = .62 * k * s * front; o.hy = -.25 * k * s; o.dn = .06 * k; o.d = .13 * k }
  else { o.dn = .12 * k; o.cp = .22 * k; o.tw = .25 * k * s * front; o.d = .09 * k }
  o.pr = -.34 * k * s; return o;
};
/* where the feet of somebody standing go: the one across from the arm that strikes a step out in front, the other set
   behind; of whoever is struck, a step the way they are driven. -> what gives [x, z] for each foot, or null */
Rig.prototype.blowFeet = function (S, H, e, fw) {
  const a = S && !S.jab && S.r > .4 && !S.x && !e.crouch, b = H && H.k > .3 && e.state == 'ok'; if (!a && !b) return null;
  const f = a ? .23 + .10 * S.w + (S.ln || 0) * .9 + (S.o > .5 ? .08 : 0) : 0, d = b ? (e.mon ? .3 : .26) * min(1, e.hx ? e.hx.n * 1.2 : 0) : 0;
  return i => { const z = a ? i != S.i ? f : -.05 : 0; return [fw[0] * z + (b ? sin(H.dir) * d : 0), fw[2] * z + (b ? cos(H.dir) * d : 0)] };
};
