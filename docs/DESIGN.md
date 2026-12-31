# Grimwood Party: design brief and working rules

This is the brief every contributor (human or agent) works from. Keep the concept and the vibe: a night-time
monster party game in a huge dark forest, one player is the thing in the trees. Upgrade everything else.

## The owner's requirements

> The bar, in the owner's words: "I want the highest quality, so get me the highest quality. Like, highest textures, highest game
> physics, everything. And everything should be laid out nicely. It should be a beautiful piece of work." Every stream and every
> reviewer judges its work against this, on the highest settings first, then makes sure phones still run cool on low settings.

### Models
- Every person has a realistic body, face, hands (fingers), feet and head. Hair, clothes and kit render at high quality.
- The monster is heavily upgraded and looks great up close and far away.
- Every person always has a head. First-person views never hide the head from other players, or in the intro zoom-in.
  Hide it only from your own first-person camera, using near-plane/shader masking of your own body.

### Main menu and character screen
- On start: the dark woods. Your person stands in a pool of light holding what they are equipped with (a torch is a lit torch).
  Monster eyes open in the dark now and then; a dark shape moves back and forth between the trees.
  The customization controls are NOT in your face on first start.
- A clear **Customize** button, plus a button that appears when you hover over or tap your character. Works the same on PC, touch and gamepad.
- Opening Customize is AAA-style: the camera glides in and the character comes into focus (depth of field, rim light).
  Switching items shows the swap happening physically (the hand puts one item away and takes the next; clothes change with a visible transition).
- A stats panel sits beside the character. Changing feats or kit shows the effect live: run speed, stamina and the rest go up or down,
  with the change highlighted. Feat points are shown as *added* on top of a base, not as the total.
  `src/js/39-stats.js` (`heroStats(ap, kit)`) is the single source of truth, used by the simulation and the menu.

### Play flow and lobbies
- Up to 12 players in one game, with none to 3 monsters. The whole site has a cap on players at once (measured, configurable); when
  it is full, people wait in a fair line and are let in automatically when someone leaves.
- The browser/phone Back button works as expected on every screen. In a game, Back asks "Leave the game?"; if you are the last
  real player it warns that this closes the whole game. Games stay alive (host passes to another player) while any real player
  remains, and close when none are left.
- Game setup shows only the main options (map, fill with bots, players, how many monsters, who is the monster, open game);
  everything else (object density, which items spawn, night length, ...) is in an Advanced options popup.
- A game gets its code when it is created and keeps it for its whole life (lobby, every night, results). Anyone with the code can
  join at any time, including in the middle of a night. Pausing a multiplayer game shows the code with a Share button; an open
  game also says anyone can join, and open games (including ones in progress) are listed in the menu.
- The main menu has a Share Game button: the native share panel first; if that is not available, copy the link; if that fails, a
  popup with the link and a Copy text button; if that fails, "Can't share". It stops at the first method that works.
- Phones, held sideways above all: every screen is sized for a phone in landscape with little or no scrolling.
- Parties: once someone joins your game they stay with you. When a night ends everyone goes back with the host to the same
  screen (results, lobby, game setup); when the host sets up a new game the party is automatically in it. The party only ends
  when the host leaves to the main menu (members can leave on their own at any time).
- The night is live. Nothing pauses it: not the menu, not a question, not leaving the app, not playing alone (owner msg 124).
  Leaving the app mutes all sound at once; you stand still, and come back straight into the game with its sound.
