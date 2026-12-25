/* ===== Letting go (owner message 279: "it's making me move when I'm not moving and crouching when you're not crouching") =====
   Input is only what a hand is doing now. Everything a hand holds down (IN, 85) is let go of the moment the hand cannot be
   relied on any more: another screen comes up, a menu, a new night, another body, another device in use, the app switched
   away from. What a hand really still holds is pressed again; nothing is ever fired or thrown by letting go this way.
   - handsOff(): the hands only. A crouch or lying down that was tapped (a stance on the crouch button, not a held one)
     stays: it is the same body, and the button shows it.
   - handsOff(1): another body or another night: the stance goes too, everybody starts on their feet.
   Fingers: every finger on a button, the stick or the view is kept in FINGERS until it is lifted, wherever that is heard
   (its button may have been built anew under it). A finger whose end the phone never tells the page about is noticed by the
   next touch: a touch that is the only one on the glass means every earlier finger is gone.
   The controller is read anew every frame (86 padPoll). */
const FINGERS = new Map();   // pointer id -> {x: its button, t, up(event), lost()}
const THM = {L: null, R: null};   // the finger on the stick, the finger that turns the view (86)

function handsOff(all) {
  Object.assign(IN, {d: {}, e: {}, mx: 0, my: 0, pm: null, rmb: 0, thw: 0, uk: null, uh: 0, aid: 0, an: 0, ad: 0, trun: false, vwT: 0, hdT: 0, dlT: 0, flt: 0});
  INM.aim = INM.rmb = 0; ATP.h = null; CXL.btn = null; CXL.armed = 0;
  for (const h of FINGERS.values()) if (h.x) thumbOff(h.x);
  FINGERS.clear(); THM.L = THM.R = null; stkStill();
  if (all) { IN.cr = false; stanceSet(0); handsOff.me = G.me }
}
/* another body than a moment ago (dead, or somebody else now), however that came about: logic, every frame */
function handsWatch() {
  const me = G.me, al = !!me && alive(me);
  if (me !== handsOff.me || handsOff.al && !al) handsOff(1);
  handsOff.me = me; handsOff.al = al;
}

/* ---------- fingers ---------- */
/* a button that was built anew under the thumb stays in the page, unseen, until the thumb is off it (86 buildTouch): some
   phones tell nobody about the end of a touch whose button is gone */
function thumbOff(x) { x.classList.remove('on'); if (x._old) x.remove() }
function thumbUp(e) {
  const h = FINGERS.get(e.pointerId); if (!h) return;
  FINGERS.delete(e.pointerId); if (h.x && e.type == 'pointercancel') thumbQuiet();
  h.up(e); if (h.x) thumbOff(h.x);
}
/* the phone took the finger (a gesture, a call): what it was loading is called off, and it was no tap */
function thumbQuiet() { cancelLoad(); IN.ct = -1e9; IN.ad = IN.thw = IN.flt = 0 }
function thumbLost(id) { thumbUp({pointerId: id, type: 'pointercancel', clientX: 0, clientY: 0, stopPropagation() {}}) }
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, thumbUp, true);
/* (looked at a moment after the event: which of the two kinds of event comes first is not the same on every phone) */
const thumbsLeft = (ids, wait) => { if (ids.length) setTimeout(() => ids.forEach(i => FINGERS.has(i) && thumbLost(i)), wait) };
addEventListener('touchstart', e => {
  if (e.touches.length != e.changedTouches.length) return;   // other fingers are on the glass as well
  const now = performance.now(); thumbsLeft([...FINGERS].filter(([, h]) => h.touch && now - h.t > 60).map(q => q[0]), 0);
}, {capture: true, passive: true});
for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { if (!e.touches.length) thumbsLeft([...FINGERS].filter(([, h]) => h.touch).map(q => q[0]), 80) }, {capture: true, passive: true});
/* the keys: a Mac tells nobody about a key let go of while Command is down */
addEventListener('keyup', e => { if (e.key == 'Meta' || e.key == 'OS') IN.d = {} });
