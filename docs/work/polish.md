# Stream: polish (requirements-audit gaps, merge checks, final quality pass and play test)

This file holds what the requirements audit (docs/REQUIREMENTS.md) found that no stream owned: work that fits no stream, and
checks on running streams (people/characters2, water, monster-play, ui-phone, motion) that can only be done after they merge.
Start each part only when the streams it names are merged into the main branch. Read docs/DESIGN.md first.

## Added by the requirements audit

### A. Controls, pause and remapping: MOVED to docs/work/controls.md (its own stream). Kept here for reference.

Owner (msg 2): "since this game is going to be a full screen game a lot of the time, you also need to have it where pause is
either escape or P or something that doesn't bring you out of full screen, because that can break the suspension."
1. Pause on Esc **and** P during play, without ever leaving full screen. In full screen call
   `navigator.keyboard.lock(['Escape'])` where supported (Chromium), so Esc reaches the game and pauses. Where it is not supported,
   P is the reliable pause key, and the pause screen says so ("Press P to pause"). Today 86-hud-touch.js maps only Escape to
   togglePause, and the IJKL keyboard preset binds KeyP to "drop light" (80-settings.js KBL): move that binding. Esc still
   closes dialogs first (how/adv/hist/set), as it does now. It works together with the Back button handling in join-anytime.

Owner (msg 2): "There should be separate layouts for your phone upright or your phone sideways. It shouldn't just try to keep the
same layout for up and down."
2. Separate touch layouts for portrait and landscape: store `S.pos` per orientation (e.g. `S.posP` / `S.posL`, migrating the old
   `S.pos` into landscape). The layout editor edits the layout of the current orientation and says which one it is. Each
   orientation gets good defaults and its own Reset. Switching orientation mid-game swaps layouts smoothly.

Owner (msg 2): "It should let you completely remap your clicks and key binds to do whatever you want it to. You should have the same
tools for controllers, pretty much anything. And you should pretty much have it where it's great and it comes with really good
defaults ... You can have the game controls be as simple or as complicated as you want."
3. Mouse buttons can be remapped: left, right, middle, back and forward, plus the wheel, can each be bound to any action in the
   same capture UI as keys. Today 80-settings.js says "Left mouse uses what is in your hands" and only keys can be rebound.
4. Gamepads get per-button rebinding (capture a button press for any action) on top of the 4 presets (PLY), with conflict
   warnings and Reset. The Xbox, PlayStation and generic button names follow padName.
5. Simple and Advanced control presets: Simple (fewest buttons, context actions merged on one "use" button, auto-run options)
   and Advanced (every action on its own input). Very good defaults on every input type. Switching preset never loses custom binds
   without asking.

Owner (msg 17): "by default, it shouldn't be tap the button to run and then tap to stop. It should be hold the button to run and
then release to stop. That should be a toggle you can change in settings."
6. Bug: `SET0.runT` defaults to `true` (80-settings.js:11), so the gamepad run button is tap-to-toggle by default
   (86-hud-touch.js:51 padPoll), and the visible "Run button" setting shows "Tap on, tap off". Set the default to hold, and
   migrate stored settings that still have the old default.
7. One "Run: Hold / Tap to toggle" setting that applies to keyboard, gamepad and touch. Today the visible toggle writes `S.runT`,
   which only the gamepad reads; the touch button reads `S.runToggle`, which has no UI; and the keyboard has no toggle at all.
   Add the same Hold/Toggle choice for crouch and aim (`S.crouchToggle` / `S.aimToggle` already exist in 47-input-modes.js
   but have no UI). Test all three inputs × both modes.

### B. Wounds and blood (new work; start after people/characters2 merges, since it owns 13-charshader.js and the body textures)

