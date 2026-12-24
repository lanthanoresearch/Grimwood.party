/* ===== Hold or toggle: run, crouch, aim =====
   Settings, Controls: each way of playing has its own (81c ctlOf 'run', 'crouch', 'aim').
   Default is hold for all three on keyboard and mouse and on a controller. On touch, crouch cycles with a tap unless
   that is switched off. These only shape the input state (I.run, I.stance, I.aim) the
   simulation receives, so the host, clients and AI all see the same thing.

   How low you are is one thing for every way of playing, IN.st: 0 on your feet, 1 crouched, 2 lying down. It stays when you
   go from a controller to keys and back, and whatever sets it to 0 (Jump, getting up, a new night) has you standing. (It
   used to count taps too, so a jump after one tap of Crouch laid you down: owner message 279)
   Crouch, hold mode: hold to crouch, tap twice quickly to lie down / get up again.
   Crouch, tap mode: tap cycles stand, crouch, lie down (holding adds one level while held).
   On a controller (owner message 284: "one button to switch between crouching, crawling, standing") every press is one step,
   at once; holding it and letting go do nothing.
   Aim, toggle mode: press the aim button once to raise the gun, again to lower it. */
const INM = {tap: 0, rmb: 0, aim: 0, get prone() { return IN.st == 2 ? 1 : 0 }, set prone(v) { IN.st = v ? 2 : 0 }};

/* the stance is set by the game, not by the button (a jump, a new night, coming back): 0 stands, 1 crouches, 2 lies. The only
   place outside the button itself */
function stanceSet(v) { IN.st = v; INM.tap = 0 }

/* a controller always steps */
const crouchToggles = () => !TOUCH && DEV == 'pad' || !!ctlOf('crouch', TOUCH ? 'touch' : DEV);
/* the next step. Lying down can have a control of its own: then this one only crouches and stands (80b-jobs) */
const crStep = () => { IN.st = jobHere('lie') ? ((IN.st || 0) + 1) % 3 : IN.st ? 0 : 1 };
function crDown() { IN.ct = performance.now(); IN.d.crouch = 1 }
function crUp() {
  const now = performance.now(), quick = IN.d.crouch && now - IN.ct <= 260; IN.d.crouch = 0; if (!quick) return;
  if (crouchToggles()) return crStep();
  if (IN.st == 1) { IN.st = 0; INM.tap = 0 }   // (left crouched by a controller)
  else if (now - INM.tap < 450) { INM.tap = 0; IN.st = IN.st || !jobHere('lie') ? 0 : 2 }
  else INM.tap = now;
}

/* the stance for this frame: 0 stand, 1 crouch, 2 lying down */
function stanceNow() {
  const st = IN.st || 0, held = IN.d.crouch && performance.now() - (IN.ct || 0) > 260;
  if (crouchToggles()) return min(2, st + (held ? 1 : 0));
  /* holding crouch while lying down gets you up to a crouch */
  if (held && st) IN.st = 0;
  return IN.d.crouch && IN.st != 2 ? 1 : IN.st || 0;
}

/* aiming: held by default, or latched on and off with each press */
function aimNow(e) {
  const r = IN.rmb ? 1 : 0, pr = r && !INM.rmb || IN.ap; IN.ap = 0;   // (ap: a press shorter than a frame)
  /* a loaded gun being thrown is not aimed; the touch button that holds a gun up is never "tapped on" */
  if (IN.thw && !e.mon && gunUp(e)) { INM.aim = 0; INM.rmb = r; return 0 }
  if (IN.uk == 'gun' && IN.touchUse) { INM.aim = 0; INM.rmb = r; return 1 }
  if (!ctlOf('aim') || e.mon) { INM.aim = 0; INM.rmb = r; return r }
  if (pr) INM.aim = INM.aim ? 0 : 1;
  INM.rmb = r;
  const gun = inHand(e) && (GUNS[inHand(e).k] || inHand(e).k == 'flaregun');
  if (!gun || e.state != 'ok') INM.aim = 0;
  return INM.aim;
}
