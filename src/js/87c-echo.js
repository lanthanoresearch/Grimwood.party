/* ===== The Pale One's own sight: sound made visible (39b-monsters, docs/work/monsters.md; owner messages 113, 168, 342, 345, 363, 378, 432, 440, 442) =====
   With it off the Pale One sees the night as the Beast does without its heat. With it on there is no light and no dark, only
   white: soft, like fog or blank paper. Every noise there is sends a wave out into it, and what the wave washes over is drawn there
   as if in charcoal (ground, trunks, rocks, houses), the near darker than the far. Whoever moves keeps a little of the wood round them
   drawn as they go, itself too, the louder the wider; so do fires and running water. All of it sinks back into the white slowly
   and evenly, the louder it was the later (87b-echo-ink): nothing goes out at once.
   Whoever makes themselves heard stands in it drawn in the same charcoal as the wood round them (owner messages 440, 442: no red, nothing darker: the sound shows them, it does not mark them), as clear
   as they are loud (stirOf, 53e-stir); and for about a second so does whoever a click at will meets, still, quiet or dead (pinged, 53e). Nobody else
   is there at all: no figure, no gap, no shadow; nor are things lying about. It clicks with its tongue as often as its player likes, never by itself (53b paleClicks): each
   click in a row shows more, from further off, and for longer. With the sight off the white comes up for those clicks and goes again
   (ECHO.pk). A noise off to the side darkens that edge of the screen.

   How: while it is on, nobody and nothing loose is in the scene the picture is made from (echoHides, 85), so there is
   nothing to hide. The composite pass (30-render CMF asks for the two pieces of GLSL below) draws the paper, the ink from
   the depth buffer and the ink map, and a line where each wave's front is just now. The bodies are drawn into a picture of
   their own (echoBodies) and laid on top, fading as they come to rest.
   It is the same on every night and at every Brightness: the white is a fixed tone, well under the screen's own (ECHO_W),
   and comes up over most of a second; Less motion (S.calm) makes it dimmer still, and its waves fainter. */
const ECHO = {r: [], amb: 0, fire: 0, k: 0, pk: -1, U: new Float32Array(64), I: new Float32Array(64), A: new Float32Array(24), wild: new WeakMap(), fig: new WeakMap(), still: -9};
const ECHO_MAX = 16, ECHO_KEEP = 48, ECHO_EDGE = 6, ECHO_W = [.87, .70];   // the white, as the screen shows it (of 1): usual, with Less motion
/* per sound: [how far its wave runs (m), how bright, whose: 0 people, 1 gunfire, 2 its own, 3 water, 4 a monster's] */
const ECHO_SND = {
  scream: [60, 1, 0], shout: [48, .9, 0], hurt: [32, .8, 0], gasp: [14, .55, 0], sob: [12, .5, 0], grunt: [12, .5, 0], pant: [8, .4, 0], shiv: [6, .4, 0],
  yes: [8, .45, 0], no: [8, .45, 0], talk: [12, .5, 0], land: [30, .9, 0], fall: [24, .8, 0], bump: [12, .6, 0], thud: [22, .7, 0], clang: [34, .8, 0], stab: [16, .7, 0],
  crunch: [26, .9, 0], knock: [30, .8, 0], snap: [22, .75, 0], twig: [16, .6, 0], crackb: [30, .8, 0], icec: [24, .8, 0], creak: [10, .45, 0], ignite: [10, .5, 0], snuff: [8, .45, 0], hiss: [10, .5, 0],
  pick: [6, .45, 0], cloth: [5, .35, 0], paper: [5, .35, 0], rustle: [11, .55, 0], jump: [8, .5, 0], whoosh: [10, .5, 0], click: [8, .5, 0], load: [10, .5, 0], rip: [24, .8, 0], tear: [24, .8, 0],
  roar: [60, .9, 4], growl: [16, .5, 4], pclick: [30, .8, 4], sense: [30, .8, 4], latch: [12, .5, 4], leap: [14, .55, 4], mswing: [10, .45, 4], mdown: [26, .7, 4], mimic: [30, .7, 4], skturn: [26, .7, 4], skpain: [14, .5, 0], skhum: [9, .4, 0], skcall: [48, .9, 0],
  shflap: [26, .75, 4], shwaft: [12, .5, 4], shfold: [7, .45, 4], shstoop: [28, .8, 4], shcrash: [28, .8, 4], limp: [8, .45, 0],/* the Shrike's wings (69r); the last breath of somebody in its hands (46g) */
  mbreath: [5, .35, 4], sniff: [6, .4, 4], clicks: [10, .5, 4], gogup: [5, .35, 0], gogdn: [5, .35, 0], papflap: [5, .35, 0],
  /* the wood itself, and what each page plays for itself (echoEar) */
  cricket: [3, .3, 2], frog: [6, .4, 2], frogb: [8, .45, 2], song: [7, .35, 2], bird: [7, .35, 2], owl: [18, .45, 2], caw: [18, .5, 2], coyote: [40, .4, 2], fox: [22, .55, 0], chitter: [10, .45, 0], blow: [26, .7, 0], hoof: [12, .5, 0],
  drip: [3, .35, 2], plop: [8, .5, 3], treecreak: [14, .5, 2], branchfall: [22, .7, 2], snslump: [10, .5, 2], groanw: [18, .6, 2], spfall: [30, .8, 3], burstb: [30, .75, 0],
  gust: [18, .4, 2], thundc: [95, .6, 2], thunder: [80, .3, 2], sting: 0, sting_big: 0, wph: 0,
  fthump: [60, 1, 1], fhiss: [22, .6, 1], fpop: [50, .8, 1], fburn: [12, .5, 1], mg: [80, 1.1, 1], mgend: [40, .7, 1], mgspin: [12, .5, 0], mgslow: [12, .5, 0]
};
/* one that nobody has put there yet goes by how loud it is to the ear */
const echoSnd = n => { const D = ECHO_SND[n], q = SND[n]; return D !== undefined || !q ? D : ECHO_SND[n] = [clamp(3 + q[1] * q[2] * 1.6, 4, 40), clamp(.3 + q[1] * .3, .3, .9), 0] };
/* footsteps: a crouched creep barely ripples, a walk a little, a run lights the woods round them */
const echoStep = v => v < .25 ? [3.2, .4, 0] : v < .7 ? [9, .7, 0] : [20, 1.1, 0];
/* a wave. id: whose foot it was (a step only: it is a ring and no more, what it shows is echoAuras' to say); wait: it sets out in so many
   seconds; s: how long what it shows takes to fade, seconds. (Called for a sound of the wild too: 53d noiseMade) */
