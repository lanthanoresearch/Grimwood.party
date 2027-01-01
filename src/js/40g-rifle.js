/* ===== The marksman rifle (owner message 456) =====
   Five rounds, about what the handgun does and a little more, and it hits as far as you can see: aiming, your eye goes down behind
   the barrel and everything comes two and a half times nearer, with the dot. Fired without aiming it is as wild as any long gun. Held, carried and aimed like the shotgun (LONGG, 39b); its rounds
   lie about like the others (rrounds). Fire: 40-sim; the dot: 87 */
const gunKit = i => i == 4 ? 'rifle' : START_KIT[4 + i];   // the gun behind a loadout's hp
const gunFar = e => { const t = !e.mon && inHand(e); return t && t.k == 'rifle' && t.ammo > 0 ? GUN_R.rifle : 70 };
/* how near AI people let it come before they shoot: a shotgun's, a rifle's and everything else's distance (they see it in the dark no further than you) */
const aiShot = (e, s, o) => e.tool.k == 'shotgun' ? s : e.tool.k == 'rifle' ? o * 1.8 : o;
/* holding Aim your eye goes down behind the gun and the picture comes nearer, in about a third of a second, without a cut (owner message 485).
   A tap on Fire just fires, from where the gun is brought up, and brings nothing nearer: only Aim held down does.
   SCP.k: 0 the gun down .. 1 all the way in. on: the eye is behind the barrel. z: how much smaller an angle the picture covers */
const SCP = {k: 0, on: 0, z: 1, id: null, h: 0}, SCP_X = 2.6, SCP_T = .34;
const rifleIn = e => !!e && !e.mon && (t => !!t && t.k == 'rifle')(inHand(e));
/* Aim really held. By touch the one button aims while it is held and fires when it is let go: a tap on it is a shot, so nothing moves for the first moment (h) */
const aimHeld = () => !!IN.aimOn && !(IN.uk == 'gun' && IN.touchUse && SCP.h < .18);
const scopeCan = e => e === G.me && aimHeld() && !!e.aim && rifleIn(e) && alive(e) && (e.state == 'ok' || e.state == 'crawl') && !e.fh && !e.use && !e.act && !mapUp(e) && (inHand(e).ammo > 0 || !!e.anim && e.anim.n == 'shot');
const mineRig = e => !!e && !!G.me && e.rig === G.me.rig;   // (while a rig is worked out its person is a copy in the rig's own scale: 11-rig)
const scopeUp = e => SCP.on > 0 && mineRig(e);
const scopeTurn = () => lerp(1, min(1, SCP.z * 1.15), SCP.k);
/* how far the picture narrows and comes up over the shoulder with any gun aimed: not for a shot without aiming (85 camFor) */
const aimView = e => e.aim && !(e === G.me && rifleIn(e) && !aimHeld()) ? 1 : 0;
/* once a frame, where the picture's width is worked out (85 draw) */
function scopeFov(e, fov) {
  const dt = clamp(T0 - (SCP.t ?? T0), 0, .1); SCP.h = IN.aimOn ? SCP.h + dt : 0; const can = G.phase == 'play' && !!e && scopeCan(e); SCP.t = T0; if (e && SCP.id !== e.id) { SCP.id = e.id; SCP.k = 0 }
  SCP.k = clamp(SCP.k + (can ? dt / SCP_T : -dt / .22)); const was = SCP.on; SCP.on = can && SCP.k > .12 ? 1 : 0; if (was != SCP.on && typeof document != 'undefined' && document.body) document.body.classList.toggle('rfl', !!SCP.on);   // (the dot is there in Realistic too: owner message 456)
  if (was && !SCP.on) IN.pitch = clamp(IN.pitch, -1.25, 1.25);
  const f = lerp(fov, .66 / SCP_X, smooth(0, 1, SCP.k)); SCP.z = f / .66; return f;
}
/* ---------- what it looks like ----------
   A dark barrel over a walnut stock, a notch and a post to look along, the magazine for five in front of the trigger's guard. It lies in the hands exactly as the shotgun
   does (the same grip and fore-end: 15g) */
