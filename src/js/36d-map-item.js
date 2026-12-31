/* ===== A map of the area, to carry (owner messages 214, 216, 223) =====
   A folded sheet of paper: found in cabins, cars, camps and farmhouses, or what you set out with. It weighs next to
   nothing: you run with it nearly as fast as with empty hands. Attack (the Use button) unfolds it: both hands bring it
   up in front of the eyes, one if the other has a light in it, and it fills most of the view, a real sheet in the
   woods, lit by whatever light there is. You can walk slowly behind it and look round it (up, over its edge). The same button, or starting to run, puts it
   down again. It is the very sheet the end of a night is jotted on (36c inkSheetGen): the land, and what stays in its place this
   night marked on it (36e: tasks, ways out, fires, the start); never you, the others, the creature or the dead. Where you are is for you to find out from what stands round you.
   Everyone sees the sheet in your hands. `open` on the item is all there is to it: it travels with the item (itWire). */
const mapHeld = e => !!(e && !e.mon && e.tool && e.tool.k == 'map'), mapUp = e => mapHeld(e) && !!e.tool.open && e.state == 'ok' && !e.prone;
const MAP_V = {x0: -INK_SHEET, z0: -INK_SHEET, w: 2 * INK_SHEET, h: 2 * INK_SHEET};   // the whole sheet
const MAP_WALK = 1.35, MAP_D = .4;                       // how fast you walk behind it; how far from your eyes it is held

/* ---------- using it (the host's, for everybody) ---------- */
function mapUse(e) {
  if (e.ai) { dropItem(e, 'tool'); return }   // (AI people carry one like anything else and never look at it; to fight they let go of it)
  if (e.state != 'ok' || e.prone) return;
  e.tool.open = e.tool.open ? 0 : 1; e.mapRun = 1; e.cd = .3; emit('snd', {n: 'paper', p: e.pos, id: e.id});
}
function mapStep(e, I) {
  if (!mapHeld(e) || !e.tool.open) return;
  if (!I.run) e.mapRun = 0;   // (unfolded in the middle of a run: you slow down; run pressed anew puts it away)
  if (e.state != 'ok' || I.stance == 2 || I.run && !e.mapRun && hypot(I.mx, I.mz) > .1 || I.jump || e.act || e.use || e.wsw || (e.stum || 0) > .3 || e.fl > .5 || phUpOn(e)/* (one hand is needed for the phone) */) { e.tool.open = 0; emit('snd', {n: 'paper', p: e.pos, id: e.id}); return }
  I.run = 0;
}

/* ---------- where the sheet is ---------- */
/* in front of your own eyes: c its middle, R right, U up, N towards you, s how wide. k: 0 down, 1 up. It goes down with the
   eyes but not up: looking up, you look over it */
function mapFrame(eye, yaw, pitch, k) {
  const p = clamp(pitch, -.95, .02), F = [sin(yaw) * cos(p), sin(p), cos(yaw) * cos(p)], R = [-cos(yaw), 0, sin(yaw)], U = cross(R, F), hx = CAMV.hx || .74, hy = CAMV.hy || .74, s = 2 * MAP_D * min(hx * .97, hy * .93);
  const t = (1 - k) * 1.1, N = norm(add(mul(F, -cos(t)), mul(U, sin(t))));
  return {c: madd(madd(eye, F, MAP_D), U, -(1 - k) * (hy * MAP_D + s * .55)), R, U: cross(N, R), N, s};
}
/* on somebody else: before the chest, turned up to the face */
function mapChest(che, hea, fw, q) { const c = add(che, [fw[0] * .36 * q, .13 * q, fw[2] * .36 * q]), N = norm(sub(add(hea, [0, .06 * q, 0]), c)), R = norm(cross([0, 1, 0], N)); return {c, R, U: cross(N, R), N, s: .46 * q} }
/* the hands, from 11-rig (in the rig's own scale): each at its own edge of the sheet. Returns where hand i goes, or null */
Rig.prototype.mapHand = function (e, i, P, fw) {
  const k = this.mpK || 0; if (k < .01) return null; const h = (e.hold || [])[i], lamp = h && h.r == 'light' && e.lt && e.lt.k == 'flash'; if (h && h.r != 'tool' && !lamp) return null;
  const q = smooth(0, 1, k), z = this.k || 1, own = e.fpv && CAMV.eo, f = own ? mapFrame(add(mul(e.pos, z), CAMV.eo), IN.yaw, IN.pitch, q) : mapChest(P.che, P.hea, fw, 1), m = own ? 1 / z : 1, sg = i ? 1 : -1;
  if (lamp) { /* a flashlight is held beside the sheet and turned on it */ const t = madd(madd(madd(f.c, f.R, sg * f.s * .74), f.U, -f.s * .62), f.N, .12); return {q, lamp, t: mul(t, m), grip: norm(sub(madd(f.c, f.R, sg * f.s * .1), t)), R: mul(f.R, sg)} }
  return {q, t: madd(madd(mul(f.c, m), f.R, sg * (f.s * .5 + (own ? .012 : .0)) * m), f.U, -f.s * .27 * m), grip: f.U, R: mul(f.R, sg)};
};
/* the light of a flashlight turned on the open sheet: a soft patch on the paper instead of a beam into the woods (null: the beam as
   ever). Everyone sees the paper lit; what is out in the dark is not lit meanwhile */
