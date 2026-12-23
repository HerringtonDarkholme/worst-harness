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
Checked on 2026-12-23 with a copy of the source of 12:31: the controls were found at rest, at work and while a permission, a plan or a question waits, and pressed with the real mouse at 1600 x 900: all while the agent works, and the answers, Stop, mode, tasks and compact also while a permission waits. No real session was used. Lines with several parts are split. An object that shows its name only when it is pointed at counts as `B`. "(in work)": others are building it now. Kitchen has no marks: it is being rebuilt, `new` points to the list "The new kitchen".

**engine**: `yes` for Claude and Codex, `Claude` only there, `part` works but not all of it, `no` no theme can offer it before the server does.

### Level 1
| Action | engine | cockpit | abyss | season | tower | tree | kitchen (being rebuilt) | town | what is missing |
|---|---|---|---|---|---|---|---|---|---|
| 1 Write, several lines | yes | A | A | A | A | A | new | A |  |
| 2a Send while it works, see what waits | yes | A | A | B | B | B | new | A | season: only a line in the text and in the menu; tower, tree: only when pointed at |
| 2b Take it back, send it now | part | C | C | C | C | C | new | C | Up and Ctrl+Enter only; Codex cannot take back what a turn already has |
| 3 Stop | yes | C | A | A | B | C | new | A | cockpit, tree: no object; tower: the bell has no name |
| 4 Allow, deny, whole command | yes | A | A | A | A | A | new | A |  |
| 5 Always allow | yes | C | C | A | C | C | new | A | the rule is shown everywhere, but the text says "Press A" |
| 6 Deny and say what instead | yes | C | C | C | C | C | new | C | Down, Down, Tab, words; words typed without that go to the queue and the request keeps waiting |
| 7a Question, one choice | yes | X | A | A | A | A | new | A | cockpit: three signs only, a fourth choice cannot be clicked |
| 7b Question, several choices | yes | C | C | A | C | C | new | C | marking by click works, sending needs Enter |
| 8 Approve a plan | yes | A | A | A | A | A | new | A | no choice of the mode for the work after it |
| 9a Scroll | yes | A | A | A | A | A | new | A |  |
| 9b See that there is newer text, go to it | yes | C | C | B | C | C | new | A | no sign of newer text; season: "2" with an arrow for the next page |
| 10 Tool calls, output, error | part | B | B | B | B | B | new | A | a click on the line opens it, nothing says so; at most 40 lines of output |
| 11a How many subagents work | yes | A | A | A | B | A | new | A | tower: knights without number or name |
| 11b Open one | yes | X | X | A | X | A | new | A | (in work) |
| 11c Stop one | yes | X | X | A | X | C | new | A | tree: Ctrl+C in its conversation; the others (in work) |
| 12 Task list | yes | A | A | A | A | B | new | A | tree: buds, names only after a click |
| 13a Copy an answer, code, selection | no | X | X | X | X | X | new | X | words cannot be marked with the mouse |
| 13b Open a link | yes | A | A | A | A | A | new | A |  |

