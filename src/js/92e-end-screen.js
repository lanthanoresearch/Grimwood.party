/* ===== The end of the night: the map first, then each of them where they are (docs/work/end-of-night.md) =====
   After the sunrise the results open on the map of the night (92b): the ways everybody went, and an X where somebody died,
   exactly there. Nobody who lived, no monster and no way of a monster is on it, and nothing on it can be pressed (owner
   message 250). Beside it (below it on an upright phone) is the list: a row under the pointer or the keys lights up that
   person's way and X. Pick a row and the camera leaves the map: the drawn woods become the real ones from above, and in one
   move it comes down through the trees to them, where and how they really lie (92c). There you can turn round them
   (92d, the same camera as spectating), go to the next one, or back up to the map.
   EN.mode: 'map', 'fly' (up, down or across) or 'look'. EN.at is who it is at or on the way to, EN.hi who is lit up. */
const EN = {mode: '', L: [], hi: -1, at: -1, V: null, key: '', cover: 0, peek: 0, warm: null, cut: null, drag: null, R: null, near: [], from: -1};
const EN_FOV = .5;
const enUp = () => innerWidth / innerHeight < .8, enHy = () => EN_FOV * (innerWidth < innerHeight ? 1.18 : 1);
/* how far above the ground the drawn map gives way to the real woods: where this quality still draws real trees */
const enHand = () => { const l = max(Q.l1, EN_TREES); return [l * .5, l * .92] };
/* (on low the woods are real for only a few steps: from the air, where few of them are in the picture, they are real as far
   as this, or the drawing would have to be shown from below the treetops) */
const EN_TREES = 80, enTrees = () => EN.mode == 'fly' && OC.c > Q.l1 * .4 ? max(Q.l1, EN_TREES) : 0;

/* ---------- opening and closing ---------- */
function endOpen(R, hist) {
  EN.t0 = performance.now(); EN.stuck = EN.lit = 0; nmClean(R);
  EN.R = R; EN.hi = EN.at = EN.from = -1; EN.near.forEach(endFar); EN.near = []; EN.mode = 'map'; EN.cut = null; EN.warm = null; EN.done = new Set(); OC.fly = null; OC.on = 0;
  EN.L = [...R.P.map((p, i) => ({p, i, mon: 0, col: NM_COL[i % NM_COL.length], name: cleanName(p.n) || 'Someone', kind: p.out ? 'out' : p.ok ? 'live' : 'dead'})),
    ...R.M.map((p, i) => ({p, i: R.P.length + i, mon: 1, col: nmMonCol(i), name: cleanName(p.n) || monName(p.sk ?? i, R.M.length), kind: p.ok ? 'live' : 'dead'}))];
  endPlaces();
  const rows = $('tbl').querySelectorAll('.rw');
  EN.L.forEach((q, i) => {
    const b = rows[i]; if (!b) return; q.row = b; b.style.setProperty('--c', q.col); b.insertAdjacentHTML('afterbegin', '<i class="eng">' + enGlyph(q) + '</i>');
    endLight(b, i); b.onclick = () => endPick(i);
  });
  const K = $('enK'); K.textContent = '';
  for (const q of EN.L) {
    if (!q.at || q.mon || q.kind != 'dead') { q.mk = null; continue }
    const b = q.mk = el('i', 'enm'); b.setAttribute('aria-hidden', 'true'); b.style.setProperty('--c', q.col); b.innerHTML = enGlyph(q); K.append(b);
  }
  endMode('map'); K.classList.remove('one');
  endLayout(1);
}
/* a mark: an X, a person standing, a claw mark; someone who got out of the woods: a way out */
function enGlyph(q) {
  const s = p => '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="o" d="' + p + '"/><path d="' + p + '"/></svg>', X = 'M6 6l12 12M18 6L6 18';
  if (q.mon) return s(q.kind == 'dead' ? 'M5 4c1 5 1 9-1 15M10.500 3c1 6 1 11-1 17M16 3c1 6 1 11-1 17M3 6l17 12' : 'M7 3c1.500 6 1 11-2 17M12.500 3c1.500 6 1 11-2 18M18 3c1.500 6 1 11-2 17');
  return s(q.kind == 'dead' ? X : q.kind == 'out' ? 'M5 12h13M12.500 6l6 6-6 6' : 'M12 4.200a2.300 2.300 0 1 0 .01 0M12 9.500v6M7.500 12l4.500-2.500 4.500 2.500M9 21l3-5.500 3 5.500');
}
/* where each of them is: the body itself if it is in the woods now, else what the night's map says */
function endPlaces() {
  for (const q of EN.L) {
    const e = q.e = q.kind == 'out' ? null : G.ents.find(e => e.id == q.p.id && !!e.mon == !!q.mon && !e.out) || null, t = q.p.tr;
    const L = e && orbLip(e);   // (over the edge of the world: the mark is on the edge)
    q.at = nmPt(L ? [L.a[0], L.a[2]] : e ? [e.pos[0], e.pos[2]] : 0) || nmPt(q.p.dp) || (t && t.length > 1 ? nmPt(t.slice(-2)) : 0) || null;
    if (e && ![...e.pos].every(nmNum)) q.e = null;   // (its body is nowhere: only its way is shown)
  }
}
/* the host's record has just been laid out (92c): whoever a current was still carrying is where it left them */
function endKept() { if (!EN.R) return; endPlaces(); EN.done.clear(); endLayout() }
/* the results are gone: nothing of the map stays in memory */
function endShut() { if (!EN.R) return; EN.R = null; NMAP.job++; NMAP.base = null; EN.Z = EN.V0 = null; ENZ.p.clear(); clearTimeout(ENZ.t); EN.cut = null; EN.peek = 0; EN.near.forEach(endFar); EN.near = []; EN.L = []; EN.mode = ''; EN.cover = 0; EN.key = EN.hk = EN.at_ = ''; NMAP.job++; NMAP.land = null; $('enM').width = $('enM').height = 1; $('enK').textContent = ''; OC.fly = null; OC.on = 0; CAMV.nearR = 1.15 }