- Measurements are shown in feet and inches by default (height 5'10"); a Units setting switches to metric.
- Customize: changing height never sinks the character into the ground or makes it sit and pop back; feet stay planted on the
  ground through every change. Reset and Randomize ask for confirmation (or live in a small menu you have to open first) and Undo works.
- Settings is a gear icon on the main menu and in the pause screen. It is not on the customize screen and not on the in-game screen.
- Everything is laid out professionally, like a shipped console game: consistent spacing, alignment, type scale and icons.
- **Play** → three clear choices: **Create a game**, **Join with a code**, **Open games** (a list of public games to join with no code).
- Join with a code: type the code and get an immediate, clear answer (joined / no such game / full; a game in the middle of a night lets you straight in).
- Create a game: every option (monsters, length, people, AI fill, land, difficulty, items, friendly fire, spectating...) laid out
  professionally, plus **Anyone can join** (listed under Open games, no code needed) vs **Code only**.
- Server protocol: see `docs/PROTOCOL.md`. Server: `server/server.js`.

### Gameplay and physics
- Friendly fire never launches anyone out of the world; hits on teammates react like any other hit.
- Weapons are real: held the right way round (an axe hits with its edge), and every shot, throw, thrust and swing goes exactly
  where you aim, up and down as well as sideways, in first and third person.
- The hunters can win in several different ways (hold out until dawn, hide, fight with weapons and teamwork, traps and lures,
  escape objectives), and different matches favour different strategies. The monster stays scary and strong.
- Realistic **active ragdoll**: limbs are springy and pull toward a natural protective pose (curl up, arms in), never limp spaghetti.
  People and the monster stumble and trip first and fall only when it makes sense. They recover by getting up naturally.
- The monster has every stat maxed: unlimited stamina, unlimited night/heat vision, the strongest and fastest.
  It can still trip or bumble occasionally.
- Tree climbing works smoothly and looks good.
- Branches: you can only break a branch you can actually see on a tree, low enough to reach. Press E, the person walks to it,
  reaches up, grabs it and breaks it off. No invisible freebie branches.
- First-person works well for people and for the monster. The monster's first person must be usable (camera placement, foliage culling near the camera).

### Teammates and asking for things
- AI teammates lead their own lives: each has a personality and its own goals (scouting, searching for items, keeping lights lit,
  holding a spot, checking on the hurt, hiding, sticking with a buddy). By default most do not follow you. You can tell nearby
  teammates "Follow me" or "Go on your own" with a quick, discoverable command on every input (keyboard, pad, touch).
- AI teammates are cooperative. When they are not in danger, they stop and hold still for you, for example while you light your torch
  from theirs. They don't wander off or make it difficult. In danger they still look after themselves.
- Walk up to someone (AI or player) who carries what you have not got. The prompt stands at them: **Hold E  Ask for the flashlight**.
  The other person sees that you are asking (a clear prompt for a player; an AI weighs it up). They may hand it over or say no.
  They are never forced to. If they give it, it passes hand to hand (or they drop it for you) and you have it.
  Works the same in multiplayer.

### Names and family-friendly mode
- Everybody wears their name (owner msgs 122, 168): a woven tag on the chest of whatever is outermost, about 10 x 3 cm, read at 2-3 m by light,
  and a steel tag on a chain round the neck, which stays with the body whatever is torn off it. Monsters wear none (`14t-tags`).
- While the night goes on nothing says who died: no line, no list, no mark on the map. Close to a body, hold Use: the steel tag is lifted into the
  light and the name can be read. Then one press tells the others ("I found Sam."): said to those near, on the phone of those further off. AI people
  who come upon a body do the same (`52t-tag-look`).
- Names above heads (Settings, Game): **When close** (as it ships since msg 224: everyone in view within 9 m, looked at or not), When you look (within
  12 m, the one you look at), Always (everyone in view within 40 m), Off.
  Only over the living you could make out yourself: not through walls, trunks, thick brush, dark or fog, never over somebody hiding. The monster never
  sees one and never has one. Small and steady, never over each other, a face, the edge or a touch button; a friend has a small dot. Saved with the account (`52u-names-above`).
- What you can do with somebody (follow me, go on your own, ask for a thing, bandage, help up, look at the tag, tell the others) stands at them, right
  under their name, never on one line with it: the key, then two or three words; two lines if a tap and a hold differ; the ring round the key fills while it is held.
  Part of 'Show what you can pick up'. No name is in it. What they answer is a nod or a shake of the head and a voice, written only with 'See where
  sounds come from' on. Anybody can give somebody who was knocked down a hand up: hold Use beside them (`52v-at-person`).
- Spectating: tap zones on the left and right edges switch people on touch (drag to orbit in 3D); click / keys / bumpers on
  keyboard, mouse and pad.
- Every text field has a sensible limit, enforced in the UI, when receiving network data, and on the server. Names: 14 characters, trimmed,
  no control or zero-width characters, collapsed whitespace. Lobby and game names: 24 characters.
- **Family-friendly mode**, ON by default (Settings → Accessibility/Content). People can type anything; nothing is blocked from being sent.
  On the viewer's own screen, offensive words in other people's names and text are shown as dashes (`-----`). This covers slurs and hate terms
  (racial slurs and their variants, Nazi/Hitler and the like) and strong profanity. Detection must see through tricks: letter/number swaps (1→i, 3→e,
  0→o, 4→a, $→s, @→a), repeated letters, spaces/dots/underscores between letters, mixed case, Unicode look-alikes (Cyrillic/Greek homoglyphs,
  full-width letters, accents) and zero-width characters. It catches the word inside other text too, but must not flag innocent words that only
  contain a fragment (the Scunthorpe problem). Use an allowlist of known-safe words that contain a blocked fragment.
  Implement it as one pure function `cleanText(s)`, applied wherever other people's text is displayed (name tags, lobby list, scoreboard,
  open-games list, end screen), with unit tests in `scripts/test-filter.mjs`. Keep the word list in its own file, written obfuscated (for example base64),
  so the source stays readable.

