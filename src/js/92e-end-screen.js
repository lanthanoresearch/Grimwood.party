/* ===== The end of the night: the map first, then each of them where they are (docs/work/end-of-night.md) =====
   After the sunrise the results open on the map of the night, black ink on old paper (92b): the way each person went, and an X on
   a blood stain where somebody died, exactly there; every life of everybody, where people had more than one (message 276: the
   button on their row goes through them one by one, endLives). Nobody who lived, no monster and no way of a monster is on it, no words, and
   nothing on it can be pressed (owner message 250). It can be pushed about and brought nearer. Beside it (below it on an
   upright phone) is the list: a row under the pointer or the keys lights up that person's way and X (the rest go faint);
   pressed, the camera leaves the map: the ink gives way to the real woods from above, and in one move it comes down through
   the trees to them, where and how they really lie (92c). There you can turn round them
   (92d, the same camera as spectating), go to the next one, or back up to the map.
   EN.mode: 'map', 'fly' (up, down or across) or 'look'. EN.at is who it is at or on the way to, EN.hi who is lit up. */
const EN = {mode: '', L: [], hi: -1, lf: -1, at: -1, V: null, key: '', cover: 0, peek: 0, warm: null, cut: null, drag: null, R: null, from: -1, pts: new Map(), g: null};
const EN_FOV = .5;
/* every X on the map is ink on the sheet too: 44 m of paper across (the blood blot is 26 m), so it stays the same size
   against the land when the map is brought nearer, pushed about, or seen on a phone (owner: like ink and blood on the map) */
const EN_MK = 20, endMk = V0 => clamp(EN_MK, 18 / V0.k, 26 / V0.k);   // (m of the woods: an X is a little over half of it, as the night opens 10 to 14 px, small enough that what lies round it can be seen: owner message 423)
/* the page on this screen: what is really seen of it, so without the bars a phone's browser lays over the page. A page that is zoomed
   (WebKit then says the window is smaller) is measured as it is unzoomed; while words are typed it stays as it was: the keyboard is no
   smaller screen */
const endZoomed = () => { const v = window.visualViewport; return !!v && v.scale > 1.02 };
function enBox() {
  const v = window.visualViewport, d = document.documentElement, B = EN.box; if (B && EN.R && typing(document.activeElement)) return B;
  if (!v || endZoomed()) return EN.box = [d.clientWidth || innerWidth, d.clientHeight || innerHeight];
  return EN.box = [round(v.width), round(v.height), abs(v.height - innerHeight) > 1 || v.offsetTop > 1, round(v.offsetTop)];
}
/* (the results as large as that) */
function endSize() { const [, H, own, t] = enBox(), s = $('end').style; s.top = own ? t + 'px' : ''; s.bottom = own ? 'auto' : ''; s.height = own ? H + 'px' : ''; $('end').classList.toggle('zoomed', endZoomed()) }
let endLoose = () => {};
const enUp = () => innerWidth / innerHeight < .8, enHy = () => EN_FOV * (innerWidth < innerHeight ? 1.18 : 1);
/* how far above the ground the drawn map gives way to the real woods: where this quality still draws real trees */
const enHand = () => { const l = max(Q.l1, EN_TREES); return [l * .5, l * .92] };
/* (on low the woods are real for only a few steps: from the air, where few of them are in the picture, they are real as far
   as this, or the drawing would have to be shown from below the treetops) */
const EN_TREES = 60, enTrees = () => EN.mode == 'fly' && OC.c > Q.l1 * .4 ? max(Q.l1, EN_TREES) : 0;

/* ---------- opening and closing ---------- */
function endOpen(R, hist) {
  EN.t0 = performance.now(); EN.stuck = EN.lit = 0; nmClean(R);
  EN.R = R; EN.hi = EN.lf = EN.at = EN.from = -1; endLoose(); EN.nr = null; EN.mode = 'map'; EN.cut = null; EN.warm = null; EN.done = new Set(); OC.fly = null; OC.on = 0;
  EN.L = [...R.P.map((p, i) => ({p, i, mon: 0, name: cleanName(p.n) || 'Someone', kind: p.out ? 'out' : p.ok ? 'live' : 'dead'})),
    ...R.M.map((p, i) => ({p, i: R.P.length + i, mon: 1, name: cleanName(p.n) || kindName(p.sk ?? i, resKinds(R)), kind: p.ok ? 'live' : 'dead'}))];
  endPlaces();
  const rows = $('tbl').querySelectorAll('.rw');
  EN.L.forEach((q, i) => {
    const b = rows[i]; if (!b) return; q.row = b; b.insertAdjacentHTML('afterbegin', '<i class="eng">' + enGlyph(q) + '</i>');
    endLight(b, i); b.onclick = () => endPick(i);   // (a row goes there at once, with a finger too)
  });
  const K = $('enK'); K.textContent = '';
  for (const q of EN.L) {
    q.lv = q.mon ? [] : (q.p.lvs || []).map((e, n) => ({i: q.i, n, old: 1, at: e.dp || null})).filter(x => x.at); endLives(q);
    for (const x of q.lv) { const b = x.mk = el('i', 'enm old'); b.setAttribute('aria-hidden', 'true'); b.innerHTML = enGlyph({i: q.i + x.n * 7 + 3, kind: 'dead'}); K.append(b) }
    if (!q.at || q.mon || q.kind != 'dead') { q.mk = null; continue }
    const b = q.mk = el('i', 'enm'); b.setAttribute('aria-hidden', 'true'); b.innerHTML = enGlyph(q); K.append(b);
  }
  endMode('map'); K.classList.remove('one');
  endLayout(1);
}
/* a mark, drawn with the same pen as the map: every one of them a little different, as by hand. (inkPen writes into it as into
   a drawing) */
