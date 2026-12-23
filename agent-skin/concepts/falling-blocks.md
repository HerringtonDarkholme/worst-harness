# Falling Blocks

**In one sentence:** heavy pieces of coloured glass sink into a tall well, one for every tool call, and the height of the stack is the context that is used.
The user said yes to the idea on 2026-12-23 ("tetris, yes"). Two pictures to choose from; no theme code yet. A tool to work in: nobody plays, nothing can be lost, no points to chase.

**Pictures:** rendered in code with three.js, no picture generator. `falling-blocks/layout-a.jpg`, `falling-blocks/layout-b.jpg`, 3456 x 2234.

## The two layouts
| | A, The dark table | B, The morning window |
|---|---|---|
| Place | A black stone table at night. The glass is lit from within | A pale room in the morning. The well is a tall window in a thick wall, the sun comes through the glass |
| Camera | Close, from a little above the table | Standing in the room; wall, bench and floor |
| Well | Left, with a rack beside it: Next, Hold, Explore, Review | Right; the subagents are two small windows |
| Conversation | Standing slab of dark slate, 62% of the width; the letters are cut through to a light behind them | Slab of pale limestone on the wall, 64% of the width; dark letters laid into the stone |
| Prompt | Lies on the table under the slab, Stop is a key of red glass beside it | Stands on an ash wood bench with Stop, Next and Hold |
| Plain words | Front edge of the table | Front of the bench |
| What moves the light | The falling piece colours the table | The sun lays the whole stack on the floor in colour; a piece crosses the floor as it falls |
| Best for | Evening, focus, the homage at its strongest | Daylight, a mood no other theme has |

**Recommendation: A** as the theme. B's coloured sunlight is the finer idea, and the engine is the same, so B can follow as the day version of A.

## What matches
| Agent | In the well | Holds? |
|---|---|---|
| Context used | Height of the stack, with a pointer on a scale and the words "Context 63%" at the foot | Yes. 8 wide, 18 high: 63% is 11.3 rows |
| Compaction | The last gaps close, full rows light up and clear, the stack drops to what the summary needs | Yes, exact. It is also the only time a row is full |
| Tool call | A falling piece; shape and colour both say the kind: Read three in a row, Search a corner, Edit an L, Bash a T, Web stairs, subagent a U, skill a block with a nose. The same small piece stands in the tool row | Yes |
| Queued messages | Clear glass in "Next" with their first words. A click takes one back | Yes. The word is even the same |
| Stashed prompt | Clear glass in "Hold", dimmer | Yes |
| Your messages, Claude's words | Clear glass that lands in the stack, since they use context too | Yes, new |
| Subagents | Small wells with a name; a click opens their conversation on the slab. More than two: "+2 more" | Yes, but their height is work done, not context; so they have no scale, no pointer and no percent |
| Rewind | Pieces rise again, the newest first | Yes |
| Waiting permission | The piece stops in the air; the request stands in the conversation with its answers under it | Yes |
| Cost | Stands where the score would be, as a plain "$1.42", without any effect | Yes |
| Tokens per second | Falling speed | **Only half.** While a tool runs no tokens come. So the speed follows tokens while Claude writes; during a tool the piece sinks ever slower and lands when the result is there |

**The hard part, and the answer.** Calls do not fill the context evenly: with 200,000 tokens one square is about 1,400, but a small call needs 200 and a long file 20,000. The number must stay true, so the measured context decides the height.
A call that adds too little lands, gives its light to the piece below and goes out; a large one brings clear squares with it. With a window of 1 million tokens, most calls go out this way.

## No match: plain words on stone or wood
Model, Effort, permission mode, 5 h and 7 d limits, sessions, folder and branch, files. The first five stand on the front edge, the rest in "Menu". Tasks are four small squares, two of them lit, with "Tasks 2 of 4".
Fast stands beside Effort when it is on. Each word is a key: a click changes it. "? for help" is always the last one. Allow and Deny are the smallest words, beside "Manual", unlit; they light up with a request.
Not in the pictures: background commands, attached files, skill in use (its piece stays lit on top of the well), tool servers, "Newer text".

