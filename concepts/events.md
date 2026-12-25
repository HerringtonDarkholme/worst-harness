# What the agent does, and what the world does back

Every agent event gets an answer in the world. The size of the answer follows the size of the event: a read is a glance, a
reached goal is the one big moment. `src/core.js` documents the events; this file says what each theme makes of them.

## Rules
- A spell is a *cast*: it starts with `tool` / `scry`, lives while the call runs, and ends with `tool.end`, `diff` (done),
  `tool.error` or `denied` (it breaks). Calls have ids; several can run at once, so keep casts in a Map by id, at most about 4
  big ones at a time, the rest small. A call without an id, or one that ends within 0.3 s, still plays one short full cast.
- `kind` decides the spell: read, run, edit, web, agent, tool (anything else, such as an MCP server).
- A subagent's call (`by`) casts from the subagent's own car, drone or familiar, small, never from the player.
- `replay: true` never casts, moves or sounds.
- Nothing may make the words harder to read. Effects live beside, below or behind the text, or are dim behind it.
- No long loops of flashing light. With `prefers-reduced-motion`, no camera moves and no flashes.
- Everyday events must not get tiring at the hundredth time: vary place, side, size and pitch.

## The words of a tool call
All calls between two paragraphs share one cell of one or two lines: the call at work, and under it its live output, its error, or a count of
the calls so far. The next call takes its place with the theme's own transition (`themes/*/swap.js`). When the agent speaks again, one line stays
that counts what was done; a click opens the list. A permission request steps out of the cell until it is answered.
- Night Shift: a gear change. The old line is left behind in a smear of speed, the new one comes in fast and brakes.
- Abyss: a sonar edge goes across; the old line sways apart and rises in bubbles.
- The Tower: a fire eats along the old line, and the new one stands behind it in glowing ink.

## The map
| Event | Night Shift (car) | Abyss (submarine) | The Tower (mage's study) |
| --- | --- | --- | --- |
| `tool` read | headlamps draw a scan bar that runs up the wet road | the lamp sweeps and motes light up in its cone | a page turns by itself, letters lift off it as gold dust |
| `tool` run | chevrons of light race up the road, engine surges | a light torpedo leaves the bow with a trail of bubbles, bursts as a ring | a rune circle opens on the desk, spins while it runs, and closes with a crack of light |
| `tool` edit | two lines on the road, red then green, like a lane repainted | a cutting torch: sparks at the edge of the window, then a cooled seam | the quill writes in fire, the old line burns away |
| `scry` web | rings of light spread to the horizon, signs flicker | one great sonar ring goes out, and the answer comes back | the mirror of water clears and shows far places |
| `tool` other | the dashboard's light runs outward to the road | a small probe leaves and returns | a sigil in the colour of that power lights on the staff |
| `tool` skill | a drive mode engages: a brief launch-control moment, its name appears on the road ahead as projected light and on the dash, a warm glow stays while it is in use (`state.skills`) | a module docks: arms swing in and lock on the hull with a clunk, its lamp stays lit while in use | the grimoire opens at a page that writes itself, its sigil hangs over the desk while in use |
| failed | the light on the road breaks into red shards; splash on the glass | red burst, a knock on the hull | the circle cracks, green smoke, a candle goes out |
| `denied` | a red-and-white barrier flashes at the kerb | a valve slams shut | the ward on the door flares |
| `tool.progress` | the light keeps running; quicker while output comes | the torpedo's light pulses once per new line | the circle's ring fills |
| `quest` (a task) | a rival sports car; on success we pull out, pass it, and it drops into the mirror | the dive; on success the ascent | the beast in the valley stirs; on success it turns away |
| `goal.set` | the black truck appears far ahead | the leviathan's light far below | the dragon lands on the far ridge |
| `goal.check` | the truck is one step nearer, takes a hit, a lamp goes out | it circles once, nearer | it comes one ridge nearer |
| `goal.end` met | the wreck: the one big explosion | the leviathan rises past the window in full light, everything glows | the dragon bows and flies over the tower |
| `goal.end` given up / cleared | the truck takes an exit and is gone | the light fades below | it flies off |
| `rest` compacting | a tunnel: the words fold into one line of light, the tunnel lasts until `rest.end`, then bright rain-washed road | up through the surface for air, tanks refill, down again | the fire burns low, books close and stack themselves into one, dawn |
| `ship` commit, push, pr | a speed camera flashes / a toll gate opens / fireworks over the city, small | a message buoy goes up on its line / its lamp blinks from the surface | a letter is sealed with wax / a raven takes it out of the window |
| `memory` | an old song's name on the radio, a glow in the mirror | an old wreck drifts past, lit for a moment | a book slides out of the shelf |
| `minion.update` | that car flashes its lamps | that drone blinks | the familiar looks up |
| `retry` | the engine coughs, lamps dip, then catch | the lamps brown out, then return | candles gutter, then return |
| `swap` | gear change with a jolt, the dash redraws | ballast shifts, tilt | another staff takes the stand |
| `suggest` | nothing but the words in the prompt | same | same |

## The background composes itself
`src/engine/weave.js` puts scenery together from small parts while you travel, out of sight, so that it never comes round again. It is steered
by the session's seed (`?seed=7` repeats a world), by the words of the last prompt (only as a number) and by what the agent has been doing.
Going backwards shows the same places again.

| What happens | Night Shift | Abyss |
| --- | --- | --- |
| Words come fast | neon streets, more lit windows | stronger current, more glitter |
| Reading | office towers | shoals gather |
| Commands | works, chimneys, pipes over the road | vents and bubble columns |
| Edits | building sites and cranes | corals open and glow |
| Subagents | twin towers, footbridges, parked cars | more company |
| Failures | dark windows, broken signs | murky water, animals leave |
| Nothing for a while | old town, trees | jellyfish, slow large shapes |
| Context fills up | open land, fewer lights | the boat goes deeper; the seabed is a full window |

In Abyss the context gauge is the depth meter. The boat goes up only for a compaction (or a rewind that frees context), never because a task
or a turn is over.