Owner (msg 23): "the people need to get real damage whenever you get hurt. So like if they get hit on the head, they have a head
bruise and wound and stuff. And blood needs to be obvious and clean, but not like a ton of blood just dumped on the ground for
anything. It needs to be realistic."
1. Localized visible damage: record where each hit lands (bone or region plus a point on the body; the sim already tracks
   `limb`/`wound`/`cut` per limb in 40-sim.js) and render it there. A head hit leaves a bruise and a cut on the head; arm, leg and
   torso hits leave bruises, cuts and torn or bloodied cloth at that spot. Use a small per-person damage atlas or decal list in
   body UV space, read by the character shader. Today main tints the whole body with one `uBlood`/gore value. Wounds darken and
   swell over a few minutes, and bandaging covers them. Sync compactly over the network so others see the same wounds, and keep
   it cheap on phones.
2. Blood looks clean and realistic: wet and glossy on the wound and soaking into the clothing around it, small drips while
   bleeding, a few spatters on a strong hit, and no big pools for every hit. The ground decals (85 `G.blood`, capped at 70) dry
   and fade over time. The blood trail stays heavy for a severed limb with no tourniquet and much lighter once bound. Check it in
   the monster's heat vision after monster-play merges (fresh blood glows, then cools).
3. Tests: screenshots of a hunter hit on the head, arm and leg, then the same wounds a few minutes later, from close and from
   6 m, at high and low quality. A numeric check that wound data survives the network round trip.

### C. Checks after the running streams merge

- **Units (check after ui-phone and people/characters2 merge).** Owner (msg 63): "make sure things are in the imperial system by
  default with this setting to go to metric. So feet and inches by default." ui-phone stores `S.units` as `'imp'|'met'`
  (97-units.js). characters2's `metricUnits()` (10-characters.js) checks `S.units=='m'`, so after both merge the height would
  never switch to metric, and its metric text is "178 cm" instead of "1.78 m". Make characters2's `heightText` call `fmtHeight`
  and remove its own unit logic. Then grep the merged tree for `' m'`, `' cm'`, `' km'`, `m/s` and `metres` in UI strings
  (customize, stats panel, results screen, toasts, settings descriptions, water and monster-play text) and route each through
  fmtHeight/fmtLen/fmtDist/fmtSpeed/statVal. Test: switch Units both ways and screenshot customize, stats and results.
- **Run default (check after ui-phone and motion merge).** Both streams edit 80-settings.js and neither fixes A.6/A.7. Fix it on
  the merged result.
- **Full screen and sideways only in play (check after ui-phone merges).** Keep `notePre`/`restorePre`/`lockLand`,
  "Full screen when playing" and "Turn sideways when playing" (msg 58, 59). Check that the "Better with your phone sideways"
  hint (86-hud-touch.js rotHint) never shows in menus or customize.
- **Title lockup (check after ui-phone merges).** Owner (msg 42): "Whatever you write there, make sure that the game matches,
  and whatever's in the game, make sure it matches." The logo on the loading, main menu, pause and results screens has the dark
  outline and shadow, like the icon.
- **Pause menu (check after ui-phone merges).** Pause reads Resume / Settings / How to play / Leave, plus the game code
  (join-anytime) and Achievements (achievements), and still fits a 640×360 landscape phone.
- **Outfit trade-offs (check after people/characters2 merges).** The ghillie suit and thermal gear show their real effect (heat,
  noise, speed) in the stats panel. The heat-vision renderer from monster-play reads `heatOf()`.
- **Name tags (check after people/characters2 merges, then spectate).** Owner (msg 61) wants names above heads, up close only,
  which overrides msg 14's chest tag. If spectate keeps the chest tag as a detail, it must not duplicate the overhead name in the
  same moment.
- **favicon.ico (check at each merge).** stream/join-anytime, stream/monster-ai and stream/darkness delete favicon.ico relative
  to their merge base. Keep main's file.
- **Name (check at each merge).** grep for "GrimWood": the app is Grimwood.Party (msg 57).
- **Mute on leaving the app (check after ui-phone and audio merge).** ui-phone's 97-life.js mutes through the old audio globals.
  If the audio rewrite renames them, keep the mute working (test: hide the tab in Playwright and check the master gain is 0).

### D. Final quality pass and full play test (last, after every stream is merged)

