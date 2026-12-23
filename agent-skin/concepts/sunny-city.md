# Sunny City

**In one sentence:** a coast city of the 1980s at the hour when the neon comes on, seen over the shoulder of the main character; each helper is a person somewhere in town, and you fly over the roofs from one to the other.
Status 2026-12-23: design and pictures, nothing built. The user on C, D and the flight: "vibe is correct, C may be good?" **So C is the main scene, refined in `sunny-city/layout-c2.jpg`; D waits.** Build order of the themes: Pixel Quest, Encore, Falling Blocks, then this one.
Wanted: "a proper 3D like gta6" with a "vice city vibe". A homage to GTA, and since "give shooter game to GTA" also the shooter theme. Own city, people, cars, signs; no name, logo or picture of a game.

**Look:** a screenshot of a big open-world game of today: real materials, wet street, linen, chrome, glass, haze. Third-person camera a little behind and above the main character. Pink and turquoise, pastel hotels with real neon tubes, palms, magenta and orange sky, white suits, wide lapels, holiday shirts.
**Not Night Shift:** never black, no rain, no driver's seat; warm, open, colourful, and one stands in the street.
**Limits:** targets only. Nobody holds a weapon, nothing points at a person. No shots to fire, no score, no blood, no crime, no police.
**Fonts, proposed:** a clear humanist sans for text, a real monospace for code; signs in the letters of a sign painter. **Music:** our own, in the spirit of 1980s synthesizers, one station per model; it comes from the radio in the scene.

## Two layouts
| | C: On the seafront (`sunny-city/layout-c.jpg`) | D: The safe house (`sunny-city/layout-d.jpg`) |
|---|---|---|
| Place, camera | Street by the beach, the wall runs from the right into the depth | Penthouse with open terrace, the wall runs from the left into the depth |
| Text | Painted on the lit side wall of a white hotel | Printed on one huge sheet on the planning wall |
| Your message | On the awning under the wall | On a strip of paper under the sheet |
| Subagents | Woman at her car, name on the number plate; man on the terrace, name on the chair | Both at the table and on the sofa, names on a brass plate and a folder |
| Tasks | Round city map at the lower left | The model of the city on the round table |
| Model, commands | Radio on the low wall; the menu board of the cafe with its wheel | Radio and wooden wheel on the table |
| Mode, Allow, Deny | Lever on the street cabinet, two tiny buttons at its side | Lever box on the pillar, two tiny buttons under it |
| Effort, tests | Coin telescope at the rail, looking to the range on the beach | Big scope on the terrace, looking to the range at the pool |
| Context | The sun on the sea, plate on the lamp post | The same, plate on the rail |

`sunny-city/flight.jpg` shows the moment in the sky between two people. **Layouts A and B (comic illustration) are rejected as the look of the theme;** A's slanted panels may come back for the loading scene only.
**C2, the picture to build from:** the wall is 59% of the height and 69% of the width and nearly frontal, so the lines run almost level; the awning is deep enough for two lines, your words begin at its left. One guest instead of a crowd, the main character at the left edge covers nothing, the range is nearer, the wheel shows commands, skills, files, sessions, settings, search, tasks and tool servers. The hotel is called Solvanda: "Lumarina" was too near to Lumara Resorts, a real hotel company in Florida. D is for `/plan` and compaction, later.

## What stands for what
| Agent | In the city | Holds? |
|---|---|---|
| Switch to a subagent or session | The camera rises over the roofs and comes down at the other person | Yes, the star |
| Subagents | People at work, name on a real thing beside each; more than two: "+2 more" opens the sky | Yes |
| Tests | Targets. Edge-on = not run, facing = running or failed, flat = passed; the number stands beside | Yes. A fixed bug is the same thing, no second object |
| Permission mode | Fire selector with four stops: safe = Plan, single = Manual, burst = Accept edits, auto = Auto. The word always beside it | Yes, stop for stop |
| Effort | Zoom of the scope, five clicks | Yes: closer = looks more carefully |
| Commands and skills | Selection wheel at "Menu", the eight used most; typing filters all others | Partly, "/" stays the full list |
| Slash commands | Cheat codes: typed words that work at once | Yes, but nothing to show |
| Model | Radio stations, the name on the scale, own music | Yes |
| Context | Time of day: late afternoon = empty, sunset = about 63%, full neon night = nearly full. The number always beside it | Yes |
| Compaction | Sleep in the safe house, a new morning, then afternoon as the work begins | Yes: one wakes up with the main points only |
| `/clear` | The wall is painted over, a new sheet is hung | Yes |
| Tasks, plan | Route on the city map, done stops are filled | Yes |
| Task done | Two big neon words, "Task done" | Yes, for tasks only, not for each reply |
| Stop | The red street sign, lit only while there is something to stop | Yes, exact |
| Cost | Price on the menu board | Weak: in the game money is good, here it is spent. Not in the pictures |
| Failures in a row | Stars on a hotel sign | Weak: five stars also mean a good hotel. Only with "3 failures in a row" beside them. Not in the pictures |
| Branch, worktrees | Garage doors with the branch on them | Only shown, the engine cannot change them yet |

