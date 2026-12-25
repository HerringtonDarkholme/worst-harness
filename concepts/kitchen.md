# Yes, Chef! (kitchen)

> **Current: the kitchen seen from above** (section "New layout"). Pictures: `kitchen/layout-a.jpg`, `kitchen/top-3456x2234.jpg`. Code: `src/themes/kitchen-top/`.
> **Out of date:** octopus at the right, green chalkboard (`src/themes/kitchen/`, `kitchen/old/` in the history of git until 5727476). It runs only until the new one is ready. No new work on it, no pictures of it.
Chosen by the user on 2026-12-22. Design draft; look and details wait for approval.

**In one sentence:** you are the head chef, an octopus cooks for you, and every order is something you asked your agent.
**Why an octopus:** eight arms are parallel tool calls. An own character, so it can be shared. It never speaks aloud; it writes on the board.
**Kind of game:** cooking rush. **Camera:** you stand at the pass and look into the kitchen.
**Rule:** a pair is used only if the word or the function is already the same. No joke may make a control harder to find.

## New layout (chosen by the user on 2026-12-23, replaces board, bottom row and camera below)
The user: "i'm not happy with kitchen's layout. it looks too similar as other theme", then of two pictures "A is better" (`kitchen/layout-a.jpg`).
- **Camera:** straight down on an oak worktop, like a cooking film. No horizon, no board, no row of controls.
- **Text:** a wide sheet of baking paper, about 60 percent of the width, printed in dark ink, rolls up over a wooden spindle. Letters no bigger than before.
- **Octopus:** only the arms reach in from the edges; one arm works for each tool call. The face leans into view only when a decision waits or the work is done.
- **Around it:** hob with the stock pot (context) and one small pan for each subagent, bowls for the tasks, folded cloth (mode), chef's hat lying flat (model), enamel plate with knob and switch (effort, fast), order pad (prompt), green bell (allow), red lid (deny).
- **Calmer than the picture:** smaller things, much empty wood, nothing over the words.

## Always there
| Agent | Kitchen |
|---|---|
| Prompt | Order pad in front of you; Enter tears the ticket off and clips it to the rail |
| Reply | Large chalkboard on the back wall, clear letters |
| Thinking | Simmering, the lid rattles |
| Tokens per second | Steam |
| Context | The stock pot, a glass strip shows how full it is |
| Compaction | **Reducing:** it boils down to a small, rich sauce |
| 5-hour usage | Gas bottle with a dial |
| Weekly usage | Seven jars on the shelf |
| Cost, time | The tab on the spike, the egg timer |
| Model | The chef's hat: its height and shape |
| Effort | Burner knob, turned by dragging |
| Fast | Pressure cooker lid |
| Permission mode | Sign on the swing door: Ask the chef, Chop freely (edits), Recipe only (plan), Chef's out (auto) |
| Folder, branch | Name of the restaurant, today's special |
| Pull request | Card on the critic's table |

## Tool calls (one strip under the board; an arm does the work)
| Agent | Kitchen |
|---|---|
| Read | Opens a jar and smells |
| Search | Rummages in the pantry |
| Edit | Chopping board: old slices to the bin, new ones to the bowl |
| Command | Pan on the fire |
| Tests | Tasting spoon; failed = a face, then salt |
| Web | Hatch to the market |
| MCP server | A server (waiter) comes through the swing door, with a name tag |
| Skill | Recipe card clipped above the stove while in use |
| Subagent | Sous-chef: a small octopus at an own station |
| Background command | Oven with a window and a label |
| To-do | Little bowls in a row, filled when done |
| Queued messages | Tickets on the rail |
| Memory | House rules on the fridge door |
| Error, retry | Burnt, smoke, back on the stove |
| Bug fixed | A bug lifted out of the soup, under a glass, set free outside |
| Commit, stash | Plated, into the freezer |
| Push | "Service!" and the bell |

