/* ===== Hold or toggle: run, crouch, aim =====
   Settings (no screen for them yet; menu can add one): S.runToggle, S.crouchToggle, S.aimToggle.
   Default is hold for all three on keyboard and mouse. On touch, crouch keeps cycling with a tap unless
   S.crouchToggle is set to false. These only shape the input state (I.run, I.stance, I.aim) the
   simulation receives, so the host, clients and AI all see the same thing.

   Crouch, hold mode: hold to crouch, double-tap to lie down / get up again.
   Crouch, toggle mode: tap cycles stand, crouch, prone (holding adds one level while held).
   Aim, toggle mode: press the aim button once to raise the gun, again to lower it. */
const INM = {st: 0, taps: [], prone: 0, rmb: 0, aim: 0};
/* the stance is set by the game, not by the button (a jump, a new night, coming back): 0 stands, 1 crouches, 2 lies. Setting IN.st
   alone looked like two quick taps to stanceNow, and people lay down by themselves (owner message 279) */
function stanceSet(v) { IN.st = v; INM.st = v; INM.prone = v == 2 ? 1 : 0; INM.taps = [] }

const crouchToggles = () => S.crouchToggle ?? !!TOUCH;

/* the stance for this frame: 0 stand, 1 crouch, 2 prone */
function stanceNow() {
  if (crouchToggles()) return stance();
  const now = performance.now();
  /* crUp counts quick taps in IN.st: two of them close together lie down, or get up */
  const st = IN.st || 0;
  if (st != INM.st) {
    const n = (st - INM.st + 3) % 3 || 3;
    INM.st = st; INM.taps = INM.taps.filter(t => now - t < 450); for (let i = 0; i < n; i++) INM.taps.push(now);
    if (INM.taps.length >= 2) { INM.prone = INM.prone ? 0 : 1; INM.taps = [] }
  }
  /* holding crouch while lying down gets you up to a crouch */
  if (INM.prone && IN.d.crouch && now - (IN.ct || 0) > 260) INM.prone = 0;
  return INM.prone ? 2 : IN.d.crouch ? 1 : 0;
}

/* aiming: held by default, or latched on and off with each press */
function aimNow(e) {
  const r = IN.rmb ? 1 : 0;
  if (!S.aimToggle || e.mon) { INM.aim = 0; INM.rmb = r; return r }
  if (r && !INM.rmb) INM.aim = INM.aim ? 0 : 1;
  INM.rmb = r;
  const gun = inHand(e) && (GUNS[inHand(e).k] || inHand(e).k == 'flaregun');

  if (!gun || e.state != 'ok') INM.aim = 0;
  return INM.aim;
}
