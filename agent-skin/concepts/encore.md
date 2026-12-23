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
| Compaction | Many tracks mixed down to one on a fresh tape | same purpose, same loss of detail |
| Session, earlier sessions | Recording session; tape boxes on the big set, name on the spine, the last one pulled out a little. Click = open; more than three: a list on the big set | same word |
| Sound on, off | Small cassette recorder beside them, key down = on | it plays the sound |
| Effort | Knob of the amplifier, fixed stops, highest 11 | more gain, more power |
| Model | Type plate on the amplifier | amplifiers have models |
| Kinds of tools, skill in use | Pedals with names, lamp on while it runs; a skill is one more pedal | on means on |
| Queue | Loose pages under the notebook | next pages |
| MCP servers | Patch cables; loose plug = not connected | connection |
| Cloud session | Lorry outside, lights on | work done elsewhere |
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
**Music:** own only: combo organ, warm electric piano, clean guitar with reverb, brushed drums. Idle = hum of the amplifier. Each subagent adds an instrument; no singing, no loops, long rests, at most one small fill in a few seconds. Quiet by default, one switch. Everything heard can also be seen.

## What is weak
- The hand truck is out of the picture; only strap and neon are left of the Dire Straits nod.
- Real sets were never this wide and flat. Believable at a glance, wrong for someone who knows them.
- The large glass leaves the band little room: organ player and drummer are small and half hidden, the singer carries the stage.
- Wood and carpet got finer structure by script: better, but no replacement for real photographs. The front of the amplifier and the flight case still look a little drawn at full size.
- The names on the tape boxes are small, about 12 px on a screen 1570 wide; they need a larger form when the pointer is on them. The five upright boxes have no names and no job.
- No listeners on a balcony: behind the boxes they looked like figures standing on them.
- Small windows: the big set alone, everything else at the edge. Not drawn yet.
- Which reel means "used" is not self-evident; the words "Context 63%" must stay.
- The singer will always be compared with a real one: check each new picture for likeness.
- Rough contrast in the picture: reply 13 to 1, Stop 5.5, all other labels 4.8 or more, Allow and Deny below 3 on purpose. Motion, sound and small windows are not tested.
