# Grimwood Party

A night-time monster party game in a huge dark forest. One of you is the thing in the trees.
It runs in the browser on WebGL 2 with a hand-written engine. It can be installed as an app.

## Layout

| Path | What |
|---|---|
| `index.html` | The built game: one file, generated from `src/`. **Do not edit it directly.** |
| `src/html/` | Page head and the menu/HUD markup |
| `src/css/` | Styles (`fonts.css` holds the embedded font) |
| `src/js/` | Game code, joined in file-name order into one script. `00-core` math, `01-gl-textures`, `02-meshes` props, `10-characters` models and rig, `20-world` terrain/world gen, `30-render` shaders/renderer, `40-sim` gameplay, `50-ai`, `60-audio`, `70-net`, `80-settings`, `85-fx-camera-input`, `86-hud-touch`, `90-menu-ui`, `99-boot` |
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
node scripts/test-social.mjs    # server tests for accounts, friends, presence, invites and push (against a mock push service)
node scripts/test-friends.mjs   # several browsers: friend requests, presence, Join and Invite, parties, another device, push in the service worker
node scripts/test-profiles.mjs  # server tests for Find players, profiles, privacy, decline and block, play totals, saving
node scripts/test-profiles-ui.mjs # several browsers: find by name and code, profiles (optional details hidden until turned on), block, join mid-game off
node scripts/shots-profiles.mjs # screenshots: Friends, Find players, profiles and the lobby on a desktop, a phone sideways and upright
node scripts/shots-ai-profiles.mjs # offline: AI people's profiles (pause > Friends, the results, gone after the game), Escape while renaming, arrow keys turn the portrait
node scripts/test-chat-server.mjs # server tests for game chat (adults only, nothing stored, personal details refused, the dead's chat kept among the dead), voice signalling, TURN credentials, friend messages, reports and bans
node scripts/test-voice-mask.mjs  # the voice mask (Default male / Default female) on a synthetic voice, in Node
node scripts/test-chat-voice.mjs  # three browsers with a fake microphone: game chat, minors, voice by distance and through walls, masking, the dead, friend messages
node scripts/shots-chat-phone.mjs # screenshots: the age question, the chat panel and the mic on a phone
node scripts/shots-chat-night.mjs # a night (desktop, phone sideways and upright): chat lines, the mic button, voice through leaving and coming back, the pause screen, a failed voice connection, a minor's People tab
node scripts/load-test.mjs      # how many players one CPU core can relay (CPU, memory, event-loop delay, bandwidth)
node scripts/shots-setup.mjs    # screenshots: game setup, Advanced options, the line, leave questions, results buttons
node scripts/shots-menu.mjs     # screenshots: main menu, customize, play flow (add w=390 h=844 touch for a phone)
node scripts/shots-cutscenes.mjs # screenshots: seeded sunsets, the sunrise, results
node scripts/test-aim-stop.mjs  # aiming ends when it should and never by firing or throwing, on every input, lost inputs included; jobs on controls of their own (Node)
node scripts/test-controls.mjs  # real keys, mouse, controller and touch: rebinding, a control's jobs, the touch layout editor (only=kb,pad,touch)
node scripts/shots-controls.mjs # screenshots: the controls lists and the touch editor at five screen sizes (only=390x844)
node scripts/test-weapons.mjs   # every weapon in Node (no browser): melee in every direction, guns, reloads, ammo, first-person limits, friendly fire, bare hands, fighting from the ground, live stats, the newer weapons and tools thrown with the secondary button (only=arsenal)
QA_CANVAS=1 node scripts/shots-weapons.mjs      # screenshots: every weapon held, swung and fired (third and first person), punches, fighting from the ground
QA_CANVAS=1 node scripts/shots-first-person.mjs # screenshots: first person in every body state (role=m for the monster)
cd server && npm install && node server.js   # local server on http://127.0.0.1:8080
```

Server setup: [docs/SERVER_SETUP.md](docs/SERVER_SETUP.md).
