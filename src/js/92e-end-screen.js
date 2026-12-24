/* ===== The end of the night: the map first, then each of them where they are (docs/work/end-of-night.md) =====
   After the sunrise the results open on the map of the night, black ink on old paper (92b), with a mark for everyone: an
   X where they died, a ring where they lived, an arrow where they got out, claws for a monster. No names on it: those are
   in the list beside it (below it on an upright phone). The map can be pushed about and brought nearer. A mark or a row
   lights up first (its way firm, the rest faint); pressed again (a mouse has it lit already) the camera leaves the map: the
   ink gives way to the real woods from above, and in one move it comes down through the trees to them, where and how
   they really lie (92c). There you can turn round them
   (92d, the same camera as spectating), go to the next one, or back up to the map.
   EN.mode: 'map', 'fly' (up, down or across) or 'look'. EN.at is who it is at or on the way to, EN.hi who is lit up. */
const EN = {mode: '', L: [], hi: -1, at: -1, V: null, key: '', cover: 0, peek: 0, warm: null, cut: null, drag: null, R: null, from: -1, pts: new Map(), g: null};
const EN_FOV = .5;
const enUp = () => innerWidth / innerHeight < .8, enHy = () => EN_FOV * (innerWidth < innerHeight ? 1.18 : 1);
/* how far above the ground the drawn map gives way to the real woods: where this quality still draws real trees */
const enHand = () => { const l = max(Q.l1, EN_TREES); return [l * .5, l * .92] };
/* (on low the woods are real for only a few steps: from the air, where few of them are in the picture, they are real as far
   as this, or the drawing would have to be shown from below the treetops) */
const EN_TREES = 60, enTrees = () => EN.mode == 'fly' && OC.c > Q.l1 * .4 ? max(Q.l1, EN_TREES) : 0;

