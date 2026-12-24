# The page of worst-harness

One page and two things on it. First a terminal window on a quiet desk that says what this is. Enter, and the window grows until a world fills the page. There a scripted agent works on small jobs without an end. The skin is the real one. Only the agent is a script, and the page says so.

Name and command come from the `package.json` of the project (`name`, `subtitle`).

## Decided

- **The first screen only introduces.** A window like that of a terminal on a Mac of today: rounded corners, title bar, three round buttons, thin light edge, large soft shadow. Behind it hills in the morning, drawn in code. No logo, no menu bar, no wallpaper of anybody. Its measures and colours are in `play/look.js` (`LOOK.window`), and the film takes them from there.
- **The window works.** The title bar drags it. Green or a double click makes it larger and back. Yellow rolls it up for a moment, red shakes it and says that it does nothing. What is typed appears and goes nowhere. Enter always goes in.
- **The world fills the browser window.** No header, footer, frame or button over it. The computer's full screen is never switched on.
- **Never a list of the themes, and never their number.** The visitor finds them one by one. The first change leads to Falling Blocks, then chance decides, and none comes twice before all were there.
- **The script never changes the theme.** The person does, as often as they like, in the middle of a job too. The session goes on.
- **The hint at the switch is quiet.** Nothing gets darker, nothing grows. The thing itself becomes a little brighter in its own light, with one slow breath, and beside it stands a small label like the others of that world: "Change theme". It never lies on the conversation or on a control.
- **It comes late and at most twice.** 10 s after the first world is there, and 30 s after the second. `FIRST` and `SECOND` at the top of `play/src/agent.js` are these two times. It waits while a request stands, while somebody types or uses something, and while something large happens. It lasts under six seconds. Whoever has used the switch or had the pointer on it gets none.
- **Sessions without an end, by chance.** Invented projects, names, files and numbers. `?seed=7` always plays the same.
- **It never claims what did not happen.** No file is changed before it was read. "Passes" is said only after a run that came after the last fix. After a No the answer says that it is not proven.
- The agent has no name of its own here ("Message the agent"). Sound is off until wanted. Nothing is measured.

## The two switches in `play/place.json`

- `"published": false`. As long as it is false, the page says "Coming soon" and there is nothing to copy. `true` takes these words away everywhere, in the terminal, in the answers and on the phone, and the command can be copied. Nothing else has to be changed.
- `"hold": ["season", "abyss", "plate"]`. What stands here is left out of a public build completely, files included, and the build looks for their names and files afterwards. Season One and Abyss wait for their artists. The plate is the sign in Encore. A build with `--local` has everything and says so in large letters.

## On a phone

No 3D and no skin to load. The same terminal window with a tall film in it, the command, and "Send it to yourself". Small windows and browsers without WebGL 2 get this too, with a sentence that says why. Whether one light world could run live on a phone is being looked into.

## How it is made

A small outer page (`index.html`, `outer.js`) and the real skin in a frame of its own. `src/` is not touched: the build copies the project, puts the script in the place of `demo.js`, changes some words, and stops when a place to change was not found. Everything is a plain file. There is no server logic and no account.

The sources are in `play/`, which git ignores:

    SKIN=<the project> node --test play/test/script.test.mjs   200 sessions
    SKIN=<the project> TO=out node play/build.mjs              for the public
    SKIN=<the project> TO=out node play/build.mjs --local      everything, for this computer only
    node play/serve.mjs 4177 out                               shows it on 127.0.0.1 only

RESULTS