### Level 2
| Action | engine | cockpit | abyss | season | tower | tree | kitchen (being rebuilt) | town | what is missing |
|---|---|---|---|---|---|---|---|---|---|
| 14 Permission mode | Claude | A | A | A | B | A | new | A | tower: ring without a name |
| 15 Model | yes | A | A | B | B | B | new | A | season: in the menu; tower, tree: object without a name |
| 16a Effort | yes | A | A | B | B | B | new | A | as above |
| 16b Fast mode | yes | A | A | A | B | C | new | A | tower: hourglass without a name; tree: nothing |
| 16c Thinking on or off | Claude | C | C | C | C | C | new | C | Option+T |
| 17a Context left | yes | A | A | A | B | A | new | A | tower: candle, number only when pointed at |
| 17b Compact | yes | A | A | B | B | C | new | A | tree: /compact only |
| 18a Limits and resets | yes | A | B | A | B | B | new | A | abyss: "Battery" and "Reserve" do not say 5 hours and 7 days; tower, tree: no words |
| 18b Cost | Claude | A | X | A | B | X | new | A | abyss, tree: shown nowhere, also not in the answer to Usage; tower: scales, number when pointed at |
| 19 Changes in files | part | A | A | B | B | C | new | B | new files are missing in it; tree: /diff only |
| 20 Rewind | part | A | A | B | B | B | new | B | only the files, only to before the last prompt, Claude only |
| 21a Open an earlier session | yes | A | B | B | B | C | new | A | abyss: ships that come and go; tower: tiny towers; tree: /resume only |
| 21b New session | yes | C | C | C | C | C | new | B | no object; /new works but stands in no list |
| 21c Name the session | Claude | C | C | B | C | C | new | C | /rename; season: "Q.S" |
| 22 Folder and branch | part | A | B | A | X | B | new | A | abyss, tree: no folder; tower: neither. Shown only, cannot be changed |
| 23a How many background commands | yes | A | A | A | B | B | new | A | tower: rings without number; tree: one snail, no number |
| 23b Output of one, stop one | no | X | X | X | X | X | new | X |  |
| 23c Send the running one to the background | Claude | C | C | C | C | C | new | C | Ctrl+B |
| 24 Attach a file or picture, remove it | part | C | C | C | C | C | new | C | @, paste, drop, Backspace; other dropped files vanish without a word |
| 25 Shell command | yes | C | C | C | C | C | new | C | ! |
| 26 Commands and skills | yes | C | C | C | C | C | new | C | / opens the list; Codex has two |
| 27a See the pull request | yes | X | X | A | X | X | new | A | not shown |
| 27b Open the pull request | no | X | X | X | X | X | new | X | the page gets no address |
| 28a Lost connection: see it, it comes back | yes | A | A | B | A | B | new | A | season, tree: one line of text, the scene stays the same |
| 28b Try again, sign in again | no | X | X | X | X | X | new | X |  |
| 29 Limit reached | part | A | B | B | B | B | new | A | told everywhere; going on by itself after the reset is missing |
| 30 Help | yes | A | A | A | A | A | new | A |  |

### Level 3
| Action | engine | cockpit | abyss | season | tower | tree | kitchen (being rebuilt) | town | what is missing |
|---|---|---|---|---|---|---|---|---|---|
| 31 Search earlier prompts | part | C | C | C | C | C | new | C | Ctrl+R; Codex: this session only |
| 32 Search in the conversation | no | X | X | X | X | X | new | X |  |
| 33 Goal: set, see, end | yes | C | C | C | C | C | new | C | /goal; its state is well shown in town |
| 34a Tool servers: state, connect | part | C | B | B | B | C | new | B | cockpit, tree: not shown, /mcp only; Codex cannot turn one on or off |
| 34b Fill in a form of a tool server | yes | C | C | C | C | C | new | C | its choices cannot be clicked in any theme |
| 35 Memory: see, open | no | X | X | X | X | X | new | X | names of recalled notes only |
| 36 Put a prompt aside, own editor | yes | C | C | C | C | C | new | C | Ctrl+S, Ctrl+G |
| 37 Copy the whole conversation | yes | C | C | B | C | C | new | B | Ctrl+O, then V |
| 38 Open an artifact or a file | part | C | C | C | C | C | new | C | artifact Ctrl+]; a changed file: not possible |
| 39a Text size | yes | C | C | A | C | X | new | B | Option+L brings the words nearer; tree: nothing |
| 39b Sound on, off, volume | no | X | X | B | X | X | new | X | season: her voice only; no way to be quiet in the others |
| 40 Change the theme | yes | A | B | B | B | B | new | B | (in work) |
| 41 Leave | yes | C | C | C | C | C | new | C | Ctrl+D twice |

### Count
| | cockpit | abyss | season | tower | tree | town |
|---|---|---|---|---|---|---|
| A | 25 | 21 | 23 | 9 | 11 | 30 |
| B | 1 | 7 | 16 | 19 | 12 | 7 |
| C | 22 | 20 | 14 | 20 | 26 | 15 |
| X | 11 | 11 | 6 | 11 | 10 | 7 |

Goal of level 1 (19 lines, all `A`): cockpit 8, abyss 10, season 13, tower 7, tree 8, town 15. Kitchen is not counted, it is being rebuilt.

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

### The new kitchen: what it must offer
Seen from above, chosen by the user on 2026-12-23. **A** = object in `kitchen/layout-a.jpg`, **R** = only in the first render `kitchen/top-3456x2234.jpg`. Nothing can be clicked yet, so this is a list to build from, not a check. "No object yet" comes with a proposal.

