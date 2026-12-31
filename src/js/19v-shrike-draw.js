/* ===== The Shrike: making it and drawing it (39b-monsters kind 3, docs/work/shrike.md) =====
   For now with the Pale One's body: a stand-in to play and test with. */
const shrikeBuild = () => paleBuild();
/* how much of it there is to draw: 0 nothing yet, 1 enough, 2 the fine parts too */
const shrikeReady = () => MS.pale | 0;
/* called for every pass (12-human drawChars): picture, shadow, heat */
function drawShrike(P, K, e, main, d) { if (shrikeReady()) withFur(P, K, e, F => drawMonster(e, F, main, d)); else shrikeBuild() }
