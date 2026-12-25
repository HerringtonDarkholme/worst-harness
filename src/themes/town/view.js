// THE INTERFACE between the harness and the picture of the town. Everything that the two know of each other stands here. The stage never reads the state of the agent.
//
//   createStage({ renderer, still }) -> stage          still: the person wants less motion, so nothing turns, glides, drives or grows
//     ready                promise: the picture can be seen
//     tell(e)              something happened: the list below
//     update(dt, view)     once a frame                  render()     draws the town; the signs of the harness are drawn over it afterwards
//     resize(W, H)         window pixels; the places come from places.js      pick(x, y)   null, or the house under the pointer: { path, box: [left, top, right, bottom] }
//     roof(id)             may be missing. [x, y] in window pixels: where the foot of the name sign of this subagent is; null: at its seat along the edge of the table
//     props                things that are moved from outside, called in every frame; each may be missing
//                          knob(0..1)  lever("allow" | "deny", 0..1 down, lit, asked)  stop(on)  fast(on)  mode(i, of)  context(0..1, rest)  clock(left 0..1 | null)  week(left | null)  sessions(n)  need(0..1)
//                          The clock, the water tower, the knob, the levers and the ruler are real objects of the town, so the stage draws them, with the value that these calls bring.
//     dispose()
//
//   view: always the same object
//     shown  0..1          the letters fade in by themselves          waiting  0..1: something is asked      rest  null, or 0..1 while the context is compacted      working  true | false
//     board                { rect, count, map, old, turns, since, whole, slide, wiped, bands }     the conversation, chalk on the slate. Its lines are even parts of rect, but no joint shows between them
//     row                  { rect, count, fit, map, old, turns, flips, cells, was, lit }     the tool call: one letter is one card
//     tasks                { rect, count, map, bands }                             the small slate: goal, tasks, skills, commands, queue, in the same chalk as the board and with its rules. bands: what is under the pointer; from and to are parts of a line here, because the rows of one task stand closer
//     door                 { rect, heat }     the opening of the left tunnel, which leads to another theme. heat 0..1: the pointer or the focus is on it, so warm light comes up inside the tunnel, on the stones of
//                          the arch and on the rails before it. 0: the dark tunnel as always. No words there, the harness has a plate for them. rect is `door` of places.js as soon as that has one
//     frame, drawn         render() ends with view.drawn = the view.frame of its latest update(). When it does not, the harness draws the words by itself, on plain cards
//
//     made                 the same for the things that show a value, each by itself: render() ends with view.made.clock = view.made.knob = ... = that same frame, for each one that the stage has drawn.
//                          form (the paper under the prompt), clock, knob, levers (both), ruler, and tasks: the stage has written view.tasks.map itself. What is missing there gets a plain one from spare.js, over the picture (tasks: their clean letters): a white disc with an arc, and so on.
//                          The water tower has no plain one, its sign says the number
//
//     rect    [left, top, right, bottom] in window pixels, on whole pixels of the screen. count: how many cards share it evenly. `count` of the board is not always 12:
//             more in a small window, with small type, and when a long request must be seen whole
//     map     a texture as large as rect in pixels of the screen: only letters, colour with premultiplied alpha, transparent between them. Lines and cells are even parts of it.
//             Read it anew in every update: map and old change places. For one card:  u = 0..1,  v = 1 - (i + 1) / count .. 1 - i / count   (cards of the row the same in u)
//             Drawn one to one it is as sharp as can be. Joints, light, depth and shadow are the stage's. Material: premultipliedAlpha: true
//     old     the same for the words from before, for the side of a card that turns away. For the board it counts only while `whole` is true, else the line was empty
//     turns   row: for every card 1 it stands, 0..1 it turns, the same number for all that turn: they begin and land together, in 0.17 s. board: nothing turns; 0..1 says how far the chalk of a line that is new has come (0.28 s), 1 it stands.
//             Words that are added to a line that stands are simply there. since: for every line the seconds since its first word, 99 for what was always there
//     whole   the whole slate is written anew (another conversation, only the question, after a wipe): `old` has what stood there, `turns` runs from 0 to 1 for all lines at once
//     slide   the writing glides when it moves on or is scrolled: so many window pixels it is still below its place (above it: less than 0). It is already so in `map`; for grain that belongs to the writing and not to the slate
//     wiped   { count, why }. count goes up by one each time the slate has to be wiped; why: clear (a new or another session, or /clear), pack (the context was compacted), other (the conversation of a subagent, or back). In that frame `whole` begins and `old` has the words that go
//     letters only light chalk on nothing: white, grey, yellow, green, red, blue. No plates, no dark letters. Handwriting (fonts.css), code in even letters. Marks such as the line beside code, the stroke under a heading, bullets,
//             lines of a table and the frame of the lit answer are in `map` too, clean and sharp like the letters; dust and grain are the stage's
//     bands   [{ from, to, kind, lit, chosen }]: cards from..to-1 belong together, anywhere on the board (answers follow their question). kind: answer (not the lines of Allow, Always and Deny: these get a frame of chalk and no ground), head (another conversation is shown), line. lit: under the pointer or the keys, and Enter takes it
//     flips   [{ old, new, color, start } | null] while cards turn, else empty: only for the cards that turn; null: it stands. start: always 0, all begin in the same frame and land together after 0.17 s. The next turn begins 0.35 s after this one at the earliest.
//             Another colour alone turns nothing, it is in `map` at once. The name of the tool, the path and the counts have fields of their own (fieldsOf in letters.js), so only real differences turn
//     cells   [{ letter, color, wide, half }] and `was`: the same as in the maps, as text. wide: the letter takes two cards, this one and the next, which is `half`. Both turn together
//             The cards of the row are things: all 56 of them (cells in places.js) are there at all times and in every size of the window, also before the first call, with an empty row and with less
//             motion. cells, was and turns always have count entries. A blank card is letter "" without half, a value like any other: from and to blank a card turns together with the rest (flips: old
//             or new is ""), from blank to blank it stands. Without a turn (less motion, another conversation, other output) only the letters in `map` change
//     fit     row: true, the letters are drawn to the size of their cards already, so the stage leaves them as they are
//     lit     the row is under the pointer
//
// What happens. `quiet: true` says that it happened before: the thing is simply there, without a movement or a sound. Every id is a text.
//   { type: "agent", state }                    idle (at the platform), working (running), thinking (under steam), waiting (at the red signal), compacting, retry (orange lamp), lost (no power)
//   { type: "speed", value }                    tokens a second, 0 to about 200, at most four times a second
//   { type: "tool", id, kind, house, server, name, by, quiet }     kind: read, search, edit, write, shell, web, mcp, skill, todo, other. house: for a file, else null. server: which flag the ferry flies.
//                                               by: the subagent whose call it is
//   { type: "tool.end", id, kind, house, ok, tests, stopped, found }      tests: a test run (ok lights the street lamps). found: houses that a search named in its result
//   { type: "house", house, quiet }             a house that stands there from before
//   { type: "house.end", house }                it makes room: its plot is wanted for the house that comes next
//   { type: "guest", id, name, color, seat, quiet }  { type: "guest.end", id, ok }      a subagent: its small train. color: 0 to 5, see COLORS in signs.js
//   { type: "goods", id, name, quiet }          { type: "goods.end", id, ok }           a background command
//   { type: "signal", red, who }                a permission, plan or question is open; false: the line is free
//   { type: "answer", ok }                      Allow or Deny was pulled
//   { type: "wagon", list }                     skills in use: the special wagons on the main train
//   { type: "queue", list }                     the wagons on the siding
//   { type: "prompt", quiet }                   a new prompt goes out
//   { type: "done", seconds, files }            a turn ended well.   { type: "stopped" } it was interrupted.   { type: "error" } it ended with an error
//   { type: "task", done, of }                  one more task is done
//   { type: "goal", state }                     set, checked, met, missed
//   { type: "pack", state: "start" | "end", ok }    compaction: the town goes into a snow globe
//   { type: "rewind", houses }                  the train runs back, and these houses go away
//   { type: "ship", kind }                      commit, push, pr, merge
//   { type: "clear" }                           a new session: the table is empty
// house: { id, q, p, path, dir, name, quarter, turn }     q 0..5: the quarter, p 0..3: the plot in it. houses.js decides that and nobody else. id: a number that is always the same for this file, for its look
//
// The small signs are drawn by the harness, over the picture: enamel() in sheets.js, green plates with a brass rim. Red: Stop at work, a lit Deny, a warning. Green: a lit Allow.

export const createView = () => ({ shown: 0, waiting: 0, rest: null, working: false, board: null, row: null, tasks: null, door: { rect: [0, 0, 0, 0], heat: 0 }, frame: 0, drawn: -1, made: {} });
