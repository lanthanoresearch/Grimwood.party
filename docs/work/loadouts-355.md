# Loadouts by themselves (355) and what goes on the back (327): where it stands

Paused on Jan 1. So far only reading and measuring: **no game code is changed yet**.

## Part 1, loadouts that come on by themselves: was already built
`src/js/93e-auto-loadout.js`, paper auto-loadout.md. Read through: seasons and modes, a mode before a season, one loadout for each (it moves and
says so), picked by hand stays, a shared one does not carry it, and it goes with the account (80-settings lookAll, server/social.js lookIn).
- `test-auto-loadout` passes. `test-auto-loadout-ui` was stopped by the pause: no failure seen up to there, but it is not a pass.

Open:
- [ ] Run `test-auto-loadout-ui` to the end for side, up and desk, and look at its pictures (shots=dir).
- [ ] The row is called "Comes on by itself"; the order says "Use by itself".
- [ ] Check by test that nothing switches once the night has begun, and that controller and keyboard reach every button.
- [ ] auto-loadout.md still says an account does not take the loadouts along. It does since message 394.
- [ ] Neither test is in scripts/release-gate.sh MUST.

## Part 2, only the shotgun on the back: not begun
Now: `LONGT` (39m-slots.js) lets shotgun, axe, pitchfork, spear, crowbar, bat, machete and Gatling gun onto the back. No later words of the
owner put the Gatling gun there (244, 319 and 383 speak of it, none of how it is carried), so: the shotgun only.
A loadout holds one weapon and two belt things, so none can break the rule; what can are saved nights and older pages (`e.back`): put right in slotsOld.

A plan, nothing of it tried:
- [ ] 39m: back = shotgun; axe, machete, bat, crowbar on the belt (`e.hip`), two loops each in loopsOf; every `< BELT_N` has to ask for the
      room that thing needs. Places that use the back today for long things: settle, backPlan, backDo, takePlan, takeItem, slotsStep (swimming), slotAI.
- [ ] Belt things to pull out: OUTK gets the four at its end (the numbers on the wire stay).
- [ ] Pitchfork, spear, Gatling gun while something off the belt is out: slots.md says put down. Other idea: the free hand keeps it (carryRest in
      11c-carry has a one-handed way for long things), and it is laid down only when no hand is free. The phone (rig.phK, waitsOn) needs the same.
- [ ] 39n: HANGS has small things all round the belt, so the long ones need places that are free, and have to give way to the thigh
      (rodClear in 11c-carry does that for things in the hand). Measure with `shots-slots.mjs test`, which needs the climbing pose added.
- [ ] Also use LONGT or the back: 86d-belt-pick carryList, 86f-realistic, 94k-lobby-poses, 46-water-body.
- [ ] test-slots was written for the present rule and has to be rewritten with it; words in setup and Customize; slots.md, gear-rules.md, waiting.md; news.
- Weight is done already (waiting.md: about 25 % slower with everything, less for strong people).

Before any change `test-slots orders=400` passed. Of the other tests on the list none was run.
