# Making a theme

## Design principles
0. It is an agent harness, only inspired by games. Working in it for hours comes first; nothing to win, no score.
1. You are inside a real place, not a menu.
2. Reading comes first.
3. Every object means something.
4. Gauges are real things: depth, a candle.
5. Controls are small and real.
6. Big effects only for big moments.
7. Nothing repeats, nothing tires.
8. One world, one style.
9. Original, kind, credited.
10. The picture tells the story, the words stay plain: files, tools, context, session, task.

## 1. Before building
- [ ] The place and its story in one sentence
- [ ] Looks different from the other themes (light, colour, mood)
- [ ] Every element in `UI-MAP.md` has an object
- [ ] Context, compaction and goal have a natural meaning there
- [ ] One still picture, approved by the user

## 2. The agent
- [ ] Prompt, reply, thinking, tokens per second
- [ ] Context, 5-hour and weekly usage, cost
- [ ] Permission, plan, question: by click and by key
- [ ] Labels: lettering of the time and place of the theme, and part of the material (engraved, raised, painted, worn, lit by the same light); flat type on a plate looks pasted on
- [ ] Allow and Deny are rare, most people use auto approve: at rest they are among the smallest things, unlit, never in the best place. When a request waits, it stands in the conversation with its answers under it, and the small controls light up; that is enough. The room goes to the words, the prompt, subagents and Stop
- [ ] Each thing about a request is said once: that it waits, how to answer, what Always allows (a theme that shows the rule itself passes `words.always: false`). Answers stand right under their question and do not move while the person chooses
- [ ] The engine writes the lines Allow, Always and Deny itself (`src/engine/harness.js`, `answers`), and "Send" under a question with several choices. Words in the prompt go along with Deny; nothing but Allow, Always, Y, A and an empty Enter may allow
- [ ] What Allow and Deny of a theme answer now comes from `yesNo(state)` (`src/engine/front.js`) or `harness.decide`: "gate", "plan", "offer" (a form that is only accepted or declined), "link" or null. Never ask `state.gate || state.plan || state.link`: several can be open, and only the one on top is answered. Answer through `harness.act("answer", { choice })` only, never through `game.act`
- [ ] What lay under the pointer when the button went down counts: `tap(e, on)` in `src/engine/drag.js`. A view that follows the hand uses `src/engine/gaze.js` and stands still over the controls and over lines that can be pressed; a near miss of a control may count for it, but never for Allow or Deny
- [ ] Words can be marked and copied, "Copy" and "Newer text" can be pressed (`src/engine/marking.js`). A text drawn on a board tells where it stands: `text.frame`. When a line comes or goes the words glide to their new place instead of jumping: `src/engine/glide.js`
- [ ] Nothing that comes or goes by itself (a note, a hint) may move the lines while the hand is on them
- [ ] A permission shows the whole command, or its start and its end; never a cut without a word. Name, target and answers are in one view in every window from 900x600: long warnings and texts fold with "n more lines", and what is opened keeps name and target in the first row
- [ ] All of Claude's shortcuts, from `src/engine/keys.js`
- [ ] It tells what it has: `offers` in `createHarness` (one line per control: what, how, key, command) fill "?" and the "/" list. Only what works in this theme; nothing that is to be found by chance
- [ ] "? for help" stands at one fixed place in the theme's own material, 4.5:1, clickable (`harness.act("help")`), away from Allow, Deny and Stop. A theme that reads keys itself keeps off while `harness.listed` or `harness.searching`
- [ ] One small thing of its own world leads to another theme (`src/engine/door.js`: click random, right click the list): same material and light, always in the same place of the picture, never over words, not beside Allow, Deny or Stop
- [ ] Model, effort, mode, fast
- [ ] Subagents, background commands, tasks, queue. A click opens each of them: `harness.act("agents" | "shells" | "tasks")`; a queued message comes back with `act("unqueue", { text })`
- [ ] How many subagents work now is readable at a glance, without a click. One click leads to the list, one more to the conversation of one of them. A thing in the world that stands for a subagent says its name when pointed at, and opens it
- [ ] A subagent's own conversation can be opened (`state.stories`, `src/engine/tale.js`; `src/engine/visit.js`). Words typed there go to the main agent, and the screen says so. Stop stops only that one. A permission says who asks
- [ ] A mouth that speaks has a few drawn shapes, one at a time, never blended, and is shut in pauses and when nothing is said (`src/themes/season/lips.js`)
- [ ] A figure on the screen may answer a touch (`src/themes/season/tap.js`): only on the page, never to the agent, never over text or a question, and the prompt keeps the cursor
- [ ] What only looks says it in words too: clothes show the model, and its name stands beside them
- [ ] Skills, MCP, memory, earlier sessions
- [ ] Sentences that say where words go use the agent's own name, `agentName(game.state)` from src/engine/agent.js: "Message Codex"
- [ ] Commit, push, pull request (`state.session.pr`; `act("follow", { url })` opens it), folder, branch, cost
- [ ] Error, retry, interrupt, lost connection

## 3. Tool calls
- [ ] One cell between two paragraphs, one or two lines
- [ ] The next call replaces the last, with the theme's own transition
- [ ] A click opens the list
- [ ] Each kind of tool has its own short effect
- [ ] A skill is equipment that stays while it is in use

