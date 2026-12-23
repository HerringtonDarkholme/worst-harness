# The demo page

One page. The visitor does the work of the film: sends a message, answers a request, looks into a subagent, changes the place. The skin in it is the real one. Only the agent is a script, and the page says so.

Pictures: `a-the-terminal-turns.jpg` and `b-choose-a-place.jpg` (1600x900, both made with the real skin), `a-further-moments.jpg` (the change, the request, the same job in Tiny Town).

## Two directions

**A. The terminal turns (recommended).** The page opens as a plain terminal with one message already written. Enter sends it, and the terminal turns into a car at night with the same words on the windscreen. Whoever sees that knows what the project does, before reading anything. It also hides the loading: the place is fetched while one reads the message.

**B. Choose a place first.** Seven strips from seven places, the same answer in all of them. One is open, the pointer opens another, Enter goes in. It shows the variety at once. But it is a shop window: one looks and compares before one knows what the thing does. It needs seven pictures (1.3 MB as they are, about 0.3 MB when made smaller).

From B, A keeps the names under the window. They can be pressed at any time.

## The first ten seconds (A)

| Second | What one sees | What happens behind it |
| --- | --- | --- |
| 0 | Name, one sentence, install line, a terminal. A test that sometimes fails. The message is written, the cursor blinks, "Press Enter to send it." | 15 KB: page, script, one typeface |
| 0 to 4 | One reads | The car is fetched: 7.1 MB today, about 3.5 MB if the other cars come later |
| Enter | The letters rush past, the road opens | Nothing is loaded in this moment |
| +2 | The car. The message stands on the glass, the agent begins to read | |
| +5 | The first note, at the knob | |

If Enter comes too early, the terminal stays and says: "Fetching the place. A few seconds, only this once." At 20 Mbit/s the car needs about 3 seconds, at 5 Mbit/s about 11 (calculated, not measured).

## The steps

A step teaches one real thing with one sentence at the object itself. The sentence is a small plate in the colours and letters of the place. It takes no clicks, covers no words, and goes when it has been followed or is no longer true. There are no numbers, no "next", no points.

| | Object | Sentence | What one does | If one does something else |
| --- | --- | --- | --- | --- |
| 1 | The line in the terminal | Press Enter to send it. | Enter | Own words are sent as they are and get an honest answer (below) |
| 2 | The knob | Turn the knob: how hard it thinks. | Drag, wheel or `/effort` | After 9 seconds the work goes on. More effort: it reads one more file |
| 3 | The request | It asks first: press Y or N. Nothing really runs here. | Y, N, A or a click | It waits as long as one likes. After No it reads the code instead, and says at the end that the fix is not proven |
| 4 | The three cars | Each car is a subagent. Click one to look inside. | Click a car | After 14 seconds they go on. Whoever stops all three hears that the agent looked by itself |
| 4b | The heading in there | This is its own conversation. Esc leads back. | Esc | The main work waits up to 30 seconds |
| 5 | The names under the window | The context is nearly full. Take it somewhere else. | Press a name, or Option+N | The work goes on in the car |
| 6 | The gauge | It makes room now. Nothing is lost that matters. | Nothing: compaction, in Abyss the boat surfaces | |
| 7 | The answer | (none) | The install line above lights up once | "What can I do with this?" stands ready as the next message |

Steps 1 to 4 and the end work in the first version, 5 and 6 come next. Everything else in the skin works from the start: `?`, the menu, model, mode, fast, Stop, the places.

**Free words.** The script knows five subjects: what this is, how to install it, what it costs, what is sent, the places. For everything else it says: "This is a demo and I am a script, so I cannot work on that. A real agent would read your project now, tell you what it plans, and ask before it runs anything." It never pretends to have understood.

**Stop** stops. The first message then stands ready again.

## Which places

| Place | To fetch (MB, code and pictures, sent compressed) |
| --- | --- |
| Tiny Town | 3.2 |
| Pixel Quest (draft) | 0.4 |
| The Tower | 2.0 |
| Night Shift | 5.3, first view only about 1.8 |
| The Kitchen (draft) | 5.9 |
| Abyss | 13.0 |
| The Tree | 14.6 |
| Season One | 15.3 |

About 1.8 MB for the common part comes on top once.

**Night Shift starts.** It is the picture of the film, dark like a terminal, and a road with three cars explains subagents without words. Tiny Town is the second one: small, bright, the strongest contrast. Then The Tower. Abyss is worth its weight for compaction only. A place is fetched when somebody asks for it, except the next one, which may come quietly after the first answer.

**Season One stays out** until its artist has agreed. The boat of Abyss is shown without the whale girl for the same reason. Encore and Falling Blocks join when they are ready.

## The frame around it

Name, one sentence, install line. Under the window the places, sound, size, film, source, and the line "A demo: the agent is a script. Nothing you type leaves this page." Nothing else: no menu, no list of advantages, no pictures of terminals, no second page.

The frame has no look of its own. It takes paper, ink and mark from the place that is on, and the light of the window falls on the page around it. In the car the page is dark and street lamps pass over it, in Tiny Town it is pale green paper.

**Not full screen, ever, by itself.** The window sits in the page. "Larger" fills the browser window except for one line, which holds "Smaller". The skin's own `/fullscreen` works only when somebody types it.

## When it cannot work as meant

- **Telephones and windows under about 900x670:** the film (for now a picture), and "This window is too small to try it. Open this page on a computer: the whole thing runs in the browser." The skin is not fetched: 0.2 MB in all.
- **No WebGL 2, or only software drawing:** the same, with the reason.
- **Sound** is off until "Sound on" is pressed.
- **Keyboard only:** the cursor is in the terminal from the start. Everything in the skin has keys. The skin needs Tab for itself, so F6 leaves the window; this is said under the window when Tab is pressed. The same key ends "Larger".
- **Reduced motion:** the terminal is replaced at once, without the rush. The skin keeps its own quiet mode.
- **A theme that fails:** the skin falls back by itself, as at home.

## What is measured

Nothing. No counter, no cookies, no outside address for type or script. The browser keeps the sound choice and what the skin remembers anyway, on that computer.

## At the end

The install line, the film, the source. The line reads `npx agent-skin` for now. Claude Code and Codex are named only in the sentence at the top, without signs, and nothing on the page looks like theirs.

## How it is made

A small outer page and the real skin in a frame of its own, so its keys, title and address stay its own. The skin is built from `src/` without a change; the build puts the script of the demo in the place of `demo.js`. Everything is a file, no server logic, no account. Any plain file host will do.

Wanted from the skin, all small:

1. **`theme.where(name)`** with the rectangle of `effort`, `answer`, `crew`, `back`. Today only the car can be asked, so notes appear only there.
2. **The other cars after the first picture.** That halves the wait for the first place.
3. **"Message Claude"** in the text field of four themes: on a public page a neutral word is better.
