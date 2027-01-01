# The Skinwalker

The third monster (39b-monsters.js, kind 2, key `s`). Owner message 345 and the table in four-monsters.md decide; this says how it is done.
Its body and the way it is drawn: 19w to 19y, 11g and docs/work/skinwalker-body.md.

## What it is
| | itself | as a person |
|---|---|---|
| life | 850 at normal toughness (the Beast 700) | the same life |
| blows | 1.1 times the Beast's | a person's: the same reach, time and damage, bare hands or with what it holds |
| run | 7.8 m/s | 3.9 m/s |
| leap, climbing | .9 of the Beast's | a person's jump, no climbing |
| heat | .15 of a living body | the same |
| sight | 1.6 times a person's, never any colour or blur | the same |

**The change**: the sight button (POWERS.form, 55c; option `mnv`). 2.5 s each way, walking at half speed, no blows. Bones crack: heard to
about 25 m (`skturn`), and marked for those who asked to see sounds. Not in a tree, in the air, in water, holding somebody or hurt within
2 s: `skinNo` says why in two or three words. A blow while it becomes a person turns it back; one that staggers it as a person throws it
out of the shape (`stagV` .28, or 60 of pain), and so does standing in a fire; on the way back it only holds it up. All the numbers: `SKW` in 53e-skin-form.js.

**As a person**: it hits, throws, jumps, gets over fences, takes and swings a stick, rock, crowbar, pitchfork, axe, knife, machete,
spear or bat. No guns, lights, roar, grab, bite, leap or climbing: those say "Not as a person." once. It does not tire. It cannot be
tripped, only made to stumble.