### Health recovery
- After you're hurt, health slowly comes back on its own, but only up to a floor: about **40% of max health**. It never refills to full.
  If you're above that you don't regenerate. Recovery starts after ~8 s without new damage, and gets from near-death to the floor in about
  2–3 minutes. Bleeding stops it until bound. It's faster when sitting by a fire. There is NO health bar. Health shows only through the body and screen: breathing, limp, blood on the person,
  vignette and desaturation when badly hurt, easing as you recover. Healing items or binding wounds can still take you higher if the game has them.

### No HUD
- Also allowed: simple word prompts for moments that matter ("Hold E to pick up the axe", "The monster is near", "Mara is being
  attacked!"), brief and clean, with a setting to reduce or turn them off.
- Exception the owner asked for: a small aim dot always shows where your current action will land (gun hit point, a thrown
  item's landing point, melee reach), for hunters and the monster.
  Throwing is aim and release: hold Aim and the dot follows the arc to where it lands, let go to throw.
- Nothing is drawn on screen during play: no health bar, no stamina bar, no crosshair, no minimap by default.
  The only exception is touch controls on touch devices. Everything else is told through the world and the body:
  breathing, heartbeat, limping, blood, screen vignette and desaturation, how hands and items look, and sound.
  Context prompts (like "Hold E to ask for it") appear only as small, brief hints near the thing, and can be turned off in Settings.
  Exception: **the monster keeps its HUD** (its map of guesses where people are, night/heat-vision state, anything else that helps it hunt).
  That's its advantage. Hunter HUD extras stay behind Settings toggles, all off by default.

### Run input
- The crouch button cycles Stand -> Crouch -> Lie flat -> Stand by default on every input (a hold option exists in settings).
- Default: **hold** the run button to run, release to stop, on keyboard, gamepad and touch. A Settings toggle switches to tap-to-toggle.
  The same hold/toggle choice is offered for crouch and aim. One setting applies to every input. (Audit: main defaults the
  gamepad to tap-to-toggle via `SET0.runT:true`, and the visible toggle reaches only the gamepad; see docs/work/polish.md A.6-7.)
- Prompts and control hints always match the input device in use (Tap / Click / key name / pad button names).

### Getting hurt, dazed and falling
- Movement is organic and physical, never snappy: momentum, inertia, no snapping to things. Stepping onto nothing or uneven
  footing makes you lose balance a little and actively recover; only big gaps or cliffs make you really fall.
- Deaths never jiggle or bounce: bodies collapse believably and come to rest, perfectly still. Feet plant on the ground with no
  sliding or floating; walking, turning, idling and interacting look natural. The torch is held up and out of your face
  (no glare), with a quick way to raise or lower it and a setting.
- The daze effect (shake, blur, double vision, sway, ringing ears, muffled sound) **scales with how hard the hit was and how hurt you are**.
  A glancing hit is a brief wobble. A heavy hit when badly hurt makes you very dizzy: the screen reels, your steering drifts, you stumble,
  and you may simply fall over. That's fine.
- Falls go whichever way the physics sends you: onto your back, front or side, decided by the active ragdoll, not a fixed animation.
- Getting up is dynamic and physical, from whatever position you landed in: rolling over, pushing up on hands, knees under you, a hand on a tree.
  When dazed or badly hurt it's a struggle, with failed attempts, wobbling, and maybe going back down. More hurt means slower and shakier.
  The player can mash or hold to push up, and the same works for AI and remote players.

### Visibility at night
- Owner feedback: it is too easy to see; you can see across the whole map. Clear moonlit nights show the ground and trunks nearby
  and silhouettes to roughly 40-70 m, then the forest dissolves into darkness. Lights (lamps, fires, torches, the monster's eyes)
  still read from far away.
- Clouds really cover the moon now and then: the sky and the whole area go very dark for a while (about 10-20 m of sight without
  a light), with cloud shadows sweeping the land, then the moon comes back. The same sky for every player in a match.
- Mostly cloudy and dark is the normal state of a night; the moon breaking through and brightening the forest is the occasional exception.
- Dark and creepy, but never impossibly dark. Without a light you can still make out the ground, tree trunks, paths, props and people
  as moonlit shapes. Lights make things clearer and warmer, not visible at all. Tune exposure, moonlight, sky ambient and a subtle
  dark-adaptation (eyes slowly adjust over ~20 s away from bright lights). Check by eye in screenshots on a normal monitor and a phone.
  There's a Brightness setting, with a calibration screen on first launch ("adjust until the symbol is barely visible").

### Monster quality
- The monster's HUD map is small, and the circles around hunters are big (hints, not reveals).
- The monster mainly hits: claw swipes and combos, heavy smashes, barges, stomps on the downed, bashing with items. Grabbing
  (pick up, throw, slam, carry off, a gnarly finish) is a separate action it can choose. Every hit feels heavy and connects.
- Its attacks connect reliably when aimed roughly right (aim assist within a sensible cone and range), so a skilled monster can
  snap two hunters in quick succession. It climbs along the real trunk of crooked and leaning trees, never straight up through air.
- Heat vision shows real heat: living people glow brightest, fire burns white-hot, fresh blood and warm spots glow and cool;
  the cold world is dark.
- The monster cannot use items as tools. It can only throw things or bash with them as a club (even a shotgun or a rock).
- Sculpted and modelled really well: scary and absolutely creepy. Moving hair and fur (wind, motion, secondary physics on long hair),
  breathing chest, twitching ears and lips, drool, a wet glinting mouth, long fingers with claws.
- Eyes glow **red** while its night/heat vision is on, visible to people from afar. Otherwise there's a dim natural eyeshine.

### Character customization (AAA-style)
- Complete outfits including a ghillie suit that blends into the forest, and thermal gear that lowers your heat signature in
  the monster's heat vision, each with honest trade-offs shown in the stats panel.
- Body: **male / female** body types (and a blend), height, build, head shape, face shape (jaw, cheekbones, nose, brow, eyes, lips, ears),
  skin tone, age details.
- Three things shape what a body can do: **Height** (4'9" to 6'9"), **Build** and **Wits**. Each end gives something and costs
  something, all of it real in the woods (stride, reach, eye height, hiding, heat, noise, hearing, nerve, careful work). A hard body
  to play gets a point or two more for feats, a favourable one fewer. No build is the best one (docs/work/body-build.md).
- Nothing on the page moves while a slider is dragged.
- Hair: style, colour, length. Facial hair: style, colour. None for female bodies by default, and hidden when not applicable.
  Eyebrows, eye colour.
- Clothing: tops, jackets, trousers, boots, hats, glasses and masks, gloves, each with colours and patterns.
- Kit: starting item (torch, rock, stick, nothing), with live stats.
- Organized into clear categories (Body, Face, Hair, Clothing, Kit, Feats), each with sub-sections, a randomize button,
  undo/reset, and the camera framing the relevant part (face close-up for Face and Hair, full body for Clothing).

### Cutscenes
- **Sunset (start of the night):** the same camera framing every time, but the landscape, sky colours, clouds and props differ every match
  (seeded by the match), so it never looks exactly the same.
- **Sunrise (end of the night):** a new cutscene when dawn comes. The sky warms, light rises through the trees, mist burns off,
  and survivors (or the monster) are shown. It leads into the results screen.

### Water
- Banks of ponds, creeks and rivers are smooth, continuous terrain: no glitches, and nobody trips or falls from walking over them.
- Rivers as well as creeks and ponds: at least one or two winding rivers across the map, with banks, shallows, deeper channels,
  rocks, fallen logs as crossings and a few footbridges. They flow, with moving water and sound, and are generated per match like the rest.
- Wading slows you. Deep water means swimming or struggling. If your face goes underwater (crawling, lying face-down, knocked down in water),
  you hold your breath for about a minute: muffled sound, a darkening view, bubbles, panic breathing. After that you start drowning and
  take damage until you get your head up.
- Water must look completely convincing, never like a cheap effect pasted on top: real (or convincingly faked) ripple
  physics so anything moving in it (feet, bodies, thrown things, a dropped torch, rain) makes rings that spread, reflect off
  banks and interfere; waves on open water; flow you can read on the surface (flow-aligned streaks, eddies behind rocks,
  standing waves and white water in rapids); depth-dependent colour, refraction and soft shorelines.
- Rivers behave differently along their length: where a river is powerful it drags you downstream and can knock you over;
  where it is shallow you splash straight across (big splashes, slower steps); deep slow pools mean swimming.
- Bodies don't float: the dead sink to the bottom. Items sink or float realistically (wood floats, metal sinks, torches go out).
- Good variety across the map: dense dead stands, open meadows, rocky ridges, river valleys, marshy pond edges, cliffs, old farmland.

### Crossings (message 120)
- Every bridge is laid for its own gap and rests on both banks: planks with rails, rope, logs, a stone arch, the road's.
  About a third are broken (boards gone, one side down, no rails, the middle washed out, only posts), and a sound way
  over is never more than 125 m from a broken one, nor 250 m from anywhere on a river.
- Old boards crack before they go, a leg can go through, rails stop a walk but not a body thrown at them, and an old
  bridge under the creature groans and comes down a second later, the same for everyone.
- A log is quick but a balance: walking slips under 5 in 100 times, running over 35, crouched under 1; lying down on it is
  sitting astride, which never slips. You always wobble before you fall. Wet bark, wounds, a tired body and full hands
  make it worse; hopping along is no way round it. You see and feel it: arms out, the horizon tips, the pad trembles.
  Going over is a real tumble: arms and legs flail, a hand catches at the log, and you and your view go down with the
  body into what is below. (`LOGB` in `88-crossings`; measured by `scripts/test-crossings.mjs walk`.)
- Nature's own: log jams that give, beaver dams, a tree leaning on a cliff, and dead trees over the water that two
  people, or the creature alone, can push across (press against the trunk, or hold the action button beside it; an AI person
  with nothing on their heels comes and helps). Those stay for the night.
- A rope across a rapid is a way over that is none without it: with a hand on it you wade water that would take you.
- (Winter only, switched off until there are seasons: ICE in 88d, docs/work/seasons.md) Cold shallows: a still reach of each river has thin ice along its banks that breaks underfoot, and a cold that makes you
  shiver, tire and stand less surely until you are out of it (a minute; by a fire a few seconds).
- Gullies: dry ditches two metres deep, about half of them across a trail. A scramble down and up on hands and feet, a walk
  round the end, or over on planks (some broken) or a fallen tree. Down in one you are out of sight.
- The creature is heavy on a log: a thick one bends and groans and it sways, and at a run it can go over the side; a thin one
  cracks and breaks in the middle under it, for everyone, for the night.
- AI people take a bridge when calm and the nearest way when chased, slow down when they wobble, and know what has gone.
- The AI creature knows what holds it: it wades round a small old bridge, uses a sound one, and still charges onto an old one when somebody is on it.

### Skin and flesh
- Human skin looks like skin: soft subsurface scattering, pores, micro-variation and low, broad specular. It must never shimmer,
  look plastic or look metallic. The same goes for the monster's skin.
- The monster is fleshy, monstrous and deranged: raw-looking stretched skin where fur is thin, veins, uneven teeth and gums, too-long
  fingers, wrong proportions that read as madness. Creepy, not bloody or broken.

### Damage, wounds and blood
- Injuries are localized and visible: a hit to the head leaves a bruise and wound there, and cuts, bruises and torn clothing appear
  where you were hit (arm, leg, torso). Wounds darken and swell over time. They show on other players too.
- Blood is clean, realistic and readable: drips and small spatters where it makes sense, wet on the wound and clothing. No buckets of blood
  dumped on the ground for every hit.
- What hurt you decides whether there is blood at all (43b-blood): claws, bites, tears, bullets and blades open the skin and bleed a lot;
  a club, a rock or a slam gives a little, from the nose or the head; a fall mostly breaks bones, at most a graze or a bloody nose;
  cold, water, hunger, burns, trips and twisted ankles give none, on the ground, on the body or on the screen. Who was bleeding before
  goes on bleeding.
- Somebody lying down or crawling stays out of trunks, stumps, rocks, logs, walls and furniture with the whole body: they stop or go
  round, the limbs bend out of the way, and clothes lie along the body (42d-lying, 11b-crawl, 13b-hang).
- Bleeding leaves a **blood trail**: drops along the ground behind a bleeding person, heavy for a severed limb with no tourniquet,
  far lighter once bound. Trail drops persist for a while and slowly dry and fade.
- In the monster's night/heat vision, blood on the ground and on people glows clearly, so the monster can track a wounded person's trail.
  Warm bodies glow, and fresh blood glows brighter than old.

### Friends, invites and notifications
- Accounts are automatic: every device has one from the first launch, no sign-up. You can use the same account on another
  device with a sign-in code or link, or keep separate ones.
- Friending must be effortless: "Add friend" right on players you meet (lobby list, pause player list, results screen, recent
  players), plus friend codes and share links; requests arrive as a notification you can accept or decline in one tap.
  Then you get notified when a friend comes online or starts playing, and when they invite you (invites join in one tap).
- Friends: every player (with or without an account; accounts make it permanent across devices) has a short **friend code**.
  Add a friend by code or from people you just played with. You can see a friends list with presence:
  online, in menu, in a lobby (joinable), playing.
- **Invite** a friend to your lobby with one tap. They get an in-game notification with Join / Dismiss, wherever they are in the menus.
- **Notifications when the game is closed:** opt in under Settings → Notifications (off until the person turns it on; ask for browser
  permission only then). Uses Web Push through the service worker, so it works for the installed app on Android, desktop and iOS 16.4+ home-screen apps.
  Choices: "Friend invites me" (on by default once notifications are enabled), "A friend starts playing / opens a lobby" (toggle),
  per-friend mute. Tapping a notification opens the game straight into that lobby.
- The server keeps friend lists, presence and push subscriptions (VAPID keys generated on first run and stored in server/data).
  Rate-limit invites and pushes so nobody can spam.

### Faces and coverings
- Bandanas, balaclavas, masks, scarves and hoods are real cloth geometry over the face, not colour painted on the skin.
  They have thickness, folds, a knot at the back with hanging tails, drape under the chin, gentle cloth motion while running,
  and they shadow the face beneath. The same standard applies to all kit: real glasses with lenses and frames, real hats with brims and stitching.
- The level of detail on people is incredible up close: pores, stubble, eyelashes, fingernails, laces, zippers, buttons,
  pocket flaps, wear and dirt. Everything holds up in a close-up.
- Owner feedback after playing: the scarf reads as an inappropriate shape, the hockey mask and other kit look plastered onto the
  face, they clip through the head and they are not detailed. Every worn item must be modelled properly for its real shape
  (a scarf wraps the neck and lower face in folds; a hockey mask is a moulded shell with eye holes, vent holes and straps
  that sits off the face on its straps), fitted to the actual head and body of every appearance (all head shapes, both
  sexes, all builds, with hats and hair together), never interpenetrate during any animation (talking, blinking, turning,
  running, falling, ragdoll), and hold up in a close-up. "As long as the people are good and the monster is good" is the
  owner's bar for this game: the people and the monster are the top priority.

### World
- Hunters and the monster start in different places every match.
- Five map types chosen in game setup: Deep Forest, Woodland (forest with clearings), Meadows (mostly tall-grass clearings),
  Mixed, Farmland. Every type still has houses, barns, broken-down cars, lamp posts and more everywhere, at a density chosen in
  advanced options. Tall grass hides short or crouching characters; tall characters see over it. Physical things block heat.
- Huge world: you can run a long way before meeting anything. Fewer living trees, more dead trees: still dark and creepy, but the monster can see and move.
- Cliffs, rock outcrops, barns, cars, small campfires, lampposts, benches, cabins and more, rearranged differently every match
  from the same core pieces (seeded by the match).
- The edge of the world is a cliff drop into darkness. Falling off kills you. Nothing tall blocks the horizon, so the sky is always visible.
- A great night sky and moonlight. The moon is fixed, so lighting and shadows for static things are **baked**.
  Moving things (people, the monster, items) cast dynamic shadows.
- All textures and lighting are high quality and realistic.

### Wildlife (owner's message 109)
Deer in small groups (does, a buck, now and then a fawn), a fox, rabbits, a raccoon, an owl, birds that burst from a tree,
crows, bats, fish, frogs, fireflies. To be seen and heard, never reached: they notice people the way animals do (a quiet,
dark, slow person gets closer) and are gone before anyone is within about ten metres. Nobody can hurt them and they
block, push and harm nobody. Near the monster they flee or fall silent: that is a clue for players who listen.
Everyone sees the same animals (34-wildlife.js has how). Legs are solved, not animated (34b): feet never slide. The
bodies come from `scripts/wildlife/bake.mjs`; `scripts/wildlife/view.mjs` draws any animal in any gait without a browser.
Animals are heat, life and noise (message 115), so no sign is certain. **Noise** (`53d-noise.js`): steps, wings, calls and splashes
are heard like anybody's. On the monster's map they are rings, the same rings the steps of a person make when they are near enough to be
heard (`noiseOf`); a ring lands a little beside the truth, more so further off. The AI monster, with nobody in sight, may go and look; a
real look tells it, and it leaves those animals alone for two and a half minutes or more. Where a person scared animals (never where it
did itself) it starts its search. AI hunters look at a crack in the brush, and birds going up make them more afraid. **Life**
(`53c-life.js`, `lifeOf`): one function for people, monsters and animals: alive, where the chest is, how fast the heart beats, how strong.
A stone that lands near animals, a shout or a shot sends them off; further away they only look at the spot. Somebody with a hand on a deer
sees it kick out and spring away; nothing happens to either. Every night has its own calls, and spells in which nothing calls at all.

### Audio
- Engulfing, realistic soundscape: layered ambience (wind in canopy, distant animals, creaks), convolution reverb that changes with
  surroundings, HRTF 3D sound, footsteps per surface, breath and heartbeat when scared, monster vocals that carry through the woods.

### Controls, pause and settings
- Everything adapts cleanly to every screen size, aspect ratio and pixel density (ultrawide to 4:3 monitors, all phone shapes
  and foldables, tablets), including live resizing and rotation; the 3D view keeps a proper field of view on every ratio.
- The whole game can be played with only a controller, only keyboard and mouse, or only touch. Input "Auto" follows whatever
  device was used last, switching prompts and controls instantly.
- Outside gameplay (menus, customizing, lobby) the game leaves the device exactly as the player has it (upright or sideways,
  full screen or not). Entering a night, it goes full screen and keeps the way the player last turned the phone (settings "Full screen when playing"
  and "Which way up in a game": As I hold it, Sideways, Upright) and keeps full screen during play. Back in the menus it restores how
  the player had the device before the night (e.g. leaves full screen if they were not in it).
- Settings are organized into clear tabs, with Graphics as its own tab (quality presets including Auto and Battery saver, and
  individual options). Phones run cool and smooth: auto quality, 30 fps cap and low settings by default on phones.
- Pause on **Esc** and **P**, without leaving fullscreen. Use the Keyboard Lock API in fullscreen so Esc doesn't exit, and P as a fallback.
  (Audit: neither exists on main or any branch yet, and the IJKL preset binds P to "drop light"; see docs/work/polish.md A.1.)
- Menus are organized so you find things where you expect them: Pause → Resume / Settings / How to play / Leave.
  Settings → Graphics / Audio / Controls / Account / Accessibility.
- Full remapping: every action for keyboard + mouse, gamepad and touch. Touch layout editor (drag, resize) with **separate layouts for portrait and landscape**.
  Simple and Advanced control presets with very good defaults.

### App
- Installable PWA: `manifest.webmanifest`, icons, and a service worker that caches the game for fast loads and offline single player.
- Cached, but every time the game opens (and when you come back to it) it checks for the newest version. During a quick update it
  says "Game is updating" with a time bar; during a longer one, "The game is currently down, it is updating" (99-update.js).
- Icon and site changes must actually reach installed apps and phones: versioned icon URLs, favicon.ico, caches that revalidate.
- Served at https://grimwood.party (domain on Cloudflare; server setup in docs/SERVER_SETUP.md).

### Brand: one look everywhere
- The app's name is **Grimwood.Party** (capital G and P only, lowercase w, with the dot): page title, installed app name and home-screen label.
- Logo: **"Grimwood"** in bone white `#ece5d6` and **"Party"** in ember orange `#e8692b`, in the game's own title typeface (`GW` in fonts.css).
  Both have a dark outline (about 0.04em, near-black `#0d0907`) and a soft drop shadow, with a faint moonlit highlight on the top edge
  and subtle weathering. The app icon is the same treatment as a monogram: G in bone white, W in ember orange,
  over the moonlit dead forest with the creature's eyes (`scripts/make-icons.mjs`).
- The title on the loading screen, main menu, pause and results screens uses exactly this lockup (outline and shadow included, rendered
  with CSS `-webkit-text-stroke`/`paint-order` or an SVG/canvas logo), so the icon and the game match.
  UI accents use the same two colours. Ember orange is for the primary action and focus; bone white is for text.

### Achievements (secondary to core gameplay)
- Many achievements (unique deaths, reaching the end of the world, and much more), with an Achievements button on the main
  menu and in the pause screen, and a small unlock notification.

### Added by the owner in message 64 (docs/OWNER_REQUESTS.md)
- Height and build change the stats modestly: thicker = stronger but a little slower; taller = a little faster but less
  sure-footed and a little less strong (docs/work/balance.md).
- "Let people join mid-game" is a game setup toggle, on by default. Open (listed) games show only a Share link, no code;
  private games keep the code.
- In the opening scene every torch, lamp and fire is already lit.
- AI hunters are capable, form 2-3 groups of their own in big games, and let you get away if you keep running off.
- The monster's map: still/sitting hunters are a big hard-to-find circle, walking a medium circle, running a pinpoint dot.
- Touch: the monster has its own first/third person button next to heat sight when the view button setting is on.
- The monster is significantly easier to kill for a group that works together; its life regenerates all the way to full.
- Crawling, crouch-walking and getting up look like real people.
- Go as fast as possible without giving up any quality.
- A paper map item (message 65): carried, its action is to look at it; shows the whole area on paper (rivers, landmarks,
  roads, buildings) but never where you are (docs/work/maps.md).

### Added by the owner in message 66 (docs/OWNER_REQUESTS.md)
- No rushing that lowers quality: interactions, animations and physics must be flawless.
- Monster grabs look real (the victim is in its hands) and never randomly hurt the monster; leaps onto trees catch the trunk
  unless the angle is wrong, then it flops and briefly ragdolls; kills keep the body parts in its hands, nothing far away.
- Ragdolls and get-ups never warp or teleport. The aim dot is steady.
- Every melee item hits, every gun shoots, guns of the same kind give their ammo.
- First person: look only where a head can turn; lying, pinned or held, the view follows the head; never blocked by your own
  body (looking down shows your torso), for people and the monster.
- More ambience, real-sounding voices (real recordings if needed), an eerie unobtrusive music track with its own volume.
- Progress updates in Central Time.
- Message 67: red heat vision; the monster's special sight is night vision plus heat in layers, bright lights blind it;
  its eye glow shrinks to pin dots with distance; a darker map; people's night-vision goggles cast an infrared beam the
  monster can see like a flashlight (docs/work/darkness.md).
- Message 68: a directory of all players, searchable by name or code; friend requests anyone can send, accepted or declined
  by the other person; everyone has a profile (current look, achievements, details, their code); optional profile fields
  (join date, when they started playing, number of friends) off by default (docs/work/profiles.md). Everything robust.
- Message 69: realistic stomps; a monster swing hits everyone along its arc; natural blood; the monster's vision is red and
  lets it see in the dark, with warm living things, fire and heat yellow to white.
- Message 70: cutscenes never clip through people; the end-of-night results fly the camera to where each person really is
  and let you orbit them; names above heads follow the Labels setting (close and calm only); leave a running game and
  rejoin it; AI players get a temporary profile clearly marked AI; full control customization on every input; on touch,
  dying hides the controls and gives left/right switch buttons and drag-to-orbit spectating (spectate.md, profiles.md,
  controls.md).
- Message 71: much darker overall, you mostly see only your own bubble (bright patches and moonlit spells are the exception);
  AI sees only what a person could see given light, cover and posture; hiding works for a while but never for the whole night.
- Message 72: fighting bare-handed (tiny damage); screams are involuntary (a roar can make people scream); screams and loud
  noises narrow that person's circle on the monster's map for a couple of seconds.
- Message 73: water must never trap you (you can always stand in shallows and get out), still dangerous in currents and deep
  water; cliffs you can fall off and die; fall damage; steep slopes slow you or cannot be run up.
- Message 74: on the ground you can get up after a short recovery unless a leg is lost or broken; touch shows the on-the-ground
  state and a Get up button; torches drop, long items only jab weakly, guns can still be fired.
- Message 75: fix multiplayer lag; rejoining keeps you the same player (dead stays dead); new joiners start at the start area
  if there is room; AI places count as full, so only empty places can be joined (docs/work/net.md).

### Process (owner's requests about how the work is done)
- docs/REQUIREMENTS.md is the master checklist of every owner request, with status. Keep it up to date at every merge.
- Commit as you go. Give the owner an estimate, report progress in percent (about every 10%; docs/work/PROGRESS.md), and send
  a notification when everything is finished, merged and live on grimwood.party.
- Before calling it finished: focus on the details, review the whole game, and play-test it (docs/work/polish.md D).

## Working rules
- Edit `src/`, never `index.html` directly. Run `node scripts/build.mjs` to rebuild and `node scripts/smoke.mjs` to check
  (it must print `smoke ok`). Look at the screenshots it saves in `.smoke/`.
- JS files in `src/js/` are concatenated in name order into one script inside one block scope. Top-level names are shared between files.
  Put new systems in **new files** (for example `12-ragdoll.js`) rather than growing old ones.
- Runtime assets go in `assets/` (`assets/models`, `assets/textures`, `assets/audio`), loaded with `fetch`.
  The service worker caches them. Keep them compact (GLB, KTX2/WebP, Ogg). Only use assets with a license that allows this (CC0 preferred),
  and record the source and license in `assets/CREDITS.md`.
- Performance target: 60 fps on a mid-range laptop at the default quality, and playable on phones at low quality.

## What looks open is open (owner message 139)
Every opening a person can see and would fit through, they can walk through: doorways over their whole width, holes where boards are gone (BARN_HOLES in
02-meshes: the drawing, the collision, blows and voices read one list). A gap too narrow for a person is drawn clearly too narrow. test-gaps measures the drawn
walls and walks people through; new buildings must pass it.
