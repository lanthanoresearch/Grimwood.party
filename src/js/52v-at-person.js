/* ===== What you can do with somebody, shown at them (docs/work/names.md, owner msg 122) =====
   Follow me, go on your own, ask for their light, bandage, help up, look at the tag, tell the others: the key and two or
   three words stand right under their name, or where it would be, never beside it on one line (msg 224) and never at the
   bottom of the screen. One line, or two when a short press and a hold do different things. The ring round the key fills while
   it is held. On touch the button that does it lights up and the line says only what it does (msg 247: "tap" had people tapping
   the words, so that works too: atTap), with Hold before what takes longer. No name is in it: who they are is on their tag (14t) and over their head (52u).
   It is part of 'Show what you can pick up' (S.pick). In realistic mode only a question put to you is left: it cannot wait.
   What they answer is not written anywhere: a murmur and a nod or a shake of the head (askFx, teamFx). Only with 'See where
   sounds come from' on (S.hear, Accessibility) is it written over them too. */
const ATP = {el: null, x: null, rows: [], a: 0, who: null, s: ''};
/* what interact() offers that is done with a person */
const AT_ACT = {treat: 1, ask: 1, team: 1, tag: 1, tell: 1, help: 1};
const atDo = x => !!(x && AT_ACT[x.a]);
const THING = {flash: 'flashlight', torch: 'torch'};
const thingOf = k => THING[k] || (typeof CARRY != 'undefined' && CARRY[k] && CARRY[k].name || NAMES[k] || 'that').replace(/^(a|an|the) /i, '').toLowerCase();
const treatWord = x => x.tq ? 'Put on the tourniquet' : x.med ? 'Bandage them' : 'Tie off the wound';

/* Follow or Unfollow, held; and the light they carry, asked for with a short press (51-team) */
const teamRows = (me, h, ak, k) => [{act: 'act', j: 'team', hold: 1, quick: 1, t: teamVerb(me, h), k}, ...(ak ? [{act: 'act', j: 'ask', ask: 1, t: 'Ask for the ' + thingOf(ak.k)}] : [])];
/* the lines for the one who plays, from what Use would do now (x: 40-sim interact; null while it is being done):
   {who, at: 'head'|'body', rows: [{act, hold, t, k: how far (0..1)}]} or null */
