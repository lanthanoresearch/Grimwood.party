/* ===== When aiming starts and stops (owner message 103: 'once you start aiming theres a way to stop aiming') =====
   Aiming is one of: a gun held on its sights, or a throw being aimed (the dot follows the arc). Every way to start it
   goes through aimDown, every way it ends without a shot or a throw goes through stopAim, on every device.
   It stops when:
   - Run is pressed (the one rule everywhere: run beats aim, then you run; aiming again takes a fresh press). While you
     aim you walk, also when Run was already held as you started: the newest press wins;
   - the Stop aiming action is pressed; or, tap-to-aim, Aim is tapped again; or, hold-to-aim, a gun's Aim is let go
     (a throw goes when you let go, so it is called off with Run or Stop aiming first);
   - on touch the thumb slides onto the Stop button (Pick up turns into it while you aim), or taps it;
   - you are hit down, grabbed, die, sit, climb, swim, start breaking a branch, or what is in your hands changes;
   - a menu, the pause screen or the chat opens, the window loses focus, the controller goes away, or a button was let
     go where the page could not see it. None of those fires or throws.
   IN.rmb the aim control is down; IN.thw a throw is being aimed; IN.thl it was tapped on (stays until Use throws it);
   IN.tua the touch Use button is holding a gun up; INM.aim a gun tapped up (INM.tl: by the touch Aim button). */
const AIMS = {on: 0, key: '', at: 0};
const RUN_CUTS_SHOT = .22;   // s: a shot's recoil shows this long before Run lowers the gun

const aimGun = e => !!(e && !e.mon && e.tool && GUN[e.tool.k]);
/* what you are aiming right now: 'gun', 'throw', or '' */
function aimState(e = G.me) {
  if (!e || !alive(e)) return '';
  if (throwAiming(e)) return 'throw';
  if (aimGun(e) && !IN.thg && e.tool.ammo > 0 && (IN.tua || INM.aim || IN.rmb && !S.aimToggle)) return 'gun';
  return '';
}
/* the host and the prediction ask the same question (40-sim, 72-netsync, 88-weapons): is this input holding a gun up?
   A player who runs is not aiming. (The AI's own hunters decide for themselves.) */
const aimHeld = (e, I) => !!I.aim && !(I.run && !e.ai);
const shotHeld = (e, I) => !!(e.anim && e.anim.n == 'shot' && !(I.run && !e.ai && e.anim.t > RUN_CUTS_SHOT));

/* the aim control went down. o.job: only that job (a control of its own, 80b-jobs); o.toss: the touch Throw button (a
   loaded gun can be thrown away with it, on a deliberate hold); o.tap: tapped on, whatever the setting says */
function aimDown(o = {}) {
  const e = G.me; if (!e || !alive(e)) return;
  /* in its hands: the button is a blow, at once (40-sim struggle) */
  if (e.state == 'held' || e.state == 'pinned') { if (!o.job || o.job != 'sight') IN.e.thr = 1; return }
  /* while it reloads it is still a gun you aim, not a thing to throw */
  const loaded = aimGun(e) && (e.tool.ammo > 0 || spareOf(e, e.tool.k) > 0) && !o.toss, tap = o.tap ?? !!S.aimToggle;
  const job = loaded ? 'sight' : e.mon && !e.tool && e.state != 'hold' ? 'mgrab' : 'athrow';
  if (o.job ? o.job != job && !(o.job == 'athrow' && loaded) : !jobHere(job)) return;
  /* tapped on already: this tap is the one that stops it */
  if (tap && (job == 'sight' ? INM.aim : IN.thl)) { stopAim(); INM.rmb = 1; return }
  IN.trun = false;
  if (job == 'sight' && o.job != 'athrow') {
    IN.rmb = 1; IN.thw = 0; IN.thg = 0;
    if (tap) { INM.aim = 1; INM.tl = S.aimToggle ? 0 : 1; INM.rmb = 1 }
    return;
  }
  IN.rmb = 1; throwAimDown(o.toss || o.job == 'athrow' ? 1 : 0);
  if (IN.thw && tap) IN.thl = 1;
}
/* and came back up: a throw goes, a gun comes down (tapped on, neither does) */
function aimUp() {
  IN.rmb = 0; IN.d.grab = 0;
  if (!IN.thl) throwAimUp();
}
/* a throw that was tapped on goes with Use */
function aimThrowNow() { if (!IN.thl || !IN.thw) return false; IN.thl = IN.thw = IN.thg = IN.rmb = 0; IN.e.thr = 1; return true }

