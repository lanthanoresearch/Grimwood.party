# Stream: names (tags people wear, names above heads as a choice, prompts under the name)

## Owner's words (message 122, verbatim; also in docs/OWNER_REQUESTS.md)
"Make sure that people's names just appear above their head, whether you're looking at them directly or not. By default, there should be a setting to have it where it only pops up over their head when you look at them, or not at all. Another option is to add a tag, and this should just be a default. Everybody should get a little name tag on their vest or on their clothing or whatever. So if you look at their chest, you can see the tag. And a necklace around their neck, so you can pick up a corpse body or whatever and see a tag. That's the way it should work. Names should be off by default. As for prompts to like make them follow you or whatever, there should be a pop-up underneath the name with whatever information, like hold X to have them follow you or whatever you need."

**Message 224 changes the default**: "The only HUD elements that there should be for the player is stuff like a player's name whenever they're close, but that
should also be fixed to where it's not all on one line." So a name shows by itself over somebody close (9 m), and the setting is When close (default) / When
you look / Always / Off. Where the text below says "Off is the default", this counts instead.

This replaces what docs/work/spectate.md and characters2.md say about names (messages 14 and 61). How it was read: the message says both "By default" and
"Names should be off by default"; the last word counts. So the name floating above a head is OFF by default, and the tags people wear are the normal way.

## 1. Tags everyone wears (always there, nothing to turn on)
- **On the chest**: a small sewn or pinned name tag on the vest, jacket, shirt or whatever is outermost, on the side the pack strap and pouches leave free.
  Real letters, woven or stamped, with the cloth's folds, lit by the scene, dirt and blood over it. Sized like a real one (about 9 x 3 cm): readable at
  2-3 m by light, not from across a clearing. It bends and moves with the garment, never floats, never pokes through, right for every garment, build and height.
- **A necklace**: a chain with a small metal tag round the neck, under the chin, that hangs and swings, lies on the chest when they lie down, and glints in a beam.
  The name is stamped in it. It stays with the body when the chest is torn or the vest is ripped off (docs/work/worn-gear.md).
- **On the dead**: look at a body close by, or pick it up, and the tag turns to you and can be read. That is how you learn who it was. No name before you do.
- Names go through cleanText; long ones shrink, then are cut with a dot; every script the name field allows is drawn. AI people wear theirs too. The monsters wear none.
- One small texture atlas for all names in the game, filled when people join, kept through context loss; no draw call per person.

## 2. Names above heads (Settings: "Names above heads": Off / When you look / Always)
- **Off** is the default. **When you look**: fades in over the person you look at, within 12 m, and out again. **Always**: over everyone within 40 m, looked at or not.
- Only the living and only people you can really see: not through walls, trunks, thick brush, in the pitch dark or in fog. It never gives away someone hiding.
  Hunters only: the monster never sees names, and never has one. Off in Realistic (docs/work/immersion.md).
- Small, plain, steady, just above the head at any height or stance, shrinking with distance to a floor size that can still be read, never overlapping each other
  or the edge of the screen. Friends have their small mark.
- Family-friendly names as everywhere else. The setting is saved with the account.

## 3. What you can do with a person, at the person
- The prompt about someone (follow me, go on your own, ask for the flashlight, help up, bandage, pick up, search) shows at them, right under where the name
  is or would be, not at the bottom of the screen: the key's symbol, then two or three words: "Hold E  Follow me". With names off, the prompt stands there alone.
- One prompt, or two if tap and hold do different things (as today: tap commands, hold asks for a thing). The ring round the key fills while you hold.
- Right for every device: the player's own key, the controller's button, "Hold" and the lit button on touch. Belongs to the class "Pick up" (immersion.md):
  on by default, one switch turns it off.
- What they answer is spoken and shown by their body, not by a line on the screen.

## Message 248: bigger, and always to be found
- The name patch on the chest is 15.6 x 6.2 cm, black on pale canvas, long names on two lines: read at 2.5 to 3 m, on a phone too (14t-tags.js).
- The tag of anybody dead can be looked at however they lie (nearest part of the body, up to 2.4 m off or up); never of somebody alive.
- Who lost the head, was torn in two or had the trunk beaten to a pulp: the chain broke, the steel tag lies 0.8 to 2.4 m off, on the ground, glints in a
  light and is looked at the same way (52w-lost-tag.js: e.tagAt, picked by the host, sent with the person's state). If there is no good place it stays on the body.

## Proof
- Look at tags at 1, 2.5 and 5 m, front, side, crouched, lying, dead, carried, in torchlight and moonlight, on every garment and build; 3 long and 3 non-Latin names.
- Node and page tests: the three settings with walls, brush, darkness, hiding, a dead body, 16 people; nothing for the monster; the prompt under the name for each
  action on keyboard, controller and touch at 844x390 and 390x844.

## Message 168: sooner, and what matters most
"give every player by default a tag, pretty much name tags. And if somebody finds their corpse, they can inspect tags and it shows them who died."
- Goes next in line when a place is free. First part to go live alone: the tag on the chest, the necklace, and **Look at the tag** on a dead person (hold Use close by: the hand lifts the tag into the light, large and readable, with
  the name; the others learn it only when somebody has looked or says it). Nobody is told who died before that: no line, no list, no mark on the map while the night goes on (check every place that says it today: the kill line, the player list, chat, the voice list).
- The finder can press once to tell the others by voice or message ("I found Sam"). AI people do the same when they find somebody.
