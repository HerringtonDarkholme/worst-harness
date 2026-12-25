# The Tree
Chosen by the user on 2026-12-22: view 2, "in the fork". Playable: `tree/play/index.html`; with a real agent: `node bin/night-shift.mjs --theme tree`. The first version, a tree seen from a meadow, was rejected; its files are still in `src/themes/tree/` and not in the build.

**In one sentence:** you have climbed a huge old oak and sit in its fork; the agent works in the branches around you, the sky lies behind them.
**Rule of the tree:** the big limb is the git branch, twigs are folders, leaves are files.
**Rule of the pairs:** a pair is used only if the word or the function is already the same. Labels keep the agent's own words: files, tools, context, session, model.
**Rule of the picture:** photographic, no cartoon, nothing from a garden. No panel floats: words are carved, cut or stand beside their thing. At most three or four small labels at once. Letters never sway.

## Always there
| Agent | Tree |
|---|---|
| Reply, tool calls | Carved into the pale wood of a broken-off limb; its upper end leaves the sky free. Scrolling back draws the limb up, so more lines fit |
| Prompt | Cut into the bark of the bough below it |
| Model | The bird beside you: Opus owl, Sonnet nightingale, Haiku hummingbird, Fable raven, others robin. Its name shows on hover and after a change |
| Thinking, writing | The bird tilts its head; it sings while text comes |
| Context left | The season, always with the number: spring above 85 %, summer to about 50, first yellow, full autumn at 30, nearly bare at 10 |
| Compaction | Snow, one seed kept, then spring |
| Effort | Height of the sun, dragged |
| Fast | A steady fresher wind and the word |
| Permission mode | The hanging sign, with the real name of the mode |
| Git branch | Its name, carved into the bough |
| 5-hour limit, weekly limit | Acorns in the knot hole, and a second store |
| Tasks | Buds that open |
| Queue | Eggs in the nest |
| Earlier sessions, rewind | Growth rings on a cut branch |

## Work
| Agent | Tree |
|---|---|
| Read | The leaf lights up; the bird looks there |
| Search | Hits light up; a gust goes along with them |
| Edit | A fresh leaf grows |
| Command | A snail (shell). A short one only looks out of its shell; after 3 s, or in the background, it crawls with the command |
| Tests | A woodpecker, as long as they run |
| Something failed | A beetle. When the next tests pass, it leaves as a butterfly |
| Subagents | Robins on the bough, one for each, at most five. The name stands on a small wooden tag. At work it looks around; when it needs your permission it looks at you and the tag says "asks"; when it is done it sings once and leaves; "failed" or "stopped" can be read for four seconds. A click on the robin or its tag opens its conversation on the limb, Escape or a click on the big bird goes back. "+2 more" opens the list of all |
| Web search | A spider's web; results are dewdrops |
| MCP servers | A feeder with the name of the server |
| Commit, push | A fruit; a basket on a rope |

## When you are needed
| Agent | Tree |
|---|---|
| Permission | The bird hops nearer and waits. Two berries: left Deny (Escape), right Allow (Enter) |
| Question | One fruit for each option, with its text |
| Plan | The same two berries: Revise, Approve |
| Goal reached | Light runs through the crown and a short spring comes, in any season |

## Game: you are the squirrel
Click into the tree, arrow keys run and climb, Space jumps. Carry acorns to the knot hole; the more at once, the more each is worth. What the agent does helps: fresh leaves, fruit, beetles, gusts. A request freezes it at once. Typing goes back to the prompt and loses no letter. A key that is still held never answers a question. Nothing of the game is sent to the agent.

## How the picture is made
From back to front: sky, clouds, valley with mist, branches with leaves, trunk and bough, light shafts | things and animals | near leaves | words. The leaves hang in 152 groups on springs, and one wind moves everything: `inside/wind.js`. Clouds are put together anew all the time, never a loop. Four sets of pictures, one for each season; at most two are on the graphics card.
Parts: `inside/` view, wind, seasons, files, creatures, climb; `things/` what one uses or reads; `animals/`; `game/`; `sound/`; `plates/` the pictures; `places.js` the shared map. The surface of the words can be exchanged: `inside/page.js` describes the shape, `things/face.js` is the one in use.

## What the server and the engine would need
- One event, `tree {files: ["src/a.ts", ...], more: 0}`: names of the files under version control (`git ls-files`), once per session and after a commit, at most 20,000. Names only, never contents. Until then the tree knows only the files the agent has touched.
- Tests as a kind of their own on tool calls. Now the theme guesses them from the command.

## In the shared page
The photographs do not go into `index.html` but into `pictures/tree.js` beside it (about 19 MB, see `build.mjs`), read only when the tree comes on. It is a script and not single files, so that a page opened from the disk can read it too. Japanese, Chinese and Korean faces come from the one shared folder `fonts/season/`. With reduced motion the leaves stand still and the clouds drift slowly.