## How it works
`m.form` is the wish (0 itself, 1 a person), `m.fm` how far it has come, `m.dis` the look (`skinLook`: always the same;
it only gives the size, for it wears nothing and has nobody's likeness: skinwalker-body.md).
`skinSelf(m)` is the creature seen as a person: a Proxy which keeps what only people have (`SKW_OWN`) and passes everything else to the
monster. Everything written for people (hunterStep, camFor, readInput, melee, tracks, walls, water) works on it as it is. From fm .5 it is
the body in use: `skinIs(m)`. `skinNow(e)` gives whichever body someone has; `skinMan(e)` the person or null; `monShown(m)` is false
while it is a person: whatever tells people of a monster near them asks that.
As itself it has no column in the fighting table yet (46e `MFIGHT`): it strikes, grabs and kills with the Beast's times, numbers and words, and its own rig's arms (11g). As a person nothing asks that table.
Its results (blows, kills) are the monster's own: `skinBlow`, causes `sk_none`, `sk_axe` and so on.

**On the net**: `fo`, `fm`, `dp` (the look) and `ac` go with its snapshot while it is anything but itself. A page moves fm on by itself between
two words from the host. An older page does not know the kind: who plays on one is cast as the Beast (`mk` says how many kinds a page
knows), and it sees somebody else's Skinwalker as a Beast.

**Its own view** (88s-skin-view.js): the camera goes over from the creature's place to a person's; in the change it stands 1.3 m farther back; through its own eyes the view is in front of its hanging head.

## What gives it away, and what does not
Nothing from afar: no name over it (and no false one), no mark, no eye glow, no breath, no faster heart, no hush of the animals, no
scream of its own accord, a person's footsteps and prints. To heat goggles and to the Beast's sight it is as faint as it is as itself.
Close by the body does it (skinwalker-body.md: from 36 m on, no doubt at 6 m), and a hum or a short call every 40 to 85 s that is not
right (`skhum`, heard to about 10 m). Its Roar as a person is a call (owner message 425): `skinCall` sends `skcall` with the number of one of twelve
recorded calls (0 to 5 a man, 6 to 11 a woman, heard to about 60 m), never the same twice, every 4 s at the most (`SKW.call`); the button then
says Call out. An AI one calls too when nobody is within 10 m.
The woods take it for a person too: while it is one it breaks no furniture, door frame, roof or silo ladder by going past, flattens no tent, and
splashes no more than a person in water or rain (`monShown` in 88f, 88g, 88i, 88m, 88p, 48, 31c). Nor does it count as "the monster was near" for achievements,
whose notice would tell on it (96b). Changing back beside a wall, its sudden width is eased out at 4.5 m/s at most (`skinGrow`), so it never jumps aside.

## The AI (53f-skin-ai.js)
**People**: `skinFooled` keeps a doubt for each Skinwalker in sight. Past 21 m none; at 15 m about ten seconds in torchlight, at 6 m under
one. Light, cover and where they look count (senseSee), the difficulty too. Half in doubt they stop, raise the torch, call out, step
back. When they know they scream, and it is the monster to them until they have not seen it for 25 s (told by a cry or struck from behind: 25 s from then). After that they doubt more quickly
and keep away from strangers for the rest of the night. Before any doubt they may call to it, wait for it, or walk over.
**The Skinwalker**: takes the shape 20 to 48 m from somebody it has just heard or seen, when nobody has it in sight (`skinUnseen`), walks up like
somebody lost (runs only unseen), first all the way to where it last heard or saw them, keeps 24 to 32 m behind a group for up to 18 s, drops the
shape 5 to 9 m from whoever is alone, or when it can see that it is found out: a gun on it, somebody running from it, a blow. Farther off it gets
behind something first. After 20 s without hearing or seeing them, after 45 s if it came no nearer for 15 of them, or after 100 s in all, it goes back to hunting as itself, unseen. After it has been driven off it does it again.
Over six nights of 5 minutes with 7 people it killed 1 to 4 a night, 3 on average (the Beast 2 to 7 over three of them), as a person 20 to 32 % of the time; people know it from about 14 m.
With everything joined on Dec 31 (six nights of 5 minutes, 7 people, Normal): 1.8 killed a night, the Beast 1.3 on the same nights; as a person 35 % of the time, known from about 20 m (somebody else's cry or a blow counted too).

**The dead and the ones it left** (50c, 50d): as itself it stays over somebody as the others do, longer than they do (`MULL_KIND`). Somebody who dies under its
hands while it is a person: it becomes itself over them and goes on from there (`skinOver`). As a person it does not walk up to whom it left for dead.
**Taken over** in the public game (94f): only a page that knows the kind gets it (`roleKnows`, `mk`); one that goes about as a person draws back first and keeps the shape.

**It dies** in whatever shape it has: a person falls as a person, and the dead body turns back into itself in the 2.5 s after. Its long arms slide
out from under it (`flop`, 41), so that it lies flat within about 3 s and does not stay on its hands and knees.

## Sounds (69q-skin-voice.js; recordings since message 378: audio.md)
`skroar` hollow roar, `skgrowl`, `skrattle` breath, `skhurt`, `skstep` and `skdrag` steps, `skturn` the change, `skpain` struck as a person, `skhum`.
The game asks for the usual names; the file turns them into its own.

## Tests
`node scripts/test-skin.mjs` (Node, by part: cast, beast, form, hit, sense, ai, voice), `node scripts/test-skin-net.mjs` (Node: several pages, late join,
host change in the middle of a change, older pages), `node scripts/test-pale-setup.mjs` (browser: choosing any of them), `node scripts/qa-skin-ai.mjs`
(whole nights: how often it changes, from how far it is known; `mk=b` the same nights with the Beast). Every monster test: `MK=s node scripts/test-monster-....mjs`.
Pictures of what its player sees: `node scripts/shots-skin-view.mjs only=desk|phone|up|out`; of all it does, one after the other, from its own page or
from the page of the one it hunts: `node scripts/shots-skin-play.mjs [from=victim] [only=sneak,strike,shot,person,dead0,dead1,deadm,deadb,port]`.
