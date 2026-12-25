# Which control has a sound

Measured in Chrome by `test/controls.mjs`, not read from the code: every control that a world shows is pressed, dragged and scrolled once, every list is opened, walked through and closed, and it is noted whether a one-shot sound really started. "Too soft" is a sound that started but was lost under the music of its world. In bold: the gesture that is heard now (`src/engine/touch.js`).

    node test/controls.mjs --page <build>/index.html blocks

| World | actions | silent before | lost under the music before | silent now |
|---|---|---|---|---|
| Falling Blocks | 167 | 100 | 43 | 0 |

Before -> now. An empty place: the world does not show this control, or the run did not meet it.

| Control | Falling Blocks |
|---|---|
| Stop | silent -> **stop** |
| Allow | too soft -> **answer** |
| Always | too soft -> **answer** |
| Deny | too soft -> **answer** |
| Menu: open, close | too soft -> **close, open** |
| Menu: page and way back | silent -> **back, open** |
| Change theme, choice of world | silent -> **choose, open, switch** |
| Permission mode | too soft -> **switch** |
| Model | too soft -> **choose, open** |
| Effort, by key or press | too soft -> **step** |
| Knob or lever: each notch | too soft -> **step** |
| Knob or lever: let go | too soft -> **step, switch** |
| Fast | too soft -> **switch** |
| Compact | too soft -> **press** |
| Undo | too soft -> **back** |
| Diff | too soft -> **press** |
| Plan | too soft -> **press** |
| Tasks | too soft -> **press, switch** |
| Usage | too soft -> **press** |
| Subagents: list, visit, back | too soft -> **back, choose, open** |
| Background commands | too soft -> **choose, open** |
| Sessions: list, choice, new one | silent -> **choose, open** |
| Tool line opened, closed | silent -> **close, open** |
| Question: a choice, a number key | too soft -> **choose** |
| Lists: up, down | silent -> **refuse, roll, step** |
| Lists: closed (Close, Escape) | silent -> **close** |
| Commands (/) | silent -> **choose, key, open** |
| Typing, delete | silent -> **key** |
| Send | silent -> **send** |
| Waiting prompt taken back | silent -> **back, press** |
| Put aside, back (Ctrl+S) | silent -> **back, press** |
| Scrolling: wheel, keys, to the end | silent -> **press, roll** |
| Text size, look, sound on | too soft -> **switch** |
| Help | too soft -> **choose, open** |
| Copy, links | silent -> **press** |
| Cannot be used now | too soft -> **refuse** |

Other things that answer a press

- Falling Blocks: idle: chat (silent), menu: whole (open), act retry  (press)

Moving the pointer stays silent in every world. Pictures that are attached say `choose`; that is checked in `test/hands.test.mjs`, not in the browser.