/* ---------- opening and closing ---------- */
function endOpen(R, hist) {
  EN.t0 = performance.now(); EN.stuck = EN.lit = 0; nmClean(R);
  EN.R = R; EN.hi = EN.at = EN.from = -1; EN.pts.clear(); EN.g = null; EN.mode = 'map'; EN.cut = null; EN.warm = null; EN.done = new Set(); OC.fly = null; OC.on = 0;
  EN.L = [...R.P.map((p, i) => ({p, i, mon: 0, name: cleanName(p.n) || 'Someone', kind: p.out ? 'out' : p.ok ? 'live' : 'dead'})),
    ...R.M.map((p, i) => ({p, i: R.P.length + i, mon: 1, name: cleanName(p.n) || monName(p.sk ?? i, R.M.length), kind: p.ok ? 'live' : 'dead'}))];
  endPlaces();
  const rows = $('tbl').querySelectorAll('.rw');
  EN.L.forEach((q, i) => {
    const b = rows[i]; if (!b) return; q.row = b; b.insertAdjacentHTML('afterbegin', '<i class="eng">' + enGlyph(q) + '</i>');
    endLight(b, i); b.onclick = () => endPick(i);   // (a row goes there at once, with a finger too)
  });
  const K = $('enK'); K.textContent = ''; EN.lead = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); EN.lead.setAttribute('class', 'enj'); EN.lead.append(document.createElementNS('http://www.w3.org/2000/svg', 'path')); K.append(EN.lead);
  for (const q of EN.L) {
    if (!q.at) { q.mk = null; continue }
    const b = q.mk = el('button', 'enm ' + q.kind + (q.mon ? ' mon' : '')); b.type = 'button'; b.innerHTML = enGlyph(q); b.append(enJot(q));
    b.setAttribute('aria-label', q.name + ', ' + (q.mon ? monFate(q.p) : fate(q.p, R)).toLowerCase()); endLight(b, q.i); b.onclick = () => endTap(q.i); K.append(b);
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
/* what happened to them, jotted beside the mark: a word or two and the time, never a name (owner message 214) */
const EN_HOW = {head: 'HEAD BITTEN OFF', half: 'TORN IN HALF', neck: 'THROAT', bled: 'BLED OUT', bledA: 'BLED OUT', bledL: 'BLED OUT', claw: 'CLAWED', ram: 'TRAMPLED', stomp: 'SKULL CRUSHED', crush: 'CRUSHED', fell: 'FELL', limb: 'HIT A BRANCH', shot: 'SHOT', drowned: 'DROWNED', left: 'GONE'};
function enNote(q) {
  const p = q.p, t = v => v > 0 ? ' ' + clk(v) : ''; if (q.mon) return p.lv ? 'GONE' : q.kind == 'dead' ? 'KILLED IT' + t(p.at) : 'STILL OUT THERE';
  return q.kind == 'out' ? 'GOT OUT' + t(p.out) : q.kind == 'live' ? p.lb && p.lb.some(v => v === 0) ? 'ALIVE. BARELY' : 'ALIVE' : (p.ov ? 'OVER THE EDGE' : EN_HOW[p.how] || (/^m/.test(p.how || '') ? 'BEATEN' : /^t_/.test(p.how || '') ? 'STRUCK DOWN' : 'DEAD')) + t(p.at);
}
function enJot(q) {
  const t = enNote(q), h = enUp() || innerHeight < 500 ? 8 : 9.5, R = enPath(); inkWrite(R, t, 3, 3, h, h * .15, q.i * 5 + 2); q.nw = inkWide(t, h) + 6; q.nh = h + 6;
  const s = el('i', 'enj1'); s.innerHTML = `<svg width="${q.nw.toFixed(1)}" height="${q.nh.toFixed(1)}" aria-hidden="true"><path class="o" d="${R.d}"/><path d="${R.d}"/></svg>`; q.note = s; return s;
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
function endShut() { if (!EN.R) return; EN.R = null; NMAP.job++; EN.cut = null; EN.peek = 0; EN.L = []; EN.V = EN.V0 = null; clearTimeout(EN.zt); EN.mode = ''; EN.cover = 0; EN.key = EN.hk = EN.at_ = ''; NMAP.job++; NMAP.land = 0; for (const i of ['enM', 'enY']) $(i).width = $(i).height = 1; $('enK').textContent = ''; OC.fly = null; OC.on = 0; CAMV.nearR = 1.15 }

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
  const W = innerWidth, H = innerHeight, F = endFree(), key = [R.at, W, H, F.x, F.y, F.w, F.h, G.worldCode].join(); if (EN.key == key) return;
  EN.key = key; if (EN.at_ != R.at) { EN.at_ = R.at; NMAP.land = 0 }   // (another size of the same night: the old drawing stays until the new one is there)
  EN.V = EN.V0 = nmView(R, F, W, H); EN.ik = null; endInk();
}
/* the drawing for the view the map is in now. q: pixels of it to a pixel of the page */
function endInk() {
  const V = EN.V, o = 1 + 2 * NM_OVER, q = min(devicePixelRatio || 1, 2, sqrt((Q === QUAL.low ? 1.7e6 : 3.2e6) / (V.W * V.H * o * o))); EN.q = q;
  nmLand(V, round(V.W * o * q), round(V.H * o * q), q, (cv, first) => { NMAP.land = 2; if (first || !EN.R) return; cv.id = 'enM'; $('enM').replaceWith(cv); if (EN.mode == 'map') enMapAt(1, null) });
  enMapAt(EN.mode == 'map' || !EN.mode ? 1 : 0, null);
}
function endLayout(first) {
  const R = EN.R; if (!R) return; endDate(R); endLand(R); endPaper();
  const F = EN.V.F, f = $('enF').style; f.left = F.x + 'px'; f.top = F.y + 'px'; f.width = F.w + 'px'; f.height = F.h + 'px';
  $('enI').style.setProperty('--clip', `inset(${F.y}px ${EN.V.W - F.x - F.w}px ${EN.V.H - F.y - F.h}px ${F.x}px)`);
  $('enZ').style.left = F.x + 9 + 'px'; $('enZ').style.top = F.y + 9 + 'px'; $('enH').style.left = F.x + F.w / 2 + 'px'; $('enH').style.top = F.y + F.h - 36 + 'px';
  endMarks(1); endDraw(); if (EN.mode == 'map' || first) enMapAt(1, null);
}
/* the marks at their places in the view as it is; with the map brought nearer, those outside its frame are not there */
function endMarks(fan) {
  const V = EN.V, F = V.F, all = endAt0(), L = []; let d = '';
  for (const q of EN.L) {
    if (!q.mk) continue; q.sx = V.X(q.at[0]); q.sy = V.Y(q.at[1]); if (all) { q.sx = clamp(q.sx, F.x, F.x + F.w); q.sy = clamp(q.sy, F.y, F.y + F.h) }
    const inn = q.sx >= F.x - 2 && q.sy >= F.y - 2 && q.sx <= F.x + F.w + 2 && q.sy <= F.y + F.h + 2; if (q.mk.hidden == inn) q.mk.hidden = !inn; if (inn) L.push(q);
  }
  nmFan(L, 38, F);
  for (const q of L) {
    q.mk.style.left = q.mx + 'px'; q.mk.style.top = q.my + 'px';
    /* a mark that had to make room for others: a fine line to where it belongs */
    const x = q.mx - q.sx, y = q.my - q.sy, l = hypot(x, y); if (l > 13) d += `M${(q.sx - 1.6).toFixed(1)} ${q.sy.toFixed(1)}a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M${q.sx.toFixed(1)} ${q.sy.toFixed(1)}L${(q.sx + x * (1 - 11 / l)).toFixed(1)} ${(q.sy + y * (1 - 11 / l)).toFixed(1)}`;
  }
  EN.lead.firstChild.setAttribute('d', d);
  EN.B = [];
  /* the words beside the marks: on whichever side there is room, the side they had if they can; none where there is none */
  const B = [[F.x + F.w - 46, F.y, 46, 74], [F.x, F.y + F.h - 34, min(170, F.w * .5), 34], ...L.map(q => [q.mx - 14, q.my - 14, 28, 28])], hit = (x, y, w, h) => x < F.x + 2 || y < F.y + 2 || x + w > F.x + F.w - 2 || y + h > F.y + F.h - 2 || B.some(b => x < b[0] + b[2] && b[0] < x + w && y < b[1] + b[3] && b[1] < y + h);
  for (const q of L) {
    const w = q.nw, h = q.nh, O = [[15, -h / 2], [-15 - w, -h / 2], [-w / 2, 15], [-w / 2, -15 - h], [11, 9], [-11 - w, 9], [11, -9 - h], [-11 - w, -9 - h]]; let n = q.nt != null && !hit(q.mx + O[q.nt][0], q.my + O[q.nt][1], w, h) ? q.nt : O.findIndex(o => !hit(q.mx + o[0], q.my + o[1], w, h));
    EN.B = B; const s = q.note.style; if (n >= 0) { q.nt = n; B.push([q.mx + O[n][0], q.my + O[n][1], w, h]); s.transform = `translate(${O[n][0]}px,${O[n][1]}px)`; s.visibility = '' } else { q.nt = null; s.visibility = 'hidden' }
  }
  /* the scale: a round length that fits */
  const im = S.units != 'met', to = im ? 3.28084 : 1, n = [10, 20, 50, 100, 200, 500, 1000, 2000].filter(n => n / to * V.k < min(150, F.w * .4)).pop() || 10, w = n / to * V.k + 'px'; if ($('enU').style.width != w) { $('enU').style.width = w; $('enU').lastChild.textContent = n + (im ? ' ft' : ' m') }
  $('enZ').hidden = EN.mode != 'map' || all; $('enF').classList.toggle('all', V.k < endK0() * 1.1);   // (the whole sheet: it has its own north and scale)
}
/* the map shows the whole night, as it opened */
const endAt0 = () => EN.V === EN.V0 || abs(EN.V.k / EN.V0.k - 1) < .02 && hypot(EN.V.wx - EN.V0.wx, EN.V.wz - EN.V0.wz) * EN.V.k < 3;
/* how far out it goes: the whole sheet */
const endK0 = () => min(EN.V0.k, min(EN.V0.F.w, EN.V0.F.h) / 2 / INK_SHEET), endK1 = () => max(EN.V0.k, min(EN.V0.k * 12, 9));
function endDraw() {
  if (!EN.R || !EN.V) return; const C = $('enY'), V = EN.V, o = 1 + 2 * NM_OVER, w = round(V.W * o * EN.q), h = round(V.H * o * EN.q); if (C.width != w || C.height != h) { C.width = w; C.height = h } nmWays(C, V, EN.R, EN.hi, EN.L.filter(q => q.kind == 'dead' && q.mk && !q.mk.hidden && !q.p.ov && !q.p.lv && q.p.how != 'left').map(q => ({i: q.i, x: q.mx, y: q.my, sd: q.i * 13 + (EN.R.at || 0) % 997})), EN.B); if (EN.mode == 'map') enMapAt(1, null);
}
/* the paper: made once for a size of the screen, a few rows at a time; until then it is one plain colour */
function endPaper() {
  const w = ceil(innerWidth / 2.4), h = ceil(innerHeight / 2.4), k = w + 'x' + h; if (EN.pk == k) return; EN.pk = k; const it = inkPaperGen(w, h);
  const go = () => setTimeout(() => { if (EN.pk != k || !EN.R) { if (!EN.R) EN.pk = ''; return } if (!endTurn()) return go(); const t = performance.now(); let r; do r = it.next(); while (!r.done && performance.now() - t < 6); endSpent(performance.now() - t, 1); if (!r.done) return go(); r.value.toBlob(b => { if (!b) return; if (EN.pu) URL.revokeObjectURL(EN.pu); document.documentElement.style.setProperty('--enpp', 'url(' + (EN.pu = URL.createObjectURL(b)) + ')') }, 'image/jpeg', .9) }, 12); go();
}
/* a mark and its row light up together, whichever of them the pointer, a finger or the keys are on */
function endLight(b, i) { b.addEventListener('pointerenter', e => { if (e.pointerType != 'touch' && !EN.g) endHi(i) }); b.addEventListener('pointerleave', e => { if (e.pointerType != 'touch' && EN.hi == i && !EN.g) endHi(-1) }); b.addEventListener('focus', () => { if (DEV != 'touch') endHi(i) }) }
function endHi(i) {
  if (EN.mode != 'map' || EN.hi == i) return; EN.hi = i;
  for (const q of EN.L) { q.mk && q.mk.classList.toggle('on', q.i == i); q.row && q.row.setAttribute('aria-pressed', q.i == i) }
  $('enK').classList.toggle('one', i >= 0); endSay(); cancelAnimationFrame(EN.raf); EN.raf = requestAnimationFrame(() => fenced('night map', endDraw));
}
/* a mark or a row pressed. With a finger the first press lights it (their way through the night, and where they are, if the
   map is near somewhere else), the second goes there; whoever is lit already (by a mouse or the keys) is gone to at once */
function endTap(i) {
  const q = EN.L[i]; if (!q || EN.dragged) return; if (EN.mode != 'map' || DEV != 'touch' || EN.hi == i) { endPick(i); return }
  endHi(i); if (q.mk && q.mk.hidden) endMove(EN.V.k, q.at[0], q.at[1], 1);
}
/* what a second press does, in one line under the map (touch only: a mouse and keys go there with the first) */
function endSay() { const q = EN.L[EN.hi], e = $('enH'), t = q && DEV == 'touch' ? enCan(q) ? 'Tap again to go there' : 'Only the way they went is left' : ''; if (e.textContent != t) e.textContent = t; e.hidden = !t }

/* ---------- moving the map ---------- */
/* k px a metre with (wx, wz) in the middle (mid: of the free part, not of the screen), kept to the sheet */
function endMove(k, wx, wz, mid) {
  const A = EN.V0; if (!A || EN.mode != 'map') return; const F = A.F, fx = F.x + F.w / 2 - A.W / 2, fy = F.y + F.h / 2 - A.H / 2; k = clamp(k, endK0(), endK1()); if (!isFinite(k + wx + wz)) return;
  if (mid) { wx -= fx / k; wz -= fy / k }
  /* the middle of the frame stays where the frame shows nothing past the sheet, or past what the night itself takes up */
  const keep = (v, c, h0, h) => { const a = min(-INK_SHEET, c - h0) + h, b = max(INK_SHEET, c + h0) - h; return a > b ? (a + b) / 2 : clamp(v, a, b) };
  wx = keep(wx + fx / k, A.wx + fx / A.k, F.w / 2 / A.k, F.w / 2 / k) - fx / k; wz = keep(wz + fy / k, A.wz + fy / A.k, F.h / 2 / A.k, F.h / 2 / k) - fy / k;
  EN.V = nmAt(F, A.W, A.H, k, wx, wz); 
  /* at rest: the ways at once, the land anew when it has become too coarse or ends in the picture */
  clearTimeout(EN.zt); EN.zt = setTimeout(endRest, 160); if (EN.mv) return; EN.mv = requestAnimationFrame(() => { EN.mv = 0; if (EN.R && EN.V && EN.mode == 'map') fenced('night map', () => { enMapAt(1, null); endMarks() }) });
}
function endRest() {
  if (!EN.R || !EN.V || EN.mode != 'map') return; if (EN.pts.size) { EN.zt = setTimeout(endRest, 160); return } fenced('night map', endDraw);
  const V = EN.V, o = EN.ik || EN.V0, r = V.k / o.k, F = V.F, a = [V.wx + (F.x - V.W / 2) / V.k, V.wz + (F.y - V.H / 2) / V.k], b = [a[0] + F.w / V.k, a[1] + F.h / V.k];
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
  EN.mode = m; const E = $('end').classList; E.toggle('fly', m == 'fly'); $('enZ').hidden = m != 'map' || !EN.V || endAt0(); if (m != 'map') { EN.g = null; $('enH').hidden = true } else endSay(); E.toggle('look', m == 'look' || m == 'fly' && EN.at >= 0); $('enL').hidden = !(m == 'look' || m == 'fly' && EN.at >= 0);
  const many = EN.L.filter(enCan).length > 1; $('enP').hidden = $('enN').hidden = !(many && (m == 'look' || m == 'fly' && EN.at >= 0)); $('enB').hidden = $('enL').hidden;
  if (!$('enL').hidden) endFit();
  if (m != 'map' && document.activeElement && $('end').contains(document.activeElement) && !$('enL').contains(document.activeElement) && !document.activeElement.closest('.row')) document.activeElement.blur();
}
/* who it is, how it went for them and a few numbers, in one quiet line. Their name opens their profile (95-friends' buttons on the row) */
function endWho(q) {
  const N = $('enW'), P = q.row && q.row.closest('.rwf'), pb = P && P.querySelector('.rwp'), R = EN.R, f = q.mon ? monFate(q.p) : fate(q.p, R);
  N.textContent = q.name + (q.p.id == R.me ? ' (you)' : ''); N.disabled = !pb; N.onclick = () => { const b = q.row && q.row.closest('.rwf'), x = b && b.querySelector('.rwp'); x && x.click() };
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
const ENHAND = {n: new Set(), t: -1e9, next: 0};
const endHands = () => { const d = performance.now() - ENHAND.t; return d < 320 || ENHAND.n.size > 0 && d < 4000 };
const endTurn = () => G.phase != 'res' || performance.now() >= ENHAND.next && !endHands() && performance.now() - EN.t0 > 250;
const endSpent = (ms, f = 1.5) => { ENHAND.next = performance.now() + clamp(ms * f, 8, 300) };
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
  if (!W || NMAP.land != 2 || !endTurn()) return W && W.cam ? W.cam : [[EN.V.wx, terrainH(EN.V.wx, EN.V.wz) + 30, EN.V.wz], norm([0, -1, -.02])];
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
{ const E = $('end'), bg = t => t === E || t === $('enK') || t === $('enL') || t === $('enS') || t === $('enI');
  /* on the map: one finger (or the mouse) pushes it, two bring it nearer; it does not matter whether they are on a mark. A tap on
     bare paper lets go of whoever is lit, two quick ones bring that place nearer, or the whole map back */
  E.addEventListener('pointerdown', e => { EN.dragged = 0; if (EN.mode != 'map' || e.button > 0 || !(bg(e.target) || e.target.closest && e.target.closest('.enm'))) return; if (!EN.pts.size) EN.g = {x: e.clientX, y: e.clientY, t: performance.now(), on: !bg(e.target)}; EN.pts.set(e.pointerId, [e.clientX, e.clientY]); if (EN.pts.size > 1) EN.dragged = 1; EN.pd = 0 });
  addEventListener('pointermove', e => {
    const p = EN.pts.get(e.pointerId); if (!p || !EN.g || EN.mode != 'map' || !EN.V) return; if (e.pointerType == 'mouse' && !e.buttons) { EN.pts.clear(); EN.g = null; return }
    if (!EN.dragged && hypot(e.clientX - EN.g.x, e.clientY - EN.g.y) < (e.pointerType == 'touch' ? 9 : 5)) return; EN.dragged = 1; const V = EN.V;
    if (EN.pts.size == 1) { const x = V.wx - (e.clientX - p[0]) / V.k, z = V.wz - (e.clientY - p[1]) / V.k; p[0] = e.clientX; p[1] = e.clientY; endMove(V.k, x, z); return }
    const mid = () => { const [a, b] = [...EN.pts.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, hypot(a[0] - b[0], a[1] - b[1])] }, a = mid(); p[0] = e.clientX; p[1] = e.clientY; const b = mid();
    endMove(V.k, V.wx - (b[0] - a[0]) / V.k, V.wz - (b[1] - a[1]) / V.k); if (a[2] > 8 && b[2] > 8) endZoom(clamp(b[2] / a[2], .7, 1.4), b[0], b[1]);
  });
  const off = e => {
    if (!EN.pts.delete(e.pointerId) || EN.pts.size) return; const g = EN.g; EN.g = null; if (!g || EN.mode != 'map' || e.type == 'pointercancel') return;
    if (EN.dragged) { setTimeout(() => { EN.dragged = 0 }, 0); return }
    if (g.on) return; const n = performance.now(), l = EN.tp; EN.tp = [n, g.x, g.y]; if (l && n - l[0] < 340 && hypot(l[1] - g.x, l[2] - g.y) < 30) { EN.tp = null; !endAt0() ? endWhole() : endZoom(2.6, g.x, g.y) } else endHi(-1);
  };
  addEventListener('pointerup', off); addEventListener('pointercancel', off); $('enZ').onclick = endWhole;
  E.addEventListener('wheel', e => { if (EN.mode == 'map' && EN.V && (bg(e.target) || e.target.closest('.enm'))) endZoom(exp(-clamp(e.deltaY, -120, 120) * .0022), e.clientX, e.clientY) }, {passive: true});
  E.addEventListener('pointerdown', e => {
    if (!bg(e.target)) return; orbPinch.down(e); if (EN.mode == 'map') return;
    if (EN.mode != 'look' || EN.drag) return; EN.drag = {id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now()}; OC.hold = 1; try { E.setPointerCapture(e.pointerId) } catch (_) {}
  });
  E.addEventListener('pointermove', e => {
    const two = orbPinch.move(e), d = EN.drag; if (!d || e.pointerId != d.id) return; const n = performance.now(), dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (two || EN.mode != 'look') return; const s = .0058 * S.sens; orbTurn(-dx * s, -dy * s * (S.inv ? -1 : 1), max(.008, (n - d.t) / 1000)); d.t = n;
  });
  const up = e => { orbPinch.up(e); if (EN.drag && e.pointerId == EN.drag.id) { if (performance.now() - EN.drag.t > 90) OC.vy = OC.vp = 0; EN.drag = null; OC.hold = 0 } };
  E.addEventListener('pointerup', up); E.addEventListener('pointercancel', up);
  E.addEventListener('wheel', e => { if (EN.mode == 'look' && !(e.target.closest && e.target.closest('.rp'))) orbZoom(exp(clamp(e.deltaY, -120, 120) * .0016)) }, {passive: true});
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
  const c = e.code, n = c == 'ArrowRight' || c == S.keys.right ? 1 : c == 'ArrowLeft' || c == S.keys.left ? -1 : 0, z = c == 'ArrowUp' || c == S.keys.fwd ? .86 : c == 'ArrowDown' || c == S.keys.back ? 1.16 : 0;
  if (n) { if (!e.repeat) endStep(n) } else if (z) orbZoom(z); else if (c == 'Escape' || c == 'Backspace' || c == 'KeyM') endUp(); else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
/* the Back button (98-back): from a body to the map first */
function endBack() { if (!endLooking() || !endFree_()) return false; endUp(); return true }
/* the controller: while looking at someone the sticks and the shoulders are the camera's (86 padPoll) */
function endPad(B, was, g, a, b, dt) {
  /* on the map the right stick pushes it and the triggers bring it nearer; the rest is the list's */
  if (G.phase == 'res' && EN.mode == 'map' && EN.V && !$('end').hidden && endFree_()) { const T = i => g.buttons[i] ? max(g.buttons[i].value || 0, g.buttons[i].pressed ? 1 : 0) : 0, V = EN.V, z = T(7) - T(6), F = V.F; if (abs(z) > .08) endZoom(exp(z * 1.8 * dt), F.x + F.w / 2, F.y + F.h / 2); if (b[0] || b[1]) endMove(EN.V.k, EN.V.wx + b[0] * 420 * dt / V.k, EN.V.wz + b[1] * 420 * dt / V.k); return false }
  if (!endLooking() || !endFree_()) return false;
  const P = i => B[i] && !was[i], T = i => g.buttons[i] ? max(g.buttons[i].value || 0, g.buttons[i].pressed ? 1 : 0) : 0, c = v => v * (.35 + .65 * abs(v));
  if (b[0] || b[1]) orbTurn(-c(b[0]) * 3 * dt * S.sens, -c(b[1]) * 2.1 * dt * S.sens * (S.inv ? -1 : 1), dt);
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
