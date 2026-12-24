# Stream: beards, and things worn on the face

Owner message 148 (verbatim in docs/OWNER_REQUESTS.md): "Make sure beards don't look disgusting." "Make sure that different items you
wear don't clash with other items and look disgusting or clip. Make sure that the bandanas and stuff that go on your face, they
actually go over your face. It's not like painting your face and lips a different color. Just make sure that everything works really
good and merges nicely. And if some things can't be worn at the same time, don't let them be worn at the same time with each other."
Wanted soon (today or tomorrow): the simplest way that really looks good.

## What was seen (close-ups, 23 December, on the coming release)
- Bandana: painted on the skin (surf==6 in 13-charshader.js): nose, nostrils and lips show in red with white dots, the edge follows
  the skin, the neck is painted too, a moustache grows through the cloth, and with a scarf there is a slit over the neck.
- Balaclava (surf==7) and sack: painted too, or skin tight: nose and mouth creases show. The balaclava's eye hole is a ragged rectangle.
- Beard (2): a hard-edged bare hole round the lips like a cut-out, a woolly carpet of one even length, a straight upper edge on the cheek.
- Long beard (3): a straight-cut row of thatch hanging under the carpet, a visible seam, square ends. Moustache (1): a flat stuck-on strip.
- Gas mask with hood and long beard: fur-like fringe at the hood's edge, seams and the filter not joined.

## Work
1. Cloth over the face is a real surface of its own: a bandana as a folded triangle over the nose bridge, spanning nose to chin without
   following lips or nostrils (smooth the face shape under it: convex across nose, mouth, chin), a point or tucked end below the chin,
   a knot at the back, folds, thickness at the edge, a soft shadow on the skin. Balaclava and sack the same: cloth over the face, knit
   edge with thickness round the eyes (and mouth), a sack that hangs. Ways that are already there: garments and head wraps (14c-garment,
   14e-headwrap) and hair grown on each head. It moves with the head and jaw, on every head, build and both bodies, and it tears off as
   now. Skin under it is hidden, never poking through. Hair on the face under it is not drawn; a long beard shows below only as far as it would.
2. Beards that look like hair: grown thinner toward the cheek and lip edges with single hairs at the border, denser on the chin, some
   variation in length and colour, following the jaw; a moustache that joins it; no bare ring round the lips; the long one falls in tapered,
   uneven locks that come out of the short beard without a seam. Good at arm's length on Low and at the character screen on High, no
   slower than now, each hair colour and skin tone.
3. What goes together: look at EVERY pair of hat, face thing, hair, beard, scarf, outer layer, goggles, helmet from front, side and back.
   A pair that clips and can be fixed simply is fixed (hair pressed or tucked, straps, collars). A pair that cannot exist is not possible:
   stream/gear-rules owns that table (src/js/39e-wear-rules.js there; read it with git show). List what to add in docs/work/face-wear.md
   and, when gear-rules is live, put it in. Old saved people with an impossible pair are put right quietly (cleanAp).
4. Tests: a contact sheet script (few pictures, under a minute), and a Node check that no head vertex lies outside the cloth over it for the
   extremes of the body. Look at every picture yourself, close up, against photographs you know of real bandanas and beards.

## Clothes too, in any combination (message 167: do this FIRST)
"there's a really big issue with clashing things ... Like the clothing shouldn't clash. And either way you set up your guy ... just make sure it's all good."
- Not a few pairs looked at: every pair of worn things that can meet (hat, hair, beard, face cloth, glasses and goggles, hood, scarf, collar, shirt, coat, vest, belt, pack, gloves, sleeves, trousers, boots, bare feet) on every body end
  (thin, heavy, short, tall, both sexes) and in the poses that pull most (standing, running, crouched, crawling, arm up, sitting). By numbers first, in Node (scripts/test-outfit-fit.mjs and lib-cloth measure how far one
  thing pokes through another): list the worst 30 pairs with their depth, fix from the top until nothing pokes through by more than a few millimetres, then ten pictures of the pairs that were worst.
- Three ways to fix, in this order: the inner thing is hidden or drawn in where the outer covers it; the outer thing gets room; two that cannot go together in real life cannot be worn together (the later choice takes the
  other off, and says so in one short line). The random person and old saved people follow the same rules, so nobody ever stands there with a clash.
- Colours: the random person gets colours that go together.
- stream/gear-rules has pair rules of its own (worn pairs test, boots and trousers, gloves and cuffs: test-worn-pairs, test-cuffs): merge it when it is done, do not do the same twice.

## Message 168: what he saw, women's shape, and picking things (newest wins)
Do these in this order; 1 and 2 may go live alone.
1. **A woman's chest, a little fuller** ("nothing inappropriate, but just give the women slightly bigger chests or something that makes them visibly female"): FIRST, because all clothes are fitted to the body. scripts/human/modest.mjs had
   cut it down to almost nothing. A modest, natural, single soft form, plus waist, hips and shoulders, so she reads as a woman at 5 m in a jacket and at 15 m in a shirt, at every build. Always clothed, no cleavage, nothing tight
   or shiny for its own sake, no bounce. Same for everyone who is a woman, AI too. All garments are refitted to it.
