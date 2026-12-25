# Season One: design, waiting for approval

An anime you can play. In a small town by the sea there is a repair shop for broken machines. Whenever something fails without a reason, a
**bug** lives in it: a small, cheeky spirit. The agent is the repairer, you are the new partner. Every task is a case.

Everything is original: town, characters, spirits, music. No real or borrowed characters.

## Why this kind of game
A visual novel already has what an agent has. Nothing needs to be explained:

| In a visual novel | In the agent |
|---|---|
| Text with a character beside it | The conversation |
| Choice box | Permission, plan, question with options |
| Log | Transcript |
| Save and load | Earlier sessions, rewind |
| Auto | Permission mode |
| Fast | Fast mode |
| Route map | Git branches and the plan |
| Picture gallery | Finished tasks |
| Episode | One context window |

## The view
- **Left two thirds: words.** A large sheet of cream paper, slightly see-through, dark ink. Some visual novels fill the screen with text in
  this way, so it is true to the kind of game. This is our first bright theme.
- **Right third: the character**, from the knees up, drawn, always a little in motion.
- **Behind: the place**, painted in layers that shift slightly with the mouse.
- **Bottom edge: a thin row of paper tabs** with the buttons, as visual novels have. A drawn game may have a menu; it stays small.

## The cast
The models already have the names of a cast. All are adults, everyday clothes, friendly, each with an own silhouette, colour and voice sound.

| Model | Character |
|---|---|
| Opus | The master repairer. Calm, long coat, a tuning fork behind the ear |
| Sonnet | Writes everything down. Quick, scarf, pencils in the hair |
| Haiku | Says little and is already done. Raincoat, paper boat, three-line replies pinned to the wall |
| Any other | The guest from the next town, with a suitcase |
| Subagents | Helpers from the neighbourhood, small, each with a name badge: the baker, the postwoman, the ferry captain ... |

Changing the model is a scene: one bows out, the other comes in. An unofficial fan cast, not mascots of a company; this is said on the title.

## The face shows the state
| Agent | Character |
|---|---|
| Idle | Looks out of the window, drinks tea, dozes off late at night |
| Thinking | Taps the pencil, eyes up, small notes float past |
| Reading | Glasses on, turns pages |
| Editing | Sleeves up, tool in hand |
| Running a command | Pulls the big lever of the workbench and holds the ears shut |
| Web | On the old shop telephone |
| Error | Tiny comic version with a sweat drop, then rolls the sleeves up again |
| Waiting for you | Looks straight at you, holds the choice out |
| Done | Proud, thumbs up, a cookie |

The mouth moves while words come in. Tokens per second are the speed of the talk sound, and wind in hair and curtain.

## An episode is a context window
- **Context left is the time left in the episode.** The day outside goes with it: morning, noon, golden hour, dusk, stars. A small line under
  the paper shows it in minutes and percent.
