/* ===== Hands off: whatever takes the screen, the night, the body or the device away lets go of everything =====
   (owner message 279: "it's making me move when I'm not moving and crouching when you're not crouching")
   What a person does is only what a hand is doing now. So every other screen, a new night, another body, another device in
   the hands and a page out of sight let go: of the keys and buttons (81 bindFree) and of the fingers as well. A finger still
   on the glass does nothing more until it is lifted and put down again, and nothing is ever fired or thrown by this.
   - handsOff(): the hands only. A crouch or lying down that was tapped stays: it is the same body.
   - handsOff(1): another body or another night: the stance goes too, everybody starts on their feet.
   Fingers: the buttons and the stick (86) and Get up (86b) hear their own finger lifted. Some phones never say so (a gesture
   of the phone's own, a call): then the next touch that is the only one on the glass says that every earlier finger is gone,
   and they are told what the phone should have told them. */
const DOWN = new Map();   // pointer id -> {touch, on: the button it is on, or #touch (the stick, the view)}

function fingerGone(id) {
  const h = DOWN.get(id); if (!h) return;
  DOWN.delete(id);
  if (h.on === CXL.btn) CXL.armed = 1;   // what it was loading is called off (85b)
  if (h.on !== $('touch')) IN.ct = -1e9;   // and it was no tap
  h.on.dispatchEvent(new PointerEvent('pointercancel', {pointerId: id, pointerType: 'touch', clientX: 0, clientY: 0}));
}
function handsOff(all) {
  bindFree(); for (const id of [...DOWN.keys()]) fingerGone(id);
  IN.mx = IN.my = 0; IN.pm = null; CXL.btn = null; CXL.armed = 0;
  if (all) { IN.e = {}; IN.cr = false; stanceSet(0); handsOff.me = G.me }
}
/* another body than a moment ago (dead, or somebody else now), however that came about: logic, every frame */
function handsWatch() {
  const me = G.me, al = !!me && alive(me);
  if (me !== handsOff.me || handsOff.al && !al) handsOff(1);
  handsOff.me = me; handsOff.al = al;
}
/* (and before a new press counts: what is pressed first thing in a new body is meant for it) */
{ const t0 = bindTick; bindTick = dt => { handsWatch(); t0(dt) } }
addEventListener('keydown', handsWatch, true);
addEventListener('blur', () => handsOff());

let newest = null;   // the finger that came down last, wherever
const touchIds = () => [...DOWN].filter(([, h]) => h.touch).map(q => q[0]);
const fingersGone = (ids, wait) => { if (ids.length) setTimeout(() => ids.forEach(fingerGone), wait) };
addEventListener('pointerdown', e => {
  handsWatch();
  /* the first finger on the glass, says the phone: whatever is still down here was lifted unheard */
  if (e.pointerType == 'touch' && e.isPrimary) touchIds().forEach(fingerGone);
  const on = e.target?.closest?.('#touch .tb,#touch .gup') || (e.target === $('touch') ? e.target : null);
  if (e.pointerType == 'touch') newest = e.pointerId;
  if (on) DOWN.set(e.pointerId, {touch: e.pointerType == 'touch', on});
}, true);
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { DOWN.delete(e.pointerId) }, true);
/* the same by the other kind of event, where the first kind is wrong about it: one finger on the glass, so all but the
   newest are gone. (Never by the clock: a page busy for a moment between the two events let go of the finger that had
   just come down) */
addEventListener('touchstart', e => { if (e.touches.length == 1) fingersGone(touchIds().filter(id => id != newest), 0) }, {capture: true, passive: true});
for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { if (!e.touches.length) fingersGone(touchIds(), 80) }, {capture: true, passive: true});
/* a Mac tells nobody about a key let go of while Command is down */
addEventListener('keyup', e => { if (e.key == 'Meta' || e.key == 'OS') bindFree() });