/* ---------- laying out the map ---------- */
/* the free part of the screen, and the sizes the panel gets (menu css: --enp, --enh, --enb) */
function endFree() {
  const W = innerWidth, H = innerHeight, cs = getComputedStyle(document.documentElement), v = k => parseFloat(cs.getPropertyValue(k)) || 0, l = v('--sl'), r = v('--sr'), t = v('--st'), b = v('--sb');
  const st = document.documentElement.style, short = H < 500;
  if (enUp()) { const top = max(92, ceil(endHead(EN.R || G.R)) + 12 - t), bot = round(H * .4); st.setProperty('--enh', top + 'px'); st.setProperty('--enb', bot + 'px'); return {x: 10, y: top + t, w: W - 20, h: H - top - t - bot - b - 8} }
  const p = round(short ? clamp(W * .45, 322, 420) : clamp(W * .36, 380, 500)); st.setProperty('--enp', p + 'px');
  return {x: 14 + l, y: 14 + t, w: W - p - 28 - l - r, h: H - 28 - t - b};
}
/* where the heading ends, as it really is on this screen: how many lines it takes depends on the night, the words and the font.
   While the sun still comes up the results are laid out unseen for it. The date takes the short form where the long one would
   not fit on its line */
function endHead(R) {
  const E = $('end'), W = innerWidth, off = E.hidden, k = [R && R.at, W, innerHeight, off].join(); if (!R || off && EN.hk == k) return EN.hy || 0;
  if (off) { E.style.visibility = 'hidden'; E.hidden = false; resWords(R) }
  mwTick(); endDate(R); const b = $('ewho'), e = b && !b.hidden ? b : $('es'); EN.hk = k; EN.hy = e.offsetTop + e.offsetHeight;
  if (off) { E.hidden = true; E.style.visibility = '' }
  return EN.hy;
}
function endDate(R) { const e = $('ek'); for (let n = 0; n < 4; n++) { resWords(R, n); if (e.scrollWidth <= e.clientWidth + 1) break } }
/* the land of this night for this screen: started while the sun comes up, so it is there when the results open */
function endLand(R) {
  const W = innerWidth, H = innerHeight, F = endFree(), key = [R.at, W, H, F.w, F.h, G.worldCode].join(); if (EN.key == key) return;
  EN.key = key; if (EN.at_ != R.at) { EN.at_ = R.at; NMAP.land = NMAP.base = null }   // (another size of the same night: the old drawing stays until the new one is there)
  const V = EN.V = EN.V0 = nmView(R, F, W, H), lo = Q === QUAL.low;
  const q = min(lo ? 1 : min(devicePixelRatio || 1, 1.5), sqrt((lo ? 1e6 : 2.4e6) / (W * H * (1 + 2 * NM_OVER) ** 2))), sw = round(W * (1 + 2 * NM_OVER) * q), sh = round(H * (1 + 2 * NM_OVER) * q);
  EN.sw = sw; EN.sh = sh; nmLand(V, lo ? 300 : 440, sw, sh, cv => { if (EN.key != key) return; NMAP.land = cv; NMAP.lv = V; NMAP.base = {cv, lv: V}; NMAP.at = T0; if (EN.R) { endDraw(); $('enM').classList.add('in') } });
}
function endLayout(first) {
  const R = EN.R; if (!R) return; endDate(R); endLand(R);
  const V = EN.V, F = V.F, C = $('enM'), L = EN.L.filter(q => q.mk && q.at);
  if (C.width != EN.sw || C.height != EN.sh) { C.width = EN.sw; C.height = EN.sh } C.style.width = V.W * (1 + 2 * NM_OVER) + 'px'; C.style.height = V.H * (1 + 2 * NM_OVER) + 'px'; C.classList.toggle('in', !!NMAP.land);
  endMarks(V);
  endDraw(); if (EN.mode == 'map' || first) enMapAt(1, null);
}
/* the X marks where the view V has them (kept on the screen only while the whole night is on it) */
function endMarks(V) {
  const F = V.F, all = V.k <= EN.V0.k * 1.001;
  for (const q of EN.L) { if (!q.mk || !q.at) continue; const x = V.X(q.at[0]), y = V.Y(q.at[1]); q.mk.style.left = (all ? clamp(x, F.x, F.x + F.w) : x) + 'px'; q.mk.style.top = (all ? clamp(y, F.y, F.y + F.h) : y) + 'px' }
}
/* ---------- the map under a hand (owner messages 222, 275: on a phone it "doesn't let me do anything") ----------
   A finger or the mouse moves it, two fingers or the wheel bring it closer round the place they are on, a double tap comes
   closer there or, once close, goes back to the whole night. While it moves the drawing is only laid elsewhere; at rest it
   is drawn again for that view, sharp, and the land under it finer (nmLand). */
