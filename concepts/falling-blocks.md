# Falling Blocks

**In one sentence:** heavy pieces of coloured glass sink into a tall well, one for every tool call, and the height of the stack is the context that is used.
The user said yes to the idea on 2026-12-23 ("tetris, yes"). Two pictures to choose from; the theme itself: see "State" at the end. A tool to work in: nobody plays, nothing can be lost, no points to chase.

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
The folk tune Korobeiniki in our own arrangement, a duet: the tune and a second melody of our own, slow for work and fast for a full context. Played by our own synthesis; the real instruments of the first tries are gone. Quiet when idle, off with one key.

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

## State on 2026-12-23, night

**Chosen by the user:** one thin sheet of smoked glass for the conversation, a second one for the prompt. The glass of the sheet and of the blocks is approved: `falling-blocks/crystal-sheet-4.jpg`, moving in `crystal-sheet-4.mp4` (6 s: a piece falls and lands, a highlight runs along the left edge, the reflections follow the pointer).

**Round the glass, chosen by the user:** B, the cabinet of glass ("let's use galss"): `falling-blocks/ui-b.jpg`. Rods and plates of glass, small clamps of steel, cool light. The other still, `falling-blocks/ui-a.jpg` (dark bronze, lacquer, warm light), was not taken.

There is no bottom bar any more. On a ledge stand: the model on a plate, effort as a tower of five cubes, the mode as a knob, tasks as cubes on a tray, Allow and Deny as two small keys, the limits as light in two tubes, Menu and ? as tabs. Letters: Saira Semi Condensed. The conversation keeps M PLUS Rounded.

## State on 2026-12-23, evening: the theme runs

In `src/themes/blocks/`, registered as a draft: it comes only when its name is asked for (`#blocks`, `--theme blocks`, `/theme`).

**How it maps:**
- A tool call is a piece. It hovers while the call runs and lands when the call is over.
- The height of the stack is the context: 16.5 rows are full. A pointer and a scale stand beside it. Compaction takes rows away.
- Next holds the messages that wait, and what lies there is what falls. Hold is what was put aside with Ctrl+S; small windows (900 x 600) do not show it.
- Each subagent has a small cabinet. A click opens that subagent.
- A request stands in the conversation with its answers. The two keys on the ledge stay small and unlit until then.

**Different from the game on purpose:** a board of 8 by 18, own shapes of 3 to 5 squares, own name and colours, no score and no playing.

**Music:** the duet, approved by the user (2026-12-23), 85 recordings with 11.8 MB. Three slow arcs at 108 beats and two fast ones at 142, with several versions of the joins, so that it tells a story and does not loop; A minor most of the time, also B, G, E, D and C minor. Work: the arcs. Wait and compaction: muffled. End of work: the last line of the tune, then long silence, now and then a quiet piece. Only the recordings that are needed soon are read, the first ones 1.5 s after the first click. Single files that are missing are passed over; when nothing can be read, there are only the short sounds.

**Where it is:** `assets/blocks/music/`, with `pack.json` and `player.js` in `src/themes/blocks/music/`. `music.js` tells the player work, wait, rest and idle, and fast: context over 80 %, or 9 calls within 20 s, and then for 24 s more; a compaction ends it at once. Composition and tools: `falling-blocks/play/sound/synth/` (on this computer only, not in git). Credits: `falling-blocks/CREDITS.md`.

**Short sounds over the music:** each takes the nearest note of the chord that is heard at that moment (`tune.js`; the player says it with `tones()`), as a purer bell, shorter and half as loud, a request at three quarters. The theme's own closing chime and its chord at the goal are left out where the music plays them. Without music they are as written in `score.js`.

**Goal reached:** all pieces turn clear for a moment and take their colours back, one after the other.
- **Compaction:** the big one, about three seconds: gaps close, rows clear from below, the rest drops with one deep note.
- **Error:** the piece loses its light and lands as grey glass. The tool row says why. Nothing shakes, nothing is "over".
- **Context nearly full:** no alarm. From 90% the label says "Context 92%, compacts soon".
- **Lost connection, limit reached:** the piece stands still, the label at the foot says it in words.
- **Idle:** nothing moves. In B the sun moves on, too slowly to see.

## Sound
The folk tune Korobeiniki in our own arrangement, a duet: the tune and a second melody of our own, slow for work and fast for a full context. Played by our own synthesis; the real instruments of the first tries are gone. Quiet when idle, off with one key.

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

## State on 2026-12-23, night

