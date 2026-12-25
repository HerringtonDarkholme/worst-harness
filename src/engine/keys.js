// Claude Code's keyboard, for every theme. The tables follow https://code.claude.com/docs/en/keybindings (version 2.1.356), and the
// person's own ~/.claude/keybindings.json goes on top. A theme passes its key events to `harness.key(e)` and has no keys of its own.
//
//   const keys = createKeys({ input, game, glass, menu, helper, tell, act, submit, choose, view, spare, offers, guide });
//   keys.key(event) -> true when used   keys.typed() -> true when the letters were for a list   keys.update(dt)   keys.on(event)
//   keys.bind(blocks)                   the blocks of keybindings.json
//   menu     {over(items, at, note), under(items, at, note)}   a list above everything, and one that shows when nothing else does
//   tell     (text) => ...                                     one short line on the glass, which replaces the one before it
//   front    () => what lies on top and waits for an answer, see front.js. aged(): since how many seconds. heed(): true when Enter was only told where the words would go
//   offers   what the theme itself has, see harness.js. The help shows it first
//   guide    the sheet for the help and the list of themes, see guide.js. Without one they are drawn like every other list
import { agentName } from "./agent.js";
import { onDeny, pointed } from "./pointed.js";
import { notify } from "./sign.js";
import { loudness } from "./sound.js";
import { agentRows, countOf, inPlace } from "./agents.js";
import { cut as clip, ordered } from "./script.js";
import { YESNO, frontOf } from "./front.js";
import { caret, columns, createRing, createUndo, erase, fold, insert, MOVES, rowMove } from "./edit.js";
import { felt } from "./touch.js";

const MAC = /mac|iphone|ipad/i.test(globalThis.navigator?.platform ?? "");
export const CHORD_MS = 3000, EXIT_MS = 800, ESC_MS = 800, SHOWN = 8;

// ------------------------------------------------------------------ the default keys
export const DEFAULTS = {
  Global: { "ctrl+c": "app:interrupt", "ctrl+d": "app:exit", "ctrl+t": "app:toggleTodos", "ctrl+o": "app:toggleTranscript", "ctrl+]": "app:openArtifact", "ctrl+r": "history:search", "ctrl+up": "app:diffFileListUp", "alt+up": "app:diffFileListUp", "ctrl+down": "app:diffFileListDown", "alt+down": "app:diffFileListDown" },
  Chat: {
    escape: "chat:cancel", "ctrl+l": "chat:clearInput", "cmd+k": "chat:clearScreen", "ctrl+x ctrl+k": "chat:killAgents", "shift+tab": "chat:cycleMode", "alt+p": "chat:modelPicker", "alt+o": "chat:fastMode", "alt+t": "chat:thinkingToggle", "alt+w": "chat:workflowKeywordToggle",
    "shift+up": "chat:increaseEffort", "ctrl+x =": "chat:increaseEffort", "ctrl+x ctrl+=": "chat:increaseEffort", "shift+down": "chat:decreaseEffort", "ctrl+x -": "chat:decreaseEffort", "ctrl+x ctrl+-": "chat:decreaseEffort", "ctrl+x ctrl+_": "chat:decreaseEffort",
    enter: "chat:submit", "ctrl+x enter": "chat:queueSubmit", "ctrl+enter": "chat:sendNow", "ctrl+x ctrl+s": "chat:sendNow", "ctrl+j": "chat:newline", "ctrl+_": "chat:undo", "ctrl+shift+-": "chat:undo", "ctrl+g": "chat:externalEditor", "ctrl+x ctrl+e": "chat:externalEditor", "ctrl+s": "chat:stash", "ctrl+v": "chat:imagePaste",
    up: "history:previous", down: "history:next", "ctrl+p": "history:previous", "ctrl+n": "history:next", space: "voice:pushToTalk", "ctrl+x ctrl+a": "abovePrompt:toggle", "ctrl+x tab": "abovePrompt:focus",
  },
  Autocomplete: { tab: "autocomplete:accept", escape: "autocomplete:dismiss", up: "autocomplete:previous", down: "autocomplete:next", "ctrl+p": "autocomplete:previous", "ctrl+n": "autocomplete:next" },
  Confirmation: { enter: "confirm:yes", escape: "confirm:no", up: "confirm:previous", down: "confirm:next", tab: "confirm:nextField", space: "confirm:toggle", "shift+tab": "confirm:cycleMode" },
  PermissionPrompt: { "ctrl+x r": "permissionPrompt:reportUnwanted", "ctrl+x ctrl+r": "permissionPrompt:reportUnwanted", "ctrl+x y": "permissionPrompt:allowBlocked", "ctrl+x o": "permissionPrompt:allowBlockedOnce" },
  Transcript: { "ctrl+e": "transcript:toggleShowAll", q: "transcript:exit", "ctrl+c": "transcript:exit", escape: "transcript:exit" },
  HistorySearch: { "ctrl+r": "historySearch:next", tab: "historySearch:accept", escape: "historySearch:cancel", "ctrl+c": "historySearch:cancel", enter: "historySearch:accept", "ctrl+s": "historySearch:cycleScope" },
  Task: { "ctrl+b": "task:background", "ctrl+x ctrl+b": "task:background" },
  Help: { escape: "help:dismiss" },
  ModelPicker: { left: "modelPicker:decreaseEffort", right: "modelPicker:increaseEffort", s: "modelPicker:thisSessionOnly" },
  Select: { down: "select:next", j: "select:next", "ctrl+n": "select:next", up: "select:previous", k: "select:previous", "ctrl+p": "select:previous", pageup: "select:pageUp", pagedown: "select:pageDown", home: "select:first", end: "select:last", enter: "select:accept", escape: "select:cancel" },
  DiffPanel: { "ctrl+x b": "app:cycleDiffBase" },
  Pane: { "ctrl+x left": "pane:grow", "ctrl+x up": "pane:grow", "ctrl+x right": "pane:shrink", "ctrl+x down": "pane:shrink", "ctrl+x x": "pane:close" },
  Scroll: { pageup: "scroll:pageUp", pagedown: "scroll:pageDown", "ctrl+home": "scroll:top", "ctrl+end": "scroll:bottom", "ctrl+shift+c": "selection:copy", "cmd+c": "selection:copy", "shift+left": "selection:extendLeft", "shift+right": "selection:extendRight" },
};
// Keys that Claude Code does not let anyone change, and a few that only a skin needs. Your own bindings go before these.
export const FIXED = {
  "ctrl+a": "edit:lineStart", "ctrl+e": "edit:lineEnd", home: "edit:lineStart", end: "edit:lineEnd", "ctrl+f": "edit:charRight", "ctrl+b": "edit:charLeft", left: "edit:charLeft", right: "edit:charRight", "alt+b": "edit:wordLeft", "alt+left": "edit:wordLeft", "ctrl+left": "edit:wordLeft", "alt+f": "edit:wordRight", "alt+right": "edit:wordRight", "ctrl+right": "edit:wordRight",
  "ctrl+k": "edit:cutLineEnd", "ctrl+u": "edit:cutLineStart", "cmd+backspace": "edit:cutLineStart", "ctrl+w": "edit:cutBlank", "alt+backspace": "edit:cutWordLeft", "ctrl+backspace": "edit:cutWordLeft", "alt+d": "edit:cutWordRight", "alt+delete": "edit:cutWordRight", "ctrl+y": "edit:paste", "alt+y": "edit:pasteOlder",
  backspace: "edit:back", "ctrl+z": "app:suspend", "cmd+z": "chat:undo", "shift+enter": "chat:newline", "alt+enter": "chat:newline", "alt+v": "chat:imagePaste", tab: "edit:tab", "?": "help:toggle", "alt+l": "skin:look", "alt+h": "skin:text", "alt+n": "skin:theme", "alt+a": "skin:agents",
};
const TRANSCRIPT = { "{": "transcript:promptBefore", "}": "transcript:promptAfter", "[": "transcript:scrollback", v: "transcript:editor", up: "scroll:lineUp", down: "scroll:lineDown", k: "scroll:lineUp", j: "scroll:lineDown", home: "scroll:top", end: "scroll:bottom", "?": "help:toggle", "ctrl+o": "app:toggleTranscript" };
const GATE = { right: "skin:allow", y: "skin:allow", left: "skin:deny", n: "skin:deny", a: "skin:always" };

