# The npx package: plan, numbers, questions

State: 24 December 2026, project e43cc71. The package, the command and the title are `worst-harness`, the line under it is "The world's worst AI agent harness." Both stand in `package.json` (`name`, `subtitle`); help, README and the film take them from there. Only the titles of the page (`src/index.html`, `src/next.js`) name it once more. The real package is not published: `"private": true` stays until the user says yes. On npm there is a small placeholder 0.0.1, so ours is 0.1.0.

## What happens with `npx worst-harness`

1. npm fetches the package. The page is ready inside it, nothing is built.
2. The program looks for Claude Code and Codex: in the PATH and in the usual places of their installers. It takes Claude Code when the person has it, otherwise Codex. `--agent` decides otherwise.
3. Neither there: it says so, with both addresses, and offers `--demo` (a pretend session, no agent).
4. It asks the agent's own command whether somebody is signed in (`claude auth status`, `codex login status`) and uses only yes or no. If no: it says which command signs in. It never opens a file with credentials and has no sign-in of its own.
5. It prints the address and opens the browser. Not in full screen.

**Programs of the project are never started by accident.** npx puts `node_modules/.bin` of the current folder and of all folders above it first in PATH, so a project could bring its own `git` or `claude`. The first step removes these folders for everything that our program starts by name. The agent and commands behind "!" get the PATH of the terminal as it was before npx changed it.

**When a file is missing or damaged** it is read again, up to three times. If that does not help, the page names the file and offers "Load again". A change of theme that is not ready after 20 seconds goes back to the old theme. Music that cannot be read leaves the theme silent, nothing else.

Options: `--theme --agent --model --language --append-system-prompt --plain-voice --demo --film --film-words --port --no-open --version --help`.

**Afterwards.** Nothing is installed outside npm's own folder, and no settings are written. What stays: npm's cache (`npm cache clean --force` empties it), the sessions that the agent itself keeps as always, and in the browser small settings and cached files of the local address.

## The page in several files

`node build.mjs` makes the single file as before. `node build.mjs --split` makes the version for the package and the website. Start: 55 KB compressed (goal: under 300). One theme is fetched when it is chosen, the next one quietly in advance, not on slow or metered lines. Music comes when the sound is on, piece by piece.

| Theme | MB before the first picture | later | ready, this computer | ready, 50 Mbit/s |
|---|---|---|---|---|
| Night Shift | 8.31 | 0 | 0.9 s | 2.5 s |
| Abyss | 8.49 | 0 | 0.5 s | 2.1 s |
| Season One | 4.00 | 12.10 | 0.3 s | 1.2 s |
| The Tower | 4.42 | 7.17 | 0.4 s | 1.1 s |
| The Tree | 8.05 | 7.54 | 0.7 s | 1.8 s |
| The Kitchen | 4.01 | 0 | 0.2 s | 0.9 s |
| Tiny Town | 3.84 | 0 | 0.5 s | 1.2 s |
| Pixel Quest | 1.16 | 0 | 0.6 s | 0.6 s |
| Encore | 3.88 | 10.80 | 1.0 s | 1.4 s |
| Falling Blocks | 1.22 | 11.77 | 0.5 s | 0.7 s |

The aim was at most 9 MB before the first picture. The code is counted as a web server sends it, compressed; the package itself sends it uncompressed on this computer, which makes up to 0.95 MB more. The loading scene itself stands at once and stays at least 1.3 s, as before; "ready" is the moment behind it. Measured once in Chrome at 1280 x 800, on a busy computer.

**Savings, all without loss**

| What | Before | After | Difference in the picture |
|---|---|---|---|
| 15 models packed better (`art/meshopt.py`) | 22.9 MB | 14.4 MB | every number in the models is identical |
| Chinese font as woff2 (`art/woff2.mjs`) | 7.47 MB | 5.99 MB | no pixel differs in the test text |
| The Tree: other seasons later | 15.6 MB at once | 8.0 MB | none |
| The Kitchen: only the table for this window shape | 6.6 MB | 4.0 MB | none |
| Pictures that no theme shows are left out | 0.4 MB | 0 | none |

Not done: nearly all pictures are WebP with loss already, packing them again would cost quality. The voices as Opus would save 0.8 MB of 1.2, but it is a second loss.

## Sizes of the package

| | |
|---|---|
| Our package, packed / unpacked | 96.0 / 103.9 MB, 611 files |
| Of it: pictures, music, models, fonts, code | 42.6, 29.6, 14.4, 10.9, 5.0 MB |
| Download with everything (`npx worst-harness`) | about 290 MB, on the disk about 510 MB |
| Download without Anthropic's program (`npx --omit=optional worst-harness`) | about 130 MB, on the disk 171 MB |

The big part is the Claude Code program (161 MB packed, 337 MB unpacked) that npm fetches along with the Claude Agent SDK. **It is not needed when Claude Code is installed:** then our program uses the installed one. npm fetches it by default anyway, and a package cannot switch that off for its user.