function mapLamp(e, b) {
  if (!mapUp(e) || !e.rig || !((e.rig.mpK || 0) > .5) || !e.lp || !e.ld) return null; const n = e.fpv ? 1 : 1.3;
  return {p: madd(e.lp, e.ld, .08), c: [1.1 * b * n, 1.04 * b * n, .88 * b * n], r: 5, own: e};
}
/* the sheet itself, for heldProps (85): true if it is open (then nothing folded is drawn in the hand) */
function mapSheet(e, P, props) {
  const k = e.rig.mpK || 0; if (k < .12) return false; const q = smooth(0, 1, k), f = e.fpv && CAMV.pos ? mapFrame(CAMV.pos, IN.yaw, IN.pitch, q) : mapChest(P.che, P.hea, norm([P.fw[0], 0, P.fw[2]]), e.rig.k || 1);
  props.push({m: 'mapO', p: f.c, q: m3q([...f.R, ...f.U, ...f.N]), s: [f.s * lerp(.26, 1, smooth(.1, .8, k)), f.s, f.s], ts: 1}); return true;
}
/* from your own shoulder to your own eyes and back, whichever way you play: the view glides, it does not jump */
const MAPV = {fp: 0, k: 0, off: [0, 0, 0], last: null};
const fpNow = e => !!S.fp || mapUp(e) && e === G.me;
function mapEase(e, cam, dt) {
  const fp = !S.fp && mapUp(e) ? 1 : 0; if (fp != MAPV.fp) { const o = MAPV.last && sub(MAPV.last, cam); MAPV.fp = fp; if (o && len(o) < 5) { MAPV.off = o; MAPV.k = 1 } }
  if (MAPV.k > 0) { MAPV.k = max(0, MAPV.k - dt / .3); cam = madd(cam, MAPV.off, smooth(0, 1, MAPV.k)); if (fp ? MAPV.k < .5 : MAPV.k > .5) CAMV.hide = e }
  MAPV.last = [...cam]; return cam;
}

/* ---------- the paper ---------- */
/* the drawing as a texture: made once for these woods, a couple of milliseconds a frame, from the moment you have a map (or
   somebody near you holds one up). Until then the sheet is bare paper */
/* jotted in a corner by whoever carries it: what this night is about, in a few words. That is where a person reads it: there is
   nothing about it on the screen (owner message 238). Never where anything is */