const enPath = () => ({d: '', moveTo(x, y) { this.d += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) }, lineTo(x, y) { this.d += 'L' + x.toFixed(1) + ' ' + y.toFixed(1) }, closePath() { this.d += 'Z' }});
function enGlyph(q) {
  const R = enPath();
  const j = n => (frac(sin((q.i + 1) * 12.9 + n * 78.2) * 43758.5) - .5) * 1.1, pen = (P, w, a, b) => { const C = inkCurve(P.map((v, n) => v + (n > 1 && n < P.length - 2 ? j(n) * .7 : j(n))), 5); inkPen(R, C, w, a, b, q.i + P[0]) };
  if (q.mon) { for (const x of [0, 5.6, 11]) pen([6.6 + x, 2.6 + abs(x - 5.6) * .35, 7.6 + x, 8, 7 + x, 14, 3.8 + x, 21 - abs(x - 5.6) * .3], 3, 2.5, 11); if (q.kind == 'dead') pen([1.6, 6.4, 9, 10.6, 16, 14.4, 23, 19.6], 2.6, 3, 7) }
  else if (q.kind == 'dead') { pen([4.4, 4.6, 9.2, 9, 14.2, 14.2, 20, 20], 3.7, 2.5, 8); pen([19.8, 3.8, 14.6, 9.2, 9.4, 14.4, 4, 20.6], 3.4, 3, 10) }
  else if (q.kind == 'out') { pen([3, 12.4, 9, 11.8, 15, 12.2, 20.6, 12], 2.7, 3, 2); pen([13.6, 5.6, 17, 9, 21, 12, 17.2, 15.2, 13.8, 18.8], 2.5, 2.5, 4) }
  else { const P = []; for (let n = 0; n <= 14; n++) { const a = -2 + n / 14 * (TAU + .3), r = 7.1 + n * .035; P.push(12 + cos(a) * r, 12 + sin(a) * r * .95) } inkPen(R, inkCurve(P, 3), 2.5, 3, 6, q.i) }
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="o" d="' + R.d + '"/><path d="' + R.d + '"/></svg>';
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
function endShut() { if (!EN.R) return; EN.R = null; nmStop(); endNoSheet(); EN.cut = null; EN.peek = 0; EN.L = []; EN.V = EN.V0 = EN.ink0 = null; clearTimeout(EN.zt); EN.mode = ''; EN.cover = 0; EN.key = EN.hk = EN.at_ = ''; NMAP.land = 0; for (const i of ['enM', 'enY']) $(i).width = $(i).height = 1; $('enK').textContent = ''; OC.fly = null; OC.on = 0; CAMV.nearR = 1.15 }

/* ---------- laying out the map ---------- */
/* the free part of the screen, and the sizes the panel gets (menu css: --enp, --enh, --enb) */
function endFree() {
  const [W, H] = enBox(), cs = getComputedStyle(document.documentElement), v = k => parseFloat(cs.getPropertyValue(k)) || 0, l = v('--sl'), r = v('--sr'), t = v('--st'), b = v('--sb');
  const st = document.documentElement.style, short = H < 500;
  if (enUp()) { const top = max(92, ceil(endHead(EN.R || G.R)) + 12 - t), bot = round(H * .4); st.setProperty('--enh', top + 'px'); st.setProperty('--enb', bot + 'px'); return {x: 10, y: top + t, w: W - 20, h: H - top - t - bot - b - 8} }
  const p = round(short ? clamp(W * .45, 322, 420) : clamp(W * .36, 380, 500)); st.setProperty('--enp', p + 'px');
  return {x: 14 + l, y: 14 + t, w: W - p - 28 - l - r, h: H - 28 - t - b};
}
/* where the heading ends, as it really is on this screen: how many lines it takes depends on the night, the words and the font.
   While the sun still comes up the results are laid out unseen for it. The date takes the short form where the long one would
   not fit on its line */
function endHead(R) {
  const E = $('end'), [W, H] = enBox(), off = E.hidden, k = [R && R.at, W, H, off].join(); if (!R || off && EN.hk == k) return EN.hy || 0;
  if (off) { E.style.visibility = 'hidden'; E.hidden = false; resWords(R) }
  mwTick(); endDate(R); const b = $('ewho'), e = b && !b.hidden ? b : $('es'); EN.hk = k; EN.hy = e.offsetTop + e.offsetHeight;
  if (off) { E.hidden = true; E.style.visibility = '' }
  return EN.hy;
}
function endDate(R) { const e = $('ek'); for (let n = 0; n < 5; n++) { resWords(R, n); if (e.scrollWidth <= e.clientWidth + 1) break } }
/* the land of this night for this screen: started while the sun comes up, so it is there when the results open */
function endLand(R) {
  const [W, H] = enBox(), F = endFree(), key = [R.at, W, H, F.x, F.y, F.w, F.h, G.worldCode].join(); if (EN.key == key) return;
  EN.key = key; if (EN.at_ != R.at) { EN.at_ = R.at; NMAP.land = 0 }   // (another size of the same night: the old drawing stays until the new one is there)
  EN.V = EN.V0 = nmView(R, F, W, H); EN.ik = null; endNoSheet(); endInk();
}
/* C takes the place of the drawing that lies there; the one of the whole night is kept */
function endLay(C) { const old = $('enM'); if (C === old) return; if (old.full && old.inkV === EN.V0) EN.ink0 = old; old.removeAttribute('id'); C.id = 'enM'; old.replaceWith(C) }
/* does a drawing fill the frame in view V? */
const endFills = (C, V) => { const o = C && C.full && C.inkV; if (!o) return false; const F = V.F, x = V.wx + (F.x - V.W / 2) / V.k, z = V.wz + (F.y - V.H / 2) / V.k; return x >= o.x0 - .5 && z >= o.z0 - .5 && x + F.w / V.k <= o.x0 + o.w + .5 && z + F.h / V.k <= o.z0 + o.h + .5 };
/* the whole sheet (92b nmSheet), once for a night and a size of the screen. EN.VA: its view; EN.all: the drawing, when it is done */
const endNoSheet = () => { NMAP.sheet++; EN.all = EN.VA = null };
function endSheet() {
  const A = EN.V0; if (!A || EN.VA || A.k <= endK0() * 1.02) return; const k = endK0(), V = EN.VA = endPu(nmAt(A.F, A.W, A.H, k, ...endKeep(k, A.wx, A.wz))), o = 1 + 2 * NM_OVER, q = EN.q;
  nmSheet(V, round(V.W * o * q), round(V.H * o * q), q * V.pu, cv => { cv.full = 1; EN.all = cv; if (EN.R && EN.V && EN.mode == 'map') { endBest(); enMapAt(1, null); endRest() } });
}
/* the map was moved past what is drawn for it: the nearest drawing that fills the frame lies there at once, until the one for just this
   view is done (it used to be bare paper round the old one) */
function endBest() {
  const V = EN.V; if (!V) return; endLand0(); if (endFills($('enM'), V)) return;
  const C = [EN.ink0, EN.all].find(C => C && C !== $('enM') && endFills(C, V)); if (!C) return; nmStop(); NMAP.land = 2; EN.ik = C.inkV; endLay(C);
}
/* back at the whole night: its drawing is still there, whole, and is laid down at once instead of being drawn again before your eyes */
function endLand0() {
  const V = EN.V, A = EN.V0, C = EN.ink0; if (!V || !A || !C || C.inkV !== A || C === $('enM') || abs(V.k / A.k - 1) > 1e-6 || hypot(V.wx - A.wx, V.wz - A.wz) * A.k > .1) return;
  nmStop(); NMAP.land = 2; EN.ik = null; endLay(C);
}
/* the drawing for the view the map is in now. q: pixels of it to a pixel of the page */
function endInk() {
  const V = endPu(EN.V), o = 1 + 2 * NM_OVER, q = min(devicePixelRatio || 1, 2, sqrt((Q === QUAL.low ? 1.7e6 : 3.2e6) / (V.W * V.H * o * o))); EN.q = q;
  nmLand(V, round(V.W * o * q), round(V.H * o * q), q * V.pu, (cv, first) => { NMAP.land = 2; cv.full = 1; endSheet(); if (first || !EN.R) return; endLay(cv); if (EN.mode == 'map') enMapAt(1, null) });
  enMapAt(EN.mode == 'map' || !EN.mode ? 1 : 0, null);
}
function endLayout(first) {
  const R = EN.R; if (!R) return; endSize(); endDate(R); endLand(R); endPaper();
  const F = EN.V.F, f = $('enF').style; f.left = F.x + 'px'; f.top = F.y + 'px'; f.width = F.w + 'px'; f.height = F.h + 'px';
  $('enI').style.setProperty('--clip', `inset(${F.y}px ${EN.V.W - F.x - F.w}px ${EN.V.H - F.y - F.h}px ${F.x}px)`);
  $('enZ').style.left = F.x + 26 + 'px'; $('enZ').style.top = F.y + 26 + 'px';
  { const s = $('enQ').style; s.right = EN.V.W - F.x - F.w + 8 + 'px'; s.top = F.y + F.h - 8 + 'px' }
  endMarks(); endDraw(); if (EN.mode == 'map' || first) enMapAt(1, null);
}
/* the marks at their places in the view as it is, exactly there, lying on each other if they must; with the map brought nearer, those
   outside its frame are not there */
function endMarks() {
  const V = EN.V, F = V.F, all = endAt0();
  for (const q of EN.L.flatMap(q => [...q.lv, q])) {
    if (!q.mk) continue; q.sx = V.X(q.at[0]); q.sy = V.Y(q.at[1]); if (all) { q.sx = clamp(q.sx, F.x, F.x + F.w); q.sy = clamp(q.sy, F.y, F.y + F.h) }
    const inn = q.sx >= F.x - 2 && q.sy >= F.y - 2 && q.sx <= F.x + F.w + 2 && q.sy <= F.y + F.h + 2; if (q.mk.hidden == inn) q.mk.hidden = !inn; q.mk.style.setProperty('--ew', (endMk(EN.V0) * V.k).toFixed(2) + 'px'); if (inn) { q.mk.style.left = q.sx + 'px'; q.mk.style.top = q.sy + 'px' }
  }
  /* the scale: a round length that fits */
  const im = S.units != 'met', to = im ? 3.28084 : 1, n = [10, 20, 50, 100, 200, 500, 1000, 2000].filter(n => n / to * V.k < min(150, F.w * .4)).pop() || 10, w = n / to * V.k + 'px'; if ($('enU').style.width != w) { $('enU').style.width = w; $('enU').lastChild.textContent = n + (im ? ' ft' : ' m') }
  endGrid(V);
  $('enZ').hidden = EN.mode != 'map' || all; $('enQi').classList.toggle('no', V.k > endK1() * .99); $('enQo').classList.toggle('no', V.k < endK0() * 1.01); $('enQw').classList.toggle('no', all); $('enF').classList.toggle('all', V.k < endK0() * 1.1);   // (the whole sheet: it has its own north and scale)
}
/* the grid's letters and numbers along the edge of the frame, so that they are there wherever the map has been pushed to; its lines are on the
   sheet itself (36f, owner message 314). Each in the middle of what is seen of its squares */
function endGrid(V) {
  const E = $('enG'), F = V.F; if (E.childElementCount != 2 * GRID_N) { E.textContent = ''; for (let i = 0; i < 2 * GRID_N; i++) E.append(el('i', i < GRID_N ? 'x' : 'y', i < GRID_N ? GRID_A[i] : '' + (i - GRID_N + 1))) }
  [...E.children].forEach((b, n) => {
    const x = n < GRID_N, i = n % GRID_N, w = i * GRID_M - INK_SHEET, lo = x ? F.x : F.y, hi = lo + (x ? F.w : F.h), p = x ? V.X(w) : V.Y(w), q = p + GRID_M * V.k, a = max(lo, p), c = min(hi, q), m = max(a + 8, lo + 32), n_ = min(c - 8, hi - (x ? 10 : 48)), off = m > n_;/* (clear of the corner, where a letter and a number would meet, and of the scale) */ if (b.hidden != off) b.hidden = off;
    if (!off) b.style[x ? 'left' : 'top'] = (clamp((a + c) / 2, m, n_) - lo).toFixed(1) + 'px';
  });
}
/* the map shows the whole night, as it opened */
/* the scale the sheet is drawn at: as the night opened, or a few times the whole sheet, so that there it is still a drawing and not a grey cloth. Any other view is the same
   drawing, bigger or smaller (owner message 422) */
const endPu = V => { V.pu ||= V.k / min(EN.V0.k, max(endK0() * 3.5, EN.V0.k / 2.5/* (a short night seen from near: not all of it big) */)); return V };
const endAt0 = () => EN.V === EN.V0 || abs(EN.V.k / EN.V0.k - 1) < .02 && hypot(EN.V.wx - EN.V0.wx, EN.V.wz - EN.V0.wz) * EN.V.k < 3;
/* how far out it goes: the whole sheet */
const endK0 = () => min(EN.V0.k, min(EN.V0.F.w, EN.V0.F.h) / 2 / INK_SHEET), endK1 = () => max(EN.V0.k, min(EN.V0.k * 12, 9));
function endDraw() {
  if (!EN.R || !EN.V) return; const C = $('enY'), V = endPu(EN.V), o = 1 + 2 * NM_OVER, w = round(V.W * o * EN.q), h = round(V.H * o * EN.q); if (C.width != w || C.height != h) { C.width = w; C.height = h } nmWays(C, V, EN.R, EN.hi, EN.L.flatMap(q => [...q.lv, q.kind == 'dead' && !q.p.ov && !q.p.lv && q.p.how != 'left' && q]).filter(q => q && q.mk && !q.mk.hidden).map(q => ({i: q.i, n: q.old ? q.n : q.p.lvs ? q.p.lvs.length : 0, old: q.old, x: q.sx, y: q.sy, sd: q.i * 13 + (q.old ? q.n * 5 + 2 : 0) + (EN.R.at || 0) % 997})), EN.lf); if (EN.mode == 'map') enMapAt(1, null);
}
/* the paper: made once for a size of the screen, a few rows at a time; until then it is one plain colour */
function endPaper() {
  const [W, H] = enBox(), w = ceil(W / 2.4), h = ceil(H / 2.4), k = w + 'x' + h; if (EN.pk == k) return; EN.pk = k; const it = inkPaperGen(w, h);
  const go = () => setTimeout(() => { if (EN.pk != k || !EN.R) { if (!EN.R) EN.pk = ''; return } if (!endTurn()) return go(); const t = performance.now(); let r; do r = it.next(); while (!r.done && performance.now() - t < 6); endSpent(performance.now() - t, 1); if (!r.done) return go(); r.value.toBlob(b => { if (!b) return; if (EN.pu) URL.revokeObjectURL(EN.pu); document.documentElement.style.setProperty('--enpp', 'url(' + (EN.pu = URL.createObjectURL(b)) + ')') }, 'image/jpeg', .9) }, 12); go();
}
/* a row under the pointer or the keys lights up, and with it that person's way and X on the map */
function endLight(b, i) { b.addEventListener('pointerenter', e => { if (e.pointerType != 'touch' && !EN.g) endHi(i) }); b.addEventListener('pointerleave', e => { if (e.pointerType != 'touch' && EN.hi == i && !EN.g) endHi(-1) }); b.addEventListener('focus', () => { if (DEV != 'touch') endHi(i) }) }
function endHi(i, lf = -1) {
  if (EN.mode != 'map' || EN.hi == i && EN.lf == lf) return; EN.hi = i; EN.lf = lf;
  for (const q of EN.L) { for (const x of [...q.lv, q]) x.mk && x.mk.classList.toggle('on', q.i == i && (lf < 0 || (x.old ? x.n : (q.p.lvs || []).length) == lf)); endLives(q, 1); q.row && q.row.setAttribute('aria-pressed', q.i == i) }
  $('enK').classList.toggle('one', !!EN.L[i] && !EN.L[i].mon); cancelAnimationFrame(EN.raf); EN.raf = requestAnimationFrame(() => fenced('night map', endDraw));
}
/* Somebody who had more than one life: a small button on their row goes through the ways of them on the map, all together, then
   the first, the second and so on, and all together again (owner message 276) */
function endLives(q, say) {
  const n = q.mon ? 0 : (q.p.lvs || []).length + 1; if (!n || !q.row || n < 2 && !(q.p.tr && q.p.tr.length > 3)) return;
  let b = q.lvb; const k = EN.hi == q.i && EN.lf >= 0 ? EN.lf : -1;
  if (!say) {
    const W = q.row.closest('.rwf') || (() => { const w = el('div', 'rwf'); q.row.replaceWith(w); w.append(q.row); return w })(); W.classList.add(n < 2 ? 'rwpath' : 'lvs');
    b = q.lvb = el('button', n < 2 ? 'rwlv one' : 'rwlv'); b.type = 'button'; b.append(el('span'), el('i')); b.lastChild.setAttribute('aria-hidden', 'true'); if (n < 2) b.lastChild.innerHTML = EN_PATH;
    b.onclick = e => { e.stopPropagation(); if (EN.mode != 'map') return; if (n < 2) { endHi(EN.hi == q.i && b.classList.contains('on') ? -1 : q.i); if (EN.hi == q.i) endSee(q); return } const k = EN.hi == q.i ? EN.lf : -1; endHi(q.i, k + 1 < n ? k + 1 : -1); endSee(q) };
    b.addEventListener('focus', () => { if (DEV != 'touch' && EN.hi != q.i) endHi(q.i) }); b.addEventListener('pointerenter', e => { if (e.pointerType != 'touch' && !EN.g && EN.hi != q.i) endHi(q.i) });
    b.addEventListener('pointerleave', e => { if (e.pointerType != 'touch' && !EN.g && EN.lf < 0 && EN.hi == q.i) endHi(-1) });   // (one of their lives stays lit until another row is)
    q.row.after(b);
  }
  if (!b) return; if (n < 2) { const on = EN.hi == q.i; b.firstChild.textContent = 'Path'; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', q.name + ': path on the map'); return } const t = k < 0 ? n + ' lives' : 'Life ' + (k + 1) + ' of ' + n; if (b.firstChild.textContent != t) b.firstChild.textContent = t;
  b.classList.toggle('on', k >= 0); b.setAttribute('aria-label', q.name + ': ' + (k < 0 ? 'show each of the ' + n + ' lives on the map' : t));
}
/* On a touch screen nothing lights up under a pointer, and a tap on a row goes to the person: so each person's row has a button for their
   path (owner message 503). Pressed again, or with a tap on the map, all of them are there as before. */
const EN_PATH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20c9 0 1-8 7-9 4-.700 5-2 5-4"/><circle cx="5" cy="20" r="1.600"/><path d="M14.500 2.500l5 5M19.500 2.500l-5 5"/></svg>';
/* the map shows all of that path: the whole night again if it lies outside, or is too small to follow */
function endSee(q) {
  const V = EN.V, F = V.F, o = (x, z) => { const a = V.X(x), b = V.Y(z); return a < F.x || b < F.y || a > F.x + F.w || b > F.y + F.h }; let off = V.k < EN.V0.k * .8;
  for (const e of nmLives(q.p)) for (let i = 0, t = e.tr || []; i + 1 < t.length && !off; i += 2) off = o(t[i], t[i + 1]); if (off && !endAt0()) { EN.nr = null; endWhole() }
}
/* ---------- moving the map ---------- */
/* the middle of the frame stays where the frame shows nothing past the sheet, or past what the night itself takes up */
function endKeep(k, wx, wz) {
  const A = EN.V0, F = A.F, fx = F.x + F.w / 2 - A.W / 2, fy = F.y + F.h / 2 - A.H / 2, keep = (v, c, h0, h) => { const a = min(-INK_SHEET, c - h0) + h, b = max(INK_SHEET, c + h0) - h; return a > b ? (a + b) / 2 : clamp(v, a, b) };
  return [keep(wx + fx / k, A.wx + fx / A.k, F.w / 2 / A.k, F.w / 2 / k) - fx / k, keep(wz + fy / k, A.wz + fy / A.k, F.h / 2 / A.k, F.h / 2 / k) - fy / k];
}
/* k px a metre with (wx, wz) in the middle (mid: of the free part, not of the screen), kept to the sheet */
function endMove(k, wx, wz, mid) {
  const A = EN.V0; if (!A || EN.mode != 'map') return; const F = A.F, fx = F.x + F.w / 2 - A.W / 2, fy = F.y + F.h / 2 - A.H / 2; k = clamp(k, endK0(), endK1()); if (!isFinite(k + wx + wz)) return;
  if (mid) { wx -= fx / k; wz -= fy / k }
  [wx, wz] = endKeep(k, wx, wz);
  EN.V = nmAt(F, A.W, A.H, k, wx, wz); endBest();
  /* at rest: the ways at once, the land anew when it has become too coarse or ends in the picture */
  clearTimeout(EN.zt); EN.zt = setTimeout(endRest, 160); if (EN.mv) return; EN.mv = requestAnimationFrame(() => { EN.mv = 0; if (EN.R && EN.V && EN.mode == 'map') fenced('night map', () => { enMapAt(1, null); endMarks() }) });
}
function endRest() {
  if (!EN.R || !EN.V || EN.mode != 'map') return; if (EN.pts.size) { EN.zt = setTimeout(endRest, 160); return } fenced('night map', endDraw);
  const V = EN.V, o = EN.ik || EN.V0, r = V.k / o.k, F = V.F, a = [V.wx + (F.x - V.W / 2) / V.k, V.wz + (F.y - V.H / 2) / V.k], b = [a[0] + F.w / V.k, a[1] + F.h / V.k];
  /* the whole sheet or nearly: that one is on its way already (or begins now), and nothing else is drawn */
  if (V.k < endK0() * 1.2 && !EN.all && EN.V0.k > endK0() * 1.02) { nmStop(); endSheet(); return }
  if (r > 1.2 || r < .83 || a[0] < o.x0 || a[1] < o.z0 || b[0] > o.x0 + o.w || b[1] > o.z0 + o.h) { EN.ik = V; endInk() }
}
/* nearer or further round the point (x, y) of the screen */
function endZoom(f, x, y) { const V = EN.V; if (!V) return; const k = clamp(V.k * f, endK0(), endK1()), u = (x - V.W / 2) * (1 / V.k - 1 / k), v = (y - V.H / 2) * (1 / V.k - 1 / k); endMove(k, V.wx + u, V.wz + v) }
function endWhole() { if (EN.V0) endMove(EN.V0.k, EN.V0.wx, EN.V0.wz) }

/* ---------- going there ---------- */
const enCan = q => !!(q && q.e && q.e.rig && q.e.rig.w && q.e.rig.w.pel);
function endPick(i) {
  const q = EN.L[i]; if (!q || EN.cut) return;
  if (!enCan(q)) { const same = EN.hi == i; if (EN.mode == 'map') { endHi(-1); if (!same || DEV != 'touch') endHi(i) } return }   // nothing there to see but their way: that is lit
  if (EN.mode == 'fly' && EN.at == i) return;
  endHi(i); EN.from = EN.at; EN.at = RS.f = i; endWho(q);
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
  const land = () => { endMode('map'); EN.hi = EN.lf = -1; endHi(back); if (DEV != 'touch' && EN.L[back] && EN.L[back].row) EN.L[back].row.focus({preventScroll: false}) };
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
  EN.mode = m; const E = $('end').classList; E.toggle('fly', m == 'fly'); E.toggle('thumb', TOUCH || TOUCH0 || navigator.maxTouchPoints > 0); $('enQ').hidden = m != 'map'; $('enZ').hidden = m != 'map' || !EN.V || endAt0(); if (m != 'map') EN.g = null; E.toggle('look', m == 'look' || m == 'fly' && EN.at >= 0); $('enL').hidden = !(m == 'look' || m == 'fly' && EN.at >= 0);
  const many = EN.L.filter(enCan).length > 1; $('enP').hidden = $('enN').hidden = !(many && (m == 'look' || m == 'fly' && EN.at >= 0)); $('enB').hidden = $('enL').hidden;
  if (!$('enL').hidden) endFit();
  if (m != 'map' && document.activeElement && $('end').contains(document.activeElement) && !$('enL').contains(document.activeElement) && !document.activeElement.closest('.row')) document.activeElement.blur();
}
/* who it is, how it went for them and a few numbers, in one quiet line. Their name opens their profile (95-friends' buttons on the row) */
function endWho(q) {
  const N = $('enW'), P = q.row && q.row.closest('.rwf'), pb = P && P.querySelector('.rwp'), R = EN.R, f = q.mon ? monFate(q.p) : fate(q.p, R);
  N.textContent = q.name + (q.p.id == R.me ? ' (you)' : ''); frName(N, ((FR.res || []).find(r => r.w === P) || {}).fc); N.disabled = !pb; N.onclick = () => { const b = q.row && q.row.closest('.rwf'), x = b && b.querySelector('.rwp'); x && x.click() };
  EN.say = [f, ...(q.mon ? monStats(q.p) : resStats(q.p)).filter(s => s[1]).slice(0, enUp() ? 2 : 3).map(s => s[0] + ' ' + s[1])]; endFit();
}
/* (as many of the numbers as fit on the line) */
function endFit() { const E = $('enT'), L = EN.say || []; for (let n = L.length; n > 0; n--) { E.textContent = L.slice(0, n).join('  ·  '); if (E.offsetHeight < 30) break } }
/* less motion: a short fade instead of the flight */
function endBlink(f) { EN.cut = {t: 0, f} }

/* ---------- every frame ---------- */
/* the sheet as the view has it, or under the flying camera (cam): turned, moved and scaled as the woods below it would be. op: how much
   of it there is: high up all, and coming down the ink gives way to the real woods */
function enMapAt(op, cam) {
  const V = EN.V, E = $('enS').style; if (!V) return; EN.cover = op >= .999 ? 1 : 0; E.opacity = op; E.visibility = op > .002 ? '' : 'hidden'; if (op <= .002) return;
  let k = V.k, ax = V.wx, az = V.wz, y = PI; if (cam) { k = V.H / 2 / (OC.c * enHy()); ax = OC.aim[0]; az = OC.aim[2]; y = OC.y }
  const rx = -cos(y), rz = sin(y), ux = sin(y), uz = cos(y), f = v => v.toFixed(4);
  for (const C of [$('enM'), $('enY')]) { const o = C.inkV; if (!o || C.width < 2) continue; const s = k * o.w / C.width, dx = o.x0 - ax, dz = o.z0 - az; C.style.width = C.width + 'px'; C.style.height = C.height + 'px'; C.style.transform = `matrix(${f(s * rx)},${f(-s * ux)},${f(s * rz)},${f(-s * uz)},${f(V.W / 2 + k * (dx * rx + dz * rz))},${f(V.H / 2 - k * (dx * ux + dz * uz))})` }
}
/* ---------- hands first ----------
   Everything that is made behind the map (the drawing itself, the woods round the bodies, the clothes) is made in turns:
   never while a finger or the wheel is on the page or just was, and after each turn the page has at least as long again
   for itself. Without this it was busy without a pause for as long as a slow phone needed, and the list, the marks and
   the buttons did not answer (owner messages 214 and 216; scripts/test-end-freeze.mjs) */
const ENHAND = {n: new Set(), t: -1e9, next: 0, tn: 0};   // tn: fingers on the glass
const endHands = () => { const d = performance.now() - ENHAND.t; return d < 320 || (ENHAND.n.size || ENHAND.tn) > 0 && d < 4000 };
const endTurn = () => G.phase != 'res' || performance.now() >= ENHAND.next && !endHands() && performance.now() - EN.t0 > 250;
/* (the map itself, for whoever looks at it: it goes on being drawn between one push and the next) */
const endTurnMap = () => endTurn() || G.phase == 'res' && performance.now() >= ENHAND.next && !ENHAND.n.size && !(ENHAND.tn && performance.now() - ENHAND.t < 4000) && performance.now() - ENHAND.t > 90 && performance.now() - EN.t0 > 250;
/* a phone or tablet: the map and its list have the device to themselves. The whole wood used to be drawn out of sight behind the
   map as well, each time holding up every touch until it was done (owner message 356: the map there to see, and nothing on it
   that scrolled or could be pressed). Now no picture is drawn that nobody sees, and the ground round the bodies is made only
   after a while without a touch; what is still missing is made on the way down to somebody */
const endCalm = () => TOUCH0 && performance.now() - max(ENHAND.t, EN.t0) < 2500;
const endSpent = (ms, f = 1.5) => { ENHAND.next = performance.now() + clamp(ms * f, 8, 300) };
for (const [n, d] of [['pointerdown', 1], ['pointermove', 0], ['pointerup', -1], ['pointercancel', -1], ['wheel', 0], ['scroll', 0], ['keydown', 0]]) $('end').addEventListener(n, e => {
  if (d > 0) { if (e.isPrimary) ENHAND.n.clear(); ENHAND.n.add(e.pointerId) } else if (d < 0) ENHAND.n.delete(e.pointerId); if (n == 'pointermove' && !e.buttons && e.pointerType == 'mouse') return; ENHAND.t = performance.now();
}, {capture: true, passive: true});
/* (a finger that scrolls the list is no pointer any more as soon as the browser takes it over, but it is still on the glass) */
for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) $('end').addEventListener(n, e => { ENHAND.tn = e.touches.length; ENHAND.t = performance.now() }, {capture: true, passive: true});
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
  if (endTurn() && !endCalm()) { const t = performance.now(); fenced('kit', kitPump, 5); endSpent(performance.now() - t) }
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
    if (EN.mode == 'look') { const L = EN.L.filter(enCan), i = L.indexOf(q), n = L.length; EN.idle = (EN.idle || 0) + dt; if (EN.idle > .6 && n > 1) for (const o of [L[(i + 1) % n], L[(i + n - 1) % n]]) if (o !== q && !EN.done.has(o.i)) { if (endReady(o, 3)) EN.done.add(o.i); break } } else EN.idle = 0;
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
  if (lit && enCan(lit) && !EN.done.has(lit.i) && (!W || W.q !== lit)) { W = EN.warm = {q: lit, n: 0} }
  if (!W || EN.done.has(W.q.i)) { const L = EN.L.filter(enCan), q = EN.done.size < EN_AHEAD && [L.find(q => q.p.id == EN.R.me), ...L].find(q => q && !EN.done.has(q.i)); W = EN.warm = q ? {q, n: 0} : null }
  if (!W || NMAP.land != 2 || !endTurn() || endCalm()) return W && W.cam ? W.cam : [[EN.V.wx, terrainH(EN.V.wx, EN.V.wz) + 30, EN.V.wz], norm([0, -1, -.02])];
  const t0 = performance.now(), v = endWarm1(W); endSpent(performance.now() - t0); return v;
}
function endWarm1(W) {
  if (!W.cam) { if (!endReady(W.q, 7)) return [add(W.q.e.pos, [0, 20, 0]), norm([0, -1, -.02])]; const S = orbSubject(W.q.e), y = orbBest(S, S.lying ? PI : S.lip ? S.face + PI : W.q.e.yaw + PI + .5, S.d, S.p, 1), D = orbDir(y, S.p); W.cam = [madd(S.a, D, -S.d), D]; W.S = S }
  orbSee(W.S); CAMV.see.meter = W.q; MET.f = 1;   // (how light it is where they lie is measured now, 92f)
  EN.peek = !TOUCH0 && W.n % 3 == 0 && performance.now() > (EN.pkt || 0) ? 1 : 0; if (EN.peek) EN.pkt = performance.now() + 160;
  if (++W.n > 90 || W.n > 9 && !KITQ.jobs.size) { EN.done.add(W.q.i); EN.warm = null }
  return W.cam;
}
function endWarmNow() { const q = EN.L[EN.at]; if (q && q.e) endReady(q, 40) }

