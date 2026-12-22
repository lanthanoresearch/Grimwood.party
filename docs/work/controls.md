# Stream: controls (full rebinding on every input, every input plays the whole game)

Moves section A of docs/work/polish.md here (Esc/P pause, portrait and landscape touch layouts, mouse button and gamepad
rebinding, Simple/Advanced presets, hold vs toggle for run/crouch/aim) and adds the owner's newer words. Read polish.md A and
DESIGN.md (controls, input modes, Auto input) first; main's settings screen is tabbed (ui-phone) and 47-input-modes.js exists.

## Owner's words (verbatim)
Message 70: "Make sure that you can rewrite your controls to anything you want. Like you have full customization when it comes
to your controls. Everything should work really good for keyboard and mouse, touchscreen, just remote or controller."
Earlier: "make sure that you can set your keybinds to be whatever you want for keyboard and mouse and controller." and "the game
can be completely played by controller, or completely played with keyboard and mouse, or completely played with touch, depending
on what it detects, if it's set to auto ... For auto, it should let you play with whatever it's detected last." and "the crouch
button doesn't cycle through crouch, lay flat" (stand -> crouch -> lie flat -> stand).

## Work
1. Everything in polish.md section A (items 1-7).
2. Full customization: every action (moving, looking, run, crouch cycle, jump, use/attack, aim/throw, interact, drop, light,
   ask, emote, map, view toggle, heat sight, pause, spectate next/prev, etc.) can be bound to any key, mouse button or wheel
   direction, and any gamepad button/trigger/stick direction (including "remote" style controllers and generic pads);
   two bindings per action; conflict warnings; reset per action, per device and all; sensitivity, invert, dead zones, aim
   assist strength, vibration. Touch: a layout editor (move, resize, opacity, add/remove optional buttons) per orientation,
   with good defaults and reset. Saved per device, synced with the account if accounts store settings.
3. The whole game playable with only one input type: menus, customize, setup, lobby, pause, settings (including rebinding with
   that same device), dialogs, friends/profiles, spectating, results. Focus rings and navigation for pad and keyboard; big
   enough touch targets. Auto input follows the last used device and switches prompts/icons instantly.
4. Crouch cycles stand -> crouch -> lie flat -> stand (hold to go straight to prone if bound), with matching animations
   (motion stream owns the look; you own the input).
5. Tests: a rebinding test per device (capture, conflict, reset, persists after reload), a play-through per input type that
   reaches the night and does each action, screenshots of the controls screens at phone and desktop sizes.

## Added later (owner messages 83-86; verbatim in docs/OWNER_REQUESTS.md)
- All touchscreen controls work like you'd expect; primary = bash/melee, secondary = throw for every held thing; rock buttons never swap.
- 'Show me what I can pick up' is ON by default; review every default.