const ENZ = {p: new Map(), t: 0, d: 0, tap: null, moved: 0};
const enViewAt = (B, k, wx, wz) => ({...B, k, wx, wz, X: x => (x - wx) * k + B.W / 2, Y: z => (z - wz) * k + B.H / 2, x0: wx - B.W * (.5 + NM_OVER) / k, z0: wz - B.H * (.5 + NM_OVER) / k, w: B.W * (1 + 2 * NM_OVER) / k, h: B.H * (1 + 2 * NM_OVER) / k});
const enNow = () => EN.Z || EN.V;
function endView(k, wx, wz) {
  const B = EN.V0; if (!B || EN.mode != 'map') return; k = clamp(k, B.k, max(B.k * 8, 2.5));
  /* (never further than where the whole night's picture ends, and a little give at the edges) */
  const r = 1 - B.k / k, mx = B.W / 2 / B.k * r + B.W * .1 / k, mz = B.H / 2 / B.k * r + B.H * .1 / k;
  EN.Z = enViewAt(B, k, clamp(wx, B.wx - mx, B.wx + mx), clamp(wz, B.wz - mz, B.wz + mz)); endMarks(EN.Z); enMapAt(1, null);
  clearTimeout(ENZ.t); ENZ.t = setTimeout(endSettle, 180);
}
/* closer (f over 1) or further, round the point x, y of the screen */
function endZoom(f, x, y) { const V = enNow(), B = EN.V0; if (!V || !B) return; const k = clamp(V.k * f, B.k, max(B.k * 8, 2.5)), X = (x - V.W / 2) / V.k + V.wx, Z = (y - V.H / 2) / V.k + V.wz; endView(k, X - (x - V.W / 2) / k, Z - (y - V.H / 2) / k) }
function endSettle(now) {
  clearTimeout(ENZ.t); if (!EN.Z || !EN.R) return; if (!now && ENZ.p.size) { ENZ.t = setTimeout(endSettle, 180); return }
  const V = EN.V = EN.Z, key = EN.key; EN.Z = null; endDraw(); enMapAt(1, null);
  if (!NMAP.base || NMAP.base.lv !== EN.V0) return;   // (the whole of it is still being drawn)
  if (V.k < EN.V0.k * 1.5) { NMAP.job++; NMAP.land = NMAP.base.cv; NMAP.lv = NMAP.base.lv; return }
  nmLand(V, Q === QUAL.low ? 200 : 300, EN.sw, EN.sh, cv => { if (EN.key != key || EN.V !== V || !EN.R) return; NMAP.land = cv; NMAP.lv = V; endDraw() });
}
function endMapDown(e) { ENZ.p.set(e.pointerId, [e.clientX, e.clientY]); ENZ.d = 0; if (ENZ.p.size == 1) { ENZ.moved = 0; ENZ.at = [e.clientX, e.clientY] } try { $('end').setPointerCapture(e.pointerId) } catch (_) {} }
function endMapMove(e) {
  const p = ENZ.p.get(e.pointerId), V = enNow(); if (!p || !V || EN.mode != 'map') return;
  const x0 = p[0], y0 = p[1]; p[0] = e.clientX; p[1] = e.clientY; ENZ.moved = max(ENZ.moved, hypot(p[0] - ENZ.at[0], p[1] - ENZ.at[1]));
  if (ENZ.p.size == 1) { if (ENZ.moved > 6) endView(V.k, V.wx - (p[0] - x0) / V.k, V.wz - (p[1] - y0) / V.k); return }
  const [a, b] = [...ENZ.p.values()], d = hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; ENZ.moved = 99;
  if (ENZ.d > 0 && d > 0) { const o = ENZ.m; endView(V.k, V.wx - (mx - o[0]) / V.k, V.wz - (my - o[1]) / V.k); endZoom(clamp(d / ENZ.d, .7, 1.4), mx, my) } ENZ.d = d; ENZ.m = [mx, my];
}
function endMapUp(e) {
  if (!ENZ.p.delete(e.pointerId)) return; ENZ.d = 0; if (ENZ.p.size || ENZ.moved > 6 || EN.mode != 'map' || e.type == 'pointercancel') { ENZ.tap = null; return }
  const n = performance.now(), t = ENZ.tap; ENZ.tap = {n, x: e.clientX, y: e.clientY}; endHi(-1);
  if (t && n - t.n < 340 && hypot(t.x - e.clientX, t.y - e.clientY) < 34) { ENZ.tap = null; const c = enNow().k / EN.V0.k; if (c > 2.2) endView(EN.V0.k, EN.V0.wx, EN.V0.wz); else endZoom(3, e.clientX, e.clientY) }
}
function endDraw() { if (EN.R && EN.V) nmDraw($('enM'), EN.V, EN.R, EN.hi) }
/* a row under the pointer or the keys lights up, and with it that person's way and X on the map */
function endLight(b, i) { b.addEventListener('pointerenter', e => { if (e.pointerType != 'touch') endHi(i) }); b.addEventListener('pointerleave', e => { if (e.pointerType != 'touch' && EN.hi == i) endHi(-1) }); b.addEventListener('focus', () => endHi(i)) }
function endHi(i) {
  if (EN.mode != 'map' || EN.hi == i) return; EN.hi = i;
  for (const q of EN.L) { q.mk && q.mk.classList.toggle('on', q.i == i); q.row && q.row.setAttribute('aria-pressed', q.i == i) }
  $('enK').classList.toggle('one', !!EN.L[i] && !EN.L[i].mon); cancelAnimationFrame(EN.raf); EN.raf = requestAnimationFrame(endDraw);
}

