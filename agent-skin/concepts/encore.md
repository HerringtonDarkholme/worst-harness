# Encore (working title)

**In one sentence:** late in a real rock club you write in the notebook on a flight case, the singer answers, and the words stand on a big old television that has just been wheeled onto the stage.
**Chosen by the user, 2026-12-23: layout D, the club**, with televisions. Current picture: `encore/layout-d4.jpg`. On D2 the user said "vibe is correct! [...] almost there", on D3 "for layout, good, the top of the tv looks too empty?"; D4 fills the top and moves nothing else. No code yet.
**Who:** the agent is the singer and poet, because its instrument is words. The band are the subagents. Everybody is invented: no likeness, no logos, covers, lyrics, melodies, Chinese words or real makes.
**Bands it honours:** built into the objects, and small surprises by chance: `encore-references.md`.

Other pictures: `layout-d3.jpg` (same layout, top still empty), `layout-d2.jpg` (television smaller, prism from the side), `layout-d.jpg` (first version, words on brick), `layout-d2-wall.jpg` (the eight corrections, still on brick, for comparison), `layout-c.jpg` (the studio, kept as a possible second place). `layout-a.jpg` and `layout-b.jpg` were rejected: "i want it photorealistic. real rock studio and club".

## Sizes, as in `layout-d4.jpg`
Big glass 67% of the width and 60% of the height, cabinet cut off at the left edge. Band, stack and amplifier in the right 28%. Flight case 16% of the height at the bottom, notebook a third of the width for two to three lines (a longer prompt lets the page grow upwards over the lower edge of the set). Prism 14% of the height, on top of the set. Left of it only two kinds of things, at most 8% high, so that the white beam passes above them: tape boxes and the cassette recorder. Prism and beam stay the brightest things up there, nothing bright stands right above the first line of text.

## Three kinds of televisions, three jobs
| Set | Job | How it behaves |
|---|---|---|
| **Big wooden set**, delivery strap, thin line of neon round the cabinet | The conversation | Warm phosphor letters on black-green glass, lines level, reflections only at the rim. No flicker, no rolling picture, no scan lines one can see in words |
| **Stack of sets on flight cases** | One set per subagent, name on tape, live picture of that player; one set for the tasks | Click = the big set switches softly to that conversation. Unused sets are off, never static noise |
| **Small grey portable on the amplifier**, about 1975, "Background" | The background command: name and last line of output | Upper knob = next command, with "1 of 3" on the glass; lower knob = full output, where "Stop this command" stands in words. Finished: one still line. Failed: in words, the edge of the picture bends once. Nothing running: dark glass |

They differ in size, case and place, so nobody has to read the label to know which is which.
**Subagents 1 and 2** have the two large sets, **3 to 6** smaller ones beside and above them, and a player each on the stage: guitar on the stool, bass, second guitar, tambourine. **From the seventh on** no more players: their sets are small, with name and colour, and the prism sends one bundle to them.
**Twenty subagents:** those that need you or have just changed take the six larger sets, the others form a wall of fourteen small ones without names, with "14 more" on tape. A click on the tape lists all twenty as plain text on the big set.

## Mapping: the other pairs that hold
| Agent | In the club | Why it holds |
|---|---|---|
| Main agent and subagents | Glass prism on the big set, an upright triangle seen from the front: one white beam in, one coloured beam for each working subagent, ending on their set | one becomes several |
| Prompt | Open notebook with a pen; grows over both pages | one writes in it |
| Speak instead of typing | Microphone on half a stand beside it | one speaks into it |
| Stop, Rewind | Keys of the tape machine; Stop is lit red only while the agent works | same words |
| Context used | Tape runs from the left reel to the right, "Context 63%" on tape | it fills as you go; Rewind gives tape back |
| Compaction | The leather bag of the tapes on the case: its zip runs shut, the colours of the prism run into white | what matters is kept, the rest is put away |
| Session, earlier sessions | Recording session; tape boxes on the big set, name on the spine, the last one pulled out a little. Click = open; more than three: a list on the big set | same word |
| Sound on, off | Small cassette recorder beside them, key down = on | it plays the sound |
| Effort | Knob of the amplifier, fixed stops, highest 11 | more gain, more power |
| Model | Type plate on the transformer that feeds the amplifier | machines have type plates |
| What a tool gave back | Yellow sticker at the end of its row; peel it off | something lies under it |
| Limits, time of this work | Red digits under the panel of the amplifier | a clock |
| Cost | Bank note on a hook | money |
| Other theme | Door ajar at the far left, warm light behind it | a door leads elsewhere |