const MAP_NOTE = {classic: ['STAY ALIVE', 'OUTLAST IT'], night: ['LAST UNTIL', 'MORNING'], hunt: ['FIND IT', 'KILL IT'], reach: ['GET TO THE', 'FLARES'], obj: ['FIND PARTS', 'GET OUT'], roam: ['HELP OUT', 'STAY ALIVE']};
const mapNote = () => { const S = G.mp && G.mp.S[0]; return S && S.k == 'jobs' ? ['CASES TO', 'DROP ZONE'] : MAP_NOTE[modeId()] || [] };
/* cv: the land on its paper; top: the same with tonight's places on it, which goes to the graphics card (n: how often); wc: whose woods it is, mk: what is marked */
const mapKey = () => G.worldCode + '|' + modeId() + (S.units == 'met' ? 'm' : '');
const MAPT = {tex: null, wc: null, it: null, cv: null, top: null, blank: null, mk: '', at: 0, n: 0, wu: 0, t: null};
/* wet paper (owner): out in rain or snow an open map soaks and its ink runs; inside or by a fire it dries again */
function mapWetAt(e, dt) {
  const t = e.tool; if (!t || t.k != 'map') return; let w = t.wet || 0; const S = shelterAt(e), wx = wxAt(), rain = (wx.r || 0) + .55 * (wx.sn || 0), fire = heatAt(e) > .3;
  if (S == 2) w = max(0, w - dt * (fire ? .2 : .015));
  else { const exp = rain * (S == 1 ? .45 : 1); if (exp > .05) w = min(1, w + dt * (.03 + .15 * exp) * (mapUp(e) ? 1 : .12)); else w = max(0, w - dt * (fire ? .12 : .004)) }
  t.wet = w;
}
const mapWetLevel = me => { let w = me && me.tool && me.tool.k == 'map' ? me.tool.wet || 0 : 0; if (me) for (const e of G.ents) if (e !== me && !e.mon && mapUp(e) && e.tool && e.tool.k == 'map') w = max(w, e.tool.wet || 0); return w };
/* the ink runs when the sheet is wet: soft copies dragged down and sideways, and grey damp paper */
function mapSmear(T, w) {
  if (!(w > .02)) return; const n = T.width, c = T.getContext('2d'), a = clamp(w), S = document.createElement('canvas'); S.width = S.height = n; const sc = S.getContext('2d'); try { sc.filter = 'blur(' + (.7 + 2.6 * a).toFixed(1) + 'px)' } catch (e) {}
  sc.drawImage(T, 0, 0);
  /* a little ink runs below the wettest lines, but the drawing stays clear */
  c.save(); c.globalAlpha = .05 + .10 * a; c.drawImage(S, 1 + 3 * a, 2 + 5 * a); c.globalAlpha = .03 + .06 * a; c.drawImage(S, -(1 + 2 * a), 1 + 3 * a); c.restore();
  /* damp patches (not one flat grey wash): smeared spots where rain hit the sheet, a darker edge where water dried */
  c.save(); c.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 7; i++) { const x = hsh(i, 11, 4) * n, y = hsh(i, 17, 9) * n, r = (.12 + .15 * hsh(i, 23, 2)) * n, g = c.createRadialGradient(x, y, r * .15, x, y, r); g.addColorStop(0, 'rgba(205,193,168,' + (.16 + .26 * a * hsh(i, 29, 3)).toFixed(2) + ')'); g.addColorStop(.7, 'rgba(214,203,180,' + (.09 + .14 * a).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * (1 + .4 * hsh(i, 31, 5)), r, hsh(i, 37, 1) * PI, 0, TAU); c.fill() }
  c.restore();
  /* water blurs a few patches only: keeps the ink and the X marks readable at any wetness */
  c.save(); c.beginPath(); for (let i = 0; i < 5; i++) { const x = hsh(i, 41, 6) * n, y = hsh(i, 43, 8) * n, r = (.10 + .12 * hsh(i, 47, 4)) * n; c.moveTo(x + r, y); c.ellipse(x, y, r * 1.35, r, hsh(i, 53, 7) * PI, 0, TAU) } c.clip(); c.globalAlpha = .16 + .34 * a; c.drawImage(S, 0, 0); c.restore();
}
function mapTex() {
  if (MAPT.tex && MAPT.wc == mapKey()) return MAPT.tex;
  if (!MAPT.blank) { MAPT.blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, MAPT.blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([222, 208, 178, 255])) }
  return MAPT.blank;
}
function mapUpload() {
  const t = MAPT.tex || (MAPT.tex = gl.createTexture()), n = MAPT.cv.width; let T = MAPT.top; if (!T || T.width != n) { T = MAPT.top = document.createElement('canvas'); T.width = T.height = n }
  const c = T.getContext('2d'); c.globalAlpha = 1; c.drawImage(MAPT.cv, 0, 0); mapJot(c, nightPlaces(G.me));
  const wet = mapWetLevel(G.me); mapSmear(T, wet); MAPT.wu = wet;
  gl.activeTexture(gl.TEXTURE0 + 14); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, T);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); MAPT.wc = MAPT.for; MAPT.mk = mapMarks(); MAPT.n++;
}
const mapMarks = () => nightPlaces(G.me).map(q => q.k + q.w + round(q.p[0]) + ',' + round(q.p[2]) + (q.done ? 'x' : '')).join();
/* by hand on the sheet: tonight's places, and in the corner what the night is about. Bigger than the land's own signs, so that it can be
   read off a sheet no wider than a phone */
