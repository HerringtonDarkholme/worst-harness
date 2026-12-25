# The page of worst-harness

One page and two things on it. First a terminal window on a quiet desk that says what this is. Enter, and the window grows until a world fills the page. There a scripted agent works on small jobs without an end. The skin is the real one. Only the agent is a script, and the page says so.

Name and command come from the `package.json` of the project (`name`, `subtitle`).

## Decided

- **The first screen only introduces.** A window like that of a terminal on a Mac of today: rounded corners, title bar, three round buttons, thin light edge, large soft shadow. Behind it hills in the morning, drawn in code. No logo, no menu bar, no wallpaper of anybody. Its measures and colours are in `website/look.js` (`LOOK.window`), and the film takes them from there.
- **The window works.** The title bar drags it. Green or a double click makes it larger and back. Yellow rolls it up for a moment, red shakes it and says that it does nothing. What is typed appears and goes nowhere. Enter always goes in.
- **The world fills the browser window.** No header, footer, frame or button over it. The computer's full screen is never switched on.
- **Never a list of the themes, and never their number.** The visitor finds them one by one. The first change leads to Falling Blocks, then chance decides, and none comes twice before all were there.
- **The script never changes the theme.** The person does, as often as they like, in the middle of a job too. The session goes on.
- **The first screen asks one thing: with sound or without.** Above it stand the three lines of the film ("everyone is building an AI agent" and so on). Enter takes the marked line, "With sound" at first; the choice is remembered. Nothing sounds before it, and no output for sound is opened before it, not even a silent one (`check/early.mjs`, in a browser that would allow a sound without a press).
- **The command says why it is the worst.** Its output is "zero ergonomics", "zero readability", "zero human code" and, after a beat, "but 100% fun!" in green. The lines come whole, as a program prints. The choice of sound works all the time, any key or click shows everything at once, and on a second visit or with reduced motion all stands there from the start.
- **Each world shows its best part once.** Two seconds after a world stands its most interesting part shows itself, by the controls and movements it has anyway (`website/src/showing.js`): Night Shift the screen of the subagents, Season One the menu with another model and other clothes, Falling Blocks a full row, The Kitchen its card, Tiny Town the small trains and the board, The Tree the robins and the woodpecker, The Tower a test that fails and then passes, Encore three musicians, The Abyss a sonar ring, Pixel Quest the animals. Any press before that and nothing opens; any press after it and it stays. A menu shuts at 4.45 s, because every world hides its switch while a menu is open. In the first 8 s the script asks nothing.
- **The switch breathes.** 5 s after a world stands (the user, 2026-12-25: 10 s is too much), the switch lights up and fades again, softly, about four seconds a breath, and the label "Change theme" stands beside it. It is the same light that the pointer gives it, through the same value in the theme (`hint` in `src/engine/door.js`). Where that light alone is too weak to be noticed, the theme adds some, in its own material. Nothing gets darker, nothing grows, no layer of sparkles.
- **How long.** Until the switch is used, at most 40 s. In every world, until the person has used it for the first time; after that it comes after 20 s and only for two breaths. It finishes its breath and waits while somebody types, a request stands, or the pointer is on the switch. Reduced motion: it comes up once, slowly, and stays. The times are at the top of `website/src/agent.js` and `website/src/breath.js`.
- **The script makes room for it.** What waits for the person, or hides the switch, comes only after three breaths. The agent looks around meanwhile: it says a sentence, reads, runs a small command, and never thinks longer than 4 s in one piece (`AROUND` in `website/src/parts.js`).
- **Nothing that is typed gets lost.** The terminal has the keys until Enter, also while the world is loaded behind it. What is typed after Enter is kept and handed over as soon as the world has begun. Earlier than that a space would be its start key and vanish.
- **Sessions without an end, by chance.** Invented projects, names, files and numbers. `?seed=7` always plays the same.
- **It never claims what did not happen.** No file is changed before it was read. "Passes" is said only after a run that came after the last fix. After a No the answer says that it is not proven.
- The agent has no name of its own here ("Message the agent"). With a token in `place.json` the page counts visits with Cloudflare's Web Analytics (`website/visits.js`), nothing else; asked about it, the agent says so. The npm package measures nothing, and `test/unmeasured.test.mjs` looks into its finished page.

## What is set in `website/place.json`

