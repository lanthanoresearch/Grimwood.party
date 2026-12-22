/* ===== The touch layout editor (owner message 103: 'make the ui editing for where the controls go for touch is really
   robust and good and easy to change. And separate layouts for upright or sideways') =====
   The real buttons at their real size over the game: drag one, the thumb stick, or the edges of the part of the screen
   that moves you. Tap one for its size and how much it shows; pinch it, or drag its corner, to resize. Lines appear when
   it lines up with the edges, the middle, another button, or sits evenly between two.
   - Each way of holding the phone has its own layout; the other one can be edited too, as a smaller preview.
   - Nothing is lost: buttons stay inside the safe screen, buttons on top of each other turn red with a one-tap Make
     room, every step can be undone, and nothing is kept until Save.
   - More: ready-made starts, copying from the other layout, three saved layouts of your own, extra buttons.
   - Try it: a quiet dummy wood where the buttons really work (86d-touch-try).
   - A keyboard or a controller does all of it: move to a button, press it to pick it up, arrows move it, + and - (the
     bumpers) resize it, press again to put it down.
   It works on S.posP / S.posL / S.x directly, so what you see is what the night draws; Cancel puts them back. */
const ED = {on: false, ori: 'L', mon: 0, V: null, k: 1, ox: 0, oy: 0, sel: null, grab: 0, undo: [], redo: [], base: '', sheet: 0, tryOn: 0, P: new Map(), g: null, bad: new Set()};
const ED_GAP = 1.5;                     // px two buttons may touch before it counts as an overlap
const ED_SIZE = [.6, 1.8];

const edSnap = () => JSON.stringify([S.posL, S.posP, S.x]);
function edPut(s) { const [L, P, x] = JSON.parse(s); S.posL = L; S.posP = P; S.x = x; touchPosSync(); ED.V = layView(ED.ori) }
/* everything in the picture: the buttons hunters or the monster have here, the stick, Get up */
const edIds = () => ['stk', ...tBtns(ED.mon, ED.V.pos), ...(ED.mon ? [] : ['gup'])];
const edName = id => id == 'stk' ? 'Thumb stick' : (TBT[id] || [])[1] || id;
const edWhen = id => id == 'stk' ? (tG('stick', ED.V.pos) == 'fixed' ? 'Moves you. It stays where you put it.' : 'Moves you. It appears wherever your thumb lands.') : (TBT[id] || [])[3];
const edWho = id => id == 'stk' || TBT[id][2] == 'a' ? 'Hunters and the monster' : TBT[id][2] == 'm' ? 'Only the monster' : 'Only hunters';
/* the ones that are not always on the screen are drawn with a dashed edge */
const ED_SOME = /^(torch|throw|aim|noaim|gup)$/;

/* ---------- open, close ---------- */
function openEdit(ori = touchOri()) {
  touchPosSync(); letGoAll();
  Object.assign(ED, {on: true, ori, mon: G.me && G.phase != 'menu' ? !!G.me.mon : ED.mon, sel: null, grab: 0, undo: [], redo: [], sheet: 0, tryOn: 0, g: null}); ED.P.clear();
  ED.base = edSnap(); ED.V = layView(ori);
  $('set').hidden = true; $('edit').hidden = false; edBuild(); edDraw();
  if (DEV != 'touch') setTimeout(() => { const b = $('edStage').querySelector('.tb'); b && ED.on && b.focus({preventScroll: true}) }, 30);
}
function edClose() {
  if (ED.tryOn) edTry(false);
  ED.on = false; $('edit').hidden = true; $('edit').textContent = ''; $('set').hidden = false;
  buildTouch(); drawSet();
}
const edChanged = () => edSnap() != ED.base;
function edSave() {
  const go = () => { S.tly = 'own'; ED.base = edSnap(); saveAll(); edClose(); toast('Layout saved') };
  if (ED.bad.size) { dlgOpen({title: 'Some buttons overlap', text: 'Your thumb could press the wrong one. The game can move them apart for you.', buttons: [['Keep editing', 'txt'], ['Save as it is', 'sm', go], ['Make room and save', 'big', () => { edRoom(); go() }]]}); return }
  go();
}
function edCancel() {
  const go = () => { edPut(ED.base); edClose() };
  if (!edChanged()) return go();
  dlgOpen({title: 'Leave without saving?', text: 'The changes you made here are not kept.', buttons: [['Keep editing', 'txt'], ['Do not save', 'sm', go], ['Save', 'big', edSave]]});
}
/* Esc, Back, the controller's B: one step out */
function edBack() {
  if (ED.tryOn) edTry(false); else if (ED.sheet) edSheet(0); else if (ED.sel) { const s = ED.sel; ED.grab = 0; ED.sel = null; edDraw(); edFocus(s) } else edCancel();
}

