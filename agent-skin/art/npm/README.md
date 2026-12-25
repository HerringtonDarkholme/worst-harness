# %title%

**%subtitle%**

- zero ergonomics
- zero readability
- zero human code

**But 100% fun!**

Your coding agent works inside a place instead of a terminal. **Claude Code** or **Codex** runs as always, and your browser shows it as %some%.
%picture%
It is a real tool. You type, read, allow or deny, look at changes and stop the agent there. Slash commands and the shortcuts you know keep working. In the terminal you only start it.

## Try it

```
npx %package% --demo
```

This shows it with a pretend session. No agent is needed and none is started.

With your own agent, in the folder of your project:

```
npx %package%
```

You need [Node.js](https://nodejs.org) 22 or newer, and Claude Code or Codex installed and signed in. The first start downloads about %download% MB: all places with their pictures and music. Later starts have them. The browser only loads the place you are in, and the next one when you go there.

Your own `claude` is used, version 2.1.327 or newer (`claude update`). Between it and this program stands Anthropic's Claude Agent SDK. It is not part of this package: the first start with Claude Code fetches it from npm (3 MB), in exactly the version that was tested, and checks it. The demo and Codex do not need it.

## Places

| `--theme` | |
|---|---|
%places%

`/theme` or Option+N (Alt+N) in the page goes to another one. Your session stays.

## Options

| | |
|---|---|
| `--theme name` | the place to start in. Without it: a random one |
| `--agent claude` or `codex` | without it: Claude Code when it is installed, otherwise Codex |
| `--continue` | goes on with the last session of the folder |
| `--resume session` | goes on with an earlier one: its id, the beginning of it, or its title; alone it lets you choose |
| `--fork-session` | with one of these two: goes on in a copy, and the earlier one stays as it is |
| `--model name` | the model to start with |
| `--language name` | the agent answers in this language |
| `--append-system-prompt text` | added to the agent's own system prompt |
| `--plain-voice` | the agent talks as usual, not in the voice of the place |
| `--env NAME=value` | a variable for the agent, as often as needed; those of your shell are there anyway |
| `--env-file path` | the same from a file, better for keys |
| `-- arguments` | everything after `--` goes to `claude` (or `codex app-server`) as it is, e.g. `-- --add-dir ../other` |
| `--demo` | a pretend session, without an agent |
| `--film session` | a finished session as a short film, see below; without a name the last one |
| `--film-words` | the film also shows the beginning of your own messages, names of files and the goal |
| `--port number` | a fixed port, otherwise any free one |
| `--no-open` | only prints the address |
| `--credits` | whose work is in here |
| `--version`, `--help` | |

Ctrl+C in the terminal stops it. Nothing is installed besides npm's own cache and Anthropic's SDK, which lies in `~/Library/Caches/%package%` on a Mac, `~/.cache/%package%` on Linux and `AppData\Local\%package%` on Windows. Both can be deleted at any time.

## Your last session as a film

```
npx %package% --film
```

In the folder where you worked with Claude Code, this plays the last finished session in about 30 seconds: calls fall as blocks of glass, tests fail and pass, the context fills and is compacted. The session file is only read. The numbers are counted from it; some more blocks fall only to fill the well for the picture. The film shows kinds of tools, counted numbers and success or failure, but no message, answer, command, name or path. If you want your own words and the names of files in it, add `--film-words`, and look at it yourself before you show it to anybody.

On the last picture, "Save as video" plays the film once more and gives you a file of about 20 MB, 1920 x 1080, with sound. It is made in your browser and is not sent anywhere. Chrome makes an MP4.

## Privacy

- Everything runs on your computer. The page comes from a small server on `127.0.0.1` that nobody else on your network can reach.
- Nothing is measured, and nothing is sent to us. There is no account. The only thing it fetches by itself is Anthropic's SDK, through your npm.
- Your agent talks to Anthropic or OpenAI just as it does in the terminal, with your own sign-in. We only ask it whether you are signed in, yes or no, and never open its credentials.
- The address that is printed belongs to you. Whoever opens it on your computer can drive the agent.

## Good to know

This is an unofficial project. It is not made, checked or supported by Anthropic or OpenAI. Claude and Claude Code are trademarks of Anthropic, Codex is a product of OpenAI.

Tested on macOS with Chrome. **Not tried yet: Windows and Linux on a real computer.** The code for them is there and should work. Safari and Firefox are not tested either. A browser with WebGL 2 is needed.

## Credits

Claude-chan is a fan character, widely known in the version by **ZipZipPipe**. The whale girl is a fan character by **上善无形**, her maid version by **ZipZipPipe**. Clawd is Anthropic's. The pictures of them here are new and made with ChatGPT, not by those artists.

Code, models and most of the music are by Claude Opus, many pictures by ChatGPT, the music of The Tower and Encore by Gemini Lyria, the Japanese voice by Gemini TTS. Everybody whose work is in here, fonts and libraries included, is named in `CREDITS.md` (`npx %package% --credits` prints it). The licence texts of fonts and libraries are in `page/licences.txt`.

## Licence

The code is under the MIT License. The pictures, voices, music and models are for use with this program. The characters and trademarks belong to their owners. Everything is in `LICENSE`.
