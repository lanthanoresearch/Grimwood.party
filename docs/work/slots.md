# What you carry: hands, back, belt (owner messages 241, 242, 318 to 324, 327)

One way of carrying for everybody: every device, AI people, guests. Where the owner's messages differ the later one goes. What people pick beforehand is in character-lists.md.

| Place | Holds | How you get at it |
|---|---|---|
| **Hands** | what you are using: a rifle or shotgun, axe, pitchfork, spear (both hands); revolver, knife, bat, machete, crowbar, stick, rock (one hand, the other free for a light) | attack, aim, use, drop as today |
| **Back** | **a shotgun, and nothing else** (327): one | **Back**: one press brings it into the hands, or puts it away |
| **Belt**, to pull out | flare gun, flares, heat decoy, flashlight, revolver, knife, map: one loop each. Axe, machete, bat, crowbar: hang from the belt too and take **two** loops | **Belt**: a press, or held to choose |
| Only in the hands | pitchfork, spear, Gatling gun, boulder: too long or too heavy for belt and back; put down to use something else | |
| **Belt**, for when you are hurt | first-aid kits, tourniquets | they wait there; their own button, and only when there is a wound to see to, yours or a friend's |
| | the belt has **five** loops for both kinds together, one kind of thing to a loop (kits, tourniquets and flares in small numbers on theirs) | |
| **Chest** | walkie-talkie (371, [walkie.md](walkie.md)): one, takes no loop | nothing to press; Drop with empty hands puts it down |
| Worn | helmet or hat, goggles or mask | goes on by itself; goggles have their own button |
| Pockets | rounds, shells, flare shells, phone | reload; phone button |

## Rules

1. **Room is limited**: hands, one shotgun on the back, five loops. More than one weapon is fine (an axe in the hands, a shotgun on the back, a revolver on the belt), never two shotguns: a second one is traded for the first, wherever that is.
1b. **Everything you carry weighs, and the more you carry the slower you are** (327: "obviously slow you down, not terrible"). One sum over hands, back, belt, pockets and what is worn (39-stats CARRY mass), one curve, no second set of rules:
   what most people start with (one ordinary weapon, one kit, one thing to pull out) costs next to nothing, as today; a shotgun on the back beside an axe is plainly felt (about 10 to 13 % off the running speed of an average person); everything full about 25 %.
   Getting out of breath goes the same way, walking half as much, crawling not at all. It comes and goes softly when something is taken or dropped, and never stops anybody.
1c. **Strength carries it** (327): the strongest feel a little over half of that, the weakest about a third more. The points spent on strength are missing for speed, so a strong person starts out slower and stays nearly as fast when loaded; a fast one
   is only fast with little on them. Neither is simply better: check it by numbers over all ways to spend the points (light, half and fully loaded). The character screen shows the speed **with what you picked**, and the pause screen how loaded you are: a small bar, no sentences.
2. **Taking something up** goes where it belongs by itself: small things straight to the belt, whatever is in the hands; a weapon into empty hands, else a shotgun onto the empty back, a smaller weapon into free loops; no room: it is traded with what is in the hands, which then lies where the new thing lay. The prompt says which: "Take axe", "Trade shotgun". A full belt trades with the thing last put there, never with medical things unasked.
3. **Back**: one press. Shotgun on the back: it comes into the hands, and what was in them goes to the belt if there is room (else it is laid down, and the button shows that it would). Shotgun in the hands: it goes on the back, and the weapon last put on the belt comes into the hands. The button only shows when there is a shotgun.
4. **Belt, the same on every device**: **a press** brings out the belt thing used last (or the first there is), and the next press puts it away, with the main weapon back in the hands by itself. **Held**:
   the things on the belt show with their pictures, you choose one, let go, and it is in your hand. Nothing stops meanwhile: you can keep walking.
   - Touch: hold the Belt button, the pictures open beside it, slide onto one and let go, or tap one. Controller: hold, point the right stick, let go. Keyboard: hold the key and press the number shown or move the
     mouse or turn its wheel; the numbers 1 to 5 also take them straight.
   - **Medical things are never among them** (324): they are not pulled out, they wait. Their own button (bind / heal) uses them when somebody bleeds, as today, so nobody has to look for them while bleeding and
     nobody flips past them on the way to the flare gun. Giving or dropping one is possible from the pause screen or as today.
5. A belt thing out in the hand goes before the main weapon, which hangs on the body meanwhile and comes back when the thing is used up, thrown, set up or put away. While it is out it works by the normal buttons:
   the flare gun like any gun, a flare is thrown, the decoy is set up with Use.
6. **Buttons**: jobs in the one list of the new controls (80b), so each can be moved to any key, button or place. Two new ones only: Back and Belt. The two flare jobs of today end in Belt (their names stay in the data for saved settings).
   Defaults: free ones on the keyboard, controller left and right on the cross if they are free. On a touch screen each shows only while it has something to do, with the picture of what it would bring; placed
   by the one rule (86c), never over another, on any size, upright and sideways, left-handed, moved or enlarged (322).
7. **You start with** what you picked: one main weapon in the hands, on the belt one medical thing and one thing to pull out if you chose them, an empty back and at least three free loops. Everything else is found.
8. Everything carried is seen on the body, where it really hangs, and cuts through nothing: standing, walking, running, crouched, lying, under a coat or a ghillie suit, from outside and in your own view. The shotgun on the back does not hide the person (it was too big once).
9. The monster tears things off, the dead leave everything they had, a knocked-down person keeps back and belt. One arm: no two-handed thing in the hands (it can stay on the back). Swimming, climbing, held, crawling: each has one
   clear outcome. Nothing is ever lost, doubled or stuck, also not through saving, leaving, coming back, another host.
10. AI people follow the same rules, choose sensibly (the gun with rounds, the axe when it is empty; they do not load themselves up for nothing), and never swap back and forth.
11. Nothing of this stands on the screen as text; the pause screen lists what you carry, by place (238).

## How it was built
- Code: 39m-slots.js (the truth and every move), 39n-slot-looks.js (where things hang), 86d-belt-pick.js (the two buttons, the row to choose from, the pause list).
  State: `e.tool`, `e.lt`, `e.back`, `e.hip[]`, `e.pk` (kits, tourniquets, the flare gun's shells, flares), `e.wt` (the main weapon while something else is out).
- Defaults: keyboard R (Belt) and Y (Back), Back also the first side button of a mouse; 1 to 5 take a belt thing straight. Controller: right and left on the cross; the
  torch higher or lower went to up (tapped: the view, held: the torch), a light is put down by holding left. Touch: two buttons with the picture of what they would bring.
- On the wire: `I.sb` (Back), `I.sh` (Belt: 1 for a press, else the number of a thing), `hp` and `wt` in a person's state. An older page's flare keys still work.
- While a belt thing or a stone is in the hands the main weapon hangs on the back, crossed over what is there already.
- A flashlight found with a free hand is lit in it at once (it goes to the belt when that hand is needed). There is no map to carry in the game yet, so none is on the belt.
- Under a poncho or a long cloak the belt is not seen; the back is.