/* ---------- changes, undo, redo ---------- */
/* before: how things were when the change began */
function edMark(before) { if (before == edSnap()) return; ED.undo.push(before); if (ED.undo.length > 80) ED.undo.shift(); ED.redo.length = 0 }
/* f changes the layout as one step */
function edDo(f) { const b = edSnap(); f(); edMark(b); edDraw() }
function edUndo(d) {
  const [a, b] = d < 0 ? [ED.undo, ED.redo] : [ED.redo, ED.undo]; if (!a.length) return;
  b.push(edSnap()); edPut(a.pop()); if (ED.sel && !edIds().includes(ED.sel)) ED.sel = null; edDraw();
}
const edSetG = (k, v) => { ED.V.pos.g = {...(ED.V.pos.g || {}), [k]: v} };
/* one of a button's values: 2 its size, 3 how much it shows. It grows from its middle */
function edSetE(id, i, v) {
  const V = ED.V, r = tbRect(id, V), e = [...layEnt(id, V)]; e[2] = e[2] || 1; e[3] = e[3] ?? 1; e[4] = e[4] || ''; e[i] = v;
  if (i == 2) { const q = tbRect(id, V, e); edPutAt(id, r.l + (r.w - q.w) / 2, r.t + (r.h - q.h) / 2, e) } else V.pos[id] = e;
}
/* put a button's top left corner at a point, inside the screen */
function edPutAt(id, l, t, e = layEnt(id, ED.V)) {
  const V = ED.V, I = V.ins, r = tbRect(id, V, e);
  r.l = clamp(l, I.l, V.W - I.r - r.w); r.t = clamp(t, I.t, V.H - I.b - r.h); V.pos[id] = tbEntry(id, r, V, e);
  if (id == 'stk' && tG('stick', V.pos) != 'fixed') edSetG('stick', 'fixed');
}
function edReset(id) { edDo(() => { delete ED.V.pos[id]; if (id == 'stk' && ED.V.pos.g) delete ED.V.pos.g.stick }) }

/* ---------- ready-made starts, copying ---------- */
/* what each start puts in a layout; everything not said is the default */
const LAYS = {
  std: ['Right-handed', () => ({})], left: ['Left-handed', () => ({g: {swap: true}})], big: ['Big buttons', () => ({g: {size: 1.2}})],
  few: ['Few buttons', () => ({g: {size: 1.1}, x: {torch: false, aim: false, drop: false, light: false, bind: false, view: false, roar: false}})],
  fixed: ['Stick stays put', () => ({g: {stick: 'fixed'}})],
  close: ['Close together', o => o == 'L' ? {use: [20, 24], act: [24, 118], jump: [112, 20], run: [108, 98], sight: [30, 196], g: {size: .9}} : {g: {size: .88}}],
};
function layStart(k, ori) {
  const p = LAYS[k][1](ori), base = {size: 1, swap: false, stick: 'float'};
  S['pos' + ori] = {...p, g: {...base, ...(p.g || {})}}; touchPosSync();
}
const oriName = o => o == 'P' ? 'upright' : 'sideways';
/* the other layout, moved over: the same corner, the same distances, then moved apart where this screen is shorter */
function edCopy() {
  const o = ED.ori == 'P' ? 'L' : 'P', from = layView(o), src = JSON.parse(JSON.stringify(S['pos' + o])), m0 = ED.mon;
  const out = {g: {size: tG('size', src), swap: !!tG('swap', src), stick: tG('stick', src)}}; if (src.x) out.x = src.x; if (src.zone) out.zone = src.zone;
  for (const id of new Set([...tBtns(0, src), ...tBtns(1, src), 'stk'])) { const e = layEnt(id, from); out[id] = [e[0], e[1], e[2] || 1, e[3] ?? 1, e[4] || ''] }
  if (src.gup) out.gup = src.gup;
  S['pos' + ED.ori] = out; touchPosSync(); ED.V = layView(ED.ori);
  for (const m of [0, 1]) { ED.mon = m; edRoom(1) } ED.mon = m0;
}

/* ---------- overlaps ---------- */
const edNear = (a, b, ids) => tbOver(a.r, b.r, a.o ? 0 : tbRound(a.id), b.o ? 0 : tbRound(b.id));
function edBoxes() {
  const V = ED.V, L = edIds().map(id => ({id, r: tbRect(id, V)}));
  /* a stick that appears under the thumb is not in anyone's way */
  return (tG('stick', V.pos) == 'fixed' ? L : L.filter(q => q.id != 'stk')).concat(cornerRects(V).map(r => ({id: 'menu', r, o: 1})));
}
function edCheck() {
  const L = edBoxes(), out = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (!(L[i].o && L[j].o) && edNear(L[i], L[j]) > ED_GAP) out.push([L[i], L[j]]);
  return out;
}
/* move overlapping buttons apart, as little as it takes; if the screen is simply too full, make them all a little smaller */
function edRoom(quiet) {
  const V = ED.V, I = {l: V.ins.l + 8, r: V.ins.r + 8, t: V.ins.t + 8, b: V.ins.b + 8};   // a little off the edges
  for (let pass = 0; pass < 10; pass++) {
    const L = edBoxes(); let left = 1;
    for (let n = 0; n < 500 && left; n++) {
      left = 0;
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const a = L[i], b = L[j]; if (a.o && b.o) continue;
        const o = tbOver({l: a.r.l - 2, t: a.r.t - 2, w: a.r.w + 4, h: a.r.h + 4}, b.r, a.o ? 0 : tbRound(a.id), b.o ? 0 : tbRound(b.id)); if (o <= .2) continue;
        left = 1;
        let x = b.r.l + b.r.w / 2 - a.r.l - a.r.w / 2, y = b.r.t + b.r.h / 2 - a.r.t - a.r.h / 2;
        if (a.id == 'gup' || b.id == 'gup') x *= .3;   // past a wide one the short way: up or down
        const d = hypot(x, y); if (d < .5) { x = .6; y = -.8 } else { x /= d; y /= d }
        /* the one you just moved stays put as far as it can */
        const wa = a.o ? 0 : a.id == ED.sel ? .2 : 1, wb = b.o ? 0 : b.id == ED.sel ? .2 : 1, s = (o + .3) / (wa + wb);
        a.r.l -= x * s * wa; a.r.t -= y * s * wa; b.r.l += x * s * wb; b.r.t += y * s * wb;
        for (const q of [a, b]) if (!q.o) { const l = clamp(q.r.l, I.l, V.W - I.r - q.r.w), t = clamp(q.r.t, I.t, V.H - I.b - q.r.h);
          /* against an edge it slides along it instead */
          if (l != q.r.l) q.r.t += (random() - .5) * 2; if (t != q.r.t) q.r.l += (random() - .5) * 2; q.r.l = clamp(q.r.l, I.l, V.W - I.r - q.r.w); q.r.t = clamp(q.r.t, I.t, V.H - I.b - q.r.h); if (l != q.r.l || t != q.r.t) q.m = 1 }
      }
    }
    if (!left) {
      for (const q of L) if (!q.o) { const r = tbRect(q.id, V); if (abs(r.l - q.r.l) + abs(r.t - q.r.t) > .6) V.pos[q.id] = tbEntry(q.id, q.r, V) }
      break;
    }
    edSetG('size', max(.6, tG('size', V.pos) * .94)); for (const id of edIds()) if (V.pos[id] && V.pos[id][2] > 1.05) V.pos[id][2] *= .92;
  }
  if (!quiet) edDraw();
}

