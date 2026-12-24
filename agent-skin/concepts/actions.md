# What a person can do in an agent harness, and where each theme offers it

Asked for by the user on 2026-12-23, after subagents could be seen but not opened in the car. `UI-MAP.md` lists what is *shown*, this file what can be *done*.

**Marks:** `A` a real object of the scene, easy to find, one click. `B` works, but only in a menu, list or a line of text. `C` only by a key or command. `X` missing or broken. `-` the agent has no such thing. An object without a name to read counts as `B`.
**Goal:** every action of level 1 is `A`, level 2 at least `B`, level 3 at least `C` and listed in the help.

## Level 1: many times a day
1. Write a message, several lines
2. Send it while the agent works (queue), see what waits, take it back, send it now
3. Stop the agent
4. Allow or deny; read the whole command first
5. Always allow, and see what that covers
6. Deny and say what to do instead
7. Answer a question: one choice, several, own words
8. Approve a plan, or keep planning
9. Read back: scroll, return to the newest line
10. Open the tool calls of a step; see the output or error of one
11. See how many subagents work now; open the list; open one; stop one
12. See the task list
13. Copy an answer, a code block or a selection; open a link

## Level 2: every day
14. Change the permission mode
15. Change the model
16. Change the effort; thinking on or off; fast mode
17. See the context left; compact it
18. See usage limits and when they reset; cost of the session
19. See changes in files (diff)
20. Rewind to an earlier message, with or without the files
21. New session; clear; open an earlier session; name it
22. See folder and branch; worktree
23. Background commands: how many run, output of one, stop one, send the running one to the background
24. Attach a file (@), a picture (paste, drop); remove it
25. Run a shell command (!)
26. Commands and skills (/); see which skill is in use
27. See commit, push and pull request; open the pull request
28. Try again after an error; reconnect after a lost connection; sign in again
29. Usage limit reached: wait, change model
30. Help

## Level 3: now and then
31. Search in earlier prompts; previous prompt
32. Search in the conversation
33. Set a goal, see its checks, end it
34. Tool servers (MCP): state, connect, allow; fill in a form; open a link that one asks for
35. Memory: see what is remembered, open it
36. Put a prompt aside; write it in the own editor
37. Export or copy the whole conversation
38. Open an artifact or a file in its program
39. Text size; sound and voice on or off, volume; less motion
40. Change the theme
41. Leave; the session can be resumed

Added by the check of 2026-12-23. The harness programs can do these, the skin cannot, unless a key is named:

42. Know from another window that the agent is done or waits (title of the tab, message of the system)
43. See and remove the rules made with "Always allow"; allow something that auto mode refused
44. Say something to one subagent
45. Go back to the question before, change an answer
46. See what fills the context, part by part
47. Fork, archive, delete a session; open one of another folder; add a folder
48. Send a whole session to the background, the cloud or the phone, and fetch it back
49. Review the changes; accept or undo the change of one file
50. Take the suggested next prompt (Tab, works); undo while writing (Ctrl+_, works); ask a side question
51. Sign in, sign out, see the account
52. Settings, plugins, hooks, own agents
53. Runs at a set time, loops
54. Speak instead of typing
55. Codex: change approvals and sandbox

## Result
Checked on 2026-12-23 with a copy of the source of 12:31: the controls were found at rest, at work and while a permission, a plan or a question waits, and pressed with the real mouse at 1600 x 900: all while the agent works, and the answers, Stop, mode, tasks and compact also while a permission waits. No real session was used. Lines with several parts are split. An object that shows its name only when it is pointed at counts as `B`. "(in work)": others are building it now. The kitchen was entered later the same day, from its code and the checks of its own (`test/tools.mjs`, presses beside every answer), not in the same round as the others.

**engine**: `yes` for Claude and Codex, `Claude` only there, `part` works but not all of it, `no` no theme can offer it before the server does.