/* ---------- going there ---------- */
const enCan = q => !!(q && q.e && q.e.rig && q.e.rig.w && q.e.rig.w.pel);
function endPick(i) {
  const q = EN.L[i]; if (!q || EN.cut) return; endSettle(1);
  if (!enCan(q)) { const same = EN.hi == i; if (EN.mode == 'map') { endHi(-1); if (!same || DEV != 'touch') endHi(i) } return }   // nothing there to see but their way: that is lit
  if (EN.mode == 'fly' && EN.at == i) return;
  endHi(i); EN.from = EN.at; EN.at = RS.f = i; endWho(q); endNear(q);
  const go = () => {
    const S = orbSubject(q.e), d = S.d * (enUp() ? 1.3 : 1), toward = S.lip ? S.face + PI : q.e.yaw + PI + .5; if (!S.lip) S.face = S.lying ? null : q.e.yaw; OC.pp = 0;
    const from = EN.mode == 'map' ? PI : OC.y, y = orbBest(S, S.lying ? from : toward, d, S.p, 1), to = {a: S.a, y, p: S.p, d: min(d, max(S.near, orbRoom(S.a, orbDir(y, S.p), d)))};
    EN.want = d;
    if (S_calm()) { OC.high = 0; orbSet(S.a, y, S.p, to.d); OC.dT = d; endThere(); return }
    const [h0, h1] = enHand(); FLY_ALT[0] = h0 * .32; FLY_ALT[1] = h0 * .95;
    if (EN.mode == 'map') { const h = enMapH(); Object.assign(OC, {aim: [EN.V.wx, S.a[1], EN.V.wz], y: PI, p: -1.553, d: h, c: h, on: 1}); orbFly(to, 1.55, 0, endThere) }
    else {
      const L = dist2(OC.aim, S.a), top = L < 4 ? 0 : L < h0 * 1.1 ? clamp(L * .95, 7, h0 * .9) : clamp(L * 1.15, h1 * 1.2, max(h1 * 1.25, enMapH() * .7));
      orbFly(to, L < 4 ? .8 : 1.45 + min(.75, L / 500), top, endThere);
    }
    endMode('fly');
  };
  if (S_calm()) endBlink(go); else go();
}
/* inside a house? */
const enIn = (x, z) => { const r = structAt(x, z), B = r && HOUSE[r.t]; if (!B) return 0; const dx = x - r.x, dz = z - r.z, c = cos(r.yaw), s = sin(r.yaw); return abs(dx * c - dz * s) < B.w + .4 && abs(dx * s + dz * c) < B.l + .4 ? 1 : 0 };
/* a map's worth of height: from up there the woods fill the screen as the drawing does */
const enMapH = () => EN.V.H / 2 / EN.V.k / enHy();
function endThere() { endMode('look'); OC.dT = EN.want || OC.dT; OC.turned = 0 }
/* back up to the map */
function endUp() {
  if (EN.mode != 'look' && EN.mode != 'fly' || EN.cut || EN.mode == 'fly' && EN.at < 0) return;
  const back = EN.at; EN.from = back; EN.at = RS.f = -1;
  const land = () => { endMode('map'); EN.hi = -1; endHi(back); if (DEV != 'touch' && EN.L[back] && EN.L[back].row) EN.L[back].row.focus({preventScroll: false}) };
  if (S_calm()) { endBlink(land); return }
  const [h0] = enHand(); FLY_ALT[0] = h0 * .32; FLY_ALT[1] = h0 * .95;
  endMode('fly'); orbFly({a: [EN.V.wx, OC.aim[1], EN.V.wz], y: PI, p: -1.553, d: enMapH()}, 1.2, 0, land);
}
/* the next one, or the one before: in the order of the list, whoever can be looked at */
function endStep(n) {
  const L = EN.L.filter(enCan); if (!L.length) return;
  const i = L.findIndex(q => q.i == EN.at), q = L[((i < 0 ? n > 0 ? -1 : 0 : i) + n + L.length) % L.length]; if (q.i != EN.at) endPick(q.i);
}
function endMode(m) {
  EN.mode = m; const E = $('end').classList; E.toggle('fly', m == 'fly'); E.toggle('look', m == 'look' || m == 'fly' && EN.at >= 0); $('enL').hidden = !(m == 'look' || m == 'fly' && EN.at >= 0);
  const many = EN.L.filter(enCan).length > 1; $('enP').hidden = $('enN').hidden = !(many && (m == 'look' || m == 'fly' && EN.at >= 0)); $('enB').hidden = $('enL').hidden;
  if (!$('enL').hidden) endFit();
  if (m != 'map' && document.activeElement && $('end').contains(document.activeElement) && !$('enL').contains(document.activeElement) && !document.activeElement.closest('.row')) document.activeElement.blur();
}
/* who it is, how it went for them and a few numbers, in one quiet line. Their name opens their profile (95-friends' buttons on the row) */
function endWho(q) {
  const N = $('enW'), P = q.row && q.row.closest('.rwf'), pb = P && P.querySelector('.rwp'), R = EN.R, f = q.mon ? monFate(q.p) : fate(q.p, R);
  N.textContent = q.name + (q.p.id == R.me ? ' (you)' : ''); N.style.setProperty('--c', q.col); N.disabled = !pb; N.onclick = () => { const b = q.row && q.row.closest('.rwf'), x = b && b.querySelector('.rwp'); x && x.click() };
  EN.say = [f, ...(q.mon ? monStats(q.p) : resStats(q.p)).filter(s => s[1]).slice(0, enUp() ? 2 : 3).map(s => s[0] + ' ' + s[1])]; endFit();
}
/* (as many of the numbers as fit on the line) */
function endFit() { const E = $('enT'), L = EN.say || []; for (let n = L.length; n > 0; n--) { E.textContent = L.slice(0, n).join('  ·  '); if (E.offsetHeight < 30) break } }
/* less motion: a short fade instead of the flight */
function endBlink(f) { EN.cut = {t: 0, f} }

/* ---------- the ground close to somebody, drawn finer ----------
   The map of a whole night is a few metres to a pixel: coming down (or crossing from one to the other) it would be a blur
   before the real woods take over. So the 300 m round whoever is flown to are drawn again, sharp, and laid over it. */