/* ---------- lining up ---------- */
/* the nearest line for a box being dragged, in each direction: the screen's edges and middle, another button's edges
   and middle, or even gaps with two others. Returns the moved corner and the lines to draw */
function edLines(id, l, t, w, h) {
  const V = ED.V, I = V.ins, T = 7 / ED.k, M = 12, out = {l, t, g: []}; if (S.snap === false) return out;
  const O = edBoxes().filter(q => q.id != id && !q.o).map(q => q.r);
  for (const [ax, p, s, lo, hi, P, Q, SZ, SQ] of [['x', l, w, I.l + M, V.W - I.r - M, 'l', 't', 'w', 'h'], ['y', t, h, I.t + M, V.H - I.b - M, 't', 'l', 'h', 'w']]) {
    const c = [[lo, lo, 0], [hi - s, hi, 0], [(ax == 'x' ? V.W : V.H) / 2 - s / 2, (ax == 'x' ? V.W : V.H) / 2, 0]], oq = ax == 'x' ? t : l, os = ax == 'x' ? h : w;
    for (const r of O) { const m = r[P] + r[SZ] / 2; c.push([r[P], r[P], 1], [m - s / 2, m, 0], [r[P] + r[SZ] - s, r[P] + r[SZ], 1]) }
    /* even gaps: past two neighbours in the same row (or column), or in the middle between them */
    const row = O.filter(r => abs(r[Q] + r[SQ] / 2 - oq - os / 2) < (r[SQ] + os) * .32).sort((a, b) => a[P] - b[P]);
    for (let i = 0; i + 1 < row.length; i++) {
      const a = row[i], b = row[i + 1], g = b[P] - a[P] - a[SZ]; if (g < 0) continue;
      c.push([b[P] + b[SZ] + g, b[P] + b[SZ] + g, 2], [a[P] - g - s, a[P] - g, 2]); if (g > s) c.push([(a[P] + a[SZ] + b[P] - s) / 2, (a[P] + a[SZ] + b[P]) / 2, 2]);
    }
    let best = null; for (const q of c) { const d = abs(q[0] - p); if (d < T && (!best || d + q[2] * .6 < best[3])) best = [...q, d + q[2] * .6] }
    if (best) { out[P] = best[0]; out.g.push([ax, best[1], best[2]]) }
  }
  return out;
}

