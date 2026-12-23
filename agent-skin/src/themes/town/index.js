// Tiny Town. A model railway on a table at a sunny window: the agent is the main train, its words stand on the departure board of an old station, your prompt on the train order form.
// The town is the picture; every word on the screen is the agent's own: files, tools, context, session, allow, deny. This file directs.
//   places, seats  where everything is      stage   the picture (standin.js until it is there)      world  the agent's events, told to the town in plain words      houses  a file is a house
//   board  the conversation, one line a flap      letters  the tool call, single letters that turn      signs  all that the hand can do      forms  timetable, order form, platforms, menu      score  sounds
import * as THREE from "three";
import { createCursor } from "../../engine/cursor.js";
import { createDrag } from "../../engine/drag.js";
import { createPace } from "../../engine/film.js";
import { createDoor } from "../../engine/door.js";
import { createHarness, gateSays, under } from "../../engine/harness.js";
import { short, titled } from "../../engine/names.js";
import { createSound, loudness } from "../../engine/sound.js";
import { createVisit } from "../../engine/visit.js";
import { createDepth, WARN } from "../abyss/depth.js";
import { story } from "../abyss/score.js";
import { fitted } from "../../engine/fit.js";
import { createBoard } from "./board.js";
import { BLUE, frame, HAND, QUIET, YELLOW } from "./chalk.js";
import { createForm, createMenu, createPlatforms } from "./forms.js";
import { createCover, createInk, createPlain } from "./ink.js";
import { createLetters } from "./letters.js";
import { score } from "./score.js";
import { seats } from "./seats.js";
import { letter, plate, setting } from "./plates.js";
import { C, clamp, createPaper, damp, EDGE, enamel, FACE, inside } from "./sheets.js";
import { answers, createSigns } from "./signs.js";
import { createSpare } from "./spare.js";
import "./fonts.css";
import { createStage } from "./stage.js"; // see view.js; standin.js is the plain one for tests
import { createTasks, wholeOf } from "./tasks.js";
import { createView } from "./view.js";
import { createWorld } from "./world.js";
import { yesNo } from "../../engine/front.js";

