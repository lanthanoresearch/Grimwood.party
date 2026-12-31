# Loadouts from friends

Owner message 370: "make sure there's a way of sharing your loadouts with other players so they don't have to create their own, but only with
friends." Code: `src/js/95f-loadout-share.js`, `server/social.js` (loGive, loIn, loWait).

## What it is
- Customize, Loadouts: **Share** on every loadout (only while signed in on the game's server). Choose up to ten friends, who is here first; more than
  eight friends have a search. The loadout goes as it looks at that moment, saved or not.
- A friend gets a quiet card ("Winter kit from Sam": Look, Later), once, never during a night; it also waits at the top of their loadouts window
  (Look, Keep, No thanks), and the loadouts button counts it. A muted friend's makes no card. No push notification.
- Look shows your own person in it. Keep adds a copy (Winter kit 2 when you have one of that name). With four already you choose which one goes;
  an unsaved change is asked about first. When each comes on by itself does not travel, and goes with the one that is replaced (the list says so). The sender is never told what became of it.

## The rules of the server
- Every friend is checked at that moment; one stranger in the list and nobody gets it. Unfriended or blocked: what waits is gone, on both sides.
- Only what is worn and carried: small whole numbers. The body, face, hair and feats are never passed on, whatever a page sends. The page that gets it
  makes a legal loadout for its own person of it (`cleanAp`), by its own rules.
- The name goes through the game's own filter (`71-filter.js`) with family-friendly on, and is left out when it holds personal details.
- A name is words from one person to another, so it only goes between two adults (owner message 183: no chat of any kind under 18). When either
  is under 18, or has not answered, it goes without one: "Loadout from Sam".
- 20 waiting for one person, 3 from one friend, 6 an hour to one friend, 40 an hour in all, 30 days. The numbers: top of social.js.

## Over the net
`fr` `logive` {ids, nm, ic, ap} -> {ok, sent, no, err}; `lo` {L} what waits (after `list`, and when it changes); `lodone` {g}. An old server knows
none of them, an old page ignores them.

Test: `node scripts/test-loadout-share.mjs [size=wire|desk|side|up|small|game]`.
