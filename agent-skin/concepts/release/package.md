# The npx package: how it is made, numbers, what is left to do

State: 24 December 2026, release candidate 0.1.0. The package, the command and the title are `worst-harness`, the line under it is "The world's worst AI agent harness." Both stand in `package.json` (`name`, `subtitle`); help, README and the film take them from there. Only the titles of the page (`src/index.html`, `src/next.js`) name it once more. The real package is not published: `"private": true` stays until the user says yes. On npm there is a small placeholder 0.0.1, so ours is 0.1.0.

## Make it, and try it

```
node art/npm/release.mjs --to ../release-0.1.0
```

One command. It copies the project, builds the page there, packs, installs the file through `npx` with an empty home and an empty cache, starts it in every way that a person may try, and writes `report.txt` with the sizes beside the file. The project itself does not change. `--browser ""` also opens every world in Chrome. `--public` takes `"private"` away in this one file; without it npm refuses to publish. What was tried is the very file that is published.

**A world can be left out.** `"worlds"` in `package.json` names those that belong to the program. Without a word there, that world is not in the page, not in the launcher and its help, not in `/themes`, never comes by chance, is not in the README, and none of its files is in the package. Without `blocks` there is no `--film` either. For one try: `--without blocks`. What stays: its credits, and small sounds and shapes that other worlds use too (all worlds read the score of Abyss, for example). If `src/index.html` or `src/next.js` changes so that a world can no longer be taken out cleanly, the build stops and says so.

## What happens with `npx worst-harness`

1. npm fetches the package. The page is ready inside it, nothing is built.
2. The program looks for Claude Code and Codex: in the PATH and in the usual places of their installers. It takes Claude Code when the person has it, otherwise Codex. `--agent` decides otherwise.
3. Neither there: it says so, with both addresses, and offers `--demo` (a pretend session, no agent).
4. It asks the agent's own command whether somebody is signed in (`claude auth status`, `codex login status`) and uses only yes or no. If no: it says which command signs in. It never opens a file with credentials and has no sign-in of its own.
5. It prints the address and opens the browser. Not in full screen.

**Programs of the project are never started by accident.** npx puts `node_modules/.bin` of the current folder and of all folders above it first in PATH, so a project could bring its own `git` or `claude`. The first step removes these folders for everything that our program starts by name. The agent and commands behind "!" get the PATH of the terminal as it was before npx changed it.

**When a file is missing or damaged** it is read again, up to three times. If that does not help, the page names the file and offers "Load again". A change of theme that is not ready after 20 seconds goes back to the old theme. Music that cannot be read leaves the theme silent, nothing else.

The options stand in `--help` and in the README; a test compares the two (`test/release.test.mjs`).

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

## Tried as a stranger has it

`test/release-package.mjs` does this with every new file, in about a minute. It installs through `npx` below a folder called "Ein Ordner, été 日本", with an empty home and an empty cache. After that everything runs without network except this computer, and only pretend programs called `claude`, `codex` and `open` can be reached.

| | |
|---|---|
| what is in the file | only the launcher, the server, the page and the texts; no name, mail or folder of this computer |
| `--version`, `--help`, `--credits` | right, and the help says `npx worst-harness` |
| wrong name after `--theme`, wrong option, port in use | one sentence, ends with 1 |
| no agent | says so, with both addresses and `--demo`, ends with 1 |
| nobody signed in | starts, and says what to do |
| only Claude Code, only Codex, both, `--agent codex` | the right one is asked |
| `--demo` in every world | each of its files comes with its full length; Ctrl+C ends with 0 and nothing goes on running, also through `npx` |
| every world in Chrome (`--browser`) | comes up, draws, no part of it fails, `/themes` has the right names |
| afterwards | home, folder and temporary folder are as before |

## A finished session as a film: `--film`

`npx worst-harness --film` shows the last finished Claude Code session of a folder in about 30 seconds, in Falling Blocks. It only reads the session file. What the page gets is a list of allowed things: the kind of each tool, whether it worked, times, counted numbers, "file 3.ts". No message, answer, command, output, name or path. `--film-words` is the separate choice that adds the beginning of one's own messages, names of files without folders, and the text of the goal. Numbers are counted from the file. More pieces fall than there were calls, so that the well is full when the goal is reached: they stand for nothing and no number counts them. "Tests passed" and "failed" appear only when a test command was the last thing in its line, so that its result is the result of the tests. A format that is not understood gives one sentence and no film. Only Claude Code, no Codex yet.

"Save as video" on the last picture plays the film once more in a frame of 1920 x 1080 and records picture and sound inside the page (`src/record.js`): no upload, no extra program. Measured in Chrome on this Mac: MP4 with H.264 and AAC, about 32 s, 58 pictures a second, 18 to 20 MB. Not tried: Safari, Firefox (it can probably make only WebM, which X does not take; the button says so), Windows and Linux.

## Why it is made like this

**Themes inside the package, not fetched at the first use.** One file, checked by npm, that never changes and works without internet. The other way would be about 2 MB at first and 1 to 16 MB for each theme, but then the program loads code from a server of ours, which has to be kept and protected. At about 100 MB we are at the size where new themes should become packages of their own.

**The SDK as a dependency, never copied.** It is "all rights reserved". Its version is fixed exactly, at the one that was tested. A newer one comes with a new version of ours.

## macOS, Linux, Windows

| Repaired | Where |
|---|---|
| `codex.cmd` and `claude.exe` on Windows, programs outside the PATH, never a program from the folder one works in | `server/find.js` |
| Commands with "!" on Windows without a Unix shell, and stopping them with all their children | `server/shell.js` |
| Full paths for `cmd`, `taskkill`, `notepad`, `git`; Windows no longer looks for programs in the current folder first | `server/path.js`, `server/find.js` |
| Paths with `\` | `server/describe.js`, `server/find.js` |

The Windows and Linux parts are tested only with pretend paths on macOS. **Nobody has run it on a real Windows or Linux computer yet.** Known: a Claude Code that npm installed as `claude.cmd` cannot be used by the SDK; then the big program is needed.

## Decided

All ten worlds are in as they are, the film and all music and characters too, with credit (`licences.md`). The person's own Claude Code sign-in is used as it is now. Code under MIT; art, voices and music for use with this program.

## What is left, on the day

1. Run `npm ci`, then `npm test`.
2. `node art/npm/release.mjs --to ../release-0.1.0 --public --browser ""` and read `report.txt`. It must end with "all as it should be". It also says when a world is still marked as a draft in `src/next.js`: such a world never comes by chance.
3. `npm login`, as the owner of the name `worst-harness` on npm.
4. `npm publish ../release-0.1.0/worst-harness-0.1.0.tgz --dry-run`, and read the list.
5. The same without `--dry-run`. **This cannot be taken back:** a version number can never be used twice.
6. `npm view worst-harness dist-tags` must say `latest: 0.1.0`. Then `npx worst-harness@latest --demo` in an empty folder.
7. In the project, take `"private": true` away, or leave it as a guard: the command above does not need it to go.

Good to have, not needed: the address of the public repository in `package.json` (`"repository"`). Only then can the page on npm show the picture.
