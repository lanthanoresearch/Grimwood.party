# The character screen: one list per kind; a main weapon, a gun, and a side thing on your belt (owner messages 317 to 323)

The owner's words are in docs/OWNER_REQUESTS.md, 317 to 323. Where they differ the LATER one goes. This page is the sum of them.

## What you pick

1. **Top and Over it are one page** ("Top"): first the shirt (what is under), then what goes over it, each with its colour beside it.
2. **The points are easy to find.** Where you add points to speed and the like had sunk to the foot of Body, under five other things. It gets a page of
   its own, second in the row, named so anybody knows what it is ("Points"), with how many are left at its top. Height, build and wits stay on Body;
   what they give or take in points shows on both.
3. **One list per kind, no "Power items" list beside it.** Over the shirt: raincoat ... ghillie suit, thermal cloak, all in one. Head: hats and the helmet.
   Face: masks, glasses and the goggles. You see which is better by what it does to your stats, not by a label: no bolt, no "power" on these any
   more. One is picked, one is worn.
4. **In your hands** is the only page with two picks: *an ordinary one* (torch, flashlight, stick, rock, bat, knife, machete, spear, crowbar, pitchfork, axe,
   nothing) and *a gun* (revolver, shotgun). A gun is always picked: there is no "no gun" choice, so a hunt always finds you with one. The guns are the only
   power items there are.
   **Which one do you prefer?** One switch on that page, two pictures: your gun, or your other one. You start with the one you prefer unless the
   game does not allow it, then with the other. Never both.
5. **On your belt: two short lists on one page** (messages 321, 324), because there are two kinds of belt things:
   - **For when you are hurt** (they wait there until they are needed): nothing, tourniquet, first-aid kit.
   - **To pull out** (used whenever you like): nothing, flare gun, flares, heat decoy.
   One of each may be picked. None of them is ever a main weapon, none is in the In your hands list, none takes the place of what is in your hands.

## In the woods

6. **How it is all carried and brought out is in slots.md**: hands, one long thing on the back, five small ones on the belt. You start with your main weapon in
   the hands and your belt things on the belt.
   - **Flare gun**: starts with three shells and holds three; more are found. Works like any gun. **Flares**: you start with three. **Heat decoy**: folded; set up with Use as now, left half way as now.
7. **Nobody gets a flare gun or flares for nothing** (318; what 230 was taken to mean was wrong). The setup's switch "A flare gun and a flare for everybody" goes, with whatever
   says so (setup, news, help, touch button, keys list). An old setup or an old page that still sends it changes nothing. What they DO stays (the white light
   high up, the red minute, dazing the monster, friends seeing it). AI people: about the medical things they have today; now and then one has something to pull out.

## A game's own rules

8. **What people start with has three settings, and no more** (319): *anything they picked*, *no guns*, *nothing*. No guns: everybody has their ordinary thing, and their belt things.
   Nothing takes away the things: hands, belt, and the goggles, which are a tool. It never takes clothes: coat, ghillie suit, cloak, hat, helmet, mask, gloves,
   shoes stay, and so does the phone. There is no "only guns" and no switch for "other power items". "Power items" means the guns and nothing else.
9. **Hunt the monster**: everybody starts with their gun, whichever they prefer, unless the host said no guns (then the ordinary one) or nothing. A flare gun, flares or a
   decoy can never be what somebody hunts with (320), and now they cannot, being belt things: they come along on the belt beside the gun.
10. **The Gatling gun has its own choice in the setup** (319): off, or how rare it is (a few steps from very rare to common, in the look of the amounts beside it). What it is today
   without being asked stays the default. It is only ever found, never started with. "No guns" is about the start only; to have none, it is set to off. Saved in presets, sent to
   guests and kept in saved nights like the other amounts.
11. **Everything else follows**: Quick build, Random, AI people, profiles, the lobby, the stats beside your person, the pictures, the news, the help, the amounts in the woods (the group
   called "Power items" there needs a true name). Nothing says "power item" of anything but the guns.

## Nobody loses anything

A look saved before keeps what it wore on an ordinary night: helmet over hat, goggles over mask, ghillie suit over coat, kit over tourniquet. With a gun picked: gun preferred. With the decoy
picked: the decoy is the thing to pull out, the ordinary one preferred, revolver as the gun. With neither: the ordinary one preferred, revolver as the gun.
Games set up before keep the nearest rule; nights saved with a flare gun in the holster or a decoy in the hands go on with them on the belt.

## How it is built

- **A look** (10-characters AP0, 39e-wear-rules). One field of a kind but for two kinds, which keep a second field so that pages from before still draw the person right:
  `hat` or `sg` 2 (helmet), `f` or `fg` (goggles). `st` the ordinary thing, `hp` the gun (1 revolver, 2 shotgun, never 0), `pg` 1: rather the gun. `so` for when you are
  hurt (1 tourniquet, 2 first-aid kit), `bo` to pull out (1 flare gun, 2 flares, 3 heat decoy). `op` and `bp` are gone.
- **From before**: apNow turns a look of any age into this one, wherever it comes from (a save, an account, another page), and cleanAp calls it. A look without `pg` is an old
  one. The server passes looks through as they are: nothing to change there.
- **Tonight**: wornAp(ap, opt) is the look with at most one main thing in `st`, for everybody, whenever they start (giveStartKit, mkLate). opt.kit: 0 anything (old 4), 1 no
  guns (old 2 and 3), 5 nothing. opt.hunt is set by every page itself when a night starts (startMatch).
- **Picking**: putOn puts one on and takes off what does not go with it; takesOff is what the corner of a choice shows.
- **The Gatling gun**: opt.leg by 40b MG_ODDS: 0 off, 3 very rare (1 night in 36), 1 rare (1 in 12, as it always was), 4 often (every other night), 2 always. castNight
  sends the answer for that night (0 or 2), which older pages understand.
- **opt.fg** (the old switch for everybody's flare gun) is always sent as on: pages from before leave the flares out of the woods without it.
- `node scripts/test-pick-lists.mjs` plays all of it: every old look, every rule with every thing, whole nights, how often the Gatling gun is there.
