# The page of worst-harness

One page and two things on it. First a terminal window on a quiet desk that says what this is. Enter, and the window grows until a world fills the page. There a scripted agent works on small jobs without an end. The skin is the real one. Only the agent is a script, and the page says so.

Name and command come from the `package.json` of the project (`name`, `subtitle`).

## Decided

- **The first screen only introduces.** A window like that of a terminal on a Mac of today: rounded corners, title bar, three round buttons, thin light edge, large soft shadow. Behind it hills in the morning, drawn in code. No logo, no menu bar, no wallpaper of anybody. Its measures and colours are in `website/look.js` (`LOOK.window`), and the film takes them from there.
- **The window works.** The title bar drags it. Green or a double click makes it larger and back. Yellow rolls it up for a moment, red shakes it and says that it does nothing. What is typed appears and goes nowhere. Enter always goes in.
- **The world fills the browser window.** No header, footer, frame or button over it. The computer's full screen is never switched on.
- **Never a list of the themes, and never their number.** The visitor finds them one by one. The first change leads to Falling Blocks, then chance decides, and none comes twice before all were there.
- **The script never changes the theme.** The person does, as often as they like, in the middle of a job too. The session goes on.
- **The first screen asks one thing: with sound or without.** Above it stand the three lines of the film ("everyone is building an AI agent" and so on). Enter takes the marked line, "With sound" at first; the choice is remembered. Nothing sounds before it.
- **The command says why it is the worst.** Its output is "zero ergonomics", "zero readability", "zero human code" and, after a beat, "but 100% fun!" in green. The lines come whole, as a program prints. The choice of sound works all the time, any key or click shows everything at once, and on a second visit or with reduced motion all stands there from the start.
- **The switch breathes.** 10 s after a world stands, the switch lights up and fades again, softly, about four seconds a breath, and the label "Change theme" stands beside it. It is the same light that the pointer gives it, through the same value in the theme (`hint` in `src/engine/door.js`). Where that light alone is too weak to be noticed, the theme adds some, in its own material. Nothing gets darker, nothing grows, no layer of sparkles.
- **How long.** Until the switch is used, at most 40 s. In every world, until the person has used it for the first time; after that it comes after 20 s and only for two breaths. It finishes its breath and waits while somebody types, a request stands, or the pointer is on the switch. Reduced motion: it comes up once, slowly, and stays. The times are at the top of `website/src/agent.js` and `website/src/breath.js`.
- **The script makes room for it.** What waits for the person, or hides the switch, comes only after three breaths. The agent looks around meanwhile: it says a sentence, reads, runs a small command, and never thinks longer than 4 s in one piece (`AROUND` in `website/src/parts.js`).
- **Nothing that is typed gets lost.** The terminal has the keys until Enter, also while the world is loaded behind it. What is typed after Enter is kept and handed over as soon as the world has begun. Earlier than that a space would be its start key and vanish.
- **Sessions without an end, by chance.** Invented projects, names, files and numbers. `?seed=7` always plays the same.
- **It never claims what did not happen.** No file is changed before it was read. "Passes" is said only after a run that came after the last fix. After a No the answer says that it is not proven.
- The agent has no name of its own here ("Message the agent"). Nothing is measured.

## What is set in `website/place.json`

- `"published": true` since 2026-12-24 (the user: the website goes out only when the package is on npm). As long as it is `false`, the page says "Coming soon" and there is nothing to copy. `true` takes these words away everywhere, in the terminal, in the answers and on the phone, and the command can be copied. Nothing else has to be changed.
- `"address": ""`. The web address of the page, with https://, as soon as there is one. With it the build names the page and its preview picture (`website/preview.jpg`, 1200x630, chosen by the user: the letters of the worlds, the four lines, Falling Blocks, Season One, Night Shift) for links in posts. Without it links show only the name and one sentence.
- `"hold": []`. What stands here ("season", "abyss", "plate") is left out of a public build completely, files included, and the build looks for their names and files afterwards. It is empty: everything is in, and the artists are credited on `credits.html`, which the build makes from `CREDITS.md`.

## On a phone

