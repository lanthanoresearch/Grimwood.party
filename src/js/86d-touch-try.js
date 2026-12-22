/* ===== Try it: the layout you are editing, for real, in a quiet dummy wood (86c-touch-editor) =====
   The same buttons in the same places with the same rules (hold or tap from your settings, sliding onto Stop calls an aim
   off, the thumb stick, the look area), over a small painted wood with a campfire: walk, look round, jump, crouch, aim,
   fire, throw. Nothing hunts you here. A line at the top says what each press did. */
const TRY = {raf: 0};
function edTry(on) {
  const E = $('edit'), s = $('edStage'); cancelAnimationFrame(TRY.raf); ED.tryOn = on ? 1 : 0; E.classList.toggle('try', !!on);
  if (!on) { $('edTry') && $('edTry').remove(); TRY.cv = null; for (const i of ['edBar', 'edMsg']) $(i).hidden = false; edDraw(); if (DEV != 'touch') { const b = $('edBar').querySelectorAll('button'); b[b.length - 2].focus({preventScroll: true}) } return }
  ED.sel = null; ED.grab = 0; ED.V = layView(ED.ori); for (const i of ['edBar', 'edMsg', 'eSel']) $(i).hidden = true; s.textContent = '';
  const V = ED.V, mon = !!ED.mon, T = Object.assign(TRY, {V, mon, x: 0, z: -6, yaw: 0, pitch: -.02, vx: 0, vz: 0, st: 0, h: 1.65, j: 0, vj: 0, run: 0, trun: 0, aim: '', tap: 0, hold: mon ? 'none' : 'gun', kick: 0, sw: 0, down: 0, mx: 0, my: 0, ptr: new Map(), t0: 0, step: 0, say: '', lv: 1, light: 1, fly: null, eye: 0});
  const c = el('canvas'), q = min(1.5, devicePixelRatio || 1) * min(1, ED.k * 1.4); c.width = round(V.W * q); c.height = round(V.H * q); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; T.cv = c; T.q = q; s.append(c);
  const k = el('div', 'edstk play'); k.append(el('i')); T.stk = k; s.append(k); T.B = {};
  for (const id of tBtns(mon, V.pos).concat(mon ? [] : ['gup'])) {
    const b = el('button', id == 'gup' ? 'gup' : 'tb'), r = tbRect(id, V); b.setAttribute('aria-label', edName(id)); if (id == 'gup') b.textContent = 'Get up'; else { b.innerHTML = svg(TBT[id][0]); b.dataset.ic = TBT[id][0] }
    b.style.cssText = `left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px;opacity:${tOp(id, V.pos)}`; b.tabIndex = -1; b._r = r; T.B[id] = b; s.append(b);
  }
  /* the strip on top: what happened, what you hold, back */
  const w = el('div', 'edtry'); w.id = 'edTry'; const m = el('p'); T.msg = m; m.setAttribute('role', 'status');
  const row = el('div', 'row'); row.append(edBtn('sm go', null, 'Back to editing', () => edTry(false)));
  if (mon) row.append(edSeg('In your hands', [['none', '', 'Empty hands'], ['rock', '', 'A rock']], T.hold, v => tryHold(v, row)));
  else row.append(edSeg('In your hands', [['gun', '', 'Gun'], ['stick', '', 'Stick'], ['torch', '', 'Torch']], T.hold, v => tryHold(v, row)), edBtn('sm', null, 'Fall down', () => { T.down = 1; T.aim = ''; trySay('You are on the ground. Get up shows now.') }));
  w.append(row, m); E.append(w); trySay('Nothing hunts you here. Walk, look round, press everything.');
  T.last = performance.now(); tryFrame();
  if (DEV != 'touch') row.firstChild.focus({preventScroll: true});
}
function tryHold(v, row) { TRY.hold = v; TRY.aim = ''; TRY.tap = 0; row.querySelectorAll('.edseg button').forEach(b => b.setAttribute('aria-pressed', b.textContent == {gun: 'Gun', stick: 'Stick', torch: 'Torch', none: 'Empty hands', rock: 'A rock'}[v])) }
function trySay(t) { if (TRY.msg) TRY.msg.textContent = t }

