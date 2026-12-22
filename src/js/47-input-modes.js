/* ===== Hold or toggle: run, crouch, aim =====
   Settings (Controls, General): S.runToggle, S.crouchToggle, S.aimToggle.
   Run and aim default to hold. Crouch defaults to a tap that cycles stand, crouch, lie down on every input
   (S.crouchToggle false: hold to crouch, double-tap to lie down). These only shape the input state (I.run,
   I.stance, I.aim) the simulation receives, so the host, clients and AI all see the same thing.

   Crouch, hold mode: hold to crouch, double-tap to lie down / get up again.
   Crouch, toggle mode: tap cycles stand, crouch, prone (holding adds one level while held).
   Aim, toggle mode: press the aim button once to raise the gun, again to lower it; a throw is aimed the same way and
   goes with Use. */
const INM = {st: 0, taps: [], prone: 0, rmb: 0, aim: 0, tl: 0};

/* the crouch button cycles stand, crouch, lie down on every input unless Settings asks for hold (owner: 'the crouch button doesn't cycle') */
const crouchToggles = () => S.crouchToggle ?? true;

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

/* aiming: held by default, or latched on and off with each press (when it starts and stops: 47b-aim-stop) */
function aimNow(e) {
  const r = IN.rmb ? 1 : 0;
  /* the touch Throw button held on a loaded gun aims a throw, not the sights (87-aim-dot throwAimDown) */
  if (IN.thg) { INM.rmb = r; return 0 }
  if (e.mon || IN.thw) { INM.aim = 0; INM.rmb = r; return r || IN.thl ? 1 : 0 }
  /* the touch Use button holding a gun up, and hold-to-aim */
  if (IN.tua) { INM.rmb = r; return 1 }
  if (!S.aimToggle && !INM.tl) { INM.aim = 0; INM.rmb = r; return r }
  if (S.aimToggle && r && !INM.rmb) INM.aim = INM.aim ? 0 : 1;
  INM.rmb = r;
  const gun = e.tool && GUN[e.tool.k];/* every gun kind (88-weapons GUN) */
  if (!gun || !/^(ok|crawl|down)$/.test(e.state)) INM.aim = INM.tl = 0;
  return INM.aim;
}
