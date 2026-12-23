# Stream: achievements (secondary to core gameplay)

## Owner's words (verbatim)
"have an achievements section. So like on the main screen you have achievements, and it maybe gives you a notification for when
you achieve something. And you can see your achievements when you pause. Like there's a pause and then there's an achievement
button that lets you see your achievements. And there's achievements for dying in all of these different unique ways. And there's
achievements for this and that and pretty much everything under the sun ... Like achievements for getting to the end of the world,
achievements for everything. But these are secondary to the gameplay, the core mechanics, everything, the way things move."

## Work
- An achievements system: a data table (id, name, description, icon, hidden?, category, progress target), event hooks from the
  sim (host-authoritative events delivered to each player), local persistence now and account sync when accounts exist
  (friends.md: typeof guards), progress tracking for counted ones.
- A lot of achievements (aim for 80-150), across categories: Deaths (every unique way to die: snapped by the monster, fell off the
  rim at the end of the world, drowned, bled out, shot by a teammate, crushed/fell from a tree, died in your own campfire's light,
  died within seconds of dawn, ...), Survival (survive a night, survive alone, survive without a light, hide in tall grass while it
  passes, ...), Monster (kills, double kills in quick succession, kill without being seen, climb N trees, throw a shotgun at
  someone, ...), Exploration (reach the end of the world, visit every map type, cross a river at a rapid, find every kind of
  building, ...), Teamwork (light a friend's torch, give items, help someone up, ...), Social (play with friends, invite, join
  mid-night, ...), Customization (ghillie suit, ...), Secret ones. Each with a crisp, tasteful icon (inline SVG or a generated
  sprite) in the game's style.
- UI: an Achievements button on the main menu and in the pause screen opening an Achievements screen (categories, progress,
  locked/unlocked, hidden ones shown as ???, percentage complete), sized for phones (follow the ui-phone rules: no scrolling
  beyond a compact list). An unlock notification: a small, elegant toast with icon and name (sound cue), queued, never covering
  important gameplay, respecting the no-HUD rule (brief, then gone).
- Tests: unit tests for the rules; scripted scenarios triggering a sample of achievements; screenshots of the screen and the toast
  at phone landscape and desktop.

## Added by the requirements audit
- Distances in achievement names, descriptions and progress ("walk 10 miles", "fall 30 ft") go through fmtLen/fmtDist from
  ui-phone's 97-units.js. Imperial is the default, with metric by setting (owner, msg 63: "make sure things are in the imperial
  system by default with this setting to go to metric"). Define the thresholds in metres and only format them for display.
- Names in toasts ("Mara lit your torch") go through cleanText (family-friendly mode).
- The Deaths category feeds on the cause main already records (killH(e,'bled'...), h.lastHow). Extend the causes for drowning,
  falling off the rim and teammate fire as the water and strategies work lands.
- The pause screen (ui-phone layout) must make room for the Achievements button next to Resume / Settings / How to play /
  Leave and the game code, and still fit a 640x360 landscape phone.

## Added later (owner message 79, verbatim)
"And achievements don't have a dedicated page on the main menu."
- The main menu gets its own Achievements button opening a dedicated Achievements page (categories, progress, locked and
  unlocked, hidden ones as ???, percentage complete), on every screen size and input; the pause screen links to the same page;
  profiles show the same achievements (95b-profiles.js already reads them through typeof guards).

## Status
153 achievements (96a-ach-data.js), rules in 96b-ach.js, page and toast in 96c-ach-page.js. Owner msg 93 added the ones for
what lands the monster's last blow (shotgun, revolver, axe, stick, bare hands) and helping bring down a Ridiculous monster.
Teamwork and Social now cover lighting your torch from a teammate's (and letting them light theirs from yours) and playing
a night with a friend. Not yet covered, waiting for the streams that build them: helping someone up (no such action yet),
the new game modes and the second monster (modes.md, monsters.md): add their achievements when those land (the release-gate
test allows up to 250).
Toast: unlocks that come together are gathered into one card (named for the biggest, "+N" on the medallion), never during
the sunrise (they wait for the results), placed below friend notification cards and the context prompt, and not shown at
all while the Achievements page is open. Settings, Notifications tab, under Achievements:
"Pop-ups" (Right away / After the night / Off) and "Bell".
Tests: scripts/test-ach-node.mjs (Node, in the release gate), scripts/test-ach.mjs and scripts/shots-ach.mjs (browser; the
toast rules, grouping, invites, the setting and the page layout are checked there).

## Added later by the owner (message 96; verbatim in docs/OWNER_REQUESTS.md)

> Also make a filter for your completed achievements in your achievements page.

A filter on the Achievements page: **All / Done / Not yet** (a three-way segmented control in the page header, beside the totals),
working together with the categories (e.g. Done + Combat). The category counts stay "done/total"; an empty result says so plainly
("Nothing done here yet" / "All done here"). It is remembered between visits, reachable with keyboard, controller (the D-pad stays
inside the page) and touch, and fits a 360 px tall sideways phone and an upright phone.
