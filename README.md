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
| `server/` | Node server: serves the game, relays multiplayer, keeps the open-games list and accounts |
| `deploy/` | Caddy, systemd and update scripts for the server |
| `docs/` | Setup guides and design notes |
| `scripts/` | `build.mjs` builds `index.html`; `smoke.mjs` boots the game headlessly and plays a little |

## Working on it

```bash
node scripts/build.mjs          # rebuild index.html after editing src/
node scripts/smoke.mjs          # headless check: menu, a night as a hunter and as the monster
cd server && npm install && node server.js   # local server on http://127.0.0.1:8080
```

Server setup: [docs/SERVER_SETUP.md](docs/SERVER_SETUP.md).