Owner (msg 39): "Focus on the details, then kind of give the whole game an overview. And just test play it and give the finished
product to me." And later: "I want the highest quality, so get me the highest quality. Like, highest textures, highest game
physics, everything. And everything should be laid out nicely. It should be a beautiful piece of work."
1. Play full nights in every mode: solo as a hunter, solo as the monster, a 3-browser online game with a mid-night join, and
   phone landscape plus desktop. Look at screenshots at every step and fix rough edges in lighting, textures, animation, UI
   spacing and sound cues.
2. Walk docs/REQUIREMENTS.md line by line. Every line must be `[x]` with a file or test as proof, or have a written reason.
3. Performance check at the end on the low phone path and desktop high (see perf.md).
4. Then the coordinator tells the owner it is finished and live on grimwood.party (msg 13, 16, 56).

## Added later by the owner: every input plays the whole game
"make sure is that the game can be completely played by controller, or completely played with keyboard and mouse, or completely
played with touch, depending on what it detects, if it's set to auto. Otherwise, just do whatever. For auto, it should let you play
with whatever it's detected last."
- The entire game, every screen and every action, works end to end with only a controller, only keyboard and mouse, and only
  touch: loading/warning, main menu, Share, Achievements, Customize (every category, slider, colour, More menu, confirmations),
  Play flow (create/join by code with an on-screen keyboard for pads and touch/open games/advanced options), lobby, cutscenes and
  skipping, gameplay for hunter and monster (every verb: move, look, run, crouch/prone, jump, use, aim/throw/shoot, light, drop,
  ask/give/refuse, follow-me/go-on-your-own, break branches, climb, swim, get up), pause (code panel, Share, settings,
  achievements, leave), settings (every tab and control, including remapping for that device), spectating, results, the
  waiting line, friends, dialogs and toasts. Controller: D-pad/stick focus navigation with a clear focus ring, A confirm, B back,
  bumpers for tabs, Start pause; keyboard: Tab/arrows/Enter/Esc with visible focus. No screen may require a device you are
  not using.
- Input "Auto" (default): the game switches instantly to the last device actually used (a key press, mouse move/click, controller
  button/stick past a deadzone, or touch), and every prompt, icon, hint, button label ("Press E" / "Press X" / "Tap"), touch
  overlay and focus style follows it immediately, back and forth, without needing a restart. Setting it to a specific device
  locks to that device.
- Tests: Playwright runs that play through the whole flow (menu -> customize -> create -> night -> pause -> settings -> leave)
  with only keyboard events, only gamepad events (stub navigator.getGamepads), and only touch events, asserting every step is
  reachable; plus switching tests for Auto.

## Added later by the owner: every screen size and shape
"Make sure that it adjusts to different screens and different ratios and all that really well. Right now it seems to have issues
from one computer screen to another and from different phone screens and ratios."
- Every screen (menus, customize, lobby, setup, pause, settings, dialogs, spectate, results, achievements, the waiting line,
  touch controls, the aim dot, captions, the update overlay) and the 3D view must look right on: desktop 1280x720, 1366x768,
  1440x900 (16:10), 1920x1080, 2560x1440, 3440x1440 and 2560x1080 (21:9), 5120x1440 (32:9), 1024x768 (4:3), small windows
  (800x600, 600x900 tall), and browser zoom 67-200%; phones in both orientations at 16:9, 18:9, 19.5:9, 20:9, 21:9 (e.g. 360x640,
  360x780, 390x844, 412x915, 360x800, 384x854), foldables (e.g. 673x841 unfolded, 280x653 cover screen) and tablets (768x1024,
  820x1180, 1024x1366); device pixel ratios 1, 1.25, 1.5, 2, 3; with notches/cutouts and safe areas; live resizing and rotation
  without reloading.
- 3D view: field of view handled per aspect (Hor+ with a clamped vertical FOV so ultrawide shows more to the sides and tall
  phones do not get a zoomed-in sliver; menu/customize framing keeps the character and UI composed on every ratio),
  render resolution from DPR with a cap (sharp on high-DPI, no blur), canvas sized with dvh/visualViewport (no gaps or
  overflow when mobile browser bars show/hide), correct aspect on resize/rotate.
- Layout: fluid scales (clamp/container queries), breakpoints by aspect and height as well as width; nothing overlapping,
  clipped or tiny; text readable; touch targets sized in CSS px consistently across DPRs.
