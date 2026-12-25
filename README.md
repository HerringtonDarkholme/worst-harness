# worst-harness

**The world's worst AI agent harness.**

- zero ergonomics
- zero readability
- zero human code

**But 100% fun!**

Your coding agent works inside a place instead of a terminal. **Claude Code** or **Codex** runs as always, and your browser shows it as a night drive, a dive, a wizard's study, a rock club, and six more.

![Nine places of worst-harness](agent-skin/art/npm/picture.jpg)

It is a real tool. You type, read, allow or deny, look at changes and stop the agent there. Slash commands and the shortcuts you know keep working. Everything on the screen belongs to your session: every subagent is a car, every tool call is a falling block, every model is an outfit.

## Try it

The npm package (`npx worst-harness`) is about to come. Until then, from here:

```
git clone --depth 1 https://github.com/HerringtonDarkholme/worst-harness
cd worst-harness/agent-skin
npm install
node bin/worst-harness.mjs --demo
```

`--demo` is a pretend session, without an agent. Leave it out to work with your own Claude Code or Codex. You need [Node.js](https://nodejs.org) 22 or newer. Tested on macOS with Chrome.

## Places

| `--theme` | |
|---|---|
| `car` | **Night Shift**: a drive at night, with the words on the windscreen |
| `abyss` | **Abyss**: a submarine that goes deeper as the context fills |
| `season` | **Season One**: a visual novel, in a workshop by the sea |
| `tower` | **The Tower**: a wizard's desk, where the prompt goes into a book |
| `tree` | **The Tree**: high up in an old oak, with the words cut into the wood |
| `kitchen` | **The Kitchen**: a kitchen at work, with the words on baking paper |
| `town` | **Tiny Town**: a model railway, with the words on the station board |
| `pixel` | **Pixel Quest**: a coast of blocks, with the words cut into the rock |
| `encore` | **Encore**: a rock club after midnight, and your words on an old television set |
| `blocks` | **Falling Blocks**: a cabinet of glass, where each tool call is a falling piece |

`/theme` or Option+N (Alt+N) in the page goes to another one. Your session stays.

ps: some AI labs are hiding in these worlds. Can you find them?

## Where things are

- `agent-skin/src`: the page. `engine` is shared by all places, `themes` has one folder for each.
- `agent-skin/server`: the small server on your own computer that talks to the agent.
- `agent-skin/THEMES.md`: how a place is designed, with checklists.
- `agent-skin/concepts`: the design notes, as they were written on the way.

## Credits and licence

Code, models and most of the music are by Claude Opus, many pictures by ChatGPT, the music of The Tower and Encore by Gemini Lyria, the Japanese voice by Gemini TTS. The characters, inspirations, fonts and libraries, and the people behind them, are named in [CREDITS.md](agent-skin/CREDITS.md). The code is under the MIT License, the rest is described in [LICENSE](agent-skin/LICENSE).

This is an unofficial project. It is not made, checked or supported by Anthropic or OpenAI.
