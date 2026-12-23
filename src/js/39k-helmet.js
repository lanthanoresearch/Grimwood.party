/* ===== The helmet: an old steel one (docs/work/gear-rules.md) =====
   A pressed steel shell, higher over the brow than over the neck so a mask or goggles have room under it, with a lip
   that flares out all round, a rolled edge, a dark lining, and a few dents. Its paint (texture layer 35 in 30-render) is worn
   to bare steel along the edge and on the dents. Lengths are metres from the shell's middle, which sits at HELM.at from
   the head joint (39f headProps); scripts/test-worn-pairs.mjs measures the same numbers against heads, hair and masks. */
const HELM = {at: [0, .142, -.016], r: [.104, .1135, .1243], lip: [[.0025, -.002], [.0065, -.0042], [.0115, -.0055]]};
/* how high the shell ends at angle a (0 in front) */
const helmRim = a => { const c = cos(a); return -.013 + (c > 0 ? .0185 * c ** 1.4 : -.013 * (-c) ** 1.4) };
/* the edge of the lip at angle a: [how far out sideways, how high], for whoever has to stay clear of it */
function helmLip(a, j = 2) {
  const y = helmRim(a), e = asin(clamp(y / HELM.r[1], -1, 1)), l = HELM.lip[j], out = l[0] * (cos(a) > 0 ? 1 + .45 * cos(a) ** 2 : 1);
  return [sin(a) * (HELM.r[0] * cos(e) + out), y + l[1], cos(a) * (HELM.r[2] * cos(e) + out)];
}
const HELM_DENTS = [[.62, .5, .3, .0032], [-.75, .55, .1, .0024], [.1, .8, -.55, .0028], [-.35, .3, -.85, .003]];
function helmMesh() {
  const m = new Mesh(), N = 48, K = 14, G = [];
  /* rows from the crown down: the shell, the lip, the rolled edge */
  const shell = (a, t, s = 1) => {
    const e = lerp(PI / 2, asin(clamp(helmRim(a) / HELM.r[1], -1, 1)), t), n = [sin(a) * cos(e), sin(e), cos(a) * cos(e)];
    let d = 0; for (const [x, y, z, h] of HELM_DENTS) { const q = 1 - (x * n[0] + y * n[1] + z * n[2]) / hypot(x, y, z); d += h * Math.exp(-q * 90) }
    return [0, 1, 2].map(i => n[i] * (HELM.r[i] * s - d));
  };
  const row = f => { const r = []; for (let i = 0; i <= N; i++) r.push(f((i % N) / N * TAU)); G.push(r) };
  for (let k = 0; k <= K; k++) row(a => shell(a, (k / K) ** .85));
  for (let j = 0; j < HELM.lip.length; j++) row(a => helmLip(a, j));
  for (let k = 1; k < 5; k++) row(a => { const p = helmLip(a), q = k / 4 * PI * 1.15; return add(p, [sin(a) * .0017 * sin(q), -.0017 * (1 - cos(q)), cos(a) * .0017 * sin(q)]) });
  const skin = (G, layer, flip) => {
    const b = m.n, R = G.length;
    for (let k = 0; k < R; k++) for (let i = 0; i <= N; i++) {
      const u = sub(G[min(R - 1, k + 1)][i], G[max(0, k - 1)][i]), v = sub(G[max(k, 1)][(i + 1) % N], G[max(k, 1)][(i + N - 1) % N]);
      let n = norm(cross(u, v)); if (k == 0) n = [0, flip ? -1 : 1, 0];
      if (k && flip) n = mul(n, -1);
      m.vt(G[k][i], n, i / N * 3, k / R * .8, 1, 0, layer);
    }
    for (let k = 0; k < R - 1; k++) for (let i = 0; i < N; i++) { const q = b + k * (N + 1) + i; flip ? m.i.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1) : m.i.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2) }
  };
  skin(G, 35, false);
  /* the inside: a dark lining a little under the steel */
  G.length = 0; for (let k = 0; k <= 7; k++) row(a => shell(a, k / 7, .972)); row(a => sub(helmLip(a), [0, .0016, 0])); skin(G, 24, true);
  /* a rivet on each side holds the lining and the strap */
  for (const s of [-1, 1]) for (const z of [-.02, .022]) { const a = atan2(s * .1, z), p = shell(a, .84), n = norm([p[0], p[1] * .8, p[2]]); lathe(m, p, [[0, .0042], [.0012, .0036], [.0019, .002], [.0021, .0002]], 10, 22, rotYXZ(atan2(n[0], n[2]), -asin(n[1]), 0)) }
  return m;
}