**Sun, not magazine, for the context:** "Context 63%" counts what is used, a magazine shows what is left. Reloading loses nothing, compaction does.
**No match, so plain words on real things:** usage limits ("5 hours 38%, until 14:00") on the lamp post, queue ("2 waiting") at the end of the awning, background commands under it, everything else in the Menu.

## The flight
1. Press a person: the name lights up. 2. **Up, 0.5 s:** the camera leaves the street, roofs, neon and coast open below. 3. **Across, 0.4 s,** to the other place; a subagent is some streets away, another session another district. 4. **Down, 0.5 s:** that person from behind, in their own place, their conversation on *their* wall. "Back" and "Stop" stand there; words typed there go to the main agent, and the screen says so.
- Stay at the top and the sky is the list: every subagent and session with name, state and who asks.
- You can type during the flight, any key lands at once. 1.4 s the first time, 0.6 s after that; reduced motion: a plain cut. Nobody is flown anywhere unasked.

## Asking, tools, moments
- **Permission:** the whole command stands on the wall, under it Allow, Always allow with the exact rule, Deny; the two tiny buttons light up. Questions and plans: lines on the wall, clickable.
- **Tool call:** one painted stripe, the next rolls over it. Read and search: the scope turns. Shell: the needle of the radio trembles. Web: a small plane with a banner. Skill: its segment of the wheel stays lit. Commit and push: a photograph, a car drives off. No shot sounds.
- **Loading:** dusk, the neon tubes flicker on one by one. **Tests pass:** the last target falls. **Error:** one tube flickers, a plain line with "Try again". **Lost connection:** the radio hisses. **Goal:** fireworks over the bay.

## How it would be built, honestly
A live city of this quality does not run in a browser, not at 10 ms a frame and not at 50. **What fits is the way of The Tree and Tiny Town: finished pictures in depth layers, real parts on top.** The camera can sway and follow the hand by about 3 degrees and half a metre. Turning round or walking is not possible: it looks 3D, it is not a world.

**Built first, and nothing else before the user has judged it:** C at sunset, one flight to Explore and back. Real session text on the wall, prompt on the awning, Stop. No times of day, no other places, no effects. If it does not feel like the picture, it stops there.

**Layers of C2, far to near** (each painted complete behind the next one, so that nothing tears when the camera moves):
| # | Layer | Moves |
|---|---|---|
| 1 | Sky with the sun | Clouds drift, by shader |
| 2 | Sea and skyline | Glitter |
| 3 | Beach | Still. The seven targets on it are real 3D, they turn and fall |
| 4 | Palms, each alone | Leaves by a wind map |
| 5 | Hotel: a flat wall and a round corner, real shapes with the picture on them | Text, tool stripe and the light of the neon are live on the wall |
| 6 | Neon tubes, sign, lamps: only their light | Flicker, now and then |
| 7 | Awning, a real shape | Prompt is live; the hem moves a little |
| 8 | Terrace with plants, tables, blackboard | Candles. The wheel turns |
| 9 | Review at his table; Explore at her car, each alone | Breathe, turn a page, look up: short films or a mild warp |
| 10 | Wet street | Mirror of the layers above it, by shader |
| 11 | Lamp post, rail, telescope, city map, Stop | Real 3D or cut out; route, plate and lever are live |
| 12 | Low wall with radio, cabinet, Allow and Deny | The same |
| 13 | Main character, from behind | Shifts his weight |

**For the flight:** one picture from above in four layers (clouds, palms and roofs, streets, sea) and one place for Explore: the jetty with her car and a boat shed whose wall carries her conversation. Up: C moves down out of the frame while the city from above comes through thin cloud with motion blur. Down: the same the other way.

