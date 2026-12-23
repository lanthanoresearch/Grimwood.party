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