function echoAdd(p, R, I, k, id, wait = 0, s = lerp(1.3, 3.6, smooth(6, 60, R))) {
  if (!p || !(R > 0) || !echoOn()) return;
  const r = ECHO.r, foot = id != null, sp = k == 1 ? 70 : k == 2 ? R > 14 ? 30 : 13 : 24 + R * .25;
  /* two names for the one noise (a splash and the fish that made it), or a gun that fires on and on: one wave, the bigger of them */
  if (!foot && !wait) for (let i = r.length - 1; i >= 0 && i > r.length - 12; i--) { const q = r[i], a = T0 - q.t0; if (q.ink && a >= 0 && a < (k == 1 ? .32 : .15) && dist(q.p, p) < 1.7 && q.k != 5) { if (q.r0 < R) { q.R = max(q.R, R); q.I = max(q.I, I); q.s = max(q.s, s) } return } }
  r.push({p: [p[0], p[1] + (k == 1 ? 0 : .3), p[2]], t0: T0 + wait, R, I, k, s, ink: foot ? 0 : 1, r0: 0, sp});
  /* too many at once: the oldest fade out (echoU), and only a flood nobody could tell apart is cut */
  let n = r.length - ECHO_KEEP; for (let i = 0; n > 0 && i < r.length; i++) if (!r[i].out) { r[i].out = 1; n-- } else n--;
  if (r.length > 120) r.shift();
}
/* whoever makes a noise stirs (53e): on every page, the host's too, whoever looks */
function stirEar(e) {
  const by = e.id != null && (e.type == 'shot' || e.type == 'snd' && !/step$/.test(e.n)) ? ent(e.id) : null;
  if (by) stirNoise(by, e.type == 'shot' ? 110 : (ECHO_SND[e.n] || [0])[0] * min(1, e.v ?? 1));
}
/* a click at will: how many quick ones came before it travels in how loud it is (53b CLICK). Each in a row reaches further and stays longer */
const clickN = e => clamp(round((CLICK.v - e.v) / CLICK.dv), 0, CLICK.row), clickR = n => 38 + 6 * n, clickS = n => .8 + .1 * n;
/* every sound there is, on every page alike (the fx hook sees them all) */
function echoEv(e) {
  const me = G.me, hard = e.type == 'snd' && clickHard(e); if (!e.p) return;
  if (hard) { const by = ent(e.id); if (by) by.clkAt = T0; if (by && by === me && isPale(me)) { if (!(me.pow > 0)) ECHO.pk = T0 + CLICK.see + .2 * clickN(e); if (!(G.pwN > T0)) { G.pwN = T0 + 60; say('They can hear you click.', 3.2) } } }
  if (!echoOn()) return;
  if (e.type == 'shot') { echoAdd(e.p, 110, 1.3, 1); return }
  if (e.type == 'smash') { echoAdd(e.p, 30, .8, 4); return }
  if (e.type != 'snd') return;
  const mine = !!me && e.id === me.id;
  let D = e.n == 'step' ? echoStep(e.v ?? 1) : e.n == 'mstep' ? [e.v > .5 ? 20 : 8, .7, 4] : echoSnd(e.n);
  if (!D) return;
  /* (from the dark it waits until the white is up, or it would be gone before it is seen) */
  if (hard) { const n = clickN(e); echoAdd(e.p, clickR(n) * (mine ? 1 : wxEar(e.p)), 1.05 + .07 * n, mine ? 2 : 4, null, mine ? max(0, .45 - ECHO.k * .5) : 0, clickS(n)); return }
  if (mine) D = e.n == 'mstep' ? (e.v ?? 1) > .5 ? [15, .4, 2] : [7, .32, 2] : [D[0], D[1] * (e.n == 'pclick' || e.n == 'sense' || e.n == 'roar' ? 1 : .7), 2];
  echoAdd(e.p, D[0] * (e.n == 'step' ? wxEar(e.p) : min(1.4, .6 + .4 * (e.v ?? 1)) * (mine ? 1 : wxEar(e.p))), D[1], D[2], /step$/.test(e.n) ? e.id ?? 'x' : null);
}
/* what a page plays without an event of the night's: animals, trees, branches, water, flares, the belt gun, somebody asking (52v) */
function echoEar(n, p, v, o) {
  if (!p || !(v > 0) || !echoOn()) return; const D = echoSnd(n), me = G.me; if (!D) return;
  const by = o.id != null ? ent(o.id) : null; if (by && !by.mon) stirNoise(by, D[0]);
  if (/step$/.test(n)) return echoAdd(p, 9, .6, 0, o.id ?? 'x');
  /* thunder comes from all over; the wind is in the crowns under it */
  if (/^thun/.test(n)) return echoAdd(me.pos, D[0], D[1] * min(1, v), 2);
  echoAdd(n == 'gust' ? [p[0], terrainH(p[0], p[2]) + 7, p[2]] : p, D[0] * min(1.3, .6 + .4 * v) * wxEar(p), D[1] * min(1, .5 + .5 * v), o.mine ? 2 : D[2]);
}
/* how wide and how dark the ground round a body that stirs by v is drawn: a few steps for whoever creeps, ten metres and more at a run */
const echoRound = (v, own) => own ? [3.4 + 11 * pow(v, 1.25), .5 + .4 * v] : [2.4 + 8.6 * pow(v, 1.3), .55 + .4 * v];
/* somebody in its own hands kicks, and it feels them there; a body only hangs */
const echoStir = e => e.id !== G.me.vic ? stirOf(e) : e.state == 'dead' ? .3 : 1;
/* whoever moves draws the wood round them as they go: people, monsters, animals, and it itself. Whoever stands still and is quiet draws nothing */
function echoAuras(dt, me) {
  for (const e of G.ents) {
    const own = e === me, v = own ? stirOf(e) : echoStir(e); if (!own && !e.mon) echoVoice(e, dt, me); if (!(v > .06)) continue;
    const d = own ? 0 : dist(e.pos, me.pos), a = own ? 1 : min(1, echoAmt(v, d) * 1.3); if (a < .03) continue; const [R, I] = echoRound(v, own);
    inkHold(e.pos, R, I * a, 1.5 + v, dt);
  }
  for (const g of WIL.g) if (g && g.awake) for (const q of g.an) if (q.ok && !q.gone) {
    const v = echoWild(q); if (!(v > .1)) continue; const p = [q.o.x, terrainH(q.o.x, q.o.z), q.o.z], a = echoAmt(v, dist(p, me.pos)); if (a > .03) inkHold(p, 2 + 5 * v, .7 * a, 1.5, dt);
  }
}
/* somebody talks out loud (96e): seen like any other voice */
function echoVoice(e, dt, me) {
  const lv = e.rig && e.rig.vo || 0; if (!(lv > .004) || !alive(e)) return; stirNoise(e, 12);
  if (T0 - (e.voAt ?? -9) > .55 || T0 < e.voAt) { e.voAt = T0; if (dist(e.pos, me.pos) < 50) echoAdd(add(e.pos, [0, 1.3, 0]), (9 + 8 * smooth(.01, .12, lv)) * wxEar(e.pos), .5, 0) }
}
/* what stands still and goes on sounding: fires, running water, flares that hiss; and rain, on all of it a little. Told anew every half second */
function echoStill(me) {
  if (T0 - ECHO.still < .5 && T0 >= ECHO.still) return; ECHO.still = T0; EINK.b.fill(0);
  const put = (p, R, I) => { if (dist2(p, me.pos) < 90) inkBase(p, R, I) };
  for (const p of echoFires()) put(p, 7.5, .6);
  for (const e of G.ents) { if (e.brn > 0 && !e.out) put(e.pos, 7, .7); if (e.fh && e.fh.lit && e.state != 'dead') put(e.pos, 5, .5) }
  for (const it of G.items || []) if (it.k == 'flare' && it.lit && it.p) put(it.p, 5, .5);
  for (const w of waterFlowSources(me.pos[0], me.pos[2], 80)) put([w.x, w.y, w.z], w.kind == 'rapids' ? 10 + 8 * w.s : w.kind == 'flow' ? 6.5 : 4, w.kind == 'rapids' ? .75 : w.kind == 'flow' ? .5 : .32);
  const W = wxAt(); if (W.r > .05) put(me.pos, 17, .22 * W.r);
}
const echoFires = () => { const L = []; for (const r of REGL) if (r.t == 'camp' && campLit(r)) L.push(fireP(r)); for (const p of PLIGHTS) if (p.fire) L.push([p.x, p.y + .5, p.z]); for (const f of mfAll()) if (mfState(f) == 2) L.push(add(f.p, [0, .4, 0])); return L };
/* now and then a trunk creaks or a branch ticks, and it hears that too: never quite nothing to see. A fire crackles all the time */
function echoAmbient(dt, me) {
  if ((ECHO.fire -= dt) <= 0) {
    ECHO.fire = .7 + random() * .6; const L = echoFires().filter(p => dist(p, me.pos) < 48);
    if (L.length) echoAdd(L[random() * L.length | 0], 7 + random() * 3, .4, 2);
  }
  ECHO.amb -= dt; if (ECHO.amb > 0) return;
  const wd = wxAt().w || 0; ECHO.amb = (1.1 + random() * 1.6) * lerp(1.1, .45, wd);   // (wind: the crowns move, more of them and wider)
  const a = random() * TAU, d = 8 + random() * 26, x = me.pos[0] + sin(a) * d, z = me.pos[2] + cos(a) * d;
  let best = null, bd = 1e9; treesNear(x, z, t => { const q = hypot(t.x - x, t.z - z); if (q < bd) { bd = q; best = t } });
  if (best && bd < 10) echoAdd([best.x, terrainH(best.x, best.z) + 2 + random() * 5, best.z], 6 + random() * 6 + 5 * wd * random(), .5, 2);
}
/* is this page looking through it? */
const echoOn = () => !!(G.me && isPale(G.me) && alive(G.me) && (G.me.pow > 0 || G.me.eye > .02 || ECHO.k > .02 || T0 < ECHO.pk) && G.phase != 'menu');
/* how far the white has come up, 0 to 1. Slower than its eyes light (m.eye), so that it never hits the player's own */
function echoEase(me, dt) {
  const pk = T0 < ECHO.pk && !(me && me.pow > 0); let w = me && isPale(me) && alive(me) ? me.pow > 0 || pk ? 1 : 0 : 0; const d = clamp(dt, 0, .1);
  /* after a click from the dark what it showed sinks into the white first, then the white goes */
  if (w) ECHO.dk = !(me.pow > 0); const sink = !w && ECHO.dk && ECHO.k > .97 && ECHO.i > .02 && me && alive(me); if (sink) w = 1;
  /* (switched to and fro in a hurry it turns round at most every .4 s: it must never flicker) */
  if ((ECHO.wt = (ECHO.wt || 0) + d) < .4) w = ECHO.w1 || 0; else if (w != (ECHO.w1 || 0)) { ECHO.w1 = w; ECHO.wt = 0 }
  ECHO.k = w > ECHO.k ? min(w, ECHO.k + d / (pk ? .5 : .8)) : max(w, ECHO.k - d / (ECHO.dk ? .7 : .5)); if (!me || !isPale(me)) ECHO.k = 0;
  /* nothing is inked before it is all white: until then bodies are still in the picture (echoHides), and a wave would draw who keeps still */
  ECHO.i = sink ? max(0, ECHO.i - d / 1.3) : echoHides() ? min(1, (ECHO.i || 0) + d / .3) : max(0, (ECHO.i || 0) - d / (w ? .12 : .4));
  echoPage(ECHO.k > .5 && G.phase == 'play');
  return ECHO.k * ECHO.k * (3 - 2 * ECHO.k);
}
/* what lies over the picture is then written in dark (main.css html.white) */
function echoPage(on) { if (on != !!ECHO.pg) { ECHO.pg = on; document.documentElement.classList.toggle('white', on) } }
/* it is all white now: bodies, what they hold and what lies about are not drawn with the world (85-fx-camera-input) */
const echoHides = () => ECHO.k > .97;
/* may the picture (the dot, a see-through hole) show the one who plays it that e is there? */
const echoSees = e => ECHO.k < .5 || !e || !isPale(G.me) || stirred(G.me, e);
/* how strongly somebody stands in the white: by how much they stir and how far off they are. Creeping shows a few steps off, walking some
   thirty metres, running or crying out through the whole wood */
