# Stream: spectate (names when close, spectating)

## Owner's words (verbatim)
"Make sure that if you're close to your friends or close to the players, you can see their name above their head, but you have
to be like close proximity. It's not going to be like in the middle of a fight while everyone's running. You can see the name,
and make sure that on touch screen you have to like tap a button left or right. Like the sides of the screen should become like
semi-transparent areas that you touch to switch to different people, so you can like slide around in 3D and view at them. Make
sure for keyboard, mouse, that you can still spectate them, and then you have to either push a button or click to view something
else, and it's appropriate to different things."

## Work
1. Names above heads, only up close: when another player (friends first-class, everyone else too) is within ~4-5 m, in view
   and not occluded, their name (through cleanText) fades in above their head: small, crisp, readable, world-anchored with a
   subtle shadow, scaled sensibly with distance; it fades out beyond the range, when they are behind walls/trees, and during
   action (either of you sprinting, fighting, being grabbed, the monster near/visible, or within ~2 s of combat) so fights stay
   clean. Friends get a small friend mark. Never on yourself. The monster never shows a name to hunters (and hunters' names are
   not shown to the monster player unless very close and calm, design-wise; document the choice). This supersedes the old
   "never above the head" note: keep the chest name tag too if it still looks good, or remove it if redundant — pick the
   cleaner result and update DESIGN.md.
2. Spectating (after you die, or while waiting to join): a proper spectator camera.
   - Touch: the left and right edges of the screen become tall semi-transparent tap zones (with a subtle chevron) to switch
     to the previous/next person; dragging anywhere else orbits the camera around the current person in 3D (and pinch to
     zoom), smooth and inertial; a small label shows who you are watching (name, hunter/monster, alive/down).
   - Keyboard and mouse: left click or D / Right arrow = next, right click or A / Left arrow = previous; mouse moves the orbit;
     wheel zooms; Space toggles a free camera (WASD fly, limited to stay near players and inside the world) where appropriate;
     Esc pauses. Gamepad: bumpers switch, right stick orbits, triggers zoom.
   - Watch the living first (hunters and the monster); skip the dead; follow the action smartly on start (who is closest to the
     monster). Respect fairness: dead hunters spectating must not leak info to living teammates beyond what the design allows
     (no voice/chat exists? check; if a chat exists, dead chat only to the dead).
   - Works in solo, host and client, on phones in both orientations, with clean transitions (no snapping: smooth camera glides
     between people).
3. Tests: Playwright scenarios (die early, spectate, switch with each input type, orbit, zoom), screenshots at phone landscape
   and desktop, and a check that names appear/disappear with distance and action.

## Added by the requirements audit
- Decision on names (record it in docs/DESIGN.md "Names and family-friendly mode"): msg 61 overrides msg 14. Msg 14 said "it does
  display like a name tag on their chest ... it's not like something that displays above their head"; msg 61 says "you can see
  their name above their head, but you have to be like close proximity". The overhead name, shown up close and only in calm
  moments, is the requirement. The embroidered chest tag from stream/characters2 may stay as a physical detail, but it must not
  show the same name twice at the same moment, so fade one out when the overhead name is shown. Every displayed name goes
  through cleanText (family-friendly mode, msg 14).
- Today main only has "next person" (specGo(1) in 85-fx-camera-input.js, "Click/Tap: See the others"). Keep it working while
  adding previous, the edge zones, the orbit camera and the pad bumpers. Prompts follow the input device (padName, Tap/Click).
- Any distance shown, such as "120 ft away" in the spectator label, goes through fmtLen/fmtDist (ui-phone's 97-units.js:
  feet and inches by default, metric by setting, msg 49 and 63).

## Added later by the owner: simple word prompts
"There should be on-screen word prompts for, like, the monster is, or, like, somebody's being attacked, or hold X or whatever to
pick up this. Like, there should be simple prompts like that."
- A small, clean prompt system (this stream owns it; other streams' prompts route through it): short words on screen for
  moments that matter, consistent style, never clutter, brief, then gone; respects the no-HUD rule as the owner's explicit
  exception (like the aim dot).
  - Interaction prompts near the aim point/object: "Hold E to pick up the axe", "Press E to light your torch", "Hold E to ask
    Tobin for the flashlight", "Press E to break the branch", "Hold E to help Mara up" — with the player's own binding and the
    right glyph for their device (touch: "Tap" plus a contextual touch button).
  - Alerts at the top-centre: "The monster is near" (when it is close and you would plausibly sense it, not a wallhack), "Mara
    is being attacked!" (teammate being hit or grabbed, with a direction hint), "Tobin is down", "You are bleeding", "Your torch
    went out", "Dawn is coming"; for the monster: "Hunters nearby", "Your vision is recharging" etc. as appropriate.
  - A setting to reduce or turn off prompts (Full / Minimal / Off), default Full.