## Moments
- **Loading:** the lamp comes on, the well fills row by row up to the context of the session. Under a second.
- **Working:** one piece at a time. Several calls at once fall side by side.
- **Task done:** the light runs once through the stack; another way each time (from below, by colour, from the middle).
- **Goal reached:** all pieces turn clear for a moment and take their colours back, one after the other.
- **Compaction:** the big one, about three seconds: gaps close, rows clear from below, the rest drops with one deep note.
- **Error:** the piece loses its light and lands as grey glass. The tool row says why. Nothing shakes, nothing is "over".
- **Context nearly full:** no alarm. From 90% the label says "Context 92%, compacts soon".
- **Lost connection, limit reached:** the piece stands still, the label at the foot says it in words.
- **Idle:** nothing moves. In B the sun moves on, too slowly to see.

## Sound
Every landing is one soft note of struck glass: the kind of tool gives the pitch, the column gives left or right, from a scale in which all notes fit together. So the work makes the music. Quiet when idle, off with one key. Not the melody of the game, nor anything like it.

## What could tire, and how it is avoided
- **Always something falling beside the text:** the piece sinks smoothly, without steps or flashes, far from the lines being read. More than about one call a second: the quick ones land together.
- **The urge to play:** no turning, no steering, no keys. The gaps look like mistakes to a player; that itch is the main risk.
- **The same stack for hours:** shapes come from the real calls, so no two sessions look alike.
- **Strong colours:** only the piece at work is at full light, the stack is dimmer (in A the picture still shows it a little too bright).

## The owner of the game
Tetris v. Xio (2012) protected its shapes, its board of 10 by 20 and its look. Here: own name, own board (8 by 18), pieces of 3, 4 and 5 squares, own colours, glass instead of flat blocks, no logo, no playing. The tune is the folk song Korobeiniki in our own arrangement (user, 2026-12-23: "the melody must be tetris"); check trademarks on it before sharing publicly.
Three of our eight pieces (L, T and the square) are also among its seven. That is the part to give up first if someone objects; a lawyer has not looked at this.

## What is weak
- Shape and colour have to be learned; the tool row teaches them, but slowly.
- In A the well and its rack take a third of the width, for one number, one tool call and two short lists. In a narrow window it must become a thin strip.
- In A the slab is near to other dark interfaces; its material must stay visible. In B Next and Hold stand away from the well, and a bright picture is hard late at night.
- The pictures gather light from 256 passes. In the theme the still light is computed once at the start, and only the falling piece is lit live; see "State" at the end.

## Decision

Layout A, "The dark table". The user: "A. the tetris is quite good and the 3D crystal feel is great". The glass of the blocks stays as it is in the picture. Drawing code: `falling-blocks/source/`.

## State on 2026-12-23, evening

**Film, done:** `falling-blocks/play.mp4` (23.5 s, 60 pictures a second). Live glass against the approved still: 0.64% average difference.

**Changed after the film, by the user's wish:**
- "can next block be more variant?": every waiting message has its own piece. Seven shapes from a shuffled bag, any turn, five pale tints (amber, rose, ice, mint, violet). The piece under Next is the one that will fall. Each kind of tool keeps its colour and has two or three shapes. Picture: `falling-blocks/crystal-next.jpg`.
- "can the main chat thread also look like crystal": the slate is replaced by one thick block of crystal. **A** dark and smoked, `crystal-a.jpg`. **B** clearer, more of the room, `crystal-b.jpg`. The difference is a few numbers (`SMOKE` in `a.js`). **To be chosen.**
- Tool rows are bars of glass in the colour of the tool. Prompt, Stop, Allow and Deny are glass. The bottom row is a bar of the same glass between two rails of bronze.

Contrast, measured in the pictures: body text at least 12 in A and 7.5 in B; Edit 6.1, Allow and Deny 5.7, −3 6.9.

**Not done:** the crystal and the new shapes exist only in the still. In the moving version the block has not been built or timed. The bag is written but does not drive the column yet. The film's own code is in `source-a2/film-version/` (with `live.js`, `glasslive.js`, `play.js` beside it).
**Times:** last measured before the film's last changes: 95% of pictures below 5.2 ms with one piece, 6.7 with two, 10.5 in compaction. To be measured again.
**Sound:** ready from another agent, not plugged in.

**Next:** 1. The choice, A or B. 2. Crystal baked into the live room, moving light on its edges. 3. The real theme: all controls, small windows, reduced motion, contrast, tools test. 4. Times, 95% below 10 ms including compaction.
