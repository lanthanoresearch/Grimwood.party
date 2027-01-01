/* ===== The moon goes over (owner message 462) =====
   In a timed night the moon crosses the sky as a real one does from nine in the evening to half past five: up in the
   east southeast, highest in the south halfway through, down toward the west southwest when the sun comes up. Where it stands
   depends only on the time of the night, so everybody sees the same. A night without an end goes by the phone's clock:
   ever slower, and it never gets to morning. Out of a night it stands where it always stood.

   Two moons are kept. `env.moonV` is where it is seen, smooth. `env.moonD` is where its light and every shadow come from:
   it follows in small steps, because the baked shadows (32-bake) are drawn for one place of the moon. The next set is
   baked a tile at a time in a second cache while the first is used; when it is whole the two change places. A step is a
   third of a degree or so, less than a shadow's own soft edge. */
const MOON = {lo: .6, hi: 1.0, a0: .38, a1: 2.62, step: .005, every: 5, d: [0, 0, 0], k: 0};
env.moonV = [...env.moonD];
const MOON0 = [...env.moonD];

/* how much of the night is over, 0..1 */
const nightGone = () => G.inf ? .9 - .9 * exp(-(G.t || 0) / 1500) : G.len ? clamp((G.t || 0) / G.len) : 0;
function moonAt(q) {
  const a = lerp(MOON.a0, MOON.a1, q), h = MOON.lo + (MOON.hi - MOON.lo) * 4 * q * (1 - q);
  return [cos(a) * cos(h), sin(h), sin(a) * cos(h)];
}
/* where it should be now */
function moonNow() {
  const p = G.phase; if (p == 'cut') return moonAt(0);
  return p == 'play' || p == 'over' || p == 'rise' ? moonAt(nightGone()) : MOON0;
}
const moonOff = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function moonSet(d) { for (let i = 0; i < 3; i++) env.moonD[i] = d[i] }

/* the other cache: made the first time the moon moves, as big as the first */
function moonCache() {
  if (SB.b && SB.b.size == SB.size) return SB.b;
  if (SB.b) { gl.deleteTexture(SB.b.tex); gl.deleteFramebuffer(SB.b.fb) }
  const tex = tex2(SB.size, SB.size, gl.DEPTH_COMPONENT24, {cmp: 1}), fb = fbo([], tex);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return SB.b = {size: SB.size, tex, fb, slot: new Float32Array(SB.N * SB.N * 2).fill(-1e5), dirty: new Set(), k: [0, 0], d: null};
}
/* the two change places */
function moonSwap(b) { for (const k of ['tex', 'fb', 'slot', 'dirty', 'k']) { const v = SB[k]; SB[k] = b[k]; b[k] = v } }

/* once a frame, before anything asks where the light comes from */
function moonTick(cam) {
  const n = moonNow(), V = env.moonV; for (let i = 0; i < 3; i++) V[i] = n[i];
  const off = moonOff(n, env.moonD); MOON.off = off;
  if (!SB.tex || !SB.slot) { if (off > 1e-4) moonSet(n); return }
  /* far off (a night begins, you come in halfway, the menu again): there at once, all shadows anew */
  if (off > .09) { moonSet(n); if (SB.b) SB.b.d = null; sbReset(); return }
  const b = SB.b; if (!b || !b.d) {
    if (off < MOON.step) return;
    /* aim where it will be when the set is whole */
    const B = moonCache(); B.d = [...n]; B.k = [n[0] / n[1], n[2] / n[1]]; B.slot.fill(-1e5); B.dirty.clear(); return;
  }
  if (b.size != SB.size) { b.d = null; return }
  if (++MOON.k % (off > .03 ? 1 : off > .015 ? 2 : MOON.every)) return;
  moonSwap(b); let left = 1; try { left = bakeTick(cam) } finally { if (left) moonSwap(b) }
  if (!left) { moonSet(b.d); b.d = null }
}