### Level 1
| Action | engine | cockpit | abyss | season | tower | tree | kitchen | town | what is missing |
|---|---|---|---|---|---|---|---|---|---|
| 1 Write, several lines | yes | A | A | A | A | A | A | A |  |
| 2a Send while it works, see what waits | yes | A | A | B | B | B | A | A | season: only a line in the text and in the menu; tower, tree: only when pointed at |
| 2b Take it back, send it now | part | C | C | C | C | C | B | C | Up and Ctrl+Enter only; Codex cannot take back what a turn already has |
| 3 Stop | yes | C | A | A | B | C | A | A | cockpit, tree: no object; tower: the bell has no name |
| 4 Allow, deny, whole command | yes | A | A | A | A | A | A | A |  |
| 5 Always allow | yes | C | C | A | C | C | A | A | the rule is shown everywhere, but the text says "Press A" |
| 6 Deny and say what instead | yes | C | C | C | C | C | A | C | Down, Down, Tab, words; words typed without that go to the queue and the request keeps waiting |
| 7a Question, one choice | yes | X | A | A | A | A | A | A | cockpit: three signs only, a fourth choice cannot be clicked |
| 7b Question, several choices | yes | C | C | A | C | C | A | C | marking by click works, sending needs Enter |
| 8 Approve a plan | yes | A | A | A | A | A | A | A | no choice of the mode for the work after it |
| 9a Scroll | yes | A | A | A | A | A | A | A |  |
| 9b See that there is newer text, go to it | yes | C | C | B | C | C | A | A | no sign of newer text; season: "2" with an arrow for the next page |
| 10 Tool calls, output, error | part | B | B | B | B | B | A | A | a click on the line opens it, nothing says so; at most 40 lines of output |
| 11a How many subagents work | yes | A | A | A | B | A | A | A | tower: knights without number or name |
| 11b Open one | yes | X | X | A | X | A | A | A | (in work) |
| 11c Stop one | yes | X | X | A | X | C | A | A | tree: Ctrl+C in its conversation; the others (in work) |
| 12 Task list | yes | A | A | A | A | B | A | A | tree: buds, names only after a click |
| 13a Copy an answer, code, selection | no | X | X | X | X | X | A | X | words cannot be marked with the mouse |
| 13b Open a link | yes | A | A | A | A | A | A | A |  |

### Level 2
| Action | engine | cockpit | abyss | season | tower | tree | kitchen | town | what is missing |
|---|---|---|---|---|---|---|---|---|---|
| 14 Permission mode | Claude | A | A | A | B | A | A | A | tower: ring without a name |
| 15 Model | yes | A | A | B | B | B | A | A | season: in the menu; tower, tree: object without a name |
| 16a Effort | yes | A | A | B | B | B | A | A | as above |
| 16b Fast mode | yes | A | A | A | B | C | A | A | tower: hourglass without a name; tree: nothing |
| 16c Thinking on or off | Claude | C | C | C | C | C | C | C | Option+T |
| 17a Context left | yes | A | A | A | B | A | A | A | tower: candle, number only when pointed at |
| 17b Compact | yes | A | A | B | B | C | A | A | tree: /compact only |
| 18a Limits and resets | yes | A | B | A | B | B | A | A | abyss: "Battery" and "Reserve" do not say 5 hours and 7 days; tower, tree: no words |
| 18b Cost | Claude | A | X | A | B | X | A | A | abyss, tree: shown nowhere, also not in the answer to Usage; tower: scales, number when pointed at |
| 19 Changes in files | part | A | A | B | B | C | A | B | new files are missing in it; tree: /diff only |
| 20 Rewind | part | A | A | B | B | B | B | B | only the files, only to before the last prompt, Claude only |
| 21a Open an earlier session | yes | A | B | B | B | C | A | A | abyss: ships that come and go; tower: tiny towers; tree: /resume only |
| 21b New session | yes | C | C | C | C | C | B | B | no object; /new works but stands in no list |
| 21c Name the session | Claude | C | C | B | C | C | C | C | /rename; season: "Q.S" |
| 22 Folder and branch | part | A | B | A | X | B | A | A | abyss, tree: no folder; tower: neither. Shown only, cannot be changed |
| 23a How many background commands | yes | A | A | A | B | B | A | A | tower: rings without number; tree: one snail, no number |
| 23b Output of one, stop one | no | X | X | X | X | X | B | X |  |
| 23c Send the running one to the background | Claude | C | C | C | C | C | C | C | Ctrl+B |
| 24 Attach a file or picture, remove it | part | C | C | C | C | C | C | C | @, paste, drop, Backspace; other dropped files vanish without a word |
| 25 Shell command | yes | C | C | C | C | C | C | C | ! |
| 26 Commands and skills | yes | C | C | C | C | C | C | C | / opens the list; Codex has two |
| 27a See the pull request | yes | X | X | A | X | X | A | A | not shown |
| 27b Open the pull request | no | X | X | X | X | X | A | X | the page gets no address |
| 28a Lost connection: see it, it comes back | yes | A | A | B | A | B | A | A | season, tree: one line of text, the scene stays the same |
| 28b Try again, sign in again | no | X | X | X | X | X | A | X |  |
| 29 Limit reached | part | A | B | B | B | B | A | A | told everywhere; going on by itself after the reset is missing |
| 30 Help | yes | A | A | A | A | A | A | A |  |