- Test: scripts/shots-screens.mjs renders every screen at every size above (and a mid-resize), runs an overlap/overflow/
  clipping checker, and produces contact sheets that you look at.

## Added later by the owner: bind anything to anything
"make sure that you can set your keybinds to be whatever you want for keyboard and mouse and controller."
- Strengthens A.3/A.4: every action in the game (including menu navigation shortcuts, pause, spectate next/previous, follow
  me/go on your own, torch raise/lower, ask/give/refuse, throw/bash for the monster, emotes if any) can be bound to any keyboard
  key, any mouse button (left, right, middle, back, forward) or wheel direction, and any controller button, trigger, stick
  click or stick direction; actions may have a primary and a secondary binding; conflicts are shown and resolved (swap or
  clear); per-device profiles (keyboard & mouse, controller) with Reset per action and Reset all; separate bindings for hunter
  and monster where their verbs differ; bindings persist (and follow the account once accounts exist); all prompts in the game
  show the player's own bindings with the right key/button glyphs (Xbox/PlayStation/Switch/generic glyph sets detected from the
  gamepad id).

## Added later by the owner: crouch cycle, animations, the monster player's attacks
"the crouch button doesn't cycle through crouch, lay flat and stuff. The animations for different things look off. Just, fix all
around. The monster has a really hard time when it's a player on actually targeting somebody and actually doing any damage. Make
sure that it works."
- Crouch: by default a press of the crouch button cycles Stand -> Crouch -> Lie flat (prone) -> Stand, on every input (key,
  controller button, touch button), with smooth transitions and a clear way back up (jump/sprint also stands you up). Holding the
  button can still be offered as an option ("Hold to crouch") in settings; the default is the cycle. Fix the current behaviour
  (47-input-modes.js made crouch hold + double-tap prone on keyboard; S.crouchToggle) accordingly.
- Animations: after motion and monster-play merge, review every animation and transition (idle, walk, run, sprint, crouch walk,
  prone crawl, jump, land, climb, swim, wade, use/throw/shoot/aim, pick up, give, light torch, break branch, get hit, stagger,
  fall, get up, die; the monster's prowl, run, leap, grab, strike, eat, climb, throw, bash) in third and first person and fix
  anything that looks off.
- The monster played by a person: verify with scripted player-input tests (not AI) that targeting and damage work reliably in
  first and third person, on keyboard/mouse, controller and touch: a roughly aimed grab/strike/leap at a hunter within range
  connects and does real damage, a kill completes, two hunters can be taken in quick succession; latency-tolerant in multiplayer
  (host-side hit checks with lag compensation for the client monster). This must already be solved by stream monster-play
  (monster-play.md item 3); re-test it here after merge and fix whatever remains.

## Added later by the owner: first launch — random or build from scratch
"for new players, the game should say, like, do you want a random character or do you want to build one from scratch? And if it's
build one from scratch, then you get to pick every attribute. It starts with none assigned to anything."
- On a new player's first launch (no saved character on this account), after the brightness/warning step, a clean choice screen
  (phone and desktop layouts; every input): "Random character" (a good-looking random appearance and a sensible random feat
  spread, then straight to the main menu with a hint that Customize is always there) or "Build from scratch" (opens Customize
  with a neutral base body and every feat point UNASSIGNED: 0 in every attribute and the full pool to spend; the stats panel
  shows each attribute at its base; Play is allowed with unspent points but gently reminds you). Returning players never see it;
  a "Start over" entry in Customize's More menu offers the same two choices (with confirmation).

## Added later by the owner (message 64)
Verify at the end that every item of message 64 (docs/OWNER_REQUESTS.md) works on main: body size stats (balance.md), the
join-anytime toggle and link-only sharing for open games (friends.md), lit torches in the opening scene (darkness.md), group-
forming AI you can get away from (ai.md), the monster map circles by movement and the touch view button (monster-combat.md),
a killable monster that regenerates (balance.md), realistic crawling (motion.md).

## Added later (owner messages 83-86; verbatim in docs/OWNER_REQUESTS.md)
- 'Make sure that everything is updated and runs really well': highest textures, graphics and animations on high; the game loop really good; devices never glitch, bug or break; universal quality. Final pass checks every item of messages 83-86.

## Added later (owner message 87)
- "Put every single thing in", "test everything", "be thorough", fast, runs on devices; top-tier 3D models, animations,
  textures and lighting, a really realistic world; max settings for high-end machines, and phones run it without
  heating up (a battery-friendly low preset: frame cap, lower resolution, cheaper shaders). All systems work with each
  other; nothing breaks or glitches; online play is smooth and fun.

## Added later by the owner (message 98; verbatim in docs/OWNER_REQUESTS.md)

> and make sure your pop-ups and stuff like that don't have text that runs outside the boundaries and stuff.

No text ever runs outside its box, anywhere: pop-ups, dialogs, toasts, notes, friend cards, invite cards, achievement cards, the
What's new note and page, the age question, chat lines and the chat panel, name tags, tooltips, buttons, segmented controls,
setting rows, lobby rows, results, the pause screen, the HUD lines and the touch buttons. Long words and names wrap or end with an
ellipsis (with the full text available on focus/hover or in the profile); buttons grow or wrap rather than clip; nothing is
hidden behind a screen edge or the notch (safe areas). Checked at 1920x1080, 1280x720, 1024x768, 844x390, 740x360, 640x360,
390x844 and 360x740, with the longest real strings and stress strings (a 24-character name with no spaces, wide letters like
"WWWWWWWW", accents and emoji), and at the browser's larger text size. An automated check (scripts/test-ui-fit.mjs) opens every
screen and pop-up and fails if any text box's content is wider or taller than the box (scrollWidth/scrollHeight beyond
clientWidth/clientHeight without a scroller, or a rect outside its parent card or the viewport); it is part of the release gate.

