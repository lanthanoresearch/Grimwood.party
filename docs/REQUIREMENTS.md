# Grimwood.Party: master requirements checklist

Every request the owner has made, merged from two independent audits of docs/OWNER_REQUESTS.md, docs/DESIGN.md, the specs
in docs/work/ and every stream branch. Each "done" item was checked again in the code on the main branch
(claude/peaceful-pasteur-k1ygtj). Each gap was checked against every spec and branch.

**Legend**
- `[x]` done: live on the main branch (the file or function that does it is in brackets).
- `[ ] (stream)` in progress: specced in docs/work/ and owned by that stream. It is not finished until it is merged and live.
- `[ ] NEW` gap: no stream owned it before this audit. It is now written into the spec file named after the arrow.
- `(msg N)` is the owner's message number in docs/OWNER_REQUESTS.md. `(later)` marks owner words that are quoted in a spec or in
  DESIGN.md but are newer than OWNER_REQUESTS.md (they are now added to its appendix).
- **Overrides:** where the owner changed their mind, the latest request wins. The earlier wording is struck through.

**Totals at this audit (main at 5b3d158):** 179 requirements. 66 are done on main, 100 are in progress in a stream (3 of them
coordinator process items), and 13 were new gaps, all now assigned to docs/work/polish.md (sections A, B and D). Integration notes for the
queued streams went into spectate, achievements, maps, friends, join-anytime, audio and strategies.
Superseded requests (msg 14 chest tag only, msg 47 "GrimWood", msg 2 flat create screen, the brighter nights after msg 22) are struck through beside the request that replaced them.

Streams: people (branch stream/characters2), water (stream/water-world), motion, monster-play, ui-phone, join-anytime,
ai (stream/monster-ai), darkness, audio; queued: friends, spectate, strategies, perf, maps, achievements, polish.

## People and monster
- [ ] (people) Realistic models of people and the monster; good people and a good monster come first (msg 1, 2, 44). Round 1 body is on main (12-human.js)
- [ ] (people) Every person has a realistic body, face, hands, feet and head (msg 2)
- [ ] (people) Incredible detail up close: pores, stubble, lashes, nails, laces, zips, wear (msg 39)
- [ ] (people) Skin looks like skin, with no plastic or metallic shimmer, on people and the monster (msg 23)
- [ ] (people) Bandanas and face coverings are real cloth over the face, not paint (msg 39)
- [ ] (people) Worn items are fitted and detailed and never clip: the scarf doesn't read as an inappropriate shape, and the hockey mask has straps (msg 44; "the scarf still looks gross", later)
- [ ] (people) More clothing and outfit options (later)
- [ ] (people) Ghillie suit that blends you into the forest (later)
- [ ] (people) Thermal gear lowers your heat signature, and outfit trade-offs show in the stats panel (later; heatOf read by monster-play)
- [ ] (people) Monster heavily upgraded, sculpted and modelled well, scary and creepy (msg 2, 22)
- [ ] (people) Monster has moving hair and fur (msg 22)
- [ ] (people) Monster eyes glow red while its night or heat vision is on. Main glows orange (msg 22)
- [ ] (people) Monster is fleshy, monstrous and deranged, not bloody or broken (msg 23)
- [x] Everyone always has a head. First person hides it only from your own camera (msg 2) [12-human.js uHide]

## Movement, physics and injuries
- [x] Springy active ragdoll that curls toward a natural pose and is never limp (msg 2) [41-ragdoll.js, 42-body.js]
- [x] No instant ragdoll: you trip and stumble first (msg 2) [40-sim.js tripT/stum]
- [x] The monster can still trip or bumble (msg 2) [39-stats.js MONSTER_STATS.footing]
- [x] You can fall onto your back or your stomach (msg 20) [41-ragdoll.js]
- [x] Getting up is a dynamic struggle (msg 20) [42-body.js]
- [x] Daze, shake, blur and double vision scale with how hurt you are. Badly hurt can mean falling over (msg 20) [42-body.js e.dz, 85 post]
- [ ] (motion) Organic movement with momentum, never snappy and never snapping to things (msg 56)
- [ ] (motion) Stepping onto nothing causes a partial loss of balance and a recovery. Only big drops cause a real fall (msg 56)
- [ ] (motion) Deaths never jiggle ("twerking"). Bodies settle and lie still (later)
- [ ] (motion) Better feet, walking and interactions (later)
- [ ] (motion) Torch held up out of your face, with a quick control and a setting (later)
- [x] Tree climbing works and looks good (msg 2) [45-climb.js]. Crooked trunks are under Monster gameplay
- [x] Branches: only visible, reachable branches. Press E, walk to it, grab it, break it (msg 2) [23-branches.js, 44-branch.js]
- [x] First person is great for people (msg 2) [85-fx-camera-input.js, test-fp]
- [x] The monster's first person is usable (msg 2) [85-fx-camera-input.js, test-fp]
- [x] Health slowly returns, but only to a floor (about 40%), never to full (msg 15) [43-health.js REGEN_FLOOR=.4]
- [x] Blood trail behind a bleeding person: heavy for a severed limb, much less once bound (msg 23) [40-sim.js e.bt, tourniquet]
- [ ] NEW Localized visible damage: a head hit leaves a head bruise and wound, and cuts, bruises and torn cloth appear where you were hit (msg 23) → docs/work/polish.md
- [ ] NEW Blood is obvious, clean and realistic: wet on the wound and clothing, small drips, never pools for every hit. Capped ground decals exist on main [85 G.blood] (msg 23) → docs/work/polish.md