/* ---------- drawing ---------- */
function edBtn(cls, ic, text, fn, label) { const b = el('button', cls); if (ic) b.innerHTML = svg(ic); if (text) b.append(el('span', null, text)); if (label) b.setAttribute('aria-label', label), b.title = label; b.onclick = fn; return b }
function edSeg(label, opts, val, on) { const s = el('div', 'edseg'); s.setAttribute('role', 'group'); s.setAttribute('aria-label', label); for (const [v, ic, t] of opts) { const b = edBtn('', ic, null, () => { if (v !== val) on(v) }, t); b.append(el('span', null, t)); b.setAttribute('aria-pressed', v === val); s.append(b) } return s }
function edBuild() {
  const E = $('edit'); E.textContent = '';
  const st = el('div'); st.id = 'edStage';
  const bar = el('div', 'edbar'); bar.id = 'edBar';
  const msg = el('div', 'edmsg'); msg.id = 'edMsg'; msg.setAttribute('role', 'status');
  const pn = el('div', 'esel'); pn.id = 'eSel'; pn.hidden = true;
  const sh = el('div', 'edsheet'); sh.id = 'edSheet'; sh.hidden = true;
  E.append(st, bar, msg, pn, sh);
}
function edBarDraw() {
  const b = $('edBar'), f = document.activeElement && b.contains(document.activeElement) ? [...b.querySelectorAll('button')].indexOf(document.activeElement) : -1; b.textContent = '';
  const a = el('div', 'g'), c = el('div', 'g'), d = el('div', 'g r');
  const u = edBtn('ed', 'undo', null, () => edUndo(-1), 'Undo'), r = edBtn('ed', 'redo', null, () => edUndo(1), 'Redo'); u.disabled = !ED.undo.length; r.disabled = !ED.redo.length;
  a.append(edBtn('ed', 'x', null, edCancel, 'Cancel'), u, r);
  c.append(edSeg('Layout', [['P', 'phP', 'Upright'], ['L', 'phL', 'Sideways']], ED.ori, v => { ED.ori = v; ED.V = layView(v); ED.sel = null; ED.grab = 0; edDraw() }),
    edSeg('Buttons of', [[false, 'person', 'Hunter'], [true, 'claw', 'Monster']], !!ED.mon, v => { ED.mon = v; ED.sel = null; ED.grab = 0; edDraw() }));
  const sv = edBtn('sm go', null, 'Save', edSave); sv.id = 'eD';
  d.append(edBtn('sm', null, 'More', () => edSheet(1)), edBtn('sm', null, 'Try it', () => edTry(true)), sv);
  b.append(a, c, d);
  if (f >= 0) { const L = [...b.querySelectorAll('button')], n = L[f] && !L[f].disabled ? L[f] : L[0]; n.focus({preventScroll: true}) }
}
/* where the stage goes: the whole screen for the way the phone is held, a smaller picture for the other way */
function edFit() {
  const V = ED.V, s = $('edStage'), W = innerWidth, H = innerHeight, same = ED.ori == touchOri();
  ED.same = same; $('edit').classList.toggle('mini', !same); $('edit').classList.toggle('land', W > H);
  if (same) { ED.k = 1; ED.ox = ED.oy = 0 }
  else {
    const A = W > H ? {l: min(330, W * .46), t: 10, w: W - min(330, W * .46) - 12, h: H - 20} : {l: 12, t: 150, w: W - 24, h: H - 150 - 190};
    ED.k = min(A.w / V.W, A.h / V.H); ED.ox = A.l + (A.w - V.W * ED.k) / 2; ED.oy = A.t + (A.h - V.H * ED.k) / 2;
  }
  s.style.cssText = `width:${V.W}px;height:${V.H}px;left:${ED.ox}px;top:${ED.oy}px;transform:scale(${ED.k})`; s.style.setProperty('--z', 1 / ED.k);
}
function edDraw() {
  if (!ED.on) return;
  ED.V = layView(ED.ori); edFit(); edBarDraw();
  const s = $('edStage'), had = document.activeElement && s.contains(document.activeElement) && document.activeElement.dataset.id; s.textContent = '';
  /* the part that moves you, and its two edges */
  for (const c of ['edzone', 'edzx', 'edzt']) { const x = el('div', c); s.append(x) } s.children[0].append(el('span', null, 'Moves you')); s.children[1].append(el('i')); s.children[2].append(el('i'));
  for (const r of cornerRects(ED.V)) { const c = el('div', 'edfix'); c.innerHTML = svg('menu'); c.style.cssText = `left:${r.l}px;top:${r.t}px;width:${r.w}px;height:${r.h}px`; s.append(c) }
  for (const id of edIds()) {
    const x = el('button', id == 'stk' ? 'edstk' : id == 'gup' ? 'gup' : 'tb'); x.dataset.id = id; x.setAttribute('aria-label', edName(id)); x.title = edName(id);
    if (id == 'gup') x.textContent = 'Get up'; else if (id == 'stk') x.append(el('i')); else x.innerHTML = svg(TBT[id][0]);
    /* a press on the keyboard or a controller (a finger or the mouse is handled for the whole stage below) */
    x.onclick = e => { if (e.detail === 0) edPress(id) }; x.onfocus = () => { if (!ED.g && !ED.foc && ED.sel && ED.sel != id && !ED.grab) { ED.sel = null; edPanel(); edPlace() } };
    s.append(x);
  }
  const h = el('div', 'edh'); h.id = 'edH'; s.append(h);
  const g = el('div'); g.id = 'edG'; s.append(g);
  edPlace(); edPanel(); edDock();
  if (had) edFocus(ED.sel || had);
}
const edFocus = id => { const b = $('edStage') && $('edStage').querySelector(`[data-id="${id}"]`); ED.foc = 1; b && b.focus({preventScroll: true}); ED.foc = 0 };
/* everything where the layout has it (called for every move of a finger) */
function edPlace(lines) {
  const s = $('edStage'), V = ED.V, bad = edCheck(); ED.bad = new Set(bad.flatMap(p => p.map(q => q.id)));
  for (const x of s.querySelectorAll('[data-id]')) {
    const id = x.dataset.id, r = tbRect(id, V); x.style.left = r.l + 'px'; x.style.top = r.t + 'px'; x.style.width = r.w + 'px'; x.style.height = r.h + 'px';
    x.style.opacity = id == ED.sel ? 1 : max(.35, tOp(id, V.pos)); if (id == 'stk') x.style.setProperty('--k', r.w / 112);
    x.classList.toggle('sel', id == ED.sel); x.classList.toggle('grab', id == ED.sel && !!ED.grab); x.classList.toggle('bad', ED.bad.has(id)); x.classList.toggle('some', ED_SOME.test(id) || id == 'stk' && tG('stick', V.pos) != 'fixed');
  }
  const [zx, zt] = layZone(V.pos), sw = !!tG('swap', V.pos), z = s.querySelector('.edzone'), zl = s.querySelector('.edzx'), zh = s.querySelector('.edzt');
  z.style.cssText = `width:${zx * 100}%;top:${zt * 100}%;bottom:0;${sw ? 'right' : 'left'}:0`;
  zl.style.cssText = `left:${(sw ? 1 - zx : zx) * 100}%;top:${zt * 100}%;bottom:0`; zh.style.cssText = `width:${zx * 100}%;top:${zt * 100}%;${sw ? 'right' : 'left'}:0`;
  const h = $('edH'), r = ED.sel && tbRect(ED.sel, V); h.hidden = !r;
  if (r) { const q = ED.sel == 'gup' ? 1 : .854; h.style.left = r.l + r.w * q + 'px'; h.style.top = r.t + r.h * q + 'px' }
  const g = $('edG'); g.textContent = '';
  for (const [ax, p, k] of lines || []) { const i = el('i', ax + (k == 2 ? ' ev' : '')); i.style[ax == 'x' ? 'left' : 'top'] = p + 'px'; g.append(i) }
  edMsg(bad);
}
function edMsg(bad) {
  const m = $('edMsg'), k = bad.length ? bad.map(p => p.map(q => q.id)).join() : '-' + ED.same + ED.grab + ED.sel; if (m.dataset.k == k) return; m.dataset.k = k; m.textContent = ''; m.classList.toggle('bad', !!bad.length);
  if (bad.length) {
    const nm = q => q.o ? 'the menu button' : edName(q.id), [a, b] = bad[0];
    m.append(el('span', null, bad.length == 1 ? `${nm(a)} and ${nm(b)} overlap.` : `${ED.bad.size} buttons overlap.`)); m.append(edBtn('sm', null, 'Make room', () => edDo(() => edRoom(1))));
  } else m.append(el('span', null, ED.grab && ED.sel ? (DEV == 'pad' ? 'D-pad moves it, bumpers resize it, A puts it down.' : 'Arrows move it, + and - resize it, Enter puts it down.') : ED.sel ? '' : ED.same ? 'Drag a button to move it. Tap it for more.' : `Turn your phone to see it full size. Drag to move.`));
  m.hidden = !bad.length && !!ED.sel && !ED.grab;
  edDock();
}
/* the panel for the button you tapped */
function edSld(lab, lo, hi, v, f, of) {
  const w = el('label', 'f'), i = el('input'), o = el('b'); w.append(el('span', null, lab), i, o);
  Object.assign(i, {type: 'range', min: lo, max: hi, step: .05}); i.value = v; i.setAttribute('aria-label', lab + ': ' + of); o.textContent = round(v * 100) + '%';
  let b = null; i.oninput = () => { if (b == null) b = edSnap(); f(+i.value); o.textContent = round(+i.value * 100) + '%'; ED.V = layView(ED.ori); edPlace() }; i.onchange = () => { if (b != null) edMark(b); b = null; edBarDraw() }; return w;
}
function edPanel() {
  const p = $('eSel'), id = ED.sel, V = ED.V; p.hidden = !id || !!ED.grab; if (!id) return; p.textContent = '';
  const e = layEnt(id, V), h = el('div', 'h'), t = el('div'); if (id != 'stk' && id != 'gup') { const i = el('i', 'ic2'); i.innerHTML = svg(TBT[id][0]); h.append(i) }
  t.append(el('b', null, edName(id)), el('small', null, edWho(id) + '. ' + edWhen(id))); h.append(t, edBtn('ed', 'x', null, () => { ED.sel = null; edDraw() }, 'Done with ' + edName(id).toLowerCase())); p.append(h);
  if (id == 'stk') p.append(edSeg('The stick', [['float', '', 'Follows your thumb'], ['fixed', '', 'Stays put']], tG('stick', V.pos) == 'fixed' ? 'fixed' : 'float', v => edDo(() => edSetG('stick', v))));
  p.append(edSld('Size', id == 'stk' ? .7 : ED_SIZE[0], id == 'stk' || id == 'gup' ? 1.5 : ED_SIZE[1], e[2] || 1, v => edSetE(id, 2, v), edName(id)), edSld('Shows', .2, 1, e[3] ?? 1, v => edSetE(id, 3, v), edName(id)));
  const r = el('div', 'row'), rs = edBtn('sm', null, 'Reset it', () => edReset(id), 'Reset this button'); rs.disabled = !V.pos[id]; r.append(rs);
  if (tbExtras(ED.mon).includes(id)) r.append(edBtn('sm', null, 'Take it off', () => edOff(id)));
  p.append(r);
}
/* off this layout. A job that would have no other control on touch goes back to its shared button (80b-jobs) */
function edOff(id) { edDo(() => { const k = id == 'mview' ? 'view' : id; ED.V.pos.x = {...(ED.V.pos.x || {}), [k]: false}; ED.sel = null; ED.grab = 0 }) }
function edAdd(id) {
  const k = id == 'mview' ? 'view' : id, V = ED.V;
  edDo(() => { V.pos.x = {...(V.pos.x || {}), [k]: true}; if (!V.pos[id]) { const r = tbRect(id, V); /* its usual place may be taken by now */ if (!TBL[id] || edCheck().some(p => p.some(q => q.id == id))) V.pos[id] = tbAuto(id, {...V, pos: {...V.pos, x: {...V.pos.x, [k]: false}}}); else if (r) delete V.pos[id] } ED.sel = null });
}

