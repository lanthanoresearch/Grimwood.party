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

## The icons (owner messages 121, 378)
All pictures of controls are in `80i-control-icons.js`, one family: a grid of 24 with 2 free all round, the page's own line, people with
solid heads and limbs of 2.5, what matters most solid. Look at every new one at 22 px on a dark screen first. The rest of `IC` (chat,
microphone, menus) is where its part of the game is.

## In the game now (81-binds, 80b-jobs, 81a-jobs-ui, 47b-aim-stop)
- Any key, mouse button, wheel turn (keyboard and mouse) or button, trigger or stick push (controller) for every action, two
  for each. `ACTS` in 81-binds.js is the list with its defaults; the ready-made layouts are `KBL` and `PLY` in 80-settings.js.
  What a player changed is in `S.kb` / `S.pb`; everything else follows the layout. `S.keys` keeps the first key of each action.
- Two actions clash only if both can be wanted at once (a person, the monster, watching others). A taken input asks: trade
  places, or both. On purpose, Cancel shares the pressed right stick with the monster's Roar, and some share one input tapped and held (`HOLD_OF`): goggles
  switched or taken off, on a controller also the torch or the view, and Back or your light put down.
- Belt and Back (slots.md): Belt is the action `flare` in what people have saved (their flare key became it), Back is `sback`. Held, Belt
  shows the things on the belt (86d-belt-pick.js); the numbers 1 to 5 take one at any time unless one of them is bound to something.
- Older settings (`S.keys`, `S.vc.key`, `S.vc.ckey`, `S.padk`) are moved over once (`bindMove`, marked by `S.bv`; 2 since Belt and Back, which keep off every key somebody had picked).
- Jobs: one control often does several things. `JOBS` in 80b-jobs.js is the whole list; any job can get a control of its own
  (`S.sep`). Jobs of Pick up are decided by the host, so the input says which it may do (`I.jm`).
- Aiming always ends: Run, Cancel, letting go, a hit, a grab, a change of what you hold, a menu, the window left, a controller
  gone. Never by firing or throwing.
- A new action: a line in `ACTS`, what it does in `actOn` / `actOff`, and a line in `JOBS` if it shares a control.
- Look speed, up and down, speed while aiming, flip, and hold or tap for run, crouch and aim belong to each device
  (`S.dv`, `ctlOf` in 81c-device-set.js), as do dead zones, the trigger point and which stick walks. The everyday ones stand on
  top of each list, the rest under More, and "Back to standard" resets one device.
- Touch buttons: each may have a size of its own (the third number of its place in `S.pos` / `S.posU`), set by tapping it in the
  editor (86c-touch-layout.js).
- Tests: scripts/test-controls.mjs (the screens and every input, in a browser), scripts/test-aim-stop.mjs and
  scripts/test-binds-node.mjs (in Node), scripts/test-any-input.mjs and scripts/test-mouse-touch.mjs (the whole way through the game with
  only a controller, only keys, only a mouse, only a finger).
- Not here: a job of its own on a touch button.
