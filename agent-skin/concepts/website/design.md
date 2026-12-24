# The demo page

**Paused.** The user wants to talk about the web page later; the other themes come first. This page says what is decided, what works, and where to go on.

One page. A plain terminal says what agent skin is, Enter turns it into a place, and there a scripted agent works on small jobs. The skin is the real one. Only the agent is a script, and the page says so.

Pictures (1600x900, real skin): `a-first-screen.jpg`, `a-the-terminal-turns.jpg` (inside, three subagents), `a-further-moments.jpg` (older: the change, the request, Tiny Town), `b-choose-a-place.jpg` (the direction not taken).

## Decided

- **Direction A, the terminal turns into the place.** From B it keeps one thing: a small picture of a place when the pointer or the keyboard rests on its name.
- **The first screen only introduces.** No job, no test output, no teaching.
- **Inside, the script shows the different kinds of actions, with chance.** Two visits do not look the same.
- Night Shift starts, then Tiny Town, The Tower, The Tree. Season One and Abyss are left out of the build until their artists agree; the kitchen and the pixel place are drafts. So compaction is shown where one is, not in the boat.
- Never full screen by itself. Sound is off until wanted. Nothing is measured.
- `npx agent-skin` is a **placeholder** until the name is chosen. It is one constant, in `place.json` (`install`, `chosen`).
- The agent has no name of its own on this page ("Message the agent"). The build changes a copy; the real app keeps the real name.

## The first screen

    $ npx agent-skin

    Your coding agent, in a place you like to work in.
    It stays the same Claude Code or Codex. Only the window changes.
    Here a script plays the agent. Watch it, or take over at any time.

    Press Enter to go in.

The place is fetched while one reads. Whoever is faster sees "Fetching the place, only this once: 40%" and then goes in by itself. On Enter the letters rush past and the road opens.

Measured on this computer, with the split build: the page stands after 0.1 s, and the first visit fetches 5.7 MB until one is in the car (7.1 before). At 20 Mbit/s that is about 2.5 seconds, at 5 Mbit/s about 9 (calculated). Without the other cars in the first picture it would be about 3.5 MB less (estimated).

## The jobs, with chance

Written and tested without a page, **not yet connected to it**. Today the page still plays one fixed job (the checkout test).

Six invented jobs in six languages:

| Project | Job | Language |
| --- | --- | --- |
| teashop | A checkout test that fails now and then | TypeScript |
| orchard | A yearly report that takes minutes | Python |
| tidemark | A crash on empty lines | Rust |
| postbox | Connections that are never closed | Go |
| gardenclub | A menu that covers the search field on phones | CSS |
| choirbook | Names that lose their accents in the export | Ruby |

**In every round:** search, effort or model or Fast, a request, two to four subagents, a change of place, an edit, and an answer that says whether it is proven.

**Dealt from a shuffled pack, three to a round, so that they take turns:** plan, web search, question, background command, queued message, undo, a second failure, goal, full context with compaction. Pairs that do not fit together are never dealt together.

**Left to chance besides:** the job, how it is asked, which files, which subagents and in which order, all numbers and pauses, now and then an edit that fails once, now and then a No, a commit at the end. A round takes one to two and a quarter minutes. `?seed=7` always plays the same.

**It never claims what did not happen.** No file is changed before it was read. "Passes" is said only after a run that came after the last fix. After a No the answer says "Not proven: you did not let me run it."

**The sentences.** Each kind of action has one short sentence at the thing itself, once in a visit, and none for what the visitor already did. For example "It asks first: press Y or N. Nothing really runs here." or "Each one is a subagent. Click one to look inside." Only one stands at a time. All of them are in `WORDS` in `script.js`.

**Taking over.** The script waits 11 seconds for an answer and then answers itself; while somebody has the hand on it, 45. Free words get an honest answer: this is a demo, and what a real agent would do. Stop stops.

## What is tested

| | State |
| --- | --- |
| The jobs, without a page: 200 seeds with three rounds each. Every round ends, has the request, the subagents and the change of place early, and contradicts nothing | Passes |
| The same: always No; all subagents stopped; two rounds never equal; the same seed equal; every sentence once | Passes |
| Page as it is now: first screen, small picture at a name, the change, the car, a request answered with Y, three subagents, the note off the words | Passes in the browser, no errors |
| Free text, No, Stop, a look inside a subagent, keyboard only, change to Tiny Town in the middle, 420x800 with touch, no WebGL | Passed on the build **before** the new first screen, not repeated |
| Enter before the place is there | Passed before; the new line with the percentage was not looked at |
| Reduced motion | Works; the loading picture flashed. Changed since, not looked at again |
| "Larger" | Works; the place of a note after it was changed since, not looked at again |
| Sound on and off, The Tower and The Tree in the page, a start in another place, other browsers than Chrome, a real telephone, a slow line | Not tested |

## What is missing

1. Connect the jobs: `agent.js` has to play `script.js` instead of its fixed job, and `notes.js` needs a place for each new kind of sentence.
2. Notes in the other places. Today only the car can say where its things are. Wanted from the skin: `theme.where(name)`, with a test, as a patch to be asked about first.
3. The other cars after the first picture, also a patch. Their imports go into a file of their own that is fetched later; if it does not come, the road goes on without them. A subagent that starts before its car is there has to wait for it.
4. The table above, repeated on the new build.
5. A film of 20 seconds of the change, and the film for small windows (a picture stands in for it). "Film" and "Source" lead nowhere yet.
6. The name, a place to host it, and the word of the two artists.

## The frame around it

Before Enter: the name, the places, sound, size, film, source. After it also one sentence, the install line and "A demo: the agent is a script. Nothing you type leaves this page." No menu, no list of advantages, no second page.

The frame takes its colours from the place that is on, and the light of the window falls on the page around it. "Larger" fills the browser window except for one line, which holds "Smaller".

## When it cannot work as meant

- **Telephones and small windows:** the film (for now a picture) and a clear word: the whole thing runs in the browser, on a computer. The skin is not fetched, 0.2 MB in all.
- **No WebGL 2, or only software drawing:** the same, with the reason.
- **Keyboard only:** Enter goes in. The skin needs Tab for itself, so F6 leaves the window; that is said when Tab is pressed.
- **Reduced motion:** the terminal is replaced at once, without the rush.

## How it is made

A small outer page and the real skin in a frame of its own, so its keys, title and address stay its own. `src/` of the project is not touched: the build copies it, puts the script in the place of `demo.js`, takes out the places that wait, and checks that each change was really found. Everything is a plain file; there is no server logic and no account.

The sources are in `play/`, which git ignores:

    node --test play/test/script.test.mjs                 the 200 seeds (SKIN=<the project>)
    SKIN=<the project> node play/build.mjs                 builds play/out
    node play/serve.mjs 4173                               shows it on 127.0.0.1 only

**The build needs `build.mjs --split`, which is not in the project yet.** Until that has landed, it cannot be built from the project alone.
