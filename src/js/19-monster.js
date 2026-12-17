/* ===== The monster: drawing =====
   Sculpt (monsterBody/monsterHead) is in 10-characters.js. Here: breathing, fur shells that sway with
   motion and wind, eyes that glow red while it sees in the dark (e.eye eases to 1 while e.pow > 0),
   a dim natural eyeshine otherwise, and small life: twitches. */
function monsterExtras() {}

/* per-monster motion state: the fur lags behind the body like the hair does */
function monSway(e) {
  const s = hairSway(e);
  return [s[0] * 1.6, s[1] * 1.2, s[2] * 1.6, s[3]];
}
function drawMonster(e, P, main, d) {
  const t = performance.now() / 1000, sd = (e.seed || e.id || 0) * 1.7;
  const run = clamp(len([e.vel ? e.vel[0] : 0, 0, e.vel ? e.vel[2] : 0]) / 6, 0, 1);
  /* breathing: slow and deep at rest, fast and shallow when it has been running */
  const rate = lerp(.28, 1.1, run), br = .5 + .5 * sin(t * TAU * rate + sd);
  const eye = clamp(max(e.eye || 0, e.pow > 0 ? .6 : 0), 0, 1);
  if (main) setU(P, {uPal: PALM[e.skin || 0], uBlood: e.gore || 0, uEye: eye});
  setU(P, {uKind: 2, uBlink: 0, uBreath: [br * (1 - .5 * run), run, sin(t * 7.3 + sd) * pow(max(0, sin(t * .9 + sd)), 12), 0], uSway: monSway(e)});
  const part = m => { gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0); ST.dc++; ST.tri += m.n / 3 };
  const head = !e.noHead && !(main && e === CAMV.hide);
  if (main && d < 14 && MS.monD) { part(MS.monD); if (head) part(MS.monHD) } else { part(MS.mon); if (head) part(MS.monH) }
  if (main) {
    const n = d < 9 ? (Q === QUAL.high ? 16 : Q === QUAL.med ? 10 : 6) : d < 24 ? 6 : d < 50 ? 3 : 0;
    for (let i = 1; i <= n; i++) { setU(P, {uSh: i / n}); part(MS.mon); if (head) part(MS.monH) }
    setU(P, {uSh: 0});
  }
}
