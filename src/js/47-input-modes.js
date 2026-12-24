/* ===== Hold or toggle: run, crouch, aim =====
   Settings, Controls: each way of playing has its own (81c ctlOf 'run', 'crouch', 'aim').
   Default is hold for all three on keyboard and mouse and on a controller. On touch, crouch cycles with a tap unless
   that is switched off. These only shape the input state (I.run, I.stance, I.aim) the
   simulation receives, so the host, clients and AI all see the same thing.

   Crouch, hold mode: hold to crouch, double-tap to lie down / get up again.
   Crouch, toggle mode: tap cycles stand, crouch, prone (holding adds one level while held).
   Aim, toggle mode: press the aim button once to raise the gun, again to lower it. */
const INM = {st: 0, taps: [], prone: 0, rmb: 0, aim: 0};

const crouchToggles = () => !!ctlOf('crouch', TOUCH ? 'touch' : DEV);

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
  const r = IN.rmb ? 1 : 0, pr = r && !INM.rmb || IN.ap; IN.ap = 0;   // (ap: a press shorter than a frame)
  /* a loaded gun being thrown is not aimed; the touch button that holds a gun up is never "tapped on" */
  if (IN.thw && !e.mon && e.tool && e.tool.ammo > 0) { INM.aim = 0; INM.rmb = r; return 0 }
  if (IN.uk == 'gun' && IN.touchUse) { INM.aim = 0; INM.rmb = r; return 1 }
  if (!ctlOf('aim') || e.mon) { INM.aim = 0; INM.rmb = r; return r }
  if (pr) INM.aim = INM.aim ? 0 : 1;
  INM.rmb = r;
  const gun = e.tool && (e.tool.k == 'revolver' || e.tool.k == 'shotgun');
  if (!gun || e.state != 'ok') INM.aim = 0;
  return INM.aim;
}
