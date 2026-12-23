# Dev controls (owner message 136)

An account signs in to the dev controls with a secret code and can change practically every number in the game. Everybody
sees that the dev is changing things.

**When:** built after gear-rules, mode-rules and clear-screen are in (they still add and move the numbers this edits).

## The secret code (server only, never in the repository or the page)
- The owner sets it on the server: `bash /opt/grimwood/deploy/dev-code.sh` in the Vultr console as root. It asks for the code
  twice without showing it (at least 12 characters, or Enter for a strong made-up one, shown once), stores only a salted scrypt
  hash in `server/data/dev.json` (owner grimwood, mode 600; updates leave server/data alone) and takes effect without a restart.
  Running it again changes the code and signs every dev out; `--off` switches dev controls off. Never logged, never an
  argument on the command line (shell history).
- No dev.json: dev controls do not exist; the server answers as it would to any unknown message.
- Signing in: account menu, a quiet "Dev controls" row in Settings, type the code. The server checks it (scrypt, timingSafeEqual,
  over the site's TLS connection only), ties it to that ACCOUNT and that device for 30 days with its own random token (stored
  hashed). A stolen friend code or account id is not enough. "Sign out everywhere" is there.
- Wrong codes: 5 tries, then a growing wait, per account and per address, and a cap for the whole site. Same answer and same
  time for every kind of failure.
- Every dev message is checked on the server each time. The page hiding a button is never the protection.
- Say it plainly to the owner: a game that runs in a player's browser can always be changed by that player on their own
  screen; the code protects what the SERVER publishes to everybody.

## What can be changed
One registry of numbers (new file, for example 39z-tune.js): id, group, plain name, unit, default, smallest, largest, step.
Game code reads the live value; the default stays where it is today, so without changes nothing differs (a test proves it).
Groups: 
- People: what height, build, wits and each feat give and cost, points to spend, speed, stamina, health, strength, sight,
  hearing, footing, noise, heat, carrying; women and men.
- Monster: speed walking and running, life, strength, senses, heat vision, roar, healing, for each difficulty and by number of
  hunters.
- AI people and AI monsters: skill for each difficulty.
- Gear, clothes, weapons, medical: what each piece does, damage, rounds, rate, accuracy, weight, protection, set-up times,
  battery, burn time.
- How much there is: supplies, weapons, power items, buildings, fires, animals, how rare each is.
- Modes and nights: lengths, objectives, places, players, darkness, weather odds and strength, water, cold.
- Wounds, falls, drowning, noise ranges, voice and chat distance.
Limits keep every value where the game still runs: no value may freeze, crash or empty a night. Not editable: anything about
privacy, chat safety, accounts, limits that protect the server.

## How it works for the dev
- A searchable page with groups; each row: name, slider and number, the default, a reset. Changed rows are marked and there is
  a "Changed" filter. Fits phone and desktop like the rest of the menus.
- Two steps: **Try it** (only the dev's own game, at once, also in the middle of a night) and **Publish to everyone**
  (asks once, lists what changes from what to what).
- Undo, reset everything, named sets to save and load, and a history (when, who, what) with "go back to this".
- Later releases keep published values by id; an id that is gone is ignored, a value outside new limits is pulled in.

## What players see
- A clear line when values change in their game: "The dev is changing things", with what changed when it is one or two things.
  In a night it is a short line in the free place for lines (clear-screen.md), never over a button.
- While published values differ from the defaults, the lobby and Open games show a small "Dev changes" mark that opens the list.
- Everyone in one night plays by the same numbers: the host's setup carries the changed values and late joiners get them.
  Published changes reach nights that are under way at once, all pages in the same tick.
- Nights with try-out values do not count for achievements, records and stats; published values do count.

## Tests
Without a code: nothing answers. Wrong codes slow down. Another account, a copied token on another account, an old token after
a change of code: refused. Limits hold on the server for made-up messages. Host, guest and late joiner have equal numbers.
Every registry value at both limits: a Node night of 60 s runs without error. No changes = same results as before.
