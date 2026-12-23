# Stream: a creature that never kills the same way twice, and helpers who leave the game to you

Owner message 164 (verbatim in docs/OWNER_REQUESTS.md). All Node first; pictures only of new kills.

## 1. How it kills
Measure first: 30 AI nights, share of each death in MON_DIE (46c), and which the player sees done to themselves and to others. Then:
- The AI creature chooses by place and moment (near a trunk: thrown into it; at the rim or a cliff: over it; on a roof or in a tree: leaps down; someone lying: stomp; two together: one thrown at the other;
  a person alone: carried off; something heavy near: clubbed) and keeps in mind what it did: the last two ways are not used again while another fits. No way above about a quarter of all deaths.
- The two finishing moves from the hold get company (at least three more, each with its own beginning, hit, end, sound and camera, and different for front, back and lying): no nudity, no more gore than now.
- The single quick blow that ends it all stays for people who are badly hurt; a healthy one has a fight first (tear loose, a friend's hit frees them), as now.
- A player as the creature gets the same choice by how they hold and press, not at random.

## 2. Helpers
"they're not doing the game for you, they're not completing all the missions ... they're going to help you and stuff, but ... it matters what you're doing."
Measure first: objectives, Escape, Hunt and Classic with a player who does nothing and one who plays well: who does what, who wins, how fast.
- With people playing, AI helpers do not finish goals on their own: they go along, carry, light, guard, look around, tell what they saw, hold a door, and do a part when a player started it, is near it or asks (a ping).
  Two people's jobs need a person. Left idle, the goals stay mostly undone (at most about a third of them, slowly) and the night goes badly; with a player who does their part the helpers clearly help.
- Hunt: they fight beside you and shoot badly enough that the last third of its life needs you. Escape: they look for flares and tell, they do not lead you by the hand. They still run, hide and save themselves believably.
- Nights with only AI people around one player stay winnable for a good player and lost for one who does nothing; the difficulty levels (hard-find.md) scale it.
- Keep balance.md's numbers up to date, and test both halves (scripts/test-kill-ways.mjs, scripts/test-helpers.mjs).