const TEXT_KEY = "town: text", MORE = { normal: 0, small: 2 }, GUARD = 0.35, LEAST = 14, FINE = 12.2, SMALLER = 0.62; // more lines for small type; seconds in which nothing answers what has just appeared; smallest type, and smallest for a request that must be seen whole, also as a part of the usual type
const pct = (v) => `${Math.round(v * 100)}%`, kilo = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1000)}k`), ago = (at) => { const m = Math.round((Date.now() - at) / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const WORDS = { READ: "Read", GREP: "Grep", GLOB: "Glob", LS: "LS", EDIT: "Edit", MULTIEDIT: "MultiEdit", WRITE: "Write", BASH: "Bash", BASHOUTPUT: "BashOutput", WEBSEARCH: "WebSearch", WEBFETCH: "WebFetch", WEB: "Web", SKILL: "Skill", AGENT: "Agent", TASK: "Task", BACKGROUND: "Background", TOOLSEARCH: "ToolSearch", TODOWRITE: "TodoWrite", NOTEBOOKEDIT: "NotebookEdit", SHELL: "Shell", PATCH: "Patch" };
/** How long the line of "always" is, for the room it needs: src/engine/harness.js writes the line itself. */
export const ruleOf = (g) => { const rule = typeof g.always === "string" ? g.always : `allow every ${g.tool}`, same = `allow ${g.tool}(${g.detail})`; if (rule.startsWith(same) && same.length > 60) return `Always allow exactly this command${rule.slice(same.length)}`; return /^allow /.test(rule) ? `Always ${rule}` : `Always: ${rule}`; };
/** A question as the board says it: with its number, when there are more. */
const asking = (q) => (q.of > 1 ? `${q.number} of ${q.of}. ` : "") + q.question;
export const canAlways = (g) => !!g && !!(g.always || (!g.id && !("always" in g)));
let timer = 0;

export function mount({ root, game }) {
  root.innerHTML = `<div class="live" aria-live="polite"></div><textarea class="prompt" aria-label="Message to the agent" spellcheck="false" autocomplete="off"></textarea>`;
  const live = root.querySelector(".live"), input = root.querySelector("textarea"); live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"; input.style.cssText = "position:absolute;left:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;resize:none";
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); renderer.autoClear = false; renderer.localClippingEnabled = true; root.prepend(renderer.domElement); renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, sound = createSound(score), say = (type, more) => sound.event({ type, ...more });
  const both = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((n) => [n, (...x) => { a[n]?.(...x); b[n]?.(...x); }]));
  const stage = createStage({ renderer, still }), world = createWorld({ stage, say }), paper = createPaper(), words = createInk({ renderer }), row = createInk({ renderer }), slate = createInk({ renderer }), cover = createCover({ paper }), plain = createPlain({ paper, order: 2 }), spare = createSpare({ paper }), view = createView(), glass = createBoard({ ink: words, still }), letters = createLetters({ ink: row, still, say }), signs = createSigns({ paper, props: both(spare.props, stage.props ?? {}), roof: (id) => stage.roof?.(id) ?? null, say, still }), timetable = createTasks({ ink: slate, say }), form = createForm({ paper }), platforms = createPlatforms({ ink: words }), menu = createMenu({ paper }), strip = words.paper.sheet(9), ring = words.paper.sheet(9), foot = paper.sheet(9), count = paper.sheet(10), depth = createDepth();
  let W = 1, H = 1, L = seats(1600, 900), ready = false; stage.ready?.then(() => { ready = true; }, (error) => { console.error(error); ready = true; }); if (!stage.ready) ready = true;
  const resize = () => { W = Math.max(320, root.clientWidth); H = Math.max(240, root.clientHeight); const ratio = pace.ratio(W, H); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); stage.resize(W, H); for (const p of [paper, words.paper, row.paper, slate.paper]) p.resize(W, H, ratio); }, pace = createPace(() => resize()), onResize = () => { resize(); update(0); render(); }; addEventListener("resize", onResize);

  // ---- state of the screen
  let now = 0, started = null, drag = null, at = null, grabbed = null, hover = null, stale = 0, shown = 0, wait = 0, rest = 0, seenAt = -9, movedAt = -9, keyed = null, again = false, nudged = false, onForm = true, size = "normal", step = 1, rate = 0, calls = 0, passing = false, lay = {}, fits = { what: null, seen: [] }; // fits: how many flaps the open request needs, found once
  try { size = localStorage.getItem(TEXT_KEY) in MORE ? localStorage.getItem(TEXT_KEY) : "normal"; } catch { /* a private window forgets */ }
  const offHear = game.on((e) => { glass.hear(e); if (/^(gate\.ask|plan\.show|ask|link|form)$/.test(e.type)) { seenAt = now; keyed = null; again = false; menu.toggle(false); } });
  // A key or a click that was meant for something else must not answer what has just appeared: nothing answers in the first moment, and nothing that began before it.
  const tooSoon = (since) => !!harness.waiting && (now - seenAt < GUARD || since <= seenAt), fresh = () => { stale ||= 0.05; };
  // The list that the arrow keys walk through is not written where the picture shows it: the levers and the platforms light up instead.
  glass.menus = (items, i) => {
    keyed = null; const s = game.state; if (!items.length || !items.every((t) => /^\d+\. /.test(t))) return false; const n = parseInt(items[i], 10) - 1;
    if (s.gate) { keyed = { card: /, always/.test(items[i]) ? "always" : /^\d+\. No/.test(items[i]) ? "deny" : "allow" }; return true; } if (yesNo(s)) { keyed = { card: i ? "deny" : "allow" }; return true; }
    if (s.ask && lay.cards && s.ask.options[n]?.slice(0, 16) === items[i].replace(/^\d+\. /, "").replace(/…$/, "").slice(0, 16)) { keyed = { bar: n }; return true; } return false;
  };
  const spot = glass.spot; glass.spot = () => { const s = onForm && form.spot; return s ? { x: (s.x / W) * 2 - 1, y: 1 - ((s.top + s.high / 2) / H) * 2, high: (s.high / H) * 2 } : spot(); };
  const answered = (ok) => { keyed = null; again = false; signs.pull(ok ? "allow" : "deny"); drag?.settled("answer"); };
  const told = (name, more) => (e, s) => { world.on[name]?.(e, s); more?.(e, s); }, effects = {
    ...Object.fromEntries(Object.keys(world.on).map((n) => [n, told(n)])),
    reset: told("reset", () => { rest = 0; keyed = null; letters.hush(); timetable.forget(); }), choices(e, s) { signs.offer(s.choices, s.loadout); }, loadout(e, s) { signs.offer(s.choices, s.loadout); if (e.effort !== undefined) drag?.settled("effort"); },
    prompt: told("prompt", (e) => { if (!e.replay) form.tear(); }), queue() { form.tear(); }, "gate.answer": told("gate.answer", (e) => answered(e.choice !== "deny")), "plan.end": told("plan.end", (e) => answered(e.ok)), "form.end": told("form.end", (e) => answered(e.ok)), withdraw() { keyed = null; again = false; }, "plan.show"() { glass.bring("question"); }, ask() { glass.bring("question"); },
    "rest.start": told("rest.start", (e) => { if (!e.replay) rest = 0.001; }), "rest.end": told("rest.end", (e) => { rest = 0; if (!e.replay && e.ok !== false) glass.wipe("pack"); }), interrupt: told("interrupt", () => { rest = 0; keyed = null; }),
  };
  const toggleText = () => { size = size === "normal" ? "small" : "normal"; try { localStorage.setItem(TEXT_KEY, size); } catch { /* same */ } fresh(); }, nothing = () => {};
  const harness = createHarness({ game, input, glass, live, sound, effects, local: { "/menu": () => menu.toggle(), "/text": toggleText },
    offers: [
      { what: "Text size", how: "Normal or small", command: "/text", keys: "skin:text", says: "normal or small text" }, { what: "Menu", how: "The sign at the top right of the board, or a right click", command: "/menu", says: "everything else in one place" }, { what: "Effort", how: "Turn the black knob beside Stop, or click it", command: "/effort", keys: ["chat:increaseEffort", "chat:decreaseEffort"], run: () => harness.act("effort") },
      { what: "Fast mode", how: "The small switch beside the knob", command: "/fast", keys: "chat:fastMode", run: "chat:fastMode" }, { what: "Permission mode", how: "Click the key at the left of the prompt", keys: "chat:cycleMode", run: "chat:cycleMode" }, { what: "Model", how: "Click its name at the bottom right", command: "/model", keys: "chat:modelPicker", run: "chat:modelPicker" },
      { what: "Allow or deny", how: "Click the line under the request, or one of the two small levers", keys: "=Right, Left" }, { what: "Always allow", how: "The line with the exact rule, between Allow and Deny", keys: "=A" }, { what: "Compact", how: "Click Context on the ruler. The sign moves along as the context fills", command: "/compact", run: () => harness.act("rest") },
      { what: "Usage limits", how: "The clock: 5 hours. The water tower: 7 days. Click either sign", command: "/usage", run: () => harness.act("usage") }, { what: "Tasks", how: "The small slate at the right. A click writes the whole list on the board", keys: "app:toggleTodos", run: "app:toggleTodos" }, { what: "Sound", how: "On or off, also in the menu. /sound 40 is quieter", command: "/sound", run: () => harness.act("sound") },
      { what: "Tool calls", how: "The letter cards show the latest one. Click them to open it, or the list" }, { what: "Subagents", how: "Click a name sign over the ruler to read along. Esc goes back", command: "/subagents", keys: "skin:agents", says: "who works now, and on what" }, { what: "Changes in files", how: "Click the branch at the top of the board" }, { what: "Sessions", how: "Click the snow globes to open an earlier one", run: () => menu.toggle(true, "sessions") }, { what: "Copy the conversation", how: "In the menu" }, { what: "The tunnel on the left", how: "Leads to a random theme. Right click: choose one" },
    ],
    words: { reason: "beside", pick: "Press a number, or click an answer.", start: (name) => `New task: ${name}.` },
    view: { focus: nothing, hold: nothing, release: nothing, look: toggleText, text: toggleText } });
  signs.offer(game.state.choices, game.state.loadout); const offDepth = game.on((e, s) => { depth.on(e, s); fresh(); });

  // ---- a subagent's own conversation: see src/engine/visit.js
  const visit = createVisit({ game, glass, input, harness: () => harness }), offVisit = game.on((e) => { visit.hear(e); glass.hear(null); });
  const home = () => { if (!visit.back()) return false; say("swipe"); letters.hush(); glass.note(""); passing = false; fresh(); return true; }, stopOne = () => { const t = visit.story; if (!t || t.over) return false; game.act("stopAgent", { id: t.id }); glass.note(`Stopping ${t.name}`); return true; };
  const passOn = (add) => { if (harness.searching) return; /* that is looked up, not written */ if (visit.typed(add)) { harness.typed(); if (input.value) { passing = true; glass.note("This goes to Claude, who can pass it on"); } } if (passing && !input.value) { passing = false; glass.note(""); } };

  // ---- the menu
  const write = (text) => { input.value = text; input.setSelectionRange(text.length, text.length); glass.write(text); harness.typed(); input.focus(); }, press = (key, code, more = {}) => harness.key(new KeyboardEvent("keydown", { key, code, ...more })), typedAway = () => { if (!input.value) return true; glass.note("Send or clear what you are writing first"); return false; };
  const items = () => {
    const s = game.state, back = { label: "‹ Back", name: "menu.page", payload: { page: "" } };
    if (menu.page === "sessions") return [back, { label: "New session", name: "fresh" }, ...s.sessions.slice(0, 12).map((x) => ({ label: x.title || "Untitled", detail: x.current ? "open now" : x.at ? ago(x.at) : "", name: x.current ? null : "resume", payload: { id: x.id } }))];
    if (menu.page === "agents") return [back, ...(visit.id ? [{ label: "Claude", detail: "the main conversation", name: "home" }] : []), ...[...s.stories.values()].reverse().slice(0, 14).map((t) => ({ label: titled(t), detail: `${t.over ? (t.over.ok ? "finished" : "stopped") : "at work"}: ${t.task ?? ""}`, name: "visit", payload: { id: t.id } }))];
    const loose = s.mcp.filter((m) => m.status === "needs-auth" || m.status === "failed").length;
    const pr = s.session.pr, runs = s.spells.size;
    return [{ label: "Model", detail: short(s.loadout.modelId ?? s.loadout.model ?? ""), name: "models" }, { label: "Changes in files", name: "diff" }, { label: "Tasks", detail: s.tasks.length ? `${s.tasks.filter((t) => t.done).length} of ${s.tasks.length} done` : "none", name: "todo" }, { label: "Usage and limits", name: "usage" }, { label: "Compact the context", name: "rest" }, { label: "Undo the last changes", name: "rewind" },
      { label: "Sessions", detail: s.sessions.length ? `${s.sessions.length}` : "", name: "menu.page", payload: { page: "sessions" } }, { label: "Subagents", detail: s.stories.size ? `${s.minions.size} at work, ${s.stories.size} in all` : "none yet", name: s.stories.size ? "menu.page" : null, payload: { page: "agents" } }, { label: "Tool servers (MCP)", detail: loose ? `${loose} not connected` : s.mcp.length ? `${s.mcp.length}` : "none", name: s.mcp.length ? "servers" : null }, ...(runs ? [{ label: "Background commands", detail: `${runs} running`, name: "shells" }] : []), ...(pr?.url ? [{ label: `Pull request #${pr.number}`, detail: pr.state ?? "", name: "follow", payload: { url: pr.url } }] : []), { label: "Everything in full", detail: "Ctrl+O", name: "whole" },
      { label: "Text size", detail: size, name: "size" }, { label: "Sound", detail: loudness.on ? `on, ${Math.round(loudness.level * 100)}%` : "off", name: "sound" }, { label: "Copy the conversation", name: "copy" }, { label: "Help and shortcuts", detail: "?", name: "help" }, { label: "Change the theme", name: "themes" }, { label: "Random theme", name: "theme" }, ...(s.working || s.resting ? [{ label: "Stop", detail: "Esc", name: "interrupt" }] : [])];
  };
  /** The whole list of the small slate, on the board. Another click writes it anew, at the end. */
  const todo = () => { menu.toggle(false); glass.drop("todo"); glass.add("say", wholeOf(game.state), "todo"); glass.front.typed = 1e9; glass.bring("reply"); };
  const own = { todo,
    menu() { say("swipe"); menu.toggle(); }, "menu.stay": nothing, "menu.page"({ page }) { menu.page = page; }, crew() { menu.toggle(true, "agents"); }, sessions() { say("swipe"); menu.toggle(true, "sessions"); }, visit({ id }) { menu.toggle(false); if (visit.id === id) return home(); if (visit.go(id)) { say("swipe"); letters.hush(); passing = false; glass.note(""); } }, home() { menu.toggle(false); home(); }, stopOne() { stopOne(); },
    models() { menu.toggle(false); if (game.state.choices?.models?.length) press("p", "KeyP", { altKey: true }); else harness.act("model"); }, servers() { menu.toggle(false); if (typedAway()) { write("/mcp"); press("Enter", "Enter"); } }, help() { menu.toggle(false); harness.act("help"); }, whole() { menu.toggle(false); press("o", "KeyO", { ctrlKey: true }); }, size: toggleText, down() { glass.scroll(-1e9); },
    copy() { menu.toggle(false); navigator.clipboard?.writeText(glass.plain()).then(() => harness.say("dim", "The whole conversation is copied as text."), () => harness.say("warn", "The browser did not allow copying.")); }, interrupt() { menu.toggle(false); game.act("interrupt"); },
  };

  // ---- the pointer
  const pick = (e) => {
    const x = e.clientX, y = e.clientY, s = game.state, m = menu.pick(x, y); if (m) return m; const i = platforms.pick(x, y); if (i >= 0) return i === s.ask?.options.length ? { name: harness.chosen.size ? "pick" : null, payload: { send: true }, over: "send", hint: "", cursor: harness.chosen.size ? undefined : "off" } : { name: "pick", payload: { index: i }, over: `bar ${i}`, hint: "" };
    if (strip.hit(x, y) && visit.id && !harness.waiting) return { name: "home", over: "strip", hint: "" }; if (foot.hit(x, y)) return { name: "down", over: "foot", hint: "" };
    const t = signs.pick(x, y, s, { visiting: visit.id && !visit.story?.over ? visit.id : null, name: visit.name }); if (t) return t;
    if (letters.hit(x, y) || (calls > 0.5 && count.hit(x, y))) { const c = glass.latest; if (!c || c.old) return null; const one = c.calls.length === 1; return { name: "unfold", open: c.open, payload: { id: c.calls[0].id, cell: !one }, over: "letters", hint: c.open ? "Close the list" : one ? "Open this call" : `Show all ${c.calls.length} calls`, at: L.tool }; }
    if (inside(L.board, x, y)) { const c = glass.pick(x, y); return c?.line && c.name === "answer" ? { ...c, over: c.payload.choice } : c; /* the lever of that answer lights up too */ } const line = timetable.pick(x, y); if (line) return line; if (form.sheet.hit(x, y)) return { name: "pad", over: "form", hint: "", cursor: "point" }; const h = stage.pick?.(x, y); return h ? { name: null, over: `house ${h.path}`, cursor: "look", hint: h.path, at: h.box } : null;
  };
  const use = (c) => { if (!c?.name || c.name === "pad") return; if (own[c.name]) { say("click"); return own[c.name](c.payload ?? {}); } if (menu.open) menu.toggle(false); harness.act(c.name, c.payload); again = !!game.state.gate?.careful && c.payload?.choice === "allow"; };
  const sameAs = (c) => (c ? `${c.name} ${c.over} ${JSON.stringify(c.payload ?? "")}` : ""), pressed = { at: -1 }, cursor = createCursor(root), door = createDoor((name) => harness.act(name)); // the tunnel on the left leads to another theme
  const see = () => {
    stale = 0; if (drag.held) { hover = null; return cursor.show(grabbed, true); } const c = started !== null && at ? pick(at) : null; if (c) c.since = sameAs(c) === sameAs(hover) ? hover.since : now; if (c?.over === "always") c.lying = movedAt <= seenAt; /* it came up under a pointer that lay there: nobody chose it */ hover = c; const card = harness.waiting && /^(deny|allow|always)$/.test(c?.over ?? "") ? c.over : undefined, bar = /^bar (\d+)$/.exec(c?.over ?? "")?.[1];
    if (nudged && harness.waiting && (card || bar)) harness.point(bar !== undefined ? +bar : card); nudged = false; cursor.show(started !== null ? c : { name: "begin" }); // one is lit at a time, and it is the one that Enter takes: a pointer that lies still changes nothing
  };
  const other = (e) => e.button === 2 || (e.ctrlKey && /Mac/.test(navigator.platform)); let sideways = false; const onOther = (e) => { if (e.type === "pointerdown") sideways = other(e); if (!sideways) return; if (e.type === "click") sideways = false; e.stopImmediatePropagation(); };
  const onMenu = (e) => { if (e.shiftKey) return; e.preventDefault(); if (started === null) return; own.menu(); fresh(); input.focus(); }, onDown = (e) => { pressed.at = now; }, onMove = (e) => { nudged = true; movedAt = now; at = { clientX: e.clientX, clientY: e.clientY }; see(); }, onLeave = () => { at = null; see(); };
  const onClick = (e, on) => { if (started === null) return begin(); if (!tooSoon(pressed.at)) use(on === undefined ? pick(e) : on); input.focus(); fresh(); }, onWheel = (e) => { if (!menu.open) glass.scroll(-e.deltaY / (e.deltaMode ? 1.3 : 40)); fresh(); }, onInput = () => { harness.typed(); passOn(true); }, onWord = () => passOn(true);
  // ---- the keys: all of Claude's own, from src/engine/keys.js. Here is only what belongs to the menu, to a visit and to the first moment of a request
  const down = new Map(), onKey = (e) => {
    if (e.isComposing || e.keyCode === 229) return; if (started === null) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); begin(); } return; }
    if (!/^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) {
      if (menu.open) { menu.toggle(false); if (e.key === "Escape") { e.preventDefault(); return; } } const bare = !e.ctrlKey && !e.metaKey && !e.altKey;
      if (visit.id && !harness.waiting && !harness.listed && !e.repeat && !e.altKey && !e.metaKey && !e.shiftKey) { // these two keys stop the main one, who is not on the board now
        if (e.key === "Escape" && !e.ctrlKey) { e.preventDefault(); return void home(); } if (e.ctrlKey && e.key.toLowerCase() === "c" && input.selectionStart === input.selectionEnd && (stopOne() || game.state.working || game.state.resting)) { e.preventDefault(); if (visit.story?.over) glass.note("It is done. To stop Claude, go back first (Esc)"); return; }
      }
      if (!e.repeat) down.set(e.code, now); if (e.key !== "Escape" && bare && (e.key === "Enter" || !input.value && (e.key.length > 1 || e.key === " ")) && /* letters are written, see src/engine/keys.js */ tooSoon(e.repeat ? down.get(e.code) ?? now : now)) { e.preventDefault(); return; }
    }
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !e.repeat && !input.value && !harness.listed && harness.ready && harness.decide === "gate" && hover?.over === "always" && !hover.lying) { e.preventDefault(); fresh(); return use(hover); } // the rule is lit, so Enter takes it. Deny, Allow and nothing lit: src/engine/keys.js
    fresh(); if (harness.key(e)) e.preventDefault(); passOn(false);
  };
  for (const n of ["pointerdown", "pointerup", "click"]) root.addEventListener(n, onOther, true); const pairs = [[root, "contextmenu", onMenu], [root, "pointerdown", onDown, true], [window, "keydown", onKey], [input, "input", onInput], [input, "compositionend", onWord], [root, "pointermove", onMove], [root, "pointerleave", onLeave], [root, "wheel", onWheel, { passive: true }]]; for (const [o, n, f, x] of pairs) o.addEventListener(n, f, x);
  // A lever that is pulled down answers, but only the request that was there when the hand took it.
  drag = createDrag({ root, pick: (e) => (grabbed = started !== null ? pick(e) : null), tap: (e, on) => { onClick(e, on); stale = 0.01; }, act: (name, payload) => { if (name !== "answer") { say("set"); return harness.act(name, payload); } drag.settled("answer"); if (payload.value && harness.waiting && !tooSoon(pressed.at) && signs.holds(payload.value, at?.clientX)) use({ name, over: payload.value, payload: { choice: payload.value } }); }, notch: (name, index) => say(name === "answer" ? "click" : "notch", { index }), move: (h) => { signs.hold(h); if (!drag.held) { stale = 0.01; return; } cursor.show(grabbed, true); }, scroll: (y) => glass.scroll(y / 26) });
  const begin = () => { if (started !== null) return; started = 0; sound.start(story(game)); glass.clear(); glass.note(""); if (!window.skin?.paused) document.documentElement.requestFullscreen?.().catch(() => {}); clearTimeout(timer); timer = setTimeout(() => game.act("fight"), 900); input.focus(); };

  // ---- the first flap when the words are not the main conversation, or when somebody else asks; and the sign under the board for newer text
  const drawStrip = (R, pitch, s) => {
    const asker = s.gate?.by && (titled(s.stories.get(s.gate.by)) || s.minions.get(s.gate.by)?.name), f = !asker && visit.id ? visit.facts : null; if (!asker && !f) { strip.show(false); return false; } const lit = hover?.over === "strip", left = asker ? `${asker} asks` : visit.name || f.name, mid = asker ? "a subagent needs your answer" : [f.model, f.tools && `${f.tools} tool ${f.tools === 1 ? "call" : "calls"}`, f.state].filter(Boolean).join("  ·  "), right = asker ? "" : `‹ Back to Claude (Esc)${visit.news ? `, ${visit.news} new` : ""}`;
    strip.at([R[0], R[1], R[2], R[1] + pitch]).draw(`${left}|${mid}|${right}|${lit}`, (g, w, h) => { const px = h * 0.56, y = h / 2 + px * 0.35; g.font = `800 ${px}px ${HAND}`; const back = right ? g.measureText(right).width + px : 0; g.fillStyle = lit ? YELLOW : BLUE; if (right) g.fillText(right, w - back, y); g.fillStyle = YELLOW; const name = fitted(g, left, w * 0.45), x = px + g.measureText(`${name}  `).width; g.fillText(name, px * 0.8, y); g.font = `600 ${px * 0.94}px ${HAND}`; g.fillStyle = QUIET; if (w - back - x > px * 3) g.fillText(fitted(g, mid, w - back - x - px), x, y); }).alpha = shown; return true;
  };
  const drawFoot = () => { if (glass.scrolled <= 0) return void foot.show(false); const [a, b, c, d] = L.low, px = Math.max(12, (d - b) * 0.97), h = px * 1.5, text = harness.waiting ? "More below: scroll, or click" : "Newer text below: click, or Ctrl+End", g = foot.g; g.font = `700 ${px}px ${FACE}`; const w = g.measureText(text).width + px * 2, x = (a + c) / 2; foot.at([x - w / 2, b, x + w / 2, b + h]).draw(`${text}${hover?.over === "foot"}`, (g, W, H) => { g.fillStyle = hover?.over === "foot" ? "#ffe39a" : C.amber; g.beginPath(); g.roundRect(0, 0, W, H, 4); g.fill(); g.font = `700 ${px}px ${FACE}`; g.fillStyle = "#241a02"; g.fillText(text, px, H / 2 + px * 0.35); }).alpha = shown; };
  // The answer under the request that Enter takes, when the pointer or the arrow keys stand on it: the same frame of chalk as round an answer to a question.
  const drawLit = (R, pitch) => { const on = signs.hot && harness.waiting ? glass.span(signs.hot) : null; if (!on) { ring.show(false); return null; } ring.at([R[0], R[1] + on[0] * pitch, R[2], R[1] + on[1] * pitch]).draw(`${pitch}`, (g, w, h) => { const firm = Math.max(2.6, pitch * 0.0825); frame(g, firm, firm * 0.6 + 0.5, w - firm * 2.2, h - firm * 1.2 - 1, firm, YELLOW, "lit"); }).alpha = shown; return on; };
  // The last tool call, as the row of letters says it.
  const saying = (s) => {
    const c = glass.latest, e = c && !c.old ? c.calls.findLast((x) => x.state === "ask") ?? (c.shut ? null : c.calls.findLast((x) => x.state === "run")) ?? c.calls.at(-1) : null; if (!e) return null; const secs = e.state === "run" && e.t >= 2 ? `${Math.floor(e.t)} s` : "";
    const [note, tone] = { run: [[e.line, secs].filter(Boolean).join(", "), "run"], ok: [e.note, "ok"], bad: [e.note && !/\bfail/i.test(e.note) ? `failed: ${e.note}` : e.note || "failed", "bad"], ask: ["", "ask"], off: [e.word ?? "stopped", "off"] }[e.state] ?? ["", "note"]; return { id: e.id, name: Object.hasOwn(WORDS, e.name) ? WORDS[e.name] : e.name, detail: e.detail, note: note ?? "", ...(e.state === "run" && { line: e.line ?? "", time: secs }), tone, live: true, tick: e.state === "run" };
  };
  const drawCount = (dt) => { const c = glass.latest, n = c && !c.old ? c.calls.length : 0; calls = still ? +(n > 1) : clamp(calls + (n > 1 ? dt : -dt) / 0.15); if (n < 2) { if (calls > 0) count.alpha = shown * calls; else count.show(false); return; } const [a, b, x, d] = L.low, px = Math.max(12, (d - b) * 0.97), text = `${n} tool calls`, g = count.g, lit = hover?.over === "letters"; setting(g, px); const w = g.measureText(text).width + px * 2.2, h = px * 1.45; count.edge = EDGE; count.at([x - w - EDGE, b - EDGE, x + EDGE, b + h + EDGE]).draw(`${text}|${c.open}|${lit}`, (g, W, H) => { const w = W - 2 * EDGE, h = H - 2 * EDGE, m = EDGE + w - px * 1.1, y = H / 2, k = c.open ? -1 : 1; plate(g, "calls", EDGE, EDGE, w, h, { glow: +lit, unit: L.unit }); letter(g, W, H, [{ t: text, x: EDGE + px * 0.6, y: y + px * 0.34, px }, { px, draw: (g) => { g.beginPath(); g.moveTo(m, y - k * px * 0.16); g.lineTo(m + px * 0.56, y - k * px * 0.16); g.lineTo(m + px * 0.28, y + k * px * 0.24); g.fill(); } }]); }).alpha = shown * calls; };
  const statusOf = (s) => {
    const loose = s.mcp.filter((m) => m.status === "failed").length; if (s.connection === "lost") return { ways: ["Connection lost, trying again", "Connection lost"], bad: true }; if (s.connection === "ended") return { ways: ["The session has ended"], bad: true }; if (s.retry) return { ways: [`The API does not answer, try ${s.retry.attempt}${s.retry.of ? ` of ${s.retry.of}` : ""}`, "The API does not answer"], bad: true };
    const word = s.resting ? "Compacting" : harness.waiting ? "Waiting for you" : s.thinking ? "Thinking" : s.working ? "Working" : "Ready", speed = rate && !harness.waiting ? `${rate} tokens/s` : "", mcp = loose ? `${loose} tool server${loose > 1 ? "s" : ""} not connected` : ""; return { ways: [[word, speed, mcp].filter(Boolean).join("  ·  "), [word, mcp || speed].filter(Boolean).join("  ·  "), word], bad: false, lamp: harness.waiting ? "#d98a12" : word === "Ready" ? null : "#2f8b57" };
  };

  const veiled = () => { const v = document.getElementById("loading"); return !!v && !v.classList.contains("leave"); };
  const update = (dt) => {
    now += dt; step += dt; const s = game.state, on = started !== null, waiting = !!harness.waiting, busy = s.working || s.spells.size || s.minions.size; if (on) started += dt; harness.update(dt); drag.update(dt); depth.update(dt); visit.update(); if (waiting) stale ||= 0.2; /* the answers take a press only after the first moment */ if (stale && (stale -= dt) <= 0) see(); if (step > 0.25) { step = 0; rate = Math.round(s.rate / 5) * 5; }
    shown = still ? (on && ready ? 1 : 0) : clamp(shown + (on && ready ? dt / 0.5 : -dt / 0.3)); wait = damp(wait, waiting ? 1 : 0, still ? 99 : 6, dt); if (rest) rest += dt; world.update(dt, s, { waiting }); const order = world.order; L = seats(W, H, Math.min(6, order.length)); signs.lay(L); timetable.lay(L);
    // ---- the board. Its flaps are as many as places.js says, more in a small window, with small type, and when a request would not be whole otherwise
    const B = L.board, tall = B[3] - B[1], only = yesNo(s), ask = !only && !s.form ? s.ask : null, most = Math.max(4, Math.floor(tall / (LEAST * 1.42))), finest = Math.max(4, Math.floor(tall / (Math.max(FINE, L.letter * SMALLER) * 1.42))), usual = Math.min(L.count + MORE[size], most); let n = usual, cards = [];
    const head = !!((s.gate?.by && (s.stories.get(s.gate.by) || s.minions.get(s.gate.by))) || (visit.id && !s.gate?.by)) ? 1 : 0, rectAt = (k) => (head ? [B[0], B[1] + tall / k, B[2], B[3]] : B);
    if (ask?.options.length) cards = ask.options.map((name, i) => ({ name, detail: ask.details?.[i], title: `${i + 1}`, kind: "answer" })).concat(ask.multi ? [{ kind: "send", title: "", ready: harness.chosen.size > 0, name: harness.chosen.size ? `Send: ${[...harness.chosen].sort((a, b) => a - b).map((i) => ask.options[i]).join(", ")}` : "Send: nothing chosen yet" }] : []);
    const seen = [B[0], B[1], B[2], B[3], usual, head]; let low = 0, whole = false; /* all of the request fits, so the conversation can stay above it */ if (fits.what && fits.what === (ask ?? s.gate) && fits.seen.every((v, i) => v === seen[i])) { n = fits.n; whole = fits.whole; if (!fits.cards) cards = []; low = platforms.lay(cards.length ? cards : null, rectAt(n), n - head); }
    else if (cards.length || s.gate) { for (n = usual; ; n++) {
      const R = rectAt(n), k = n - head; low = cards.length ? platforms.lay(cards, R, k) : 0; const room = k - low; if (ask) { if (glass.lines(asking(ask), R, k) <= room) { whole = true; break; } } else { const g = s.gate, { title, note } = gateSays(g, true), body = Math.min(40, glass.lines(g.detail, R, k, true)) + Math.min(under(g), 6 + (g.flags?.length ?? 0)) + (g.more ? 1 : 0), answer = 2 + (canAlways(g) ? glass.lines(`${ruleOf(g)} (A)`, R, k) : 0); /* and one empty line over the question; the request itself has none */ if (glass.lines(title, R, k) + (note ? glass.lines(note, R, k) : 0) + body + answer + 1 <= room) { whole = true; break; } }
      if (n >= finest) { if (ask && low > k - 3) { cards = []; low = platforms.lay(null); n = usual; } break; }
    } fits = { what: ask ?? s.gate, seen, n, cards: cards.length, whole, total: whole && cards.length ? glass.view.total : 0 }; } else { platforms.lay(null); fits = { what: null, seen }; if (only) whole = glass.lines(s.plan?.text ?? s.link?.text ?? "", rectAt(n), n - head) + 6 <= n - head; }
    const R = rectAt(n), pitch = tall / n; drawStrip(B, pitch, s); // The answers follow their question at once. They keep to the foot of the board when the prompt or a list needs the lines too, and when the question is longer: then it scrolls
    const k = n - head, room = Math.max(1, k - low), close = ask && cards.length ? Math.min(room, Math.max(glass.lines(asking(ask), R, k), fits.total ?? 0)) : 0, top = close && onForm && !glass.listing ? close : room, part = [R[0], R[1], R[2], R[1] + (close ? top : room) * pitch]; platforms.place(top); lay = { R, n, low, top, cards: cards.length, pitch }; glass.lay(part, close ? top : room, L.prose, cards.length > 0); glass.only = only ? (whole ? "context" : "all") : ask ? (cards.length ? (whole ? "asking" : "question") : "all") : "";
    // ---- the prompt: on the form, or on the board when it is longer than three lines
    const text = glass.prompt; onForm = form.fits(text); glass.away = onForm; glass.fold = onForm ? form.cols : undefined;
    const names = answers(s), idle = !on ? "Press Enter to start" : s.gate ? `Enter: ${s.gate.careful ? "allow or deny" : signs.hot === "deny" ? "deny" : signs.hot === "always" ? "always allow" : "allow"}. What you write goes along with Deny` : s.plan ? "Approve the plan, or write what to change" : yesNo(s) === "link" ? "Open the page, or not?" : yesNo(s) ? "Accept or decline?" : s.form ? "Type your answer" : ask ? (ask.options.length ? (ask.multi ? "Choose answers, then Enter, or type your own" : "Choose an answer, or type your own") : "Type your answer") : visit.id ? `Message Claude, to pass on to ${visit.name}` : busy ? "Message Claude: it is read at the next step" : harness.idle("Message Claude"), hint = (glass.hint === "thinking" ? "" : glass.hint) || glass.advice; // the sign on the frame says it already
    glass.update(dt, { idle, shown }); if (/^(question|asking)$/.test(glass.only)) fits.total = glass.view.total; letters.at(L.tool, L.cells); letters.show(saying(s)); letters.update(dt, { shown }); form.update(dt, { text: onForm ? text : "", caret: onForm ? glass.caret : [0, 0], compose: glass.composed, hint: onForm ? hint || idle : "The prompt is on the board", foot: names || ask || s.form ? "" : busy ? "Enter sends it. Claude reads it at the next step." : "Enter sends it. Shift+Enter: a new line.", note: hint, on: on && document.hasFocus(), rect: L.pad, shown: Math.max(shown, on ? 0 : 1), still });
    const hot = hover?.over === "send" && hover.name ? lay.cards - 1 : keyed?.bar ?? null, chosen = ask ? harness.chosen : null; platforms.update(dt, { hot, chosen, multi: !!ask?.multi, still, shown }); timetable.update(s, { over: hover?.over, shown }); drawFoot(); drawCount(dt); const lit = drawLit(R, pitch);
    // ---- the picture, and the signs on it
    const share = rest ? 1 - Math.exp(-rest / 14) : null, used = depth.known ? depth.used : null; signs.update(dt, s, { used, rest: share, over: menu.open ? null : hover, keyed: keyed?.card, again, shown, order, visiting: visit.id, only: !!visit.id && !visit.story?.over, now, warn: WARN, status: statusOf(s) });
    const session = s.session, facts = menu.open && !menu.page ? [[session.folder?.split("/").pop(), session.worktree || session.branch, session.cost !== undefined && `$${session.cost.toFixed(2)}`, short(s.loadout.modelId ?? s.loadout.model ?? "")].filter(Boolean).join("  ·  "), [used !== null && `Context ${pct(used)} used`, s.tokens && s.window && `${kilo(s.tokens)} of ${kilo(s.window)} tokens`, s.known.mana && `5 h: ${pct(s.mana)} left`, s.known.week && `7 d: ${pct(s.week)} left`].filter(Boolean).join("  ·  ")].filter(Boolean) : []; menu.update(L, { title: { sessions: "Sessions", agents: "Subagents" }[menu.page] ?? "Menu", facts, items: menu.open ? items() : [], over: hover?.over ?? null, shown });
    // ---- what the stage has to know, all of it: view.js
    const turns = glass.turns, since = glass.since, all = glass.whole, of = (list, i, rest) => (i < head ? (all ? list[0] : rest) : list[i - head] ?? (all ? list.at(-1) : rest));
    view.frame++; view.shown = on && !veiled() ? shown : 0; view.waiting = wait; view.rest = share; view.working = !!busy;
    view.board = { rect: words.aim(B), count: n, map: words.map, old: words.old, turns: Array.from({ length: n }, (_, i) => of(turns, i, 1)), since: Array.from({ length: n }, (_, i) => of(since, i, 99)), whole: all, slide: glass.slide, wiped: glass.wiped, bands: [...(head ? [{ from: 0, to: 1, kind: "head", lit: hover?.over === "strip", chosen: false }] : []), ...platforms.bands(head, hot, chosen), ...(lit ? [{ from: head + lit[0], to: head + lit[1], kind: "answer", lit: true, chosen: false }] : [])] };
    view.row = { ...letters.view, lit: hover?.over === "letters" }; view.tasks = { rect: L.tasks, count: L.taskLines.length, map: slate.map, bands: timetable.bands }; door.update(dt); door.place(on && ready && !menu.open ? L.door : null); view.door.rect = L.door; view.door.heat = door.heat; stage.update(dt, view); sound.update?.({ sim: s.thinking ? 0.5 : clamp(s.rate / 170), calm: 1 });
  };
  let compiled = false; const render = () => { if (!compiled) { compiled = true; renderer.compile(paper.scene, paper.camera); } words.take(); row.take(); slate.take(); renderer.clear(); stage.render(); const alone = ready && view.drawn !== view.frame; plain.show(alone ? view : null); spare.show(L, ready ? view : null); cover.show(!ready || (!alone && view.made.tasks !== view.frame) ? view.tasks : null); // when the picture fails, the words are there all the same
    renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(paper.scene, paper.camera); };
  resize(); glass.write(""); update(0); update(0.02);
  return {
    parts: { renderer, drag, depth }, update, render, begin, pace, sound, glass, letters, timetable, form, platforms, signs, menu, visit, stage, world, harness, view, plain, spare, door, inside: [paper.scene, paper.camera], camera: paper.camera, get places() { return L; }, get lay() { return lay; }, get hover() { return hover; }, get keyed() { return keyed; }, get shown() { return shown; },
    dispose() { clearTimeout(timer); door.dispose(); plain.dispose(); words.dispose(); row.dispose(); slate.dispose(); cover.dispose(); offHear(); offDepth(); offVisit(); for (const n of ["pointerdown", "pointerup", "click"]) root.removeEventListener(n, onOther, true); for (const [o, n, f, x] of pairs) o.removeEventListener(n, f, x === true); removeEventListener("resize", onResize); drag.dispose(); harness.dispose(); sound.dispose(); world.dispose(); stage.dispose(); paper.dispose(); renderer.dispose(); root.replaceChildren(); },
  };
}