function mapJot(c, L) {
  const n = c.canvas.width, css = min(innerWidth * .97, innerHeight * .93), u = clamp(n / css, n / 760, n / 330), v = MAPT.u, N = mapNote(), h = clamp(8 * u, .018 * n, .0225 * n), R_ = gridRim(n, v), m = R_[2][2] + h * .2, w = max(0, ...N.map(l => inkWide(l, h)));
  const O = mapPlaces(c, MAP_V, u, L, [[0, 0, m + w + 4 * u, m + N.length * h * 1.45], [n - R_[2][2] - 46 * v, 0, 46 * v + R_[2][2], R_[2][2] + 66 * v], [0, n - R_[2][2] - 34 * v, .125 * n + 34 * v + R_[2][2], R_[2][2] + 34 * v], ...R_]);
  c.fillStyle = INK; inkFill(c, () => N.forEach((l, i) => inkWrite(c, l, m, m + i * h * 1.45, h, h * .14, 31 + i))); return O;
}
/* the sheet on its paper, in slices */
function* mapDraw() {
  const css = min(innerWidth * .97, innerHeight * .93), n = Q === QUAL.high ? 2048 : css * (devicePixelRatio || 1) > 900 && Q !== QUAL.low ? 1536 : 1024, u = clamp(n / css * 1.12, n / 760, n / 430), C = MAPT.cv = document.createElement('canvas'); C.width = C.height = n;   // (u: a line as thick on a small phone as on a big screen)
  const I = document.createElement('canvas'), rd = {willReadFrequently: true}, c = C.getContext('2d', rd); I.width = I.height = n; const w = ceil(n / 2), it = inkPaperGen(w, w); let r; do { r = it.next(); yield } while (!r.done); c.imageSmoothingEnabled = true; c.drawImage(r.value, 0, 0, n, n);
  /* (a canvas only notes down what is drawn on it and does it all when it is looked at, which would be one long stop at the end: so it is looked at now and then) */
  const i = I.getContext('2d', rd); let k = 0; for (const _ of inkSheetGen(i, MAP_V, u)) { if (++k % 12 == 0) i.getImageData(0, 0, 1, 1); yield } i.getImageData(0, 0, 1, 1); yield; c.drawImage(I, 0, 0); I.width = I.height = 1; MAPT.u = u;
}
function mapTick() {
  /* behind your own open map you see no names, and nothing to pick up is offered over the drawing (main.css) */
  const up_ = !!G.me && G.phase == 'play' && mapUp(G.me) && (G.me.rig && G.me.rig.mpK || 0) > .5, B_ = document.body.classList; if (MAPT.cls !== up_) { MAPT.cls = up_; B_.toggle('mapup', up_) }
  if (MAPT.wc !== null && MAPT.wc != mapKey() && !MAPT.it) { gl.deleteTexture(MAPT.tex); MAPT.tex = MAPT.cv = MAPT.top = MAPT.wc = null }
  if (MAPT.it && MAPT.for != mapKey()) { MAPT.it = MAPT.cv = null }
  const me = G.me; if (!me || G.phase != 'play' && G.phase != 'cut') return;
  if (G.phase == 'play') { const dt = MAPT.t == null ? 0 : clamp(T0 - MAPT.t, 0, .1); MAPT.t = T0; if (dt > 0) for (const e of G.ents) if (!e.mon && e.tool && e.tool.k == 'map') mapWetAt(e, dt) }
  const need = mapHeld(me) || G.ents.some(e => mapUp(e) && dist(e.pos, me.pos) < 25);
  if (MAPT.wc == mapKey()) { /* something was finished, or a new task or a wet sheet: marked at once if the sheet is in sight */ if (need && MAPT.cv) { const w = mapWetLevel(me); if (abs(w - (MAPT.wu || 0)) > .04) { MAPT.at = T0; mapUpload() } else if (!(abs(T0 - MAPT.at) < .4) && MAPT.mk != mapMarks()) { MAPT.at = T0; mapUpload() } } return }
  if (!MAPT.it) { if (!need) return; MAPT.it = mapDraw(); MAPT.for = mapKey() }
  const t = performance.now(), ms = mapUp(me) ? 5 : 2; let end = false; do end = MAPT.it.next().done; while (!end && performance.now() - t < ms);
  if (end) { MAPT.it = null; mapUpload() }
}

