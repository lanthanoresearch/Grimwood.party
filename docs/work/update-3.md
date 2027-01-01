# Update 3: where it stands (Dec 31, 10 PM Central)

Update 2 (helicopter, falling trees, missions, Realistic mode) is live.

Owner messages 399 to 402. Parts:

| Part | Branch on GitHub | State |
|---|---|---|
| The Shrike flies where you look, wipe-outs (trees, walls, the ground at full speed), slow beat, dive at the dot, normal camera | `backup/w399-fly` | built, its tests pass |
| Camera distance for people and monsters; random monster with some left out | in `backup/w399-fly` | built, its tests pass |
| A scarier Shrike (skull, teeth, black skin, torn wings) | `backup/w400-scary` (`-wip` = a snapshot) | being built; the skin should stay dark by torchlight |
| AI of all four monsters, the Shrike's looking ahead so it does not crash by itself | `backup/w401-ai` (`-wip` = a snapshot) | being built and measured |

Then: merge the last two into `backup/w399-fly`, add both to the news `2027-01-01`, look at the pictures, the whole
release gate on fresh machines, release when nobody is playing.
