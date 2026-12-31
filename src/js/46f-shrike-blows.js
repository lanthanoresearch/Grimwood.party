/* ===== The Shrike's own column of the fighting table (46e-kinds-fight MFIGHT; docs/work/shrike.md) =====
   The times and numbers of its blows. For now they are the Beast's. Which movement shows each of them is said by the file that has the
   movements, so that a blow never asks for one that is not there. */
for (const k in MFIGHT) MFIGHT[k][3] = {...MFIGHT[k][0]};
