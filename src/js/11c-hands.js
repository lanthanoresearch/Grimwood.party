/* ===== Right or left handed (docs/work/worn-gear.md section 3) =====
   Every motion of a person is written for someone right-handed. A left-handed person (ap.lh) does not get patched copies of
   them: the rig works out their whole body as in a mirror (the world's x turned round, left for right in everything that
   has a side), and the finished body is turned back. So every swing, stab, throw, shot, fall and way up is the exact mirror
   image, and new motions are left-handed by themselves. mir: 1 while a rig works that way.
   Whatever a motion reads from or writes to the real world while it is being worked out goes through mirV / mirX. */
const mirV = (r, p) => r.mir && p ? [-p[0], p[1], p[2]] : p, mirX = (r, x) => r.mir ? -x : x;
/* what the body keeps and what others read: the bones and the joints, turned back */
const MIR_BONE = (() => { const m = []; for (let i = 0; i < 80; i++) m[i] = i >= 5 && i <= 7 ? i + 3 : i >= 8 && i <= 10 ? i - 3 : i >= 11 && i <= 13 ? i + 3 : i >= 14 && i <= 16 ? i - 3 : i >= 18 && i <= 32 ? i + 15 : i >= 33 && i <= 47 ? i - 15 : i; return m })();
function mirBones(A, B) {
  const n = A.length / 16; for (let i = 0; i < n; i++) { const a = i * 16, b = MIR_BONE[i] * 16;
    B[b] = A[a]; B[b + 1] = -A[a + 1]; B[b + 2] = -A[a + 2]; B[b + 3] = A[a + 3]; B[b + 4] = -A[a + 4]; B[b + 5] = A[a + 5]; B[b + 6] = A[a + 6]; B[b + 7] = A[a + 7];
    B[b + 8] = -A[a + 8]; B[b + 9] = A[a + 9]; B[b + 10] = A[a + 10]; B[b + 11] = A[a + 11]; B[b + 12] = -A[a + 12]; B[b + 13] = A[a + 13]; B[b + 14] = A[a + 14]; B[b + 15] = A[a + 15] }
  return B;
}
const mirM = m => [m[0], -m[1], -m[2], -m[3], m[4], m[5], -m[6], m[7], m[8]];
function mirJoints(P) {
  const o = {}; for (const k in P) { const v = P[k], q = Array.isArray(v) ? v.length == 3 ? k == 'lf' ? [v[0], -v[1], -v[2]] : [-v[0], v[1], v[2]] : v.length == 9 ? mirM(v) : v : v; o[k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k] = q }
  return o;
}
/* the person as the mirror shows them: everything of theirs the rig reads that has a side or a place */
const mir2 = a => a && a.length > 1 ? [a[1], a[0], ...(a.length > 3 ? [a[3], a[2]] : []), ...a.slice(4)] : a, mirL = i => i == null || i < 0 ? i : i ^ 1, mirP = p => p ? [-p[0], ...p.slice(1)] : p;
const MIR_AP = new WeakMap();
function mirPerson(e) {
  const v = Object.create(e), A = a => a == null ? a : -a; let ap = MIR_AP.get(e.ap); if (!ap) MIR_AP.set(e.ap, ap = {...e.ap, lh: 0});
  v.mir = 1; v.ap = ap; v.pos = mirP(e.pos); v.vel = mirP(e.vel); v.yaw = -e.yaw; v.look = A(e.look); v.gy = A(e.gy); v.lie = A(e.lie); v.balA = A(e.balA); v.bms = A(e.bms);
  v.fallK = mirP(e.fallK); v.kp = mirP(e.kp); v.hd2 = mirP(e.hd2); v.useP = mirP(e.useP); v.go = mirP(e.go); v.gtr = mirP(e.gtr); v.sv = mirP(e.sv); v.seat = Array.isArray(e.seat) ? [-e.seat[0], e.seat[1], e.seat[2], A(e.seat[3])] : e.seat;
  v.wsc = mirP(e.wsc); v.hold = mir2(e.hold); v.brk = mir2(e.brk); v.limb = mir2(e.limb); v.wound = mir2(e.wound); v.cut = mir2(e.cut);
  if (e.an) { v.an = {}; for (const k in e.an) v.an[k] = Array.isArray(e.an[k]) ? mirP(e.an[k]) : e.an[k] }
  if (e.brb && e.brb.g) v.brb = {...e.brb, g: mirP(e.brb.g), dir: mirP(e.brb.dir)};
  if (e.use) v.use = {...e.use, limb: mirL(e.use.limb)};
  if (e.act) v.act = {...e.act, w: mirL(e.act.w), p: mirP(e.act.p)};
  if (e.anim) v.anim = {...e.anim, w: mirL(e.anim.w)};
  if (e.wclb) v.wclb = {...e.wclb, e: mirP(e.wclb.e)};
  return v;
}
Rig.prototype.mirUpdate = function (e, dt, G) {
  if (!this.mir) { this.mirSet(1) }
  const out = this.B, oP = this.P, oW = this.W; this.B = this.Bi; this.P = this.Pi; this.W = this.Wi;
  try { this.update(mirPerson(e), dt, (x, z, y) => G(-x, z, y)) } finally {
    this.Bi = this.B; this.Pi = this.P; this.Wi = this.W; this.gnd = G; this.B = out; this.P = oP; this.W = oW;
  }
  if (e.torn !== undefined && this.torn0 !== e.torn) this.torn0 = e.torn;
  mirBones(this.Bi, out); this.P = mirJoints(this.Pi); this.W = this.Wi && this.Wi !== this.Pi ? mirJoints(this.Wi) : this.P;
};
/* the other hand was chosen (or a rig is used for someone else): the body starts afresh, standing where it stands */
Rig.prototype.mirSet = function (on) { this.mir = on; this.first = 1; this.rag = null; this.mix = 0; this.Bi = new Float32Array(this.B.length); this.Pi = {}; this.Wi = null; this.ha = this.gh = null; if (!on) { this.P = {}; this.W = null } };