function echoAmt(v, d) { const R = 2.5 + 88 * pow(v, 1.6); return v <= 0 ? 0 : smooth(R, R * .4, d) * lerp(.5, 1, smooth(.12, .62, v)) * smooth(0, .1, v) }
function echoWild(q) {
  let s = ECHO.wild.get(q); if (!s) ECHO.wild.set(q, s = {v: 0, t: T0}); const dt = clamp(T0 - s.t, 0, .2); s.t = T0;
  const v = q.o.v || 0, w = v > 3 ? 1 : v > .15 ? .5 : q.o.act == 'back' ? .3 : 0; s.v = damp(s.v, w, w > s.v ? STIR.up : STIR.down, dt); if (s.v < STIR.min && !w) s.v = 0; return s.v;
}
/* how strongly somebody is drawn: at once when they stir, and when they come to rest they fade over two or three seconds, as the ground round them does */
function echoFig(e, a) {
  let s = ECHO.fig.get(e); if (!s) ECHO.fig.set(e, s = {v: 0, t: T0}); const dt = T0 - s.t; s.t = T0;
  if (dt < 0 || dt > 1) return s.v = a; return s.v = a > s.v ? damp(s.v, a, 14, dt) : max(a, s.v * exp(-dt / 1.3) - .03 * dt);
}
/* the bodies, each as strong as it is heard, into a picture of their own: how strong, how much it faces the eye, how far off (echoOut, 35-heat). Same programs as heat sight */
function echoBodies(S, R, VP) {
  if (!(S.post.echo > .01)) return; heatPrograms();
  if (!R.eb) { const w = R.w, b = R.h; R.eb = tex2(w, b, gl.RGBA8, {near: 1}); R.tx.push(R.eb); R.ebf = fbo([R.eb]); R.fb.push(R.ebf); const d = gl.createRenderbuffer(); R.rb.push(d); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, b); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); R.ebw = [w, b] }
  /* (leaves and branches between the camera and its own back hide nobody: without ink there is nothing to see that they are in the way) */
  const [W, H] = R.ebw, cam = S.cam, me = G.me, thru = clamp(dist(cam, add(me.pos, [0, 2, 0])) * .85, .6, 5); maskOpen(R.ebf, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);
  const P = PR.chH, HU = {uVP: VP, uThru: thru, uDp: T(R.d, 4), uRs: [W, H], uNF: [CAMN, CAMF], uCam: cam}, amt = e => max(echoFig(e, echoAmt(echoStir(e), dist(e.pos, me.pos))), .95 * pinged(me, e, null, 1)); gl.useProgram(P.p); setU(P, HU);
  const L = []; for (const e of G.ents) { if (e === me || !e.rig || !e.rig.B || !e.rig.w || !e.rig.w.pel) continue; const a = amt(e); if (a >= .02) L.push([e, a]) }
  const W_ = new Map(), wild = (q, d) => { let a = W_.get(q); if (a === undefined) W_.set(q, a = max(echoFig(q, echoAmt(echoWild(q), d)), .95 * pinged(me, q, [q.o.x, terrainH(q.o.x, q.o.z), q.o.z], 1))); return a };
  /* whoever is hardly heard first, then those who are, over them: a faint one in front cuts no hole into a loud one behind */
  for (const lo of [true, false]) {
    if (!lo) gl.clear(gl.DEPTH_BUFFER_BIT);
    for (const [e, a] of L) {
      if (a < .2 != lo) continue; HU.uHeat = [1, 1, 1, -a]; FURP.heat = HU; gl.useProgram(P.p); setU(P, {uHeat: HU.uHeat}); drawChars(P, VP, null, null, cam, [e]);
      if (e.echoL && e.echoL.length && dist(e.pos, cam) < 60) maskProps(e.echoL, () => -a, HU);
    }
    fenced('wild echo', () => { const f = M4.planes(VP); wilDraw(WILM_.H, VP, HU, (x, y, z, r) => inFr(f, x, y, z, r), cam, 110, (q, d) => { const a = wild(q, d); return a < .2 == lo ? a : 0 }) });
  }
  maskShut(); gl.disable(gl.DEPTH_TEST);
}
/* what the composite pass is told: nothing at all for anybody else (uEcho 0) */
function echoU(S, R) {
  const k = S.post.echo || 0;
  if (!(k > .01) || !G.me) { if (ECHO.lt != null) { ECHO.r.length = 0; inkClear() } ECHO.lt = null; return {uEcho: 0} }
  const me = G.me, r = ECHO.r, U = ECHO.U, I = ECHO.I, A = ECHO.A, dt = min(.1, max(0, T0 - (ECHO.lt ?? T0))); ECHO.lt = T0;
  inkMove(me.pos[0], me.pos[2]); echoAmbient(dt, me); echoStill(me); echoAuras(dt, me);
  /* each wave inks what its front has passed since the last picture, and is over when it has come to its end (a loud one's blot a little later) */
  const life = q => max(q.R / q.sp + .2, q.R > 6 && q.k != 2 ? 1.3 : 0);
  for (let i = r.length - 1; i >= 0; i--) {
    const q = r[i], at = T0 - q.t0, f = at * q.sp; if (at < -1) { r.splice(i, 1); continue } if (at < 0) continue;
    if (q.ink && q.r0 < q.R + 3) { inkLay(q.p, q.r0, f, q.R, q.I, q.s); q.r0 = f }
    if (at > life(q) || q.out && (q.v ?? 0) < .02 && q.r0 >= q.R) r.splice(i, 1);
  }
  inkDry(dt);
  /* the strongest and nearest fronts first when there are more than the pass can take; one that has to go fades out first */
  const n0 = Q === QUAL.low ? 9 : 13, L = r.map(q => [q, q.out ? 0 : q.I * (q.ink ? 1 : .55) * (1 - .8 * clamp((T0 - q.t0) * q.sp / q.R - .2)) / (1 + dist(q.p, S.cam) / 60)]).sort((a, b) => b[1] - a[1]);
  L.forEach(([q], i) => { q.v = damp(q.v ?? 0, i < n0 && !q.out ? 1 : 0, 11, dt) });
  let n = 0; const soft = S.calm ? .45 : 1;
  for (const [q] of L) { if (n >= ECHO_MAX) break; if (q.v < .02) continue; U.set([q.p[0], q.p[1], q.p[2], max(.01, (T0 - q.t0) * q.sp)], n * 4); I.set([T0 < q.t0 ? 0 : q.I * q.v * soft, q.sp, q.R, q.k], n * 4); n++ }
  /* out of view: that edge darkens towards it, for a second or so */
  let na = 0; const D = CAMV.D, Rt = S.right, Up = S.up;
  if (D) for (const q of r) {
    if (na >= ECHO_EDGE || q.k == 2 || q.R < 6) continue;
    const age = T0 - q.t0; if (age > 1.4) continue;
    const w = sub(q.p, S.cam), d = len(w); if (d < 3 || d > q.R * 3.2) continue;
    const z = dot(w, D), x = dot(w, Rt), y = dot(w, Up);
    if (z > 0 && abs(x / z) < (CAMV.hx || .9) * .9 && abs(y / z) < (CAMV.hy || .6) * .9) continue;   // on the screen: the wave itself shows it
    const l = hypot(x, y) || 1;
    A.set([x / l, y / l, min(1.2, q.I) * smooth(0, .12, age) * smooth(1.4, .25, age) * clamp(1.4 - d / (q.R * 3.2)), q.k], na * 4); na++;
  }
  return {uEcho: k, uEin: ECHO.i || 0, uEk: env.ex, uEw: ECHO_W[S.calm ? 1 : 0], uEN: n, uER: U, uEI: I, uInk: inkTex(), uInkM: [EINK.N * EINK.C, EINK.y0, EINK.yk], uEAN: na, uEA: A, uMe: me.pos, uEb: T(R.eb, 6), uEbK: R.eb ? 1 : 0};
}
/* a composite of its own for whoever looks through it: the one everybody else has stays as small and quick as it was */
const echoProg = k => k > .01 ? PR.cmE || (PR.cmE = prog(FSV, CMF, 'ECHO')) : PR.cm;
/* the composite's part. uEk: the exposure the picture gets after it, so it looks the same on every night */
function echoUni() { return `
#ifdef ECHO
uniform float uEcho,uEin,uEk,uEw,uEbK;uniform int uEN,uEAN;uniform vec4 uER[16],uEI[16],uEA[6];uniform vec3 uMe,uInkM;uniform sampler2D uEb,uInk;
/* the light that the last pass turns into this tone on the screen (30-render FNF: aces, then the 1/2.2) */
vec3 echoTone(vec3 s){vec3 y=pow(clamp(s,0.,.97),vec3(2.2)),a=2.51-2.43*y,b=.59*y-.03;return (b+sqrt(b*b+.56*a*y))/(2.*a);}
#endif
` }
function echoGLSL() {
  return `
#ifdef ECHO
if(uEcho>0.){float z=sky?900.:L,zc=lz(d);vec2 pq=uPx*1.5;
  float zl=lz(texture(uD,v-vec2(pq.x,0.)).r),zr=lz(texture(uD,v+vec2(pq.x,0.)).r),zd=lz(texture(uD,v-vec2(0.,pq.y)).r),zu=lz(texture(uD,v+vec2(0.,pq.y)).r);
  /* where one thing ends before another: a line, on the nearer one (a slope has none) */
  float ln=sky?0.:smoothstep(.035,.22,(max(zl-zc,0.)*step(zc,zl)+max(zr-zc,0.)+max(zd-zc,0.)+max(zu-zc,0.)-abs(zl-zr)*.5-abs(zd-zu)*.5)/zc);
  vec3 nn=normalize(cross(dFdx(P),dFdy(P))+1e-9);if(dot(nn,r)>0.)nn=-nn;nn=normalize(mix(nn,vec3(0.,1.,0.),.8*smoothstep(.35,.8,nn.y)));/* (the ground's small bumps are only noise here) */
  /* bark, leaves, stones: what is darker than what lies round it in the picture there was, whatever light that had */
  float l0=dot(min(cA.rgb,vec3(60.)),vec3(.3,.5,.2)),la=0.;vec2 dq=uPx*mix(4.5,2.,smoothstep(4.,30.,zc));for(int i=0;i<8;i++){float an=float(i)*.7854+.39;la+=dot(min(texture(uC,v+vec2(cos(an),sin(an))*dq*(i%2==0?1.:.5)).rgb,vec3(60.)),vec3(.3,.5,.2));}
  float det=clamp(1.-l0/max(la*.125,1e-6),-.6,.8)*(1.-.45*smoothstep(.55,.9,nn.y));
  /* (leaves are edges all over: they would only be grain) */
  ln*=1.-.65*step(2.5,step(.03,abs(zl-zc)/zc)+step(.03,abs(zr-zc)/zc)+step(.03,abs(zd-zc)/zc)+step(.03,abs(zu-zc)/zc));
  /* the waves: a line where each front is now, a blot where a loud one came from */
  float cold=0.,warm=0.,blot=0.,dm=sky?99.:length(P-uMe-vec3(0.,clamp(P.y-uMe.y,0.,2.8),0.));
  for(int i=0;i<16;i++){if(i>=uEN)break;vec4 q=uER[i],k=uEI[i];float own=k.w>1.5&&k.w<2.5?1.:0.;
   vec3 cq=q.xyz-uCam;float tq=dot(cq,r),age=q.w/k.y;
   if(own<.5&&tq>.5){float h=length(cq-r*tq),s=.30+k.z*.011+tq*.006;blot+=k.x*exp(-h*h/(s*s))*smoothstep(0.,.07,age)*exp(-age*3.2)*smoothstep(4.,24.,k.z);}
   if(sky)continue;vec3 w=P-q.xyz;float dd=length(w);if(dd>k.z)continue;float far=1.-dd/k.z,I=k.x*far*sqrt(far);
   float wd=.10+.022*q.w,x=(dd-q.w)/wd,x2=(dd-q.w+wd*3.1)/(wd*.8),f=I*(exp(-x*x)+.45*exp(-x2*x2));if(own>.5)cold+=f*1.1;else warm+=f;}
  /* the ink: what noises have shown lately (87b), as high up as they reached, thinning out where the map ends */
  float sh=0.;if(!sky){vec2 im=texture(uInk,P.xz/uInkM.x).rg,ie=abs(P.xz-uMe.xz)/uInkM.x;float top=uInkM.y+im.g*uInkM.z;
   sh=im.r*(1.-smoothstep(-2.,2.5,P.y-top))*(1.-smoothstep(.40,.49,max(ie.x,ie.y)))*uEin;}
  /* and always a hint of what it stands on and what is within an arm's reach or two: its own skin and breath (until the ink is in: itself alone) */
  sh=max(sh,.34*exp(-dm*dm*mix(.7,.030,uEin))*smoothstep(4.2,2.4,P.y-uMe.y));
  float pv=mix(.16,1.,exp(-z*.030)),fc=clamp(dot(nn,-r),0.,1.);
  float up=clamp(nn.y,0.,1.),dt=exp(-z*.045);
  /* (close walls stay pale: in a small room everything is near, and it is to be white there too) */float nw=mix(.45,1.,smoothstep(1.,9.,zc));
  float t=sky?0.:((.20+.34*(1.-fc)+.26*(1.-up)*(1.-up)+det*.62*dt)*nw+.62*ln*(.35+.65*dt))*pv;t=clamp(t*1.5,0.,1.)*sh;
  /* the paper: fog that hardly moves */
  float fg=texture(uNo,r.xz*.55/(1.2+abs(r.y))+uTime*vec2(.0021,.0013)).r*.6+texture(uNo,vec2(atan(r.x,r.z)*.9,r.y*1.3)+uTime*vec2(-.0016,.0009)).g*.4;
  vec3 pap=uEw*vec3(.985,1.,1.012)*(.93+.12*fg);
  vec3 col=mix(pap,vec3(.045,.060,.090),t);
  float cf=(1.-exp(-cold*.85))*uEin,wf=(1.-exp(-warm*1.15))*uEin;
  col=mix(col,vec3(.17,.22,.30),cf*.62*(.4+.6*pv));col=mix(col,vec3(.07,.09,.13),wf*.60*(.35+.65*pv));
  col=mix(col,vec3(.08,.10,.15),(1.-exp(-blot*.9))*.50);
  /* off the screen: that edge darkens */
  float ed=max(abs(v.x*2.-1.),abs(v.y*2.-1.));vec2 sq=(v*2.-1.)*vec2(uPx.y/uPx.x,1.),sd=sq/max(length(sq),.001);
  float es=0.;for(int i=0;i<6;i++){if(i>=uEAN)break;vec4 a=uEA[i];es+=pow(max(dot(sd,a.xy),0.),12.)*a.z;}col=mix(col,vec3(.10,.12,.17),.42*(1.-exp(-es*1.1))*smoothstep(.55,1.,ed));/* (many at once: no darker than one loud one) */
  /* who is heard, or met by a click: drawn by the same rule as the ground and the trees, as light and as dark as those are at that distance, a line where a body, an
     arm or a leg ends. The sound shows them, nothing marks them (440, 442) */
  if(uEbK>.5){ivec2 sz=textureSize(uEb,0),at=clamp(ivec2(v*vec2(sz)),ivec2(1),sz-2);vec4 b=texelFetch(uEb,at,0);
   if(b.x>.004){float zb=(b.z*255.+b.w)/255.*130.,e=0.;for(int i=0;i<4;i++){vec4 q=texelFetch(uEb,at+ivec2(i<2?i*2-1:0,i<2?0:i*2-5),0);float zq=q.x>.004?(q.z*255.+q.w)/255.*130.:zb+2.;e=max(e,zq-zb);}
    float f=b.y/b.x,pb=mix(.16,1.,exp(-zb*.030)),db=exp(-zb*.045),nb=mix(.45,1.,smoothstep(1.,9.,zb));
    float tb=((.20+.34*(1.-f))*nb+.62*smoothstep(.05,.22,e)*(.35+.65*db))*pb;
    col=mix(col,mix(pap,vec3(.045,.060,.090),clamp(tb*1.5,0.,1.)),smoothstep(0.,.55,b.x));}}
  /* (a glint can be brighter than the picture can hold: infinity times nothing is not nothing) */c=mix(min(c,vec3(60.)),echoTone(col)/max(uEk,1e-4),uEcho);}
#endif
`;
}
/* the same sounds for its AI (53b-pale-sense) and as rings on the map of whoever plays it (53d-noise) */
{ const f = fxHook; fxHook = e => { const k = ECHO.ev; ECHO.ev = e.type == 'snd' || e.type == 'shot' || e.type == 'smash'; try { f(e) } finally { ECHO.ev = k } if (G.ents && G.phase != 'menu') fenced('echo', () => { stirEar(e); palePing(e); echoEv(e); paleEar(e); paleMap(e); paleTurn(e) }) } }
{ const f = waterEv; waterEv = (t, x, y, z, s) => { f(t, x, y, z, s); if (!echoOn() || !/^(splash|plunge|wade|swim)$/.test(t)) return;
  const own = hypot(x - G.me.pos[0], z - G.me.pos[2]) < 2.2, R = /^(sp|pl)/.test(t) ? 14 + 22 * clamp(s ?? 1) : 8;   // (its own wading is a ring, as its own steps are)
  if (own) echoAdd([x, y, z], min(12, R * .6), .3, 2, 'wade'); else echoAdd([x, y, z], R, t == 'splash' ? .8 : .5, 3) } }
/* what is played without such an event (echoEar) */
{ const f = sfx; sfx = (n, p, v = 1, o = {}) => { if (!ECHO.ev && p && G.ents && G.phase != 'menu') fenced('echo', echoEar, n, p, v, o); return f(n, p, v, o) } }
