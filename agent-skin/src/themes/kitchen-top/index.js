// The Kitchen, seen from above. The agent is an octopus who cooks: three arms reach in with a knife, a spoon and the lid of a jar. Its words are printed on the baking paper in the middle, your prompt on the order pad under it.
// The kitchen is the picture; every word on the screen is the agent's own: files, tools, context, session, allow, deny. This file directs.
//   places  where everything is (written by art/kitchen-top)      stage  the picture, and the words printed into it      arms  the painted arms, bent softly      work   what the kitchen does with the agent's events
//   words   the paper, the pad, the answers      controls  plates, hints, menu      score  sounds
import * as THREE from "three";
import { createCursor } from "../../engine/cursor.js";
import { createDoor } from "../../engine/door.js";
import { createDrag } from "../../engine/drag.js";
import { createPace } from "../../engine/film.js";
import { createHarness, under } from "../../engine/harness.js";
import { fitted } from "../../engine/fit.js";
import { short, titled } from "../../engine/names.js";
import { createSound, loudness } from "../../engine/sound.js";
import { createDepth, WARN } from "../abyss/depth.js";
import { story } from "../abyss/score.js";
import { canAlways, createControls } from "./controls.js";
import "./card.css";
import "./fonts.css";
import { loadLetters } from "./letters.js";
import { createMenu } from "./menu.js";
import { score } from "./score.js";
import { createStage } from "./stage.js";
import { createVisit } from "../../engine/visit.js";
import { createWork, stationOf } from "./work.js";
import { agentOf, clamp, createBoard, createOptions, createPad, createPaper, CRIMSON, damp, FACE, FADED, fit, INKED, inside, LEAF, wholeOf, WASH } from "./words.js";
import { TEXT } from "../../engine/fonts.js";
import { yesNo } from "../../engine/front.js";

