# The marksman rifle (owner messages 456, 463) and the phone after the map (457)

- `src/js/40g-rifle.js`: the gun's shape, its rounds (`rrounds`), the glass (`SCP`, `scopeFov`: .66 to .22, in your own view; `#scope` is the dark edge), `aiShot` (how near AI people let it come).
- Numbers: `GUNS.rifle` (five), `GUN_R.rifle` (900 m), `MON_GUN.rifle` 165 against the revolver's 140, people 88 against 78. Aimed and standing it goes where the dot is; from the hip it is wild.
- Loadout: a look's `hp` 4 (`gunKit`), `START_KIT[16]`. Pictures on the cards: after a change of THPIC.of or of its shape run `scripts/bake-thing-pics.mjs`.
- Phone: `phFree(e)` says whether the hand is free; `phAway` (rig.phD) lowers what it holds to the belt; only then `rig.phK` and the big handset (PH.slide) come up. The touch keyboard is asked for at once (an iPhone only gives it inside the tap).
- Tests: test-rifle, test-phone-hands. Pictures: shots-rifle part=hold,glass,night,ground.
