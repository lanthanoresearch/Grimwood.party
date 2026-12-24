# Stream: armed in Hunt the monster, chat really off, clean chat

Owner messages 151, 152 (verbatim in docs/OWNER_REQUESTS.md). Small and wanted TODAY, gameplay first.

## 1. Hunt the monster: everyone starts armed (message 152)
"for Hunt the Monster, when you're setting that game up, you get to decide what people start with, and everyone should start with
whatever power weapon they selected. Everybody should be set to a power weapon by default, so nobody's getting in there with no guns
or whatever. Make sure your character, if you haven't set him up, starts with everything randomly assigned, and then all you can do is
reassign him different things so that he's always prepped for whatever game mode."
- Today: people start with what is in their hands (ap.st), guns start EMPTY, and the default is a torch. In Hunt nobody is armed.
- A person has a **power weapon** of their own: a new look field (e.g. `pw`: Revolver, Shotgun; built as a list so that more guns can join),
  random for a new person (randAp, and once for people saved before the field existed), never "nothing". Picked on the character screen with
  pictures, beside what you hold, under a plain heading such as "Power weapon". cleanAp, the server's own look check, saved people, the account, old clients.
- In Hunt everyone starts with their light (or what they picked for their hand) AND their power weapon, LOADED, with some spare ammo on the belt.
  A torch or flashlight in one hand and the gun carried in the way the game already has (e.lt with e.tool, e.back); the gun in hand if
  nothing else is. The same when they come back after dying in Hunt (respawnH), for late joiners, and for AI people, who must use it.
- The host's choice for Hunt, in the mode's own part of the setup, seen only in that mode: "Everyone starts with": **Their own pick**
  (default) / Revolver / Shotgun / No guns. And how much ammo in one simple choice if it stays simple. The general "What people start
  with" (sKit) row and "Things to find" stay for other modes and must not contradict this one: say in the spec how they meet.
- Balance: measure with the harness (scripts/lib-node-game, lib-ai-sample; docs/work/balance.md) that armed AI people do not always kill it in the first
  minutes and do not always fail; adjust spare ammo or the monster's life in Hunt, not the guns themselves.
- In the other modes everything stays as it is (you find ammo in the woods), except: a new person never starts with empty hands (st "Nothing" is not given at random).
- stream/gear-rules changed the kit and the character screen's lists: read `git show stream/gear-rules:src/js/39b-gear.js` and its 93 files and build so the two merge easily.