2. **The hi-vis vest with the shirt showing through it** ("a character wearing the high-res vest and like the shirt was showing through"): the one he saw. ol 7 in 14b-outfit.js rides on a body envelope and does not know the shirt's
   folds under it, and scripts/test-outfit-fit.mjs only looks for SKIN coming through. Test cloth through cloth for every outer layer over every top, both sexes, every build end, in the poses that pull most; what is under a
   layer is cut away or drawn in, except where it is meant to be seen (arm holes, neck, hem). Then the same for hats over hair, cloth over face, and the rest.
3. **Nearly everything goes together and fits nicely** ("it should fit nicely, you should hide it"): hair is tucked under a hat, a beard under a mask, a scarf under a hood. Only what common sense forbids is either-or: two hats, a hockey
   mask with goggles.
4. **No grey choices with a riddle.** Things are in lists, one thing picked in each list; picking another one in the list takes the first one off, and that is plain to see. Where two lists meet (mask and goggles) the later pick takes the
   other off, its picture goes back to None at once and a short line says so ("Hockey mask off"). Nothing is ever greyed out without the reason next to it; better: nothing is greyed out. This replaces "greyed" in gear-rules.md.
5. Every hat is in Head, every face thing in Face, and so on: one place for each kind, nothing twice, nothing in the wrong list.

## Where it stands (stream/face-wear)
- **Woman's shape**: `FEM_SHAPE` in 12b-build-shape.js (chest, waist, hips, shoulders, arms), added to the woman's morph when the body is loaded, so every garment is fitted to it. Contact sheets: `scripts/wear-pics.mjs`.
- **The vest with the shirt showing through it**: it was the light mesh drawn beyond 6 to 9 m. Its coarse triangles were taken whole or not at all, so from there a vest had no straps and a hem like torn teeth, and a jacket had notches.
  Now each coarse triangle at the edge is drawn to the edge the near one has (14b `snapEdge`). Also: with a deep breath the shirt went further to the side than the vest (13-charshader uBr), the vest's hem flicked out over a raised thigh,
  and a slim person's forearms or the hands stood out through a cape and a poncho (13b `sleeve`). `scripts/test-wear-layers.mjs` measures the shirt through every outer layer: near and far, ten bodies, eight poses (`all`), or poses taken from the game (`real=dir`).
- **Beards**: strands were combed off the face like head hair, and nearly none grew (the face's beard field stops at 4 mm inside). Now dense right in to the lips, none on the ears, a long one tapers and is tucked into a scarf (17b-beard.js).
- **Hats, hoods, masks, cloth, hair, scarf**: a mask ends under the hat's edge and its strap goes over the ears (under a hood or a low hat there is none); a hood is drawn in by a scarf, its skirt lies on the shoulders and stays there when the head
  turns (14-kit `hoodFollows`); a sack or a balaclava ends inside a hood; a bun hangs below the hat; hair under a hat lies flat along its whole length. A part of a kit pressed flat no longer gives its colour to what is next to it (`primDist`).
- **Neck**: a black hole at the nape over every coat's collar (14d `nk`), and a spike of the scarf at every woman's chin (14b scarfMesh `yE`): both gone.
- `scripts/test-wear-clash.mjs`: without a word, hats and hoods over all that goes under them, with a limit (release gate). `table` measures all 542 pairs, worst first, about 25 minutes; most of what it lists is meant to be seen (long hair before
  a mask, a sack's skirt over a collar), so look with `wear-pics.mjs` before calling it a fault.
- **What cannot be worn together**: `ONE_OR_OTHER` in 39j-one-or-other.js, the later choice stays, the other comes off and a line says so ("Hockey mask off"). Old saved people the same. Random people wear colours that go together (`COLOUR_SETS`). Test: test-wear-pairs.mjs.

### For the merge with stream/gear-rules and stream/char-simple
- gear-rules keeps both picks of a kind (ordinary and power item) and lets the night choose (39e `wornAp`). That fits message 168, so the lines about goggles and helmets in `ONE_OR_OTHER` switch themselves off once `AP0` has `fg`; only pairs of two ordinary things are then its business.
- One line in 93-customize `setAp` calls `wearSettle` and shows the line; keep it when that file is replaced. `whyNot` and anything greyed out in the character screen go (message 168, point 4).
- cleanAp calls `wearSettle`, randAp takes its five colours from `randColours`: keep both in the merged 10-characters.js.
- The sections are gear-rules' own (Head: hats and the helmet; Mask: glasses, masks, goggles, scarf). On this branch goggles and the helmet are still under Kit.
