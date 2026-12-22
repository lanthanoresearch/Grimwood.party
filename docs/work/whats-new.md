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