**One person, alike in all pictures:**
- For each person one sheet first, before any place is painted: front, back, side, three-quarter, face large, clothes, on plain grey in neutral light. It is the only source; every later picture gets this sheet along, never an earlier scene.
- Fixed marks one knows at 60 pixels: main character = cream linen suit, dark curls, bare wrist with one bracelet; Explore = turquoise blazer, dark curls, white trousers; Review = coral shirt, grey beard, glasses. Clothes never change, also not with the time of day.
- People are painted alone on grey and put into the place as their own layer; the light of the place comes by shader. So one figure serves all times of day, and the place can be made again without them.
- The main character is seen from behind only, others from one side. Seven more people at most; names of subagents are put on them in a fixed order, so the same kind of agent is the same person.
- Small figures come out better from an enlarged cut-out: C2 was made whole first, then in parts at double size (3172 x 1984), joined where a real edge is. The same way gives the layers their sharpness.
- Every new picture is laid beside the sheet and checked by eye at full size: hair, collar, hands, age.

**Later:** times of day (three or four pictures of each place that blend, neon as its own layer), more places, D, effects, music.
**Cost, a guess, nothing measured:** 15 to 30 MB per place with all times of day. Frame time is mostly large textures; to be measured with the first place.

## What could tire, what is weak
- Magenta for hours: the wall is calm, evenly lit and the brightest thing; neon only at its edge, the sky grows quieter while you read.
- **Expectation:** a picture like this promises a city to walk in. We give a window with depth and a flight. That is the greatest risk.
- **The same people at every time of day, from every side,** made by a generator: hard to keep alike. A few people, fixed places.
- Targets need the output of a known test runner; for others one large target falls or stands.
- **C2 is flatter than C:** the level lines are paid for with depth. The camera may stand a little to the side at rest and turn to the wall while one reads.
- The pictures: words of the conversation and the prompt are set by a script into the painted surface, all other words by the generator. The sheet in D is only 58% of the width.

## Decision: camera
The user, 2026-12-23: combine both. At rest the camera stands behind the character as in `layout-c.jpg`; when one reads or writes it turns gently to face the wall as in `layout-c2.jpg`, and back after a while without input. Never while a permission waits.

## State of the live build, 2026-12-23: paused
Encore and Falling Blocks come first. No code is written, nothing has run in a browser, nothing is in `src/`. The turn of the camera is worked out on paper only.

**Pictures** in `/private/tmp/claude-501/s/856395707829/scratchpad/sunny/live/art/` (a temporary folder, not in git). Prompts: `<name>.txt` with `head.txt` and `cut.txt` before it, references `ref-*.png`, results `w/<name>/<name>.png`.
- Made, 6 of 21: `man`, `car` (with Explore), `review` (with table and chair), `corner` (wall, radio, help sign, cabinet, answer box), all cut out with real transparency; `pano` (sky, sea, sand, 2172 x 724), `facade` (five storeys, straight on). Plates are blank, so labels can be live. Looked at once, small: good, photographic; edges and hands not yet checked at full size.
- Not made, 15: `palm1`, `palm2`, `fronds`, `cafe`, `plaster`, `tiles`, `map`, `scope`, `lamp`, `table`, `plants`, `flowers`, `board`, `stop`, `cloth`. Their prompts are written.

**Layout, in metres** (x along the wall, z towards the camera, picture 16:10):

| | At rest | Reading |
|---|---|---|
| Camera x, z | 11.8, 19.6 | 5.1, 25 |
| Turned to the left | 16 degrees | 0 |
| Half height of the view (tangent) | 0.40 | 0.32 |
| Wall across the window, about | 31 to 99 % | 30 to 98 % |

- Wall 17.5 x 9, its lower edge at 3.2; eye at 2.2 in both places. Low, so cut-out pictures stand well and the character's head is in sight.
- **Found:** one rigid room cannot give both pictures. The camera has to move about 7 m to the left, and the character 4 m before it would then cross the wall.
- **Way out:** the hotel, terrace and palms are one real room with real depth. The near things (character, map, telescope, Stop, corner) have a place of their own for each view, tied to the edges of the window, and go from one to the other with the camera. The sky turns less than the camera, or the sun is hidden by the hotel at rest.
- Real shapes: wall, round corner, awning, neon tubes, ground. The wet ground mirrors the room, drawn a second time at half size.

**Next step:**
1. `run.sh <name> "<ref>" cut|plate` for the 15 missing pictures, at most four at a time (the pairs are in `all.sh`).
2. Own copy of the project after the pattern of `scratchpad/pixel/live/page.py`; the room above; the words with `createText` on the wall.
3. Film of 6 s of the turn. It decides whether the idea works. To look at first: do the near things seem to slide, does the ground slide at the kerb, do the cut-outs look pasted on, can the words be read during the turn.
