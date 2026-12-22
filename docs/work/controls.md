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