**Left out, they would need an explanation:** mute = stop a subagent (a muted track plays on), takes = branches, guitar = model, a recording light (competes with Stop). Permission mode, limits, cost, folder, pull request and memory are plain words on tape ("Manual") or in Menu.

## Asking you
A request stands on the big set with its whole command and its answers under it. Allow and Deny are two small black footswitches at the edge; their lamps come on only while something waits, and the light show stands still meanwhile. Questions and plans: numbered lines, the brighter one is what Enter takes. Menu and "? for help" are tape strips on the case, always in the same place.

## First live version: what it needs
**Picture layers**, photographed separately, with hidden parts filled in and a depth picture (as in The Tree):
1. back wall with door, lighting bar and a dark place for the oil light; 2. band in haze; 3. singer; 4. stack of sets and flight cases; 5. big set with prism and neon; 6. amplifier and small set; 7. flight case with everything on it.
The generator gives 1586 x 992. `layout-d4.jpg` is 3140 x 1964, but only words and neon are drawn at that size, the photograph is enlarged. So layers 5 to 7 are made one by one at full size.

**Drawn by code:** all words, tape labels, knob scale, the pictures on every set.
**Real 3D, because one touches it:** reels, keys, the three knobs, footswitches, page of the notebook, prism.
**Light on top:** beams with haze, coloured patches on the sets, glow of the glass on the case, oil light, valves.
**Moves:** reels while the agent works; haze and oil slowly; a beam when a subagent starts or ends; one soft switch when the big set changes. Nothing else.

**The moving players, solved simply:** they move only on their small sets. A bluish, coarse 120-line picture at 12 frames hides what would look false at full size; two photographed loops each (playing, resting) of 6 to 8 seconds with changing order and pauses are enough. The players in the haze stay still, blurred, in moving light. The **singer** has four still poses from behind (at the microphone, reading the sheet, listening, turned to the band); he changes pose only when the light dips for a moment, and breathes by a movement of one or two pixels. If that breathing looks false, leave it out.

**Can wait:** eras, lorry, surprises, music beyond one bed of sound, studio as second place.
**Eras:** later, three or four at most, changed only inside the compaction scene; each needs its own plates. They say nothing about the state.

## Liquid light, voice, moments
**Oil light:** large but weak and blurred, over the back wall at the right, never behind words. Still when idle, about 20 seconds for a bubble to cross while working, up to four subagent colours. Never faster with more tokens, no flicker. Reduced motion: still pictures that fade.
**Voice:** short, dry, clear; one image at most, then the facts. Errors, commands and requests are always plain. "The clock left before the letter did. The timer now starts when the request leaves." / "Still failing, 2 of 14, same line as before. I am reading the log."
**Moments:** loading = the tube warms up from a dim glow. Task done = small and changing: a last chord, somebody claps at the bar. Goal reached = the encore, rare: all sets, all colours, applause. Compaction = the band drops out to one instrument, the colours run into one white beam. Error = a string gives way softly, the edge of the picture bends once, never through words. Lost connection = beams out, words stay.
**Music:** three finished pieces that the user made, cut between phrases and put together anew each time (encore/music.js in the theme). Work = the main piece; nothing to do = now and then the quiet one; a request = it holds back until it is answered; compaction = calmer; task done = its last chord; goal reached = the finale. The short sounds are our own, tuned to the recordings. One switch. Everything heard can also be seen.

