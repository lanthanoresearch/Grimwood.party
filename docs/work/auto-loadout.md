# Loadouts that come on by themselves

Owner message 355: "add a feature where in your loadouts, you can set a loadout to automatically open for summer, or automatically start for
winter, or automatically start for hunt, or any mode you want. That way, it'll automatically open and you don't have to go load your loadout,
but you can." The code: `src/js/93e-auto-loadout.js`.

## What it is
- Customize, Loadouts: every loadout has a row "Comes on by itself", closed it says for what, opened it has a button for each season (`SEA.names`)
  and each mode (`MODE_LIST`): a mode added to the game is there by itself. Any number, none to begin with. Kept with Save, like the rest of a loadout.
- One loadout for each: pressed in another loadout it moves there. The button says whose it was, and a line says that it moved.
- A mode goes before a season.
- In a game, where your loadout is shown: "For Winter" under its name. Alone there is no lobby, so the same button stands over Start, only when one
  came on. Whoever goes into a night without having seen it (the public game, one that is running) is told once, in one line.

## What was decided
- **Picked by hand stays** for that game, also after a reload and when you go out and in again. It gives way only when the host makes it a season or mode with
  a loadout of its own (the same one you had put aside in another kind of night, too). Back in the kind of night you picked it in,
  it is yours again. Picking the one that came on by itself is as if
  you had picked nothing.
- **Nothing of yours is changed.** What you wear in a game is worked out each time from three things: your pick, the kind of night, and the loadout of the
  main menu. The loadout of the main menu stays what it was; so there is nothing to put back when you leave, and an unsaved look is never touched.
- While somebody sets a game up they do not see it (there are no loadouts on that page); it is there when the lobby opens.
- The person who is the monster hears nothing of it. What a night does not allow is taken care of where a night starts (39e), as for every loadout.
- It is kept where the loadouts are: on the device. (An account takes along the look you wear and the settings, not the list of loadouts.)

## Over the net
- Nothing new is sent: `join` and `load` as before. Every page works its own out, and tells the host once for each change (`LOA.told`), never again for the same
  thing. Your own page shows what you wear at once and keeps to it, whatever older list of the host's is still on its way: no flicker in the ring.
- Going in by a code, a link or a friend, the page first asks the server what kind of night it is (`peek`), only if you have such a loadout: into a running
  night you come dressed for it. No answer in 1.5 s: in you go.
- The public game goes from its results straight into the next one: during the results everybody is dressed for that one already, so the host takes `load` then too.
  Who comes in during those results stands at the door until the next one: dressed for that one as well (`LB.cfg.ph`, `.of`).
- Held at the door while a night begins (`hold`, `cut`): the server is asked again what kind of night it is.
- After a lost line, or when somebody else hosts, it is said once more (`loAgain`): what was said last may never have arrived.

## Tests
- `scripts/test-auto-loadout.mjs`: the rules, and a host with a joiner, in Node. `scripts/test-auto-loadout-ui.mjs size=desk|side|up [shots=dir]`: the screen.