/* what each button does here */
const tryStop = t => { TRY.aim = ''; TRY.tap = 0; trySay(t || 'You stopped aiming. Nothing fired, nothing thrown.') };
function tryPress(id, b) {
  const T = TRY, gun = T.hold == 'gun', own = ACT[id] && ACT[id].job; b._no = 0; b._at = performance.now();
  if (id == 'act' && T.aim && !T.B.noaim) { tryStop(); b._no = 1; return }
  switch (id) {
    case 'use': if (T.tap && T.aim == 'throw') { tryThrow(); b._no = 1 } else if (gun && !T.tap && jobHere('sight', 'touch')) { T.aim = 'gun'; trySay('Aiming. Let go to fire, or slide onto Stop.') } else if (gun) tryFire(); else { T.sw = 1; trySay(T.mon ? 'You strike. Hold it for an overhead smash.' : 'You swing.') } break;
    case 'act': trySay('Pick up, help, climb: whatever is in front of you.'); break;
    case 'jump': case 'gup': if (T.down) { T.down = 0; trySay('You get up.') } else if (!T.j && T.st < 2) { T.vj = T.mon ? 7 : 4.4; trySay(T.mon ? 'You leap. Hold it longer to leap further.' : 'You jump.') } break;
    case 'run': if (T.aim) { tryStop('Run stopped the aim. Now you run.'); if (S.runToggle) T.trun = 1 } else if (S.runToggle) T.trun = !T.trun; T.run = 1; break;
    case 'crouch': T.st = (T.st + 1) % (jobHere('lie', 'touch') ? 3 : 2); trySay(['You stand.', 'You crouch.', 'You lie flat.'][T.st]); break;
    case 'prone': T.st = T.st == 2 ? 0 : 2; trySay(T.st ? 'You lie flat.' : 'You stand.'); break;
    case 'throw': if (T.mon && T.hold == 'none') { T.sw = 1; trySay('You grab.'); break } if (S.aimToggle && T.aim == 'throw') { tryStop(); break } T.aim = 'throw'; T.tap = S.aimToggle ? 1 : 0; trySay(T.tap ? 'Aiming a throw. Use throws it.' : 'Aiming a throw. Let go to throw, or slide onto Stop.'); break;
    case 'aim': if (T.aim) { tryStop(); b._no = 1 } else { T.aim = 'gun'; T.tap = 1; trySay('Aiming. Tap it again, or Run, to stop. Use fires.') } break;
    case 'noaim': tryStop(); break;
    case 'torch': T.lv = (T.lv + 1) % 3; trySay('Torch ' + ['low', 'at your side', 'held high'][T.lv] + '.'); break;
    case 'light': T.light = T.light ? 0 : 1; trySay(T.light ? 'Light on.' : 'Light off.'); break;
    case 'sight': T.eye = T.eye ? 0 : 1; trySay(T.eye ? 'Night sight on.' : 'Night sight off.'); break;
    default: trySay((own ? JOB[own].n : edName(id)) + '.');
  }
}
function tryRelease(id, b) {
  const T = TRY; if (b._cx) { b._cx = 0; tryStop(); (T.B.noaim || T.B.act).classList.remove('cx'); return }
  if (b._no) return;
  if (id == 'use' && T.aim == 'gun' && !T.tap) { T.aim = ''; tryFire() }
  if (id == 'throw' && T.aim == 'throw' && !T.tap) tryThrow();
  if (id == 'aim' && T.aim && performance.now() - b._at > 320) tryStop();
  if (id == 'run') T.run = 0;
}
function tryFire() { TRY.kick = 1; trySay('Bang. (Only here: no rounds used, nobody woken.)') }
function tryThrow() { TRY.aim = ''; TRY.tap = 0; TRY.sw = 1; TRY.fly = {t: 0, x: TRY.x, z: TRY.z, yaw: TRY.yaw, p: TRY.pitch}; trySay('Thrown.') }