const EN_NEAR = 300;
function endNear(q) {
  if (!q || !q.at || S_calm() || q.near) return;
  const n = q.near = {off: 0, x: q.at[0] - EN_NEAR / 2, z: q.at[1] - EN_NEAR / 2}, px = Q === QUAL.low ? 960 : 1400, V = {x0: n.x, z0: n.z, w: EN_NEAR, h: EN_NEAR};
  EN.near.push(q); while (EN.near.length > 4) { const o = EN.near.find(o => o !== q && o.i != EN.at && o.i != EN.from) || EN.near[0]; EN.near.splice(EN.near.indexOf(o), 1); endFar(o) }
  nmLand(V, 130, px, px, cv => {
    const c = cv.getContext('2d'), k = px / EN_NEAR; nmPlaces(c, (x, z) => [(x - n.x) * k, (z - n.z) * k], k, 1);
    const g = c.createRadialGradient(px / 2, px / 2, px * .3, px / 2, px / 2, px * .5); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(0, 0, px, px);
    n.cv = cv; cv.className = 'enz'; cv.style.width = cv.style.height = px + 'px'; cv.style.visibility = 'hidden'; $('enM').after(cv);
  }, n);
}
function endFar(q) { const n = q.near; if (!n) return; n.off = 1; if (n.cv) { n.cv.remove(); n.cv.width = 1 } q.near = null }

/* ---------- every frame ---------- */
/* the drawing under the flying camera: turned, moved and scaled as the woods below it would be */
function enMapAt(op, cam) {
  const C = $('enM'), V = EN.V; if (!V) return; EN.cover = op >= .999 ? 1 : 0;
  C.style.opacity = op; C.style.visibility = op > .002 ? '' : 'hidden'; if (op <= .002) { for (const q of EN.near) if (q.near && q.near.cv) q.near.cv.style.visibility = 'hidden'; return }
  const Z = EN.Z && EN.mode == 'map' ? EN.Z : V; let k = Z.k, ax = Z.wx, az = Z.wz, y = PI; if (cam) { k = V.H / 2 / (OC.c * enHy()); ax = OC.aim[0]; az = OC.aim[2]; y = OC.y }
  const rx = -cos(y), rz = sin(y), ux = sin(y), uz = cos(y), f = v => v.toFixed(4);
  const lay = (el, s, x0, z0) => { const dx = x0 - ax, dz = z0 - az; el.style.transform = `matrix(${f(s * rx)},${f(-s * ux)},${f(s * rz)},${f(-s * uz)},${f(V.W / 2 + k * (dx * rx + dz * rz))},${f(V.H / 2 - k * (dx * ux + dz * uz))})` };
  lay(C, k / V.k, V.x0, V.z0);   /* (V: what is drawn on it; Z: how it is looked at while a hand moves it) */
  for (const q of EN.near) { const n = q.near; if (!n || !n.cv) continue; const o = op * smooth(1.6, 3.2, k / V.k); n.cv.style.opacity = o; n.cv.style.visibility = o > .002 ? '' : 'hidden'; if (o > .002) lay(n.cv, k * EN_NEAR / n.cv.width, n.x, n.z) }
}
/* ---------- hands first ----------
   Everything that is made behind the map (the drawing itself, the woods round the bodies, the clothes) is made in turns:
   never while a finger or the wheel is on the page or just was, and after each turn the page has at least as long again
   for itself. Without this it was busy without a pause for as long as a slow phone needed, and the list, the marks and
   the buttons did not answer (owner messages 214 and 216; scripts/test-end-freeze.mjs) */
const ENHAND = {n: new Set(), t: -1e9, next: 0};
const endHands = () => { const d = performance.now() - ENHAND.t; return d < 320 || ENHAND.n.size > 0 && d < 4000 };
const endTurn = () => G.phase != 'res' || performance.now() >= ENHAND.next && !endHands() && performance.now() - EN.t0 > 250;
const endSpent = ms => { ENHAND.next = performance.now() + clamp(ms * 1.5, 10, 300) };
for (const [n, d] of [['pointerdown', 1], ['pointermove', 0], ['pointerup', -1], ['pointercancel', -1], ['wheel', 0], ['scroll', 0], ['keydown', 0]]) $('end').addEventListener(n, e => {
  if (d > 0) ENHAND.n.add(e.pointerId); else if (d < 0) ENHAND.n.delete(e.pointerId); if (n == 'pointermove' && !e.buttons && e.pointerType == 'mouse') return; ENHAND.t = performance.now();
}, {capture: true, passive: true});
/* one frame. If anything in it throws, the map with its list is still there and everything on it can be pressed: the
   flight or the view that failed is given up */
