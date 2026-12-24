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
| **Big wooden set**, delivery strap, thin line of neon round the cabinet | The conversation | Warm phosphor letters on black-green glass, a slightly curved picture tube with lines, slot mask, a soft glow round letters and a short afterglow (tube.js, "Real set", chosen by the user). The room is reflected only faintly behind words. It warms up once when the theme opens, about a second, and shivers once when the session changes; typing waits for neither. No flicker; with reduced motion all of it stands still. Clicks and marking follow the curve |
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
**Moves:** the people, the things one touches, haze and oil slowly. Nothing loops in a way one can see, and nothing quick happens beside the words.

**The people:** see "The living stage" below.

**Can wait:** eras, lorry, surprises, music beyond one bed of sound, studio as second place.
**Eras:** later, three or four at most, changed only inside the compaction scene; each needs its own plates. They say nothing about the state.

## Liquid light, voice, moments
**Oil light:** large but weak and blurred, over the back wall at the right, never behind words. Still when idle, about 20 seconds for a bubble to cross while working, up to four subagent colours. Never faster with more tokens, no flicker. Reduced motion: still pictures that fade.
**Voice:** short, dry, clear; one image at most, then the facts. Errors, commands and requests are always plain. "The clock left before the letter did. The timer now starts when the request leaves." / "Still failing, 2 of 14, same line as before. I am reading the log."
**Moments:** loading = the tube warms up from a dim glow. Task done = small and changing: a last chord, somebody claps at the bar. Goal reached = the encore, rare: all sets, all colours, applause. Compaction = the band drops out to one instrument, the colours run into one white beam. Error = a string gives way softly, the edge of the picture bends once, never through words. Lost connection = beams out, words stay.
**Music:** three finished pieces that the user made, cut between phrases and put together anew each time (encore/music.js in the theme). Work = the main piece; nothing to do = now and then the quiet one; a request = it holds back until it is answered; compaction = calmer; task done = its last chord; goal reached = the finale. The short sounds are our own, tuned to the recordings. One switch. Everything heard can also be seen.

## State of the live version
In the project as a draft theme. All things in the room have a job (see `encore-references.md`). A reached goal was seen and measured with the real music: the answer within a beat, the room sinks while it gathers, silence and the darkest moment together, light and strike together about 7 seconds after the goal. Stop during the gathering: silence at once, the light is back within a second. Sound off during the gathering: the light goes on by its own clock to its end, and no finale comes late. Checked: every thing with a real mouse; requests with real presses (too early, on, between, long ones opened to their end) in five windows from 900x600 to 2200x900; 2008 tool calls and each of 46 parts broken on purpose; theme change with half-typed text; reduced motion; music files missing or broken. The canvas has up to 8.3 million pixels and steps down to 75 and 50 % on a slow machine; at each step the lines fall on whole pixels. One picture at 3456x2234 with the tube takes about 6.6 ms, 95 % about 8; the picture in which a request appears about 9, 95 % about 11, the first one of a session up to 18. These times are for pictures drawn back to back and serve to compare two versions. At the calm pace of the screen the chip clocks down and one picture takes 12 to 17 ms; what counts is that none is left out (0 of 600 at 60 a second, single requests included). The glass is a kept picture of the words; it is drawn anew when `mesh.userData.drawn` of a block rises (test/glass.test.mjs), because the engine sends single lines without a new version of the map. The look is approved as a whole: room, light, haze, the six players, the lizard, the notebook, the plate. Pictures: `encore/live-7*.jpg`, film: `encore/encore.mp4`.

**The plate is final; do not change it.** It is a thing made and photographed in Blender (`art/encore/plate.py`, started by `plate.sh`); the words stand only there. Its light was measured on the things beside it, and that is the way for every new thing on the table (brightness 0 to 255 on screen, mean and brightest 1 %):

| Thing | mean | brightest 1 % | colour there |
|---|---|---|---|
| Plate with its pane | 56 | 144 | 181 138 77 |
| Leather bag | 40 | 81 to 97 | 130 91 41 |
| Zip of the bag, the same metal | 61 | 118 | 152 112 56 |
| Notebook, edge of the cover | 81 | 152 | 187 145 93 |
| Notebook, edge of the pages | 104 | 146 | 172 141 101 |