const TEXT_KEY = "kitchen: text", SIZES = { normal: 91, small: 106 }, GUARD = 0.35; // letters in a line; seconds in which nothing answers what has just appeared
const pct = (v) => `${Math.round(v * 100)}%`, kilo = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1000)}k`), ago = (at) => { const m = Math.round((Date.now() - at) / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const WORDS = { READ: "Read", GREP: "Grep", GLOB: "Glob", LS: "LS", EDIT: "Edit", MULTIEDIT: "MultiEdit", WRITE: "Write", BASH: "Bash", BASHOUTPUT: "BashOutput", WEBSEARCH: "WebSearch", WEBFETCH: "WebFetch", WEB: "Web", SKILL: "Skill", AGENT: "Agent", TASK: "Task", BACKGROUND: "Background", TOOLSEARCH: "ToolSearch", TODOWRITE: "TodoWrite", NOTEBOOKEDIT: "NotebookEdit", SHELL: "Shell", PATCH: "Patch" }, named = (n = "") => (Object.hasOwn(WORDS, n) ? WORDS[n] : `${n}`);
let timer = 0;

export function mount({ root, game }) {
  root.innerHTML = `<div class="live" aria-live="polite"></div><textarea class="prompt" aria-label="Message to the agent" spellcheck="false" autocomplete="off"></textarea>`;
  const live = root.querySelector(".live"), input = root.querySelector("textarea"); live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"; input.style.cssText = "position:absolute;left:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;resize:none";
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; /* the picture is painted in the colours of the screen */ root.prepend(renderer.domElement); renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, sound = createSound(score), say = (type, more) => sound.event({ type, ...more });
  const ink = createPaper(), glass_ = createPaper(), stage = createStage({ renderer, still, ink }), work = createWork({ stage, say, still }), glass = createBoard({ paper: ink }), pad = createPad({ paper: ink, above: glass_ }), options = createOptions({ paper: ink }), controls = createControls({ ink, glass: glass_, say, still }), menu = createMenu({ paper: glass_, still }), strip = ink.sheet(8), foot = ink.sheet(8), slip = ink.sheet(8), lit = ink.sheet(5), depth = createDepth(); // glass_: over the picture
  let W = 1, H = 1, L = null, ready = false;
  const resize = () => { W = Math.max(320, root.clientWidth); H = Math.max(240, root.clientHeight); const ratio = pace.ratio(W, H); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); for (const p of [ink, glass_]) p.resize(W, H, ratio); stage.resize(W, H); L = stage.layout; }, pace = createPace(() => resize()), onResize = () => { resize(); update(0); render(); }; addEventListener("resize", onResize);

  // ---- state of the screen
  let now = 0, started = null, drag = null, at = null, grabbed = null, hover = null, stale = 0, shown = 0, rest = 0, seenAt = -9, movedAt = -9, keyed = null, again = false, nudged = false, stood = null, onPad = true, size = "normal", step = 1, rate = 0, passing = false;
  try { size = SIZES[localStorage.getItem(TEXT_KEY)] ? localStorage.getItem(TEXT_KEY) : "normal"; } catch { /* a private window forgets */ }
  const offHear = game.on((e) => { glass.hear(e); if (/^(gate\.ask|plan\.show|ask|link|form)$/.test(e.type)) { seenAt = now; keyed = null; again = false; menu.toggle(false); glass.scroll(-1e6); /* it stands under the last lines, also when somebody read further up */ } });
  // A key or a click that was meant for something else must not answer what has just appeared: nothing answers in the first moment, and nothing that began before it.
  const tooSoon = (since) => !!harness.waiting && (now - seenAt < GUARD || since <= seenAt), fresh = () => { stale ||= 0.05; };
  // The list that the arrow keys walk through is not written where the picture shows it: the line itself and the small bells light up instead.
  const markRow = glass.menus = (items, i) => {
    keyed = null; const s = game.state; if (!items.length || !items.every((t) => /^\d+\. /.test(t))) return false; if (i < 0) return !!(yesNo(s) || s.ask) && markRow(items, 0) && ((keyed = null), true); /* nothing is chosen yet */ const n = parseInt(items[i], 10) - 1;
    if (s.gate) { keyed = { card: /, always/.test(items[i]) ? "always" : /^\d+\. No/.test(items[i]) ? "deny" : "allow" }; return true; } if (yesNo(s)) { keyed = { card: i ? "deny" : "allow" }; return true; }
    if (s.ask && options.high && s.ask.options[n]?.slice(0, 16) === items[i].replace(/^\d+\. /, "").replace(/…$/, "").slice(0, 16)) { keyed = { bar: n }; return true; } return false;
  };
  const spot = glass.spot; glass.spot = () => { const s = onPad && pad.spot; return s ? { x: (s.x / W) * 2 - 1, y: 1 - ((s.top + s.high / 2) / H) * 2, high: (s.high / H) * 2 } : spot(); };
  const answered = (ok) => { keyed = null; again = false; if (ok) controls.ding(); else controls.clang(); };
  const trace = (e) => { const at = e.by || e.kind === "skill" || e.kind === "agent" ? "" : stationOf(e); if (at === "board" || at === "jar") stage.traces.leave(at); else if (at === "herb") stage.traces.leave("leaf"); };
  const effects = {
    reset() { work.clear(); stage.traces.clear(); rest = 0; keyed = null; told = null; round.time = round.calls = 0; }, choices(e, s) { controls.offer(s.choices, s.loadout); }, loadout(e, s) { controls.offer(s.choices, s.loadout); for (const n of ["mode", "effort"]) if (e[n] !== undefined) drag?.settled(n); if (e.haste !== undefined && !e.replay) say("clamp"); },
    prompt(e) { stage.traces.leave("leaf"); if (!e.replay) { pad.tear(); work.pass.next(); } round.time = round.calls = 0; }, queue() { pad.tear(); }, 
    "turn.end"(e) { if (!e.replay) work.guest.turn(); }, tool(e) { work.start(e); round.calls++; trace(e); }, scry(e) { work.start(e); trace(e); }, "tool.end"(e) { work.done(e, !e.stopped); }, "tool.error"(e) { work.done(e, false); }, denied(e) { work.done(e, false); }, diff(e) { if (!e.id && !e.replay) { const id = `edit ${now}`; work.start({ ...e, id, kind: "edit" }); work.done({ ...e, id }, true); } else work.done(e, true); },
    "minion.start"(e) { if (!e.replay) work.join(e); }, "minion.end"(e) { work.part(e); },
    "gate.answer"(e) { answered(e.choice !== "deny"); }, "plan.end"(e) { answered(e.ok); }, "form.end"(e) { answered(e.ok); }, withdraw() { keyed = null; again = false; }, "plan.show"() { glass.bring("question"); }, ask() { glass.bring("question"); },
    "rest.start"(e) { if (!e.replay) rest = 0.001; }, "rest.end"(e) { rest = 0; stage.traces.wipe(); work.rested({ soon: !!e.replay, ok: e.ok !== false }); },
    "quest.end"(e, s) { if (e.ok && !e.replay && !s.goal) work.finish(round); }, ship(e) { if (e.replay) return; if (e.kind === "commit") work.pass.seal(); else if (/^(push|pr|merge)$/.test(e.kind)) work.pass.send(); }, interrupt(e, s) { rest = 0; keyed = null; work.halt(); },
  };
  const toggleText = () => { size = size === "normal" ? "small" : "normal"; try { localStorage.setItem(TEXT_KEY, size); } catch { /* same */ } fresh(); }, nothing = () => {};
  const harness = createHarness({ game, input, glass, live, sound, effects, local: { "/menu": () => menu.toggle(), "/text": toggleText },
    offers: [
      { what: "Text size", how: "Normal or small", command: "/text", keys: "skin:text", says: "normal or small text" }, { what: "Menu", how: "At the foot of the paper, or a right click", command: "/menu", says: "everything else in one place" }, { what: "Effort", how: "Turn the knob beside the hob, or click it", command: "/effort", keys: ["chat:increaseEffort", "chat:decreaseEffort"], run: () => harness.act("effort") },
      { what: "Permission mode", how: "Click the folded cloth", keys: "chat:cycleMode", run: "chat:cycleMode" }, { what: "Model", how: "Click the hat", command: "/model", keys: "chat:modelPicker", run: "chat:modelPicker" }, { what: "Fast mode", how: "The switch beside the knob", command: "/fast", keys: "chat:fastMode", run: "chat:fastMode" }, { what: "Stop", how: "The red tap of the hob. Its lamp is on while something runs", keys: "=Esc" },
      { what: "Allow or deny", how: "Click the line under the request, or one of the two small bells", keys: "=Right, Left" }, { what: "Always allow", how: "The line with the exact rule, between Allow and Deny", keys: "=A" }, { what: "Compact", how: "Click the green pot. It fills with the context", command: "/compact", run: () => harness.act("rest") }, { what: "Usage limits", how: "The timer: 5 hours. The spice tin: 7 days. Click either", command: "/usage", run: () => harness.act("usage") },
      { what: "Tasks", how: "The bowls. One is filled for each part that is done. A click writes the list on the paper", keys: "app:toggleTodos", run: "app:toggleTodos" }, { what: "Subagents", how: "The small pans. A click opens a conversation, Esc goes back. More than two: a list" }, { what: "Background commands", how: "The covered pot, with their number. A click lists them" }, { what: "Beside the bells", how: "A bowl: a longer piece of work is done. A tin: a commit. The thermometer: a skill is in use" }, { what: "Sessions", how: "The red book: open an earlier one, or start a new one", run: () => menu.toggle(true, "sessions") }, { what: "Changes in files", how: "Click the chopping board" },
      { what: "Messages that wait", how: "The slips under the edge of the pad. A click takes one back" }, { what: "Tool calls", how: "The slip under the text shows the latest one. A click opens it, or the list" }, { what: "Sound", how: "The jar with the lid: on or off. /sound 40 is quieter", command: "/sound", run: () => harness.act("sound"), says: "sound on or off, or how loud: 0 to 100" }, { what: "The lamp", how: "Leads to a random theme. Right click: choose one" },
    ],
    visit: { get id() { return visit.id; }, go(id) { if (!id) return home(); if (id === visit.id || !visit.go(id)) return false; say("swipe"); passing = false; glass.note(""); return true; } },
    words: { reason: "beside", pick: "Press a number, or click an answer.", start: (name) => `New task: ${name}.` },
    view: { focus: nothing, hold: nothing, release: nothing, look: toggleText, text: toggleText } });
  controls.offer(game.state.choices, game.state.loadout); const offDepth = game.on((e, s) => { depth.on(e, s); fresh(); });

  // ---- a subagent's own conversation: see src/engine/visit.js
  const visit = createVisit({ game, glass, input, harness: () => harness }), offVisit = game.on((e) => { visit.hear(e); glass.hear(null); });
  const home = () => { if (!visit.back()) return false; say("swipe"); glass.note(""); passing = false; fresh(); return true; }, stopOne = () => { const t = visit.story; if (!t || t.over) return false; game.act("stopAgent", { id: t.id }); glass.note(`Stopping ${t.name}`); return true; };
  const passOn = (add) => { if (harness.searching) return; /* that is looked up, not written */ if (visit.typed(add)) { harness.typed(); if (input.value) { passing = true; glass.note(`This goes to ${agentOf(game.state)}, who can pass it on`); } } if (passing && !input.value) { passing = false; glass.note(""); } };

  // ---- the menu
  const write = (text) => { input.value = text; input.setSelectionRange(text.length, text.length); glass.write(text); harness.typed(); input.focus(); }, press = (key, code, more = {}) => harness.key(new KeyboardEvent("keydown", { key, code, ...more })), typedAway = () => { if (!input.value) return true; glass.note("Send or clear what you are writing first"); return false; };
  const items = () => {
    const s = game.state, back = { label: "‹ Back", name: "menu.page", payload: { page: "" } };
    if (menu.page === "sessions") return [{ items: [back, { label: "New session", name: "fresh" }, ...s.sessions.slice(0, 18).map((x) => ({ label: x.title || "Untitled", long: true, detail: x.current ? "open now" : x.at ? ago(x.at) : "", name: x.current ? null : "resume", payload: { id: x.id } }))] }];
    if (menu.page === "models") return [{ items: [back, ...s.choices.models.map((m) => { const now = m.value === s.loadout.modelId || (!s.loadout.modelId && m.name === s.loadout.model); return { label: m.label ?? m.name, long: true, detail: now ? "in use" : "", name: now ? null : "model", payload: { value: m.value } }; })] }];
    const loose = s.mcp.filter((m) => m.status === "needs-auth" || m.status === "failed").length, models = s.choices?.models?.length;
    return [
      { name: "Conversation", items: [{ label: "Copy the conversation", name: "copy" }, { label: "Everything in full", detail: "Ctrl+O", name: "whole" }, { label: "Compact the context", detail: depth.known ? pct(depth.used) : "", name: "rest" }, { label: "Undo the last changes", name: "rewind" }, ...(s.working || s.resting ? [{ label: "Stop", detail: "Esc", name: "interrupt" }] : [])] },
      { name: "Session", items: [{ label: "Sessions", detail: s.sessions.length ? `${s.sessions.length}` : "", name: "menu.page", payload: { page: "sessions" } }, { label: "Tasks", detail: s.tasks.length ? `${s.tasks.filter((t) => t.done).length} of ${s.tasks.length} done` : "none", name: "todo" }, { label: "Subagents", detail: s.stories.size ? `${s.minions.size} at work, ${s.stories.size} in all` : "none yet", name: "agents" }, { label: "Background commands", detail: s.spells.size ? `${s.spells.size} running` : "none", name: "shells" }, { label: "Changes in files", name: "diff" }] },
      { name: "Settings", items: [{ label: "Model", detail: short(s.loadout.modelId ?? s.loadout.model ?? ""), name: models ? "menu.page" : "models", payload: { page: "models" } }, { label: "Tool servers (MCP)", detail: loose ? `${loose} not connected` : s.mcp.length ? `${s.mcp.length}` : "none", name: s.mcp.length ? "servers" : null }, { label: "Text size", detail: size, name: "size" }, { label: "Sound", detail: loudness.on ? `on, ${Math.round(loudness.level * 100)}%` : "off", name: "sound" }, { label: "Change the theme", name: "themes" }, { label: "Random theme", name: "theme" }] },
      { name: "Help and usage", items: [{ label: "Help and shortcuts", detail: "?", name: "help" }, { label: "Usage and limits", name: "usage" }] },
    ];
  };
  /** The whole list of the bowls, on the paper. Another click writes it anew, at the end. */
  const todo = () => { menu.toggle(false); glass.drop("todo"); glass.add("say", wholeOf(game.state), "todo"); glass.front.typed = 1e9; glass.bring("reply"); };
  const own = { todo,
    menu() { say("swipe"); menu.toggle(); }, "menu.stay": nothing, "menu.page"({ page }) { menu.page = page; }, agents() { menu.toggle(false); harness.act("agents"); }, sessions() { say("swipe"); menu.toggle(true, "sessions"); }, visit({ id }) { menu.toggle(false); if (visit.id === id) return home(); if (visit.go(id)) { say("swipe"); passing = false; glass.note(""); } }, home() { menu.toggle(false); home(); }, stopOne() { stopOne(); },
    models() { menu.toggle(false); if (game.state.choices?.models?.length) press("p", "KeyP", { altKey: true }); else harness.act("model"); }, servers() { menu.toggle(false); if (typedAway()) { write("/mcp"); press("Enter", "Enter"); } }, help() { menu.toggle(false); harness.act("help"); }, whole() { menu.toggle(false); press("o", "KeyO", { ctrlKey: true }); }, size: toggleText, down() { glass.scroll(-1e9); },
    copy() { menu.toggle(false); navigator.clipboard?.writeText(glass.plain()).then(() => harness.say("dim", "The whole conversation is copied as text."), () => harness.say("warn", "The browser did not allow copying.")); }, interrupt() { menu.toggle(false); game.act("interrupt"); },
  };

  // ---- the pointer
  let told = null, zones = []; // what can be clicked on the foot line: { from, to, name, over }
  const openOne = () => (visit.id && !visit.story?.over ? visit.name || visit.facts?.name || "it" : null);
  const pick = (e) => {
    const x = e.clientX, y = e.clientY, s = game.state, m = menu.pick(x, y); if (m) return m; const i = options.pick(x, y), ask = s.ask; if (i >= 0) return ask && i === ask.options.length ? { name: harness.chosen.size ? "pick" : null, payload: { send: true }, over: "send", hint: "", cursor: harness.chosen.size ? undefined : "off" } : { name: "pick", payload: { index: i }, over: `bar ${i}`, hint: "" };
    if (strip.hit(x, y) && visit.id && !harness.waiting) return { name: "home", over: "strip", hint: "" }; if (foot.hit(x, y)) { const z = zones.find((z) => x > z.from && x < z.to); if (z) return { name: z.name, over: z.over, hint: "", ...(z.name === "follow" && { payload: { url: s.session.pr?.url } }) }; }
    if (slip.hit(x, y)) { const c = glass.latest; if (!c || c.old) return null; const one = c.calls.length === 1; return { name: "unfold", open: c.open, payload: { id: c.calls[0].id, cell: !one }, over: "slip", hint: c.open ? "Close the list" : one ? "Open this call" : `Show all ${c.calls.length} calls`, at: slip.box }; }
    if (inside(lay.R, x, y)) { const c = glass.pick(x, y); return c?.line && c.name === "answer" ? { ...c, over: c.payload.choice } : c; } // the bell of that answer lights up too
    return controls.pick(x, y, s, { order: work.order, leaving: work.leaving, visiting: visit.id, live: openOne(), arms: work.arm }) ?? (pad.sheet.hit(x, y) ? { name: "pad", over: "pad", hint: "", cursor: "point" } : null);
  };
  const use = (c) => { if (!c?.name || c.name === "pad") return; if (own[c.name]) { say("click"); return own[c.name](c.payload ?? {}); } if (menu.open) menu.toggle(false); harness.act(c.name, c.payload); again = !!game.state.gate?.careful && c.payload?.choice === "allow"; };
  const sameAs = (c) => (c ? `${c.name} ${c.over} ${JSON.stringify(c.payload ?? "")}` : ""), pressed = { at: -1 }, cursor = createCursor(root);
  const see = () => {
    stale = 0; if (drag.held) { hover = null; return cursor.show(grabbed, true); } const c = started !== null && at ? pick(at) : null; if (c) c.since = sameAs(c) === sameAs(hover) ? hover.since : now; if (c?.over === "always") c.lying = movedAt <= seenAt; /* it came up under a pointer that lay there: nobody chose it */ hover = c; const card = harness.waiting && /^(deny|allow|always)$/.test(c?.over ?? "") ? c.over : undefined, bar = /^bar (\d+)$/.exec(c?.over ?? "")?.[1];
    if (nudged && harness.waiting && (card || bar)) harness.point(bar !== undefined ? +bar : card); nudged = false; cursor.show(started !== null ? c : { name: "begin" }); // one is lit at a time, and it is the one that Enter takes: a pointer that lies still changes nothing
  };
  const other = (e) => e.button === 2 || (e.ctrlKey && /Mac/.test(navigator.platform)); let sideways = false; const onOther = (e) => { if (e.type === "pointerdown") sideways = other(e); if (!sideways) return; if (e.type === "click") sideways = false; e.stopImmediatePropagation(); };
  const onMenu = (e) => { if (e.shiftKey) return; e.preventDefault(); if (started === null) return; own.menu(); fresh(); input.focus(); }, onDown = () => { pressed.at = now; }, onMove = (e) => { nudged = true; movedAt = now; at = { clientX: e.clientX, clientY: e.clientY }; see(); }, onLeave = () => { at = null; see(); };
  const onClick = (e, on) => { if (started === null) return begin(); if (!tooSoon(pressed.at)) use(on === undefined ? pick(e) : on); input.focus(); fresh(); }, onWheel = (e) => { if (!menu.open) glass.scroll(-e.deltaY / (e.deltaMode ? 1.3 : 40)); fresh(); }, onInput = () => { harness.typed(); passOn(true); }, onWord = () => passOn(true);
  // ---- the keys: all of Claude's own, from src/engine/keys.js. Here is only what belongs to the menu, to a visit and to the first moment of a request
  const down = new Map(), onKey = (e) => {
    if (e.isComposing || e.keyCode === 229) return; if (started === null) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); begin(); } return; }
    if (!/^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) {
      if (menu.open) { menu.toggle(false); if (e.key === "Escape") { e.preventDefault(); return; } } const bare = !e.ctrlKey && !e.metaKey && !e.altKey;
      if (visit.id && !harness.waiting && !harness.listed && !e.repeat && !e.altKey && !e.metaKey && !e.shiftKey) { // these two keys stop the main one, who is not on the board now
        if (e.key === "Escape" && !e.ctrlKey) { e.preventDefault(); return void home(); } if (e.ctrlKey && e.key.toLowerCase() === "c" && input.selectionStart === input.selectionEnd && (stopOne() || game.state.working || game.state.resting)) { e.preventDefault(); if (visit.story?.over) glass.note(`It is done. To stop ${agentOf(game.state)}, go back first (Esc)`); return; }
      }
      if (!e.repeat) down.set(e.code, now); if (e.key !== "Escape" && bare && (e.key === "Enter" || !input.value && (e.key.length > 1 || e.key === " ") && !/^(ArrowUp|ArrowDown|Tab)$/.test(e.key)) && /* letters, arrows and Tab: src/engine/keys.js knows when they are for the prompt */ tooSoon(e.repeat ? down.get(e.code) ?? now : now)) { e.preventDefault(); return; }
    }
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !e.repeat && !input.value && !harness.listed && harness.ready && harness.decide === "gate" && hover?.over === "always" && !hover.lying) { e.preventDefault(); fresh(); return use(hover); } // the rule is lit, so Enter takes it. Deny, Allow and nothing lit: src/engine/keys.js
    fresh(); if (harness.key(e)) e.preventDefault(); passOn(false);
  };
  for (const n of ["pointerdown", "pointerup", "click"]) root.addEventListener(n, onOther, true); const pairs = [[root, "contextmenu", onMenu], [root, "pointerdown", onDown, true], [window, "keydown", onKey], [input, "input", onInput], [input, "compositionend", onWord], [root, "pointermove", onMove], [root, "pointerleave", onLeave], [root, "wheel", onWheel, { passive: true }]]; for (const [o, n, f, x] of pairs) o.addEventListener(n, f, x);
  drag = createDrag({ root, pick: (e) => (grabbed = started !== null ? pick(e) : null), tap: (e, on) => { onClick(e, on); stale = 0.01; }, act: (name, payload) => { say("set"); harness.act(name, payload); }, notch: (name, index) => say("notch", { index }), move: (h) => { controls.hold(h); if (!drag.held) { stale = 0.01; return; } cursor.show(grabbed, true); }, scroll: (y) => glass.scroll(y / 26) });
  const begin = () => { if (started !== null) return; started = 0; sound.start(story(game)); glass.clear(); glass.note(""); clearTimeout(timer); timer = setTimeout(() => game.act("fight"), 900); input.focus(); };

  // ---- the line above the words, only when they are not the main conversation or somebody else asks; the slip with the tool call; the small line under them
  const drawStrip = (R, s) => {
    const asker = s.gate?.by && (titled(s.stories.get(s.gate.by)) || s.minions.get(s.gate.by)?.name), f = !asker && visit.id ? visit.facts : null; if (!asker && !f) { strip.show(false); return 0; } const px = Math.max(12.5, 36 * L.k), h = px * 1.9, on = hover?.over === "strip";
    const left = asker ? `${asker} asks` : visit.name || f.name, mid = asker ? "a subagent needs your answer" : [f.model, f.tools && `${f.tools} tool ${f.tools === 1 ? "call" : "calls"}`, f.state].filter(Boolean).join("  ·  "), right = asker ? "" : `‹ Back to ${agentOf(s)} (Esc)${visit.news ? `, ${visit.news} new` : ""}`;
    strip.at([R[0], R[1], R[2], R[1] + h]).draw(`${left}|${mid}|${right}|${on}`, (g, w, hh) => { const y = hh * 0.62; if (on) { g.fillStyle = WASH; g.beginPath(); g.roundRect(0, hh * 0.08, w, hh * 0.78, 5); g.fill(); } g.font = `800 ${px}px ${FACE}`; const back = right ? g.measureText(right).width + px * 0.6 : 0; g.fillStyle = CRIMSON; if (right) g.fillText(right, w - back, y); const name = fit(g, left, w * 0.45), x = px * 0.6 + g.measureText(`${name}  `).width; g.fillText(name, px * 0.6, y); g.font = `600 ${px * 0.94}px ${FACE}`; g.fillStyle = FADED; if (w - back - x > px * 3) g.fillText(fit(g, mid, w - back - x - px), x, y); g.fillRect(0, hh * 0.92, w, Math.max(1, px * 0.05)); }).alpha = shown; return h + 4;
  };
  // The last tool call. It stays on its slip until there is another one.
  const round = { time: 0, calls: 0 }, spell = (t) => (t < 60 ? `${Math.floor(t)} s` : t < 3600 ? `${Math.floor(t / 60)} min ${Math.floor(t % 60)} s` : `${Math.floor(t / 3600)} h ${Math.floor((t % 3600) / 60)} min`); // since the last prompt
  const drawSlip = () => {
    const c = glass.latest, box = L.rect(L.P.SLIP), e = c && !c.old ? c.calls.findLast((x) => x.state === "ask") ?? (c.shut ? null : c.calls.findLast((x) => x.state === "run")) ?? c.calls.at(-1) : null; if (e) told = { id: e.id, name: named(e.name), detail: `${e.detail ?? ""}`.replace(/\s+/g, " "), n: c.calls.length, state: e.state, note: { run: e.t >= 2 ? `${Math.floor(e.t)} s` : "", ok: e.note ?? "", bad: e.note && !/\bfail/i.test(e.note) ? `failed: ${e.note}` : e.note || "failed", ask: "waits for you", off: e.word ?? "stopped" }[e.state] ?? "", line: e.state === "run" ? e.line ?? "" : "", live: true }; else if (told) told = { ...told, live: false }; const same = !!e && glass.says(e.id);
    if (!told || !shown) return void slip.show(false); const t = same ? { round: `This round: ${spell(round.time)}`, n: round.calls } : told, on = hover?.over === "slip", px = Math.max(12, 40 * L.k), two = box[3] - box[1] > px * 2.5; slip.at(box).draw(JSON.stringify([t, on, px]), (g, w, h) => {
      const pad = px * 0.9, y = two ? h * 0.44 : h * 0.62, y2 = h * 0.80, small = Math.max(11, px * 0.72); if (on) { g.fillStyle = "rgba(255,217,138,.75)"; g.fillRect(px * 0.2, h * 0.06, w - px * 0.4, h * 0.84); } g.font = `800 ${px}px ${FACE}`; g.fillStyle = CRIMSON; if (t.round) { /* the row right above says which call it is and how it goes: here is only what it does not say */ g.font = `600 ${px * 0.86}px ${FACE}`; g.fillStyle = FADED; const many = t.n ? `${t.n} tool ${t.n === 1 ? "call" : "calls"}` : "", y = h * 0.60; g.fillText(t.round, pad, y); g.fillText(many, w - pad - g.measureText(many).width, y); return; } const name = fit(g, t.name, w * 0.3), x = pad + g.measureText(name).width + px * 0.6; g.fillText(name, pad, y);
      g.font = `600 ${px * 0.92}px ${FACE}`; const note = fit(g, t.note, w * 0.4), nw = note ? g.measureText(note).width : 0; g.fillStyle = { ok: LEAF, bad: CRIMSON, ask: CRIMSON }[t.state] ?? FADED; g.fillText(note, w - pad - nw, y); g.font = `500 ${px * 0.96}px ${TEXT}`; g.fillStyle = INKED; if (w - x - nw - pad * 2 > px * 2) g.fillText(fitted(g, t.detail, w - x - nw - pad * 2), x, y);
      if (!two) return; g.font = `600 ${small}px ${FACE}`; g.fillStyle = FADED; const many = t.n > 1 ? `${t.n} tool calls` : "", mw = many ? g.measureText(many).width : 0; if (many) g.fillText(many, w - pad - mw, y2); const under = t.line || { run: "at work", ok: "done", bad: "failed", ask: "needs your answer", off: "stopped" }[t.state] || ""; g.fillText(fit(g, under.replace(/\s+/g, " "), w - pad * 3 - mw), pad, y2);
    }).alpha = shown;
  };
  const drawFoot = (s) => {
    const box = L.rect(L.P.FOOT), px = Math.max(11.5, 29 * L.k), cut = s.connection === "lost" || s.connection === "ended", loose = s.mcp.filter((m) => m.status === "needs-auth" || m.status === "failed").length, back = glass.scrolled > 0, bad = cut || !!s.retry, over = hover?.over ?? "";
    const status = cut ? (s.connection === "lost" ? "Connection lost, trying again" : "The session has ended") : s.retry ? `The API does not answer, try ${s.retry.attempt}${s.retry.of ? ` of ${s.retry.of}` : ""}` : s.resting ? "Compacting" : harness.waiting ? "Waiting for you" : s.thinking ? "Thinking" : s.working ? "Working" : "", parts = [[status, bad ? CRIMSON : INKED], [[s.session.folder?.split("/").pop(), s.session.worktree || s.session.branch].filter(Boolean).join(" · ")], [s.session.pr && `PR #${s.session.pr.number} ${s.session.pr.state}`, undefined, s.session.pr?.url && "follow"], [s.session.cost !== undefined && `$${s.session.cost.toFixed(2)}`], [s.goal && `Goal${s.goal.checks ? `, checked ${s.goal.checks}×` : ""}`], [s.skills.length && `Skill: ${s.skills.at(-1)}`], [loose && `${loose} tool server${loose > 1 ? "s" : ""} not connected`, undefined, "servers"], [!harness.waiting && rate && `${rate} tokens/s`]].filter((p) => p[0]); // the last ones go first when there is no room
    const newer = back && harness.waiting ? "More below ↓" : ""; /* "Newer text" stands under the words themselves */ foot.at([box[0], box[3] - px * 1.7, box[2], box[3] + px * 0.2]).draw(`${JSON.stringify(parts)}|${newer}|${over}`, (g, w, hh) => {
      const y = hh * 0.66, x0 = foot.box[0]; g.font = `600 ${px}px ${FACE}`; zones = []; let end = w; const word = (text, name, key, color = INKED) => { const m = g.measureText(text).width, x = end - m; if (over === key) { g.fillStyle = WASH; g.beginPath(); g.roundRect(x - px * 0.4, y - px * 1.0, m + px * 0.8, px * 1.4, 4); g.fill(); } g.fillStyle = color; g.fillText(text, x, y); zones.push({ from: x0 + x - px * 0.5, to: x0 + end + px * 0.5, name, over: key }); end = x - px * 1.5; };
      word("Menu", "menu", "foot"); word("? for help", "help", "ask"); if (newer) { g.font = `800 ${px}px ${FACE}`; word(newer, "down", "newer", CRIMSON); g.font = `600 ${px}px ${FACE}`; } let x = 0; for (const [i, [t, color = FADED, name]] of parts.entries()) { const m = g.measureText(t).width; if (x + m > end - px && i) continue; if (name) { if (over === `foot ${name}`) { g.fillStyle = WASH; g.beginPath(); g.roundRect(x - px * 0.4, y - px * 1.0, m + px * 0.8, px * 1.4, 4); g.fill(); } zones.push({ from: x0 + x - px * 0.5, to: x0 + x + m + px * 0.5, name, over: `foot ${name}` }); } g.fillStyle = color; g.fillText(fit(g, t, Math.max(px * 4, end - x - px)), x, y); x += m + px * 1.3; }
    }).alpha = shown;
  };
  // The answer that Enter takes, when the pointer or the arrow keys stand on it: a stroke of a yellow marker under its line.
  const drawLit = () => { const on = controls.hot && harness.waiting ? glass.span(controls.hot) : null; if (!on || shown < 0.5) return void lit.show(false); lit.at([lay.R[0], on[0] - 1, lay.R[2], on[1] + 1]).draw("", (g, w, h) => { g.fillStyle = WASH; g.beginPath(); g.roundRect(0, 1, w, h - 2, 6); g.fill(); }).alpha = shown; };

  const door = createDoor((name) => harness.act(name)); // the way out: the lamp over the table
  let lay = { R: [0, 0, 1, 1] }; const update = (dt) => {
    now += dt; step += dt; const s = game.state, on = started !== null, waiting = !!harness.waiting, busy = s.working || s.spells.size || s.minions.size; if (on) started += dt; harness.update(dt); drag.update(dt); depth.update(dt); visit.update(); if (waiting) stale ||= 0.2; /* the answers take a press only after the first moment */ if (stale && (stale -= dt) <= 0) see(); if (step > 0.25) { step = 0; rate = Math.round(s.rate / 5) * 5; }
    shown = still ? (on && ready ? 1 : 0) : clamp(shown + (on && ready ? dt / 0.5 : -dt / 0.3)); if (rest) rest += dt; if (s.working) round.time += dt; L = stage.layout; controls.lay(L);
    // ---- the paper: what waits for an answer stands there whole, with its answers right under it; everything else is the conversation
    const B = L.rect(L.P.TEXT), side = 30 * L.k, only = yesNo(s), ask = !only && !s.form ? s.ask : null, base = 14, top = drawStrip(B, s); let R = [B[0] - side, B[1] + top, B[2] + side, B[3]], exact = 0, whole = false; const u = L.k * 2;
    glass.lay(R, SIZES[size], base); if (s.gate) { const g = s.gate, high = R[3] - R[1]; whole = false; for (let px = glass.size; px >= Math.max(12.2, 17 * u * 0.8); px -= 0.5) { exact = px; const lines = (t, mono) => glass.rows(t, mono ? px * 0.86 : px, mono), body = lines(g.detail, true) * 1.18 + under(g) + (g.more ? 1 : 0); if ((lines(g.title ?? "Allow") + lines(g.reason) + lines("x".repeat(60 + String(g.always ?? "").length)) + body + 7) * px * 1.42 + 30 < high && high / (px * 1.42) - 11 > body) { whole = true; break; } } }
    const question = ask?.options.length ? { ...ask, options: ask.multi ? [...ask.options, harness.chosen.size ? `Send: ${[...harness.chosen].sort((a, b) => a - b).map((i) => ask.options[i]).join(", ")}` : "Send: nothing chosen yet"] : ask.options, send: ask.multi ? ask.options.length : -1 } : null, cards = options.lay(question, R, glass.size); if (cards) R = [R[0], R[1], R[2], R[3] - cards - 10 * u]; glass.foot = onPad && !cards; glass.lay(R, SIZES[size], base, exact); if (question && cards) question.top = Math.min(R[3], glass.end) + 10 * u; glass.only = only ? (whole ? "" : "all") /* the last lines of the conversation stay above a request that has room for them */ : ask ? (cards ? ((glass.rows(ask.question, glass.size) + 3) * glass.size * 1.42 < R[3] - R[1] ? "asking" : "question") : "all") : ""; lay = { R: [B[0] - side, B[1] + top, B[2] + side, B[3]], exact, cards };
    // ---- the prompt: on the pad, or on the paper when it is longer than three lines
    const text = glass.prompt; onPad = pad.fits(text); glass.away = onPad; glass.fold = onPad ? pad.cols : undefined;
    const idle = !on ? "Press Enter to start" : s.gate ? "Allow or deny? What you write goes along with Deny" : s.plan ? "Approve the plan, or write what to change" : yesNo(s) === "link" ? "Open the page, or not?" : yesNo(s) ? "Accept or decline?" : s.form ? "Type your answer" : ask ? (ask.options.length ? (ask.multi ? "Choose answers, then Enter, or type your own" : "Choose an answer, or type your own") : "Type your answer") : visit.id ? `Message ${agentOf(s)}, to pass on to ${visit.name}` : busy ? `Message ${agentOf(s)}: it is read at the next step` : harness.idle(`Message ${agentOf(s)}`);
    const hint = (glass.hint === "thinking" ? "" : glass.hint) || glass.advice; // the foot of the paper says it already
    glass.update(dt, { idle, shown, still }); { const y = waiting && s.gate ? glass.span("allow")?.[0] ?? null : null; if (y !== null && stood !== null && Math.abs(y - stood) > 4) seenAt = now; stood = y; /* words that came above it moved the answers: a press counts again only after a moment */ } pad.update(dt, { text: onPad ? text : "", caret: onPad ? glass.caret : [0, 0], compose: glass.composed, hint: onPad ? hint || idle : "The whole prompt is on the paper", note: hint, on: on && document.hasFocus(), rect: L.rect(L.P.PADTEXT), shown: Math.max(shown, on ? 0 : 1), still }); options.update(dt, { on: !!cards, hot: hover?.over === "send" && hover.name ? question?.send ?? null : keyed?.bar ?? null, chosen: harness.chosen, still, shown }); drawSlip(); drawFoot(s);
    door.update(dt); { const [x, y] = L.P.LAMP; door.place(on && shown > 0.5 && !menu.open ? L.rect([Math.max(-L.x0 / L.k, x - 90), Math.max(-L.y0 / L.k, y - 70), x + 130, y + 133]) : null, "under"); }
    // ---- the picture, and the plates on it
    const share = rest ? 1 - Math.exp(-rest / 14) : null, used = depth.known ? depth.used : null, order = work.order; controls.update(dt, s, { used, rest: share, over: menu.open ? null : hover, keyed: keyed?.card, again, shown, leaving: work.leaving, visiting: visit.id, marked: harness?.marked, live: openOne(), order, now, warn: WARN }); drawLit();
    { const e = s.session, dot = (list) => list.filter(Boolean).join("  ·  "), first = menu.open && !menu.page; menu.update(dt, L, { title: { sessions: "Sessions", models: "Model" }[menu.page] ?? "Menu", sub: first ? dot([e.folder?.split("/").pop(), e.worktree || e.branch, e.cost !== undefined && `$${e.cost.toFixed(2)}`]) : "", foot: first ? dot([used !== null && `Context ${pct(used)} used`, s.tokens && s.window && `${kilo(s.tokens)} of ${kilo(s.window)} tokens`, s.known.mana && `5 h: ${pct(s.mana)} left`, s.known.week && `7 d: ${pct(s.week)} left`]) : "", groups: menu.open ? items() : [], over: hover?.over ?? null, shown }); }
    stage.update(dt, work.update(dt, s, { waiting, rest: share, used, glow: controls.glow, knob: controls.turn, dawn: started === null || started < 1.6 })); sound.update?.({ pan: s.tools.size ? 1 : 0, sim: s.thinking ? 0.7 : clamp(s.rate / 170), calm: 1 });
  };
  const render = () => { stage.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.render(glass_.scene, glass_.camera); };
  loadLetters(); resize(); stage.ready.then(() => { ready = true; }, (error) => { console.error(error); ready = true; }); glass.write(""); update(0); update(0.02);
  return {
    parts: { renderer, drag, depth }, update, render, begin, pace, sound, glass, pad, options, controls, menu, visit, stage, work, harness, canAlways, door, ink, inside: [glass_.scene, glass_.camera], camera: glass_.camera, get places() { return L; }, get lay() { return lay; }, get hover() { return hover; }, get keyed() { return keyed; }, get shown() { return shown; },
    dispose() { door.dispose(); clearTimeout(timer); offHear(); offDepth(); offVisit(); for (const n of ["pointerdown", "pointerup", "click"]) root.removeEventListener(n, onOther, true); for (const [o, n, f, x] of pairs) o.removeEventListener(n, f, x === true); removeEventListener("resize", onResize); drag.dispose(); harness.dispose(); sound.dispose(); stage.dispose(); menu.dispose(); ink.dispose(); glass_.dispose(); renderer.dispose(); root.replaceChildren(); },
  };
}