function atLines(me, x) {
  if (!me || me.mon || !alive(me)) return null;
  if (me.ask) {
    const r = entById(me.ask.by); if (!r) return null; const left = 1 - clamp(me.ask.t / ASK_WAIT);
    return {who: r, at: 'head', rows: [{act: 'act', t: 'Give your ' + thingOf(me.ask.k), k: left}, ...(TOUCH && DEV != 'pad' && !TB.drop ? [] : [{act: 'drop', t: 'Keep it'}])]};
  }
  const u = me.use;
  if (u && !me.act) {
    const k = clamp(u.t / (u.len || 1));
    if (u.k == 'treat') { const h = entById(u.h); return h && h !== me ? {who: h, at: h.state == 'ok' ? 'head' : 'body', rows: [{act: 'act', j: 'help', hold: 1, t: treatWord({tq: me.tool && me.tool.k == 'tq' || !medN(me) && pkTq(me) > 0, med: medN(me) > 0}), k}]} : null }
    if (u.k == 'ask') { const a = askFor(me); return a ? {who: a.h, at: 'head', rows: [{act: 'act', j: 'ask', hold: 1, t: 'Ask for the ' + thingOf(a.k), k}]} : null }
    if (u.k == 'team') { const tf = teamFor(me); return tf ? {who: tf, at: 'head', rows: teamRows(me, tf, null, k)} : null }
    if (u.k == 'help') { const h = entById(u.b); return h ? {who: h, at: 'body', rows: [{act: 'act', j: 'help', hold: 1, t: 'Help up', k: clamp(h.gp || 0)}]} : null }
    if (u.k == 'tag') { const h = entById(u.b); if (h && u.t >= TAG_T) return me.fnd && me.fnd.id === h.id && !me.fnd.told ? {who: h, at: 'body', rows: [{act: 'act', j: 'tag', t: 'Tell the others'}]} : null; return h && u.t < .3 ? {who: h, at: 'body', rows: [{act: 'act', j: 'tag', hold: 1, t: 'Look at the tag', k}]} : null }
    return null;
  }
  /* somebody whose connection is gone, frozen close by: why they do not answer (94c-leave) */
  if (!x && !me.act) { const h = lvSee(me); if (h) return {who: h, at: 'head', note: 1, rows: [{t: 'Disconnected'}]} }
  if (!atDo(x) || me.act) return null;
  if (x.a == 'treat') return {who: x.h, at: x.h.state == 'ok' ? 'head' : 'body', rows: [{act: 'act', j: 'help', hold: 1, t: treatWord(x), k: 0}]};
  if (x.a == 'help') return {who: x.b, at: 'body', rows: [{act: 'act', j: 'help', hold: 1, t: 'Help up', k: 0}]};
  if (x.a == 'tag') return {who: x.b, at: 'body', rows: [{act: 'act', j: 'tag', hold: 1, t: 'Look at the tag', k: 0}]};
  if (x.a == 'tell') return {who: x.b, at: 'body', rows: [{act: 'act', j: 'tag', t: 'Tell the others'}]};
  if (x.a == 'team') return {who: x.tm, at: 'head', rows: teamRows(me, x.tm, x.ak, 0)};
  return {who: x.tm, at: 'head', rows: [{act: 'act', j: 'ask', hold: 1, t: 'Ask for the ' + thingOf((x.tm[x.sl] || {}).k), k: 0}]};
}
/* the key as this player has it: their own key, the controller's button; on touch no key (the button lights up), only Hold where it takes a while */
function atKey(r) {
  if (TOUCH && DEV != 'pad') return {touch: 1, s: r.act == 'drop' ? 'Drop' : r.hold && !r.quick ? 'Hold' : ''};
  /* (a job can have a control of its own: 80b-jobs) */
  return {s: r.j ? jobLbl(r.j) : bindLbl(r.act)};
}
const AT_RING = 2 * Math.PI * 15;
/* each frame, once the camera stands (85 draw) */
function atHud() {
  const me = G.me, on = G.phase == 'play' && !paused && me && alive(me) && !me.mon && !$('hud').hidden && CAMV.rt && !(TAG.look && !TAG.look.t1 && me.use);
  let L = on && !G.winner ? atLines(me, ATP.x) : null; if (L && !(me.ask || tells('pick') || !S.realistic && (coach.on || L.note))) L = null;
  const now = performance.now() / 1000, dt = clamp(now - (ATP.t || now), 0, .1); ATP.t = now;
  if (!ATP.el) { if (!L && !ASKUI.msg) return; ATP.el = el('div'); ATP.el.id = 'atp'; ATP.cap = el('div'); ATP.cap.id = 'atc'; ATP.cap.setAttribute('aria-live', 'polite'); document.body.append(ATP.el, ATP.cap) }
  if (L) {
    const key = L.who.id + '|' + L.rows.map(r => { const k = r.act ? atKey(r) : {s: ''}; return r.act + (r.hold ? 'h' : r.ask ? 'q' : '') + k.s + (k.touch || '') + r.t }).join('|') + innerWidth;
    if (key != ATP.s) {
      ATP.s = key; ATP.el.textContent = '';
      ATP.rows = L.rows.map(r => {
        const w = el('p'); if (!r.act) { w.className = 'nt'; w.append(el('span', null, r.t)); ATP.el.append(w); return null }
        const k = atKey(r), b = el('b', k.touch ? 'tw' : k.s.length > 2 ? 'wide' : null); let ring = null;
        if (k.touch && !k.s) { /* a word to press, like the button that is lit */
          w.className = 'tp'; if (r.k != null) { w.insertAdjacentHTML('beforeend', '<em class="bar"><u></u></em>'); ring = w.lastElementChild } w.append(el('span', null, r.t)); ATP.el.append(w); return {ring, k: -1};
        }
        if (!k.touch && r.hold) w.append(el('i', null, 'Hold')); else if (!k.touch && r.ask) w.append(el('i'));
        b.append(el('span', null, k.s));
        if (r.k != null) { b.insertAdjacentHTML('beforeend', k.touch || k.s.length > 2 ? '<em class="bar"><u></u></em>' : '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15"/><circle cx="17" cy="17" r="15" transform="rotate(-90 17 17)"/></svg>'); ring = b.lastElementChild }
        w.append(b, el('span', null, r.t)); ATP.el.append(w); return {ring, k: -1};
      });
      ATP.sz = [ATP.el.offsetWidth, ATP.el.offsetHeight];
    }
    L.rows.forEach((r, i) => { const q = ATP.rows[i]; if (!q || !q.ring || abs(q.k - r.k) < .004) return; q.k = r.k; if (q.ring.tagName == 'EM') q.ring.firstChild.style.width = r.k * 100 + '%'; else q.ring.lastElementChild.style.strokeDasharray = r.k * AT_RING + ' 200'; q.ring.classList.toggle('go', r.k > 0) });
    ATP.who = L.who; ATP.at = L.at; ATP.now = L.rows;
  }
  /* where it stands: under the name, both as one block (52u wordSpot); of somebody not in the picture at all, such as a body
     behind you whose name you can still tell, in the middle */
  const w = ATP.who; ATP.a = clamp(ATP.a + (L ? dt / .14 : -dt / .12)); const o = ATP.a.toFixed(2); if (ATP.o != o) { ATP.o = o; ATP.el.style.opacity = o }
  if (w && ATP.sz && ATP.a > 0) {
    const s = wordSpot(w), p = s ? [s.x, s.y - ATP.sz[1]] : atRoom(); ATP.off = !p; const v = p ? '' : 'hidden'; if (ATP.el.style.visibility != v) ATP.el.style.visibility = v;
    if (p) ATP.el.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) translate(-50%,0)';
  }
  capHud(on); atHeld(me);
}
/* no room anywhere near them, or they are not in the picture: the free place nearest to the middle, never on a button (322).
   With none at all (a tiny screen with everything on) the lit button still does it */
