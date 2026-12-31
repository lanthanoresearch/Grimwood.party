# Grimwood Party

A night-time monster party game in a huge dark forest. One of you is the thing in the trees.
It runs in the browser on WebGL 2 with a hand-written engine. It can be installed as an app.

## Layout

| Path | What |
|---|---|
| `index.html` | The built game: one file, generated from `src/`. **Do not edit it directly.** |
| `src/html/` | Page head and the menu/HUD markup |
| `src/css/` | Styles (`fonts.css` holds the embedded font) |
| `src/js/` | Game code, joined in file-name order into one script. `00-core` math, `01-gl-textures`, `02-meshes` props, `10-characters` models and rig, `20-world` terrain/world gen, `22b-spans` bridges, `22c-natural-ways` logs, dams, jams and ropes, `21b-gullies` dry ditches, `88-crossings` (with `88b`–`88d`) what happens on them, `30-render` shaders/renderer, `40-sim` gameplay, `50-ai`, `60-audio`, `70-net`, `80-settings`, `85-fx-camera-input`, `86-hud-touch`, `90-menu-ui`, `99-boot` |
| `assets/` | Files loaded at runtime (models, textures, sounds) |
| `server/` | Node server: serves the game, relays multiplayer, keeps the open-games list, accounts and friends; `chat.js` game chat, friend messages (end to end encrypted), voice signalling, reports; `reports.mjs` reads reports and bans from chat and voice |
| `deploy/` | Caddy, systemd and update scripts for the server; `TURN.md` the voice relay (coturn, set up by install.sh) |
| `docs/` | Setup guides and design notes |
| `scripts/` | `build.mjs` builds `index.html`; `smoke.mjs` boots the game headlessly and plays a little |

## Working on it

