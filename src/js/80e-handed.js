/* ===== Right-handed or left-handed (owner messages 117, 118, 457) =====
   One setting for the person: right-handed unless they say otherwise, and then everything is the other way round. It is part of who they
   are, like their height (ap.lh: 1 left-handed), so every loadout has it, the account takes it to their other devices, and everybody
   sees it in the lobby and in the night. What it changes:
   - the hand that works and the one that helps (10-characters handI, workI): what they carry, aim, swing and throw with, their phone, a map
     held in one hand, what they pick up, hand over, tie and mend. The rest of a pose follows the hand by itself (11-rig);
   - what hangs at the belt, on the back and on the chest (39n, 39o) and which shoulder the camera looks over (85 camFor);
   - the touch buttons: the mirrored layout there has always been (S.swap, 86c). That one belongs to the device, and the layouts in
     Controls > Touch still go over it.
   No rule asks for it: reach, damage, aim and wounds are the same for both.
   In a night it goes to the host with the input (I.lh) and from there to everybody (lh, 70-net). A page from before sends and keeps nothing
   of it: then that person is right-handed on every page, and nothing else is different. */
const lefty = () => !!(ME.ap && ME.ap.lh);
/* the touch layout for a hand: Standard and Left-handed are each other's mirror; any other keeps its sizes and places, mirrored */
function touchHand(l) {
  if (!!S.swap == !!l) return; S.swap = !!l;
  if (l && S.tly == 'std') S.tly = 'left'; else if (!l && S.tly == 'left') S.tly = 'std';
  if (typeof buildTouch == 'function') buildTouch();
}
/* chosen in Settings > Game. It counts at once and is no draft: changes on the character screen that are not saved yet stay as they are */
function handSet(l) {
  l = l ? 1 : 0; let s = null; try { s = JSON.parse(ME.savedSnap) } catch (e) { }
  ME.ap.lh = l; if (ME.saved) ME.saved.lh = l; ME.person = {...ME.person, lh: l};
  if (s && s.a) { s.a.lh = l; ME.savedSnap = JSON.stringify(s) }
  touchHand(l); saveAll(); if (typeof menuSync == 'function') menuSync();
  /* in a lobby the others see it at once */
  const p = G.phase == 'menu' && LB.players.find(p => p.id == Net.id);
  if (p) { p.ap = lobLoadAp(); if (LB.host) pushLobby(); else if (LB.in) Net.send('load', {ap: p.ap, load: lobLoadName()}); lobbyUI() }
}
/* a look that comes from elsewhere (the account, 95a): one that says nothing of the hand was kept by a page from before, and then it stays */
const handKeep = p => p && p.lh == null ? {...p, lh: ME.ap.lh | 0} : p;
/* in a night: said while it is not yet so there (85 readInput), and done between two things, not in the middle of one (40-sim) */
const handSay = (e, I) => { if (!e.mon && e.ap && handI(e) != (lefty() ? 0 : 1)) I.lh = lefty() ? 1 : 0 };
function handStep(e, I) {
  if (I.lh == null || !e.ap || !!I.lh == !!e.ap.lh || e.anim || e.act || e.use || e.brb) return;
  e.ap.lh = I.lh ? 1 : 0; refreshHold(e);
}