/* the bar, the line under it and the panel keep out of the way of the button you are on: each takes the free place it
   covers least from */
function edDock() {
  if (!$('edBar') || ED.tryOn) return;
  const W = innerWidth, H = innerHeight, I = safeIns(), k = ED.k, px = r => ({l: r.l * k + ED.ox, t: r.t * k + ED.oy, w: r.w * k, h: r.h * k}), B = edIds().filter(id => id != 'stk' || tG('stick', ED.V.pos) == 'fixed').map(id => [id, px(tbRect(id, ED.V))]);
  const hit = (a, b) => max(0, min(a.l + a.w, b.l + b.w) - max(a.l, b.l)) * max(0, min(a.t + a.h, b.t + b.h) - max(a.t, b.t));
  const land = W > H, mini = !ED.same, bar = $('edBar'), msg = $('edMsg'), pn = $('eSel'), put = (e, l, t) => { e.style.left = round(l) + 'px'; e.style.top = round(t) + 'px' };
  const side = land && mini; bar.style.width = side ? round(ED.ox - 24 - I.l) + 'px' : '';
  const bw = bar.offsetWidth, bh = bar.offsetHeight, cost = r => B.reduce((s, [id, q]) => s + hit(r, q) * (id == ED.sel ? 30 : 1), 0);
  const best = L => L.map((q, i) => [cost(q) + i * 30, q]).sort((a, b) => a[0] - b[0])[0][1];
  let y0 = I.t + 8;
  const bq = side ? {l: I.l + 12, t: y0, w: bw, h: bh} : best([{l: (W - bw) / 2, t: y0, w: bw, h: bh}, {l: I.l + 8, t: y0, w: bw, h: bh}, {l: (W - bw) / 2, t: H - I.b - bh - 8, w: bw, h: bh}, {l: (W - bw) / 2, t: (H - bh) / 2, w: bw, h: bh}]);
  put(bar, bq.l, bq.t); const up = bq.t < H / 2;
  if (!msg.hidden) { const mw = msg.offsetWidth, mh = msg.offsetHeight; put(msg, side ? I.l + 12 : (W - mw) / 2, up ? bq.t + bh + 8 : bq.t - mh - 8) }
  if (!pn.hidden) {
    pn.style.maxWidth = side ? bw + 'px' : ''; const w = pn.offsetWidth, h = pn.offsetHeight, m = msg.hidden ? 0 : msg.offsetHeight + 8, a = up ? bq.t + bh + 8 + m : I.t + 8, z = H - I.b - h - 8;
    put(pn, ...(q => [q.l, q.t])(side ? {l: I.l + 12, t: a} : best([{l: I.l + 10, t: a, w, h}, {l: (W - w) / 2, t: a, w, h}, {l: W - I.r - w - 10, t: a, w, h}, {l: I.l + 10, t: z, w, h}, {l: (W - w) / 2, t: z, w, h}, {l: W - I.r - w - 10, t: z, w, h}].filter(q => q.t >= I.t && q.t + h <= H))) );
  }
}