## Needs your answer
| Agent | Kitchen |
|---|---|
| Permission | Bottle over the flaming pan, eyes on you. **Allow** = the bell, **Deny** = the lid. Whole command on the board |
| Always allow | Pinned to the fridge as a house rule, written exactly as it will apply |
| Plan | Recipe card: Cook it, Change the recipe |
| Question | Tasting spoons held out, each with its label |
| Form | Delivery note |
| Usage limit | Gas is out, the clock shows when it returns |

## Opened by you
Slash commands = the menu. `@` file = shelf with labels. Transcript = the till roll. Diff = before and after plate. Rewind = timer turned back. Background = ovens.
Context breakdown = a look into the pot, in layers. Usage = gas bill. Sessions = reservation book. Interrupt = your hand up, everything stops.

## Big moments
Start: lights on, burners click. Task done: cloche lifted, a different dish each time. `/goal`: the critic takes a bite and is moved to tears.
Several failures: small kitchen fire, foam. After compaction: new day, new season, new ingredients.

## Your game while it works
Chop, stir and plate the side dishes that the agent's steps light up. It never changes the agent's work, stops at once when you are needed, and typing always comes first.

## How we go on (user, 2026-12-22: "I don't think the concept art is useful")
No more pictures. First a rough playable version with simple shapes: is each pair clear at once, is it fun to touch, can one read and work in it? Look comes after that.
The pictures in `kitchen/` are not a target.

## Look (user, 2026-12-22: "either photorealistic kitchen, or overcooked style")
Chosen: the cartoon co-op cooking game. Raised tilted camera, chunky toy shapes, bright colours. Stations = tools, the chef and the sous-chefs run between them, tickets along the
top. The player steers an own little cook while the agent works. Original characters, levels, icons and sounds. Words stay on a large chalkboard on the back wall.

# Second version (2026-12-23) — replaces "Your game while it works", "How we go on" and the camera above
User after the rough version: "not polished, please first do kitchen. NOTE, we are NOT building a game, we are building agent harness, it just to be inspired by game."

**So:** a tool to work in for hours that happens to be a lovely restaurant kitchen. No plate catching, no mat, no player cook, no score, nothing to win.

## The view
You stand at the pass, the counter between kitchen and dining room, and look in. No empty floor. Three layers:
1. **Front, the pass (yours):** warm worn wood and a steel edge. The order pad (prompt) in the middle. Few real things beside it: burner knob (effort), bell (Allow, right), lid (Deny, left). Everything whole, nothing cut off by the edge.
2. **Middle, the chef's place:** the octopus stands at one range right behind the pass, near and expressive, and hardly walks. Its **eight arms** reach the stations around it: one running tool call = one arm at work, so parallel calls can be seen at a glance.
3. **Back:** shelves, hatch, ovens, swing door, copper pans, window to a street. Small octopuses (subagents) at own places left and right, each with name and one line.

**The words** stay on the large board: at least as much room as now (about 90 % of the width is not needed, 60 to 70 % with longer height is better to read). The chef never stands in front of words, the board never covers the chef's face. Tickets (tasks, queue) hang on the rail above it.

## The look
Cartoon, but the quality of a frame from a good animated film, not of simple 3D shapes: soft light with bounce and contact shadows, one warm key light (evening, lamps over the pass) against a cool window; real materials (enamel, copper, steel, glazed tile, oiled wood, chalk, paper) with wear; rounded edges that catch light; steam and flame that look like steam and flame; depth of field behind the chef. A tidy palette of four or five colours, one accent for "needs you".

## Order of work
1. One finished screen in the real engine (working, and a permission), approved by the user.
2. All states of the agent, sounds, big moments, tests, real Claude.

**User, 2026-12-23, after the second still:** "can you make all surrounding UIs smaller? esp the allow deny button, they are rarely used". Everything round the paper about two thirds to three quarters of its size, Allow and Deny two tiny bells, the paper and the order pad get the room, letters stay the same size.

**Approved by the user, 2026-12-23 ("yes, good"):** the sizes in `kitchen/top-3456x2234.jpg`: things round the paper at 74 %, two tiny bells, wide paper and pad. Do not enlarge them again.
