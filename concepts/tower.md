# The Tower: design, waiting for approval

You are the last mage of a snowbound city. Your study is at the top of its highest tower. Every task is a night of siege:
something huge has come out of the dark, and you must learn what it is and end it before morning. The agent is the voice
in the spellbook.

## The view
You stand at your desk in front of one enormous arched window, open to the night.

- **Upper two thirds: the window.** The whole valley lies below: roofs under snow, the city wall, torches, mountains, sky.
  The conversation is written in golden light in the open air of the window, in one wide column.
- **Lower third: the desk.** Real objects only, each one part of the agent. In the middle lies the open spellbook. What
  you type is written on its page and also shown, large, as the last line in the window.
- **The sides:** bookshelves, a spiral stair, hanging lamps. They frame the picture and hold the smaller things.

Change from the old picture (`tower.png`): there the text sat on the two pages of the book. That splits every line in
half, wraps code badly and hides the siege. Now the book is a desk object and the text has the window.

## Story of one task
| Moment | What you see | When |
|---|---|---|
| Quiet night | Snow falls, the fire is low, the cat sleeps | Idle |
| Council | Books slide from the shelves and open, runes turn slowly in the window | Reading, thinking, planning |
| Siege | Fires along the wall. The beast walks behind the mountains, half hidden | Working |
| Breach | It strikes the wall: a boom, dust from the beams, every candle ducks | A tool or test fails |
| Dawn | The beast turns to stone and snow. Sun on the roofs, bells | A long task succeeds |

The beast is the bug. It is mood, not a progress bar, because the agent does not always report progress.

## What stands for what
| In the agent | In the tower |
|---|---|
| Conversation | Golden writing in the air of the window |
| Your prompt | Written by the quill in the spellbook, repeated large in the window |
| Tokens per second | How fast the quill moves and how high its flame burns |
| Context left | The great candle: it burns down, with marks on its side |
| 5-hour and 7-day limits | Mana: two crystal flasks, a large one and a small one |
| Cost | Coins on a small scale |
| Thinking | Rings of runes turn slowly in the window |
| Subagents | Minions: small metal knights that wake, climb off the desk and return. Each has its name |
| Background shell | A chant: a rune circle on the floor that hums until the command ends |
| Reading a file | A book leaves the shelf and opens |
| Editing a file | Runes are struck out and rewritten in the air |
| Web search | The scrying bowl lights up |
| Failed tool call | The breach |
| Allow or deny | Two wax seals, green and red, which melt and glow only when an answer is needed |
| Plan approval | The city map unrolls with the route drawn on it |
| Question with options | Two to four cards are laid out on the desk |
| Task list | A parchment with a wax dot for each finished step |
| Permission mode | The ring on the wand stand, turned like a dial |
| Model | The gem in the staff: a different gem for each model |
| Effort | The bellows of the brazier: how hard the gem burns |
| Fast mode | A small brass hourglass, tipped over |
| Compact, Rewind, Diff, Plan, Tasks, Usage, Log | Seven small engraved metal seals in a tray |
| Stop | A silver hand bell |
| Compacting | A long rest: the old candle is replaced, the fire is fed |
| Rewind | Snow and smoke run backwards |
| Earlier sessions | Windows still lit in three other towers. Point to read the name, click to go there |
| Connected tools (MCP) | A rack of keys. A key that needs sign-in hangs loose |
| Waiting messages | Folded letters under a paperweight |

## Style
- **Look:** photoreal, like the set of a big fantasy film. Old, used and expensive: oak, stone, brass, vellum, wax.
- **Light:** cold blue snow light from the window against warm candlelight from the desk. This contrast is the theme.
- **Colour:** night blue `#16233a`, candle gold `#ffc56e`, ice `#cfe0f2`, ember red only for danger.
- **Sizes:** objects stay life-size and small. Nothing looks like a game menu, and there are no floating bars.
- **Type:** an engraved old face for titles only. The conversation and code stay in the clear monospaced face.
- **Motion:** candle flames, snow, drifting smoke, slow camera sway. Big movement only at the breach and at dawn.

## Reading comes first
- The night behind the words is calmed as in Abyss: softened and dimmed only where there is text.
- Contrast is measured at the brightest spot behind the words, with fires and dawn included: at least 4.5 to 1.

## Sound
- **Music:** low male choir, cello, harp and frame drum. Candle-quiet when idle, full choir at the siege, bells at dawn.
- **Chant:** each background command adds one voice to the choir until it ends.
- **Effects:** quill, pages, wax seals, small metal footsteps, wind, the distant beast, stone and dust.

## Easter eggs
Same rules as in Abyss: rare, never in the way of reading or answering, and remembered in the logbook.

| Who | When |
|---|---|
| The tower cat | Sleeps on the warmest book. Click to stroke it. At times it pushes something off the desk |
| The rubber duck | An old idol under the snow of the window sill. Now and then, by luck, it comes up; click it and it listens gravely |
| The dragon | Crosses the moon, by luck. Lands on the tower after a very long task succeeds |
| The sky whale | Our blue whale from Abyss swims through the clouds, by luck |
| The ghost librarian | Puts books back in the right order at three in the morning |
| The minions' card game | They play on the desk when you have been idle for a long time |

## How it gets built
- Same method as the submarine: modelled in code, light painted in Blender, no generated images.
- Work for parallel helpers: the study, the desk objects, the valley and beast, the minions, the music and effects.
- Same agent events and controls, 60 frames a second, no real brands and no borrowed characters.
- First thing to show: one still picture of the study with the final light, before anything is animated.
