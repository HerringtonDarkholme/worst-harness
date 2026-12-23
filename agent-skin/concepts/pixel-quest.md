# Pixel Quest

**In one sentence:** you stand in a world of blocks, tool in hand, and your work is written on the wall before you.
A bow to Minecraft that a player recognises in one second (user, 2026-12-23, on the first pictures: "does not look like minecraft at all, please redesign").
Status: **the user chose layout D, the shore** ("i love" it, 2026-12-23). Corrected still: `pixel-quest/layout-d2.jpg`. The live version is being built. C, at home, was not chosen; it can be a second place later. `layout-a.jpg` and `layout-b.jpg` are **rejected** (small bricks, fur, a storybook side view).

**Look:** one block size, textures of 16 x 16 hard pixels, seen through your own eyes, arm and pickaxe at the lower right. Grass, planks, logs, torches, chest, bed, square sun, flat clouds, box-shaped animals. Simple blocks, beautiful light: low sun, soft shadows, torch glow, reflections.
**Own work:** every texture, animal, icon and letter is drawn in our code. No files, logo, name or characters of the game.
**Fonts:** labels in a pixel face (own 5 x 7 letters in the pictures; for Chinese and Japanese propose DotGothic16 or Fusion Pixel, open licences, to be checked). Text and code never in pixels: National Park and Sometype Mono, with the fonts for Chinese and Japanese that Season has.

## Two layouts, both drawn by three.js in real blocks
| | C: At home (`pixel-quest/layout-c.jpg`) | D: The shore (`pixel-quest/layout-d.jpg`) |
|---|---|---|
| Place | Inside your torch-lit house, straight before the wall | On the beach under a cliff, looking a little to the right |
| Text | Glowing ink on dark blocks, right, 61 % of the width | Dark ink on pale rock, left, 61 % |
| World | On the left, through the open side: meadow, wood, sun | On the right: sea, low sun, islands |
| Mood | Dark, warm, sheltered | Bright, wide, golden |
| Contrast in the picture | Text about 11:1, labels 5.2 and more | Text about 8.5:1, labels 5.1 and more |

The post between text and world carries Context, Stop, Allow, Always allow and Deny. The strip at the lower edge is the same in both.

**What d2 changed:** the wall is seen almost straight on and the text has 62 % of the width; the torch stands behind the post, away from the words; the words lie in the blocks and take their light and grain; six animals differ in face, ears and posture, the rest is "+2 more"; "Tasks 2 of 4" stands above hearts and food; pixel letters sit on whole pixels; chest and furnace stand together at the foot of the wall.
**Measured in the picture:** text on the rock 7.4 and more, labels 5.3 and more. "-3" in the row of an edit has 6.2, as a label.

## Agent = in the world
| Action (numbers from `actions.md`) | Object |
|---|---|
| 1 Write; 25, 26 `!` and `/` | The chat line at the lower left. `/` opens the commands there, as every player expects |
| 2 Queue | Waiting messages stand above the chat line like older chat; a click takes one back, "Send now" beside it |
| 3 Stop | Lever on the red lamp. The lamp is lit while the agent works |
| 9 Scroll, newest | The words run over the wall, the blocks stay; "Newer text" on the lowest course |
| 10 Tool calls | A course of planks in the wall. The nine slots are the kinds of tool: Read, Search, Edit, Shell, Web, Skill, Subagent, Tool server, Menu. The one at work is raised |
| 11 Subagents: count, open, stop | Tame animals with name tags. A click opens the conversation on the wall, with Back and Stop |
| 12 Tasks | The green bar, "Tasks 2 of 4". Task done = notice at the upper right |
| 13 Copy, links | "Copy" small at the corner of an answer or code |
| 14 Permission mode | Word in the chat line. In its list: Plan = Spectator (look, touch nothing), Auto = Creative |
| 15 Model | What the pickaxe is made of: Opus gem, Sonnet iron, Haiku stone; name on its card |
| 16 Effort, fast, thinking | The enchantment line on the same card, "Effort: High"; fast = a second line |
| 17 Context, compact | The day: 63 % used = the sun that far down, and the sign. The bed = compact |
| 18 Limits, cost | Hearts = 5 hours, food = 7 days, always with the number. Cost in the menu |
| 19 Changes | Green and red cubes, one per line, up to 20; more are scaled. A click opens the diff |
| 21 Sessions | The chest: one item for each, "New session" first |
| 23 Background commands | Furnace: burns while one runs, number on a sign |
| 24 Attach | Item frame at the chat line |
| 20, 22, 27 Rewind, folder, branch, pull request | Menu, and a line at the foot of the wall |
| 28, 29 Lost connection, limit | Torches go out, one line says why, "Try again" |
| 30 Help, menu | "? for help" in the chat line; the last slot "..." |
| 40 Theme | The portal |

**Left out, because forced:** manual = Survival (it does not ask you anything there); bed as the way back (it already means compact); enchanting table (the card says it at once); one block for every file (blocks are too large).

## Asking (rare, so quiet)
- **At rest** Allow and Deny are two stone buttons, the smallest things in the picture, unlit.
- **Permission:** the whole command stands on the wall. Under it three lines: Allow, Always allow with the exact rule, Deny. The buttons light up; nothing else moves.
- **Deny and say why:** words in the chat line when you press Deny are the reason.
- **Question:** two to four lines on planks, clickable; several choices have their own Send; own words in the chat line.
- **Plan:** numbered lines, then "Start work" and "Keep planning".

## Effects, under a second
Read: the book opens. Search: the spyglass comes up, a lamp runs along the land. Edit: one swing, the cubes land in the row. Shell: cracks spread over a block, **only** when the progress is known (31 of 58 tests), else the slot just nods. Web: a bird leaves. Commit: a torch is set on the path. Error: a few crumbs fall.

## Moments
- **Loading:** the world appears chunk by chunk. **Goal:** fireworks over the house at night.
- **Compaction:** dusk, you lie down, the screen dims; a new morning in a newly composed land. The summary stands on the wall.
- **Sound:** soft steps, wood and stone, own sparse piano. Quiet when idle.
- **Easter eggs, by a hidden growing chance:** Clawd as a box-shaped animal; a pig with a saddle passes; a square moon with a face; the submarine of Abyss far out.

## Light and speed
The light of sky, sun and torches is worked out once on the graphics card for each place (about a second); then only the sun's shadow, water and torches move. The pictures use 64 passes for soft edges; the theme has to do with one, so edges and shadows will be a little harder. The code of the pictures is in `pixel-quest/source/`, a study to build from, not yet a theme.

## Time of day = context
| Context used | Hour | Light |
|---|---|---|
| 0 | Morning | cool, long shadows |
| about 30 % | Noon | high sun, pale sky |
| about 60 % | Golden hour, as in the picture | low sun beside the post |
| about 80 % | Dusk | sun in the sea, torches come on |
| 95 % and more | Night | moon, stars, torches |

The sun moves on softly and never jumps. Compaction = the bed: the screen dims, then a new morning on a coast composed anew from parts (rocks, arch, lighthouse, jetty, house, sandbank, boat).

## Order of work
1. Done: the user chose D; still d2. 2. The shore live, 10 ms a frame, all of level 1 clickable, all hours at 7:1. 3. Tools test, small and large windows, Chinese and Japanese, reduced motion. 4. Into `src/themes/pixel/`, entries in the shared files. 5. The user looks. 6. `THEMES.md`.
