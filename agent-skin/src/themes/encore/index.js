// Encore: a small rock club in the evening. A band plays far back in the haze; in front stands a big old television set on a flight case, and on its glass are the agent's words. This file directs.
// White light falls through a prism on the set and becomes one coloured beam for each subagent; a small set shows each of them. Everything one touches is a thing of the club, and every word is the agent's own: files, tools, context, session, allow, deny.
//   places  where everything is      stage  the photographs and the light      words  the glass, the notebook, tape      controls  what is written on the things, and what a click does      menu  the set list      score  sounds
import { agentName } from "../../engine/agent.js";
import * as THREE from "three";
import { createCursor } from "../../engine/cursor.js";
import { createDoor } from "../../engine/door.js";
import { createDrag } from "../../engine/drag.js";
import { createPace } from "../../engine/film.js";
import { yesNo } from "../../engine/front.js";
import { createHarness, under } from "../../engine/harness.js";
import { short, titled } from "../../engine/names.js";
import { createSound, loudness } from "../../engine/sound.js";
import { createVisit } from "../../engine/visit.js";
import { createDepth, WARN } from "../abyss/depth.js";
import { story } from "../abyss/score.js";
import { canAlways, createControls } from "./controls.js";
import "./fonts.css";
import { createMenu } from "./menu.js";
import { inside } from "./places.js";
import { score } from "./music.js";
import { createStage } from "./stage.js";
import { THINGS } from "./things/index.js";
import { ASK, BAD, clamp, createBoard, createOptions, createPad, createPaper, DIM, FACE, fit, giveTape, LIGHT, WASH, wholeOf } from "./words.js";