/* stop aiming, with nothing fired and nothing thrown. Returns whether you were */
function stopAim() {
  const was = !!(aimState() || IN.thw || INM.aim || IN.tua);
  IN.thw = IN.thg = IN.thl = IN.tua = 0; INM.aim = INM.tl = INM.rmb = 0;
  /* the monster's Aim with empty hands is its grab: leave that alone */
  if (was || !(G.me && G.me.mon)) IN.rmb = 0;
  /* the touch Use button that held the gun up: letting go of it must not fire */
  if (IN.uk == 'gun' && IN.touchUse) IN.uk = null;
  AIMS.on = 0;
  return was;
}
/* Run: stops aiming first, then runs */
function runDown() {
  if (stopAim() && S.runToggle) { IN.trun = true; return }
  if (S.runToggle) IN.trun = !IN.trun; else IN.d.run = 1;
}
/* everything held down is let go, and nothing it would have done on release happens (window left, menu opened, a
   controller unplugged): no shot, no throw, no swing, nothing dropped, no crouch */
function letGoAll() {
  stopAim(); IN.rmb = 0;
  IN.uk = null; IN.ad = 0; IN.aid = 0; IN.trun = false; IN.jd = null;
  const st = IN.st; IN.d = {}; IN.st = st;
}

/* every frame (81-binds bindTick), in menus too: aiming never outlives what it was started with */
const aimKey = e => !e ? '' : [e.state, (thrown(e) || {}).id, !!e.wsw, !!e.seat, !!e.brb].join('|');
function aimGuard() {
  const e = G.me, a = aimState(e) || (IN.thw ? 'throw' : e && !alive(e) && (IN.rmb || INM.aim || IN.tua) ? 'gun' : '');
  if (!a) {
    /* the gun ran dry with Aim still down: it comes up again once it is loaded, unless something else is in your hands */
    if (AIMS.on && aimKey(e) != AIMS.key) stopAim();
    if (!IN.rmb && !INM.aim) AIMS.on = 0;
    /* tapped up with a gun that is now empty and nothing left to load it with */
    if (INM.aim && aimGun(e) && !(e.tool.ammo > 0) && !spareOf(e, e.tool.k)) INM.aim = INM.tl = 0;
    return;
  }
  const typing_ = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName || '') && document.activeElement.type != 'range';
  if (!playing() || paused || waiting || G.winner || !e || !alive(e) || typing_) { stopAim(); return }
  const k = aimKey(e);
  if (!AIMS.on) {
    AIMS.on = 1; AIMS.key = k;
    /* places where nothing can be aimed */
    if (e.wsw || e.seat || e.brb || /held|pinned|kill|tree|dead/.test(e.state)) stopAim();
  } else if (AIMS.key != k) stopAim();
}

/* a mouse button let go where the page never saw it (outside the window, over another program): the next move of the
   mouse says which buttons are really down */
const MBIT = {M0: 1, M1: 4, M2: 2, M3: 8, M4: 16};
function mouseLost(e) {
  /* the browser makes up a move of its own when the page changes under the pointer, with no buttons in it: only a mouse
     that really moved counts, twice in a row */
  if (!e.movementX && !e.movementY) return;
  if (!BH.size || !e.isTrusted || e.pointerType == 'touch' || e.sourceCapabilities?.firesTouchEvents) return;
  const gone = new Set();
  for (const h of BH.values()) for (const t of h) { const b = MBIT[t.slice(2)]; if (t[0] == 'k' && b && !(e.buttons & b)) gone.add(t.slice(2)) }
  if (!gone.size) { mouseLost.n = 0; return }
  if ((mouseLost.n = (mouseLost.n || 0) + 1) < 2) return; mouseLost.n = 0;
  stopAim(); IN.uk = null;
  for (const t of gone) bindTok('kb', t, 0);
}
addEventListener('mousemove', mouseLost, true);