function atRoom() {
  const W = innerWidth, H = innerHeight, [w, h] = ATP.sz; if (!TOUCH || !TLAY.L) return [W / 2, H * .6];
  const O = hudBoxes(); if (ATP.rf !== O || ATP.rw != w) { ATP.rf = O; ATP.rw = w; ATP.rr = tlFree(w, h, W / 2 - w / 2, H * .6, O, TLAY.L.B, 3) }
  return ATP.rr && [ATP.rr[0] + w / 2, ATP.rr[1]];
}
/* on a touch screen a finger on the words does what they say, and one short touch of the lit button is enough for Follow: the
   game keeps the button down for as long as it takes. h: {t0, ask: a short press is what is meant} */
function atLatch(ask) { if (!ATP.h) { actDown(1); IN.ad = 0 } ATP.h = {t0: performance.now(), ask}; return true }
function atHeld(me) {
  const h = ATP.h; if (!h) return; const t = performance.now() - h.t0;
  if (h.ask ? t > 130 : !me || !alive(me) || t > (TEAM_T * 1000 + 180) && !me.use || t > 15000) { ATP.h = null; actUp() } else if (!IN.d.act) IN.d.act = 1;
}
/* the act button let go of: on somebody who can follow it stays down until it is done */
const atRelease = () => ATP.h ? 0 : ATP.x && ATP.x.a == 'team' && ATP.a > .2 && IN.d.act ? atLatch(0) : actUp();
{ let d = null;
  addEventListener('pointerdown', e => { d = e.pointerType == 'mouse' || !TOUCH ? null : {id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), on: ATP.el && ATP.a > .5 && !ATP.off && !(e.target && e.target.closest && e.target.closest('.tb,button')) ? atRow(e.clientX, e.clientY) : null}; if (d && ATP.h && ATP.h.long) { ATP.h = null; actUp() } }, true);
  addEventListener('pointerup', e => { const q = d; d = null; if (!q || q.on == null || e.pointerId != q.id || performance.now() - q.t > 450 || hypot(e.clientX - q.x, e.clientY - q.y) > 14) return; const r = ATP.now && ATP.now[q.on]; if (!r || !playing() || paused) return;
    if (r.act == 'drop') IN.e.g = 1; else if (r.act && !ATP.h) { atLatch(!r.hold); ATP.h.long = r.hold && !r.quick } }, true);
}
/* which of the lines lies under this point (a finger's width round it) */
function atRow(x, y) { const P = [...ATP.el.children]; for (let i = 0; i < P.length; i++) { const b = P[i].getBoundingClientRect(); if (P[i].className != 'nt' && x > b.left - 8 && x < b.right + 8 && y > b.top - (i ? 2 : 10) && y < b.bottom + (i == P.length - 1 ? 10 : 2)) return i } return null }
/* the words of somebody near, over them, clear of the list of who is talking: whom they found dead, or (S.hear) what they
   come out with themselves or answer. ASKUI.msg {id, line, until} */
