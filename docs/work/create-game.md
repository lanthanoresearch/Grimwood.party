# Create a game, then its lobby (messages 173 and 210) - THE TWO SCREENS ARE BUILT, WAITING IS NOT

Built (message 210): "Two screens instead of one" below, all in the page, server unchanged: `makeGame`, `making`, `setting`
and `hostGame` in 94-play-flow.js, `rulesUI` in 94h-setup-parts.js, setup6-lobby.css, scripts/test-create-game.mjs. After a
night the host's way back is that same lobby, with the same rules.
Not built: "One lobby at a time, and it waits for you" and "Notifications while you wait" (both need the server to keep the
lobby), and the server or the guests holding on to the first rules when a changed host page sends others.

Still to run on the state merged with fix/batch2 (paused, the computer was overloaded): test-create-game from part 4 on
(the first-night card is fixed since), test-lobby-host parts 8, 9 and 10, test-join (its end), test-join-ways, test-friends,
test-back, test-rejoin, test-modes-live, test-chat-server, test-leave-ui, test-leave-live, test-public-clock, test-modes,
test-dialogs, test-server-restart, test-side-setup, test-own-amounts, test-monster-setup, test-parts, and pictures of
create, lobby and start at 844x390 and 390x844.

Before that: the owner said "throw this on the back burner": it comes after the work already promised, and on top of the
picture-tile setup screen (setup-tiles), monster-setup, hunt-chat and who hosts (lobby-host). His words are message 173 in
docs/OWNER_REQUESTS.md; read them first.

## Two screens instead of one
1. **Create a game**: only the rules (mode, map, night, who the monster is, things, players, open or private, name). Nobody
   can join and nothing is live: no code, no people list, no chat. The big button says **Create game**. Going back just
   goes back: no "are you sure". What was set is still there next time.
2. **The lobby** (after Create game): the game is live, with its code, people, invite, chat, what you want to be, and a
   short picture summary of the rules. **The rules can no longer be changed, by anybody.** The host sees **Start game**.
   The host may still remove somebody. Playing alone skips the lobby: Create game starts the night.

## One lobby at a time, and it waits for you
- Going to the main menu, closing the page or losing the connection does not end it. Coming back (any device of the same
  account) puts you in your lobby, or in its night if it runs. The main menu shows it as the first thing, with how many
  people are there. Create a game leads to it while it exists.
- **Leaving for good** is its own choice in the lobby, and here it does say what will happen: alone, "Close this game";
  with others, the next person becomes host (named). After that you can create another.
- Limits to settle in the build: how long an empty lobby lives while its host is away (suggestion: 2 hours, then closed
  with a note next time), what others see while the host is away ("Ada is away"), whether they may start without the host
  (suggestion: after 2 minutes away the next person hosts; the maker gets it back on return before the night starts).
  The server must keep the lobby itself; today it lives on the host's page. Never two lobbies for one account.

## Notifications while you wait
- In the lobby, one friendly line: nobody knows when it fills up, so turn on notifications and we call you. One tap asks
  the browser; never asked by itself, never again after a no (Settings has it).
- Choose at how many people it calls (any number, or full; full to begin with). Also a note when the game starts, for
  everyone in the lobby. Nothing while you are looking at the lobby or playing (message 135).
- On an iPhone it works only from the home screen: say so in the same line, with how.

## Checks
Two browsers: create, leave, come back in the same lobby; second device; two lobbies impossible; close when alone; host
handed over by name; joining only after Create game; rules cannot change after (also not by a changed page: the server and
guests hold on to the first ones); a note at the chosen number; start with everyone. test-lobby-host, test-join,
test-join-ways, test-friends, test-modes-live, test-back still ok. Phone both ways up, computer, controller.
