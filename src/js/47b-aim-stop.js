/* ===== When aiming starts and stops (owner message 103: "once you start aiming theres a way to stop aiming (running, or
   something or button)") =====
   Aiming is a gun held on its sights, or a throw held back (the dot shows where it comes down: 87-aim-dot). It stops, with
   nothing fired and nothing thrown, when:
   - Run is pressed (you stop aiming and run; aiming again takes a fresh press);
   - Cancel is pressed, or on touch the thumb slides up (85b-cancel);
   - Aim is let go (a gun) or tapped again (Aim set to tap on, tap off);
   - you are hit down or grabbed, sit, climb, swim, or what is in your hands changes;
   - a menu, the phone or the chat opens, the window is left, the controller goes away, or a button was let go where the
     page could not see it. */
const AIMS = {key: null, run: false};
/* the aim control went down. job: only that part of it, from a control of its own (80b-jobs) */
function aimDown(job) {
  const e = G.me; if (!e || !alive(e)) return;
  const j = !e.mon && gunUp(e) ? 'sight' : e.mon && !e.tool && e.state != 'hold' ? 'mgrab' : 'athrow';
  /* a throw with a control of its own throws a loaded gun too */
  if (job == 'athrow' && j == 'sight') { if (e.fh) return; /* (nobody throws the flare gun away) */ IN.rmb = 1; IN.thw = 1; IN.thT = performance.now(); return }
  if (job ? job != j : !jobHere(j)) return;
  IN.rmb = IN.ap = 1; throwAimDown();
  IN.thE = !job && !e.mon && IN.thw && !!e.tool && !!GUNS[e.tool.k] && jobHere('sight');   // (an empty gun, held back only because it is empty)
}
function aimUp() { IN.rmb = 0; throwAimUp() }
/* a person holding a gun up or a throw back */
const aiming = e => !!e && !e.mon && /^(aim|gun|throw)$/.test(loadKind(e) || '');
/* Run: stops aiming first, then runs */
function runDown() {
  const was = aiming(G.me) && cancelLoad();
  if (ctlOf('run')) IN.trun = was || !IN.trun; else IN.d.run = 1;
}
/* everything held is let go, and nothing it would have done on letting go happens */
function letGoAll() {
  if (IN.d.jump || IN.d.atkh || IN.thw || IN.uk) IN.e.canc = 1;
  IN.d = {}; IN.rmb = IN.ap = IN.thw = IN.ad = IN.aid = 0; IN.hp = {}; IN.uk = IN.jd = null; IN.trun = false; INM.aim = 0;
}
/* every frame (81 bindTick): aiming never outlives what it was started with */
const aimKey = e => [e.id, e.state, (e.fh || {}).k, (e.tool || {}).id, !!e.seat, !!e.brb, !!e.wsw].join('|');
function aimGuard() {
  /* on a touch screen the Run button sets these itself: a second thumb on it stops the aim as well */
  if (DEV == 'touch') { const r = !!(IN.d.run || IN.trun); if (r && !AIMS.run && aiming(G.me)) cancelLoad(); AIMS.run = r }
  const e = G.me, held = IN.rmb || IN.thw || IN.uk || INM.aim;
  if (!playing() || !e) { AIMS.key = null; return }
  if (navUi()) { if (held || [...BH.keys()].some(a => a != 'talk' && a != 'pause')) bindFree(); AIMS.key = null; return }
  if (!(IN.rmb && !e.mon || IN.thw || INM.aim)) { AIMS.key = null; return }
  /* shells came while Aim was held on an empty gun: it comes up now, and letting go does not throw it away (owner message 389) */
  if (IN.thw && IN.thE && gunUp(e)) { IN.thw = IN.thE = 0 }
  const k = aimKey(e); if (AIMS.key == null) AIMS.key = k; else if (AIMS.key != k) { AIMS.key = null; IN.thw = IN.rmb = 0; INM.aim = 0; if (IN.uk == 'gun' || IN.uk == 'throw') IN.uk = null }
}
/* a mouse button let go where the page never saw it (over another program): the next real move of the mouse says which
   buttons are down. (The browser makes up a move of its own when the page changes under the pointer, without buttons) */
const MBIT = {M0: 1, M1: 4, M2: 2, M3: 8, M4: 16};
function mouseLost(e) {
  if (!e.movementX && !e.movementY || !BH.size || !e.isTrusted || e.sourceCapabilities?.firesTouchEvents) return;
  const gone = new Set; for (const h of BH.values()) for (const t of h) { const b = t.startsWith('kb:') && MBIT[t.slice(3)]; if (b && !(e.buttons & b)) gone.add(t.slice(3)) }
  if (!gone.size) { mouseLost.n = 0; return }
  if ((mouseLost.n = (mouseLost.n || 0) + 1) < 2) return; mouseLost.n = 0;
  IN.thw = IN.rmb = 0; IN.uk = null; for (const t of gone) bindTok('kb', t, 0);
}
addEventListener('mousemove', mouseLost, true);