- `"published": true` since 2026-12-24 (the user: the website goes out only when the package is on npm). As long as it is `false`, the page says "Coming soon" and there is nothing to copy. `true` takes these words away everywhere, in the terminal, in the answers and on the phone, and the command can be copied. Nothing else has to be changed.
- `"address"`. The web address of the page, with https://. With it the build names the page and its preview picture (`website/preview.jpg`, 1200x630, chosen by the user: the letters of the worlds, the four lines, Falling Blocks, Season One, Night Shift) for links in posts. Without it links show only the name and one sentence.
- `"visits": ""`. The token of the site in Cloudflare's Web Analytics. Empty: nothing is counted, no other host is let in by the headers, and the agent says that there is no tracking.
- `"hold": []`. What stands here ("season", "abyss", "plate") is left out of a public build completely, files included, and the build looks for their names and files afterwards. It is empty: everything is in, and the artists are credited on `credits.html`, which the build makes from `CREDITS.md`.

## On a phone

The worlds cannot run there, so the page is a film of them (`website/phone.js`). The user wants it across, always. A page cannot turn an iPhone (`screen.orientation.lock` is missing in Safari; Chrome on Android has it, only in full screen). So on a telephone the page is one screen across: held upright it lies on its side, with its upper edge at the right, and one turns the telephone. Then the browser turns the page and the rule for upright ends; nothing is loaded again. A small telephone turns once and says so, for four seconds. A tap on the film goes to full screen on Android and stays across there.

The first screen is the terminal alone, from edge to edge, as on a computer (`website/first.js`; the user, 2026-12-25: "on mobile should still have the terminal on the first screen", with the typing, its sound and a little vibration). Nothing of a world is seen. Nobody has to touch anything (the user, 2026-12-25: "I don't think you need a tap to start on mobile"): the cursor blinks for about half a second, then the typing begins by itself, at the pace of the computer. Sound and vibration are allowed only after a touch, so it types silently and "tap for sound" stands small under it; the first touch brings both from that letter on and restarts nothing, the second shows all of it at once. Where the browser lets sound be without a touch it is there from the first letter and nothing is said. In a hidden tab nothing begins. Then Enter, the four lines, "The real one runs on your computer.", and after a second and a half the way into Night Shift, the first world of the film: the letters are drawn out into lines of light and the road stands there. About ten seconds from the first picture to the film.

The way is made ready while the terminal stands still, and the graphics chip is asked there how long a layer of it takes. A quick one draws all of it, a slower one fewer and softer layers (three kinds, hardly to be told apart), and one that is too slow even for the least of them lets the terminal come nearer and give way to the road, without lines. `data-way` on the page says which one it was.

The way waits until the film can play on without a stop. The host sends no parts of a file. Chrome plays a film while it comes; from its first seconds the page sees whether the line is quicker than the film. Safari, and a slow line in Chrome, get it read whole first. As long as that takes, the terminal stays and says "Loading the film: 40%", for thirty seconds at most, because the command to copy lies behind it.

The keyboard is the one from the opening of the film, computed in the page (`website/strokes.js`, no file). The comments run at 37 letters a second, so only every second letter sounds there, and one pulse of 9 ms comes for each word; the command has a stroke and a pulse for every letter, Enter a heavier stroke and 24 ms. Sound and vibration need a touch first (MDN, User activation). An iPhone has no vibration for web pages, and with the switch at its side on silent it gives no sound; nothing is done against that. With reduced motion the whole terminal stands at once, silent, and a tap goes on.

Then the film fills the screen, and the terminal lies over it folded to the command with Copy. The three lights open it, and it folds again after six and a half seconds, unless somebody touches it. "Turn your phone" is shown on the film to whoever holds it upright, never over the typing. With reduced motion the film waits for a tap and nothing folds by itself. Telephone means touch and a shorter side under 600: tablets, small windows and browsers without WebGL 2 keep an upright page with the same film in it, and a sentence that says why.

The film is `loops/wide.mp4`, 33 seconds, 1280 x 640, 4.0 MB, H.264 Main at level 3.1, which every Android phone has to decode: Night Shift, Falling Blocks, Season One, Encore, Tiny Town, The Abyss and back, with the real ways between them, in a window of 1000 x 500 so that its letters can be read. `check/widefilm.mjs` records it from a finished build. It begins seven seconds after the car, because the display in the car first shows its own start.

## How it is made

A small outer page (`index.html`, `outer.js`) and the real skin in a frame of its own. `src/` is not touched: the build copies the project, puts the script in the place of `demo.js`, changes some words, and stops when a place to change was not found. Everything is a plain file. There is no server logic and no account.

The sources are in `website/`. The npm package does not take them along (`files` in `package.json` names what goes in). In that folder:

    node --test test/script.test.mjs     hundreds of invented sessions, without a page
    node build.mjs                       for the public, into out/
    node build.mjs --local               everything, for this computer only
    node serve.mjs 4177                  shows out/ on 127.0.0.1 only
    TOOLS=<...> node check/final.mjs     one of the checks in a real browser; TOOLS is a file beside a node_modules that has puppeteer-core