## Monster gameplay
- [x] Every stat maxed: unlimited stamina, unlimited night and heat vision (msg 2) [39-stats.js MONSTER_STATS]
- [x] The monster keeps its HUD (map, vision state) to help it hunt (msg 18) [86-hud-touch.js #map/#mst]
- [ ] (monster-play) Climbs along the real trunk of crooked trees, never straight up through the air (msg 54)
- [ ] (monster-play) An always-visible aim dot shows where a shot, throw or hit will land (msg 54)
- [ ] (monster-play) Much better monster accuracy, enough to snap two hunters in a row (msg 54)
- [ ] (monster-play) Heat vision shows living people and fire as glowing heat, not everything red (msg 54)
- [ ] (monster-play) The monster can only throw items or bash with them, even a shotgun or a rock (msg 54)
- [ ] (monster-play) Blood on the ground glows in the monster's vision so it can track the wounded (msg 23)
- [ ] (monster-play, maps) Physical objects block your heat from its vision (msg 55)
- [ ] (ai) The monster never gets stuck staring at a dead body (msg 51)

## AI teammates and asking for items
- [x] Teammates cooperate: when safe they hold still so you can light your torch from theirs (msg 11) [52-ask.js, 50-ai.js]
- [x] Teammates don't keep moving around or make things hard (msg 11) [50-ai.js]
- [x] Walk up to someone, see what they carry, and get a "Hold E to ask" prompt (msg 11) [52-ask.js]
- [x] The other person sees the request and may give it or refuse, never forced (msg 11) [52-ask.js]
- [ ] (ai) Teammates do their own thing instead of following you (msg 52)
- [ ] (ai) A "Follow me" / "Go on your own" command on every input (msg 52)

## World and maps
- [x] A huge world: run a long way before meeting anything (msg 2) [20-world.js WORLD_R=1150]
- [x] Cliffs, trees, barns, cars, small campfires, lampposts and benches (msg 2) [21-layout.js, 22-props.js]
- [x] The world ends in a cliff, jumping off kills you, and nothing blocks the horizon (msg 2) [20-world.js worldEdgeKill]
- [x] Same pieces rearranged every match (msg 2) [seeded 21-layout/22-props]
- [x] Bridges that work, some of them broken; fallen logs you can cross with a chance to slip; other natural ways over (msg 120) [22b-spans.js, 22c-natural-ways.js, 88-crossings.js, test-crossings.mjs]
- [x] Fewer trees and more dead trees, still dark and creepy (msg 2) [22-props.js]
- [x] A robust and beautiful world (msg 22) [round 1 world]
- [ ] (maps) Good variety across the map. Partly on main (msg 23)
- [ ] (maps, water) Paths, rivers, trees, and areas with houses and clearings. Main has paths, creeks and ponds (msg 55)
- [ ] (maps) Five map types: forest, forest with clearings, mostly tall-grass clearings, a mix, and Farmland (the fifth, which the owner didn't name) (msg 55)
- [ ] (maps) Every map type still has houses, broken-down cars, lamp posts, buildings and barns everywhere (msg 55)
- [ ] (maps) Tall grass: tall characters see over it, short ones are inside it (msg 55)
- [ ] (maps) A setting for object density, kept in Advanced options (msg 55)

## Water
- [ ] (water) Rivers. Main has only creeks and ponds (msg 23)
- [ ] (water) With your face underwater you start drowning after about a minute (msg 23)
- [ ] (water) Bodies sink to the bottom and don't float (msg 23)
- [ ] (water) Real or convincingly faked ripple physics (msg 44)
- [ ] (water) Waves on the water (msg 44)
- [ ] (water) Convincing water with no cheap pasted-on effects (msg 44)
- [ ] (water) A powerful river drags you along (msg 44)
- [ ] (water) You splash straight across shallow water (msg 44)
- [ ] (water) Pond and river banks never glitch or make people fall: the stream's top priority (msg 54)

## Lighting and sky
- [x] A great sky and moonlight (msg 2) [31-sky.js]
- [x] Fixed moon with baked static shadows and lighting (msg 2) [32-bake.js]
- [x] Moving things cast shadows that move with them (msg 2) [30-render.js shadow map]
- [x] Never impossibly dark: you can make out shapes without a light (msg 22) [85 setEnv, brightness calibration]. The darker nights below must keep this
- [ ] (darkness) Clouds sometimes cover the moon and the whole area goes really dark (msg 50)
- [ ] (darkness) Harder to see in general, with no view across the map (msg 50)
- [ ] (darkness) Mostly cloud-covered and dark, bright only sometimes (msg 51). ~~Overrides the brighter nights tuned after msg 22~~ (but never impossibly dark)
- [x] The sunset cutscene differs every match (msg 22) [92-cutscenes.js seeded]
- [x] A sunrise cutscene (msg 22) [92-cutscenes.js 'rise']
- [ ] NEW Hyper-realistic lighting and textures everywhere, judged on the highest settings (msg 2, later "highest quality") → docs/work/polish.md (final quality pass)

## Audio
- [ ] (audio) Amazing, legit, engulfing audio and good sounds (msg 2, 14)
- [ ] (audio) Less raspy and less obviously generated (msg 51)

## Menus and customization
- [x] The main menu shows the dark woods, with customization out of your face (msg 2) [91-menu-scene.js]
- [x] Monster eyes open in the dark now and then (msg 2) [91-menu-scene.js]
- [x] A dark shape moves back and forth (msg 2) [91-menu-scene.js]
- [x] Your person stands in the light holding the equipped item, with a lit torch (msg 2) [91-menu-scene.js]
- [x] A Customize button, plus one on hover or tap over the character, on PC and touch (msg 2) [#bCust, #bHot]
- [x] AAA-style glide into focus with depth of field (msg 2) [91-menu-scene.js, 95-dof.js]
- [x] Item swaps happen physically (msg 2) [91-menu-scene.js swap/wipe/ghost]
- [x] Stats panel beside the character (msg 2) [#spanel, 39-stats.js]
- [x] Kit and points show their live effect on speed, stamina and so on (msg 2) [39-stats.js heroStats]
- [x] Points are shown as added on top of a base, not the total (msg 2) [93-customize.js]
- [ ] (people) Male and female (msg 22)
- [x] Hats (msg 22) [10-characters.js]
- [ ] (people) Facial hair, none for women (msg 22). Beard is on main
- [x] Hair colour (msg 22) [10-characters.js hc]
- [ ] (people) Head shape (msg 22)
- [ ] (people, ui-phone) Lots of customization, organised like a AAA game (msg 22). Main has tabs
- [ ] (ui-phone) Changing height never sinks the character or makes it sit and pop back (msg 49)
- [x] The Customize page never moves while you drag or press anything (msg 105) [93-customize steadyText, scripts/test-cust-still.mjs]
- [x] The body gives or takes a feat point or two, shown at the sliders with the reason (msg 105) [39-stats bodyPts, 93 personBar]
- [x] Bigger people give off more heat, thinner and shorter ones less (msg 106) [39-stats BODY_K, 39b-gear heatOf]
- [x] A height range of two feet, tall and short both with real advantages and costs; small people hide in bushes and grass (msg 106) [53-sense, 39c-body-sim, scripts/test-body-sim.mjs]
- [x] A third thing, Wits: hearing, nerve, careful work against strength, stamina, toughness (msg 106) [39-stats, 50-ai, 88-hear-cue]
- [x] Random body, random person, and a guided way to build one (Quick build); no ready-made people (msg 143); very short AI people are rare (msg 106) [93d-quick-build, 10-characters randBody]
- [ ] (ui-phone) Reset and Randomize ask first or sit behind a More menu (msg 49)
- [ ] (ui-phone) Share Game on the home screen: native share, then copy, then popup, then "can't", stopping at the first that works (msg 48)
- [ ] (ui-phone) Menus, settings and pause organised so things are where you expect them, with How to play in pause (msg 2)
- [ ] (ui-phone) A professional layout everywhere (msg 49)

## Settings and controls
- [ ] (ui-phone) Settings is a real gear icon on the main menu (msg 49)
- [ ] (ui-phone) No settings button on the customize screen (msg 49)
- [ ] (ui-phone) Settings in the pause menu, not on the in-game screen (msg 49)
- [ ] (ui-phone) Graphics is its own settings tab (msg 55)
- [ ] (ui-phone, perf) Well-organised settings, with more tabs where they help (msg 55)
- [ ] (ui-phone) Feet and inches by default, with a Units setting for metric, used for every length shown (msg 49, 63). Merge fix in polish.md
- [ ] (ui-phone) The start-of-game "learn the controls" dialog is clickable, with no pointer lock under any dialog (msg 53)
- [x] No health bar (msg 17) [86-hud-touch.js]
- [x] Nothing on screen but touch controls on touch devices. The aim dot is the owner's later exception (msg 17) [86-hud-touch.js]
- [x] Prompts match the input device (msg 61) [padName, Tap/Click prompts]
- [x] Touch controls can be moved and resized (msg 2) [80-settings.js openEdit]
- [ ] NEW Pause with Esc **or P** without leaving full screen (Keyboard Lock API). Today Esc leaves full screen and P is unbound (msg 2) → docs/work/polish.md
- [x] Separate touch layouts for a phone held upright and held sideways (S.posU, S.pos), and no two buttons ever on each other (msgs 2, 103) [86c-touch-layout.js; scripts/test-touch-overlap.mjs]
- [x] Full remapping of clicks (mouse buttons) and the wheel as well as keys, two for every action (msg 2, 70) [81-binds.js]
- [x] The same remapping for controllers, per button and stick direction (msg 2, 70) [81-binds.js]
- [ ] NEW Very good defaults with Simple and Advanced control presets (msg 2) → docs/work/polish.md
- [ ] NEW Hold to run by default on **every** input. Bug: SET0.runT:true makes the gamepad tap-to-toggle by default (msg 17) → docs/work/polish.md
- [ ] NEW A working hold/tap toggle for run on every input (the visible toggle only reaches the gamepad), plus crouch and aim toggles in Settings (msg 17) → docs/work/polish.md

## Phone and performance
- [ ] (ui-phone) Everything sized for phones, especially sideways, with little scrolling (msg 48)
- [ ] (perf) Lower settings so phones don't heat up and the game runs well (msg 55)
- [ ] (ui-phone) Leaving the app mutes sound and pauses (msg 49)
- [x] The game never turns the screen: it is as you hold the phone, in menus and in play. Only with 'Turn my screen for me' (Settings, Display; off as it comes) it goes sideways or upright, whichever you picked there (msg 487) [81-screen-turn.js]
- [x] Every action has a key and a controller button from the start, in every ready-made layout (msg 488) [81-binds.js]
- [x] Places lie naturally: groups, gaps, lone ones; things belong to buildings, no clumps, no favourite places; legendary things anywhere, circled on the paper map (msgs 491, 492) [20c siteThin, 39c, 40b, 39q; test-natural]
- [x] A game's setup stays on each device as you left it; only 'Reset' puts the main or the advanced options back (msg 489) [94o-setup-reset.js]
- [x] After play, restores your own setup (upright, not full screen) (msg 59) [81-screen-turn.js notePre/restorePre]
- [x] Tries to go full screen in gameplay (msg 59) [80-settings.js S.full]

## Multiplayer and lobby
- [x] Play offers Create a game, Join with a code and Open games (msg 2) [#pChoose, 94-play-flow.js]
- [x] A code gives an immediate yes or no (msg 2) [94-play-flow.js #jn]
- [x] "Anyone can join" games are listed with no code needed (msg 2) [#sVis, #olist]
- [x] Length limits on every text field (msg 14) [71-filter.js limitText, maxlength, server]
- [ ] (join-anytime) Clean setup: map, fill with bots, players, monsters, who is the monster; everything else in an Advanced options popup (msg 55). ~~msg 2: "all the options" on the create screen~~
- [ ] (join-anytime) Choose or lock who is the monster. Main has Hunted/Either/Monster (msg 55)
- [ ] (join-anytime) Advanced options choose which items spawn (msg 55)
- [ ] (join-anytime) A game keeps one code for its whole life (msg 48)
- [ ] (join-anytime) Anyone can join mid-game with the code (msg 48)
- [ ] (join-anytime) Pause shows the game code with Share (msg 48)
- [ ] (join-anytime) Open games say so in pause and appear in the list mid-game too (msg 48)
- [ ] (join-anytime, friends) When a game ends everyone stays in your lobby and you can start another straight away (msg 55)
- [ ] (join-anytime) The browser and phone Back button works as expected on every screen (later)
- [ ] (join-anytime) Back during a game asks "Leave the game?" and warns if leaving closes the whole game (later)
- [ ] (join-anytime) A game stays open while any player remains (host migration) and closes when none are left (later)
- [ ] (join-anytime) At most 12 players in one game, with up to 2 monsters (later)
- [ ] (join-anytime) A site-wide player cap with a fair waiting line ("wait in line till someone leaves") (later)

## Friends and accounts
- [ ] (friends) Easy friending: Add friend on people you meet, codes and links (later)
- [ ] (friends) Optional notifications when friends are playing (msg 39)
- [ ] (friends) A notification when a friend invites you (msg 39)
- [ ] (friends) Parties stay with the host between games and end only when the host goes back to the main menu (later)
- [ ] (friends) Every device gets an account automatically, and it can be used on another device (later)

## Spectating and names
- [ ] (spectate) Other players' names show above their heads only up close, never mid-fight or while running (msg 61). ~~msg 14: name tag on the chest, "not above their head"~~. The chest tag on stream/characters2 may stay as a detail; spectate decides
- [x] Family-friendly mode is on by default and hides slurs and hate terms (msg 14) [71-filter.js cleanText]
- [x] Typing is never blocked; viewers see offending words as dashes (msg 14) [71-filter.js]
- [x] The filter catches words inside other text and through tricks (msg 14) [71-filter.js, test-filter]
- [ ] (spectate) On touch, semi-transparent left and right edge zones switch between people (msg 61)
- [ ] (spectate) Orbit around the watched person in 3D (msg 61)
- [ ] (spectate) Keyboard and mouse can go to the next and previous person with a button or click. Main only has "next" (msg 61)

## Strategies and balance
- [ ] (strategies) Several real ways to beat the monster, with different matches favouring different strategies (msg 61)
- [ ] NEW Superb gameplay overall, checked by a full play test (msg 14, 39) → docs/work/polish.md (final play test)

## Achievements
- [ ] (achievements) An Achievements button on the main screen (msg 56)
- [ ] (achievements) An unlock notification (msg 56)
- [ ] (achievements) An Achievements button in the pause screen (msg 56)
- [ ] (achievements) Achievements for dying in many unique ways (msg 56)
- [ ] (achievements) Achievements for almost everything, including reaching the end of the world (msg 56)
- [ ] (achievements) Achievements come second to core gameplay and movement (msg 56; PROGRESS.md weights)

## App, PWA, updates and brand
- [x] Cache the game, but check for the newest version every time it opens (msg 43) [99-update.js, src/sw.js]
- [x] "Game is updating" with a time bar, or "the game is down, it is updating" (msg 43) [99-update.js]
- [x] Icon and site updates reach the owner's device (msg 46) [commit b192a57]
- [x] A fitting app icon with GW (msg 40) [scripts/make-icons.mjs]
- [x] Icon letters in the title colours with a nice outline (msg 41) [scripts/make-icons.mjs]
- [ ] (ui-phone) The in-game title matches the icon: the same two colours plus the dark outline. Main has no outline; ui-phone adds -webkit-text-stroke (msg 42)
- [x] The app is named Grimwood.Party, with only the G and P capitalised (msg 57) [manifest, head.html]. ~~msg 47: "GrimWood.Party"~~
- [x] Organised repo, with assets stored in GitHub (msg 1) [src/, assets/, docs/]

## Server
- [x] grimwood.party domain (Cloudflare) and a working server (msg 12, 24) [deploy/Caddyfile, docs/SERVER_SETUP.md]
- The site-wide and per-game player caps are enforced by the server (GW_MAX_PLAYERS, measured with a load test). They are listed under Multiplayer and lobby.

## Process and quality bar
- [ ] NEW The highest quality everywhere ("highest textures, highest game physics, everything ... a beautiful piece of work"), laid out nicely (msg 2, 15, 39, later) → docs/work/polish.md (final quality pass)
- [ ] NEW Focus on details, review the whole game, test-play it and hand over the finished product (msg 39) → docs/work/polish.md
- [ ] (coordinator) Implement every request; this checklist is the record (msg 58, 63)
- [x] Commit as you go (msg 16) [git history]
- [ ] (coordinator) Give an estimate of how long it will take, and progress updates in percent (every 10%) (msg 18, 56, later) [docs/work/PROGRESS.md]
- [ ] (coordinator) Send a notification when everything is finished, merged and live on grimwood.party (msg 13, 16, 56)