## 2. Chat and voices completely off (message 151)
"make sure that you can completely go in settings and turn off chats completely. Like if you don't want to see anybody's chats or
hear anybody's voices, turn them off. Make sure family friendly mode has another setting with it that'll censor the chat."
- Settings, Voice and chat: at the very top two big switches everyone sees at once, whatever the age answer: **Text chat** and **Voices**.
  Off means nothing at all of it: no messages, pop-ups, badges, numbers, sounds, chat button, phone chat or friends' messages arriving; no
  one is heard, the microphone is not used, no voice connection is made, no mic button. The rows under a switch hide while it is off.
  Kept on this device (S.vc is a device's own setting now), at once, in a game too. Others see that you have it off (not an error).
- Family friendly: two switches side by side, on by default: "Family friendly names" (S.ff) and "Clean up chat" (new; rude words in chat, private messages
  and AI people's words are replaced, 71-filter cleanText). Today S.ff does both. Someone who had S.ff off keeps both off. Hate speech and
  personal details stay blocked for everybody as now.

## Proof
A Node test for the start kits in every mode and rule, a browser test (one page, about a minute) for the switches, both in
the must-pass list; pictures of the setup in Hunt, the character screen and the chat settings at 844x390 and 1280x720, looked at.

## How it is built

### Hunt (`src/js/39j-power-weapon.js`, `scripts/test-hunt-arms.mjs`)
- `ap.pw` is an index in `APN.pw` (same order as `PW_KEYS`). A new gun joins `APN.pw`, `PW_KEYS`, `HUNT_SPARE` (and `GUNS`, `PK_OF`): nothing else.
- **How the choices meet.** In Hunt, "Everyone starts with" (`opt.arm`: 0 their own pick, 1 revolver, 2 shotgun, 3 no guns) alone rules the guns.
  - The general row reads "What else people start with" there and rules the light and the thing in the hand; its own "No guns" is hidden in Hunt
    (set in another mode it counts as "Their own" in Hunt, and is back as it was in that mode).
  - "Things to find" (weapons, bullets, ...) rules only what lies in the woods. "None" there means: what you brought is all there is.
  - A gun picked for the hand is the ordinary, empty one; in Hunt a torch takes its place beside the loaded power weapon, so nobody has two guns.
- Carried: hand picks a light: revolver in the other hand, shotgun over the back. Hand picks a tool: revolver in its holster at the right hip,
  shotgun over the back. Nothing in the hands: the gun is in them. Dying gives the same kit again, loaded (`respawnH`).
- Amount of ammo has no choice of its own (it would be a second row that says what "Bullets" to find says): a full gun and `HUNT_SPARE`.

### Balance
Measured with whole hunts of 5 AI people against the AI monster, Normal strength, 20 minutes, everyone their own pick
(`node scripts/test-hunt-arms.mjs nights=5 log=1`):

| Life (Normal, 5 people) | Spare ammo | Killed after | People died |
|---|---|---|---|
| 1925 (2.5 times 770) | revolver 6, shotgun 4 | 2.7, 2.9, 3.6 min | 0 to 1 times |
| 3080 | revolver 6, shotgun 4 | 2.1, 3.1, 3.1, 5.4 min | 0 to 2 times |
| **4200 (now)** | revolver 6, shotgun 2 | 3.8, 5.1, 6.3, 6.5, 7.7 min | 0 to 4 times |

So the first meeting no longer ends it: everyone is out of bullets with it at a third of its life, and the rest is finding more, blows, and
coming back armed. Four of the five hunts took longer than 5 minutes: a short hunt fails about as often as not, in 20 minutes the AI people get it. `HUNT_LIFE` is for one person (1680 at Normal),
`HUNT_MORE` what each further one adds (the words beside the strength in the setup show it for the size of the game). It heals no faster
than in the other modes. With "No guns" its life is the usual one. The guns themselves are untouched.

Found while measuring, and fixed on its own: a person hit by a friend's shot froze for the rest of the night (a direction was never set),
and the monster beside them froze too.

### Chat and voices off (`src/js/96f-chat-off.js`, `scripts/test-chat-off.mjs`)
- `S.vc.text` and `S.vc.voice` (this device only) are the two switches; everything asks `textOn()`, `gameTextOn()`, `dmOn()`, `voicesOn()` (96b).
  `S.vc.chat` (game chat) and `S.vc.dm` (messages from friends) stay as finer choices under Text chat.
- Off is at once: lines on the screen, the phone, the chat window, a card about a message; voice links, the microphone.
- A friend's message that comes in meanwhile is not lost (the server gives each only once): it is kept, unread and unseen, for the day text
  chat is on again, and the friend reads "has text chat off right now" in the conversation.
- In a game the others see "Text chat off", "Voices off" or "Chat and voices off" at your name in the list (`vs` with `xo`, `vo`).
- With text chat off the button in the lobby and on the pause screen is **People**, not Chat: blocking and reporting stay in reach.
- `S.ff` is names, `S.ffc` is chat (`cleanChat`); an old `S.ff` off gives both off, once. Slurs and hate terms stay dashes for everybody,
  with either switch off (`FF_HATE` in 71-filter).

## Messages 165 and 166: guns, and two kits
- **Hunt: guns start FULL** ("empty, except if you're playing Hunter, where you're hunting. Then it will be full"). Every other mode: a gun you start with is empty. The host's row "Loaded guns" shows which and can change it.
- **Two kits per person** ("give everybody 2 loadouts, they can choose between Hunter and Hunted"): what you carry only (weapon, light, belt, medical things), never looks or body. **Hunted** for every mode where the creature hunts you,
  **Hunter** for Hunt. The game takes the right one by the mode by itself, so nobody has to think of it; both are filled at random for a new person, so everyone is always ready. On the character screen a two-way switch above
  the things ("Hunted | Hunter"); in the lobby your row shows the kit for this mode as small pictures and a press changes it there. The Hunted kit is what people have saved now; the Hunter kit starts as the power weapon they
  have or a random one. Both go with the account. The host's rules (what is allowed, everyone the same) still win.
- Every weapon in the game can be chosen in either (stick, pitchfork, axe, bar, rock, guns; machete when it comes with kills-helpers.md).

## At the merge: a fault found in Hunt
huntAI (55-modes.js) kept its search in A.sw, which 51-team.js uses for a number while someone follows: the teammate then threw every step and stood still for good. Fixed on fix/view-weather (9b2670a: A.hw_; scripts/test-hunt-follow.mjs).
Keep that side. New things an AI person remembers get a name nobody else uses: grep first.
