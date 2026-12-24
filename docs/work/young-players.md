# Young players, family friendly, the parent code (owner messages 182, 183; 183 wins over 178's notice and over 182)

## The start
- The only question: **are you 18 or older?** No warning about blood and gore, no notice. No birthday question.
- There is also a button "I am a parent setting up for my child": it locks the page as under 18 with a short code (4 digits or
  a simple password, typed twice).

## Under 18 (answered so, or set up by a parent): locked
- **No chat of any kind**: no game chat, no voice either way, no messages with friends. The server refuses it too.
- **Family friendly** (chat words and names censored) locked on.
- **Less blood and gore** locked on: no bones, no guts, less blood, smaller pools, heads do not burst; arms still come off and
  bodies still tear, toned down.
- **Nothing on screen shows what is missing**: no chat buttons, no greyed switches, no "for players 18 and over" notes, no gore
  setting. They just play.

## 18 and over
- Family friendly **on by default**, can be switched off. Full blood and gore by default. Chat and voice on by default.

## The lock
- The age is locked in. A parent's code opens it. Without a code, or with the code forgotten, the only way is to reset the
  whole account, which loses everything: say so plainly before doing it.
- It holds after a reload, in settings, profile and every panel, and on the account on the server.
- Not meant to be high security: it has to be there and work every time.

## Test
- A browser test: a minor's page shows no chat, voice or gore control anywhere and the server refuses all three kinds of chat;
  family friendly and less gore are on; a reload keeps it; the code opens it; account reset clears it and everything else.
  An adult's page: family friendly on and switchable, gore full, chat and voice on.

## Status (built)
- Page: `src/js/80b-age.js` (the answer, `ageMinor()` and `lessGore()`, which everything else asks), `src/js/96a-age.js` (the
  question, the parent's code, the rows in Settings > Account, the reset). Server: `setAge` in `server/social.js`, `server/chat.js`.
- Less blood and gore only changes the drawing: smaller pools and drops, clean clothes, dull cut ends without bone, heads stay
  on. The blood in the game, which the creature smells, is the same for everyone.
- Someone who writes to a player under 18 is told only that their messages are closed; so is someone who writes to an
  adult who switched messages from friends off.
- Tests: `scripts/test-young.mjs`, `scripts/test-young-page.mjs`, `scripts/test-less-gore.mjs`.