1. Write: the order pad (A).
2. Queue: **no object yet** for what waits. Torn-off slips under the edge of the pad; a click takes one back, a second place on it sends it now.
3. Stop: **no object yet**, the most important gap. A main gas tap at the hob with the word "Stop", lit only while something runs. It must not hide in the menu, as in the old one.
4. Allow, deny: green bell, red lid (A). The whole command on the sheet.
5. Always: **no object yet**. A small card beside the bell with the exact rule on it; the click on it is the answer.
6. Deny and say what instead: **no object yet**. Words on the pad plus the red lid = the reason.
7. Question: **no object yet**. Cards or lines on the sheet, all four of them clickable, a "Send" when several may be chosen, own words on the pad.
8. Plan: bell and lid (A), with the words "Start the work" and "Keep planning" on their labels.
9. Read back: the sheet and its spindle (A). **No object yet** for "Newer text below"; a line at the torn edge.
10. Tool calls: the line "Edit" on the sheet (A); a slip with "7 tool calls" that opens (R).
11. Subagents: one small pan each, with a label (A, names in R). The click opens its conversation. **No object yet** for: more subagents than pans (a label "+2 more" that opens the list), and stopping one (a lid on its pan, "Stop" in its conversation).
12. Tasks: the bowls (A). They have no words: names when pointed at, a click opens the list; more than five tasks need an answer.
13. Copy, links: links on the sheet (A). **No object yet** for copying (the engine lacks it too).
14. Permission mode: the folded cloth with the word on it (A).
15. Model: the chef's hat with the name (A).
16. Effort and fast: knob and switch on the enamel plate (A). Thinking: **no object yet**, key only.
17. Context: the stock pot with "Context 63%" (A). A click compacts; the label must say "Compact" when pointed at.
18. Limits: gauge "5 h" and spice tin "7 d" (R), with the time of the reset. Cost: at the foot of the sheet (R).
19. Changes: the chopping board (A) shows edits; a click on it could open the diff. Not decided, and it needs a word.
20. Rewind: **no object yet**. The plan names a timer turned back, but the gauge for 5 hours looks like one. Rather a line in the menu.
21. Sessions, new session, name: **no object yet**. The plan names a reservation book; it could lie at the edge, with "New session" as its first line.
22. Folder and branch: foot of the sheet (R).
23. Background commands: **no object yet**; from above there are no ovens. A covered pot at the edge with the number, a click lists them. It must be clickable, in the old one it was not.
24. Attach: **no object yet**. A paper clip on the pad, with what is attached; a click removes it.
25. Shell command: **no object yet**, `!` in the help is enough.
26. Commands and skills: **no object yet**, `/` and the menu. For the skill in use the plan names a recipe card.
27. Commit and pull request: **no object yet**. "#412" beside the branch at the foot.
28. Lost connection: **no object yet**. The flames go out and the foot of the sheet says "Connection lost, trying again".
29. Limit reached: gauge at zero (R), in red, with the time. The burners go out. Changing the model stays possible.
30. Help: "? for help" on the pad (A) or at the foot (R). One place, not two.
31. Earlier prompts: **no object yet**, key in the help.
32. Search in the conversation: **no object yet** (engine).
33. Goal: **no object yet**. A line at the foot or a card at the head of the sheet with its checks.
34. Tool servers: **no object yet**. "1 tool server not connected" at the foot, a click opens the list; choices of a form clickable.
35. Memory: **no object yet** (engine).
36. Prompt aside, own editor: **no object yet**, keys in the help.
37. Copy the whole conversation: **no object yet**, menu.
38. Open an artifact or file: **no object yet**, a link in the text.
39. Text size: **no object yet**, menu. Sound: **no object yet** (engine).
40. Theme: **no object yet**, menu (in work).
41. Leave: **no object yet**, menu.

"Menu" at the foot (R) carries everything without an object, so it must come with the first clickable version. Labels stay readable without pointing. Arms must not lie over a control: in the render one covers the third pan and one the chopping board, which are both wanted for clicks.

### Not tested
The new kitchen, which has no controls yet. A real session of Claude or Codex, so what the server answers was read in the code only. Sound. Touch and small windows. Drop of files and pictures. The state while a skill runs. Changes made to the source after 12:31.