/* ---------- hands on it ---------- */
/* (the size of what is seen changes in steps while a phone's bars slide away) */
{ const o = () => { clearTimeout(EN.rz); EN.rz = setTimeout(() => { if (!EN.R || !EN.V) return; const a = (EN.box || []).join(), b = enBox().join(); endSize(); if (a != b || EN.V.W != EN.box[0] || EN.V.H != EN.box[1]) endLayout() }, 80) };
  addEventListener('resize', () => { if (EN.R && EN.V) endLayout() }); if (window.visualViewport) for (const t of ['resize', 'scroll']) visualViewport.addEventListener(t, o);
  /* the keyboard is gone again, and may have left the page pushed up */
  $('end').addEventListener('focusout', () => setTimeout(() => { if (EN.R && !typing(document.activeElement)) { if (window.scrollY) scrollTo(0, 0); o() } }, 300)) }
/* the heading got another line (its font came late, the chat's buttons took their room): the map makes way for it */
if (window.ResizeObserver) { const o = new ResizeObserver(() => { if (!EN.R || !EN.V || EN.mode != 'map' || $('end').hidden) return; endDate(EN.R); if (enUp() && abs(endHead(EN.R) + 12 - EN.V.F.y) > 5) endLayout() }); for (const i of ['ek', 'et', 'es']) o.observe($(i)) }
/* closer (f over 1) or further by the plain buttons: in a fifth of a second, however few pictures the phone makes in it */
function endNear(f) {
  if (!EN.V || EN.mode != 'map') return; const on = EN.nr; EN.nr = {to: clamp((on ? on.to : EN.V.k) * f, endK0(), endK1()), k: EN.V.k, t: performance.now()};
  const go = () => {
    const n = EN.nr, V = EN.V; if (!n || !V || EN.mode != 'map') { EN.nr = null; return } const u = S_calm() ? 1 : min(1, (performance.now() - n.t) / 180), F = V.F;
    endZoom(n.k * pow(n.to / n.k, u) / V.k, F.x + F.w / 2, F.y + F.h / 2); if (u < 1) requestAnimationFrame(go); else EN.nr = null;
  };
  if (!on) go();
}
/* for a thumb (owner message 363): closer, further and the whole night, plain buttons that need nothing but a click. Shown wherever there
   is a touch screen, so that the map can be used even where a phone keeps two fingers for itself */
{ const Q_ = el('div'); Q_.id = 'enQ'; Q_.setAttribute('role', 'group'); Q_.setAttribute('aria-label', 'Map');
  for (const [id, t, d, f] of [['enQi', 'Closer', 'M12 5v14M5 12h14', () => endNear(1.7)], ['enQo', 'Further', 'M5 12h14', () => endNear(1 / 1.7)], ['enQw', 'The whole night', 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5', () => { EN.nr = null; endWhole() }]]) {
    const b = el('button'); b.id = id; b.type = 'button'; b.setAttribute('aria-label', t); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; b.onclick = f; Q_.append(b);
  }
  $('enZ').after(Q_); }
/* One table of the fingers (EN.pts: id -> where) moves the map and turns the view round somebody. One finger (or the mouse) pushes
   the map, two bring it nearer; the second may land anywhere, on an upright phone the map is no higher than a thumb is long. A tap lets
   go of whoever is lit, two quick ones bring that place nearer, or the whole map back.
   The fingers are told twice, as pointer events and as touch events. The touch events say every time which fingers are really down,
   so with them a finger whose lift got lost, or that the browser took over, can not stay in the table (it made every later drag a
   pinch with a ghost); the pointer events are for the mouse, and for a browser without touch events. And the first finger of a
   touch always finds the table empty. */
{ const E = $('end'), P = EN.pts, bg = t => t === E || t === $('enK') || t === $('enL') || t === $('enS') || t === $('enI');
  const free = () => { P.clear(); EN.g = null; EN.src = 0; if (EN.drag) { EN.drag = null; OC.hold = 0 } }; endLoose = free;
  /* (the strip along the sides of a phone is the browser's: a swipe from there goes back a page) */
  const grip = (t, x) => { const w = EN.V ? EN.V.W : innerWidth; return bg(t) && (EN.mode != 'map' || x >= 16 && x <= w - 16) };
  const down = (id, x, y) => {
    if (EN.mode != 'map' && EN.mode != 'look') return; const n = P.size; P.set(id, [x, y, performance.now()]); EN.nr = null;
    if (n) EN.dragged = 1; else { EN.dragged = 0; EN.g = {x, y, t: performance.now()} }
    if (EN.mode == 'look') { EN.drag = 1; OC.hold = 1 }
  };
  const move = (id, x, y, ty) => {
    const p = P.get(id); if (!p) return; const n = performance.now(), dx = x - p[0], dy = y - p[1], dt = max(.008, (n - p[2]) / 1000), two = P.size > 1, L = [...P.values()], q = two && (L[0] === p ? L[1] : L[0]);
    if (EN.mode == 'map' && !(EN.V && EN.g)) return; if (EN.mode == 'map' && !EN.dragged && hypot(x - EN.g.x, y - EN.g.y) < (ty == 'touch' ? 9 : 5)) return;
    const d0 = two ? hypot(p[0] - q[0], p[1] - q[1]) : 0, d1 = two ? hypot(x - q[0], y - q[1]) : 0; p[0] = x; p[1] = y; p[2] = n; EN.dragged = 1; if (two && L.indexOf(p) > 1) return;
    if (EN.mode == 'map') { const V = EN.V, s = two ? 2 : 1; endMove(V.k, V.wx - dx / s / V.k, V.wz - dy / s / V.k); if (d0 > 8 && d1 > 8) endZoom(clamp(d1 / d0, .7, 1.4), (x + q[0]) / 2, (y + q[1]) / 2) }
    else if (EN.mode == 'look') { if (two) { if (d0 > 0 && d1 > 0) orbZoom(clamp(d0 / d1, .8, 1.25)) } else { const [u, v] = lookBy(ty == 'mouse' ? 'kb' : 'touch').map(k => k * .0058); orbTurn(-dx * u, -dy * v, dt) } }
  };
  const lift = (id, lost) => {
    const p = P.get(id); if (!p) return; P.delete(id); if (P.size) return; const g = EN.g, n = performance.now(); EN.g = null;
    if (EN.drag) { if (n - p[2] > 90) OC.vy = OC.vp = 0; EN.drag = null; OC.hold = 0 }
    if (EN.dragged) { setTimeout(() => { EN.dragged = 0 }, 0); return } if (!g || EN.mode != 'map' || lost) return;
    const l = EN.tp; EN.tp = [n, g.x, g.y]; if (l && n - l[0] < 340 && hypot(l[1] - g.x, l[2] - g.y) < 30) { EN.tp = null; !endAt0() ? endWhole() : endZoom(2.6, g.x, g.y) } else endHi(-1);
  };
  const T = e => e.pointerType == 'touch';
  E.addEventListener('pointerdown', e => {
    if (e.isPrimary) free(); if (e.button > 0 || T(e) && EN.src || endZoomed()) return; if (!P.size && !(T(e) ? grip(e.target, e.clientX) : bg(e.target))) return;
    down(e.pointerId, e.clientX, e.clientY); if (e.pointerType == 'mouse' && P.size) try { E.setPointerCapture(e.pointerId) } catch (_) {}
  });
  addEventListener('pointermove', e => { if (T(e) && EN.src) return; if (e.pointerType == 'mouse' && !e.buttons) { if (P.has(e.pointerId)) free(); return } move(e.pointerId, e.clientX, e.clientY, e.pointerType) });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (!(T(e) && EN.src)) lift(e.pointerId, t == 'pointercancel') });
  const id = t => 't' + t.identifier, real = (e, lost) => { for (const k of [...P.keys()]) if (![...e.touches].some(t => id(t) == k)) lift(k, lost) };
  E.addEventListener('touchstart', e => {
    if (endZoomed()) return; const L = [...e.changedTouches].filter(t => E.contains(t.target));
    if (!EN.src) { if (!L.some(t => grip(t.target, t.clientX))) return; EN.src = 1; P.clear() }
    real(e); for (const t of L) if (!P.has(id(t))) down(id(t), t.clientX, t.clientY);
  }, {passive: true});
  E.addEventListener('touchmove', e => { if (!EN.src) return; real(e, 1); for (const t of e.changedTouches) move(id(t), t.clientX, t.clientY, 'touch') }, {passive: true});
  for (const t of ['touchend', 'touchcancel']) E.addEventListener(t, e => { if (!EN.src) return; real(e, t == 'touchcancel'); if (!e.touches.length) { P.clear(); EN.src = 0 } }, {passive: true});
  $('enZ').onclick = endWhole;
  /* (some WebKit browsers tell a finger's push once more as a wheel: that is no wheel) */
  let tt = -1e9; for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) E.addEventListener(t, () => { tt = performance.now() }, {passive: true}); const echo = () => performance.now() - tt < 700;
  E.addEventListener('wheel', e => { if (EN.mode == 'map' && EN.V && bg(e.target) && !echo()) endZoom(exp(-clamp(e.deltaY, -120, 120) * .0022), e.clientX, e.clientY) }, {passive: true});
  E.addEventListener('wheel', e => { if (EN.mode == 'look' && !echo() && !(e.target.closest && e.target.closest('.rp'))) orbZoom(exp(clamp(e.deltaY, -120, 120) * .0016)) }, {passive: true});
  $('enP').onclick = () => endStep(-1); $('enN').onclick = () => endStep(1); $('enB').onclick = () => endUp();
  $('enB').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2.500 6 2.500 6-2.500v14.500l-6 2.500-6-2.500-6 2.500zM9 3.500v14.500M15 6v14.500"/></svg><span>Map</span>'; }