### Level 3
| Action | engine | cockpit | abyss | season | tower | tree | kitchen | town | what is missing |
|---|---|---|---|---|---|---|---|---|---|
| 31 Search earlier prompts | part | C | C | C | C | C | C | C | Ctrl+R; Codex: this session only |
| 32 Search in the conversation | no | X | X | X | X | X | X | X |  |
| 33 Goal: set, see, end | yes | C | C | C | C | C | B | C | /goal; its state is well shown in town |
| 34a Tool servers: state, connect | part | C | B | B | B | C | B | B | cockpit, tree: not shown, /mcp only; Codex cannot turn one on or off |
| 34b Fill in a form of a tool server | yes | C | C | C | C | C | A | C | its choices cannot be clicked in any theme |
| 35 Memory: see, open | no | X | X | X | X | X | X | X | names of recalled notes only |
| 36 Put a prompt aside, own editor | yes | C | C | C | C | C | C | C | Ctrl+S, Ctrl+G |
| 37 Copy the whole conversation | yes | C | C | B | C | C | B | B | Ctrl+O, then V |
| 38 Open an artifact or a file | part | C | C | C | C | C | C | C | artifact Ctrl+]; a changed file: not possible |
| 39a Text size | yes | C | C | A | C | X | B | B | Option+L brings the words nearer; tree: nothing |
| 39b Sound on, off, volume | no | X | X | B | X | X | A | X | season: her voice only; no way to be quiet in the others |
| 40 Change the theme | yes | A | B | B | B | B | A | B | (in work) |
| 41 Leave | yes | C | C | C | C | C | C | C | Ctrl+D twice |

### Count
| | cockpit | abyss | season | tower | tree | kitchen | town |
|---|---|---|---|---|---|---|---|
| A | 25 | 21 | 23 | 9 | 11 | 39 | 30 |
| B | 1 | 7 | 16 | 19 | 12 | 8 | 7 |
| C | 22 | 20 | 14 | 20 | 26 | 10 | 15 |
| X | 11 | 11 | 6 | 11 | 10 | 2 | 7 |

Goal of level 1 (19 lines, all `A`): cockpit 8, abyss 10, season 13, tower 7, tree 8, town 15, kitchen 18. The kitchen was looked at in the evening, the others at noon: what the engine has learned since then (marking and copying, trying again, a "Send" for several choices) counts for them too, but is not entered yet.

### To fix, worst first
1. **All, engine:** copying. Let the mouse mark words and copy them; a small "Copy" at the corner of each code block and answer, in the ink of the text.
2. **Cockpit, abyss, tower:** open and stop a subagent (in work). Cockpit: the line "Agents 2" on the middle display. Abyss: the points on the sonar. Tower: the knights, with name flags as in town.
3. **Cockpit:** Stop. The hazard light switch between the displays, red while the agent works, "Stop" printed on it. **Tree:** a third wooden sign beside the mode, the word "Stop" cut into it, there only while the agent works.
4. **Cockpit:** a fourth exit sign. Now the fourth choice of a question stands in the text and cannot be clicked, though the text says "click its sign".
5. **Tower, abyss:** the view keeps turning about 2 seconds after the hand has arrived, so the buttons move away under it. In the tower a press on Diff reached Plan or Usage, one on Compact reached Rewind or Tasks. Hold the view still while the hand is over the desk.
6. **All:** deny and say why. When words stand in the prompt and Deny is pressed, send them as the reason. Then Enter with words during a permission must not go silently to the queue: ask "Deny with these words?".
7. **Cockpit, abyss, tower, tree:** Always as an object with the rule on it. Cockpit: a third button on the wheel. Abyss: a covered switch beside Allow. Tower: a gold seal beside the green one. Tree: a third berry with the rule on a leaf. Until then "Press A for always" can at least be clicked.
8. **All but season:** a "Send" for questions with several choices, beside the marked ones.
9. **All, engine:** background commands: open the last output, stop one. Cockpit "Shell", abyss "Beacon", season's small figures and town's "Runs 2" already show them and only need the click.
10. **All, engine:** a sign outside the page when the agent is done or waits: the tab title first, then a system message for those who want it.
11. **All, engine:** sound on, off and volume. Cockpit: the radio knob. Abyss: the headset. Tower: the hanging bell. Tree: a bell-shaped flower at the foot of the trunk. Town: the station loudspeaker.
12. **Cockpit, abyss, tower, tree:** newer text below. A small "Newer text" under the last line, as in town.
13. **Tree:** Compact, Diff, Plan, Fast, sessions, tool servers and text size have no object at all, and there is no menu. Cut "Menu" into the wood under "? for help", with the same list as in town; more labels would break the rule of tree.md (four at most).
14. **All but town:** New session, and put `/new` into the list and the help. Cockpit: in the mirror beside the earlier ones. Abyss: a ship at anchor that always stays. Season: in the album. Tower: an empty tower with a light.
15. **Tower:** names on things. The box of seven buttons, bell, ring, staff, bellows, flasks: small brass plates with one word each, always readable.
16. **All, engine:** Rewind. Choose an earlier message, with or without files. Until then name it "Undo the last changes": abyss, season and the menus promise more than it does.
17. **Cockpit, abyss, tower, tree:** the pull request. Tower: also folder and branch. Abyss, tree: also the cost (a line in the answer to Usage would do). **All, engine:** give its address to the page, so that a click opens it.
18. **All, engine:** the choices of a tool server's form as clickable lines, like those of a question.
19. **All, engine:** after an error or a reached limit one button in the text: "Try again" or "Go on at 14:00".
20. **All:** take a queued message back with a click on it; a dropped file that is no picture becomes an @ path instead of vanishing.

