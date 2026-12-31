# Menus, pages and pop-ups

Owner messages 336 (this work), 49, 88, 112, 121, 142, 217, 219. Words of 336: "polished good ui interface, good interaction, ux ... Not touching gameplay yet, just the menus and pages ... Make sure it highlights the tab your in, make sure all pages and popups are consistent. And make sure they're nice and easy ... good, clean consistent, and professional, like a AAA game."

## The rules (src/css/ui-pages.css has the last word)

1. **A page** (`section.scr > .card`): one frame, 1080 x 740 at most, in the middle; on a phone the whole screen. Never floating words over the woods.
2. **Its header** (`header.vh`): Back at the left (always the same place), the title, the page's own actions at the right, a line under it. The header never moves between views. Back always says "Back"; "Leave" only where you leave other people.
3. **Its body** scrolls by itself; the page never does. Nothing is cut off at the top or the foot; a list that goes on fades out, and what is in it ends at the header's line. A new list gets both by being named in 90a-page-lists and in the list of ui-pages.css.
4. **Tabs and picks**: whatever is chosen, anywhere (tabs, side categories, a row of choices `.seg`, filters), is filled with a breath of ember and ringed in ember (`--pg-sel`, `--pg-selb`), never white. The ring of the keyboard and the controller is white, so the two are never mistaken for each other. aria-selected and aria-pressed are the words "true" and "false", nothing else: the look depends on them.
5. **One main button** (`.big`, ember) on a page or pop-up. Everything else is outlined (`.sm`). `.txt`, the quiet way out, has no line under it; in a pop-up it is outlined like the others. One corner (10 px) for all.
6. **Pop-ups** (`dlgOpen`; the pause menu, waiting, the line and the age question have the same surface): title, one short line, the body, buttons at the right with the main one last. Esc, B and a tap outside are Cancel.
7. **Sizes**: words never under 11 px (12 on a phone), touch targets at least 40 px (36 in a dense row), text aligned to one left edge, spaces from 4-8-12-16-24.
8. **Works with** touch, mouse, keyboard and controller, upright and sideways, with large text (Settings, Accessibility).
9. No model of ours in the way: in Customize and the lobby the people get the room; panels are as small as they can be and still easy.
10. Setting up a game, its Advanced options and the open lobby are one flow with one header: the way out, the title with a small line under it, the actions at the right. The open lobby is the woods with who is here at the side and one bar for you (what you want to be, your loadout, your pose, Start; docs/work/lobby-ring.md); its pop-ups (`.lpop`, 94-play-flow lobPop) look and close like every other one. What the lobby locks is changed with Change settings, never explained. CSS: `ui-play.css`, `ui-play2-lobby.css`; move or change a rule there, do not add an override elsewhere.
11. A game's name and public, semi or private are asked once, in Create a game, and never shown as a setting again (message 346): to change them you leave and make another. From then on people can join, while the host is still setting it up too; Open lobby shows who is here. Joining mid-game is a rule of the night and stays under People. Hide a choice there and no player can ever reach it. Who is on a Semi game's list is not the level: 'Who can join' (94k-who-joins) opens again from the lobby and the pause at any time.
12. The view of everyone in the lobby turns as in a night: down looks down, for mouse, finger and right stick, and Flip up and down counts there too.
13. **Settings** (80-settings, settings.css): one column in every tab, rows as wide as the page, what an option does under its name (13 px and up), a heading over each group. Every slider is `.srs` (lit up to the knob by `sldFill`). A new option goes through setRow, segCtl, togCtl, sldCtl or btnCtl and needs nothing else.
14. **How to play** (90b-how): written from ACTS, JOBS and the player's own keys, so a new control is in it by itself. A touch button needs its name in TNM and its picture in TIC (86-hud-touch).
15. **A row of a person**: picture, name, one line about them, one button (Invite in a lobby, else Join, else Message), and the rest behind the dots. The dots open a list, one thing under the other (`dlgActs`, 95e-notices). A row that only opens the profile ends in an arrow. A message has the speech bubble; the handset is the phone you hold in a night (and the Chat button of a game).
16. **Small news** (a friend's card, an achievement, the line about what you just did): one look, one pile, placed by 95e-notices where it covers no header, tab or main button. A phone shows one at a time. Never place one with CSS of its own in a menu.
   Customize (`src/css/ui-dock2-cust.css` places everything, nothing else does): the person has at least 46 percent of the width on a
   computer and more than half of the screen on a phone, hat to feet, and nothing lies over them. On a phone the stats are a
   button that opens them; it remembers. The camera frames whatever is left free (`menuFree`). Test: `scripts/test-cust-room.mjs`.
17. **A name is one line** (353): a player's or loadout's name never wraps and never runs over; its letters shrink until it fits, down to 11 px, then dots. `90a-one-line.js` does it for every selector in ONEL.sel; a new place for a name goes in that list and needs nothing else. A name inside a sentence (a card, the title of a pop-up: ONEL.say) may leave the sentence on two lines, but is never broken itself. (The patch on a coat keeps its two lines: 248. A game's name may take two.)
18. **Pictures are there before the page is** (353): the sheet of things (`picEl`) is asked for before all big files and unpacked at the start; the service worker keeps every model and picture by the checksum of what is in it, so an update fetches only what changed (and keeps nothing that does not match it); a drawn picture has the baked one, or a quiet tile, in its place at its final size until it is ready. Test: `scripts/test-one-line.mjs`.
19. A loadout can come on by itself for a season or a mode (355): said in Customize, Loadouts, and wherever a loadout is shown in a game. docs/work/auto-loadout.md.

## Look at it

`node scripts/build.mjs && node scripts/shots-pages.mjs <out> size=desk|up|side|small|tab only=home|play|setup|lobby|friends|cust|set|ctl|misc [tx=2] [pops=1]`
photographs every page with made-up players and writes what is cut off, too small or off the screen to `<out>/<size>-<part>.txt`.
