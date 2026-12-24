/* ===== What you can do with somebody, shown at them (docs/work/names.md, owner msg 122) =====
   Follow me, go on your own, ask for their light, bandage, help up, look at the tag, tell the others: the key and two or
   three words stand right under where their name is or would be, never at the bottom of the screen. One line, or two when a
   tap and a hold do different things. The ring round the key fills while it is held. On touch the button that does it
   lights up and the line says Hold or Tap. No name is in it: who they are is on their tag (14t), or over their head if
   that is turned on (52u). It is part of 'Show what you can pick up' (S.pick).
   What they answer is not written anywhere: a murmur and a nod or a shake of the head (askFx, teamFx). Only with 'See where
   sounds come from' on (S.hear, Accessibility) is it written over them too. */
const ATP = {el: null, x: null, rows: [], a: 0, who: null, s: ''};
/* what interact() offers that is done with a person */
const AT_ACT = {treat: 1, ask: 1, team: 1, tag: 1, tell: 1, help: 1};
const atDo = x => !!(x && AT_ACT[x.a]);
const THING = {flash: 'flashlight', torch: 'torch'};
const thingOf = k => THING[k] || (typeof CARRY != 'undefined' && CARRY[k] && CARRY[k].name || NAMES[k] || 'that').replace(/^(a|an|the) /i, '').toLowerCase();
const treatWord = x => x.tq ? 'Put on the tourniquet' : x.med ? 'Bandage them' : 'Tie off the wound';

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
    if (u.k == 'treat') { const h = entById(u.h); return h && h !== me ? {who: h, at: h.state == 'ok' ? 'head' : 'body', rows: [{act: 'act', hold: 1, t: treatWord({tq: me.tool && me.tool.k == 'tq' || !medN(me) && pkTq(me) > 0, med: medN(me) > 0}), k}]} : null }
    if (u.k == 'ask') { const a = askFor(me); return a ? {who: a.h, at: 'head', rows: [{act: 'act', hold: 1, t: 'Ask for the ' + thingOf(a.k), k}]} : null }
    if (u.k == 'help') { const h = entById(u.b); return h ? {who: h, at: 'body', rows: [{act: 'act', hold: 1, t: 'Help up', k: clamp(h.gp || 0)}]} : null }
    if (u.k == 'tag') { const h = entById(u.b); return h && u.t < .3 ? {who: h, at: 'body', rows: [{act: 'act', hold: 1, t: 'Look at the tag', k}]} : null }
    return null;
  }
  if (!atDo(x) || me.act) return null;
  if (x.a == 'treat') return {who: x.h, at: x.h.state == 'ok' ? 'head' : 'body', rows: [{act: 'act', hold: 1, t: treatWord(x), k: 0}]};
  if (x.a == 'help') return {who: x.b, at: 'body', rows: [{act: 'act', hold: 1, t: 'Help up', k: 0}]};
  if (x.a == 'tag') return {who: x.b, at: 'body', rows: [{act: 'act', hold: 1, t: 'Look at the tag', k: 0}]};
  if (x.a == 'tell') return {who: x.b, at: 'body', rows: [{act: 'act', t: 'Tell the others'}]};
  if (x.a == 'team') return {who: x.tm, at: 'head', rows: [{act: 'act', t: teamVerb(me, x.tm)}]};
  const tf = teamFor(me);
  return {who: x.tm, at: 'head', rows: [{act: 'act', hold: 1, t: 'Ask for the ' + thingOf((x.tm[x.sl] || {}).k), k: 0}, ...(tf === x.tm ? [{act: 'act', tap: 1, t: teamVerb(me, tf)}] : [])]};
}
/* the key as this player has it: their own key, the controller's button; on touch the words Hold or Tap (the button lights up) */
function atKey(r) {
  if (TOUCH && DEV != 'pad') return {touch: 1, s: r.act == 'drop' ? 'Drop' : r.hold ? 'Hold' : 'Tap'};
  return {s: DEV == 'pad' ? padName(padMap()[r.act == 'drop' ? 'drop' : 'act']) : keyName(S.keys[r.act])};
}
const AT_RING = 2 * Math.PI * 15;
/* each frame, once the camera stands (85 draw) */
function atHud() {
  const me = G.me, on = G.phase == 'play' && !paused && me && alive(me) && !me.mon && !$('hud').hidden && CAMV.rt && !(TAG.look && !TAG.look.t1 && me.use);
  const L = on && !G.winner && (S.pick && !S.realistic || coach.on || me.ask) ? atLines(me, ATP.x) : null;
  const now = performance.now() / 1000, dt = clamp(now - (ATP.t || now), 0, .1); ATP.t = now;
  if (!ATP.el) { if (!L && !ASKUI.msg) return; ATP.el = el('div'); ATP.el.id = 'atp'; ATP.cap = el('div'); ATP.cap.id = 'atc'; ATP.cap.setAttribute('aria-live', 'polite'); document.body.append(ATP.el, ATP.cap) }
  if (L) {
    const key = L.who.id + '|' + L.rows.map(r => { const k = atKey(r); return r.act + (r.hold ? 'h' : r.tap ? 't' : '') + k.s + (k.touch || '') + r.t }).join('|') + innerWidth;
    if (key != ATP.s) {
      ATP.s = key; ATP.el.textContent = '';
      ATP.rows = L.rows.map(r => {
        const w = el('p'), k = atKey(r), b = el('b', k.touch ? 'tw' : k.s.length > 2 ? 'wide' : null); let ring = null;
        if (!k.touch && r.hold && L.rows.length) w.append(el('i', null, 'Hold')); else if (!k.touch && r.tap) w.append(el('i', null, 'Tap'));
        b.append(el('span', null, k.s));
        if (r.k != null) { b.insertAdjacentHTML('beforeend', k.touch || k.s.length > 2 ? '<em class="bar"><u></u></em>' : '<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15"/><circle cx="17" cy="17" r="15" transform="rotate(-90 17 17)"/></svg>'); ring = b.lastElementChild }
        w.append(b, el('span', null, r.t)); ATP.el.append(w); return {ring, k: -1};
      });
      ATP.sz = [ATP.el.offsetWidth, ATP.el.offsetHeight];
    }
    L.rows.forEach((r, i) => { const q = ATP.rows[i]; if (!q || !q.ring || abs(q.k - r.k) < .004) return; q.k = r.k; if (q.ring.tagName == 'EM') q.ring.firstChild.style.width = r.k * 100 + '%'; else q.ring.lastElementChild.style.strokeDasharray = r.k * AT_RING + ' 200'; q.ring.classList.toggle('go', r.k > 0) });
    ATP.who = L.who; ATP.at = L.at;
  }
  /* where it stands: just over the head, right under the place of the name (52u lifts the name over it), so that it never
     covers a face; for somebody on the ground, over the middle of them */
  let p = null; const w = ATP.who;
  if (w && (L || ATP.a > 0)) {
    const q = ATP.at == 'body' ? add(tagBodyPos(w), [0, .34, 0]) : headTop(w), s = askProject(q), [W, H] = ATP.sz || [0, 0];
    if (s || L) {
      /* (looking straight down at somebody, or past them: it waits at the edge it left by, near enough to be read) */
      const c = s || [innerWidth / 2, innerHeight * .62]; p = [clamp(c[0], W / 2 + 10, innerWidth - W / 2 - 10), clamp(c[1] - H, 10 + atName(w), innerHeight - H - 10 - (TOUCH ? innerHeight * .12 : 0))];
    }
  }
  ATP.a = clamp(ATP.a + (L && p ? dt / .14 : -dt / .12)); const o = ATP.a.toFixed(2); if (ATP.o != o) { ATP.o = o; ATP.el.style.opacity = o }
  if (p) ATP.el.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) translate(-50%,0)';
  capHud(on);
}
/* how much room the name over somebody takes, and how far what stands under it lifts it (px) */
const atName = h => { const n = NAH.L.get(h.id); return n && n.a > .1 ? n.h + 3 : 0 };
const atLift = h => ATP.who === h && ATP.a > .05 && ATP.at == 'head' && ATP.sz ? (ATP.sz[1] + 5) * smooth(0, 1, ATP.a) : 0;
/* the words of somebody near, over them, clear of the list of who is talking: a name they found out, what they come out with
   themselves, or (S.hear) what they answer. ASKUI.msg {id, line, until} */
function capHud(on) {
  const m = ASKUI.msg, h = on && m && m.until > T0 && m.line ? entById(m.id) : null, c = ATP.cap;
  const s = h && !h.mon && alive(h) ? askProject(headTop(h)) : null; if (!s) { if (ATP.co != 0) { ATP.co = 0; c.style.opacity = 0 } return }
  if (ATP.cs != m.line + innerWidth) { ATP.cs = m.line + innerWidth; c.textContent = '“' + m.line + '”'; ATP.cz = [c.offsetWidth, c.offsetHeight] }
  const q = askPlace([s[0], s[1] - atName(h) - atLift(h)], ATP.cz);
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