// What a terminal has and a skin does not. Pressing the key says this, and nothing else happens.
const NO = { diff: "There is no diff panel here. /diff writes the changes on the glass.", mods: "Mods draw only in the terminal.", theme: "Colours belong to the scene. /themes lists the others.", footer: "There is no footer here. /tasks lists what is running.", agents: "Agent view is a page of its own: claude agents in a terminal.", panel: "This panel exists only in the terminal.", cursor: "Words on the glass cannot be selected. Ctrl+O and then v opens them in your editor." };
export const MISSING = {
  "app:toggleReplTab": NO.diff, "app:cycleDiffBase": NO.diff, "app:diffFileListUp": NO.diff, "app:diffFileListDown": NO.diff, "app:toggleDiffNoiseFilter": NO.diff, "app:toggleDiffPreSession": NO.diff, "diff:dismiss": NO.diff, "diff:previousSource": NO.diff, "diff:nextSource": NO.diff, "diff:previousFile": NO.diff, "diff:nextFile": NO.diff, "diff:back": NO.diff, "diff:viewDetails": NO.diff,
  "abovePrompt:toggle": NO.mods, "abovePrompt:focus": NO.mods, "abovePrompt:next": NO.mods, "abovePrompt:previous": NO.mods, "abovePrompt:press": NO.mods, "abovePrompt:leave": NO.mods, "abovePrompt:highlightNext": NO.mods, "abovePrompt:highlightPrevious": NO.mods, "pane:scrollUp": NO.mods, "pane:scrollDown": NO.mods, "pane:pageUp": NO.mods, "pane:pageDown": NO.mods, "pane:top": NO.mods, "pane:bottom": NO.mods, "pane:grow": NO.mods, "pane:shrink": NO.mods, "pane:close": NO.mods, "pane:next": NO.mods, "pane:previous": NO.mods,
  "theme:toggleSyntaxHighlighting": NO.theme, "theme:editCustom": NO.theme, "footer:next": NO.footer, "footer:previous": NO.footer, "footer:up": NO.footer, "footer:down": NO.footer, "footer:openSelected": NO.footer, "footer:clearSelection": NO.footer, "footer:close": NO.footer, "footer:dismiss": NO.footer,
  "agents:switchView": NO.agents, "agents:togglePin": NO.agents, "agents:find": NO.agents, "agents:rename": NO.agents, "agents:previousGroup": NO.agents, "agents:nextGroup": NO.agents,
  "plugin:toggle": NO.panel, "plugin:install": NO.panel, "plugin:favorite": NO.panel, "settings:search": NO.panel, "settings:periodDay": NO.panel, "settings:periodWeek": NO.panel, "settings:sortByTokens": NO.panel, "settings:retry": NO.panel, "settings:fixUsage": NO.panel, "tabs:next": NO.panel, "tabs:previous": NO.panel, "effortSlider:decreaseEffort": NO.panel, "effortSlider:increaseEffort": NO.panel, "effortSlider:toggleUltracode": NO.panel, "effortSlider:thisSessionOnly": NO.panel,
  "attachments:next": NO.panel, "attachments:previous": NO.panel, "attachments:remove": NO.panel, "attachments:exit": NO.panel, "confirm:previousField": NO.panel, "permission:toggleDebug": NO.panel, "selection:clear": NO.cursor, "selection:extendUp": NO.cursor, "selection:extendDown": NO.cursor, "selection:extendLineStart": NO.cursor, "selection:extendLineEnd": NO.cursor, "selection:openLink": NO.cursor,
  "voice:pushToTalk": "Voice dictation works only in the terminal.", "chat:workflowKeywordToggle": "The ultracode keyword can only be put aside in the terminal.", "app:suspend": "A page cannot be suspended. The agent keeps running.",
  "permissionPrompt:reportUnwanted": "Only the terminal can report a permission prompt as unwanted.", "permissionPrompt:allowBlocked": "A command that auto mode blocked can only be allowed in the terminal.", "permissionPrompt:allowBlockedOnce": "A command that auto mode blocked can only be allowed in the terminal.", "transcript:scrollback": "There is no scrollback here. v opens the conversation in your editor.",
};
const NEEDS_AGENT = new Set(["task:background", "chat:killAgents", "chat:thinkingToggle", "chat:externalEditor", "transcript:editor"]);

// ------------------------------------------------------------------ reading keys
const MODS = { ctrl: "ctrl", control: "ctrl", alt: "alt", opt: "alt", option: "alt", meta: "alt", shift: "shift", cmd: "cmd", command: "cmd", super: "cmd", win: "cmd" }, ORDER = ["ctrl", "alt", "shift", "cmd"];
const NAMED = { Escape: "escape", Enter: "enter", Tab: "tab", " ": "space", ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", PageUp: "pageup", PageDown: "pagedown", Home: "home", End: "end", Backspace: "backspace", Delete: "delete" }, WORDS = { esc: "escape", return: "enter", del: "delete" };
const CODES = { Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Semicolon: ";", Quote: "'", Comma: ",", Period: ".", Slash: "/", Backslash: "\\", Backquote: "`" };
const SAME = { "ctrl+[": "escape", "ctrl+m": "enter", "ctrl+i": "tab", "ctrl+h": "backspace" }; // a terminal cannot tell these apart
const known = new Set([...Object.values(NAMED), "wheelup", "wheeldown"]), spell = (mods, key) => [...ORDER.filter((m) => mods.includes(m)), key].join("+");
// "Ctrl+X Ctrl+E" -> "ctrl+x ctrl+e". null when it is not a key.
export function parseKeys(text) {
  const out = []; for (const step of String(text).trim().split(/\s+/)) { const parts = step === "+" ? ["+"] : step.endsWith("++") ? [...step.slice(0, -2).split("+"), "+"] : step.split("+"), key = parts.pop().toLowerCase(), mods = parts.map((m) => MODS[m.toLowerCase()]), name = WORDS[key] ?? key; if (!name || mods.includes(undefined) || (name.length > 1 && !known.has(name))) return null; out.push(spell(mods, name)); } return out.join(" ");
}
// The names a key press can have, most exact first. With Option on a Mac the letter turns into a sign, so the place of the key counts then.
export function strokes(e, mac = MAC) {
  if (e.getModifierState?.("AltGraph")) return []; const mods = [e.ctrlKey && "ctrl", e.altKey && "alt", e.shiftKey && "shift", e.metaKey && "cmd"].filter(Boolean), named = NAMED[e.key]; if (named) return [spell(mods, named)];
  const place = CODES[e.code] ?? /^(?:Key|Digit)(.)$/.exec(e.code ?? "")?.[1].toLowerCase(), typed = e.key?.length === 1 && e.key.charCodeAt(0) < 128 ? e.key.toLowerCase() : null, key = (e.altKey && mac) || !typed ? place : typed; if (!key) return [];
  const out = [spell(mods, key)]; if (e.shiftKey && key !== place && !/[a-z]/.test(key)) out.unshift(spell(mods.filter((m) => m !== "shift"), key)); if (e.shiftKey && place && key !== place) out.push(spell(mods, place)); return [...new Set(out.flatMap((k) => (SAME[k] ? [k, SAME[k]] : [k])))];
}

// The defaults with the person's own on top. `skipped` names what could not be read.
export function createBindings(blocks = []) {
  const table = new Map(Object.entries(DEFAULTS).map(([c, keys]) => [c, new Map(Object.entries(keys))])), skipped = [], actions = new Set([...Object.values(DEFAULTS).flatMap(Object.values), ...Object.keys(MISSING), "app:redraw", "scroll:halfPageUp", "scroll:halfPageDown", "scroll:fullPageUp", "scroll:fullPageDown", "scroll:lineUp", "scroll:lineDown", "historySearch:execute"]);
  const more = ["Settings", "Tabs", "ThemePicker", "Attachments", "Footer", "MessageSelector", "DiffDialog", "EffortSlider", "Plugin", "AbovePrompt", "AbovePromptInput", "AbovePromptSelect", "PaneField", "Agents"];
  for (const { context, bindings } of Array.isArray(blocks) ? blocks : []) {
    if (more.includes(context)) continue; const keys = table.get(context); if (!keys || !bindings || typeof bindings !== "object") { skipped.push(String(context)); continue; }
    for (const [text, action] of Object.entries(bindings)) { const key = parseKeys(text); if (!key || /^(ctrl\+[cd]|ctrl\+m|ctrl\+\[)$/.test(key) || !(action === null || (typeof action === "string" && (actions.has(action) || /^command:\S+$/.test(action))))) { skipped.push(text); continue; } if (action === null) keys.delete(key); else keys.set(key, action); }
  }
  return {
    skipped, get: (context, key) => table.get(context)?.get(key), starts: (context, key) => [...(table.get(context)?.keys() ?? [])].some((k) => k.startsWith(`${key} `)),
    keysOf: (action) => [...table.values()].flatMap((keys) => [...keys].filter(([, a]) => a === action).map(([k]) => k)),
  };
}
const SIGNS = MAC ? { ctrl: "Ctrl", alt: "Option", shift: "Shift", cmd: "Cmd" } : { ctrl: "Ctrl", alt: "Alt", shift: "Shift", cmd: "Win" };
export const pretty = (keys) => keys.split(" ").map((k) => k.replace(/\+\+$/, "+plus").split("+").map((p) => SIGNS[p] ?? ({ escape: "Esc", pageup: "PageUp", pagedown: "PageDown", plus: "+" }[p] ?? (p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1)))).join("+")).join(" ");

// ------------------------------------------------------------------ what the help lists. [what, action or "=keys", true: Enter and a click do it from the list too]
const HELP = [
  ["Change the permission mode", "chat:cycleMode", true], ["Choose a model", "chat:modelPicker", true], ["Thinking on or off", "chat:thinkingToggle", true], ["Fast mode", "chat:fastMode", true], ["More effort", "chat:increaseEffort", true], ["Less effort", "chat:decreaseEffort", true],
  ["The whole transcript", "app:toggleTranscript", true], ["The task list", "app:toggleTodos", true], ["Stop, or clear the prompt", "app:interrupt"], ["Stop; twice: clear or rewind", "chat:cancel"], ["Running work to the background", "task:background", true], ["Stop subagents, pressed twice", "chat:killAgents"], ["Leave, pressed twice", "app:exit"],
  ["A command or skill", "=/"], ["A shell command", "=!"], ["A file", "=@"], ["An emoji", "=:"], ["Search your earlier prompts", "history:search", true], ["An earlier prompt", "=Up, Down"], ["Put the prompt aside, or back", "chat:stash", true], ["Write in your editor", "chat:externalEditor", true],
  ["Send what is queued now", "chat:sendNow", true], ["Send when the turn is over", "chat:queueSubmit"], ["A new line", "=\\ Enter, Shift+Enter, Ctrl+J"], ["Undo", "chat:undo"], ["Paste a picture", "chat:imagePaste"], ["Cut to the end or start of the line", "=Ctrl+K, Ctrl+U"], ["Cut a word", "=Ctrl+W"], ["Paste what was cut, then older cuts", `=Ctrl+Y, ${SIGNS.alt}+Y`], ["A word back or on", `=${SIGNS.alt}+B, ${SIGNS.alt}+F`],
  ["Copy what the mouse marked: drag, two clicks a word, three a paragraph", "selection:copy"],
  ["The latest artifact", "app:openArtifact", true], ["Draw everything again", "chat:clearInput", true], ["Scroll", "=PageUp, PageDown"], ["The first line of a plan or question that waits", "=Home"],
];
/** The signs of an action's keys, as the person has bound them. */
const keysFor = (bindings, action) => [...bindings.keysOf(action), ...Object.keys(FIXED).filter((k) => FIXED[k] === action)];
export const DRAFT = "not finished yet";
/** The rows of the list of themes. */
// Never by itself, the page stays in its window until the person asks
export const fullScreen = () => void (document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});
export const themeRows = (list) => [{ what: "Random", how: "Jumps to another theme, your session stays", command: "/theme", keys: `${SIGNS.alt}+N`, word: "" }, ...list.map((t) => ({ what: t.draft ? `${t.label}, ${DRAFT}` : t.label, how: t.line, command: `/theme ${t.word}`, word: t.word, ...(t.now && { mark: "now", now: true }) }))].map((x) => ({ ...x, text: [x.what, x.mark && `(${x.mark})`, x.how].filter(Boolean).join("  ") }));

