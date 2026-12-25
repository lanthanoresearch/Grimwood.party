# The character screen: one list per kind; a main weapon, a gun, and a side thing on your belt (owner messages 317 to 321)

The owner's words are in docs/OWNER_REQUESTS.md, 317 to 321. Where they differ the LATER one goes. This page is the sum of them.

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
5. **On your belt: one side thing** (message 321). One list: nothing, tourniquet, first-aid kit, **flare gun, flares, heat decoy**. None of them is ever a main weapon, none is in
   the In your hands list, and none takes the place of what is in your hands: you have your main weapon AND your side thing.

## Side things in the woods

6. **They hang on you until you want them.** You switch to one, use it, and what you had in your hands is still yours and comes back by itself. (Today the flare gun already works
   so: e.fh goes before e.tool, which hangs on the body meanwhile. The heat decoy joins it; medical things keep their own button and way.)
   - **Flare gun**: once it is out it works just like any gun: the same buttons to aim, fire and reload, the same hold and dot. It starts with its three shells,
     holds three, and more shells are found.
   - **Flares**: you start with three. Struck, carried, dropped, thrown as now.
   - **Heat decoy**: folded on the belt; out in the hand, then set up with Use as now. Let go of it half way and it behaves as now.
   - They look right on the belt or hip (nothing cuts through a coat, a leg or the main weapon, standing, running, crouched, lying) and right in the hand, from outside and from your own eyes.
   - All of them are found in the woods and in buildings too, and go to the belt when taken up, never into the hands instead of a weapon. One flare gun, one
     decoy, three flares at most on one person; one more is left lying. What is dropped, thrown, torn off by the monster or left by the dead can be taken by others.
   - **One button brings them out**: a press takes out the side thing you have; with more than one, each press goes on to the next, and after the last it is put away. The two
     actions there are today (flare, flare2 in the settings' data) become that one; the other name stays in the data because fix/inputs builds on it, hidden if it
     has no use. The touch button is there only for somebody who has a side thing to bring out, and shows which.
   - **A button that shows up on a touch screen works and never lies over another one** (322): it takes its place by the one rule for all touch buttons (86c tlPlace in the new
     controls), on every phone size, upright and sideways, left-handed, with buttons the player moved or enlarged, together with everything else that can be there at that moment.
   - No collisions: with one arm, with a light in the other hand, with the phone or the map out, while bleeding, climbing, crawling, swimming, held by the monster,
     knocked down, reloading, setting up, dying: each has one clear outcome, and nothing is ever lost, doubled or stuck in the hand.
7. **Nobody gets a flare gun or flares for nothing** (318; what 230 was taken to mean was wrong). The setup's switch "A flare gun and a flare for everybody" goes, with whatever
   says so (setup, news, help, touch button, keys list). An old setup or an old page that still sends it changes nothing. What they DO stays (the white light
   high up, the red minute, dazing the monster, friends seeing it). AI people: some have one of the side things, as a mix that makes sense; most medical or nothing.

## A game's own rules

8. **What people start with has three settings, and no more** (319): *anything they picked*, *no guns*, *nothing*. No guns: everybody has their ordinary thing, and their side thing.
   Nothing takes away the things: hands, belt, and the goggles, which are a tool. It never takes clothes: coat, ghillie suit, cloak, hat, helmet, mask, gloves,
   shoes stay, and so does the phone. There is no "only guns" and no switch for "other power items". "Power items" means the guns and nothing else.
9. **Hunt the monster**: everybody starts with their gun, whichever they prefer, unless the host said no guns (then the ordinary one) or nothing. A flare gun, flares or a
   decoy can never be what somebody hunts with (320), and now they cannot, being side things: they come along on the belt beside the gun.
10. **The Gatling gun has its own choice in the setup** (319): off, or how rare it is (a few steps from very rare to common, in the look of the amounts beside it). What it is today
   without being asked stays the default. It is only ever found, never started with. "No guns" is about the start only; to have none, it is set to off. Saved in presets, sent to
   guests and kept in saved nights like the other amounts.
11. **Everything else follows**: Quick build, Random, AI people, profiles, the lobby, the stats beside your person, the pictures, the news, the help, the amounts in the woods (the group
   called "Power items" there needs a true name). Nothing says "power item" of anything but the guns.

## Nobody loses anything

A look saved before keeps what it wore on an ordinary night: helmet over hat, goggles over mask, ghillie suit over coat, kit over tourniquet. With a gun picked: gun preferred. With the decoy
picked: the decoy is the side thing (instead of what was on the belt), the ordinary one preferred, revolver as the gun. With neither: the ordinary one preferred, revolver as the gun.
Games set up before keep the nearest rule; nights saved with a flare gun in the holster or a decoy in the hands go on with them on the belt.