## 4. Big moments
- [ ] Loading scene from the theme's own models
- [ ] Task done: several versions, none twice in a row
- [ ] Goal reached: the rare, big one
- [ ] Compaction: a scene of its own, and a new place after it
- [ ] The way in: every theme brings an element of its own that its world is made of (water, leaves, a cloth, a television that is switched over, panes of its own glass, blocks that are dug away). It is one file in `src/engine/crossing` and its name in `variants.js`. It covers the old picture, holds as long as the new world needs without looking stuck, and opens onto the new world itself: where that is to be seen the picture of the way in is clear, never a photograph of the world (`stage.js`). One idea and one movement: no second act, no scene of its own in between, no empty moment. Look at a single thing of it large first. Until it is there the old picture comes loose as grains; that is a stopgap, a finished theme does not use it

## 5. World
- [ ] Made of parts, composed with `src/engine/weave.js`
- [ ] Steered by what the agent does, the prompt and chance
- [ ] Changes happen out of sight; a rewind shows the same places

## 6. Feel
- [ ] Own fonts: text, labels, titles
- [ ] Own cursor for press, drag, turn, open, allow, deny
- [ ] Own music and effects, quiet when idle, tested by ear
- [ ] One thing of the scene switches the sound (`act("sound")`, `loudness` in `src/engine/sound.js`) and says in its hint whether it is on
- [ ] Its own skeleton: where text, prompt and controls stand differs from every other theme, not only art and camera
- [ ] Real things stay: an object of the scene never appears or vanishes with its content (an empty flap is a blank flap); it moves, turns, or is carried away
- [ ] Text is on its surface, not over it: it takes the same light, grain and cuts as the thing it is written on (the split of a flap goes through the letter)
- [ ] Easter eggs: never by command, never listed, never on a schedule; a hidden chance that grows, so that they surprise but are met (`src/engine/chance.js`, as in `src/themes/tower/company.js`)

## 7. Before release
- [ ] Words stand on a ground of their own, never on the picture alone. Measured from a rendered picture with the letters taken away: text 7 to 1, small labels 4.5
- [ ] Replies are Markdown (`src/engine/markdown.js`, drawn by `prose.js`): headings, bold, code, a table and a link look at home there; `createText({ marks })` sets their colours, `marks.pen` draws the lines, bullets and boxes in the hand of the theme, `panel.tagged` the name of a tool
- [ ] A line of prose is at most about 90 letters; code, tables and calls may use the full width (`column` of `createText`). A board whose lines are fixed things, like flaps, passes `flaps`: finished lines then stand still and a full board moves on by whole lines
- [ ] Text contrast at least 4.5 to 1 in every state, also at the brightest moment of an effect
- [ ] No effect passes through or in front of words
- [ ] 10 ms a frame at most on a 4K screen (`src/engine/film.js`), no freeze at first use
- [ ] `npm run test:tools -- <theme>` ends with "all fine": every kind of tool call with odd texts, and each part broken on purpose. `mount()` gives out its `parts` {name: object with `update`}, with the `renderer`, so that one that fails cannot stop the picture (`src/engine/guard.js`)
- [ ] Text that has only so much room is cut with `fitted()` from `src/engine/fit.js`, never letter by letter in a loop with `measureText`: a long path stops the picture for seconds
- [ ] First picture within 0.1 s, ready within 1 s
- [ ] Large pictures are AVIF: write a .webp (quality 92, the lossless original kept in `art/`), name it in the code, then `node art/pictures/avif.mjs --put`. Tables that a shader reads (depth, normals, masks) stay lossless .webp. Music: Opus 96 kbit/s, voice mono 44, both cut from the recording, never packed twice
- [ ] Reduced motion works
- [ ] Windows from 900x600 to 2200x900: the answers of a permission are never cut off. Each one takes a press on at least 24 px of height, with 16 px between two of them (text.js does it for the lines in the conversation)
- [ ] Japanese, Chinese, Korean and emoji: in a reply, in code, in a choice, and typed with an input method (`src/engine/script.js`)
- [ ] A real session with Claude and with Codex, including a permission: Always shows the exact rule, or is not offered
- [ ] A key or click meant for "next" never answers what has just appeared: no press or click answers in the first 0.8 s, and nothing that began before it
- [ ] Plain keys answer only when the request has been in sight for 0.8 s and nobody typed in the last 0.8 s; a held key never does; A only marks the rule. The same goes for arrows and Tab: before that they belong to the prompt, the list of answers opens with nothing marked (a theme gets -1 in `glass.menus`), and Enter takes only what was marked in it afterwards. `harness.key` does this for every theme, so a theme passes its keys there and answers nothing by itself
- [ ] `game.act` returns false when nothing was sent, and the words then stay in the prompt. A theme that sends words by itself does the same
- [ ] What is lit is what Enter takes: with the pointer on Deny, Enter denies. Every control goes through `cursor.show()`, the keys ask `src/engine/pointed.js`; between pointer and arrow keys the last one counts
- [ ] It can be left and entered at any moment (`/theme`, `src/next.js`): `dispose()` ends every listener, timer and sound, `prepare()` reads again what a visit uses up, and nothing begins anew
- [ ] Fonts and art: licences and credits
