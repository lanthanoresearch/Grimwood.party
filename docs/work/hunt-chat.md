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