Third line 4.5 to 1, "Here sat" 3.9 to 1, at the bright parts of the letters. One large soft warm lamp above the table, no hard lamp; old brass is rough and brown gold. Small and blurred, the notebook must be seen first.

## The living stage
Part of the theme. Scripts and tests that were used to make it: `encore/play/alive/`; films: `encore/alive-1.mp4` (the band), `encore/alive-2.mp4` (band and things).

**People.** The music leads: every recording has its strokes written down, and hands, sticks and heads follow them; without sound an inner clock does the same.
| State | Singer | Band |
|---|---|---|
| Work | sings, breathes, shifts his weight; now and then he steps back from the microphone | plays the recording that sounds |
| Idle | takes the hand from the microphone; a sip of water after 25 to 85 seconds, then every 50 to 160 | rests, tunes |
| Request | holds, looks over his shoulder at you | holds, heads up |
| Goal | gathers, breath (everybody still), strike | the same, sticks up in the breath |

The singer is one photograph taken apart: body with bones, heads, arms and microphone, each in the light of the lamps and of the prism. The small sets of subagents show the same two players moving.

**Small things have material too** (`models/tubes.js`, `display.js`, `pedal.js`, `strip.js`, `menu.js`)
- The small sets have bulged glass that mirrors the hall. Each stands elsewhere, so each sees another part: the door on another side, cut off or missing, the lamps higher or lower. `SIGHTS` holds these places. While a set shows something, almost nothing is mirrored.
- A set that is switched off goes on glowing for about ten seconds. When it is switched or pressed it gives at most one point and is still after half a second.
- The sets fill from the case upwards, so none hangs in the air.
- Each strip of tape has its own life: cloth or paper, stains, a thumb, rubbed letters. Every label measured on screen is at least 4.6 to 1, the red ones (`RED_INK`) too; measure again after a change of paper or ink.
- Allow and Deny are enamelled switches, dark and small at rest (5.7 and 6.0 to 1); only a request lights their lamps.

**Small life, by chance, never on a schedule:** a stagehand with a cable or a woman with a guitar case walks past at the back (first after 70 to 270 seconds, then every 150 to 570); the jacket slips a little. Nobody has to notice.

**Things are models, not pictures.** One module each in `models/`, all with the same light, haze and camera as the photographs around them:
| Thing | What it does |
|---|---|
| Prism | Calculated refraction. The full fan of colours always leaves it to the right through the haze and lies on singer, band and sets; for each working subagent one beam gathers out of it and ends on its set. Turn it by hand: the light goes elsewhere, it returns to its place. A click only turns it and flashes; a click on a beam opens that subagent |
| Knob | Real body with its own light; falls into its steps |
| Foot switches | The cap goes down, the box gives a little, the lamp shines on the lacquer. Also when the answer comes from a key |
| Tape machine | Reels with thickness, wound with as much tape as the context has used; the tape runs between them; keys go down with their words; Rewind runs back fast, the needle swings |

| Notebook | A curved page with rules, the words lie on them; the page turns when a prompt is sent; the pen lies on the page while nobody writes and beside the book while one does. A prompt that is too long for both pages is written on the big set |
| Bag | Zip opens under the hand, further when pressed. Compact |
| Recorder | Tape "Sound". On: one key down and lit, the cassette turns. Off: all dark and still |
| Television knobs, three buttons on the big set | Give under the hand, fall into the next notch, go in |
| Tape boxes, sleeve, record | One mesh, `shelf.js`, seen from the same place as the prism (2350 points away). See below |

**The row on the set.** The present session is the box on top with its lid open; two more lie under it, older ones stand beside them, as many as there is room for (three at 1728x1117, five at most); all others are in the list of sessions. No box without a name. A name uses the whole label, gets smaller before it is shortened, then ends at a whole word; standing boxes have two lines. Under the hand a box comes out; a click, or a pull of 64 points, opens it, less lets it slide back. While something is dragged nothing else reacts. New session: the white sleeve, the record slides out. The cost hangs from the lighting bar and swings a little.

**Where a click counts** comes from the thing as it is drawn, never from a second list of numbers: the buttons once reacted 72 points above their place. `play/alive/clicks.mjs` presses each of them with a real mouse and looks in the picture for what moves.