const endLooking = () => G.phase == 'res' && !$('end').hidden && (EN.mode == 'look' || EN.mode == 'fly') && EN.at >= 0;
/* (something of the menus over the results takes the keys itself: a profile, a question, the chat) */
const endFree_ = () => !DLG.on && ['fr', 'set', 'ach', 'news', 'more', 'how', 'adv', 'chP'].every(i => !$(i) || $(i).hidden);
addEventListener('keydown', e => {
  if (G.phase != 'res' || EN.mode != 'map' || !EN.V || $('end').hidden || !endFree_() || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  const z = /^(Equal|NumpadAdd)$/.test(e.code) ? 1.4 : /^(Minus|NumpadSubtract)$/.test(e.code) ? 1 / 1.4 : 0, F = EN.V.F; if (z) endZoom(z, F.x + F.w / 2, F.y + F.h / 2); else if (/^(Digit0|Numpad0)$/.test(e.code)) endWhole();
});
addEventListener('keydown', e => {
  if (!endLooking() || !endFree_() || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.code, n = c == 'ArrowRight' || bindHas('kb', 'right', c) ? 1 : c == 'ArrowLeft' || bindHas('kb', 'left', c) ? -1 : 0, z = c == 'ArrowUp' || bindHas('kb', 'fwd', c) ? .86 : c == 'ArrowDown' || bindHas('kb', 'back', c) ? 1.16 : 0;
  if (n) { if (!e.repeat) endStep(n) } else if (z) orbZoom(z); else if (c == 'Escape' || c == 'Backspace' || c == 'KeyM') endUp(); else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
/* the Back button (98-back): from a body to the map first */
function endBack() { if (!endLooking() || !endFree_()) return false; endUp(); return true }
/* the map has the right stick: the list beside it must not scroll along (97b-nav asks; owner message 423) */
const endPushes = () => G.phase == 'res' && EN.mode == 'map' && !!EN.V && !$('end').hidden && endFree_();
/* the controller: while looking at someone the sticks and the shoulders are the camera's (86 padPoll) */
function endPad(B, was, g, a, b, dt) {
  /* on the map the right stick pushes it and the triggers bring it nearer; the rest is the list's */
  if (endPushes()) { const T = i => g.buttons[i] ? max(g.buttons[i].value || 0, g.buttons[i].pressed ? 1 : 0) : 0, V = EN.V, z = T(7) - T(6), F = V.F; if (abs(z) > .08) endZoom(exp(z * 1.8 * dt), F.x + F.w / 2, F.y + F.h / 2); if (b[0] || b[1]) endMove(EN.V.k, EN.V.wx + b[0] * 420 * dt / V.k, EN.V.wz + b[1] * 420 * dt / V.k); return false }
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
/* a few birds: the first light has them, the night has not */
function endBirds(dt) {
  if (!auLive()) return;
  { const w = wxAt(), p = CAMV.pos; if (w.wet > .2 && w.r < .25 && random() < dt * 1.3 * w.wet * (1 - canopyAt(p[0], p[2]))) { const a = random() * TAU, r = 1.5 + random() * 7; sfx('drip', [p[0] + cos(a) * r, terrainH(p[0], p[2]) + 1, p[2] + sin(a) * r], .3 + .5 * random()) } }   // (the trees still drip after a wet night)
  EN.bird = (EN.bird ?? 1.5) - dt; if (EN.bird > 0) return; EN.bird = .7 + random() * 3.2;
  const p = CAMV.pos, a = random() * TAU, d = 14 + random() * 45; sfx('bird', [p[0] + cos(a) * d, terrainH(p[0], p[2]) + 7 + random() * 9, p[2] + sin(a) * d], .5 + random() * .5);
}