/* fingers: a button, the stick, or looking round (as 86-hud-touch does it) */
{
  const E = $('edit');
  const at = e => [(e.clientX - ED.ox) / ED.k, (e.clientY - ED.oy) / ED.k], turn = (T, dx, dy, s) => { T.yaw = wrapA(T.yaw - dx * s * S.sens); T.pitch = clamp(T.pitch - dy * s * S.sens * (S.inv ? -1 : 1), -.7, .6) };
  E.addEventListener('pointerdown', e => {
    if (!ED.tryOn || e.target.closest('#edTry')) return; e.preventDefault(); try { E.setPointerCapture(e.pointerId) } catch (_) {}
    const T = TRY, [x, y] = at(e); let hit = null;
    for (const id in T.B) { const b = T.B[id], r = b._r; if (!b.hidden && (id == 'gup' ? x > r.l && x < r.l + r.w && y > r.t && y < r.t + r.h : hypot(x - r.l - r.w / 2, y - r.t - r.h / 2) < r.w / 2 + 2)) hit = id }
    if (hit) { T.ptr.set(e.pointerId, {id: hit, x, y}); T.B[hit].classList.add('on'); tryPress(hit, T.B[hit]) }
    else if (inMoveZone(x, y, T.V) && ![...T.ptr.values()].some(p => p.s)) { const f = tG('stick', T.V.pos) == 'fixed', r = tbRect('stk', T.V); T.ptr.set(e.pointerId, {s: 1, x: f ? r.l + r.w / 2 : x, y: f ? r.t + r.h / 2 : y}) }
    else T.ptr.set(e.pointerId, {l: 1, x, y});
  });
  E.addEventListener('pointermove', e => {
    const T = TRY, p = ED.tryOn && T.ptr && T.ptr.get(e.pointerId); if (!p) return; const [x, y] = at(e);
    if (p.s) { const R = 52 * (layEnt('stk', T.V)[2] || 1); let a = (x - p.x) / R, b = (y - p.y) / R; const l = hypot(a, b); if (l > 1) { a /= l; b /= l } T.mx = a; T.my = -b; return }
    if (p.id && T.aim && /^(use|throw)$/.test(p.id)) { const q = T.B.noaim || T.B.act, r = q._r, c = hypot(x - r.l - r.w / 2, y - r.t - r.h / 2) < r.w / 2 + 6; T.B[p.id]._cx = c ? 1 : 0; q.classList.toggle('cx', c) }
    if (p.id != 'torch') turn(T, x - p.x, y - p.y, .0056); p.x = x; p.y = y;
  });
  const up = e => { const T = TRY, p = ED.tryOn && T.ptr && T.ptr.get(e.pointerId); if (!p) return; T.ptr.delete(e.pointerId); if (p.s) T.mx = T.my = 0; if (p.id) { T.B[p.id].classList.remove('on'); if (e.type == 'pointercancel' && T.aim) { tryStop(); T.B[p.id]._cx = 0 } else tryRelease(p.id, T.B[p.id]) } };
  E.addEventListener('pointerup', up); E.addEventListener('pointercancel', up);
}