- **At half time** comes the mid-episode card, two seconds, a new drawing each time.
- **Compaction is the end of the episode.** The credits roll, and they are true: the files are the cast, the tools the crew ("Read, 14
  scenes"). Then "Next time", a preview with the title of the open task. Then the next morning. The shop's notebook keeps the summary.

## What stands for what
| In the agent | In the shop |
|---|---|
| Your prompt | Your own line, in your colour, written at the foot of the paper |
| 5-hour and 7-day limits | The teapot, and the calendar on the wall |
| Cost | The till |
| Effort | The flame under the kettle, turned with a knob |
| Task list | Order slips on a string |
| Queued messages | The letterbox |
| Background command | The washing machine in the corner, turning until it ends |
| Skill | A new tool belt or outfit part, worn while in use |
| Connected tools (MCP) | Plugs in the workbench. One that needs sign-in hangs loose |
| Memory | A photo pinned to the wall |
| Commit, push, pull request | The parcel is tied, the postwoman takes it, the ferry sails |
| Compact, Rewind, Diff, Plan, Tasks, Usage, Log | The paper tabs |
| Stop | The shop bell |

## Tool calls
- **One slim strip across the paper**, a cut-in: the character's eyes or hands, speed lines, the name of the tool, the detail.
- **The next call replaces it** with a fast slide, like the next panel. Large cut-ins only for skills and for the last blow against a bug.
- **Failed:** the strip cracks and a bug sticks out its tongue.

## Big moments
- **Task done:** the bug is caught in a jar, bows and turns out to be nice. The case gets a picture in the gallery. Several endings, never
  two alike in a row.
- **Goal set:** a poster appears in town: "Season finale".
- **Goal reached:** the finale. The whole town, all helpers, lanterns, fireworks over the sea, one large painted picture.
- **Loading:** a one-second opening: title, wind, a leap, the shop door opens.

## The town builds itself
- **Places from parts:** shop, harbour, hill shrine, tram stop, roof, market, beach, lighthouse; sky, clouds, wires, roofs, plants and
  passers-by are combined anew for each episode.
- **What steers it:** the kind of work picks the place, many calls bring more people, errors bring rain, rest brings cats.

## Style
- **Look:** clean ink lines, two-step shading, painted backgrounds, big clouds, soft light through leaves. Film-like, not cheap.
- **Colour:** cream `#fbf4e6`, ink `#2b2a3a`, sky `#7cc4ee`, coral `#ff7f6b`, leaf `#6fb98f`. Dusk and night change the world, not the paper.
- **Type:** a round friendly face for words, a clear monospaced one for code, a brush face for titles and sound words.
- **Cursor:** a small paper plane that folds itself for press, drag, open and answer.
- **Motion:** held drawings with small living parts, as in good animation. No shaking screen, no fast flashes.

## Sound
- **Music:** piano, light drums, whistling, one theme that comes back in every mood. Opening and closing song without words.
- **Voices:** no speech, a soft tone per character. **Effects:** paper, bell, kettle, cicadas, tram, sea, comic pops.

## Easter eggs
| Who | When |
|---|---|
| The whale maid | Comes ashore as a guest, in her own drawn style, only with the consent of her artists |
| The shop cat | Sits on the paper, only while nothing is happening |
| The rubber duck | A client with a problem. Listens until you have solved it yourself |
| Beach episode | One rare episode with no bug at all: the bugs are on holiday. Everybody eats watermelon, fully dressed |

## How it gets built
- **Drawn in code:** curves in layers, moved by a small rig: eyes, brows, mouth, head, hair, arms. No light renders, no 3D models, so it is
  light on the computer. Limit 6 ms a frame at 4K size.
- **The risk is the drawing.** Faces are the hardest thing to make in code. So the first thing to show is one character with six faces, in
  front of the shop. If it does not look like real anime, we stop there and look for an artist before anything else is built.

## Event pictures (CGs)
Decided with the user on 2026-12-22: the lead is **Claude-chan**, drawn with Codex from the canonical sheet in `season/ref/`; her clothes change with the
scene. The look is a Japanese galgame: event CGs, standing sprites (tachi-e) with face variations, title, eyecatch. Text and buttons stay live.

| Agent event | CG | Shown |
|---|---|---|
| Session starts | First morning: she opens the shop doors | Title, once |
| Task done | Caught in a jar, and others in turn | 3 s behind the paper, then in the gallery |
| Tool or test fails several times | Sharing an umbrella | Short; a single failure is only a pout |
| Context half full | Eyecatch card | 2 s |
| Compaction | Asleep over the notebook, then credits | Until compaction ends |
| `/goal` set | Festival poster in town | 3 s |
| `/goal` reached | Lantern festival | Full screen, the one big moment |
| Permission, question | She holds out cards, close to you | Until answered, words stay readable |
| Subagents leave or return | She waves off the helpers at the tram stop | Small picture in the corner |
| Commit, push, pull request | She ties the parcel, the ferry sails | Small picture |
| Long pause of the user | She looks out at the sea and hums | Behind the paper |

- Every CG has two or three variations (sabun: face, light), so that the same event does not look the same each time.
- The gallery fills up as you work; a CG is unlocked the first time its event happens.
- A click or key closes any CG at once. A CG never delays an answer.

## Three sizes of her
The size of the drawing follows the size of the event.

| Style | Used for |
|---|---|
| **Chibi** | Everything small and frequent: each kind of tool call, subagents, loading, single failures, retries, waiting messages, commits, usage running low |
| **Sprite (tachi-e)** | The conversation: she stands beside the paper, her face shows the state |
| **Event CG** | The few big moments: session start, task done, compaction, goal |

- **Tool call:** a chibi sits at the left end of the strip and does the work (reads, searches, writes, hammers, pulls the lever, telephones).
- **Subagents:** chibi helpers in costumes, each with a name badge. They hop off the paper's edge, and come back with a parcel. Their own calls
  play small above their heads.
- **Failure:** she falls on her face and a bug dances on her back. After several failures comes the umbrella CG.
- **Loading:** she runs across the screen with a letter. **Context running low:** she yawns, then drags a blanket behind her.
- **Not tiring:** several drawings for each action, never the same twice in a row, still while you read, off with reduced motion.

## Screen, version 2 (replaces the cream paper, the paper tabs and the bottom gauge bar)
Decided by the user on 2026-12-22. Reference for layout only: `season/ref/ui-reference-day.png`, `ui-reference-dusk.png`. **The picture comes first, then the text.**

- **Picture:** full screen, no panel, no frame. She stands in the middle, large, cut at the hips by the mist. CGs use the same layout.
- **Text:** no box. A soft white mist rises from the bottom edge and fades out upwards. White rounded letters, dark outline, soft shadow, large.
- **Name line:** above the text at the left: a white crescent moon, the speaker's name, a thin line that fades out. **The moon is the context meter:** full
  when the context is fresh, a thin crescent when little is left, with a small percentage beside the name.
- **Top right:** three small glass buttons, icon with a word: FAST (fast mode; lit when on), AUTO (permission mode, shows the current one), MENU. While the agent works, STOP joins them.
- **MENU:** a glass sheet from the right with everything else: Diff, Plan, Tasks, Usage, Compact, Model, Effort, Album, Voice, Text height.
- **Bottom right:** plain white outlined words and icons: LOG, Q.S (name and keep this session), Q.L (rewind), two folder icons (earlier sessions, export).
- When the mouse rests, buttons fade to about 35 %, as in the reference. They return on movement. STOP never fades.

### Text height
| | Low (standard) | Tall |
|---|---|---|
| Height | about 28 %: name line and three or four lines | 80 % of the screen |
| Shows | The newest words, one tool line | The whole conversation, scrolls |
| Letters | White with dark outline | Dark ink on denser mist, for long reading and code |
| She | In the middle | Moves to the right, mist thinner over her, face stays visible |

- **Toggle:** Option+H, a click on the name line, dragging the name line, `/text`, or MENU. Scrolling up in Low opens Tall. The choice is remembered.
- A reply longer than Low shows a small blinking mark at its end; a click opens Tall at the start of that reply. The agent never waits for a click.
- A permission or question grows as high as it needs, so that the whole command is readable. Nothing covers it.

### Where the rest goes
- **Tool call:** one slim line in the mist, chibi at its left end, no box; the new one takes the place of the old one.
- **Helpers and Clawd:** small on the upper edge of the mist, at the left and right, never in front of her. Names on a short line, details on hover.
- **To-do:** only the current step, small, top left. The whole list is in MENU.
- **Voice is Japanese only, subtitles and interface are English only.** No translations, no language setting. Chinese, Japanese and Korean text in the conversation must display and type well.

### Choices
When the agent asks a question, it looks like the choice moment of a galgame (選択肢).

- The scene dims and softens a little, music goes down, she looks at you and waits. The question stands in the text place under her name.
- **The choices are wide, slim glass bars, stacked in the middle of the screen**, centred words, ends that fade out, a thin light line above and below. They glide in one after another (60 ms apart).
- Pointing at a bar or moving with the arrow keys: it brightens, grows slightly, a small orange flower appears at both ends, a soft tick sounds.
- Choosing: the bar flashes once, the others fade, the scene comes back. The answer is then written in the conversation as your line.
- Label large; its description small below it, in full, never cut off. A recommended choice has a small flower mark.
- Keys: up and down, Enter, or the number; Escape as in the terminal. Nothing is chosen in advance by time.
- Several answers allowed: bars stay lit when chosen, last bar "That's all". Own answer: last bar "Say something else...", which turns into a text field.
- Several questions: one after another, with "1 / 3" beside the name; going back is possible.
- More choices than fit: the list scrolls. In Tall the bars lie over the text, which stays readable again after the answer.
- Plan approval uses the same bars: the plan in Tall, then "Start the work" and "Keep planning". **Permission keeps the two cards**, so that a risky command never looks like a story choice.

## Plain words (user, 2026-12-22)
No episode, cast or crew in the interface: "the UI itself is already visual novel". The list at compaction says Compacting, Files, Tools, Context, Next task. This replaces the older wording above.

## Text in pages, and the right-click menu (user, 2026-12-22)
The low box shows one or two sentences. Click, Enter or Space (empty prompt) turns the page; with the AUTO button on Auto the pages turn by themselves. The tall box and LOG show everything.
A permission, plan, question or error never waits behind unread pages. Reading controls never change the permission mode. Right click opens and closes MENU and never answers anything.

## Status plate (user, 2026-12-22)
Top left, like the place and date plate of a visual novel: folder, branch, pull request; model and effort; 5 h and 7 d gauges; cost; current task or goal; running agents.
Its ground carries the letters by itself (4.5:1 at least, also with pure white behind it, the dark edge of the letters not counted): even behind all of them, soft only beyond the last one. The same for the buttons at the upper right; the one that is on has dark letters on its orange. Measured letter by letter in every scene, 2026-12-23.
Only what is known, in the agent's own words. Small and quiet; larger for two seconds when folder or branch change. MENU: full, small, off.

## Outfits (user, 2026-12-22: "different effort level or model correspond to different apparel/outfit")
Accepted by the user 2026-12-22 ("your art is also good"), only for the standing art: the **model** is the outfit, the **effort** is what she wears on her head, so 4 outfits and 5 levels give all pairs. All share one head, so faces, blinking and lips stay.
Opus: the ornate shop dress (as now). Sonnet: a poet's long coat, notebook and pen. Haiku: the maple kimono (user, 2026-12-22: "maple kimono, yes"); the light yukata it wore before stays as a choice in MENU, Outfit. Fable: a storyteller's cloak with a book.
Effort: low hair clip, medium flower, high glasses, xhigh goggles too, max a glowing flower crown. Changing the model = the clothes change, see "A change of clothes". Event pictures keep their own clothes.
Hanfu in the style of the Ming dynasty (user's example pictures by @hhxk233): two own designs as special outfits, by date or event.

### A change of clothes (user, 2026-12-22: "the outfit changing animation is really bad")
The turn is gone. She is never bent, squeezed or turned; face, hair and hands stay where they are and only the clothes change, in about 1.1 s:
1. She closes her eyes and smiles.
2. A narrow band of warm light goes from the hem up to the collar, curved and uneven, with some petals and maple leaves (34 at most). Below it are the new clothes, above it the old ones; each point shows one of the two, so there is no ghost and no hole.
3. At the collar the light ends; the ornament or the glasses change with one small glint, and she opens her eyes. One soft breath of wind.
Only another effort: no light, only the ornament with its glint. Reduced motion: a plain fade of 0.3 s. Several changes in a row: only the last is shown. Text, typing and permissions never wait for it.
Sounds: `outfit` (cloth, at the start), `outfit.end` (two light notes at the collar), `ornament` (a glint).

## Music, voice and effects together (2026-12-23)
- The trouble music plays when the usage is nearly used up, and when three tools in a row failed for the main agent. It ends with the next one that works or with the work, and does not come again for ten minutes (`story` in `src/themes/season/score.js`, `test/season-music.test.mjs`). Subagents, replays and denied permissions do not count.
- During a visit the music stays that of the main agent.
- The music averages -28 LUFS. While she speaks it goes down by 9 dB, in the two festive moods by 13 dB, so that her words stand about 10 dB over it.
- Each effect is lifted until it stands out in at least one octave of the music (`LIFT` in `score.js`). Whoever makes the music louder or brighter measures that again: loudness over all octaves says nothing about sounds this short.

## Her mouth (user, 2026-12-22: "claude's mouse movement is very weird")
Before: one open mouth was blended over the closed one at random, so two half-transparent mouths stood there. Now, as in a galgame (`src/themes/season/lips.js`, tested by `test/lips.test.mjs`):
- Drawn shapes, one at a time and never blended: shut, half open, a, i, u, e, o, for the calm face and for the smile (`faces-lips.webp`, drawn by Codex over the same head). Each stands for at least 70 ms; she opens and shuts her mouth through the half open one. The wide laugh stays for joy. The chin does not move.
- With a recording: the loudness decides whether it is open, 40 ms ahead of the sound; the vowels come from the Japanese words (`SOUNDS`), spread over the voiced parts, phrase by phrase. Shut in every pause. A new recording needs its line in `SOUNDS`.
- Without one: the vowels of the letters that appear, about 7 changes a second; shut at commas, full stops, line ends and in code, tables and lists. Only the first page of a reply (one or two sentences); the rest she reads in silence. Never while she waits, thinks or works. Sometimes a blink at the end of a sentence.
- Reduced motion: half open while she speaks, else shut.

## Tapping her (user, 2026-12-22: "is it possible Claude-chan will react to my tap/click on her?")
Wholesome and light, and only on the page: nothing goes to the agent, nothing is written into the conversation. `src/themes/season/tap.js` has the reactions, `heroine.js` knows her places (`locate`), `voice.js` the lines.
- **Places**, following her when she moves: head and hair (a pat; pressed and moved it goes on), flower or other ornament (glint, two petals), glasses (she pushes them up), cheek (surprised, a light blush, looks away and back), anything else on her: an ordinary "yes?". Nothing beside her, nothing special for the body. Her hands lie below the edge of the window in this picture, so there is no place for them.
- **Moods** come first: at work a glance and "one moment"; while a choice waits her eyes go to it; brighter after a success, a grateful smile after a failure; a yawn at night by the person's clock, not every time; she wakes after a long absence. Touched five times quickly: puffed cheeks, then she laughs, then she is calm for 25 s.
- With the permission cards in her hands she is one painted picture: she can only say that she waits.
- **Must not tire:** two to four variants for each place, never the same twice in a row, rarely a special one.
- Text, choices and buttons come first where they lie over her. A click on her does not turn the page, a click elsewhere does. The prompt keeps the cursor. The pointer becomes an open hand.
- **Voice:** one of the recorded lines at most every third or fourth time, never over another line, after the hand has stopped tapping. English subtitle, none beside a question. Nothing waits for these lines.
- Eyes close with a lid that comes down, not with a fade. Eight more faces for this, drawn by Codex over the same head (`faces-2.webp`): oh, shy, yawn, wink, sleepy, down, soft, side.
- The small figures hop and turn to the person when pointed at; a click on them is still the visit. A visited subagent reacts too.
- Reduced motion: only the face changes.
- Sound: `tap` with `place` (head, flower, glasses, cheek, her, many).

## Visiting a subagent (user, 2026-12-22: "each subagent has their own context and history, so I can click on the chibi to switch, right?")
Built 2026-12-22, see "How it is built" below.
- Click on a chibi: she comes forward as the standing art, in the outfit of her model, the main one steps back and becomes small. The box, LOG and tall box show her own conversation, her name stands on it, the status plate shows her task, tools used and tokens.
- Back: click on the main one, Esc, or right click > Back. A finished one can still be read until the session ends.
- Signals, tested with a real session (Claude Agent SDK 0.3.356, 2026-12-22):
  - The task id **is** the agent id: `task_started.task_id` = `agent_id` on her messages = the id in `listSubagents` and for `getSubagentMessages(session, id, {dir})` = `options.agentID` when she asks for permission.
  - `forwardSubagentText: true` brings her words as whole messages (no letters one by one). Without it only her tool calls and results come. It costs nothing: 55,429 tokens with it, 55,537 without, three model calls each.
  - Her model comes with her first message (`message.model`), her task with `task_started.prompt`, tools used and tokens with `task_progress.usage`. How full her own context is does not come, so no moon and no percent for her.
  - `stopTask(id)` stops only her. Her last report comes through a tool of its own, `SubagentHandback`.
  - `getSubagentMessages` gives the same messages with the same ids, also after she is done. It is not needed: everything arrives live.
  - The messages carry `accepts_messages`, but the SDK has no public call to write to her.
- There is no call that sends a message straight to a subagent. Words typed while visiting go to the main agent, "Tell <name>: ...", which can pass them on. The box must say so before sending, never pretend.
- A permission says who asks. It comes at once wherever the person is, and nobody is switched by force.
- The agent goes on in the background while visiting; a small sign shows when the main one has news.
- Server and core part for all themes (events with `by`, one story per agent), the look per theme.

How it is built:
- `state.stories` in `src/core.js`: one story per subagent, kept until the session is closed or another one is opened (the last 600 entries). `minion.text` brings her words. A page that is opened later gets the names at once and a story when it is asked for (`act("visit", {id})`). `act("stopAgent", {id})` stops one.
- `src/engine/tale.js` writes tool calls on a block of text, for the main conversation and for a story. `src/themes/season/visit.js` is the visit itself; `words.js` has a second pair of sheets for it.
- Tested with a real Claude session (2026-12-22): visit, her words live, her permission while visiting, "Tell <name>: ..." to the main agent, Ctrl+C stops only her, and her story after the page was opened again. After a stop the main agent is told and speaks about it.
- Not yet tested with a real Codex session. Codex: a subagent is a thread of its own and its steps and messages arrive like those of the main one. They are used the same way; its model and tokens are not reported.

### Wardrobe (replaces "model = outfit" for the main heroine, user 2026-12-22: "most users will use Opus as main heroine, Haiku's yukata will only show if I click the subagent")
Main heroine: a new outfit each day of the story (first session of a day, every compaction), from a shuffled bag. A change of the model puts on that model's outfit until the next day. MENU: each day / by model / always one.
Subagents: always the outfit of their model, there it tells who is who. Red gown: only a reached goal and Chinese New Year.

### Correction (user, 2026-12-22: "Opus should have the canonical outfit")
Default is "by model" for everybody: Opus the canonical dress, always. The daily wardrobe, the amber robe and the red gown are a choice in MENU, off by default.

Model selector (user, 2026-12-22): wardrobe icon (clothes hanger), the text stays "Model" with the real model names. The outfit setting is kept apart from it.