function capHud(on) {
  const m = ASKUI.msg, h = on && m && m.until > T0 && m.line ? entById(m.id) : null, c = ATP.cap;
  const s = h && !h.mon && alive(h) && askProject(headTop(h)) ? wordSpot(h) : null; if (!s) { if (ATP.co != 0) { ATP.co = 0; c.style.opacity = 0 } return }
  if (ATP.cs != m.line + innerWidth) { ATP.cs = m.line + innerWidth; c.textContent = '“' + m.line + '”'; ATP.cz = [c.offsetWidth, c.offsetHeight] }
  const q = askPlace([s.x, s.y - s.h - 2], ATP.cz);
  c.style.transform = 'translate(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px) translate(-50%,-100%)'; if (ATP.co != 1) { ATP.co = 1; c.style.opacity = 1 }
}

/* ---------- answers without words: a nod, a shake of the head, a murmur ---------- */
/* k: 'yes', 'no', 'talk'. line: written over them only for those who asked to see sounds */
function atAnswer(h, k, line) {
  if (!h) return; const m = G.me; if (h !== m) h.nod = {k, t: G.t}; if (!m || m.mon) return;
  if (typeof sfx == 'function') sfx(k, headAt(h), 1, {id: h.id});
  if (S.hear && line) ASKUI.msg = {id: h.id, line, until: T0 + 3};
}
/* what that adds to the head (11-rig): [down, aside], radians */
const NOD0 = [0, 0];
function nodOf(e) {
  const n = e.nod; if (!n) return NOD0; const t = G.t - n.t; if (t < 0 || t > 1.3) { e.nod = null; return NOD0 }
  const f = smooth(0, .12, t) * smooth(1.25, .75, t);
  return n.k == 'yes' ? [.26 * f * (.35 - cos(t * 11.5) * .65), 0] : n.k == 'no' ? [.05 * f, .30 * f * sin(t * 12)] : [.07 * f * sin(t * 9), .06 * f * sin(t * 5)];
}

/* ---------- helping somebody up ----------
   Someone knocked down gets up faster, and slips back less, with a hand under the arm (42-body: helpBy). AI people did it;
   now anybody can: hold Use beside them. */
function helpStart(e, h) { h.helpBy = e.id; e.use.b = h.id; emit('snd', {n: 'cloth', p: tagBodyPos(h)}) }
function helpEnd(e) { const h = entById(e.use.b); if (h && h.helpBy === e.id) h.helpBy = null }
function helpFor(e) {
  if (e.mon || e.ai || e.state != 'ok' || arms(e) < 1) return null; let b = null, bd = 1.75; const f = dirOf(e.look);
  for (const h of hunters()) {
    if (h === e || h.state != 'down' || h.lie == null || h.away || abs(h.pos[1] - e.pos[1]) > 1.3) continue;
    const p = tagBodyPos(h), d = dist2(p, e.pos); if (d < bd && (d < .7 || ((p[0] - e.pos[0]) * f[0] + (p[2] - e.pos[2]) * f[2]) / d > .2)) { bd = d; b = h }
  }
  return b ? {a: 'help', b, t: 60, p: tagBodyPos(b), s: 'Hold to help them up'} : null;
}