function endStage(dt) {
  const n = performance.now(), real = EN.ft ? min(.25, (n - EN.ft) / 1000) : dt; EN.ft = n;
  if (running && dt >= .05) dt = max(dt, real);   // (a slow phone: the frame loop counts no frame as more than .05 s, and a flight of 1.5 s took ten)
  try {
    const v = endFrame(dt); if (![...v.cam, ...v.D].every(isFinite)) throw Error('no view of the results');
    /* on the way with no flight going on: it ended wrong */
    EN.stuck = EN.mode == 'fly' && !OC.fly && !EN.cut ? (EN.stuck || 0) + 1 : 0; if (EN.stuck > 20) endHome();
    return v;
  } catch (x) { oops('results', x); endHome(); return {cam: [0, terrainH(0, 0) + 30, 0], D: norm([0, -1, -.02]), fov: EN_FOV, foc: G.ents[0], fade: 1} }
}
function endHome() {
  if (EN.warm) EN.done.add(EN.warm.q.i); if (EN.at >= 0) EN.done.add(EN.at);
  OC.fly = null; EN.cut = null; EN.warm = null; EN.stuck = 0; EN.peek = 0; EN.at = EN.from = RS.f = -1; if (!EN.R) return; endMode('map'); if (EN.V) enMapAt(1, null);
}
/* nothing under the map is seen: no light, no people, no woods are worked out for it, only the sound goes on */
function endQuiet(dt, cam, D) {
  fenced('sound', audioTick, dt, {ear: cam, fwd: D, time: T0, torch: 0, dread: 0, live: false, mons: null}); fenced('hud', hud, dt); fenced('spec hud', specHud); fenced('aim dot', aimDot, dt); fenced('coach', dt => coach.tick(dt), dt);
  if (endTurn()) { const t = performance.now(); fenced('kit', kitPump, 5); endSpent(performance.now() - t) }
}
/* ...and the living only breathe now and then while nobody sees them */
const endStill = () => G.phase == 'res' && EN.mode == 'map' && !!EN.cover && !EN.peek && !EN.cut && !!KEPT.laid && !!(EN.fr = (EN.fr || 0) + 1 & 7);
function endFrame(dt) {
  let fade = 1; const X = EN.cut;
  if (X) { X.t += dt; if (X.t >= .2 && X.f) { const f = X.f; X.f = null; f(); endWarmNow() } fade = X.t < .2 ? 1 - X.t / .2 : smooth(.24, .5, X.t); if (X.t > .5) EN.cut = null }
  const q = EN.L[X && X.f && EN.from >= 0 ? EN.from : EN.at]; let cam, D;   // (fading out: still the one before)
  EN.peek = 0;
  if (EN.mode == 'map') { enMapAt(X ? fade : 1, null); [cam, D] = endWarm(dt) }
  else {
    const S = q && q.e ? orbSubject(q.e) : {a: OC.aim, near: 1, far: 9};
    [cam, D] = orbStep(dt, S);
    const [h0, h1] = enHand(), hi = OC.fly || EN.mode == 'fly' || EN.mode == 'map' ? smooth(h0, h1, OC.c) : 0; enMapAt(EN.mode == 'map' ? 1 : hi, 1);
    /* in the air: the way down to them (or up from them) opens, roofs and walls too (92d orbSee) */
    const o = EN.at < 0 && EN.from >= 0 && EN.L[EN.from], F = q || o;
    if (EN.mode == 'fly' && F && F.e) orbSee(q ? S : orbSubject(F.e), 1);
    if (F && F.e) endMeter(F, dt, 1 - hi);
    if (EN.cover && q && q.e) endReady(q, 9);   // still behind the drawing: whatever is missing down there comes now
    /* standing still at one of them: the woods round the next one, then the one before, are made meanwhile */
    if (EN.mode == 'look') { const L = EN.L.filter(enCan), i = L.indexOf(q), n = L.length; EN.idle = (EN.idle || 0) + dt; if (EN.idle > .6 && n > 1) for (const o of [L[(i + 1) % n], L[(i + n - 1) % n]]) if (o !== q && !EN.done.has(o.i)) { if (endReady(o, 3)) { EN.done.add(o.i); endNear(o) } break } } else EN.idle = 0;
  }
  return {cam, D, fov: EN_FOV, foc: q && q.e || (EN.warm && EN.warm.q.e) || G.ents[0], fade};
}
/* (nothing is drawn under the map: it covers the whole screen) */
const endHidden = () => G.phase == 'res' && EN.cover && !EN.peek && !EN.cut;

/* ---------- ready before you get there ----------
   While the map shows, the woods round the bodies are made a few milliseconds a frame: the one that is lit first, then
   the first few of the list. Then a few frames are drawn from where the camera will land (nobody sees them, the map is
   over them), so the clothes, wounds and water there are built and on the graphics card before the flight. */
const EN_AHEAD = 3;
function endReady(q, ms) {
  const t0 = performance.now(), [x, , z] = (orbLip(q.e) || {a: q.e.pos}).a, late = () => performance.now() - t0 > ms, C = [];
  const n = ceil(110 / CH), cx = floor(x / CH), cz = floor(z / CH);
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const d = hypot((cx + i + .5) * CH - x, (cz + j + .5) * CH - z); if (d < 110) C.push([d, cx + i, cz + j]) }
  C.sort((a, b) => a[0] - b[0]);
  for (const [d, a, b] of C) { const c = chunk(a, b); if (late()) return false; if (!c.gl || d < 60 && c.lod < Q.tgrid) terrainMesh(c, d < 105 ? Q.tgrid : Q.tgrid / 2); if (late()) return false }
  const u = ceil(Q.ug / TL), tx = floor(x / TL), tz = floor(z / TL); for (let j = -u; j <= u; j++) for (let i = -u; i <= u; i++) if (hypot((tx + i + .5) * TL - x, (tz + j + .5) * TL - z) < Q.ug + 8) { tile(tx + i, tz + j); if (late()) return false }
  return true;
}
function endWarm() {
  let W = EN.warm; const lit = EN.L[EN.hi];
  if (lit && enCan(lit) && !EN.done.has(lit.i) && (!W || W.q !== lit)) { W = EN.warm = {q: lit, n: 0}; endNear(lit) }
  if (!W || EN.done.has(W.q.i)) { const L = EN.L.filter(enCan), q = EN.done.size < EN_AHEAD && [L.find(q => q.p.id == EN.R.me), ...L].find(q => q && !EN.done.has(q.i)); W = EN.warm = q ? {q, n: 0} : null; if (q && NMAP.land) endNear(q) }
  if (!W || !NMAP.land || !endTurn()) return W && W.cam && NMAP.land ? W.cam : [[EN.V.wx, terrainH(EN.V.wx, EN.V.wz) + 30, EN.V.wz], norm([0, -1, -.02])];
  const t0 = performance.now(), v = endWarm1(W); endSpent(performance.now() - t0); return v;
}
function endWarm1(W) {
  if (!W.cam) { if (!endReady(W.q, 7)) return [add(W.q.e.pos, [0, 20, 0]), norm([0, -1, -.02])]; const S = orbSubject(W.q.e), y = orbBest(S, S.lying ? PI : S.lip ? S.face + PI : W.q.e.yaw + PI + .5, S.d, S.p, 1), D = orbDir(y, S.p); W.cam = [madd(S.a, D, -S.d), D]; W.S = S }
  orbSee(W.S); CAMV.see.meter = W.q; MET.f = 1;   // (how light it is where they lie is measured now, 92f)
  EN.peek = W.n % 3 == 0 && performance.now() > (EN.pkt || 0) ? 1 : 0; if (EN.peek) EN.pkt = performance.now() + 160;
  if (++W.n > 90 || W.n > 9 && !KITQ.jobs.size) { EN.done.add(W.q.i); EN.warm = null }
  return W.cam;
}
function endWarmNow() { const q = EN.L[EN.at]; if (q && q.e) endReady(q, 40) }

