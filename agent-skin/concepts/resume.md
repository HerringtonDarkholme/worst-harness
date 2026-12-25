# Where the work stood before the restart (25 December 2026, about 00:15)
Everything finished is in main (9fe3e9b, local, not pushed). Everything open is in `/Users/hd/code/repl-agent/handoff/<name>/`, each with a README.md: read that first. My own tools and the sources of music, films and pictures: `/Users/hd/worst-harness-safe/scratchpad/` (copy of the old scratchpad `/private/tmp/claude-501/s/856395707829/scratchpad`, which a restart may empty; many scripts have that old path written in).

## Start again
1. If the old scratchpad is empty: copy the safe one back to the same path, then the scripts work as they are. `abyss/lane.py` is the queue for every browser. Both faults found on the last day (order of LANE_FIRST=1, PermissionError) are mended.
2. Local website: in `<scratchpad>/website`: `node serve.mjs 4179 served13` (has everything of main).
3. A few agents at a time, not nine: the browser queue was the bottleneck. Order below. They answer to a message by their id as long as this session lives; otherwise a new agent with the README.

## Order
| what | folder | agent | next step |
|---|---|---|---|
| Typing, even beat | typing | aec972ad71fdc3891 | does the letter over the kept world win time? Then Encore's 137 ms at the first letter. One visible test window of 45 s is allowed by the user, not used yet: tell them right before it opens |
| Falling Blocks quicker | blocks | afd45cfed06e051f9 | 1-words.patch: measure it alone, three more window sizes, merge; then the loading |
| Ways: Abyss' stop, first visit | crossing, three | aadd03a1d837e3210, a670b829b6499c9c3 | four variants of Abyss against main; the first visit (5.2 s) against the second (3.2 s) |
| Packages per world | packages | a3644818c86be4794 | break-off test, full run; then Claude's own program (161 MB) only when needed |
| Sounds of the ways | sound | a9248877d76b9da2c | check Falling Blocks and The Tree in the browser, merge; then seven more, listening file first |
| Panel in the car | panel | a3c1282c0fcd4e81f | pictures of A (city of the session), B (road), C (clock) for the user to choose |
| Kitchen highlight, The Tree | four | a65b148661b587a4f | light on the whole thing instead of a yellow rectangle, picture for the user; tree.patch needs its second timing |
| Control sounds, nine worlds | controls | ae409b933825af8aa | finish the check of Night Shift; the user should hear listen/nine-worlds.m4a |

## Waiting for the user
- Trailer `concepts/video/film-2.mp4`: no verdict yet. Ending song: which of the two sketches, and the board.
- The long bar with four squares also inside the world Falling Blocks (it has three)?
- The release: npm, public GitHub repository, web address. Nothing goes out without their explicit go.
- Package to try: `release-0.1.0-d` (without the new falling wall).

## Learned at the end
- tree.patch (four) is confirmed: chip 4.00 to 2.84 ms at rest, 4.40 to 3.08 moving. Run the tests on main, then merge: the quickest win.
- test/tools.mjs blocks has not been run on the falling wall (9fe3e9b), and Abyss (16030c9) may stop longer when it appears: both before the release.
- The sound and the control patches both change src/engine/sound.js: the second one on a copy first.
- The main npm package is 4.78 MB in the unfinished patch, nothing published.