/* ---------- how it looks ---------- */
/* folded: a flat packet of paper, its layers showing at the edges; open (mapO, a metre wide): four by four fields between
   the folds, never quite flat, clean paper behind. Material 51 (30-render): the front takes the drawing */
function mapMeshes() {
  const f = new Mesh(), H = [.052, .011, .092], face = (o, a, b, n, uv, back) => { const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => f.vt(add(o, add(mul(a, x), mul(b, y))), n, uv[0] + (x + 1) / 2 * uv[2], uv[1] + (1 - y) / 2 * uv[3], 1, 0, 51, back)); f.i.push(v[0], v[1], v[2], v[0], v[2], v[3]) };
  for (let i = 0; i < 4; i++) { const y = (i - 1.5) * H[1] * .5, d = (i % 2) * .0025, w = H[0] - d, l = H[2] - d * 1.5, t = H[1] * .21;
    face([0, y + t, 0], [w, 0, 0], [0, 0, -l], [0, 1, 0], [.375, .375, .25, .25], i == 3 ? 0 : 1); face([0, y - t, 0], [w, 0, 0], [0, 0, l], [0, -1, 0], [0, 0, 1, 1], 1);
    face([w, y, 0], [0, 0, -l], [0, t, 0], [1, 0, 0], [0, 0, 1, 1], 1); face([-w, y, 0], [0, 0, l], [0, t, 0], [-1, 0, 0], [0, 0, 1, 1], 1); face([0, y, l], [w, 0, 0], [0, t, 0], [0, 0, 1], [0, 0, 1, 1], 1); face([0, y, -l], [-w, 0, 0], [0, t, 0], [0, 0, -1], [0, 0, 1, 1], 1) }
  const o = new Mesh(), n = 16, z = (x, y) => { const a = abs(frac(x * 2 + .5) - .5) * 2, b = abs(frac(y * 2 + .5) - .5) * 2; return .013 * a - .009 * b + .05 * (x - .5) ** 2 * 1.2 - .022 * (y - .5) + .004 * sin(x * 11 + y * 7) }, at = (x, y) => [x - .5, y - .5, z(x, y)];
  for (const s of [1, -1]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n, y = j / n, d = 1 / n, c = [at(x, y), at(x + d, y), at(x + d, y + d), at(x, y + d)], N = mul(norm(cross(sub(c[1], c[0]), sub(c[3], c[0]))), s), b = o.n; [[x, y], [x + d, y], [x + d, y + d], [x, y + d]].forEach(([u, v], q) => o.vt(madd(c[q], N, .0006), N, u, 1 - v, 1, 0, 51, s < 0 ? 1 : 0)); s > 0 ? o.i.push(b, b + 1, b + 2, b, b + 2, b + 3) : o.i.push(b, b + 2, b + 1, b, b + 3, b + 2) }
  return {map: f.build(), mapO: o.build()};
}
/* found now and then: on a table, a bed or the floor of a house, a cabin or a barn, in a wreck or a car, by a camp (39c-loot, which says
   what lies where; lv: how much gear there is, 0 none to 4 a lot; L: every place of the night by its kind) */
const MAP_LOOT = {house: .6, cabin: .45, barn: .2, wreck: .4, car: .25, camp: .4};
function mapLoot(lv, L, put) {
  if (!lv) return; const x = [0, .3, 1, 1.4, 1.8][lv];
  for (const t in MAP_LOOT) for (const P of L[t] || []) {
    if (hsh(P.n, 2, 173) >= MAP_LOOT[t] * x) continue;
    /* where nothing lies yet; up on something rather than on the floor */
    for (const s of P.S.filter(s => s[3] < 9).map((s, j) => [hsh(P.n, j, 174) - (s[2] > .3 ? .6 : 0), s]).sort((a, b) => a[0] - b[0]).map(a => a[1])) { const q = lootSet(P, s, 'map', 0, P.n * 89 + 7); if (!q || ITEMS.some(i => abs(i.p[0] - q.p[0]) < .34 && abs(i.p[2] - q.p[2]) < .34 && hypot(i.p[0] - q.p[0], i.p[2] - q.p[2]) < .34 && abs(i.p[1] - q.p[1]) < .3)) continue; put('map', q, 0); break }
  }
}