/* ---------- hands on it ---------- */
addEventListener('resize', () => { if (EN.R && EN.V) endLayout() });
/* the heading got another line (its font came late, the chat's buttons took their room): the map makes way for it */
if (window.ResizeObserver) { const o = new ResizeObserver(() => { if (!EN.R || !EN.V || EN.mode != 'map' || $('end').hidden) return; endDate(EN.R); if (enUp() && abs(endHead(EN.R) + 12 - EN.V.F.y) > 5) endLayout() }); for (const i of ['ek', 'et', 'es']) o.observe($(i)) }
{ const E = $('end'), bg = t => t === E || t === $('enM') || t === $('enK') || t === $('enG') || t === $('enL');
  E.addEventListener('pointerdown', e => {
    if (!bg(e.target)) return; if (EN.mode == 'map') { if (e.button < 1) endMapDown(e); return } orbPinch.down(e);
    if (EN.mode != 'look' || EN.drag) return; EN.drag = {id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now()}; OC.hold = 1; try { E.setPointerCapture(e.pointerId) } catch (_) {}
  });
  E.addEventListener('pointermove', e => {
    if (ENZ.p.size) { endMapMove(e); return }
    const two = orbPinch.move(e), d = EN.drag; if (!d || e.pointerId != d.id) return; const n = performance.now(), dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (two || EN.mode != 'look') return; const [u, v] = lookBy(e.pointerType == 'mouse' ? 'kb' : 'touch').map(k => k * .0058); orbTurn(-dx * u, -dy * v, max(.008, (n - d.t) / 1000)); d.t = n;
  });
  const up = e => { endMapUp(e); orbPinch.up(e); if (EN.drag && e.pointerId == EN.drag.id) { if (performance.now() - EN.drag.t > 90) OC.vy = OC.vp = 0; EN.drag = null; OC.hold = 0 } };
  E.addEventListener('pointerup', up); E.addEventListener('pointercancel', up);
  E.addEventListener('wheel', e => { if (EN.mode == 'map' && bg(e.target)) endZoom(exp(clamp(-e.deltaY, -120, 120) * .0024), e.clientX, e.clientY); if (EN.mode == 'look' && !(e.target.closest && e.target.closest('.rp'))) orbZoom(exp(clamp(e.deltaY, -120, 120) * .0016)) }, {passive: true});
  $('enP').onclick = () => endStep(-1); $('enN').onclick = () => endStep(1); $('enB').onclick = () => endUp();
  $('enB').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2.500 6 2.500 6-2.500v14.500l-6 2.500-6-2.500-6 2.500zM9 3.500v14.500M15 6v14.500"/></svg><span>Map</span>'; }
const endLooking = () => G.phase == 'res' && !$('end').hidden && (EN.mode == 'look' || EN.mode == 'fly') && EN.at >= 0;
/* (something of the menus over the results takes the keys itself: a profile, a question, the chat) */
const endFree_ = () => !DLG.on && ['fr', 'set', 'ach', 'news', 'more', 'how', 'adv', 'chP'].every(i => !$(i) || $(i).hidden);
addEventListener('keydown', e => {
  if (!endLooking() || !endFree_() || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.code, n = c == 'ArrowRight' || bindHas('kb', 'right', c) ? 1 : c == 'ArrowLeft' || bindHas('kb', 'left', c) ? -1 : 0, z = c == 'ArrowUp' || bindHas('kb', 'fwd', c) ? .86 : c == 'ArrowDown' || bindHas('kb', 'back', c) ? 1.16 : 0;
  if (n) { if (!e.repeat) endStep(n) } else if (z) orbZoom(z); else if (c == 'Escape' || c == 'Backspace' || c == 'KeyM') endUp(); else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
/* the Back button (98-back): from a body to the map first */
function endBack() { if (!endLooking() || !endFree_()) return false; endUp(); return true }
/* the controller: while looking at someone the sticks and the shoulders are the camera's (86 padPoll) */
function endPad(B, was, g, a, b, dt) {
  if (!endLooking() || !endFree_()) return false;
  const P = i => B[i] && !was[i], T = i => g.buttons[i] ? max(g.buttons[i].value || 0, g.buttons[i].pressed ? 1 : 0) : 0, c = v => v * (.35 + .65 * abs(v));
  if (b[0] || b[1]) { const [u, v] = lookBy('pad'); orbTurn(-c(b[0]) * 3 * dt * u, -c(b[1]) * 2.1 * dt * v, dt) }
  const z = T(7) - T(6); if (abs(z) > .08) orbZoom(exp(-z * 1.6 * dt));
  if (P(5) || P(15)) endStep(1); else if (P(4) || P(14)) endStep(-1); else if (P(1)) endUp(); else if (P(3) && !$('enW').disabled) $('enW').click();
  return true;
}

/* ---------- let back in while the others are on the results ----------
   Whoever comes back to the game then (their page reloaded), or joins it, gets the night as it ended: the results, and
   the record of how everything lay (94-play-flow 'join'). */
function endShare(to, me) { if (!LB.host || G.phase == 'menu') return; const R = G.R || RS.R; if (!KEPT.K || !R || KEPT.K.at != R.at) { (KEPT.wait || (KEPT.wait = [])).push([to, me]); return } Net.send('rest', {to, me: me || 0, K: KEPT.K, R, setup: G.setup}) }
function endGuest(m) {
  if (LB.host || G.phase != 'menu' || !LB.in || !LB.code || !m.setup || !Array.isArray(m.setup.ents)) return;
  const R = m.R; if (!R || !Array.isArray(R.P) || !Array.isArray(R.M) || R.P.length > 40 || R.M.length > 8) return;
  $('play').hidden = true; LB.joining = null; G.setup = m.setup; G.host = false; R.me = m.me || 0; G.R = R; KEPT.guest = m.K;
  try { resScene(R, false) } finally { KEPT.guest = null }
}

/* ---------- a still morning ---------- */
/* half an hour after the sunrise: soft light from the whole sky under the trees, the low sun gold where it gets through */
function endLight_() {
  setEnv(.06, HZ + .3, true); env.sunD = norm([cos(.3), sin(HZ + .3), .5]); env.lightD = env.sunD;
  env.lightC = [2.3, 1.5, .84]; env.amU = [.60, .62, .65]; env.amD = [.29, .27, .235]; env.fogC = [.47, .44, .40]; env.morn = .85; env.amW = [.13, .14, .15]; env.fd = .0019; env.ex = 1.12 * (S.bright || 1) * MET.k;
  wxMorningEnv();
}
/* (in a house there is none: a sheet of it between the lens and them would only grey the picture) */
const enIndoors = () => !!(EN.mode && OC.on && (enIn(CAMV.pos[0], CAMV.pos[2]) && CAMV.pos[1] < terrainH(CAMV.pos[0], CAMV.pos[2]) + 4 || EN.mode != 'map' && enIn(OC.aim[0], OC.aim[2])));
/* thin mist on the ground round whoever is looked at, and birds */
function endMist(parts) {
  if (EN.cover || enIndoors()) return; const c = OC.aim; for (let i = 0; i < 12; i++) { const a = h3(i, 5, 3) * TAU, r = 5 + h3(i, 6, 1) * 16, x = round(c[0] / 9) * 9 + cos(a + T0 * .008) * r, z = round(c[2] / 9) * 9 + sin(a + T0 * .008) * r, d = hypot(x - CAMV.pos[0], z - CAMV.pos[2]); if (waterAt(x, z) == null && !enIn(x, z)) parts.push({p: [x, terrainH(x, z) + .35, z], s: 3.5 + h3(i, 2, 8) * 3, r: .22, a: 0, t: 3, c: [env.fogC[0] * 1.5 + .02, env.fogC[1] * 1.45 + .018, env.fogC[2] * 1.4 + .014, .075 * smooth(2.5, 7, d)], sd: h3(i, 9, 4)}) }
}
/* a few birds, made here once (a small whistled phrase each): the first light has them, the night has not (60-audio) */
SND.bird = ['bird', .16, 6, .8];
function endBirds(dt) {
  const c = AU.ctx; if (!c || !AU.b || c.state != 'running') return;
  if (!AU.b.bird) AU.b.bird = [];
  if (AU.b.bird.length < 5) {
    const i = AU.b.bird.length, r = rng(911 + i * 77), sr = c.sampleRate, n = 3 + floor(r() * 5), f0 = 2300 + r() * 1900, B = c.createBuffer(1, sr * 1.5 | 0, sr), d = B.getChannelData(0); let t = .02;
    for (let k = 0; k < n && t < 1.3; k++) { const l = .05 + r() * .11, a = f0 * (.86 + r() * .34), b = a * (.8 + r() * .5), m = r() < .3 ? 28 : 0, s = t * sr | 0, N = l * sr | 0; let ph = 0; for (let j = 0; j < N && s + j < d.length; j++) { const u = j / N; ph += TAU * (lerp(a, b, u) + m * 9 * sin(TAU * m * j / sr)) / sr; d[s + j] = sin(PI * u) ** 1.4 * (sin(ph) + .12 * sin(2 * ph)) * .6 } t += l + .03 + r() * .09 }
    AU.b.bird.push(B); return;
  }
  { const w = wxAt(), p = CAMV.pos; if (w.wet > .2 && w.r < .25 && random() < dt * 1.3 * w.wet * (1 - canopyAt(p[0], p[2]))) { const a = random() * TAU, r = 1.5 + random() * 7; sfx('drip', [p[0] + cos(a) * r, terrainH(p[0], p[2]) + 1, p[2] + sin(a) * r], .3 + .5 * random()) } }   // (the trees still drip after a wet night)
  EN.bird = (EN.bird ?? 1.5) - dt; if (EN.bird > 0) return; EN.bird = .7 + random() * 3.2;
  const p = CAMV.pos, a = random() * TAU, d = 14 + random() * 45; sfx('bird', [p[0] + cos(a) * d, terrainH(p[0], p[2]) + 7 + random() * 9, p[2] + sin(a) * d], .5 + random() * .5);
}