/* ---------- fingers and the mouse ---------- */
const edAt = e => [(e.clientX - ED.ox) / ED.k, (e.clientY - ED.oy) / ED.k];
function edPick(x, y) {
  let b = null, bd = 12 / ED.k;   // a near miss still takes it
  for (const id of edIds()) {
    const r = tbRect(id, ED.V), cx = r.l + r.w / 2, cy = r.t + r.h / 2;
    const d = id == 'gup' ? max(0, abs(x - cx) - r.w / 2, abs(y - cy) - r.h / 2) : hypot(x - cx, y - cy) - r.w / 2, q = (d < 0 ? d * .2 : d) - (id == ED.sel ? 6 : 0) + (id == 'stk' ? 4 : 0);
    if (q < bd) { bd = q; b = id }
  }
  return b;
}
const edChrome = t => t && t.closest && t.closest('#edBar,#edMsg,#eSel,#edSheet');
{
  const E = $('edit');
  E.addEventListener('pointerdown', e => {
    if (!ED.on || ED.tryOn || ED.sheet || edChrome(e.target) || e.button > 0) return;
    e.preventDefault(); try { E.setPointerCapture(e.pointerId) } catch (_) {}
    const [x, y] = edAt(e), V = ED.V; ED.P.set(e.pointerId, [x, y]); ED.grab = 0;
    if (ED.P.size == 2) {
      /* two fingers: the button under the first (or the one picked) grows and shrinks between them */
      const id = ED.g && ED.g.id || ED.sel; if (!id) return; const [a, b] = [...ED.P.values()];
      ED.g = {t: 'pinch', id, d: max(20, hypot(a[0] - b[0], a[1] - b[1])), s: layEnt(id, V)[2] || 1, before: ED.g && ED.g.before || edSnap()}; ED.sel = id; return;
    }
    if (ED.P.size > 2) return;
    const before = edSnap(), h = ED.sel && tbRect(ED.sel, V), T = 24 / ED.k;
    if (h) { const q = ED.sel == 'gup' ? 1 : .854, hx = h.l + h.w * q, hy = h.t + h.h * q; if (hypot(x - hx, y - hy) < T * .8 && !(hypot(x - h.l - h.w / 2, y - h.t - h.h / 2) < h.w * .32)) { const cx = h.l + h.w / 2, cy = h.t + h.h / 2; ED.g = {t: 'size', id: ED.sel, cx, cy, d: max(8, hypot(x - cx, y - cy)), s: layEnt(ED.sel, V)[2] || 1, before}; return } }
    const id = edPick(x, y);
    if (id) { const r = tbRect(id, V); ED.g = {t: 'drag', id, dx: x - r.l, dy: y - r.t, x, y, moved: 0, before}; return }
    const [zx, zt] = layZone(V.pos), sw = !!tG('swap', V.pos), lx = (sw ? 1 - zx : zx) * V.W, in_ = sw ? x > lx - T : x < lx + T;
    if (abs(x - lx) < T && y > zt * V.H - T) ED.g = {t: 'zx', before}; else if (abs(y - zt * V.H) < T && in_) ED.g = {t: 'zt', before}; else ED.g = {t: 'tap', before};
  });
  E.addEventListener('pointermove', e => {
    if (!ED.on || !ED.P.has(e.pointerId) || !ED.g) return;
    const [x, y] = edAt(e), g = ED.g, V = ED.V; ED.P.set(e.pointerId, [x, y]);
    if (g.t == 'pinch') { const [a, b] = [...ED.P.values()]; if (!b) return; edSize(g, hypot(a[0] - b[0], a[1] - b[1]) / g.d); edPlace(); return }
    if (g.t == 'size') { edSize(g, hypot(x - g.cx, y - g.cy) / g.d); edPlace(); return }
    if (g.t == 'zx') { const f = tG('swap', V.pos) ? 1 - x / V.W : x / V.W, z = [...layZone(V.pos)]; z[0] = round(clamp(abs(f - .5) < .012 ? .5 : f, .25, .75) * 1000) / 1000; V.pos.zone = z; edPlace(); return }
    if (g.t == 'zt') { const z = [...layZone(V.pos)], f = y / V.H; z[1] = round(clamp(f < .03 ? 0 : f, 0, .6) * 1000) / 1000; V.pos.zone = z; edPlace(); return }
    if (g.t != 'drag') return;
    if (!g.moved && hypot(x - g.x, y - g.y) * ED.k < 6) return;
    if (!g.moved) { g.moved = 1; if (ED.sel != g.id) { ED.sel = g.id; edPanel() } $('edit').classList.add('drag') }
    const r = tbRect(g.id, V), q = edLines(g.id, x - g.dx, y - g.dy, r.w, r.h); edPutAt(g.id, q.l, q.t); edPlace(q.g);
  });
  const end = e => {
    if (!ED.P.delete(e.pointerId) || !ED.g) return;
    if (ED.g.t == 'pinch' && ED.P.size) return;
    const g = ED.g; ED.g = null; $('edit').classList.remove('drag'); if (!ED.on) return;
    if (g.t == 'drag' && !g.moved) ED.sel = g.id; else if (g.t == 'tap') ED.sel = null;
    edMark(g.before); edDraw();
  };
  E.addEventListener('pointerup', end); E.addEventListener('pointercancel', end);
}
function edSize(g, f) { const hi = g.id == 'stk' || g.id == 'gup' ? 1.5 : ED_SIZE[1]; edSetE(g.id, 2, clamp(round(g.s * f * 20) / 20, ED_SIZE[0], hi)) }