## Status (built on stream/weapons, fix round 1)
- 81-binds.js: every action (move, turn with keys, use, aim/throw, pick up, jump, run, crouch cycle, lie down / get up,
  drop, light, drop light, torch higher / lower, tie off, goggles/helmet, ask, monster night sight / roar / map, view,
  watch next / previous after death, pause) has two bindings per device. Keyboard and mouse: any key, any mouse button
  (left, middle, right, back, forward) or wheel direction. Controller: any button, trigger, stick direction (and generic
  pads' axes). Input from every device goes through bindTok, so prompts and actions follow your own bindings.
- Settings, Controls: General (play with, look speed, flip, Run / Crouch / Aim button: hold or tap, Aim help, Reset all);
  Keyboard and mouse, Controller (ready-made layout, Main actions / Every action, per-action reset arrow, device reset;
  press a box then the input: Esc keeps, Backspace empties, a clash asks: Swap / Use it for both / Cancel; clashes that
  remain are outlined); Controller adds dead zone and vibration. Changing a layout with your own changes asks whether to
  keep them. Settings are saved on the device and in the account (saveAll).
- Defaults reviewed: Show what you can pick up ON (owner msg 84), crouch taps cycle stand, crouch, lie flat on every
  input, run and aim hold. Old saves move over once (S.sv 2, S.bv 1: old S.keys / S.padK become bindings).
- Touch: separate layouts for the phone upright and sideways (S.posP / S.posL, with upright defaults TBLP); the editor
  says which one it edits, moves buttons, and a tap on one sets its own size and opacity, removes or adds extra buttons;
  Reset this layout. Throw: hold and let go for every held thing; a loaded gun only after a deliberate hold.
- Pause: Esc and P (bindable), the pause screen names the keys; in full screen Esc is locked to the game where the
  browser allows (navigator.keyboard.lock).
- Monster aim help strength (S.aas) scales its blows' magnetism (46-monster-play monMagnet, sent with the input); with a
  controller or touch the view also slows a little while the dot is on a target.
- Tests: node scripts/test-controls.mjs [only=kb,pad,touch,shots] (capture, clash, reset, reload for keyboard/mouse and
  controller; a night's actions on each input; touch layouts per orientation; screenshots into .shots-gp/controls).
- Not done here: Switch-style glyph images (names only), an emote (the game has none yet), navigating every menu screen by
  pad/keyboard end to end in a test (polish.md owns the whole-flow run), account sync beyond what saveAll already sends.
## Added later by the owner (message 103; verbatim in docs/OWNER_REQUESTS.md): stop aiming, a really good touch editor, merged controls shown and separable

> And make aure that once you start aiming theres a way to stop aiming (running, or something or button). And make the ui editing for where the controls go for touch is really robust and good and easy to change. And separate layouts for upright or sideways. And also, make sure you can reassign keys to any job for keyboard and mouse, and for controllers and stuff. And make sure you show what controls are merged into the same function so players can wisly chose which they want separated to their own controls

stream/weapons already has: any key, mouse button, wheel or controller input for every action, two per action, clash questions,
resets, and separate touch layouts for upright and sideways with a first editor. This section is what is still missing.

1. **You can always stop aiming**, on every input, for a gun and for a throw, without firing or throwing:
   - pressing Run stops aiming (the one rule everywhere: run beats aim, then you run; aiming again needs a fresh press);
   - hold-to-aim: letting go lowers a gun; a throw being aimed can be called off before letting go (Run, or the Stop aiming action;
     on touch also by sliding the thumb onto a clear cancel spot that appears while aiming a throw);
   - tap-to-aim: tapping aim again, Run, or Stop aiming;
   - a new bindable action "Stop aiming", and on touch the aim button visibly turns into a "stop" state while aiming;
   - aiming also ends cleanly when you are hit down, grabbed, drop or swap the thing, climb, go under water, or open a menu.
     It can never be left stuck on, on any device, also when a key-up is lost (window blur, a second finger, a controller unplugged).
2. **Touch layout editor, robust and easy**: works live over the game view with the real buttons.
   - Drag any button, the stick and the look area's edges; pinch or drag a handle to resize; a slider for size and see-through,
     per button and for all; snapping with guide lines to edges, centres and equal spacing (can be switched off).
   - Never loses or breaks a button: kept inside the screen and its safe areas (notch, home bar), minimum touch size, a clear red
     warning when two buttons overlap, with a one-tap "Make room"; Undo and Redo; Save, Cancel, and Reset this button / this layout.
   - Upright and sideways are separate layouts, both editable from either way of holding the phone (a preview of the other one),
     with "Copy from the other layout". Different screen sizes keep the arrangement (positions stored relative to edges).
   - Ready-made starting points (right-handed, left-handed, big buttons, few buttons) and up to three saved layouts of your own.
   - "Try it": use the buttons for real in a quiet corner of the woods or a dummy scene before saving.
   - Buttons that only appear sometimes (climb, help, swim, monster buttons) are all shown in the editor, with who and when.
3. **Merged controls are shown, and can be separated.** One control often does several jobs depending on what you hold or face.
   - In the list, every such control plainly shows its jobs, e.g. "Use: swing, bash, fire, eat, bandage", "Pick up, climb, help, open,
     hide, take from a friend", "Aim a gun / throw", "Crouch / lie down / get up", "Light on or off / put a torch out", "Carry height".
     Read the code for the full, true list; nothing hidden.
   - Each job has "Give it its own control". A separated job gets its own row on every device (and its own optional touch button), and
     the shared control stops doing it; "Put it back" merges it again. Jobs with no control of their own say where they live.
   - A warning before a player leaves an essential job without any control. Prompts always name the right key for that job.
   - Defaults stay simple: nothing is separated until the player asks for it.
4. The same screens work fully with keyboard, mouse, controller and touch, fit every phone size, and text never overflows.

### What each control really does (read from the code; the list itself is `JOBS` in src/js/80b-jobs.js)

"Own control" is the action a job moves to when the player gives it a control of its own (`o...`: made for the job; the
others are in the list anyway). "stays": part of what the control is. "needed": leaving it with no control warns first.

| Control | Who | Job | When | Own control |
| --- | --- | --- | --- | --- |
| Use | hunters | Fire the gun in your hands | An empty gun clicks once, then swings like a club. | oFire, needed |
| Use | hunters | Swing or bash with what you hold | Every weapon, tool, rock, stick and empty gun. | oSwing, needed |
| Use | hunters | Punch, or jab with your torch or flashlight | With nothing else in your hands. | oPunch |
| Use | hunters | Put on the tourniquet you hold | Hold it: on a bleeding friend beside you, or on yourself. | oTq |
| Use | hunters | Held down with only a light: flashlight on or off, torch out | Light does this at once. | light |
| Use | monster | Strike with your claws | Again for a combo, hold to smash, at a gallop a barge, a stomp on someone on the ground. | oClaw, needed |
| Use | monster | Club with what you hold | With a branch, a rock or a person's weapon in your fist. | oClub |
| Use | monster | Slam down who you hold | With someone in your hands. | oSlam |
| Use | hunters | Fight back while the monster has you | Any button does; moving helps too. | stays |
| Aim (touch: Use) | hunters | Aim the gun in your hands | Run or Stop aiming lowers it. | oSight (touch aim), needed |
| Aim (touch: Throw) | everyone | Aim a throw, let go to throw | Everything you can hold; the monster throws people too. Run or Stop aiming calls it off. | oThrow (touch throw), needed |
| Aim (touch: Throw) | monster | Grab someone, with empty hands | Grab does this at once. | grab, needed |
| Pick up and interact | everyone | Pick up what is in front of you | Weapons, lights, rounds, rocks; boulders for the monster. | oTake, needed |
| Pick up and interact | hunters | Tie off a friend's wound | Hold it beside someone who is bleeding. | oHelp, needed |
| Pick up and interact | hunters | Light a torch or a campfire | Hold it by a flame, or with a lit torch by a cold one. | oFlame, needed |
| Pick up and interact | monster | Climb the tree in front of you | With empty hands. | oClimb, needed |
| Pick up and interact, Grab (monster) | monster | Finish who you hold | With someone in your hands. | oFinish |
| Pick up and interact | hunters | Ask a teammate for what they carry | Hold it in front of them. | ask |
| Pick up and interact | hunters | Tell a teammate to come with you, or go their own way | Tap it in front of them. | oTeam |
| Pick up and interact | hunters | Give a teammate what they ask you for | Only while they ask. | stays |
| Pick up and interact | hunters | Break a branch off a tree | When nothing else is near. | oBranch |
| Pick up and interact | hunters | Sit down by a fire or on a bench | When nothing else is near. | oSit |
| Pick up and interact | hunters | Held with nothing near: tie off your own wound | Tie off your wound does this at once. | bind, needed |
| Pick up and interact | everyone | Tapped with nothing near: put down what you hold (controller, touch) | Drop does this at once. | drop |
| Jump | hunters | Jump |  | stays |
| Jump | hunters | Get up when you are on the ground | Keep pressing to push harder. | oGetup (touch gup), needed |
| Jump | monster | Hold to load a leap, let go to fly | Kept down in the air, you catch a trunk. On a tree, leap off it. | stays |
| Run | everyone | Run; the monster gallops | Faster in the water too. | stays |
| Run | everyone | Stop aiming, then run | Always, on every device. Stop aiming has a control of its own as well. | stays |
| Crouch | everyone | Crouch, and stand up again | The monster creeps, slower and quieter. | stays |
| Crouch | hunters | Once more: lie down flat | Lie down or get up does this at once. | prone |
| Crouch | monster | Let go of the tree you are on |  | oLetgo |
| Drop | everyone | Put down what is in your hands | Says no when a teammate asks for it. | stays |
| Drop | hunters | With only a light: put the light down | Drop your light does this at once. | dropl |
| Drop | monster | Let go of who you hold, alive |  | oRelease |
| Light | hunters | Flashlight on or off |  | oFlash |
| Light | hunters | Put your torch out | You need another flame to light it again. | oSnuff |
| Goggles or helmet off | hunters | Take off night goggles |  | stays |
| Goggles or helmet off | hunters | Take off a helmet | Once the goggles are off. | oHelm |
| Grab (monster) | monster | Grab someone in front of you |  | stays |

On their own already: moving, looking with keys, Stop aiming (Q for hunters, right stick press on a controller), Lie down or get
up, Tie off your wound, Drop your light, Ask a teammate, torch higher and lower (stream/carry makes that the carry height of
everything), night sight, roar, map, view, watching others, pause. There is nothing to eat, open or hide in, so no such jobs.

### Status (built on stream/controls2)

1. **Stop aiming** (src/js/47b-aim-stop.js, the rules in one place). Run, Stop aiming, Aim again (tap), letting go (a gun), sliding
   onto or tapping Stop on touch, and everything that takes the aim away: hit down, grabbed, dead, sitting, a tree, swimming,
   breaking a branch, another thing in the hands, pause, chat, menus, blur, a controller unplugged, a mouse button or finger let
   go where the page did not see it. None of them fires, throws or drops. The host and the prediction both have "run beats aim".
   While you aim you walk even with Run held from before; the newest press wins. On touch Pick up turns into Stop while you aim
   (or the Stop aiming button, if added), and a gun has an Aim button: tap on, tap off, or hold.
2. **Touch editor** (86a-touch-layout: geometry and buttons; 86c-touch-editor; 86d-touch-try). Everything in the list above. Entries
   are measured from the nearest corner; old saved layouts read as they were. Keyboard: Tab, Enter picks up, arrows move, + and -
   resize, Ctrl+Z. Controller: D-pad, A, bumpers, X undo, Y More, B back.
3. **Jobs** (80b-jobs, 81a-jobs-ui). A separated job keeps working on its shared control on a device where its own is still empty,
   unless the player takes it off on purpose. Prompts, the How to play card and the touch buttons follow.
4. Tests: scripts/test-aim-stop.mjs (Node: every ending on every input, host and prediction, jobs), scripts/test-controls.mjs
   (real keys, clicks and drags), scripts/shots-controls.mjs (five screen sizes; fails on cut or overflowing text and on default
   layouts that overlap).