## State of the live version
In the project as a draft theme. All things in the room have a job (see `encore-references.md`). A reached goal was seen and measured with the real music: the answer within a beat, the room sinks while it gathers, silence and the darkest moment together, light and strike together about 7 seconds after the goal. Stop during the gathering: silence at once, the light is back within a second. Sound off during the gathering: the light goes on by its own clock to its end, and no finale comes late. Checked: every thing with a real mouse; requests with real presses (too early, on, between, long ones opened to their end) in five windows from 900x600 to 2200x900; 2008 tool calls and each of 46 parts broken on purpose; theme change with half-typed text; reduced motion; music files missing or broken. One picture at 3456x2234 takes 4 to 5 ms, 95 % under 7.5 ms. The glass is a kept picture of the words; it is drawn anew when `mesh.userData.drawn` of a block rises (test/glass.test.mjs), because the engine sends single lines without a new version of the map. The look is approved as a whole: room, light, haze, the six players, the lizard, the notebook, the plate. Pictures: `encore/live-7*.jpg`, film: `encore/encore.mp4`.

**The plate is final; do not change it.** It is a thing made and photographed in Blender (`art/encore/plate.py`, started by `plate.sh`); the words stand only there. Its light was measured on the things beside it, and that is the way for every new thing on the table (brightness 0 to 255 on screen, mean and brightest 1 %):

| Thing | mean | brightest 1 % | colour there |
|---|---|---|---|
| Plate with its pane | 56 | 144 | 181 138 77 |
| Leather bag | 40 | 81 to 97 | 130 91 41 |
| Zip of the bag, the same metal | 61 | 118 | 152 112 56 |
| Notebook, edge of the cover | 81 | 152 | 187 145 93 |
| Notebook, edge of the pages | 104 | 146 | 172 141 101 |

Third line 4.5 to 1, "Here sat" 3.9 to 1, at the bright parts of the letters. One large soft warm lamp above the table, no hard lamp; old brass is rough and brown gold. Small and blurred, the notebook must be seen first.

## What is weak
- When a request is very long, the engine writes it small (about 12 points at 1728x1117), also in a large window.
- Real sets were never this wide and flat. Believable at a glance, wrong for someone who knows them.
- The large glass leaves the band little room: the singer carries the stage. He stands still.
- The titles of the older sessions stand upright and small; pointed at, they are written large.
- At 900x600 the portable shows two short rows of a command and nothing of what it says; the list has all of it.
- The third line of the plate is exactly at its limit of 4.5 to 1.
- Allow and Deny are below 3 to 1 on purpose while nothing is asked, and about 8 to 1 when something is.
- Queue, MCP servers and cloud have no thing of their own; they are plain words in Menu.
- The singer will always be compared with a real one: check each new picture for likeness.

**Which way into the goal:** the one of `finale-transition-2`. The other is four .ogg files and a pack.json that belong together.

**Where the pictures come from:** `encore/CREDITS.md`; prompts, originals and scripts: `encore/play/pictures/` (not in git).

## The film for sharing
- Close views: whole lines can be read, or so close to a thing that no text is in view.
- At the request the question and the command stay in view while the hand goes to the switch: reading before allowing is the point.
- It ends on a reached goal, with the finale and its transition; the light of the club follows the four moments (`show.js`).
- Made: `encore/encore-share.mp4`, 41 seconds, 1920x1080, 60 pictures a second, 17 MB, -16.0 LUFS. The conversation, close (0 to 6) / the two small sets, close (to 9.4) / the request, whole room, 4.5 s to read before the press / compaction / goal at 23, the breath at 28.4, the strike at 28.8 / singer, piano and drums, close (33.5 to 37) / whole room. No dark set in a close view of the finale: it looks as if something went out. Script: `encore/play/film/film2.mjs`, started with CLOSE=33.48,37.01.
