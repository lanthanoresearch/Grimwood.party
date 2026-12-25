# What you carry: hands, back, belt (owner messages 241, 242, 318 to 324)

One way of carrying for everybody: every device, AI people, guests. Where the owner's messages differ the later one goes. What people pick beforehand is in character-lists.md.

| Place | Holds | How you get at it |
|---|---|---|
| **Hands** | what you are using: a rifle or shotgun, axe, pitchfork, spear (both hands); revolver, knife, bat, machete, crowbar, stick, rock (one hand, the other free for a light) | attack, aim, use, drop as today |
| **Back** | **one** long thing: rifle/shotgun, axe, pitchfork, spear, bat, crowbar, machete, the Gatling gun if that can be done believably (else it must be put down) | **Back**: one press swaps hands and back |
| **Belt**, to pull out | flare gun, flares, heat decoy, flashlight, revolver, knife, map | **Belt**: a press, or held to choose |
| **Belt**, for when you are hurt | first-aid kits, tourniquets | they wait there; their own button, and only when there is a wound to see to, yours or a friend's |
| | the belt has **five** loops for both kinds together, one kind of thing to a loop (kits, tourniquets and flares in small numbers on theirs) | |
| Worn | helmet or hat, goggles or mask | goes on by itself; goggles have their own button |
| Pockets | rounds, shells, flare shells, phone | reload; phone button |

## Rules

1. **Two weapons at most in reach of the hands**: one in them, one on the back (and a revolver or knife on the belt). Never two rifles or shotguns: a second one is traded for the first, wherever that is.
2. **Taking something up** goes where it belongs by itself: small things straight to the belt, whatever is in the hands; a weapon into empty hands, else onto an empty back (long) or a free loop
   (small); no room: it is traded with what is in the hands, which then lies where the new thing lay. The prompt says which: "Take axe", "Trade shotgun". A full belt trades with the thing last put there, never with medical things unasked.
3. **Back**: one press. Something in the hands and on the back: they change places. Empty hands: it comes into them. Empty back: what is in the hands goes there (small: to the belt).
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
8. Everything carried is seen on the body, where it really hangs, and cuts through nothing: standing, walking, running, crouched, lying, under a coat or a ghillie suit, from outside and in your own view. The rifle on the back does not hide the person (it was too big once).
9. The monster tears things off, the dead leave everything they had, a knocked-down person keeps back and belt. One arm: no two-handed thing in the hands (it can stay on the back). Swimming, climbing, held, crawling: each has one
   clear outcome. Nothing is ever lost, doubled or stuck, also not through saving, leaving, coming back, another host.
10. AI people follow the same rules, choose sensibly (the gun with rounds, the axe when it is empty), and never swap back and forth.
11. Nothing of this stands on the screen as text; the pause screen lists what you carry, by place (238).

## How it was built
- Code: 39m-slots.js (the truth and every move), 39n-slot-looks.js (where things hang), 86d-belt-pick.js (the two buttons, the row to choose from, the pause list).
  State: `e.tool`, `e.lt`, `e.back`, `e.hip[]`, `e.pk` (kits, tourniquets, the flare gun's shells, flares), `e.wt` (the main weapon while something else is out).
- Defaults: keyboard R (Belt) and Y (Back), also the middle mouse button and the first side button; 1 to 5 take a belt thing straight. Controller: right and left on the cross; the
  torch higher or lower went to up (tapped: the view, held: the torch), a light is put down by holding left. Touch: two buttons with the picture of what they would bring.
- On the wire: `I.sb` (Back), `I.sh` (Belt: 1 for a press, else the number of a thing), `hp` and `wt` in a person's state. An older page's flare keys still work.
- While a belt thing or a stone is in the hands the main weapon hangs on the back, crossed over what is there already.
- A flashlight found with a free hand is lit in it at once (it goes to the belt when that hand is needed). There is no map to carry in the game yet, so none is on the belt.
- Under a poncho or a long cloak the belt is not seen; the back is.
