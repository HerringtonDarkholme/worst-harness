# Abyss: approved design (look changed to a modern submarine, easter eggs added)

You pilot a small, state-of-the-art research submarine at night, alone. Something on a wreck three kilometres down is
broken, and every task is a dive to find it. The agent is the calm voice in the cabin.

## Story of one task
1. **Surface.** A new conversation. The sun stands on the water, waves knock softly. You type where to go.
2. **Descent.** The agent reads and plans. Light fades from blue to black. Files it reads drift past as lit plankton.
3. **The wreck.** Work happens here. Drones leave to search. The bug is a huge animal, only ever half seen.
4. **Contact.** A failing test: it strikes the hull, the lamps flicker, the cabin groans.
5. **All clear.** Tests pass. The animal turns away and the boat stays where it is: the sea answers with a ring of living light, a
   silver shoal, a swell of light or rings of air, and the lamps in the cabin warm for a moment. A longer task gets a larger answer.
6. **Ascent.** Only a compaction brings the boat up: it breaks the surface at dawn, takes on air, and dives again.

**The depth is how full the context window is.** The surface is an empty window and the seabed, at 4,000 m, a full one, for every window
size, so that a depth always means the same share. The boat never rises at the end of a turn or a task. Only a compaction, a rewind that
freed something, or a new session bring it up. A resumed session starts at its own depth.

| Depth | Context used | The sea |
|---|---|---|
| 0 to 1,000 m | up to 25% | Sunlit water, the bright surface overhead |
| 1,000 to 2,000 m | 25 to 50% | Twilight: the surface is gone, the last rays fade |
| 2,000 to 3,400 m | 50 to 85% | Midnight water: jellyfish, sparks and our own lamp are the only light |
| 3,400 to 4,000 m | over 85% | The last metres: the echo sounder answers, the lamp looks down, the seabed with its wreck comes up. An automatic compaction is due |

**No two dives are the same.** The way down is composed in storeys of 27 m from the seed: walls, arches, shelves, far spires, and a biome for each
storey (coral, kelp, terraces, fans, sponges, whips, lamps, bare rock, old moorings) that suits its depth and what the agent has been doing. A
compaction leads to another place, seabed included; a rewind shows the same places again. The sea also shows the mood, slowly: fast words bring
current and glitter, reading gathers the shoals, commands wake vents and bubbles, writing opens the corals, helpers bring company, trouble makes
the water murky and drives the animals away, a long pause brings jellyfish. Rays, a giant far off, a stream of fish, a bait ball or a bloom pass
above the words, with 40 to 100 seconds of quiet between them.

## What stands for what
| In the agent | In the submersible |
|---|---|
| Conversation and prompt | Light on the inside of the dome, about 60% of the view |
| Tokens per second | Thruster power: a bar on the left display, bubbles and engine pitch |
| Context left | The depth meter, the big dial on the left: depth in metres, a colour for each zone, red near the bottom. The label says "Context left 42%", a hint gives the tokens |
| 5-hour and 7-day limits | Main battery and reserve battery |
| Cost | Small figure under the batteries |
| Thinking | Sonar: slow rings of light cross the water |
| Subagents | Drones with warm lamps, each with its name, which go out and come back |
| Background shell | Sonar beacon left on the seabed, pulsing until the command ends |
| Tool call | Lamp beam turns to what is being read; the robot arm works during an edit |
| Failed tool call | Pressure hit: a thud and a fine crack of light on the dome, which heals |
| Allow or deny | Two glass pads in the console, green and red, lit only when needed |
| Plan approval | The route drawn as a line of lights down to the wreck |
| Question with options | Two to four cave mouths light up, each with its answer |
| Mode, model, effort | Glass panel, glass panel, bronze dial |
| Compact, Rewind, Diff, Plan, Tasks, Usage | Touch strip |
| Compacting | The boat comes up for air, the needle of the depth meter runs back to 0 with it, then it dives to its new depth |
| Rewind | You drift backwards up the route |
| Earlier sessions | Lights of other submersibles above you, seen through the small roof window |
| Context running low | The seabed comes up in the lamp, the echo sounder and the hull are heard once, the label of the depth meter turns red |
| Connected tools (MCP) | Cables to the surface ship; a loose one needs sign-in |

## Style
- **Look:** photoreal, like a film set. One seamless dome, no frame through the text.
- **Cabin:** a modern submarine: matt graphite and titanium, ceramic-grey composite, black glass, thin cool light lines, a
  slim dark ring round the dome. No bronze, no leather, no portholes with bolts, no switches, joysticks or round gauges.
  The console takes the bottom fifth and stays dim.
- **Colour:** blue-black water, pale aqua text `#bfeee6`, amber `#ffb46b` for what is alive, red only for danger.
- **Motion:** slow and heavy. The sub drifts, never shakes, except when hit.
- **Type:** the same clear monospaced face for the conversation, a narrow humanist face on the displays.

## Easter eggs
Rules: rare, never behind the words in a way that hurts reading, never a sign of agent state, and never in the way of an
answer you have to give. Another art style is allowed here. Each one is seen once per dive at most. A small logbook
(`/log`) remembers which ones you have met.

| Who | When |
|---|---|
| Lanternfish shoal, gulper eel, dumbo octopus, vampire squid, giant isopod on the console glass | Now and then in the deep |
| Anglerfish | Its lure looks like a drone lamp at first; comes when you idle in the dark |
| Giant squid | One huge eye passes the dome, only on long dives |
| **The big blue whale**, a nod to DeepSeek | Only by luck, there is no command. Swims the whole width of the dome and sings |
| **The whale maid** (鲸鱼娘), drawn as a delicate anime illustration | Rides on the whale's back, waves, and leaves a paper-boat note on the glass. Long indigo-to-sky-blue hair, whale-fin ears, long navy and white maid dress with gold embroidery, whale tail |
| Leviathan, a sea dragon of light | Only after a very long task succeeds |
| Sunken city with one lit window | Far below, on the way down, one dive in twenty |
| Mermaid's shadow | Knocks on the hull once at three in the morning, local time |

The whale and the drawing are our own. The whale maid's design follows a fan character by other artists, credited in the user's
reference as: character 上善无形, maid version ZipZipPipe. Name them in the credits, and ask them before this is shared publicly.

## Sound
- Music: slow, 60 beats a minute, bowed strings, low choir and glass tones. A heartbeat joins near the animal.
- Effects: sonar, hull creaks, bubbles, thrusters, drone motors, a deep call from the dark.
- At the surface: gulls, small waves, the hatch opening.

## Fixed limits
60 frames a second, the same agent events as the car, nothing new on the server.