const TEXT_KEY = "encore: text", SIZES = { normal: 76, small: 102 }, GUARD = 0.35, STAY = 1.8; // letters in a line; seconds in which no press counts after the answers have moved; how long a set still shows a subagent that is done
const pct = (v) => `${Math.round(v * 100)}%`, kilo = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1000)}k`), one = (t) => `${t ?? ""}`.replace(/\s+/g, " ").trim(), ago = (at) => { const m = Math.round((Date.now() - at) / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const spell = (t) => (t < 60 ? `${Math.floor(t)} s` : t < 3600 ? `${Math.floor(t / 60)} min ${Math.floor(t % 60)} s` : `${Math.floor(t / 3600)} h ${Math.floor((t % 3600) / 60)} min`);
let timer = 0;

export function mount({ root, game }) {
  root.innerHTML = `<div class="live" aria-live="polite"></div><textarea class="prompt" aria-label="Message to the agent" spellcheck="false" autocomplete="off"></textarea>`;
  const live = root.querySelector(".live"), input = root.querySelector("textarea"); live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"; input.style.cssText = "position:absolute;left:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;resize:none";
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); renderer.autoClear = false; root.prepend(renderer.domElement); renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, sound = createSound(score), say = (type, more) => sound.event({ type, ...more });
  const ink = createPaper(), paper = createPaper(), stage = createStage({ renderer, still, ink, paper }), glass = createBoard({ paper: ink }), pad = createPad({ paper }), options = createOptions({ paper: ink }), controls = createControls({ paper, ink, still }), menu = createMenu({ paper, still }), strip = ink.sheet(8), foot = ink.sheet(8), lit = ink.sheet(5), depth = createDepth(); controls.use(stage); const things = Object.entries(THINGS).map(([name, make]) => ({ name, ...make({ ...stage.kit, game, sheet: controls.sheet, strip: controls.strip, glassSheet: () => ink.sheet(9) }) }));
  let W = 1, H = 1, L = null, ready = false;
  const resize = () => { W = Math.max(320, root.clientWidth); H = Math.max(240, root.clientHeight); const ratio = pace.ratio(W, H); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); for (const p of [ink, paper]) p.resize(W, H, ratio); stage.resize(W, H); L = stage.layout; }, pace = createPace(() => resize()), onResize = () => { resize(); update(0); render(); }; addEventListener("resize", onResize);

  // ---- state of the screen
  let now = 0, started = null, drag = null, at = null, grabbed = null, hover = null, stale = 0, shown = 0, rest = 0, seenAt = -9, shiftAt = -9, movedAt = -9, keyed = null, again = false, nudged = false, stood = null, onPad = true, size = "normal", step = 1, rate = 0, passing = false;
  try { size = SIZES[localStorage.getItem(TEXT_KEY)] ? localStorage.getItem(TEXT_KEY) : "normal"; } catch { /* a private window forgets */ }
  const offHear = game.on((e) => { glass.hear(e); if (/^(gate\.ask|plan\.show|ask|link|form)$/.test(e.type)) { seenAt = now; keyed = null; again = false; menu.toggle(false); glass.scroll(-1e6); /* it stands under the last lines, also when somebody read further up */ } });
  // A key or a click that was meant for something else must not answer what has just appeared: nothing answers in the first moment, and nothing that began before it.
  const moved = (since) => !!harness.waiting && (now - shiftAt < GUARD || since <= shiftAt), fresh = () => { stale ||= 0.05; };
  // The list that the arrow keys walk through is not written where the picture shows it: the line itself and the footswitches light up instead.
  glass.menus = (items, i) => {
    keyed = null; const s = game.state; if (!items.length || !items.every((t) => /^\d+\. /.test(t))) return false; const n = parseInt(items[i], 10) - 1;
    if (s.gate) { keyed = { card: /, always/.test(items[i]) ? "always" : /^\d+\. No/.test(items[i]) ? "deny" : "allow" }; return true; } if (yesNo(s)) { keyed = { card: i ? "deny" : "allow" }; return true; }
    if (s.ask && options.high && s.ask.options[n]?.slice(0, 16) === items[i].replace(/^\d+\. /, "").replace(/…$/, "").slice(0, 16)) { keyed = { bar: n }; return true; } return false;
  };
  const spot = glass.spot; glass.spot = () => { const s = onPad && pad.spot; return s ? { x: (s.x / W) * 2 - 1, y: 1 - ((s.top + s.high / 2) / H) * 2, high: (s.high / H) * 2 } : spot(); };
  // The subagents, each with a set of its own from the moment it starts. One that is done stays for a moment, so that one sees how it ended.
  const crew = new Map(); let number = 0; const join = (id, name) => { const m = crew.get(id); if (m) { m.over = undefined; return; } const used = new Set([...crew.values()].map((c) => c.cell)); let cell = 0; while (used.has(cell) && cell < 5) cell++; if (used.has(cell)) cell = number % 6; number++; crew.set(id, { id, cell, name: name ?? "Subagent" }); };
  const seen = () => { const s = game.state; return [...crew.values()].map((c) => { const m = s.minions.get(c.id), t = s.stories.get(c.id); return { ...c, name: titled(t) || m?.name || c.name, task: one(m?.task ?? t?.task), doing: one(m?.doing), call: !!s.gate && s.gate.by === c.id }; }).sort((a, b) => (crew.size > 6 ? b.call - a.call : 0)); };
  const born = new Map(); // when each background command began
  const answered = (ok) => { keyed = null; again = false; say("relay"); };
  const effects = {
    reset() { crew.clear(); born.clear(); rest = 0; keyed = null; round.time = round.calls = 0; }, choices(e, s) { controls.offer(s.choices, s.loadout); }, loadout(e, s) { controls.offer(s.choices, s.loadout); for (const n of ["mode", "effort"]) if (e[n] !== undefined) drag?.settled(n); if (e.haste !== undefined && !e.replay) say("clamp"); },
    prompt(e) { if (!e.replay) pad.tear(); round.time = round.calls = 0; }, queue() { pad.tear(); }, tool() { round.calls++; }, "spell.start"(e) { born.set(e.id, now); }, "spell.end"(e) { born.delete(e.id); },
    "minion.start"(e) { if (e.replay) return; join(e.id, e.name); say("beam", { on: true, index: crew.size - 1, pan: 0.5 }); }, "minion.end"(e) { const m = crew.get(e.id); if (m) { m.over = now; m.ok = e.ok !== false; } if (!e.replay) say("beam", { on: false, index: 0, pan: 0.5 }); }, "turn.end"(e) { if (!e.replay && e.reason !== "error" && e.reason !== "interrupted" && round.time > 20) say("quest.end", { ok: true }); /* the last chord, only after real work */ },
    "gate.answer"(e) { answered(e.choice !== "deny"); }, "plan.end"(e) { answered(e.ok); }, "form.end"(e) { answered(e.ok); }, withdraw() { keyed = null; again = false; }, "plan.show"() { glass.bring("question"); }, ask() { glass.bring("question"); },
    "rest.start"(e) { if (!e.replay) rest = 0.001; }, "rest.end"() { rest = 0; }, interrupt() { rest = 0; keyed = null; },
  };
  const toggleText = () => { size = size === "normal" ? "small" : "normal"; try { localStorage.setItem(TEXT_KEY, size); } catch { /* same */ } fresh(); }, nothing = () => {};
  const harness = createHarness({ game, input, glass, live, sound, effects, local: { "/menu": () => menu.toggle(), "/text": toggleText },
    offers: [
      { what: "Text size", how: "Normal or small", command: "/text", keys: "skin:text", says: "normal or small text" }, { what: "Menu", how: "The tape on the flight case, or a right click", command: "/menu", says: "everything else in one place" }, { what: "Effort", how: "Turn the knob of the amplifier, or click it", command: "/effort", keys: ["chat:increaseEffort", "chat:decreaseEffort"], run: () => harness.act("effort") },
      { what: "Permission mode", how: "Click the tape at the left of Menu", keys: "chat:cycleMode", run: "chat:cycleMode" }, { what: "Model", how: "Click the type plate of the transformer, beside the amplifier", command: "/model", keys: "chat:modelPicker", run: "chat:modelPicker" }, { what: "Fast mode", how: "The lamp shaped like a bolt, on the amplifier", command: "/fast", keys: "chat:fastMode", run: "chat:fastMode" }, { what: "Stop", how: "The red key of the tape machine. It is lit while something runs", keys: "=Esc" },
      { what: "Allow or deny", how: "Click the line under the request, or one of the two footswitches", keys: "=Right, Left" }, { what: "Always allow", how: "The line with the exact rule, between Allow and Deny", keys: "=A" }, { what: "Compact", how: "Click the bag on the flight case. Its zip runs shut", command: "/compact", run: () => harness.act("rest") }, { what: "Usage limits", how: "Click the needle, the red digits or the bank note", run: () => harness.act("usage") },
      { what: "Tasks", how: "The small set beside the amplifier. A click writes the list on the big one", keys: "app:toggleTodos", run: "app:toggleTodos" }, { what: "Subagents", how: "The small sets in the coloured beams. A click opens one, Esc goes back" }, { what: "Background commands", how: "The portable set on the amplifier. Its upper knob: the next one. Its lower knob: the output" }, { what: "Sessions", how: "The tape boxes on the big set. A click opens one", run: () => menu.toggle(true, "sessions") },
      { what: "Undo the last changes", how: "The key Rewind of the tape machine", command: "/rewind", run: () => harness.act("rewind") }, { what: "Sound", how: "The cassette recorder on the big set", command: "/sound", run: () => harness.act("sound") }, { what: "The door", how: "Leads to a random theme. Right click: choose one" },
    ],
    visit: { get id() { return visit.id; }, go(id) { if (!id) return home(); if (id === visit.id || !visit.go(id)) return false; say("clamp"); passing = false; glass.note(""); return true; } },
    words: { reason: "beside", pick: "Press a number, or click an answer.", start: (name) => `New task: ${name}.` },
    view: { focus: nothing, hold: nothing, release: nothing, look: toggleText, text: toggleText } });
  controls.offer(game.state.choices, game.state.loadout); const offDepth = game.on((e, s) => { depth.on(e, s); fresh(); });

  // ---- a subagent's own conversation: see src/engine/visit.js
  const visit = createVisit({ game, glass, input, harness: () => harness }), offVisit = game.on((e) => { visit.hear(e); glass.hear(null); });
  const home = () => { if (!visit.back()) return false; say("clamp"); glass.note(""); passing = false; fresh(); return true; }, stopOne = () => { const t = visit.story; if (!t || t.over) return false; game.act("stopAgent", { id: t.id }); glass.note(`Stopping ${t.name}`); return true; };
  const passOn = (add) => { if (harness.searching) return; /* that is looked up, not written */ if (visit.typed(add)) { harness.typed(); if (input.value) { passing = true; glass.note(`This goes to ${agentName(game.state)}, who can pass it on`); } } if (passing && !input.value) { passing = false; glass.note(""); } };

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
      { name: "Settings", items: [{ label: "Model", detail: short(s.loadout.modelId ?? s.loadout.model ?? ""), name: models ? "menu.page" : "models", payload: { page: "models" } }, { label: "Tool servers (MCP)", detail: loose ? `${loose} not connected` : s.mcp.length ? `${s.mcp.length}` : "none", name: s.mcp.length ? "servers" : null }, { label: "Text size", detail: size, name: "size" }, { label: "Sound", detail: loudness.on ? "on" : "off", name: "sound" }, { label: "Change the theme", name: "themes" }, { label: "Random theme", name: "theme" }] },
      { name: "Help and usage", items: [{ label: "Help and shortcuts", detail: "?", name: "help" }, { label: "Usage and limits", detail: s.known.mana ? `5 h: ${pct(s.mana)} left` : "", name: "usage" }] },
    ];
  };
  /** The whole list of tasks, on the big glass. Another click writes it anew, at the end. */
  const todo = () => { menu.toggle(false); glass.drop("todo"); glass.add("say", wholeOf(game.state), "todo"); glass.front.typed = 1e9; glass.bring("reply"); };
  const own = { todo, question() { glass.leap(-1); }, older() { glass.scroll(8); }, newer() { glass.scroll(-8); }, nextShell() { controls.next(game.state); say("set"); }, sound() { menu.toggle(false); harness.act("sound"); },
    menu() { say("swipe"); menu.toggle(); }, "menu.stay": nothing, "menu.page"({ page }) { menu.page = page; }, agents() { menu.toggle(false); harness.act("agents"); }, sessions() { say("swipe"); menu.toggle(true, "sessions"); }, visit({ id }) { menu.toggle(false); if (visit.id === id) return home(); if (visit.go(id)) { say("clamp"); passing = false; glass.note(""); } }, home() { menu.toggle(false); home(); }, stopOne() { stopOne(); },
    models() { menu.toggle(false); if (game.state.choices?.models?.length) press("p", "KeyP", { altKey: true }); else harness.act("model"); }, servers() { menu.toggle(false); if (typedAway()) { write("/mcp"); press("Enter", "Enter"); } }, help() { menu.toggle(false); harness.act("help"); }, whole() { menu.toggle(false); press("o", "KeyO", { ctrlKey: true }); }, size: toggleText, down() { glass.scroll(-1e9); },
    copy() { menu.toggle(false); navigator.clipboard?.writeText(glass.plain()).then(() => harness.say("dim", "The whole conversation is copied as text."), () => harness.say("warn", "The browser did not allow copying.")); }, interrupt() { menu.toggle(false); game.act("interrupt"); },
  };

  // ---- the pointer
  let zones = []; // what can be clicked on the last line of the glass: { from, to, name, over }
  const openOne = () => (visit.id && !visit.story?.over ? visit.name || visit.facts?.name || "it" : null);
  const pick = (e) => {
    const x = e.clientX, y = e.clientY, s = game.state, m = menu.pick(x, y); if (m) return m;
    if (inside(L.glass, x, y)) { const [gx, gy] = stage.through(x, y), i = options.pick(gx, gy), ask = s.ask; if (i >= 0) return ask && i === ask.options.length ? { name: harness.chosen.size ? "pick" : null, payload: { send: true }, over: "send", hint: "", cursor: harness.chosen.size ? undefined : "off" } : { name: "pick", payload: { index: i }, over: `bar ${i}`, hint: "" };
      const c0 = things.find((t) => t.name === "sticker")?.pick(gx, gy); if (c0) return c0; if (strip.hit(gx, gy) && !visit.id && hidden && !s.gate?.by) return { name: "question", over: "strip", hint: "" }; if (strip.hit(gx, gy) && visit.id && !harness.waiting) return { name: "home", over: "strip", hint: "" }; if (foot.hit(gx, gy)) { const z = zones.find((z) => gx > z.from && gx < z.to); if (z) return { name: z.name, over: z.over, hint: "" }; }
      if (inside(lay.R, gx, gy)) { const c = glass.pick(gx, gy); return c?.line && c.name === "answer" ? { ...c, over: c.payload.choice } : c; } return null; } // the footswitch of that answer lights up too
    for (const t of things) { const c = t.pick(x, y, s, { used: depth.known ? depth.used : null }); if (c) return c; } return controls.pick(x, y, s, { crew: seen_, visiting: visit.id, live: openOne(), sound: loudness.on }) ?? (inside(L.book, x, y) || inside(L.mic, x, y) ? { name: "pad", over: "pad", hint: "", cursor: "point" } : null);
  };
  const use = (c) => { if (!c?.name || c.name === "pad") return; if (own[c.name]) { say("click"); return own[c.name](c.payload ?? {}); } if (menu.open) menu.toggle(false); if (harness.act(c.name, c.payload) === false) return; again = !!game.state.gate?.careful && c.payload?.choice === "allow"; };
  const sameAs = (c) => (c ? `${c.name} ${c.over} ${JSON.stringify(c.payload ?? "")}` : ""), pressed = { at: -1 }, cursor = createCursor(root);
  const see = () => {
    stale = 0; if (drag.held) { hover = null; return cursor.show(grabbed, true); } const c = started !== null && at ? pick(at) : null; if (c) c.since = sameAs(c) === sameAs(hover) ? hover.since : now; if (c?.over === "always") c.lying = movedAt <= seenAt; /* it came up under a pointer that lay there: nobody chose it */ hover = c; const card = harness.waiting && /^(deny|allow|always)$/.test(c?.over ?? "") ? c.over : undefined, bar = /^bar (\d+)$/.exec(c?.over ?? "")?.[1];
    if (nudged && harness.waiting && (card || bar)) harness.point(bar !== undefined ? +bar : card); nudged = false; cursor.show(started !== null ? c : { name: "begin" }); // one is lit at a time, and it is the one that Enter takes: a pointer that lies still changes nothing
  };
  const other = (e) => e.button === 2 || (e.ctrlKey && /Mac/.test(navigator.platform)); let sideways = false; const onOther = (e) => { if (e.type === "pointerdown") sideways = other(e); if (!sideways) return; if (e.type === "click") sideways = false; e.stopImmediatePropagation(); };
  const onMenu = (e) => { if (e.shiftKey) return; e.preventDefault(); if (started === null) return; own.menu(); fresh(); input.focus(); }, onDown = () => { pressed.at = now; }, onMove = (e) => { nudged = true; movedAt = now; at = { clientX: e.clientX, clientY: e.clientY }; see(); }, onLeave = () => { at = null; see(); };
  const onClick = (e, on) => { if (started === null) return begin(); if (!moved(pressed.at)) use(on === undefined ? pick(e) : on); input.focus(); fresh(); }, onWheel = (e) => { if (!menu.open) glass.scroll(-e.deltaY / (e.deltaMode ? 1.3 : 40)); fresh(); }, onInput = () => { harness.typed(); passOn(true); }, onWord = () => passOn(true);
  // ---- the keys: all of the agent's own, from src/engine/keys.js. Here is only what belongs to the menu and to a visit
  const onKey = (e) => {
    if (e.isComposing || e.keyCode === 229) return; if (started === null) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); begin(); } return; }
    if (!/^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) {
      if (menu.open) { menu.toggle(false); if (e.key === "Escape") { e.preventDefault(); return; } }
      if (visit.id && !harness.waiting && !harness.listed && !e.repeat && !e.altKey && !e.metaKey && !e.shiftKey) { // these two keys stop the main one, who is not on the glass now
        if (e.key === "Escape" && !e.ctrlKey) { e.preventDefault(); return void home(); } if (e.ctrlKey && e.key.toLowerCase() === "c" && input.selectionStart === input.selectionEnd && (stopOne() || game.state.working || game.state.resting)) { e.preventDefault(); if (visit.story?.over) glass.note(`It is done. To stop ${agentName(game.state)}, go back first (Esc)`); return; }
      }
    }
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !e.repeat && !input.value && !harness.listed && harness.ready && harness.decide === "gate" && hover?.over === "always" && !hover.lying) { e.preventDefault(); fresh(); return use(hover); } // the rule is lit, so Enter takes it. Deny, Allow and nothing lit: src/engine/keys.js
    fresh(); if (harness.key(e)) e.preventDefault(); passOn(false);
  };
  for (const n of ["pointerdown", "pointerup", "click"]) root.addEventListener(n, onOther, true); const pairs = [[root, "contextmenu", onMenu], [root, "pointerdown", onDown, true], [window, "keydown", onKey], [input, "input", onInput], [input, "compositionend", onWord], [root, "pointermove", onMove], [root, "pointerleave", onLeave], [root, "wheel", onWheel, { passive: true }]]; for (const [o, n, f, x] of pairs) o.addEventListener(n, f, x);
  drag = createDrag({ root, pick: (e) => (grabbed = started !== null ? pick(e) : null), tap: (e, on) => { onClick(e, on); stale = 0.01; }, act: (name, payload) => { say("set"); harness.act(name, payload); }, notch: (name, index) => say("notch", { index }), move: (h) => { controls.hold(h); if (!drag.held) { stale = 0.01; return; } cursor.show(grabbed, true); }, scroll: (y) => glass.scroll(y / 26) });
  const begin = () => { if (started !== null) return; started = 0; sound.start(story(game)); glass.clear(); glass.note(""); clearTimeout(timer); timer = setTimeout(() => game.act("fight"), 900); input.focus(); };

  // ---- the line above the words, only when they are not the main conversation or somebody else asks; the last line of the glass
  // Your own question stays above the answer, also when the answer has pushed it out of sight.
  let asked = "", hidden = false, looked = 0, begins = 0; const offAsked = game.on((e) => { if (e.type === "prompt") asked = one(e.text); if (e.type === "reset") asked = ""; });
  const drawQuestion = (R) => {
    if (now - looked > 0.12 || now < looked) { looked = now; hidden = !!asked && !glass.scrolled && !options.up && !glass.asked(); begins = hidden ? glass.first : 0; } const px = clamp(23.5 * L.u, 13.5, 34), h = px * 1.72; if (!hidden || R[3] - R[1] < px * 14) { strip.show(false); return 0; }
    const y = clamp(begins - h * 1.2 - px * 0.3, R[1], R[1] + px * 4); /* right above the first line of the answer */ strip.at([R[0], y, R[2], y + h]).draw(`${asked}|${hover?.over === "strip"}`, (g, w, hh) => { if (hover?.over === "strip") { g.fillStyle = WASH; g.fillRect(0, hh * 0.06, w, hh * 0.78); } g.font = `600 ${px}px ${FACE}`; g.fillStyle = "#fff0cc"; g.fillText(fit(g, asked, w - px * 1.4), 30 / Math.max(1.25, ink.ratio), hh * 0.70); }).alpha = shown; return h;
  };
  const drawStrip = (R, s) => {
    const asker = s.gate?.by && (titled(s.stories.get(s.gate.by)) || s.minions.get(s.gate.by)?.name), f = !asker && visit.id ? visit.facts : null; if (!asker && !f) return drawQuestion(R); const px = Math.max(12.5, 18 * L.u), h = px * 1.9, on = hover?.over === "strip";
    const left = asker ? `${asker} asks` : visit.name || f.name, mid = asker ? "a subagent needs your answer" : [f.model, f.tools && `${f.tools} tool ${f.tools === 1 ? "call" : "calls"}`, f.state].filter(Boolean).join("  ·  "), right = asker ? "" : `‹ Back to ${agentName(game.state)} (Esc)${visit.news ? `, ${visit.news} new` : ""}`;
    strip.at([R[0], R[1], R[2], R[1] + h]).draw(`${left}|${mid}|${right}|${on}`, (g, w, hh) => { const y = hh * 0.62; if (on) { g.fillStyle = WASH; g.fillRect(0, hh * 0.08, w, hh * 0.78); } g.font = `600 ${px}px ${FACE}`; const back = right ? g.measureText(right).width + px * 0.6 : 0; g.fillStyle = ASK; if (right) g.fillText(right, w - back, y); const name = fit(g, left, w * 0.45), x = px * 0.6 + g.measureText(`${name}  `).width; g.fillText(name, px * 0.6, y); g.font = `500 ${px * 0.94}px ${FACE}`; g.fillStyle = DIM; if (w - back - x > px * 3) g.fillText(fit(g, mid, w - back - x - px), x, y); g.globalAlpha = 0.6; g.fillRect(0, hh * 0.94, w, Math.max(1, px * 0.05)); }).alpha = shown; return h + 4;
  };
  const round = { time: 0, calls: 0 }; // since the last prompt
  const drawFoot = (s, box) => {
    const px = Math.max(11.5, 14.5 * L.u), cut = s.connection === "lost" || s.connection === "ended", loose = s.mcp.filter((m) => m.status === "needs-auth" || m.status === "failed").length, back = glass.scrolled > 0, bad = cut || !!s.retry, over = hover?.over ?? "";
    const status = cut ? (s.connection === "lost" ? "Connection lost, trying again" : "The session has ended") : s.retry ? `The API does not answer, try ${s.retry.attempt}${s.retry.of ? ` of ${s.retry.of}` : ""}` : s.resting ? "Compacting" : harness.waiting ? "Waiting for you" : s.thinking ? "Thinking" : s.working ? "Working" : "", parts = [[status, bad ? BAD : harness.waiting ? ASK : LIGHT], [!things.find((t) => t.name === "digits")?.timed && s.working && round.time >= 5 && spell(round.time)], [[s.session.folder?.split("/").pop(), s.session.worktree || s.session.branch].filter(Boolean).join(" · ")], [s.session.pr && `PR #${s.session.pr.number} ${s.session.pr.state}`], [s.goal && `Goal${s.goal.checks ? `, checked ${s.goal.checks}×` : ""}`], [s.skills.length && `Skill: ${s.skills.at(-1)}`], [s.queue.length && `${s.queue.length} queued`], [loose && `${loose} tool server${loose > 1 ? "s" : ""} not connected`], [!harness.waiting && rate && `${rate} tokens/s`]].filter((p) => p[0]); // the last ones go first when there is no room
    const newer = back && (s.gate || !harness.waiting) ? (s.gate ? "More below ↓" : "Newer text ↓") : ""; /* while a plan or a question waits, the sign under the words leads back to the answers */ foot.at([box[0], box[3] - px * 1.8, box[2], box[3]]).draw(`${JSON.stringify(parts)}|${newer}|${over}`, (g, w, hh) => {
      const y = hh * 0.66, x0 = foot.box[0]; g.font = `600 ${px}px ${FACE}`; zones = []; let end = w; if (newer) { const m = g.measureText(newer).width, x = end - m; if (over === "newer") { g.fillStyle = WASH; g.fillRect(x - px * 0.4, y - px, m + px * 0.8, px * 1.4); } g.fillStyle = ASK; g.fillText(newer, x, y); zones.push({ from: x0 + x - px * 0.5, to: x0 + end + px * 0.5, name: "down", over: "newer" }); end = x - px * 1.5; } g.font = `500 ${px}px ${FACE}`; let x = 0; for (const [i, [t, color = DIM]] of parts.entries()) { const m = g.measureText(t).width; if (x + m > end - px && i) continue; g.fillStyle = color; g.fillText(fit(g, t, Math.max(px * 4, end - x - px)), x, y); x += m + px * 1.4; }
    }).alpha = shown; return px * 2;
  };
  // The answer that Enter takes, when the pointer or the arrow keys stand on it.
  const drawLit = () => { const on = controls.hot && harness.waiting ? glass.span(controls.hot) : null; if (!on || shown < 0.5) return void lit.show(false); lit.at([lay.R[0], on[0] - 1, lay.R[2], on[1] + 1]).draw("", (g, w, h) => { g.fillStyle = WASH; g.beginPath(); g.roundRect(0, 1, w, h - 2, 4); g.fill(); }).alpha = shown; };

  const door = createDoor((name) => harness.act(name)); // the way out: the door at the back
  let lay = { R: [0, 0, 1, 1] }, seen_ = [], ran = false, placed = null; const update = (dt) => {
    now += dt; step += dt; const s = game.state, on = started !== null, waiting = !!harness.waiting, busy = s.working || s.spells.size || s.minions.size; if (on) started += dt; harness.update(dt); drag.update(dt); depth.update(dt); visit.update(); if (waiting) stale ||= 0.2; /* the answers take a press only after the first moment */ if (stale && (stale -= dt) <= 0) see(); if (step > 0.25) { step = 0; rate = Math.round(s.rate / 5) * 5; }
    shown = still ? (on && ready ? 1 : 0) : clamp(shown + (on && ready ? dt / 0.5 : -dt / 0.3)); if (rest) rest += dt; if (s.working) round.time += dt; L = stage.layout; controls.lay(L); if (L !== placed) { placed = L; for (const t of things) t.lay(L); }
    for (const [id, m] of crew) if (m.over !== undefined ? now - m.over > STAY : !s.minions.has(id)) { if (m.over === undefined) m.over = now; else if (visit.id !== id) crew.delete(id); } for (const [id, m] of s.minions) if (!crew.has(id)) join(id, m.name); seen_ = seen(); for (const [id, e] of s.spells) { if (!born.has(id)) born.set(id, now); e.note = e.done ?? spell(now - born.get(id)); }
    // ---- the glass: what waits for an answer stands there whole, with its answers right under it; everything else is the conversation
    const k = L.u, G = L.glass, B = [Math.max(G[0] + 26 * k, 10), G[1] + 24 * k, G[2] - 44 * k, G[3] - 14 * k], low = drawFoot(s, [B[0] + 16 * k, 0, B[2], B[3]]), only = yesNo(s), ask = !only && !s.form ? s.ask : null, base = 13.5, top = drawStrip(B, s); let R = [B[0], B[1] + top, B[2] - 50 * k - 8, B[3] - low], exact = 0, whole = false;
    glass.lay(R, SIZES[size], base); if (s.gate) { const g = s.gate, high = R[3] - R[1]; for (let px = Math.min(glass.size, 23 * k + 2); px >= Math.max(12.2, 14.5 * k); px -= 0.5) { exact = px; const lines = (t, mono) => glass.rows(t, mono ? px * 0.86 : px, mono), body = lines(g.detail, true) * 1.18 + under(g); if ((lines(g.title ?? "Allow") + lines(g.reason) + lines("x".repeat(60 + String(g.always ?? "").length)) + body + 7) * px * 1.42 + 30 < high && high / (px * 1.42) - 11 > body) { whole = true; break; } } }
    const question = ask?.options.length ? { ...ask, options: ask.multi ? [...ask.options, harness.chosen.size ? `Send: ${[...harness.chosen].sort((a, b) => a - b).map((i) => ask.options[i]).join(", ")}` : "Send: nothing chosen yet"] : ask.options, send: ask.multi ? ask.options.length : -1 } : null, cards = options.lay(question, R, glass.size); if (cards) R = [R[0], R[1], R[2], R[3] - cards - 10 * k]; glass.foot = onPad && !cards; glass.lay(R, SIZES[size], base, exact); if (question && cards) question.top = Math.min(R[3], glass.end) + 10 * k; glass.only = only ? (whole ? "" : "all") /* the last lines of the conversation stay above a request that has room for them */ : ask ? (cards ? ((glass.rows(ask.question, glass.size) + 3) * glass.size * 1.42 < R[3] - R[1] ? "asking" : "question") : "all") : ""; lay = { R: [B[0], B[1] + top, B[2], B[3] - low], exact, cards };
    // ---- the prompt: in the notebook, or on the glass when it is longer than two pages
    const text = glass.prompt; onPad = pad.fits(text); glass.away = onPad; glass.fold = onPad ? pad.cols : undefined;
    const idle = !on ? "Press Enter to start" : s.gate ? (L.u < 0.62 ? "Allow or deny?" : "Allow or deny? What you write goes along with Deny") : s.plan ? "Approve the plan, or write what to change" : yesNo(s) === "link" ? "Open the page, or not?" : yesNo(s) ? "Accept or decline?" : s.form ? "Type your answer" : ask ? (ask.options.length ? (ask.multi ? "Choose answers, then Enter, or type your own" : "Choose an answer, or type your own") : "Type your answer") : visit.id ? `Message ${agentName(game.state)}, to pass on to ${visit.name}` : busy ? `Message ${agentName(game.state)}: it is read at the next step` : harness.idle(`Message ${agentName(game.state)}`);
    const hint = (glass.hint === "thinking" ? "" : glass.hint) || glass.advice; // the last line of the glass says it already
    glass.update(dt, { idle, shown, still }); { const y = waiting && s.gate ? glass.span("allow")?.[0] ?? null : null; if (y !== null && stood !== null && Math.abs(y - stood) > 4) shiftAt = seenAt = now; stood = y; /* words that came above it moved the answers: a press of the pointer counts again only after a moment. The first moment of a request: src/engine/harness.js */ } pad.update(dt, { text: onPad ? text : "", caret: onPad ? glass.caret : [0, 0], compose: glass.composed, hint: onPad ? hint || idle : "The whole prompt is on the big set", note: hint, on: on && document.hasFocus(), rect: L.book, shown: Math.max(shown, on ? 0 : 1), still }); options.update(dt, { on: !!cards, hot: hover?.over === "send" && hover.name ? question?.send ?? null : keyed?.bar ?? null, chosen: harness.chosen, still, shown });
    door.update(dt); door.place(on && shown > 0.5 && !menu.open ? [28 * k, 4 * k, 150 * k, L.T - 4 * k] : null, "under");
    // ---- the picture, and what is written on the things
    const share = rest ? 1 - Math.exp(-rest / 14) : null, used = depth.known ? depth.used : null; controls.update(dt, s, { used, rest: share, over: menu.open ? null : hover, keyed: keyed?.card, again, shown, crew: seen_, visiting: visit.id, marked: harness?.marked, now, warn: WARN }); { const view = { shown, over: menu.open ? null : hover?.over, used, warn: WARN, rest: share, round, now, still, glass, lay, busy: menu.open, pile: stage.place[0]?.box[1] ?? 0 }; for (const t of things) t.update(dt, s, view); } drawLit();
    { const e = s.session, dot = (list) => list.filter(Boolean).join("  ·  "), first = menu.open && !menu.page; menu.update(dt, L, { title: { sessions: "Sessions", models: "Model" }[menu.page] ?? "Menu", sub: first ? dot([e.folder?.split("/").pop(), e.worktree || e.branch, e.cost !== undefined && `$${e.cost.toFixed(2)}`]) : "", foot: first ? dot([used !== null && `Context ${pct(used)} used`, s.tokens && s.window && `${kilo(s.tokens)} of ${kilo(s.window)} tokens`, s.known.mana && `5 h: ${pct(s.mana)} left`, s.known.week && `7 d: ${pct(s.week)} left`]) : "", groups: menu.open ? items() : [], over: hover?.over ?? null, shown }); }
    const lost = s.connection === "lost" || s.connection === "ended", runs = !lost && !waiting && (s.working || s.resting); if (runs !== ran) { ran = runs; if (on) say(runs ? "tape" : "stop"); } stage.update(dt, { crew: seen_, working: !lost && (s.working || s.resting), waiting, hot: controls.hot, run: s.spells.size, used: share !== null ? (used ?? 0.8) * (1 - 0.5 * share) : used ?? 0.06, turn: controls.turn, sound: loudness.on, rest: s.resting, tasks: s.tasks.length, typing: !!text || !!hint, over: hover?.over }); sound.update?.({ pan: s.tools.size ? 1 : 0, sim: s.thinking ? 0.7 : clamp(s.rate / 170), calm: waiting ? 0.4 : 1 });
  };
  const render = () => { stage.render(); };
  Promise.all([document.fonts.load("400 40px 'Encore Hand'"), document.fonts.load("400 40px 'Encore Type'")]).then(() => { controls.tape(); }, nothing);
  resize(); stage.ready.then(() => { giveTape([0, 1, 2, 3, 4, 5].map((i) => stage.maps[`tape-${i}`].image)); controls.tape(); ready = true; }, (error) => { console.error(error); ready = true; }); glass.write(""); update(0); update(0.02);
  return {
    parts: { renderer, drag, depth, ...Object.fromEntries(things.map((t) => [`thing ${t.name}`, t])) }, things, update, render, begin, pace, sound, glass, pad, options, controls, menu, visit, stage, harness, canAlways, door, ink, inside: [paper.scene, paper.camera], camera: paper.camera, get places() { return L; }, get lay() { return lay; }, get hover() { return hover; }, get keyed() { return keyed; }, get shown() { return shown; }, get crew() { return seen_; },
    dispose() { door.dispose(); clearTimeout(timer); for (const t of things) t.dispose?.(); offHear(); offAsked(); offDepth(); offVisit(); for (const n of ["pointerdown", "pointerup", "click"]) root.removeEventListener(n, onOther, true); for (const [o, n, f, x] of pairs) o.removeEventListener(n, f, x === true); removeEventListener("resize", onResize); drag.dispose(); harness.dispose(); sound.dispose(); stage.dispose(); menu.dispose(); ink.dispose(); paper.dispose(); renderer.dispose(); root.replaceChildren(); },
  };
}