```bash
node scripts/build.mjs          # rebuild index.html after editing src/
node scripts/smoke.mjs          # headless check: menu, a night as a hunter and as the monster
node scripts/test-filter.mjs    # unit tests for the family-friendly name filter (src/js/71-filter.js)
node scripts/test-join.mjs      # starts the server and plays games in several browsers: one code for life, joining mid-night, open games, host hand-over
node scripts/test-back.mjs      # the Back button everywhere, desktop and an Android phone, and the "Leave the game?" question
node scripts/test-server.mjs    # server unit tests: the site-wide cap and its line, hosts handing over, games closing
node scripts/test-wildlife.mjs  # wild animals over whole nights: on open ground, never reached, two machines and a late joiner agree
node scripts/test-wildlife-small.mjs  # owl, bird bursts, bats, fish, frogs; a late joiner and a change of host see the same
node scripts/test-wildlife-senses.mjs  # animals as heat, life and noise: rings on the monster's map, the AI goes to look and lets go, stones and hands scare them
node scripts/test-wildlife-play.mjs out  # real frames in a browser (smoke.mjs only boots: its frames never run), both roles, any error fails
node scripts/shots-wildlife.mjs out only=day,walk,bolt,night,heat,small   # looks at them in the game; scripts/wildlife/view.mjs draws gaits without a browser
node scripts/wildlife/bake.mjs  # bakes assets/models/wild.bin from the skeletons in src/js/34b-wildlife-rig.js
python3 -I scripts/audio/bake.py <recordings>  # cuts and levels assets/audio/*.mp3 (how the sound works: docs/work/audio.md)
node scripts/test-social.mjs    # server tests for accounts, friends, presence, invites and push (against a mock push service)
node scripts/test-friends.mjs   # several browsers: friend requests, presence, Join and Invite, parties, another device, push in the service worker
node scripts/test-profiles.mjs  # server tests for Find players, profiles, privacy, decline and block, play totals, saving
node scripts/test-profiles-ui.mjs # several browsers: find by name and code, profiles (optional details hidden until turned on), block, join mid-game off
node scripts/shots-profiles.mjs # screenshots: Friends, Find players, profiles and the lobby on a desktop, a phone sideways and upright
node scripts/shots-ai-profiles.mjs # offline: AI people's profiles (pause > Friends, the results, gone after the game), Escape while renaming, arrow keys turn the portrait
node scripts/test-leave-node.mjs # disconnecting (the person freezes) and leaving (they drop dead, no blood, no kill) in every state, how the night ends, coming back, in Node
node scripts/test-leave-live.mjs # the same with the server and three browsers: a locked phone, a frozen page, a closed tab, a reload, Leave, joining again, the host leaving
node scripts/shots-leave.mjs # screenshots: the collapse of someone who leaves, frame by frame, and people frozen standing, crouched, lying and swimming
node scripts/test-chat-server.mjs # server tests for game chat (adults only, nothing stored, personal details refused, the dead's chat kept among the dead), voice signalling, TURN credentials, friend messages, reports and bans
node scripts/test-voice-mask.mjs  # the voice mask (Default male / Default female) on a synthetic voice, in Node
node scripts/test-voice-link.mjs  # every way a voice connection can fail (none possible, lost messages, dead, silent, cut off, hidden), in Node on a clock of its own: heard all the same
node scripts/test-voice-relay.mjs # the sums of voices through the server: coding, sample rates, the jitter buffer
node scripts/test-voice-slow.mjs  # voices through the server and a listener whose line can hardly carry the game: the game stays in time, one voice at a time is left out
node scripts/test-voice-fallback.mjs # the same in real pages with every direct connection blocked, no microphone, a stopped audio clock, a button that goes away while held, rubbish sent as a voice (server, lost, mic, hold, bad)
node scripts/test-voice-latency.mjs # how long after you speak the others hear it, per mode and voice setting (RT=1 as root on a busy machine)
node scripts/test-voice-idle.mjs  # voice when nobody talks: the microphone is on only while you hold, tap or have an open mic, silent connections cost next to nothing, three adults hear each other
node scripts/test-voice-echo.mjs # voices from the speakers stay out of the microphone, and the echo-cancel loop runs only while needed (needs a PulseAudio null sink, see its top)
node scripts/test-chat-voice.mjs  # three browsers with a fake microphone: game chat, minors, voice by distance and through walls, masking, the dead, friend messages
node scripts/test-young.mjs       # under 18 on the server: what does not open it, a parent's code, wrong tries, no chat, voice or messages either way
node scripts/test-young-page.mjs  # under 18 on the page: the first question on phone and desktop, locked, no word about chat anywhere, a parent's code, the reset (pictures in .shots-young)
node scripts/test-less-gore.mjs   # less blood and gore: the same moments drawn both ways, side by side (.shots-gp/less)
node scripts/shots-chat-phone.mjs # screenshots: the chat panel and the mic on a phone
node scripts/shots-chat-night.mjs # a night (desktop, phone sideways and upright): chat lines, the mic button, voice through leaving and coming back, the pause screen, a failed voice connection
node scripts/test-any-input.mjs   # every screen walked with a controller and the arrow keys at three sizes, then a whole night with only keys and with only a controller (parts=pc,side,up,keys,pad only=lobby shots)
node scripts/shots-phone-hand.mjs # the phone in your hand in a night (desktop, TV, phone sideways and upright): typing, bubbles, walking with it up, its motion, a line coming in, the controller's keyboard on its keys, the monster without one
node scripts/shots-mon-who.mjs  # who plays the monster: the lobby line, the sunset card, a late joiner, the pause screen, the results
node scripts/load-test.mjs      # how many players one CPU core can relay (CPU, memory, event-loop delay, bandwidth)
node scripts/shots-setup.mjs    # screenshots: game setup, Advanced options, the line, leave questions, results buttons
node scripts/shots-setup-tiles.mjs out sizes=844x390,390x844 who=alone,friends,guest modes=classic,obj adv=1 # screenshots: the game setup with its tiles, any size, mode and side; mon=0-3 how many monsters, people=5 with friends, full=1 scrolls on
node scripts/test-side-setup.mjs # setting up a game on eleven screen sizes: every choice in reach, readable and big enough to tap, no steppers, arrow keys and a pad, each mode its own choice
node scripts/shots-menu.mjs     # screenshots: main menu, customize, play flow (add w=390 h=844 touch for a phone)
node scripts/shots-cutscenes.mjs # screenshots: seeded sunsets, the sunrise, results
node scripts/test-gear.mjs       # Node: clothing vs the monster's eyes and heat sight, speed, empty guns and ammunition, first-aid kits, rest, belt and back (AI hunters too), heat decoys
node scripts/shots-gear.mjs      # screenshots: every outer layer and the scarf from several sides, the things to find, belt and back (only=items poses=ground,belt)
node scripts/shots-dark.mjs      # screenshots + measured luminance: clear moon, cloud edge, overcast, a cloud crossing the moon, the opening
node scripts/shots-monster-sight.mjs # the creature's red night and heat sight, glare, goggle beams, its eyes at 2-60 m
node scripts/measure-dark.mjs    # how far a person can be made out per light (looks=1: skin tone and clothes; dark=0..3)
node scripts/test-darkness.mjs   # no browser: the night's clouds, the darkness setting, AI sight in that light, torches lit, night sight on
node scripts/test-weather.mjs    # no browser: 200 nights of weather from their seeds, calm spells, roofs keep dry, hearing/sight/heat/torches follow it
node scripts/test-seasons.mjs    # no browser: the season switch, each season's weathers, the same woods in both, tracks, pond ice, the cold
node scripts/test-warmth.mjs     # no browser: how long people last in the winter cold by clothes, body and points, and that the screen says the same
node scripts/test-winter-nights.mjs   # no browser: whole AI nights in summer and winter side by side, is winter as fair
node scripts/shots-seasons.mjs   # pictures of the same places in both seasons: SEA=1,0 (winter, summer), Q=low|med|high, W, H; views as a filter
node scripts/shots-weather.mjs   # pictures of rain, storm, fog, wind and calm in the woods, indoors, on a roof, at a lake and in the creature's sight
node scripts/test-shaders-node.mjs # no browser: the big shaders compile (needs glslangValidator)
node scripts/test-show-stats.mjs # Node: plays every option of the character screen and fails when one changes the woods and no stat shows it
node scripts/shots-show-stats.mjs # screenshots: your stats on every tab at six sizes; fails when a stat is cut off or out of sight
node scripts/test-stats-feel.mjs # the character screen as a new player on a phone: a finger on a slider moves the stats, nothing covers them, marks fade as they are
node scripts/shots-gear-ui.mjs   # screenshots on a phone: clothing cards, the Kit tab, Advanced options' things to find by category
cd server && npm install && node server.js   # local server on http://127.0.0.1:8080
```

Server setup: [docs/SERVER_SETUP.md](docs/SERVER_SETUP.md).
