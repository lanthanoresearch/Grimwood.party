# The character screen: sliders first, the rest one tap away (owner message 141, verbatim in docs/OWNER_REQUESTS.md)

"randomization or just pre-built BODs and mods are behind like a pop-up or a setting or a gear icon or a more button ... mostly you just have the sliders and
options ... when you open that up, there's like the pre-builts, the randoms, and then there's an option to do it by like build a simple one, and then it should
just pretty much walk you through the steps like simply. Like just assign you a height, or you answer like, do you want it fast, do you want it slow"

## The page
- Body shows the person and the sliders and options, nothing else first. The ready-made people and the dice leave the page.
- One clear button at the top of Body, a symbol and one or two words ("Quick build"), opens the pop-up. It never moves the page.

## The pop-up: two ways, big and plain (message 143 took Ready-made out)
1. **Build a simple one**: the guided way (below). First and biggest: it is for someone new.
2. **Random**: Body, or the whole person (as the dice do now), and roll again as often as you like while you watch the person change.
- The person stays in view behind or beside it at every size (phone upright and sideways, desktop), and changes at once. Cancel puts back exactly who it was;
  Done keeps it. Back button, Escape and controller work as in every other dialog (52-ask / 96-dialog).

## Build a simple one: at most six short questions, one on a screen
- Two or three big picture answers each, a tap goes on to the next, Back goes one back, dots show how far. Every question can be skipped; the answers so far
  already make a person you see. For example: **Who?** woman / man - **How tall?** short / average / tall - **Fast or strong?** fast / both / strong -
  **Quiet or tough?** quiet / both / tough - **How sharp?** (wits) - **Dressed for?** dark and quiet / warm / well protected.
- Words: a question of two to four words, answers of one or two words, no explanations. What an answer gives shows on the stats beside the person, as arrows.
- The answers become real slider values (height, build, wits, points) inside the points budget: always a fair, allowed person, a little different each time so not
  everyone who answers the same is a twin. Face, hair and colours are picked at random to fit and can be rolled again on the last screen.
- The last screen: the person, their stats, "Wear it" and "Change details" (straight to the sliders with this person).
- The first time somebody opens Customize with an untouched person, the pop-up may offer itself once, small, and never again.

## Keep
- Nothing on the page moves when a value changes (test-cust-still), points (test-cust-points), achievements for rolling the dice, saved people, what is sent
  to others. simple-ui.md's rule for words and symbols; its symbols where they exist.
- Speed: opening the pop-up and each answer under 100 ms on a phone; no picture that is built while you wait.

## Built
- src/js/93d-quick-build.js (the pop-up), 93c-quick-art.js (its pictures: the game's own people, drawn in the portrait studio by
  scripts/bake-quick-art.mjs), src/css/menu2-quick.css. It is a dialog of 96-dialog, laid over the panel of sliders only.
- The person is only tried on (`QB.ap`); `ME.ap`, what is saved and what is sent change at Done, Wear it or Change details, as one Undo step.
- Another question: a row in `QB_Q` and what it does in `qbMake`. What an answer promises (fast is faster than average, whatever else was
  answered) is a row in `QB_WANT`: `qbPerson` changes the body, the points and the shoes until every promise is kept, and the last
  screen names those first.
- Better and worse count from the same average person as Your stats (`BASE_AP`, 93b-stats-panel, message 149), so the list and the panel agree.
- What an answer promises counts from an average person of the same body (`qbAvg`): a woman's body is clearly slower and less strong
  (gear-rules.md), so "Fast" for a woman is faster than most women. If she is still no faster than the person the marks count from, the
  list leaves that stat out: never a promise shown as a weakness, never a good mark the panel does not have.
- A tap within 0.3 s of a new screen is not for it (`QB.t`), so a double tap answers one question.
- No ready-made people anywhere (message 143). The balance test keeps its own six fixed bodies in scripts/lib-bodies.mjs.

## Proof
- scripts/test-char-simple.mjs: every way in and out (Done, Cancel, Back, Escape, controller, touch), Cancel restores the person byte for byte, all combinations of
  answers give an allowed person whose stats lean the way that was asked, no text outside its box at 1280x720, 844x390, 390x844, 360x640, at both text sizes.
- LOOK at each screen at those sizes.
- What's new: one entry line, not a release of its own.


## Changed by owner message 143: NO ready-made people
"I don't like any of the pre-built players because I don't want everybody running around with the option to have a person who's
the same as everybody else." So the ready-made people (and their data, words, pictures and tests) are taken out of the game
completely, the Quick build pop-up included. Quick build has two ways: **Build a simple one** and **Random**. Two people who give
the same answers must still not come out as the same person: everything the answers do not decide (face, hair, exact height,
clothes, colours) is drawn at random each time. People who already use a ready-made one keep what they have.


Owner message 145: keep the theme, the fonts and the layout he likes; pictures you understand at a glance instead of repeated text.
Goggles are listed with the face things (glasses, masks), the helmet with the hats as the better one, marked as a power item.
