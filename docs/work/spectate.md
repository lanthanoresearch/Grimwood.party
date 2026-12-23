# Stream: spectate (names when close, spectating)

**Names: see docs/work/names.md (message 122); it replaces item 1 and the decision on names below.**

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

## Added later by the owner (message 70): cutscenes, the end-of-night body viewer, labels, spectating on touch
"make sure that cutscenes don't clip through people, make sure at the end of the game where all the bodies are everywhere, you can scroll through the list and you see players where they actually were, and you can kind of hover around them and view them and stuff like that, and it's realistically like where they were placed, like in the game. Make sure that people's names are visible above their head if you've got labels turned on in settings and stuff, and it shows you who's who when you're close to them and you're not in the middle of a fight or anything. It just, the whole thing needs to be really, really good. Make sure that the server keeps your game running. If you leave it, you can rejoin it. Just like make sure everything's robust. Each player has to have a profile except for AIs. You can just look at their profile, it says AI, it shows you how they looked, all their stats and stuff, but it's very clear it's an AI. Their profile is not going to stick around. Make sure that you can rewrite your controls to anything you want. Like you have full customization when it comes to your controls. Everything should work really good for keyboard and mouse, touchscreen, just remote or controller. Make sure that when you die, your controls, if you're using touchscreen, go away, and there's buttons on the left and right to switch through different people, and you can drag around the center and see players and view them in 3D and stuff. Just make sure it's a really good AAA type game."
- Cutscenes never clip through people (or the monster, trees, props): cutscene cameras check what is between them and their
  subject and move/cut around it; people placed in cutscenes stand where they do not intersect anything.
- End of the night: the results list is a viewer. Scrolling or stepping through the list flies the camera (smooth glide) to
  where each person actually is in the world at the end (dead bodies exactly where and how they lie, survivors where they
  stand, the monster too), and you can orbit/hover around them in 3D (drag on touch, mouse/stick to orbit, wheel/pinch/trigger
  to zoom). Works for host and clients from the same synced end state.
- Names above heads follow the Labels/Names setting in Settings (add one if missing: on by default): when on, a person's name
  shows above their head when you are close and calm (not in a fight), as in item 1 above.
- When you die on touch, the play controls fade away; semi-transparent left/right buttons at the screen edges switch people;
  dragging in the middle orbits the camera in 3D around the watched person (pinch to zoom). Same with keyboard/mouse and pad.