// ------------------------------------------------------------------ at work
const EDITS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit", "File", "Patch", "edit_file", "write_file"]);
const ASKS = /^(gate\.ask|plan\.show|ask|form|link)$/;
export function createKeys({ touch = () => {}, input, game, glass, menu, helper, tell: say, act, submit, choose, view, text, spare = () => {}, offers = [], guide = null, visit = null, copied = () => false, front = () => frontOf(game.state), aged = () => 1e9, heed = () => false, recalled = () => {} }) { // copied(): copies the words marked in the conversation, true when there were any
  let bindings = createBindings(), now = 0, pending = null, twice = null, over = null, sheet = false, was = caret("", 0), past = [], earlier = null, drafts = [], at = null, held = null, stash = null, artifact = "", asked = false, ring = createRing(), undo = createUndo(), page = Math.random().toString(36).slice(2);
  let hand = false; const tell = (t) => { if (hand) touch("refuse"); say(t); }, state = () => ({ over, at: over?.at, menu: helper.open, text: input.value, pictures: helper.pictures?.length ?? 0 }); // hand: a key is down. What it did to the lists and the prompt is heard: touch.js
  // over: the list that has the keys. past: this session's prompts. earlier: those of older sessions in this folder. at: where Up has gone in them; held: what was being written then
  input.wrap = "off"; const s = () => game.state, live = () => !!s().connection, busy = () => s().working || s().resting, question = () => { const f = front(); return f && YESNO.has(f.kind) ? f : null; };
  // An answer needs a press that can be meant for it. Plain keys count when the request has been in sight for a moment and nobody is in the middle of a word; before that they are letters.
  // stray: such a letter, alone in the prompt. The next real press of an answer takes its place. begun: a letter that marked something in the list of answers. tail: N was pressed, and "o, use yarn" may follow.
  // arrowAt: the last arrow key or Tab. Several in a row belong together: "Up, Up, Enter" fetches an earlier message, also when a request comes in the middle of it, so what began before counts for the prompt.
  let typedAt = -1e9, arrowAt = -1e9, stray = "", begun = null, tail = null; const SEEN = 0.8, QUICK = 0.35, ready = () => aged() >= SEEN && now - Math.max(typedAt, arrowAt) >= SEEN, blank = () => !input.value || input.value === stray, answering = () => !!over && (!!over.ask || over.contexts.includes("Confirmation"));
  const read = () => { const back = input.selectionDirection === "backward"; return { text: input.value, from: input.selectionStart, to: input.selectionEnd, at: back ? input.selectionStart : input.selectionEnd }; };
  const show = () => over?.sheet || glass.write(input.value, was.at, was.at === was.from ? was.to : was.from);
  const put = (t, quiet, still) => { // still: words that were taken from somewhere, so no list opens for them
    if (t.text !== was.text && !quiet) undo.keep(was, now, true); input.value = t.text; input.setSelectionRange(t.from, t.to, t.at === t.from && t.from < t.to ? "backward" : "forward"); was = t; show(); if (over) over.typed?.(); else if (still) helper.hide(); else helper.refresh(); };
  const move = (to, extend) => { const t = read(), other = extend ? (t.at === t.from ? t.to : t.from) : to; put({ text: t.text, from: Math.min(to, other), to: Math.max(to, other), at: to }, true); };
  const again = (name, ms, hint) => { if (twice?.name === name && now - twice.at <= ms / 1000) { twice = null; return true; } twice = { name, at: now, ms }; touch("press"); if (hint) glass.note(hint); return false; };
  const need = (name, payload) => { if (!live()) { tell("This needs a real agent. The demo has none."); return false; } touch("press"); game.act(name, payload); return true; };
  const keep = () => { const t = read(); if (t.text.trim() || helper.pictures.length) { drafts.push({ text: t.text, pictures: helper.pictures, draft: true }); past.push(drafts[drafts.length - 1]); if (drafts.length > 10) past.splice(past.indexOf(drafts.shift()), 1); } helper.pictures = []; at = null; put(caret("", 0)); };
  const press = (key) => helper.key({ key, shiftKey: false });

  // ---- lists. A list is { items: [{text, ...}], at, note, contexts, take(item), typed?, close?, letters? }
  const sheets = { at(i) { if (over?.sheet && i !== over.at && over.items[i]) { over.at = i; paint(); } }, take(i) { if (over?.sheet && over.items[i]) { touch(over.items[i].use === false ? "refuse" : "choose"); over.at = i; paint(); take(); } }, close() { if (over?.sheet) { touch("close"); close(); } }, stop(i) { if (over?.sheet && over.items[i]) { touch("press"); over.at = i; over.stop?.(over.items[i]); } }, hold(on) { if (over?.sheet && over.hold) over.hold(on); } };
  const paint = () => { if (!over?.sheet) guide?.hide(); if (!over) return menu.over(null); if (over.sheet && guide) { menu.over(null); return guide.show({ name: over.name, title: over.title, items: over.items, at: over.at, query: input.value, note: over.note, live: !!over.renew, none: over.none }, sheets); } const n = over.items.length, most = Math.max(3, Math.min(over.most ?? SHOWN, glass.high - 2)), fit = (t) => clip(t, glass.wide), from = Math.max(0, Math.min(over.at - (most >> 1), n - most)); over.from = from; menu.over(over.items.slice(from, from + most).map((x) => fit(x.text)), over.at - from, `${n > most && over.at >= 0 ? `${over.at + 1} of ${n}. ` : ""}${over.note ?? ""}`); };
  const open = (list) => { const old = over; over = { at: 0, items: [], ...list }; old?.close?.(); paint(); view.focus(60); };
  const drop = () => { over = null; guide?.hide(); menu.over(null); }, close = () => { const o = over; drop(); o?.close?.(); helper.refresh(); view.focus(6); };
  const step = (by) => { pointed.newer = false; const n = over.items.length; if (!n) return; over.at = Math.abs(by) > 1 ? Math.max(0, Math.min(n - 1, over.at + by)) : (over.at + by + n) % n; paint(); };
  const take = () => { const item = over.items[over.at], fn = over.take; if (item && fn) return fn(item); if (over.at < 0 && !(over.ask?.multi && choose())) tell(over.ask ? "Choose an answer first, or type your own." : "Choose an answer first."); };
  // The list of answers opens with nothing marked, and Enter takes only what was marked in it afterwards: the first key or the pointer that marks something must be a new press, the next ones may be quick.
  const mark = (by) => { if (!over.picked && !ready()) return; over.picked = true; if (over.at < 0) over.at = by > 0 ? -1 : over.items.length; step(by); }, unmarked = (show) => { if (!ready()) return false; show(null); arrowAt = now; };

  const lines = () => [...(earlier ?? []), ...past].filter((x, i, all) => x.text !== all[i + 1]?.text);
  const load = () => { if (!asked && live()) { asked = true; game.act("history", {}); } };
  const recall = (by) => {
    const t = read(), rows = fold(t.text, glass.fold ?? glass.wide), to = rowMove(t.text, rows, t.at, by); if (to !== null) { move(to); return true; }
    if (by < 0 && s().queue.length) { need("recall", { page }); return true; } load(); const all = lines(); if (at === null) { if (by > 0) return true; held = { text: t.text, pictures: helper.pictures }; at = all.length; }
    let i = at + by; while (all[i] && all[i].text === t.text && i >= 0) i += by; if (i < 0) return true; const next = i >= all.length ? held : all[i]; at = i >= all.length ? null : i; helper.pictures = next.pictures ?? []; const keepAt = at, keepHeld = held; put(caret(next.text, next.text.length), false, true); at = keepAt; held = keepHeld; recalled(); return true;
  };
  const search = () => {
    if (over?.sheet) close(); load(); const draft = read(), pictures = helper.pictures, scopes = ["this session", "this folder"]; let scope = 1;
    const find = () => { const q = input.value.toLowerCase().trim(), seen = new Set(); over.items = [...(scope ? earlier ?? [] : []), ...past].reverse().filter((x) => x.text.trim() && !seen.has(x.text) && seen.add(x.text) && x.text.toLowerCase().includes(q)).map((x) => ({ text: x.text.replace(/\s+/g, " ").slice(0, 110), whole: x })); over.at = 0; over.note = `${over.items.length ? "" : "Nothing found. "}Prompts of ${scopes[scope]}. Enter takes it, Ctrl+S: where.`; paint(); };
    open({ contexts: ["HistorySearch", "Select"], field: true, typed: find, scope() { scope = 1 - scope; find(); }, close() { helper.pictures = pictures; put(draft, true); }, take(item) { over.close = null; close(); helper.pictures = item.whole.pictures ?? []; put(caret(item.whole.text, item.whole.text.length), false, true); } });
    helper.pictures = []; put(caret("", 0), true); find();
  };

  const canAlways = (gate) => !!gate && !!(gate.always || (!gate.id && !("always" in gate)));
  // ---- answers. The list shows what Claude Code's own dialog offers, so that Up, Down and Tab have something to move on.
  const answers = (first) => { pointed.newer = false; // first: which one is marked, or null
    const f = question(); if (!f) return; const { kind } = f, gate = kind === "gate" ? f.of : null, plan = kind === "plan", takes = gate || plan, always = canAlways(gate), items = gate ? [{ text: "1. Yes", choice: "allow" }, ...(always ? [{ text: `2. Yes, always${typeof gate.always === "string" ? `: ${ordered(gate.always)}` : ""}`, choice: "always" }] : []), { text: `${always ? 3 : 2}. No`, choice: "deny" }, ...(gate.full ? [{ text: `${always ? 4 : 3}. Open all of it`, choice: "full" }] : [])] : [{ text: { plan: "1. Yes, go ahead", offer: "1. Yes, accept", link: "1. Yes, open it" }[kind], choice: "allow" }, { text: plan ? "2. No, keep planning" : "2. No", choice: "deny" }];
    const note = `Up and Down choose, Enter answers${takes ? ", Tab adds a comment" : ""}.`, answer = (item, comment) => { if (item.choice === "full") return act("full", { id: gate.id }); act("answer", { choice: item.choice, ...(comment && { comment }) }); };
    open({ items, at: first ?? -1, picked: first !== null, note, contexts: ["Confirmation", "Scroll"], digits: true, take: (item) => answer(item, over.field && input.value.trim()), typed: () => {}, close() { if (input.value) put(caret("", 0), true); },
      comment() { const item = over.items[over.at]; if (!item) return tell("Choose an answer first, then Tab adds a comment."); if (!takes || item.choice === "always" || item.choice === "full") return tell("This answer takes no comment."); if (over.field) { over.field = false; over.kept = input.value; put(caret("", 0), true); over.note = note; } else { over.field = true; put(caret(over.kept ?? "", (over.kept ?? "").length), true); over.note = `Your comment on "${item.text.slice(3)}". Enter sends both, Tab closes it.`; } paint(); } });
  };
  const options = (first) => { const a = s().ask; if (!a?.options.length) return false; open({ items: a.options.map((o, i) => ({ text: `${i + 1}. ${o}`, i })), at: first ?? -1, picked: first !== null, note: a.multi ? "Space marks, Enter sends. Or type your own answer." : "Enter chooses. Or type your own answer.", contexts: ["Select"], digits: true, ask: a, take(item) { touch("choose"); if (!a.multi) return choose(item.i); if (!choose()) choose(item.i); } }); return true; };

  const models = () => {
    const list = s().choices?.models ?? []; if (!list.length) return act("model"); const now = s().loadout, note = () => `Effort (Left, Right): ${s().loadout.effort}. Enter takes the model.`;
    open({ items: list.map((m) => ({ text: `${m.label ?? m.name}${m.value === now.modelId || (!now.modelId && m.name === now.model) ? "  (now)" : ""}`, value: m.value })), at: Math.max(0, list.findIndex((m) => m.value === now.modelId || m.name === now.model)), note: note(), contexts: ["ModelPicker", "Select"], fresh() { over.note = note(); paint(); }, take(item) { close(); act("model", { value: item.value }); } });
  };
  const effort = (by) => { const all = s().choices?.efforts; if (!all?.length) return live() ? tell("This model has no effort setting.") : act("effort"); const i = all.indexOf(s().loadout.effort), next = all[i + by]; if (!next) return tell(`Effort is already at its ${by > 0 ? "highest" : "lowest"}: ${s().loadout.effort}.`); act("effort", { value: next }); };
  // Two lists stand on a sheet of their own. Letters look something up there; the draft and its pictures come back afterwards.
  const sheetOf = (list, rows) => {
    const draft = read(), pictures = helper.pictures, known = (list) => list.map((x) => ({ ...x, find: [x.what, x.mark, x.how, x.doing, x.command, x.keys].filter(Boolean).join(" ").toLowerCase() })); let all = known(rows);
    const find = () => { const words = input.value.toLowerCase().split(/\s+/).filter(Boolean); over.items = words.length ? all.filter((x) => words.every((w) => x.find.includes(w))) : all; const named = (x) => { const name = `${x.what ?? ""} ${x.command ?? ""}`.toLowerCase(); return words.every((w) => name.includes(w)); }; over.at = Math.max(0, over.items.findIndex(named)); /* a name counts more than a word in the explanation */ paint(); };
    if (list.renew) list.set = (rows) => { const on = over.items[over.at]?.key, at = over.at; all = known(rows); const words = input.value.toLowerCase().split(/\s+/).filter(Boolean); over.items = all.filter((x) => words.every((w) => x.find.includes(w))); const i = over.items.findIndex((x) => x.key === on); over.at = i < 0 ? Math.max(0, Math.min(at, over.items.length - 1)) : i; paint(); };
    if (over) close(); open({ sheet: true, field: true, contexts: ["Help", "Select"], items: all, typed: find, close() { helper.pictures = pictures; put(draft, true); }, ...list }); helper.pictures = []; if (input.value) put(caret("", 0), true); paint();
  };
  /** What this skin adds, then Claude Code's own keys. Only what works here. */
  const helpRows = () => {
    const signs = (a, most) => { const all = [a].flat().map((x) => (x[0] === "=" ? x.slice(1) : keysFor(bindings, x).slice(0, most).map(pretty).join(" or "))).filter(Boolean); return all.join(", "); };
    const own = [...(game.theme ? [{ what: "Random theme", how: "Jumps to another theme, your session stays", command: "/theme", keys: "skin:theme", run: "skin:theme" }, { what: "Change the theme", how: "Opens the list of themes", command: "/themes", run: themes }] : []), ...offers, { what: "Full screen", how: "On or off, only when you want it", command: "/fullscreen", run: fullScreen }].map(({ keys, ...x }) => ({ part: "This skin", ...x, keys: keys && signs(keys, 1), use: !!x.run }));
    const claude = HELP.map(([what, a, use]) => ({ part: agentName(game.state) === "Claude" ? "Claude Code" : agentName(game.state), what, keys: a === "app:interrupt" ? "Ctrl+C" : a === "app:exit" ? "Ctrl+D" : signs(a, 2), use: !!use, run: use && a })).filter((x) => x.keys);
    return [...own, ...claude].map((x) => ({ ...x, text: `${[x.command, x.keys].filter(Boolean).join(", ").padEnd(24)}${x.what}` }));
  };
  const help = () => { if (over?.name === "help") return close(); sheetOf({ name: "help", title: "Help", most: 12, note: "Up and Down choose, Enter does it, Escape closes.", take(item) { if (!item.run) return; close(); if (typeof item.run === "string") run(item.run, {}); else item.run(); } }, helpRows()); };
  const themes = () => { if (!game.theme) return; if (over?.name === "themes") return close(); sheetOf({ name: "themes", title: "Themes", most: 12, note: "Up and Down choose, Enter goes there, Escape closes. Your session goes on.", take(item) { close(); if (!item.now) act("theme", { name: item.word }); } }, themeRows(game.theme.list())); };
  /** Everyone who works for the agent, live. A click or Enter opens the conversation, where the theme can show one. */
  const agents = () => {
    if (over?.name === "agents") return close(); let order = [], held = false, armed = null;
    const rows = () => { const all = agentRows(s(), { visiting: visit?.id ?? null, use: !!visit }), list = held ? inPlace(all, order) : all; order = list.map((x) => x.key); return list.map((x) => (x.id && x.id === armed && twice?.name === `stop ${x.id}` ? { ...x, armed: true } : x)); };
    const title = () => { const { text } = countOf(s()); return text ? `Subagents: ${text}` : "Subagents"; }, note = visit ? "Up and Down choose, Enter opens the conversation, Delete stops one, Escape closes." : "Up and Down choose, Delete stops one, Escape closes.";
    sheetOf({ name: "agents", title: title(), most: 12, note, none: "No subagents are working.", renew() { over.title = title(); over.set(rows()); }, hold(on) { if (held === on) return; held = on; if (!on) over.renew(); },
      stop(x) { if (!x?.stop) return; armed = x.id; if (again(`stop ${x.id}`, CHORD_MS, `Press Stop again to stop ${x.what}`)) { armed = null; glass.note(""); game.act("stopAgent", { id: x.id }); } over.renew(); },
      take(x) { if (!visit) return; close(); visit.go(x.id); } }, rows());
  };
  /** Commands that run in the background: a click shows the last output in the conversation, Stop stops one. */
  const shells = () => {
    if (over?.name === "shells") return close(); let armed = null; const rows = () => [...s().spells.values()].map((x) => ({ key: x.id, id: x.id, what: x.name.replace(/\s+/g, " ").slice(0, 90), how: "Click: the last output", use: true, stop: live(), text: x.name, ...(x.id === armed && twice?.name === `stop ${x.id}` && { armed: true }) }));
    sheetOf({ name: "shells", title: "Background commands", most: 12, note: "Up and Down choose, Enter shows the last output, Delete stops one, Escape closes.", none: "Nothing runs in the background.", renew() { over.set(rows()); },
      stop(x) { if (!x?.stop) return; armed = x.id; if (again(`stop ${x.id}`, CHORD_MS, "Press Stop again to stop it")) { armed = null; glass.note(""); game.act("stopShell", { id: x.id }); } over.renew(); }, take(x) { close(); act("output", { id: x.id }); } }, rows());
  };
  const ago = (at) => { const n = (Date.now() - new Date(at).getTime()) / 6e4; return !Number.isFinite(n) ? "" : n < 1 ? "just now" : n < 60 ? `${Math.round(n)} min ago` : n < 1440 ? `${Math.round(n / 60)} h ago` : `${Math.round(n / 1440)} days ago`; };
  const sessions = () => { if (over?.name === "sessions") return close(); sheetOf({ name: "sessions", title: "Sessions in this folder", most: 12, note: "Up and Down choose, Enter opens it, Escape closes. The one that is open now stays.", take(item) { if (item.now) return close(); close(); item.id ? act("resume", { id: item.id }) : act("fresh"); } }, [{ what: "New session", how: "Begins with an empty context", command: "/new" }, ...s().sessions.map((x) => ({ what: x.title || "Untitled", how: [x.branch, x.at && ago(x.at)].filter(Boolean).join(", "), id: x.id, ...(x.current && { mark: "open now", now: true }) }))].map((x) => ({ ...x, use: true, text: [x.what, x.mark && `(${x.mark})`, x.how].filter(Boolean).join("  ") }))); };
  /** Everything in one list, for the themes that have no menu of their own: what has no object there can still be clicked. */
  const extras = () => {
    if (over?.name === "menu") return close(); const { tasks: all, sessions: old, mcp, loadout, stories, minions, working, resting } = s(), loose = mcp.filter((m) => m.status === "needs-auth" || m.status === "failed").length, does = (name) => () => act(name), sign = (a) => keysFor(bindings, a).slice(0, 1).map(pretty)[0];
    const rows = [...(working || resting ? [["Stop", "The agent stops where it is", does("interrupt"), "Esc"]] : []), ["Changes in files", "Shows the diff", does("diff")], ["Undo the last changes", "Puts the files back as they were before your last prompt", does("rewind")], ["Compact", "Shortens the conversation to free some context", does("rest")], ["Plan", "The plan of the agent, or plan mode", does("plan")], ["Tasks", all.length ? `${all.filter((t) => t.done).length} of ${all.length} done` : "None yet", does("tasks")], ["Usage and limits", "", does("usage")],
      ["Model", loadout.model ?? "", models, sign("chat:modelPicker")], ["Fast mode", loadout.haste ? "On" : "Off", does("haste"), sign("chat:fastMode")], ["Sessions", old.length ? `${old.length} in this folder` : "", sessions], ["New session", "Begins with an empty context. The old session stays", does("fresh")], ...(s().spells.size ? [["Background commands", `${s().spells.size} running`, shells]] : []), ["Subagents", stories.size ? `${minions.size} at work, ${stories.size} in all` : "None yet", agents, sign("skin:agents")], ...(mcp.length ? [["Tool servers (MCP)", loose ? `${loose} not connected` : `${mcp.length}`, () => helper.servers()]] : []),
      ["Everything in full", "The whole conversation with every tool call open", transcript, sign("app:toggleTranscript")], ["Copy the last answer", "As Markdown", does("copy.answer")], ...(s().session.pr ? [[`Pull request #${s().session.pr.number}`, s().session.pr.state, () => (s().session.pr.url ? act("follow", { url: s().session.pr.url }) : tell("Its address is not known here."))]] : []), ["Sound", loudness.on ? `On, ${Math.round(loudness.level * 100)}%` : "Off", does("sound")], ["Message of the system", notify.on ? "On" : "Off: none comes when the agent waits or is done", does("notify")], ...(text ? [["Text size", "Larger or smaller words", () => text(), sign("skin:text")]] : []), ...(game.theme ? [["Themes", "The list of all themes", themes]] : []), ["Help", "All shortcuts", help, "?"]];
    sheetOf({ name: "menu", title: "Menu", at: rows[0][0] === "Stop" ? 1 : 0, /* Enter alone stops nothing */ most: 12, note: "Up and Down choose, Enter does it, Escape closes.", take(item) { close(); item.run(); } }, rows.map(([what, how, run, keys = ""]) => ({ what, how, run, keys, use: true, text: [what, how, keys].filter(Boolean).join("  ") })));
  };
  const transcript = () => { if (over?.name === "transcript") return close(); while (!glass.unfold()); open({ name: "transcript", note: "Transcript. { and } jump, v opens your editor, q closes.", contexts: ["Transcript", "Scroll"], own: TRANSCRIPT, close() { while (glass.unfold()); glass.scroll(-1e9); } }); };
  const tasks = () => { const all = s().tasks; menu.under(sheet ? (all.length ? all.slice(-SHOWN - 4).map((t) => `${t.done ? "✓" : t.active ? "▸" : "○"} ${t.text}`) : ["No tasks yet"]) : null, all.findIndex((t) => t.active), "Tasks. Ctrl+T hides them."); };
  const mode = () => {
    const f = question(), plan = f?.kind === "plan", gate = f?.kind === "gate" ? f.of : null; if (!gate && !plan) return act("mode"); if (over?.field) return over.comment();
    // It approves, so it counts only for what has been in sight for a second, and never while words stand in the prompt.
    const can = () => { if (input.value.trim()) { tell("Shift+Tab approves only while the prompt is empty."); return false; } return aged() >= 1; }; if (plan) return void (can() && act("answer", { choice: "allow" })); if (!(gate.lines || EDITS.has(gate.tool))) return tell("Only a file change can be allowed for the session with this key.");
    if (canAlways(gate)) { if (can()) act("answer", { choice: "always" }); } else tell("There is no always for this one: allow it once, or deny it.");
  };
  const stop = () => { // true when there was something to stop
    if (!(question() || s().ask || s().form || busy())) return false; twice = null; touch("stop"); game.act("interrupt"); return true;
  };
  const leave = () => { if (!live()) return tell("This is the demo. Close the tab to leave it."); tell("Leaving. The session can be opened again later."); game.act("exit", {}); };
  const clipboard = async () => {
    if (!navigator.clipboard?.read) return tell(`This browser gives pictures only through ${MAC ? "Cmd" : "Ctrl"}+V.`);
    try { const files = []; for (const item of await navigator.clipboard.read()) { const type = item.types.find((t) => t.startsWith("image/")); if (type) files.push(new File([await item.getType(type)], "picture", { type })); } if (files.length) helper.attach(files); else tell("There is no picture in the clipboard."); } catch { tell(`The browser did not let the page read the clipboard. ${MAC ? "Cmd" : "Ctrl"}+V always works.`); }
  };
  const copy = () => { const t = read(); if (t.from === t.to) return false; navigator.clipboard?.writeText(t.text.slice(t.from, t.to)).catch(() => document.execCommand("copy")); return true; };
  const edit = (text, more) => { if (need("editor", { text, page, ...more }) && !more) tell("Your prompt is open in your editor. Each time you save it there, it comes back here."); };

  // ------------------------------------------------------------------ every action. One that returns false did not want the key.
  const cut = (how) => () => put(ring.cut(read(), how)), go = (where) => (e) => { const t = read(); if (!t.text) return false; move(MOVES[where](t), e?.shiftKey); }, scroll = (rows) => () => { touch("roll"); glass.scroll(rows); view.focus(20); };
  const ACTIONS = {
    "app:interrupt"() { if (copied(true) || copy()) return; if (over) return close(); if (helper.open || helper.form) return press("Escape"); if (stop()) return; const had = !!input.value || helper.pictures.length; if (had) keep(); if (again("exit c", EXIT_MS * 2, "Press Ctrl+C again to exit")) leave(); },
    "app:exit"() { if (input.value) return put(erase(read(), 1)); if (again("exit d", EXIT_MS, "Press Ctrl+D again to exit")) leave(); },
    "app:redraw"() { glass.redraw(); dispatchEvent(new Event("resize")); }, "chat:clearInput": () => ACTIONS["app:redraw"](), "chat:clearScreen": () => ACTIONS["app:redraw"](),
    "app:toggleTodos"() { touch("switch"); sheet = !sheet; tasks(); view.focus(8); }, "app:toggleTranscript": transcript, "app:openArtifact"() { if (artifact) window.open(artifact, "_blank", "noopener,noreferrer"); else tell("No artifact in this session yet."); },
    "chat:cancel"() { if (over) return close(); if (helper.open || helper.form) return press("Escape"); if (stop()) return; if (input.value === "!") return put(caret("", 0)); if (input.value || helper.pictures.length) { if (again("clear", ESC_MS, "")) keep(); return; } if (again("rewind", ESC_MS, "")) act("rewind"); },
    "chat:cycleMode": mode, "chat:modelPicker": models, "chat:increaseEffort": () => effort(1), "chat:decreaseEffort": () => effort(-1), "chat:fastMode": () => act("haste"), "chat:thinkingToggle": () => need("think", {}),
    "chat:submit"() { if (helper.open && press("Enter")) return; const t = read(); if (t.from === t.to && t.text[t.at - 1] === "\\") return put(insert({ ...t, from: t.at - 1 }, "\n")); if (helper.form) return void (heed() || press("Enter")); if (!t.text && s().ask?.multi && choose()) return; submit(); },
    "chat:queueSubmit": () => submit({ later: true }), "chat:sendNow": () => { if (!input.value.trim() && !s().queue.length) return; submit({ now: true }); }, "chat:newline": () => put(insert(read(), "\n")),
    "chat:undo"() { const back = undo.undo(read()); if (back) put(back, true); }, "chat:externalEditor": () => edit(input.value),
    "chat:stash"() { if (input.value || helper.pictures.length) { touch("press"); stash = { ...read(), pictures: helper.pictures }; helper.pictures = []; put(caret("", 0)); glass.note("Put aside. Ctrl+S brings it back."); } else if (stash) { touch("back"); const { pictures, ...t } = stash; stash = null; helper.pictures = pictures; put(caret(t.text, t.at)); glass.note(""); } },
    "chat:imagePaste"() { if (!MAC) return false; /* elsewhere the browser pastes by itself */ clipboard(); },
    "chat:killAgents"() { if (![...s().minions].length) return tell("No subagents are running."); if (again("agents", CHORD_MS, "Press Ctrl+X Ctrl+K again to stop the subagents")) need("killAgents", {}); }, "task:background": () => need("background", {}),
    "history:previous": () => recall(-1), "history:next": () => recall(1), "history:search": search,
    "autocomplete:accept": () => press("Tab"), "autocomplete:dismiss": () => press("Escape"), "autocomplete:previous": () => press("ArrowUp"), "autocomplete:next": () => press("ArrowDown"),
    "confirm:yes"() { if (aged() < SEEN || (!over && !ready())) return; if (over?.field || (over && !(onDeny() && pointed.newer))) return take(); act("answer", { choice: onDeny() ? "deny" : "allow" }); /* what is lit is what Enter takes; between the pointer and the arrow keys, what came last */ }, "confirm:no": () => { if (over?.field) return over.comment(); drop(); stop(); }, "confirm:previous": () => (over ? !over.field && mark(-1) : unmarked(answers)), "confirm:next": () => (over ? !over.field && mark(1) : unmarked(answers)), "confirm:nextField": () => (over ? over.comment?.() : unmarked(answers)), "confirm:toggle": () => false, "confirm:cycleMode": mode,
    "historySearch:next": () => step(1), "historySearch:accept": take, "historySearch:execute"() { take(); submit(); }, "historySearch:cancel": close, "historySearch:cycleScope": () => over.scope(),
    "help:dismiss": close, "help:toggle"() { if (input.value || over?.field || s().ask || helper.form) return false; help(); },
    "modelPicker:decreaseEffort": () => effort(-1), "modelPicker:increaseEffort": () => effort(1), "modelPicker:thisSessionOnly": take,
    "select:next": () => pick(1), "select:previous": () => pick(-1), "select:pageUp": () => (over ? pick(-SHOWN) : false), "select:pageDown": () => (over ? pick(SHOWN) : false), "select:first": () => (over ? pick(-1e6) : false), "select:last": () => (over ? pick(1e6) : false),
    "select:accept"() { if (over) return take(); if (helper.open) return press("Enter"); return false; }, "select:cancel"() { if (over && !over.ask) return close(); if (helper.open) return press("Escape"); drop(); stop(); },
    "scroll:pageUp": scroll(8), "scroll:pageDown": scroll(-8), "scroll:halfPageUp": scroll(8), "scroll:halfPageDown": scroll(-8), "scroll:fullPageUp": scroll(16), "scroll:fullPageDown": scroll(-16), "scroll:lineUp": scroll(1), "scroll:lineDown": scroll(-1), "scroll:top": scroll(1e6), "scroll:bottom": scroll(-1e6),
    "selection:copy": () => (copied() || copy() ? undefined : false), "selection:extendLeft": () => (input.value ? ACTIONS["edit:charLeft"]({ shiftKey: true }) : tell(NO.cursor)), "selection:extendRight": () => (input.value ? ACTIONS["edit:charRight"]({ shiftKey: true }) : tell(NO.cursor)),
    "transcript:toggleShowAll": () => tell("Everything is open already."), "transcript:exit": close, "transcript:promptBefore": () => { touch("roll"); glass.leap(-1); }, "transcript:promptAfter": () => { touch("roll"); glass.leap(1); }, "transcript:editor"() { if (need("editor", { text: glass.plain(), page, view: true })) tell("The conversation is open in your editor."); },
    "voice:pushToTalk"() { if (input.value || over || s().ask) return false; tell(MISSING["voice:pushToTalk"]); },
    "edit:lineStart": go("lineStart"), "edit:lineEnd": go("lineEnd"), "edit:charLeft": go("charLeft"), "edit:wordLeft": go("wordLeft"), "edit:wordRight": go("wordRight"), "edit:charRight": (e) => { if (!input.value) return suggest(); return go("charRight")(e); },
    "edit:cutLineEnd": cut("toLineEnd"), "edit:cutLineStart": cut("toLineStart"), "edit:cutBlank": cut("toBlank"), "edit:cutWordLeft": cut("wordLeft"), "edit:cutWordRight": cut("wordRight"), "edit:paste": () => put(ring.paste(read())), "edit:pasteOlder"() { const t = ring.cycle(read()); if (t) put(t); },
    "edit:back"() { typedAt = now; if (!input.value) return press("Backspace"); put(erase(read(), -1)); },
    "edit:tab"() { const t = input.value; if (!t) return void suggest(); if (t[0] === "!") { const whole = lines().findLast((x) => x.text.startsWith(t) && x.text !== t); if (whole) put(caret(whole.text, whole.text.length)); } },
    /* used, also when it was not taken */ "skin:allow"() { act("answer", { choice: "allow" }); }, "skin:deny"() { act("answer", { choice: "deny" }); }, /* it only marks the rule, and Enter takes it */ "skin:always"() { const f = question(); if (f?.kind !== "gate" || !canAlways(f.of)) return false; if (answering()) { over.at = over.items.findIndex((x) => x.choice === "always"); over.picked = true; paint(); } else answers(1); }, "skin:look": () => { touch("switch"); return spare("look"); }, "skin:text": () => { if (!text) return false; touch("switch"); return text(); }, "skin:theme": () => (game.theme ? act("theme") : false), "skin:agents": () => (visit?.out && over?.name !== "agents" ? visit.out() : agents()),
  };
  const suggest = () => { if (!s().suggest || busy()) return false; put(caret(s().suggest, s().suggest.length)); };
  const pick = (by) => { if (over) return over.ask ? mark(by) : step(by); if (helper.open) return press(by > 0 ? "ArrowDown" : "ArrowUp"); return s().ask?.options.length ? unmarked(options) : false; };

  const run = (action, e) => {
    if (action.startsWith("command:")) { const name = action.slice(8), t = read(); input.value = `/${name}`; submit(); put(t, true); return true; }
    if (ACTIONS[action]) { if (NEEDS_AGENT.has(action) && !live()) { tell("This needs a real agent. The demo has none."); return true; } return ACTIONS[action](e) !== false; }
    tell(MISSING[action] ?? "This key does nothing here."); return true;
  };
  // Where the keys go, nearest first. With `letters` false, plain letters are typed and not looked up.
  const places = () => {
    if (over) return [...over.contexts.map((c) => [c, !over.field]), ["Global", true]];
    const empty = !input.value, out = [], on = question(); if (helper.open) out.push([helper.open === "servers" ? "Select" : "Autocomplete", false]); if (empty && on) out.push(...(on.kind === "gate" ? [["PermissionPrompt", true]] : []), ["Confirmation", true]); if (empty && front()?.kind === "ask") out.push(["Select", false]);
    if (s().tools.size && s().working) out.push(["Task", true]); return [...out, ["Chat", true], ["Scroll", true], ["DiffPanel", true], ["Pane", true], ["Global", true]];
  };

  let fresh = false, renewed = 0; const ERASES = (k) => k === "delete" || k === "backspace"; // fresh: a live list has something new
  /** What may answer a request, before anything else looks at the key. undefined: the key has nothing to do with that. */
  const heard = (e, plain) => {
    const f = front(), last = tail, SAY = /^[yan\d]$/i; tail = null; if (last && plain && !input.value && !over && now - last.at < QUICK && !(f && SAY.test(e.key))) { put(caret(last.text + e.key, last.text.length + 1)); typedAt = now; return true; }
    if (!f || (over && !answering())) return undefined; const bare = !e.ctrlKey && !e.altKey && !e.metaKey, enter = e.key === "Enter" && !e.shiftKey, yes = YESNO.has(f.kind), side = yes && bare && !e.shiftKey && !over && !input.value && /^Arrow(Left|Right)$/.test(e.key);
    // A key that is still held says nothing new, whether it was pressed before the request came or for the first of two presses.
    if (e.repeat && (enter || e.key === "Tab" || (blank() && (side || (plain && f.kind !== "form"))))) return true;
    if (over) { // a letter opened the list of answers, and more letters follow: it was the beginning of words
      const b = begun; begun = null; if (b && plain && !over.field && (now - b.at < QUICK || !SAY.test(e.key))) { close(); put(caret(b.text + e.key, b.text.length + 1)); typedAt = now; return true; } return undefined;
    }
    begun = null; if (side && e.key === "ArrowRight" && s().suggest && !busy()) { suggest(); return true; } // it is offered for that
    if (!(bare && blank() && (yes ? /^[yan123]$/i : f.kind === "ask" ? /^[1-9]$/ : /^$/).test(e.key))) return (side || (enter && !input.value)) && !ready() ? true : undefined;
    if (!ready()) { stray = !input.value || input.value.at(-1) === e.key ? input.value + e.key : ""; return false; } // it is written like any letter
    if (input.value) { stray = ""; put(caret("", 0), true); } if (yes && /^n$/i.test(e.key)) tail = { text: e.key, at: now }; if (yes && /^[a23]$/i.test(e.key)) begun = { text: e.key, at: now }; return undefined;
  };
  let spill = null; // a request took a search away in the middle of a word: the rest of that word must not answer it, so keys do nothing until a short pause
  const ROW = /^(Arrow(Up|Down|Left|Right)|Tab|Home|End|Page(Up|Down))$/, key = (e) => { const was = state(); let used = false; hand = true; try { return (used = onKey(e)); } finally { hand = false; if (used) touch(felt(e.key, was, state())); if (ROW.test(e.key) || (e.ctrlKey && /^[np]$/i.test(e.key))) arrowAt = now; } };
  const onKey = (e) => {
    if (e.isComposing || e.keyCode === 229 || /^(Shift|Control|Alt|Meta|CapsLock|Fn)$/.test(e.key) || (e.key === "Dead" && !e.altKey)) return false; const names = strokes(e); if (!names.length) { input.focus(); return false; }
    const plain = !e.ctrlKey && !e.altKey && !e.metaKey && e.key.length === 1;
    if (spill !== null) { if (now - spill < 0.8 && !e.ctrlKey && !e.altKey && !e.metaKey) { spill = now; return true; } spill = null; }
    const where = places().filter(([, letters]) => letters || !plain).map(([c]) => c); was = read();
    if (!/^(ctrl\+y|alt\+y|ctrl\+[kuw]|alt\+d|(alt|ctrl|cmd)\+backspace|alt\+delete)$/.test(names[0])) ring.rest();
    if (twice && !names.some((k) => /^(ctrl\+[cdxk]|escape)$/.test(k)) && !(over?.stop && names.some(ERASES))) { twice = null; fresh = true; glass.note(""); }
    if (pending) {
      const first = pending.key; pending = null; glass.note(""); if (names.includes("escape")) return true;
      for (const c of where) for (const k of names) { const action = bindings.get(c, `${first} ${k}`); if (action) { run(action, e); return true; } } tell(`${pretty(`${first} ${names[names.length - 1]}`)} is not a shortcut.`); return true;
    }
    { const used = heard(e, plain); if (used !== undefined) { if (!used) input.focus(); return used; } }
    if (names.some((k) => FIXED[k] === "skin:theme") && !where.some((c) => names.some((k) => bindings.get(c, k)))) return run("skin:theme", e); // whatever list is open
    if (names.some((k) => FIXED[k] === "skin:agents")) return over?.field && !over.sheet ? true : run("skin:agents", e); if (over?.stop && !input.value && names.some(ERASES)) { over.stop(over.items[over.at]); return true; }
    const chord = names.find((k) => where.some((c) => bindings.starts(c, k))); if (chord === "ctrl+x" && !MAC && was.from < was.to) return false; /* cut, elsewhere */ if (chord) { pending = { key: chord, at: now }; glass.note(`${pretty(chord)} and then?`); return true; }
    if (over?.sheet && ((names.includes("?") && !input.value) || names.some((k) => /^(shift\+)?tab$/.test(k)))) { if (names.includes("?")) close(); return true; }
    for (const c of where) for (const k of names) { const action = bindings.get(c, k); if (action && run(action, e)) return true; }
    if (over && !over.field) { // a list without a field keeps the letters
      const own = names.map((k) => over.own?.[k]).find(Boolean); if (own) return run(own, e); if (over.digits && /^[1-9]$/.test(e.key) && over.items[e.key - 1]) { over.at = e.key - 1; paint(); take(); return true; } if (over.items.length && over.contexts[0] === "Confirmation" && GATE[names[0]]) { run(GATE[names[0]], e); return true; }
      if (over.ask && s().ask?.multi && e.key === " ") { if (over.items[over.at]) choose(over.items[over.at].i); return true; } if (!over.ask) return plain || !!NAMED[e.key]; if (plain || !NAMED[e.key]) drop();
    }
    if (!input.value && !over && !helper.form) { if (names.includes("home") && /^(plan|ask)$/.test(front()?.kind ?? "")) { glass.bring("first"); view.focus(20); return true; } /* the first line of what waits; Ctrl+Home is the start of everything */ const g = names.map((k) => GATE[k]).find(Boolean); if (question() && g && run(g, e)) return true; if (question() && e.key === "1") return run("skin:allow", e); if (question() && /^[23]$/.test(e.key)) { answers(Number(e.key) - 1); return true; } if (front()?.kind === "ask" && /^[1-9]$/.test(e.key)) { touch("choose"); choose(Number(e.key) - 1); return true; } }
    for (const k of names) if (FIXED[k] && run(FIXED[k], e)) return true;
    input.focus(); return false;
  };

  const onFull = () => { if (document.fullscreenElement) navigator.keyboard?.lock?.(MAC ? ["Escape"] : ["Escape", "KeyN", "KeyT", "KeyW"]).catch(() => {}); }; // otherwise Esc leaves the full screen instead of interrupting
  document.addEventListener("fullscreenchange", onFull);
  return {
    key, /** Nothing stands in the prompt, or only a letter that came too early to be an answer. */ get blank() { return blank(); }, get ready() { return ready(); }, help, themes, agents, sessions, shells, unqueue(text) { if (s().queue.includes(text)) need("recall", { page, text }); }, menu: extras, get over() { return !!over; }, /** The list of models is open. */ get picking() { return !!over?.contexts?.includes("ModelPicker"); }, 
    typed() { const t = read(); if (t.text !== was.text) { undo.keep(was, now); typedAt = now; } was = t; at = null; show(); if (over?.typed) { over.typed(); return true; } return false; },
    bind(blocks) { bindings = createBindings(blocks); if (bindings.skipped.length) tell(`Some lines of keybindings.json were not understood: ${bindings.skipped.slice(0, 3).join(", ")}.`); },
    on(e) {
      if (over?.renew && (/^minion\.|^(gate|withdraw|interrupt|prompt)/.test(e.type) || e.by)) fresh = true; // the list follows with the next picture
      if (e.type === "reset") { past = []; drafts = []; at = null; if (over?.sheet) close(); else if (over) drop(); tasks(); }
      else if (e.type === "prompt" && e.text?.trim()) { past.push({ text: e.text }); at = null; }
      else if (e.type === "history") { const now = at; earlier = e.list.map((text) => ({ text })); if (now !== null) at = now + earlier.length; if (over?.scope) over.typed(); }
      else if (e.type === "keys") this.bind(e.bindings); else if (e.type === "tasks") { if (sheet) tasks(); } else if (e.type === "loadout") over?.fresh?.();
      else if (e.type === "notice" && e.waited && e.unsent && !e.replay) { past.push({ text: e.unsent }); if (!input.value && !helper.pictures.length) put(caret(e.unsent, e.unsent.length)); } // the session ended while these waited
      else if (e.type === "queue.back") { if (e.page === page) { const t = read(); if (e.images?.length) helper.pictures = [...e.images, ...helper.pictures]; for (const text of e.list) past.push({ text }); const all = [...e.list, ...(t.text ? [t.text] : [])].join("\n"); put(caret(all, all.length)); } }
      else if (e.type === "editor") { if (e.page === page) { if (e.text !== undefined) put(caret(e.text, e.text.length)); if (e.note) tell(e.note); } }
      else if (/^(gate\.ask|plan\.show|ask|form|link|gate\.answer|plan\.end|ask\.answer|form\.end|withdraw|interrupt)$/.test(e.type) && over && !e.replay && !(over.sheet && !ASKS.test(e.type))) { if (ASKS.test(e.type) && over.field) spill = now; close(); } /* the help and the list of themes give way only to what asks something */
      if (e.type === "text" || e.type === "tool.end") { const found = `${e.text ?? ""} ${e.out ?? ""}`.match(/https:\/\/claude\.ai\/[^\s"'<>)]*artifacts?\/[^\s"'<>).,]+/g); if (found) artifact = found[found.length - 1]; }
    },
    update(dt) {
      now += dt; if (pending && now - pending.at > CHORD_MS / 1000) { tell(`${pretty(pending.key)} was let go: the second key took too long.`); pending = null; glass.note(""); } if (twice && now - twice.at > twice.ms / 1000) { twice = null; fresh = true; glass.note(""); }
      if (over?.renew && (fresh || now - renewed > 1)) { fresh = false; renewed = now; over.renew(); }
      const t = read(); if (t.text === was.text && (t.at !== was.at || t.from !== was.from || t.to !== was.to)) { was = t; if (glass.prompt === t.text) show(); }
    },
    /** The subagent whose row is marked in the open list, by the arrow keys or the pointer; else null. */ get marked() { return over?.name === "agents" ? over.items[over.at]?.id ?? null : null; },
    /** What was put aside with Ctrl+S, for a theme that shows it: { text } or null. */ get stash() { return stash && { text: stash.text }; },
    /** A row of the open list was pressed, counted from the first one in sight: the same as the arrow keys and Enter. The answers to a request are pressed where they stand in the conversation, not here. */
    choice(row) { if (!over) return null; const i = (over.from ?? 0) + row; if (over.ask || over.field || over.contexts?.includes("Confirmation") || !over.items[i]) return false; over.at = i; take(); return true; },
    /** The pointer went onto an answer while the list has the keys: the list follows, so that Enter takes the one that is lit. A number is an option, a word an answer. */
    point(what) { if (!over || !(over.ask || over.contexts.includes("Confirmation")) || over.field) return false; const i = over.items.findIndex((x) => (typeof what === "number" ? x.i : x.choice) === what); if (i < 0) { close(); return false; } if (!over.picked && !ready()) return true; over.picked = true; if (i !== over.at) { over.at = i; paint(); } return true; },
    /** For a change of theme. An open list is closed; the one that answers a request is remembered, with the comment in it. */
    keep() {
      let list = null; if (over?.ask || over?.contexts.includes("Confirmation")) { list = { ask: !!over.ask, at: over.at, field: !!over.field, text: over.field ? input.value : over.kept ?? "" }; drop(); if (list.field) input.value = ""; } else if (over) close();
      return { list, was: read(), bindings, sheet, past, earlier, drafts, at, held, stash, artifact, asked, ring: ring.all, undo: undo.past, page, now };
    },
    restore(k) {
      ({ was, bindings, sheet, past, earlier, drafts, at, held, stash, artifact, asked, page, now } = k); ring = createRing(undefined, k.ring); undo = createUndo(undefined, k.undo); if (sheet) tasks();
      input.value = was.text; input.setSelectionRange(was.from, was.to, was.at === was.from && was.from < was.to ? "backward" : "forward"); show(); if (was.text) helper.refresh();
      const l = k.list; if (!l) return; if (l.ask) return void (s().ask && options(l.at < 0 ? null : l.at)); if (!question()) return; answers(l.at < 0 ? null : l.at); over.kept = l.text; if (l.field) over.comment();
    },
    /** Words that were typed while the scene was changing. */ type(text) { was = read(); put(insert(was, text)); },
    dispose() { guide?.dispose(); document.removeEventListener("fullscreenchange", onFull); },
  };
}