/* the painted wood: trunks on a jittered grid round you, a fire to find your way by */
const TRY_FIRE = [1.5, 4];
function tryFrame() {
  if (!ED.tryOn || !TRY.cv) return; TRY.raf = requestAnimationFrame(tryFrame);
  const T = TRY, V = T.V, now = performance.now(), dt = min(.05, (now - T.last) / 1000); T.last = now; T.t0 += dt;
  /* moving: the same order of speeds as a night, aiming slows you */
  const mv = hypot(T.mx, T.my), run = (T.run || T.trun) && !T.aim && !T.st, sp = T.down ? 0 : (T.st == 2 ? .8 : T.st ? 1.1 : T.aim ? 1.2 : run ? 5 : 2) * (T.mon ? 1.7 : 1); if (mv < .1) T.trun = 0;
  const f = [sin(T.yaw), cos(T.yaw)], r = [-cos(T.yaw), sin(T.yaw)], ax = (f[0] * T.my + r[0] * T.mx) * sp, az = (f[1] * T.my + r[1] * T.mx) * sp;
  T.vx = damp(T.vx, ax, 8, dt); T.vz = damp(T.vz, az, 8, dt); T.x = clamp(T.x + T.vx * dt, -60, 60); T.z = clamp(T.z + T.vz * dt, -60, 60); T.step += hypot(T.vx, T.vz) * dt;
  if (T.vj || T.j > 0) { T.j += T.vj * dt; T.vj -= 13 * dt; if (T.j <= 0) T.j = T.vj = 0 }
  T.h = damp(T.h, T.down ? .3 : T.st == 2 ? .4 : T.st ? 1.05 : T.mon ? 2.6 : 1.65, 8, dt); T.kick = max(0, T.kick - dt * 3.5); T.sw = max(0, T.sw - dt * 2.6); T.up = damp(T.up || 0, T.aim ? 1 : 0, 11, dt); if (T.fly && (T.fly.t += dt) > 1.3) T.fly = null;
  /* the buttons: there only when they would be */
  const B = T.B, hide = (id, h) => { if (B[id] && B[id].hidden != h) B[id].hidden = h };
  hide('aim', T.hold != 'gun'); hide('torch', T.hold != 'torch'); hide('throw', false); hide('noaim', !T.aim); hide('gup', !T.down);
  const stop = !!T.aim && !B.noaim; B.act.classList.toggle('stopb', stop); tbIcon(B.act, stop ? 'stop' : 'grab'); if (B.noaim) B.noaim.classList.add('stopb'); if (B.aim) { const a = T.tap && T.aim == 'gun'; B.aim.classList.toggle('stopb', !!a); tbIcon(B.aim, a ? 'stop' : 'sights') } if (B.crouch) tbIcon(B.crouch, ['stand', 'crouch', 'prone'][T.st]);
  tbIcon(B.use, T.tap && T.aim == 'throw' ? 'throw' : T.hold == 'gun' ? 'gun' : T.mon ? 'claw' : 'hit'); if (T.mon && B.throw) tbIcon(B.throw, T.hold == 'none' ? 'grab' : 'throw'); B.run.classList.toggle('on', !!(T.run || T.trun)); if (B.sight) B.sight.classList.toggle('on', !!T.eye);
  const fx = tG('stick', V.pos) == 'fixed', sq = [...T.ptr.values()].find(p => p.s), sr = tbRect('stk', V); T.stk.hidden = !S.vis || !fx && !sq;
  if (!T.stk.hidden) { const cx = sq ? sq.x : sr.l + sr.w / 2, cy = sq ? sq.y : sr.t + sr.h / 2; T.stk.style.cssText = `left:${cx - sr.w / 2}px;top:${cy - sr.h / 2}px;width:${sr.w}px;height:${sr.h}px;--k:${sr.w / 112};opacity:${tOp('stk', V.pos)}`; T.stk.firstChild.style.transform = `translate(${T.mx * sr.w * .41}px,${-T.my * sr.w * .41}px)` }
  tryPaint(T, V, f, r);
}
function tryPaint(T, V, f, r) {
  const g = T.cv.getContext('2d'), W = V.W, H = V.H; g.setTransform(T.q, 0, 0, T.q, 0, 0);
  const F = max(W, H) * .62 * (1 + .25 * (T.aim == 'gun' ? T.up : 0)), eye = T.h + T.j + .035 * sin(T.step * 3.6) * min(1, hypot(T.vx, T.vz)), hor = H * .5 + Math.tan(T.pitch + T.kick * .04) * F, cold = T.eye;
  const flick = 1 + .07 * sin(T.t0 * 11) + .05 * sin(T.t0 * 23);
  let q = g.createLinearGradient(0, hor - H * .9, 0, hor); q.addColorStop(0, cold ? '#120a08' : '#060a10'); q.addColorStop(1, cold ? '#3a1710' : '#1b2a33'); g.fillStyle = q; g.fillRect(0, 0, W, max(0, hor + 1));
  q = g.createLinearGradient(0, hor, 0, max(H, hor + 60)); q.addColorStop(0, cold ? '#2a110c' : '#151f22'); q.addColorStop(.35, cold ? '#170b08' : '#0d1312'); q.addColorStop(1, '#070a08'); g.fillStyle = q; g.fillRect(0, hor, W, max(0, H - hor));
  /* the moon, low through the trunks */
  { const a = wrapA(2.4 - T.yaw); if (abs(a) < 1) { const x = W / 2 - Math.tan(a) * F, y = hor - F * .42; q = g.createRadialGradient(x, y, 4, x, y, 120); q.addColorStop(0, 'rgba(214,226,232,.75)'); q.addColorStop(.12, 'rgba(180,200,210,.28)'); q.addColorStop(1, 'rgba(150,180,200,0)'); g.fillStyle = q; g.fillRect(x - 120, y - 120, 240, 240) } }
  const see = (x, z, y) => { const dx = x - T.x, dz = z - T.z, d = dx * f[0] + dz * f[1], s = dx * r[0] + dz * r[1]; return d < .35 ? null : [W / 2 + s / d * F, hor + (eye - y) / d * F, d, F / d] };
  /* leaves on the ground, so that walking and turning read */
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const cx = round(T.x / 1.3) + i, cz = round(T.z / 1.3) + j, p = see((cx + hsh(cx, cz, 5)) * 1.3, (cz + hsh(cx, cz, 6)) * 1.3, 0); if (!p || p[2] > 11) continue; const fd = dist2([(cx + .5) * 1.3, 0, (cz + .5) * 1.3], [TRY_FIRE[0], 0, TRY_FIRE[1]]), l = clamp(1 - fd / 9); g.fillStyle = l > .05 ? `rgba(${150 * l + 30 | 0},${80 * l + 34 | 0},${30 * l + 22 | 0},${.75 * (1 - p[2] / 11)})` : `rgba(52,64,56,${.7 * (1 - p[2] / 11)})`; g.beginPath(); g.ellipse(p[0], p[1], .11 * p[3], .035 * p[3], hsh(cx, cz, 7) * 3, 0, TAU); g.fill() }
  /* trunks, far to near, fading into the mist */
  const L = [], N = 7, c0 = round(T.x / 4.2), c1 = round(T.z / 4.2);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const a = c0 + i, b = c1 + j, x = (a + hsh(a, b, 1) * .8) * 4.2, z = (b + hsh(a, b, 2) * .8) * 4.2; if (hypot(x - TRY_FIRE[0], z - TRY_FIRE[1]) < 3.2 || hypot(x, z + 6) < 1.6 || abs(x - .4) < 1.7 && z > -7 && z < 5) continue; const p = see(x, z, 0); if (p && p[2] < 30) L.push([p, x, z, .16 + hsh(a, b, 3) * .2, hsh(a, b, 4) - .5]) }
  const fp = see(TRY_FIRE[0], TRY_FIRE[1], .3); if (fp) L.push([fp, 0]);
  L.sort((a, b) => b[0][2] - a[0][2]);
  for (const [p, x, z, w, lean] of L) {
    if (!x && !z) {/* the fire */
      const R = p[3] * 2.6 * flick, y = p[1]; g.globalCompositeOperation = 'lighter'; q = g.createRadialGradient(p[0], y, 1, p[0], y, R); q.addColorStop(0, 'rgba(255,170,80,.6)'); q.addColorStop(.3, 'rgba(232,105,43,.24)'); q.addColorStop(1, 'rgba(232,105,43,0)'); g.fillStyle = q; g.fillRect(p[0] - R, y - R, R * 2, R * 2); g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 5; i++) { const h = p[3] * (.34 + .2 * sin(T.t0 * (7 + i) + i * 2)), o = (i - 2) * .1 * p[3]; g.fillStyle = ['#e8692b', '#f59a3c', '#ffd27a', '#f59a3c', '#e8692b'][i]; g.beginPath(); g.moveTo(p[0] + o - .08 * p[3], y + .3 * p[3]); g.quadraticCurveTo(p[0] + o - .06 * p[3], y, p[0] + o, y + .2 * p[3] - h); g.quadraticCurveTo(p[0] + o + .06 * p[3], y, p[0] + o + .08 * p[3], y + .3 * p[3]); g.fill() }
      g.strokeStyle = '#241812'; g.lineWidth = .08 * p[3]; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0] - .38 * p[3], y + .32 * p[3]); g.lineTo(p[0] + .34 * p[3], y + .22 * p[3]); g.moveTo(p[0] - .32 * p[3], y + .2 * p[3]); g.lineTo(p[0] + .38 * p[3], y + .34 * p[3]); g.stroke(); continue }
    const m = clamp(p[2] / 28), W2 = w * p[3], top = hor - (11 - eye) * p[3], lit = clamp(1 - hypot(x - TRY_FIRE[0], z - TRY_FIRE[1]) / 9) * flick, own = (T.light && !T.mon && T.hold == 'torch' ? 1 : 0) * clamp(1 - p[2] / (7 + T.lv * 2)), k = clamp(lit * .8 + own * .8);
    const col = (b, c) => `rgb(${lerp(lerp(b, 27, m), 168, k * c) | 0},${lerp(lerp(b + 2, cold ? 20 : 40, m), 92, k * c) | 0},${lerp(lerp(b, cold ? 14 : 48, m), 44, k * c) | 0})`;
    const fs = (TRY_FIRE[0] - x) * r[0] + (TRY_FIRE[1] - z) * r[1] > 0; q = g.createLinearGradient(p[0] - W2, 0, p[0] + W2, 0); q.addColorStop(0, col(7, fs ? .15 : 1)); q.addColorStop(.5, col(14, .6)); q.addColorStop(1, col(6, fs ? 1 : .15)); g.fillStyle = q;
    const lx = lean * p[3] * .8; g.beginPath(); g.moveTo(p[0] - W2 * 1.35, p[1]); g.quadraticCurveTo(p[0] - W2 * .9, p[1] - W2, p[0] - W2 * .85, p[1] - 2 * W2); g.lineTo(p[0] + lx - W2 * .5, top); g.lineTo(p[0] + lx + W2 * .5, top); g.lineTo(p[0] + W2 * .85, p[1] - 2 * W2); g.quadraticCurveTo(p[0] + W2 * .9, p[1] - W2, p[0] + W2 * 1.35, p[1]); g.fill();
    /* branches higher up */
    g.fillStyle = `rgba(${lerp(5, 20, m) | 0},${lerp(8, 31, m) | 0},${lerp(7, 36, m) | 0},.92)`; for (let i = 0; i < 4; i++) { const y = lerp(p[1], top, .42 + i * .15), bw = p[3] * (2.1 - i * .32), cx = p[0] + lx * (.42 + i * .15); g.beginPath(); g.moveTo(cx - bw, y + bw * .3); g.quadraticCurveTo(cx - bw * .3, y - bw * .1, cx, y - bw * .75); g.quadraticCurveTo(cx + bw * .3, y - bw * .1, cx + bw, y + bw * .3); g.quadraticCurveTo(cx, y + bw * .05, cx - bw, y + bw * .3); g.fill() }
  }
  /* what you threw */
  if (T.fly) { const a = T.fly, d = 1 + a.t * 13, y = 1.5 + Math.tan(a.p) * d + a.t * 2 - 5 * a.t * a.t, p = see(a.x + sin(a.yaw) * d, a.z + cos(a.yaw) * d, max(.05, y)); if (p) { g.fillStyle = '#6b6457'; g.beginPath(); g.arc(p[0], p[1], max(1.5, .1 * p[3]), 0, TAU); g.fill() } }
  /* what you hold, low at the side, up in the middle when you aim */
  const u = T.up, sx = W * lerp(.66, .515, u), sy = H * lerp(1, .8, u) + (T.st == 2 ? -H * .03 : 0) + T.kick * 14, z = min(W, H) / 390, sw = sin(PI * T.sw); g.save(); g.translate(sx, sy); g.scale(z, z); g.rotate(-.5 * (1 - u) - sw * .9); g.lineJoin = 'round';
  if (T.hold == 'gun') { q = g.createLinearGradient(-14, 0, 14, 0); q.addColorStop(0, '#15171a'); q.addColorStop(.45, '#4a4e52'); q.addColorStop(1, '#121315'); g.fillStyle = q; g.fillRect(-9, -52, 18, 90); g.fillStyle = '#0b0c0d'; g.fillRect(-12, -30, 24, 34); g.fillStyle = '#3b2415'; g.beginPath(); g.moveTo(-13, 4); g.lineTo(13, 4); g.lineTo(18, 74); g.lineTo(-18, 74); g.fill(); g.fillStyle = '#d9d2c2'; g.fillRect(-1.5, -57, 3, 7);
    if (T.kick > .55) { g.globalCompositeOperation = 'lighter'; q = g.createRadialGradient(0, -62, 2, 0, -62, 70); q.addColorStop(0, 'rgba(255,240,190,.95)'); q.addColorStop(.3, 'rgba(255,160,60,.5)'); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(-70, -132, 140, 140); g.globalCompositeOperation = 'source-over' } }
  else if (T.hold == 'stick' || T.hold == 'torch') { q = g.createLinearGradient(-9, 0, 9, 0); q.addColorStop(0, '#2a1a10'); q.addColorStop(.5, '#6a4a2e'); q.addColorStop(1, '#22140c'); g.fillStyle = q; const up = T.hold == 'torch' ? T.lv * 26 : 0; g.fillRect(-7, -96 - up, 14, 190 + up);
    if (T.hold == 'torch' && T.light) { g.globalCompositeOperation = 'lighter'; q = g.createRadialGradient(0, -108 - up, 2, 0, -108 - up, 80 * flick); q.addColorStop(0, 'rgba(255,225,150,.95)'); q.addColorStop(.25, 'rgba(245,140,50,.55)'); q.addColorStop(1, 'rgba(232,105,43,0)'); g.fillStyle = q; g.fillRect(-90, -200 - up, 180, 180); g.globalCompositeOperation = 'source-over' } }
  else if (T.hold == 'rock') { g.fillStyle = '#4c4a45'; g.beginPath(); g.ellipse(0, -20, 34, 28, .3, 0, TAU); g.fill() }
  if (T.mon && T.sw) { g.strokeStyle = 'rgba(236,229,214,.5)'; g.lineWidth = 4; for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(-160 + i * 26, -260); g.quadraticCurveTo(-60 + i * 26, -160, -90 + i * 26, -20); g.stroke() } }
  g.restore();
  q = g.createRadialGradient(W / 2, H / 2, min(W, H) * .35, W / 2, H / 2, max(W, H) * .72); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.62)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  /* the aim dot, as in a night */
  g.fillStyle = T.aim ? '#e8692b' : '#ece5d6'; g.beginPath(); g.arc(W / 2, H / 2, 3, 0, TAU); g.fill();
}
