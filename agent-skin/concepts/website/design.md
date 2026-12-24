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
- **The switch breathes.** 10 s after a world stands, the switch lights up and fades again, softly, about four seconds a breath, and the label "Change theme" stands beside it. It is the same light that the pointer gives it, through the same value in the theme (`hint` in `src/engine/door.js`). Where that light alone is too weak to be noticed, the theme adds some, in its own material. Nothing gets darker, nothing grows, no layer of sparkles.
- **How long.** Until the switch is used, at most 40 s. In every world, until the person has used it for the first time; after that it comes after 20 s and only for two breaths. It finishes its breath and waits while somebody types, a request stands, or the pointer is on the switch. Reduced motion: it comes up once, slowly, and stays. The times are at the top of `website/src/agent.js` and `website/src/breath.js`.
- **The script makes room for it.** What waits for the person, or hides the switch, comes only after three breaths. The agent looks around meanwhile: it says a sentence, reads, runs a small command, and never thinks longer than 4 s in one piece (`AROUND` in `website/src/parts.js`).
- **Sessions without an end, by chance.** Invented projects, names, files and numbers. `?seed=7` always plays the same.
- **It never claims what did not happen.** No file is changed before it was read. "Passes" is said only after a run that came after the last fix. After a No the answer says that it is not proven.
- The agent has no name of its own here ("Message the agent"). Nothing is measured.

## The two switches in `website/place.json`

- `"published": false`. As long as it is false, the page says "Coming soon" and there is nothing to copy. `true` takes these words away everywhere, in the terminal, in the answers and on the phone, and the command can be copied. Nothing else has to be changed.
- `"hold": []`. What stands here ("season", "abyss", "plate") is left out of a public build completely, files included, and the build looks for their names and files afterwards. It is empty: everything is in, and the artists are credited on `credits.html`, which the build makes from `CREDITS.md`.

## On a phone

No 3D and no skin to load. The three lines, the command, and right below them an upright film: Falling Blocks, Encore, Pixel Quest, and back, with the real ways between them (`check/tallfilm.mjs` films it from a finished build, `check/tallfilm.sh` writes it). Then "Send it to yourself". Small windows and browsers without WebGL 2 get this too, with a sentence that says why.

## How it is made

A small outer page (`index.html`, `outer.js`) and the real skin in a frame of its own. `src/` is not touched: the build copies the project, puts the script in the place of `demo.js`, changes some words, and stops when a place to change was not found. Everything is a plain file. There is no server logic and no account.

The sources are in `agent-skin/website/`. The npm package does not take them along (`files` in `package.json` names what goes in). In that folder:

    node --test test/script.test.mjs     hundreds of invented sessions, without a page
    node build.mjs                       for the public, into out/
    node build.mjs --local               everything, for this computer only
    node serve.mjs 4177                  shows out/ on 127.0.0.1 only
    TOOLS=<...> node check/final.mjs     one of the checks in a real browser; TOOLS is a file beside a node_modules that has puppeteer-core

Git does not have the two films (`loops/phone.mp4`, `loops/car.mp4`, and a first picture of each). Without them the build says so, and the page is not fit for the public. `check/tallfilm.mjs` and `check/tallfilm.sh` make the one for telephones from a finished build, `check/loops.mjs` the other. `FILMS=<folder>` takes them from somewhere else.

RESULTS