## Tested as a stranger has it

The packed file, installed into an empty folder with an empty HOME, no network except this computer, and only pretend programs called `claude`, `codex` and `open`:

| | |
|---|---|
| neither agent | says so with both addresses and `--demo`, ends with 1 |
| `--demo`, only Claude Code, only Codex, both | page and all files of a theme answer, Ctrl+C ends with 0, nothing is left running |
| port taken, wrong option | one sentence, ends with 1 |
| only the program that comes with the SDK, nobody signed in | the same sentence as with neither agent |
| through `npm exec` with the file | the same, and the help says `npx worst-harness` |
| nothing left behind | HOME, the folder and the temporary folder are as before |
| nothing personal in the file | no path, name or mail of this computer; only the addresses of the font makers in their licences |

Found and repaired there: `--demo` stopped with an error when it opened the browser by itself.

## A finished session as a film: `--film`

`npx worst-harness --film` shows the last finished Claude Code session of a folder in about 30 seconds, in Falling Blocks. It only reads the session file. What the page gets is a list of allowed things: the kind of each tool, whether it worked, times, counted numbers, "file 3.ts". No message, answer, command, output, name or path. `--film-words` is the separate choice that adds the beginning of one's own messages, names of files without folders, and the text of the goal. Numbers are counted from the file. More pieces fall than there were calls, so that the well is full when the goal is reached: they stand for nothing and no number counts them. "Tests passed" and "failed" appear only when a test command was the last thing in its line, so that its result is the result of the tests. A format that is not understood gives one sentence and no film. Only Claude Code, no Codex yet.

"Save as video" on the last picture plays the film once more in a frame of 1920 x 1080 and records picture and sound inside the page (`src/record.js`): no upload, no extra program. Measured in Chrome on this Mac: MP4 with H.264 and AAC, about 32 s, 58 pictures a second, 18 to 20 MB. Not tried: Safari, Firefox (it can probably make only WebM, which X does not take; the button says so), Windows and Linux.

## Decisions I recommend

**Themes inside the package, not fetched at the first use.** One file, checked by npm, that never changes and works without internet. The other way would be about 2 MB at first and 1 to 16 MB for each theme, but then the program loads code from a server of ours, which has to be kept and protected. At about 100 MB we are at the size where new themes should become packages of their own.

**The SDK as a dependency, never copied.** It is "all rights reserved". Its version is to be fixed exactly on the day: today npm may take a newer one than the one that was tested.

## macOS, Linux, Windows

| Repaired | Where |
|---|---|
| `codex.cmd` and `claude.exe` on Windows, programs outside the PATH, never a program from the folder one works in | `server/find.js` |
| Commands with "!" on Windows without a Unix shell, and stopping them with all their children | `server/shell.js` |
| Full paths for `cmd`, `taskkill`, `notepad`, `git`; Windows no longer looks for programs in the current folder first | `server/path.js`, `server/find.js` |
| Paths with `\` | `server/describe.js`, `server/find.js` |

The Windows and Linux parts are tested only with pretend paths on macOS. **Nobody has run it on a real Windows or Linux computer yet.** Known: a Claude Code that npm installed as `claude.cmd` cannot be used by the SDK; then the big program is needed.

## Open points, most important first

1. **Falling Blocks in the first public version?** It looks and sounds like a famous game whose owners defend it. a) in, but with its own look of the pieces and well b) in as it is c) leave it out of the package. Recommended: ask a lawyer or take c for the first day; the film needs it, so c also takes the film out.
2. **Ask Anthropic before publishing?** Their terms do not let others offer the claude.ai sign-in in their products without approval. We only start the unchanged program with a person's own sign-in, but through the SDK, and there the line is not clear. Recommended: yes.
3. **Claude-chan (Season One) and the whale girl: wait for the artists, or a first version without them?** Recommended: without them until there is a yes.
4. **Clawd out until Anthropic has agreed?** Recommended: yes.
5. **Do the terms of the music generator allow the music of The Tower and Encore in a public package?** Recommended: read them for the account that made it; without a clear yes both themes run without music.
6. **"Mr. Mojo Risin'" on the plate in Encore: other words for the public version?** Recommended: yes.
7. **Our code under MIT, pictures, voices, music and models only for use with this program?** Recommended: yes to both.
8. **Make the repository public and put its address into `package.json`?** Only then can the npm page show the picture. Recommended: yes, after 1 to 6 and one more look at its history.
9. **Four themes are marked as drafts (Kitchen, Pixel Quest, Encore, Falling Blocks): they come only by name, never by chance. Take the mark away?** Recommended: yes for those that are in the package.
10. **One start on a real Windows and a real Linux computer before the day?** Recommended: yes. The README says honestly that this has not happened.

On the day: fix the SDK version, take `"private"` away, `npm publish --dry-run`, read the list once more, and see that the tag `latest` on npm points to our version.