### Best so far, worth copying
- **Town, permission:** Always is a line of its own with the rule in it and the key in front, right over the levers. The levers show the words of the moment ("Start work", "Keep planning").
- **Town, Stop:** a lever at a fixed place, red only while there is something to stop, with its name.
- **Town, state:** one slate for tasks, background commands with their number and queued messages, one click for all of it; "Connection lost, trying again" in red at the head.
- **Season, subagents and questions:** each subagent is a figure with a face, a click opens its conversation, where Stop and Back stand; several choices have their own Send.
- **Town, text and menu:** a line at the foot leads back to the newest text, and one menu holds everything that has no object.

### The new kitchen: where everything is
Seen from above. The list of 2026-12-23 at noon named 41 actions and had no object for more than half of them. This is where they went:

- **Order pad:** write; what waits lies as slips under its edge, a click takes one back; words on it go along with Deny.
- **Paper:** the conversation; questions, plans and requests with their answers as lines to click, Always with its exact rule; the slip with the last tool call, which opens; when a goal is reached the slip says which one.
- **Foot of the paper:** state, folder and branch, pull request, cost, goal, skill, tool servers that are not connected, help, menu.
- **Two bells:** Allow and Deny, small at rest. The answers can also be clicked as lines.
- **Hob:** the stock pot is the context, a click compacts; two small pans are subagents, a click opens the conversation; the small pan with the spoon is the running command; the red tap is Stop.
- **Enamel plate:** effort and fast mode. **Timer and spice tin:** limits of 5 hours and 7 days.
- **Covered pot:** background commands, a click lists them. **Bowls:** tasks. **Chopping board:** changes in files. **Cloth:** permission mode. **Hat:** model. **Red book:** sessions, new session. **Jar:** sound. **Lamp:** another theme.

What happens at the table, without a click:

| Event | What one sees |
|---|---|
| Edit, read, command | knife, lid of the jar, spoon |
| Web | an arm picks in the thyme |
| Tool of a server (MCP) | a cup is held in over the edge and taken back |
| Commit, push | a tin is closed and set down, and goes out |
| Skill in use | a thermometer on the stock pot, until the turn ends |
| Longer work done | one of four small things, never the same twice in a row: a bowl, chives into the pot, the cook tastes, the board is cleared |
| Goal reached | the festive dish. The whole kitchen stops for it for a moment |
| Compaction | the ladle; afterwards the table is cleared, and it is another hour of the day |
| A request waits | all arms stand still |

Still only by key or command: thinking, sending a waiting message at once, name of a session, sending a command to the background, files, shell, commands, earlier prompts. Nowhere: search in the conversation, memory.

### Not tested
A real session of Claude or Codex, so what the server answers was read in the code only. Sound. Touch and small windows. Drop of files and pictures. Changes made to the source after 12:31.