Hints lie beside a thing, never on the part that moves.

**Time**, at 3456x2234 with six subagents: about 5 to 6 ms a picture, 95 % under 7 to 9. The slowest single picture was between 8.8 and 11.3 in the runs on a quiet machine; the limit is 10. The same picture frozen, where every one costs the same, has single ones of 7.9: much of this comes from the machine. `play/alive/tail.mjs` measures both in turns.

## What is weak
- When a request is very long, the engine writes it small (about 12 points at 1728x1117), also in a large window.
- Real sets were never this wide and flat. Believable at a glance, wrong for someone who knows them.
- The large glass leaves the band little room: the singer carries the stage.
- The titles of the older sessions stand upright; two lines are 10.8 points high at the least, smaller than everything else. Pointed at, they are written large.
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

### The next one: one shot, on paper only
Not filmed yet: it waits until the user has seen the fifth Falling Blocks trailer. About 41 seconds, 1920x1080, 60 pictures a second, one take of the real page with a scripted session (invented project). No cut and no cross-fade. The music plays from the first picture.

**Story:** somebody asks for a repair with a goal, the agent and its subagents work, it asks once, the goal is reached, the club answers.

| Seconds | What happens | What the camera shows |
|---|---|---|
| 0 to 3.2 | The pen writes: "Fix the checkout timer. Goal: all tests pass." The music already plays. | Notebook, close |
| **Move 1** | | *The words go from the paper to the glass, and we go with them.* |
| 4 to 10 | The answer appears, then Read, Edit, Bash with a failing test. The reels turn, the context rises to 41%. | Conversation, whole lines |
| **Move 2** | | *The agent calls for help, so we follow the light through the prism to the sets it switches on.* |
| 10.7 to 15.5 | Two sets come on, then four more. Each has its own musician and its own colour. | Prism, singer and sets |
| **Move 3** | | *The work asks for us, so we come down to where a foot can answer.* |
| 16.2 to 21 | The request with its command stands on the glass; both lamps on the switches are lit. Four seconds to read, then Allow goes down. | Request and both switches in one picture |
| **Move 4** | | *It is allowed, so we step back and see the whole club work.* |
| 21.7 to 26 | Tests run, tasks are ticked, the sets answer one after the other. "All tests pass." | Whole window, still |
| 26 to 33.5 | Goal reached: the light sinks while the music gathers, then one breath of dark. | Whole window, still: nothing may move but the light |
| **Move 5** | On the strike | *The strike belongs to the band, so we are with them at once.* Fast: 0.4 seconds |
| 33.9 to 34.6 | Singer, piano and drums in the first light of the finale. | Singer and band, no dark set in view |
| **Move 6** | The finale still runs | *It fills the whole room, so we go back to see all of it.* Fast: 0.45 seconds |
| 35 to 41 | The whole finale as one picture. It fades, the result stands on the glass, the notebook is empty and waits for the next words. | Whole window, still |

**The camera**
- A move takes 0.55 to 0.8 seconds, the longer way the longer time. Only the two at the strike are faster, 0.4 and 0.45 seconds, with less than a second between them: there and at once back, while the finale still runs. Cubic in and out, one curve for place and size together. Before and after it the camera is really still, not slowly drifting.
- Every picture inside a move is the mean of 16 to 32 moments of a shutter that is open half a picture long, so the middle is strongly smeared and both ends are sharp.
- No move while somebody has to read, and none between the goal and the strike.
- Moves start on a beat, move 5 on the strike itself.
- Closest view: 2.1 times the window. Nearer than that the photographs of the sets, the singer and the tape machine have no more detail. The page is drawn at the size of the closest view, so nothing is enlarged afterwards.

**Sound:** the music lies under everything. Over it one hears what one sees, each sound exactly on its picture and clearly below the music: the pen on the paper while the words are written, the reels starting, a click for each set that switches on, the foot switch. The sounds are those the theme already has. When many come close together, only the first and the last are heard in full. None between the goal and the strike: there only the music speaks.

**To be looked at in the film:** the request can be read with the sound off; at least one tool of each kind (read, edit, command) is seen from its start to its end; the pointer is seen only when it does something; the last picture works as a still; the finale is seen whole for at least two seconds; every sound has its cause in the picture.
