/* ===== The walkie-talkie as a thing (owner message 371; docs/work/walkie.md) =====
   e.pk.walkie 1: one is clipped to the chest, high up by the left shoulder, on whatever is worn. It is never in the hands, has no
   button and takes no loop of the belt. It is brought from the character screen (39b BELT_KIT) in the place of a tourniquet, a first-aid
   kit or a fire kit, or found; put down with Drop when the hands are empty, torn off by the creature now and then (39m), left by the dead.
   What it does for the voices: 96d-voice-walkie. */
const wkOn = e => !!(e && !e.mon && e.pk && e.pk.walkie);
/* off the chest, to the ground in front of them */
function wkDrop(e, v) {
  if (!wkOn(e)) return null; e.pk.walkie = 0; const W = e.rig && e.rig.w, f = dirOf(e.yaw), t = {id: G.nid++, k: 'walkie'};
  t.p = madd(W && W.che ? [...W.che] : add(e.pos, [0, 1.2, 0]), f, .3); t.d = norm([f[0], .2, f[2]]); t.lean = 0; t.v = v || [e.vel[0] * .6 + f[0] * .7, .3, e.vel[2] * .6 + f[2] * .7]; t.w = 1.2; launchItem(t, e.id); return t;
}
/* Drop with nothing in the hands (40-sim miscKeys). Not right after something else was put down: a press too many must not cost it */
const wkCanDrop = e => wkOn(e) && !e.tool && !e.lt && !e.fh && !e.wt && !(G.t - (e.wkHt || -9) < 1.5);

/* ---------- found: in houses, huts, barns, camps and wrecks, often two together ----------
   Laid out by the host when the night begins and told to everybody as things, like the fire kits (54d mfKits). Only in a game with
   other people: alone there is nobody to talk to. How many: by the amount of gear. */
const WK_ID = 340000, WK_AMT = [0, 2, 6, 10, 18];
function wkLay(any) {
  const o = G.setup && G.setup.opt || {}; if (!any && Net.kind != 'online' || (o.items || {}).walkie === false || G.items.some(i => i.id > WK_ID && i.id < WK_ID + 1e3)) return;
  const lv = amtOn(o) ? amtLv(o, 'ng') : 2; let id = WK_ID;
  const L = REGL.map((r, n) => [hsh(n, 5, 921), r, n]).filter(([, r]) => r.S && ['house', 'cabin', 'barn', 'camp', 'wreck'].includes(r.t) && rimDist(r.x, r.z) <= -40).sort((a, b) => a[0] - b[0]);
  for (const [, r, n] of L) {
    const left = WK_ID + WK_AMT[lv] - id; if (left <= 0) break;
    const P = {W: (u, w) => toW(r, u, w), yaw: r.yaw, y: r.h, gu: 0, gw: 0}, S = LSC[r.t].filter(s => s[3] == 1 && typeof s[2] == 'number' && s[2] > .02).map((s, j) => [hsh(n, j, 922), s]).sort((a, b) => a[0] - b[0]);
    let k = min(left, hsh(n, 6, 923) < .5 ? 2 : 1);
    for (const [, s] of S) {
      const q = lootSet(P, s, 'walkie', 0, n * 31 + k); if (!q || G.items.some(i => abs(i.p[1] - q.p[1]) < .4 && hypot(i.p[0] - q.p[0], i.p[2] - q.p[2]) < .3)) continue;
      const it = {id: ++id, k: 'walkie', ...q}; G.items.push(it); G.dirty.set(it.id, it); if (!--k) break;
    }
  }
}

/* ---------- on the chest ----------
   The front of the chest there, on the resting body (measured: scripts/test-walkie.mjs says when it goes in or stands off), and what
   each coat adds; its top leans back with the chest and it is turned a little outward */
const WKP = {x: .104, y: 1.368, z: .146, ol: [0, .012, .014, .007, .009, .010, .013, .007, .015], s: .86};
function walkieProps(e, props) {
  if (!wkOn(e) || !MS.walkie) return; const ap = apOn(e) || AP0, b = buildOf(ap), L = handI(e) ? 1 : -1 /* (away from the hand they work with) */, n = norm([.20 * L, .38, 1]), up = norm([-.04 * L, 1, -.38]);
  const c = [L * WKP.x * (1 + .10 * max(0, b)), WKP.y, WKP.z + (b > 0 ? .021 : .031) * b + (ap.ol ? WKP.ol[ap.ol] - .006 * min(0, b) : 0)]; props.push({m: 'walkie', ...boneAt(e, 2, c, n, up), s: [WKP.s, WKP.s, WKP.s], ts: 1});
}
/* its middle at the back of its case, the front along z, up along y: a black case with a grille, a small window, a knob, a short aerial,
   the key on its side and the clip behind */
function walkieMesh() {
  const m = new Mesh(), K = 22, R = 26, W = .0265, H = .050, D = .0135;
  box(m, [0, 0, .004 + D], [W, H, D], I3, K); box(m, [0, 0, .004 + D], [W + .0022, H - .007, D - .003], I3, R); box(m, [0, 0, .004 + D], [W - .003, H + .0022, D - .003], I3, R);
  /* the grille: pale slats over a dark opening */
  box(m, [0, -.017, .0040 + 2 * D], [.0195, .0200, .0010], I3, K); for (let i = 0; i < 6; i++) box(m, [0, -.0335 + i * .0066, .0052 + 2 * D], [.0180, .0017, .0016], I3, R);
  /* the window, its frame, a red light and a coloured band by which it is known from far */
  box(m, [-.004, .0245, .0042 + 2 * D], [.0165, .0110, .0010], I3, R); box(m, [-.004, .0245, .0052 + 2 * D], [.0135, .0078, .0008], I3, 48); box(m, [.0185, .0290, .0046 + 2 * D], [.0024, .0024, .0014], I3, 47); box(m, [0, .0410, .0044 + 2 * D], [W - .003, .0022, .0008], I3, 47);
  /* the aerial and the knob on top, the key at the side, the clip */
  m.tube([[-.0165, H, .004 + D], [-.0165, H + .010, .004 + D], [-.0165, H + .013, .004 + D], [-.0165, H + .062, .004 + D], [-.0165, H + .066, .004 + D]], [.0068, .0068, .0050, .0040, .0022], 10, K, {cap: K});
  m.tube([[.0120, H, .004 + D], [.0120, H + .010, .004 + D]], [.0072, .0066], 10, R, {cap: R}); box(m, [W + .0030, .012, .004 + D], [.0022, .0150, .0060], I3, K);
  box(m, [0, .010, .0012], [.0100, .0300, .0014], I3, R); return m.build();
}
