# Moving and crouching by yourself in the public game (owner message 279)

Branch fix/pub, begun on the release 724a093, merged into w352/bugs on 2026-12-31. What follows was written before that.

## Already published (in the first update)
- Two players in one person: a page still building its woods did not hear of somebody else who came in; when it hosted
  later, the next one in got the same number. On the old live code (668ccb9) the newcomer crouched and the other person
  crouched too. This is what the owner described, but nothing shows that it is what happened to the owner.
- What was held as you died went on in the new body.
- Whoever left the public game could not go back in without a reload.

## What fix/pub adds
- `src/js/86d-hands-off.js`: another screen, night, body or device, and the page losing the focus, let go of everything, the
  fingers too; a finger whose end the phone never told is noticed by the next touch. The buttons, the stick and Get up
  are as in fix/inputs.
- `scripts/test-moves-itself.mjs` (hands, net, live), in MUST.

## Checked
On df83c47 (before the last change to 86d): test-moves-itself whole (hands, net, live 1 to 4), undef, binds-node, stuck-input,
pad-pause, away-back, resume, dialogs, controls, own-device, leave-node, public-clock, net-server, leave-server, stance-self,
pad-guns, tent, lying, low-turn, at-person, turn-attack, new-life.
After it (the commit with this note): only the build, and what the commit message says.

## Open
1. test-touch-press, 11 of 1785 failed on df83c47; all passed on 0be16a7 and in the gate. Both kinds are taken as this branch's:
   - Use, 9 times: a press in the moment between a new body and the next step of the game was let go of. 86d now looks for
     a new body before a press counts (touch, keys, controller).
   - Get up, twice: a touch was taken for a lost one when more than 60 ms passed between its pointerdown and its
     touchstart (a busy page), so a finger that was really down was let go of. That is the likely cause, found by reading,
     not reproduced. 86d now goes by which finger is the newest, never by the clock.
   Not run since: test-touch-press, and the new cases in test-moves-itself (part=hands case=busy).
2. test-leave-live, 4 failed on df83c47, all from one step: Bram left for good, joined again by the code and was still in the menu
   after 120 s. test-join-ways failed at one step in the same way ("in through a friend" stayed on "Joining..."), and was
   stopped before its end; the other ways in it had tried by then worked. The machine was very busy (load 55 to 70), and
   this branch does not change the joining, but neither has been shown to pass here, so the cause is open.
3. The comparison with 724a093 has not begun: a copy was built, but its runs were stopped while they waited for memory. So
   it is not known whether 2 happens there too, nor which checks of part=hands fail there.

## Next
touch-press; test-moves-itself part=hands; leave-live and join-ways here and on a copy of the release; then the full gate.
