# Stream: whats-new (What's new page and pop-up)

Owner message 87: "a what's new page and a pop-up with a check box, like whether or not you want to see it again, and it
should tell you like a summary of what's new. Obviously, anything that the devs should see shouldn't be visible."
- A What's new page reachable from the main menu, listing releases (newest first) with short player-facing summaries.
- After an update, a pop-up with a summary of what's new, a "Don't show this again" check box, and a link to the page.
- Only player-facing text: no developer notes, test names, internal names, commit hashes or anything only devs should
  see. Written in the game's plain, friendly voice.
- A small data file (src/js or src/data) that each release adds its summary to; the release process (docs/work/README.md)
  includes writing it.
- Professional layout on phone, tablet and desktop; every input; back button behaviour like other pages.

## Status
Built: src/js/96d-news.js (the notes, newest first; each release adds one at the top), src/js/96e-news-page.js (main menu
tile with an unread dot, the page with "A game by LanTHANZero" at its foot, the note after an update with "Don't show this
again"), src/css/social4-news.css. New players never get the note; returning players get it once per update, after three
quiet seconds on the main menu. Checked by scripts/shots-news.mjs (rules, words, every screen size).
Someone who played before this page existed has no "last seen" update: they get the newest one only (no "earlier
updates" line, only the newest marked New). Whether a player is returning is decided as the page loads, so nothing this
visit unlocks can turn a first visit into a "returning" one.
