# Work specs

Detailed specs for the work streams, written from the owner's requests. docs/DESIGN.md is the master requirement list;
these files say who builds what. Streams commit on branches named stream/<name> and are merged into the main branch.

## Releasing (owner messages 76, 77, 80)
The site updates in small chunks over time, and every update must leave the game working, playable and fun.
1. Merge only work that its reviewer judged safe into `stream/ship` (what is live plus the next chunk).
2. `scripts/release-gate.sh` must print GATE PASSED (build with the duplicate-name guard, server/social/profiles/water
   tests, smoke for both roles, resume/back/share/dialogs; AI stuck counts must not be worse than live).
3. Add the release's player-facing summary at the top of `src/js/96d-news.js` (What's new: a new id, the date, a short
   title and a few one-line points in the game's plain voice; no developer notes, file or test names, or hashes).
   `node scripts/shots-news.mjs` checks the words.
4. Commit the generated files (`node scripts/build.mjs`), push `stream/ship` to `claude/peaceful-pasteur-k1ygtj`.
5. `node scripts/live-check.mjs <build>` must print LIVE CHECK PASSED; if not, push the previous good commit back at once.
Anything that fails stays out of the release until it is fixed; the rest still ships.