## AI leftovers from the release checks (Dec 23)
- test-ai-stuck hunt-12-2mon seed 4: hunter h2 stood 11.5 s in hold(wait) at 258 s. Waiting is fine, standing like a post is not: look round, shift, crouch.
- test-ai-teammates "runaway": two followers kept up with a player running off for 104 s (20 to 90 s is meant). They should tire and give up a little sooner.

## Bodies against rocks (mostly cured)
A dead or leaving person slides off the steep side of a rock, or topples and drapes over it, instead of stopping where it touched
(41-ragdoll: RAG_GRIP, `prop`). The spots in the test world (seed 7, map 1), start and heading, running at 5 m/s:
(33.30, 51.27, -15.69) 5.625; (34.49, 51.11, -4.30) 3.933; (-44.21, 38.68, 38.90) 3.218. Before and after:
- those three spots, 90 bodies: head more than 0.4 m up 21 -> 4; lying oddly by the strict rule of test-leave-lie 39 -> 34
- dropped beside any rock standing, 120: odd 30 -> 12; walking: 20 -> 6
`scripts/test-leave-lie.mjs` is strict again. Left: at the three spots about one in three still lies with a hip or a knee bent more
than on flat ground (on the rock or along it, not propped up), and about 1 creature in 100 ends with its head on something, as before.

## Bodies: what is left (found with test-settle and test-death-lie)
- Someone who dies right on top of the creature's foot takes about 3 s to come to rest instead of 2 (`test-settle seed=3 only=shot,head,claw,bled`:
  bled). Slid off it at once, they would lie still in time.
- Someone crouching who just goes limp may keep a knee up that tips over late: 12 of 40 still moved after 2 s (18 before).

## Climbing: what is left (found with test-climb-crooked n=8 world=CLIMB1,...,CLIMB6: 46 trees)
- Two trees of CLIMB3 (species 10 and 9) are missed by the test's leap from every side it tries, so the catch is not measured there; one catch
  in CLIMB6 lets the hips swing out for a single frame. The gate's set (three worlds, five trees each) is clean.
- Hands go round the trunk from the moment it catches it (45-climb `climbHands`; they went up to 0.39 m through the wood in the first quarter
  of a second). Still open: in the air, just before the catch, a fast leap at a thick trunk can carry a hand up to about 0.45 m into it; after
  the catch it comes out within four frames.