Git does not have the film (`loops/wide.mp4`, and its first picture). Without it the build says so, and the page is not fit for the public. The build takes it from `concepts/website/films`, `FILMS=<folder>` from somewhere else. `check/widefilm.mjs` and `check/widefilm.sh` make it.

## On Cloudflare Pages

Decided on 25 December 2026, because static files cost nothing there and Vercel's free plan ends at 100 GB a month. The steps are in `concepts/release/website.md`. The build writes `out/_headers` (from `website/host.mjs`), and `serve.mjs` reads the same file, by the rules in Cloudflare's docs: `x.html` leads to `x` (so the skin is asked for as `skin`), a missing file gives `404.html`, and a film or a sound is never sent in parts. Safari wants films in parts, so the page reads its film whole and plays it from memory. The build stops above 1,000 files, at a file over 25 MiB, and at a rule that is too long.

- Files with a hash in the name (`a/`, `c/`) are kept for ever, all others are asked for again each time.
- A world is fetched ahead only for people who are likely to change: their pointer came near the switch, they have changed before, or they have stayed 45 s and pressed something. The rest of the pictures of the world they are in waits for that too.
- Rare Chinese and Japanese letters are left out here; a face of the system draws them. The program has them in files of their own and reads them when they are needed.
- 16 pictures are packed again for the website (`website/smaller.json`). One that has changed since then is left as it is.

What a visitor loads (25 December 2026, from https://worst-harness.pages.dev, 0.1.1, empty store, the order Night Shift, Falling Blocks, Season One, The Tree, Encore, 12 to 20 s in each):

| Up to here, in all | Without sound | With sound |
|---|---|---|
| The terminal takes keys (0.2 s) | 0.01 MB | 0.01 MB |
| Night Shift ready behind it (1.2 s), and 20 s there | 3.98 MB | 3.99 MB |
| One change (Falling Blocks) | 6.0 MB | 7.0 MB |
| Four changes, five worlds | 17.9 MB | 19.3 MB |
| The same visitor again | 0.0 MB | 0.0 MB |

The Tree alone is about 7 MB. From the press until the new world has arrived: 2.4 to 3.5 s on a fast line. 100 GB are about 25,000 visitors who only look at Night Shift, or 5,000 who see five worlds. Cloudflare Pages does not count them.

The whole page: 81.1 MB in 647 files. Pictures 33, music and sounds 26, models 7, code 6, letters 5, the film for telephones 4.0.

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
| 40 changes of world in one visit | no errors, one graphics context at a time; page memory 15, 114, 92 MB at the start, after 20 and after 40; graphics 0.94 to 1.5 GB, by world; pictures as even as at the start (0.1.1) | `long.mjs` |
| The best part shows itself | open at 2 s (half a second more or less), light at 5 s, no request before 8 s, in all ten worlds | `showing.mjs`, `hands.mjs` |
| The switch breathes | after 5 s, also after own use, label there in 80 to 100% of the light, in all ten worlds | `hints.mjs`, `hint.mjs` * |
| What the breathing costs | nothing that can be measured, 60 pictures a second | `cost.mjs` |
| Label | at least 14 px and 7.6:1 against what is behind it | `contrast.mjs` |
| Moving background of Season One | switch and light within 1 px of the lamp, label within 2.2 px | `depth.mjs` |
| Strawberry in The Kitchen | does not touch switch or label, three taps write three r | `berry.mjs` |
| With and without sound * | silent before the choice; without sound no sound file is loaded | `choice.mjs` |
| The graphics chip loses everything (Night Shift, The Tree, Encore) | the same world again after 1.1 to 1.4 s, conversation and typed text kept; the second time within a minute one sentence and "Load again" | `lost.mjs` |
| Phone page, four telephones and a tablet | the terminal alone first, typed by itself at once, sound and pulses only after a touch, nothing in a hidden tab, on a slow line the way waits, then the film; one screen across, turning loads nothing again, folds and comes back, every button at least 38 high, no skin loaded | `phonepage.mjs` |

**Still open: the change of world is not even.** On the first visit to a world the picture stands still for up to 225 ms (The Abyss), 223 (tree), 195 (Pixel Quest), 176 (Falling Blocks), 138 (Encore), 123 (tower); town, The Kitchen and Season One stay under 85 (`change.mjs`). The engine is being changed for it. After that the page has to be built and measured again.

**Never tested:** a real telephone, any browser other than Chrome, "Send it to yourself", other computers than this Mac, the strawberry coming by its own chance.