No 3D and no skin to load. The three lines, the command, its four lines in two columns, and right below them an upright film: Falling Blocks, Encore, Pixel Quest, and back, with the real ways between them (`check/tallfilm.mjs` films it from a finished build, `check/tallfilm.sh` writes it). Then "Send it to yourself". Small windows and browsers without WebGL 2 get this too, with a sentence that says why.

## How it is made

A small outer page (`index.html`, `outer.js`) and the real skin in a frame of its own. `src/` is not touched: the build copies the project, puts the script in the place of `demo.js`, changes some words, and stops when a place to change was not found. Everything is a plain file. There is no server logic and no account.

The sources are in `agent-skin/website/`. The npm package does not take them along (`files` in `package.json` names what goes in). In that folder:

    node --test test/script.test.mjs     hundreds of invented sessions, without a page
    node build.mjs                       for the public, into out/
    node build.mjs --local               everything, for this computer only
    node serve.mjs 4177                  shows out/ on 127.0.0.1 only
    TOOLS=<...> node check/final.mjs     one of the checks in a real browser; TOOLS is a file beside a node_modules that has puppeteer-core

Git does not have the two films (`loops/phone.mp4`, `loops/car.mp4`, and a first picture of each). Without them the build says so, and the page is not fit for the public. `check/tallfilm.mjs` and `check/tallfilm.sh` make the one for telephones from a finished build, `check/loops.mjs` the other. `FILMS=<folder>` takes them from somewhere else.

## Tested

On 24 December 2026, in Chrome on one Mac, without a visible window, on a public build with all ten worlds. The full set ran on main 98048f6. After that main got `src/engine/first.js` and the page two small corrections for keys, so the points marked with * ran again on that build, and `final.mjs` in Night Shift and Season One.

| What | Result | Check |
|---|---|---|
| Before one can type * | 10 KB, first picture after 0.11 to 0.15 s, keys work after 0.07 to 0.1 s, nothing shifts | `perf.mjs fast` |
| The same on a slow line (1.6 Mbit) and a processor four times slower | first picture 0.4 s, keys work at 0.45 s, world ready after 24 s, longest piece of work 79 ms | `perf.mjs slow` |
| From key to letter | 95 of 100 within 18 ms, on the slow line too; one single letter took 54 ms while the world was loaded | `perf.mjs` |
| World ready behind the terminal | about 4 s, 4 MB | `perf.mjs fast` |
| Terminal keeps the keys while the world is loaded * | every letter heard, fast and slow line; the world does not begin by them | `focus.mjs` |
| Typing right after Enter * | whole and in order: world ready, still loading, reduced motion, and 90 spaces in a row | `keys.mjs` |
| First screen * | all lines after 4 s; at once on a second visit, with reduced motion, by key or click | `start.mjs` |
| All ten worlds in four window sizes, with sound, switch by mouse and by keyboard | no fault | `final.mjs` |
| All 34 kinds of events in all ten worlds | all shown, no errors | `steps.mjs` |
| 40 changes of world in one visit | no errors; page memory 14, 53, 55 MB; graphics 0.97, 1.27, 1.19 GB; pictures as even as at the start | `long.mjs` |
| The switch breathes | after 10 s, after own use after 20 s, label there in 80 to 100% of the light, in all ten worlds | `hints.mjs`, `hint.mjs` * |
| What the breathing costs | nothing that can be measured, 60 pictures a second | `cost.mjs` |
| Label | at least 14 px and 7.6:1 against what is behind it | `contrast.mjs` |
| Moving background of Season One | switch and light within 1 px of the lamp, label within 2.2 px | `depth.mjs` |
| Strawberry in The Kitchen | does not touch switch or label, three taps write three r | `berry.mjs` |
| With and without sound * | silent before the choice; without sound no sound file is loaded | `choice.mjs` |
| Phone page, four sizes | film visible at once and plays by itself, 1.9 MB, no skin loaded | `phonepage.mjs` |

**Still open: the change of world is not even.** On the first visit to a world the picture stands still for up to 225 ms (The Abyss), 223 (tree), 195 (Pixel Quest), 176 (Falling Blocks), 138 (Encore), 123 (tower); town, The Kitchen and Season One stay under 85 (`change.mjs`). The engine is being changed for it. After that the page has to be built and measured again.

**Never tested:** a real telephone, any browser other than Chrome, "Send it to yourself", other computers than this Mac, the strawberry coming by its own chance.
