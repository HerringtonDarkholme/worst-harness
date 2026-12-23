# Cyberpunk rooftop (working title)

**Paused, not a finished design.** Notes of 2026-12-23. The user wants other themes first. No layout exists yet, nothing is approved, nothing below is tested.

**Idea in one sentence:** you run the big sign on a roof ninety floors above a city that never goes dark; what you type and what the agent answers stands on that sign.

## Not another Night Shift
Outdoors and on foot, not in a vehicle. Nothing is read through glass. No falling rain, only wet surfaces. No brown or amber, no script neon name plates, no cars near you. Colours: petrol and teal haze, magenta from the side, scratched acid yellow paint on the controls with black stencilled labels. Text pale cyan white on a dark sign face.

## Two layouts to try
| | A: The sign | B: The edge |
|---|---|---|
| Camera | Standing on the roof, level, straight at the sign | Straight down from above the edge of the roof |
| Conversation | LED face in a steel frame, about 60% of the width, centre | Large field computer lying on the roof, about 60%, right |
| Prompt | Low second board in the same frame | Long display over the keyboard |
| Controls | Yellow switch cabinet, close, at the left edge | On the parapet, a vertical band between computer and drop |
| City | Right, and above the sign | Left: the drop into the street canyon |

## Mapping so far
| Agent | Object | Why it could hold |
|---|---|---|
| Conversation, prompt | The sign, and its lower board | words stand on signs |
| Context | Water in a glass level tube, fed by the roof tank | it fills |
| Compaction | Drain valve: the water runs out, a little stays; fog hides the city, another district after it | same purpose |
| Subagents | Drones with names, sent out over the city; an empty cradle = one is working | one sends them on a job |
| Earlier sessions | Signs on other roofs, with the session names | this roof is this session |
| Permission | Entry panel with two small keys, Allow and Deny, unlit at rest; the request stands on the sign | somebody asks to be let in |
| Permission mode | Key switch, Manual / Auto | machines have exactly this |
| Stop | Emergency stop, lit only while the agent works | same word |
| Effort | Rotary switch; the cooling fan follows it | more power |
| Model | Type plate | machines have models |
| 5 h and 7 d limits | Two battery cells | they run down and charge again |
| Cost | Electricity meter | what the running costs |
| Background command | Vent with a little steam, its name on a small display | something runs downstairs |
| Tasks | Row of lamps, "Tasks 2 of 4" | weak, needs its words |
| Other theme | Open lift cabin | a lift leads elsewhere |
| Rewind, Menu, ? for help | Plain labels, place open | |

**Twenty subagents:** up to six named drones, the rest small lights and "14 more"; a click lists all.
**Hidden nod:** a peregrine falcon on the frame (Falcon, the model). They do nest on high buildings.
**From `overclock.md`:** clean exit and skyline moments, fog, districts, scan line over a tower while reading. Dropped: heat as context, chrome arm, chip in the neck, floating hologram text, constant glitches.

## Open
Motion, sound, error, queue, skills, tool servers, small windows, contrast, how to build it.

## Doubts
- A has a screen in the middle with things around it, as other themes do; it may need a stronger skeleton.
- B looks from above, like Kitchen.
- Water as context is close to the depth in Abyss.
- The generator gives small pictures (Encore: 1586 x 992), so near controls need pictures of their own.

## First photograph for A (seen once, not corrected)
`cyberpunk/source/a1/photo.png`, 1536 x 1024, no words in it. Not a layout, not for a decision.
- **Holds at first sight:** water tube, key switch, emergency stop, drones with empty cradles, falcon, lift; the place is clearly not the car.
- **To correct:** looks like a render, too clean and frontal; the sign is a flat rectangle and needs depth; the other roofs' signs float in the air; the batteries touch the lower edge; the entry panel for Allow and Deny, the meter, the fan and the task lamps are missing.

## Next step
1. Correct A as listed, perhaps with the camera a little to the side so that the frame shows its depth.
2. Make the first photograph for B: `gen.sh b1`. Prompt and placement sketch are ready, it was not started.
3. Set all words and labels by code (`shot.mjs` takes the picture of the page; the page is not written).
4. Measure contrast, at least two rounds each, then `layout-a.jpg`, `layout-b.jpg` and the finished text.

Prompts, sketches and scripts: `cyberpunk/source/`. The scripts still point to the temporary working folder `/private/tmp/claude-501/s/856395707829/scratchpad/cyberpunk/`.