function rifleMesh() {
  const m = new Mesh(), M = 26, W = 31, D = 21;
  m.tube([[0, .030, .02], [0, .030, .16], [0, .030, .50], [0, .030, .80]], [.0150, .0128, .0098, .0086], 14, M, {ur: 1, cap: 24}); m.tube([[0, .030, .795], [0, .030, .855]], [.0122, .0122], 14, D, {ur: 1, cap: 24});
  /* the receiver, its bolt and the handle turned down */
  loft(m, [[-.075, .008, .0150, .0170, 2.6], [-.060, .013, .0180, .0225, 3.2], [-.020, .015, .0195, .0265, 3.6], [.060, .015, .0198, .0270, 3.8], [.082, .015, .0180, .0240, 3.2]], M, {n: 22});
  m.tube([[0, .034, -.095], [0, .034, -.050]], [.0085, .0090], 12, M, {ur: 1, cap: M}); m.tube([[-.008, .033, -.060], [-.030, .024, -.066], [-.046, .004, -.070]], [.0046, .0042, .0042], 8, M, {ur: 1, cap: M}); { const [v, f] = icosphere(1), b = m.n; v.forEach(p => m.vt([-.048 + p[0] * .0085, .0 + p[1] * .0085, -.071 + p[2] * .0085], p, p[0], p[2], 1, 0, M)); f.forEach(t => m.i.push(t[0] + b, t[1] + b, t[2] + b)) }
  /* what you look along: a low notch on the receiver, a thin post at the muzzle between two small ears */
  box(m, [0, .0425, .055], [.0085, .0025, .0070], I3, D); for (const x of [-1, 1]) box(m, [x * .0062, .0475, .055], [.0023, .0032, .0028], I3, D);
  box(m, [0, .0420, .770], [.0050, .0045, .0110], I3, D); box(m, [0, .0490, .770], [.0011, .0042, .0016], I3, D); for (const x of [-1, 1]) box(m, [x * .0056, .0485, .770], [.0008, .0048, .0040], I3, D);
  /* magazine, guard, trigger */
  box(m, [0, -.036, .052], [.0095, .026, .024], rotYXZ(0, .12, 0), D); box(m, [0, -.063, .055], [.0108, .0025, .0255], rotYXZ(0, .12, 0), M);
  m.tube([[0, -.014, .024], [0, -.030, .020], [0, -.042, .004], [0, -.044, -.020], [0, -.039, -.044], [0, -.027, -.060], [0, -.021, -.072]], [.0026, .0027, .0028, .0028, .0028, .0027, .0022], 7, M, {ur: 1, cap: M}); m.tube([[0, -.012, -.014], [0, -.025, -.012], [0, -.035, -.018]], [.0025, .0023, .0017], 6, M, {ur: 1, cap: M});
  /* wood: the long fore-end, the grip and the butt with its cheek piece */
  loft(m, [[.078, .000, .0200, .0215, 2.6], [.110, -.001, .0218, .0222, 2.4], [.250, .001, .0222, .0215, 2.3], [.360, .005, .0205, .0190, 2.2], [.440, .010, .0165, .0150, 2.1], [.462, .015, .0100, .0090, 2]], W, {n: 20});
  loft(m, [[-.050, .003, .0165, .0200, 2.3], [-.072, -.002, .0155, .0182, 2.1], [-.098, -.013, .0148, .0178, 2.1], [-.122, -.025, .0152, .0205, 2.1], [-.146, -.031, .0165, .0265, 2.2], [-.178, -.0290, .0185, .0370, 2.3], [-.230, -.029, .0215, .0460, 2.4], [-.290, -.034, .0220, .0520, 2.5], [-.350, -.041, .0214, .0585, 2.6], [-.372, -.0435, .0210, .0600, 2.6]], W, {n: 22});
  loft(m, [[-.371, -.0435, .0208, .0598, 2.6], [-.388, -.044, .0200, .0588, 2.6]], D, {n: 22}); return m;
}
/* its rounds: a flat green carton, five long ones standing at the open end */
function rifleRounds() {
  const m = new Mesh(); box(m, [0, .020, 0], [.044, .020, .024], I3, 24); box(m, [0, .020, .0245], [.034, .009, .0008], I3, 29);
  for (let i = 0; i < 5; i++) { const x = -.032 + i * .016; m.tube([[x, .036, 0], [x, .052, 0], [x, .056, 0], [x, .068, 0]], [.0062, .0062, .0042, .0012], 8, 26, {cap: 26}) } return m;
}