/* ---------- a keyboard or a controller ---------- */
/* a press on a button: pick it up, press again: put it down */
function edPress(id) { if (ED.sel == id && ED.grab) { ED.grab = 0 } else { ED.sel = id; ED.grab = 1 } edDraw(); edFocus(id) }
/* the arrows or the D-pad: move the one you hold. false: nothing held, move between the buttons as in any menu */
function edMoveKey(x, y, n) {
  if (!ED.grab || !ED.sel || ED.sheet || ED.tryOn) return false;
  const r = tbRect(ED.sel, ED.V); edDo(() => edPutAt(ED.sel, r.l + x * n, r.t + y * n)); return true;
}
function edGrow(d) { if (ED.sel) edDo(() => edSetE(ED.sel, 2, clamp((layEnt(ED.sel, ED.V)[2] || 1) + d * .1, ...ED_SIZE))) }
addEventListener('keydown', e => {
  if (!ED.on || DLG.on) return;
  const c = e.code, inp = e.target && e.target.tagName == 'INPUT';
  if (c == 'Escape') edBack();
  else if ((e.ctrlKey || e.metaKey) && (c == 'KeyZ' || c == 'KeyY')) edUndo(c == 'KeyY' || e.shiftKey ? 1 : -1);
  else if (/^Arrow/.test(c) && !inp) { const x = c == 'ArrowRight' ? 1 : c == 'ArrowLeft' ? -1 : 0, y = c == 'ArrowDown' ? 1 : c == 'ArrowUp' ? -1 : 0; if (!edMoveKey(x, y, e.shiftKey ? 12 : 3)) padNav(x, y) }
  else if (/^(Equal|NumpadAdd|Minus|NumpadSubtract)$/.test(c) && ED.sel) edGrow(/Equal|Add/.test(c) ? 1 : -1);
  else return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
/* the controller's other buttons (86-hud-touch padPoll): B one step out, the bumpers resize, X undo, Y more. true: taken */
function edPad(P) {
  if (P(1)) { edBack(); return true }
  if (ED.tryOn || ED.sheet) return false;
  if (P(4) || P(5)) { edGrow(P(5) ? 1 : -1); return true }
  if (P(2)) { edUndo(-1); return true }
  if (P(3)) { edSheet(1); return true }
  return false;
}
function edResize() { ED.P.clear(); ED.g = null; $('edit').classList.remove('drag'); if (ED.tryOn) edTry(false); edDraw(); if (ED.sheet) edSheet(1) }

/* ---------- More ---------- */
/* a small picture of a layout */
function layThumb(ori, h = 74, pos) {
  let V = layView(ori); if (pos) V = {...V, pos}; const k = h / V.H, d = el('span', 'lth'); d.style.width = V.W * k + 'px'; d.style.height = h + 'px';
  for (const id of ['stk', ...tBtns(0, V.pos)]) { const r = tbRect(id, V), i = el('i', id == 'stk' ? 's' : ED_SOME.test(id) ? 'm' : ''); i.style.cssText = `left:${r.l * k}px;top:${r.t * k}px;width:${r.w * k}px;height:${r.h * k}px`; d.append(i) }
  return d;
}
function edSheet(on) {
  ED.sheet = on ? 1 : 0; const s = $('edSheet'); s.hidden = !on; for (const i of ['edStage', 'edBar', 'edMsg', 'eSel']) $(i).inert = !!on;
  if (!on) { edDraw(); if (DEV != 'touch') $('edBar').querySelector('button').focus({preventScroll: true}); return }
  const st = s.scrollTop, fi = [...s.querySelectorAll('button,input')].indexOf(document.activeElement); s.textContent = '';
  const again = f => () => { edDo(f); edSheet(1) }, sec = (t, ...x) => { const g = el('section'); g.append(el('h3', 'sh', t), ...x); s.append(g) }, chips = (...x) => { const r = el('div', 'chips'); r.append(...x); return r };
  const o = ED.ori == 'P' ? 'L' : 'P', V = ED.V, hd = el('div', 'h'); hd.append(el('h2', null, 'Phone ' + oriName(ED.ori)), edBtn('back', null, 'Done', () => edSheet(0))); s.append(hd);
  sec('Start from', chips(...Object.entries(LAYS).map(([k, l]) => edBtn('sm', null, l[0], again(() => { layStart(k, ED.ori); ED.V = layView(ED.ori) })))), chips(edBtn('sm', o == 'P' ? 'phP' : 'phL', 'Copy from ' + oriName(o), again(edCopy)), edBtn('sm', null, 'Reset this layout', again(() => { S['pos' + ED.ori] = {g: {size: 1, swap: false, stick: 'float'}}; touchPosSync() }))));
  const all = el('div', 'edall'); all.append(edSld('Size', .7, 1.5, tG('size', V.pos), v => edSetG('size', v), 'all buttons'), edSld('Shows', .25, 1, S.op, v => { S.op = v }, 'all buttons'));
  const sn = togCtl('Line buttons up while you drag', S.snap !== false, v => { S.snap = v }, ''), sw = togCtl('Buttons on the left, stick on the right', !!tG('swap', V.pos), v => edDo(() => edSetG('swap', v)), '');
  for (const t of [sn, sw]) { const f = t.onclick; t.onclick = () => { const n = t.getAttribute('aria-pressed') != 'true'; t === sn ? S.snap = n : edDo(() => edSetG('swap', n)); t.setAttribute('aria-pressed', n) } }
  sec('Every button', all, sn, sw);
  sec('Buttons you can add or take off', chips(...tbExtras(ED.mon).map(id => { const on_ = tX(id, V.pos), b = edBtn('sm chip', TBT[id][0], TBT[id][1], () => { on_ ? edOff(id) : edAdd(id); edSheet(1) }); b.setAttribute('aria-pressed', on_); b.title = TBT[id][3]; return b })), el('p', 'dim', (ED.mon ? 'These are the monster\'s.' : 'These are the hunters\'.') + ' A dashed edge means the button is only there when it can do something.'));
  const own = el('div', 'edown');
  for (let i = 0; i < 3; i++) {
    const L = (S.tls || [])[i], r = el('div', 'edslot'); if (L) r.append(layThumb(ED.ori, 48, L['pos' + ED.ori] || {})); else r.append(el('span', 'lth none'));
    r.append(el('b', null, 'My layout ' + (i + 1)), el('small', 'dim', L ? 'Upright and sideways, ' + new Date(L.at).toLocaleDateString() : 'Empty'));
    const q = el('div', 'row'), put = () => { const a = [...(S.tls || [])]; while (a.length < 3) a.push(null); a[i] = {at: Date.now(), posL: JSON.parse(JSON.stringify(S.posL)), posP: JSON.parse(JSON.stringify(S.posP)), x: {...S.x}}; S.tls = a; saveTls(); edSheet(1) };
    if (L) q.append(edBtn('sm', null, 'Use it', again(() => { S.posL = JSON.parse(JSON.stringify(L.posL)); S.posP = JSON.parse(JSON.stringify(L.posP)); S.x = {...L.x}; touchPosSync(); ED.V = layView(ED.ori) })));
    q.append(edBtn(L ? 'txt' : 'sm', null, L ? 'Replace' : 'Save here', () => L ? dlgOpen({title: 'Replace My layout ' + (i + 1) + '?', text: 'What is on the screen now takes its place.', buttons: [['Keep it', 'txt'], ['Replace', 'big', put]]}) : put())); r.append(q); own.append(r);
  }
  sec('Your own layouts', own);
  s.scrollTop = st; if (DEV != 'touch') { const L = [...s.querySelectorAll('button,input')]; (L[fi] || L[0]).focus({preventScroll: true}) }
}
/* your saved layouts are kept at once, whatever happens to the edit in progress */
function saveTls() { const now = edSnap(); edPut(ED.base); saveAll(); edPut(now) }