**Chosen by the user:** one thin sheet of smoked glass for the conversation, a second one for the prompt. The glass of the sheet and of the blocks is approved: `falling-blocks/crystal-sheet-4.jpg`, moving in `crystal-sheet-4.mp4` (6 s: a piece falls and lands, a highlight runs along the left edge, the reflections follow the pointer).

**Round the glass, chosen by the user:** B, the cabinet of glass ("let's use galss"): `falling-blocks/ui-b.jpg`. Rods and plates of glass, small clamps of steel, cool light. The other still, `falling-blocks/ui-a.jpg` (dark bronze, lacquer, warm light), was not taken.

There is no bottom bar any more. On a ledge stand: the model on a plate, effort as a tower of five cubes, the mode as a knob, tasks as cubes on a tray, Allow and Deny as two small keys, the limits as light in two tubes, Menu and ? as tabs. Letters: Saira Semi Condensed. The conversation keeps M PLUS Rounded.

## State on 2026-12-23, evening: the theme runs

In `src/themes/blocks/`, registered as a draft: it comes only when its name is asked for (`#blocks`, `--theme blocks`, `/theme`).

**How it maps:**
- A tool call is a piece. It hovers while the call runs and lands when the call is over.
- The height of the stack is the context: 16.5 rows are full. A pointer and a scale stand beside it. Compaction takes rows away.
- Next holds the messages that wait, and what lies there is what falls. Hold is what was put aside with Ctrl+S; small windows (900 x 600) do not show it.
- Each subagent has a small cabinet. A click opens that subagent.
- A request stands in the conversation with its answers. The two keys on the ledge stay small and unlit until then.

**Different from the game on purpose:** a board of 8 by 18, own shapes of 3 to 5 squares, own name and colours, no score and no playing.

**Music:** none in the project yet. The user has approved a new direction, a duet, and its recordings are being written. The older arrangement, "The Well", is not used any more. Until then there are only the short sounds of glass and steel.

**How the recordings come in:** the files go to `assets/blocks/music/`, `pack.json` and `player.js` to `src/themes/blocks/music/`. Nothing else has to change; `music.js` says what the player must be able to do. It hears work, wait, rest and idle, the number of subagents, and fast: context over 80 %, or 9 calls within 20 s, and then for 24 s more; a compaction ends it at once.

**The goal has a plate** on the roof of the cabinet (`aim.js`), only while there is one: what has to be true, and under it "Not checked yet", "Not yet: 2 of 48 tests still fail", or "Goal reached after 2 checks". Each check is a small glass cube, the one that held has a tick. A long goal ends after a whole word; a click writes all of it on the sheet. While the light gathers in the well it runs through the plate, and with the strike the plate turns green. The light stays in its edges and cubes, never behind the words (at least 7:1 at 1728 x 1117, 5.4:1 at 900 x 600). The next message after the end takes it away.

**Stop** is dark red glass at rest and bright only while there is something to stop.

**Goal reached:** the music gets one second to say when it gathers, holds its breath and strikes (`createGoal` in `pace.js`); it strikes 9.5 s after the goal at the latest, on the climax of an arc. Without music the same takes 3.5 s until the strike. `goal.js` is what the light does: a light runs up through the well, the rows glow from the lowest up while the room gets darker, half a beat is dark, then the whole stack flashes once from within, a white line runs up and splinters of glass rise inside the cabinet; after two seconds all is as it was. Only the light moves: the pieces, the pointer and the percent stay, because the context has not changed. A request, a stop or a compaction ends it at once. Reduced motion: one calm glow, and back. Strip: `falling-blocks/goal-strip.jpg`. Film with sound, 12 s: `falling-blocks/goal-music.mp4`.

**Not done:** a session with a real agent; Safari and Firefox; a real hidden tab (only imitated); listening on small loudspeakers.

**Letters (chosen on 2026-12-24):** the conversation in Saira Semi Condensed, code and the fixed names on the plates (small capitals) in B612 Mono, zeros and rarer letters of code from IBM Plex Mono; all as light in the glass. This replaces the letters named above.

**Trailer:** `falling-blocks/trailer-4.mp4` (on this computer only): one piece of work with a goal, 37 s, one take of the real page. The camera moves six times, only when the story turns, and is still in between; `camera-4.jpg` shows each move with its intention.

Pictures of the running theme: `falling-blocks/theme.jpg` (1728 x 1117) and `falling-blocks/theme-900.jpg` (900 x 600).

Checks in the browser: `falling-blocks/checks/`; `lib.mjs` says what they need from the environment (`DIR`, `S`, `CHROME`). Drafts, in the history of git until 5727476: `source-ui/` (cabinet), `source-a2/` (approved sheet), `source-a2/film-version/` (first film).
