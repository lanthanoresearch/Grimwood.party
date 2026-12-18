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
