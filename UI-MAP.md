# Agent UI map

Every element of the Claude Code interface, what drives it, and what it becomes in each theme.
Taken from the Claude Code docs, December 2026, for version 2.1.356. "Signal" is how a skin learns about it.
Signals are from the docs and have not been tested against a live session yet.

**Rule for themes:** every row in sections A to D needs its own visible object. Nothing on screen may look like a
control or a gauge unless it is a row here.

## A. Always on screen

| # | Agent element | States to show | Signal | Summoner (RPG) | Oracle (code world) |
|---|---|---|---|---|---|
| A1 | Prompt input | empty, typing, multi-line, `!` shell mode, vim mode | our own input, sent to the terminal | Right page of the spellbook, burning quill | Line of light at your feet |
| A2 | Agent reply | streaming, done | `MessageDisplay` hook | Left page, ink writing itself | The Oracle's words in the sky |
| A3 | Working indicator | thinking, using a tool, idle | `UserPromptSubmit`, `PreToolUse`, `Stop` | Halo over the summoner | The Oracle's eyes open |
| A4 | Context left | level, low warning | status line `context_window.remaining_percentage` | Health globe (red) | Left column of code |
| A5 | 5-hour usage left | level, low, reset time | status line `rate_limits.five_hour` | Mana globe (blue) | Right column of code |
| A6 | 7-day usage left | level, reset time | status line `rate_limits.seven_day` | Moon phase in the sky | Second band in the right column |
| A7 | Tokens per second | 0 to about 200, smoothed | estimated from message sizes, not reported live | Flame on the book's spine | Speed of the falling code |
| A8 | Session cost and time | dollars, elapsed | status line `cost.*` | Coin purse and hourglass | Payphone meter |
| A9 | Model | name | status line `model.display_name` | Gem in the staff | Brass key 1 |
| A10 | Effort | low, medium, high, xhigh, max | status line `effort.level` | How hard the gem burns | Brass key 2 |
| A11 | Fast mode | on, off | status line `fast_mode` | Winged boots | Afterimages |
| A12 | Permission mode | Manual, Accept edits, Plan, Auto, Bypass | `permission_mode` in hook input | Colour of the ward circle | Brass key 3 |
| A13 | Folder, branch, worktree | text | status line `workspace.*`, `worktree.*` | Name of the realm on the banner | Street sign |
| A14 | Pull request badge | draft, pending, approved, changes requested | status line `pr.*` | Raven carrying a sealed letter | Billboard |

In Abyss, A4 is the depth meter: 0 m is an empty context window, 4,000 m (the seabed) a full one. The boat is always at that depth, "Context
left" stays written under the dial, and B11 is the only thing that brings the boat up (`src/themes/abyss/depth.js`).

## B. While something is happening

| # | Agent element | States to show | Signal | Summoner | Oracle |
|---|---|---|---|---|---|
| B1 | Tool call | started, succeeded, failed | `PreToolUse`, `PostToolUse`, `PostToolUseFailure` | Spell bolt; a miss wounds you | Strike; a miss brings return fire in slow motion |
| B2 | File read or search | file or pattern | same, by tool name | Owl fetches a page | Doors opening along the street |
| B3 | File edit | file, removed and added lines | same, `Edit` or `Write` input | Rune reforged on an anvil | Wall rewrites itself |
| B4 | Web search or fetch | query, result | same, `WebSearch` or `WebFetch` | Scrying eye | Telephone call |
| B5 | MCP tool | server, tool | same, name starts `mcp__` | Portal to an allied realm | A door to another place |
| B6 | Subagent | name, task, working, returned | `SubagentStart`, `SubagentStop` | Minion summoned, returns with loot | Operative materialises, leaves by phone |
| B7 | Background shell | command, running, exit code | `Bash` with `run_in_background` | Chant ring carrying the command | Racks rushing in from the white void |
| B8 | Task checklist | pending, active, done | `TaskCreated`, `TaskCompleted` | Parchment with wax seals | Doors that light up |
| B9 | Current task | name, progress | your prompt; progress from B8 | Boss and its health | The anomaly and its integrity |
| B10 | Queued messages | count, text | our own input | Letters waiting in the candle rack | Calls on hold |
| B11 | Compaction | running, done | `PreCompact`, `PostCompact` | Long rest at the fire | The world reloads |
| B12 | Turn finished | done, interrupted, API error | `Stop`, `Interrupt`, `StopFailure` | Victory, retreat, eclipse | Dawn, hang-up, blackout |

## C. Needs your answer (takes over the scene)

| # | Agent element | Choices | Signal | Summoner | Oracle |
|---|---|---|---|---|---|
| C1 | Permission prompt | yes, always, no, plus a comment | `PermissionRequest` | Sealed gate and its warden | Two capsules |
| C2 | Plan approval | approve, keep planning | `PermissionRequest` for `ExitPlanMode` | War map on the floor | The city from above |
| C3 | Question with options | 2 to 4 options, or your own words | `PreToolUse` for `AskUserQuestion` | Tarot cards laid out | A corridor of doors |
| C4 | MCP form | fields | `Elicitation` | Contract to sign | Switchboard |
| C5 | Usage limit reached | wait, buy credits, switch model | `StopFailure` with `rate_limit` | Out of mana, dawn is counted down | The line goes dead |

## D. Opened by you

| # | Agent element | Open with | Summoner | Oracle |
|---|---|---|---|---|
| D1 | Slash commands and skills | `/` | Rune wheel | Glyph plates |
| D2 | File mention | `@` | Pull a scroll off the shelf | Look up an address |
| D3 | Transcript | `Ctrl+O` | Chronicle | Playback tape |
| D4 | Diff panel | `/diff` | Before and after tablets | Wall with its layers peeled |
| D5 | Rewind | `Esc` `Esc` | Hourglass turned over | Déjà vu |
| D6 | Background tasks | `/tasks` | Roll-call of minions and chants | Operator's switchboard |
| D7 | Context breakdown | `/context` | Look inside the globe | Column taken apart |
| D8 | Usage and stats | `/usage` | Astrolabe | Phone bill |
| D9 | Model and effort picker | `/model`, `/effort` | Gem case | Key ring |
| D10 | Sessions | `/resume`, `claude agents` | Portals to other battles | Other phone booths |
| D11 | Interrupt | `Esc` | Break the spell | Hang up |

Everything else (settings, plugins, login, MCP setup) stays in the real terminal, opened over the scene.

## Known gaps

- **Tokens per second (A7)** is an estimate. Claude Code reports token counts after each message.
- **Task checklist (B8)** is often empty. The docs say its tools are on by default only for Opus 4.7, Sonnet 4.6,
  Haiku 4.5 and earlier. Setting `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` turns them on elsewhere, so the
  launcher should set it. Without a checklist, B9 cannot show real progress, so it must look "alive" without a number.
- **Usage gauges (A5, A6)** come from subscription limits, so an API-key session may not have them.
