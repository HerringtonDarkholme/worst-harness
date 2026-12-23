// The Kitchen. You stand at the pass and look in: the agent is an octopus who cooks, its words stand on the large chalkboard, your prompt on the pad in front of you.
// The kitchen is the picture; every word on the screen is the agent's own: files, tools, context, session, allow, deny. This file directs.
//   places  where everything is        stage  the picture        work   what the crew does with the agent's events
//   words   board, tickets, pad        controls  plates, answers, menu        visit  a subagent's conversation        score  sounds    swap  the change of a tool line
import * as THREE from "three";
import { createCursor } from "../../engine/cursor.js";
import { createDoor } from "../../engine/door.js";
import { createDrag } from "../../engine/drag.js";
import { createPace } from "../../engine/film.js";
import { createHarness } from "../../engine/harness.js";
import { short, titled } from "../../engine/names.js";
import { createSound } from "../../engine/sound.js";
import { createDepth, WARN } from "../abyss/depth.js";
import { story } from "../abyss/score.js";
import { canAlways, createControls, createMenu } from "./controls.js";
import { layout } from "./places.js";
import { score } from "./score.js";
import { createStage } from "./stage.js";
import { createVisit } from "../../engine/visit.js";
import { createWork } from "./work.js";
import { clamp, createBoard, createOptions, createPad, createPaper, createTickets, damp, DARK, FACE, fit, inside, leaf, QUIET } from "./words.js";

const TEXT_KEY = "kitchen: text", SIZES = { normal: 80, small: 90 }, GUARD = 0.35; // letters in a line; seconds in which nothing answers what has just appeared
const pct = (v) => `${Math.round(v * 100)}%`, kilo = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1000)}k`), ago = (at) => { const m = Math.round((Date.now() - at) / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
let timer = 0;

export function mount({ root, game }) {
  root.innerHTML = `<div class="live" aria-live="polite"></div><textarea class="prompt" aria-label="Message to the agent" spellcheck="false" autocomplete="off"></textarea>`;
  const live = root.querySelector(".live"), input = root.querySelector("textarea"); live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"; input.style.cssText = "position:absolute;left:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;resize:none";
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); renderer.autoClear = false; root.prepend(renderer.domElement); renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, sound = createSound(score), say = (type, more) => sound.event({ type, ...more });
  const stage = createStage({ renderer, still }), work = createWork({ stage, say }), paper = createPaper(), glass = createBoard({ paper }), tickets = createTickets({ paper, say, still }), pad = createPad({ paper }), options = createOptions({ paper }), controls = createControls({ paper, props: stage.props ?? {}, say, still }), menu = createMenu({ paper }), strip = paper.sheet(8), foot = paper.sheet(8), depth = createDepth();
  let W = 1, H = 1, L = layout(1600, 900), ready = false; stage.ready?.then(() => { ready = true; }, (error) => { console.error(error); ready = true; });
  const resize = () => { W = Math.max(320, root.clientWidth); H = Math.max(240, root.clientHeight); const ratio = pace.ratio(W, H); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); stage.resize(W, H); paper.resize(W, H, ratio); }, pace = createPace(() => resize()), onResize = () => { resize(); update(0); render(); }; addEventListener("resize", onResize);

  // ---- state of the screen
  let now = 0, started = null, drag = null, at = null, grabbed = null, hover = null, stale = 0, shown = 0, wait = 0, calm = 0, rest = 0, seenAt = -9, movedAt = -9, keyed = null, again = false, nudged = false, onPad = true, size = "normal", step = 1, rate = 0, passing = false, idleFor = 0;
  try { size = SIZES[localStorage.getItem(TEXT_KEY)] ? localStorage.getItem(TEXT_KEY) : "normal"; } catch { /* a private window forgets */ }
  const offHear = game.on((e) => { glass.hear(e); if (/^(gate\.ask|plan\.show|ask|link|form)$/.test(e.type)) { seenAt = now; keyed = null; again = false; menu.toggle(false); } });
  // A key or a click that was meant for something else must not answer what has just appeared: nothing answers in the first moment, and nothing that began before it.
  const tooSoon = (since) => !!harness.waiting && (now - seenAt < GUARD || since <= seenAt), fresh = () => { stale ||= 0.05; };
  // The list that the arrow keys walk through is not written where the picture shows it: the bell, the lid, the card and the strips light up instead.
  glass.menus = (items, i) => {
    keyed = null; const s = game.state; if (!items.length || !items.every((t) => /^\d+\. /.test(t))) return false; const n = parseInt(items[i], 10) - 1;
    if (s.gate) { keyed = { card: /, always/.test(items[i]) ? "always" : /^\d+\. No/.test(items[i]) ? "deny" : "allow" }; return true; } if (s.plan || s.link) { keyed = { card: i ? "deny" : "allow" }; return true; }
    if (s.ask && options.high && s.ask.options[n]?.slice(0, 16) === items[i].replace(/^\d+\. /, "").replace(/…$/, "").slice(0, 16)) { keyed = { bar: n }; return true; } return false;
  };
  const spot = glass.spot; glass.spot = () => { const s = onPad && pad.spot; return s ? { x: (s.x / W) * 2 - 1, y: 1 - ((s.top + s.high / 2) / H) * 2, high: (s.high / H) * 2 } : spot(); };
  const answered = (ok) => { keyed = null; again = false; if (ok) controls.ding(); else controls.clang(); };
  const effects = {
    reset() { work.clear(); tickets.clear(); rest = 0; keyed = null; }, choices(e, s) { controls.offer(s.choices, s.loadout); }, loadout(e, s) { controls.offer(s.choices, s.loadout); for (const n of ["mode", "effort"]) if (e[n] !== undefined) drag?.settled(n); if (e.haste !== undefined && !e.replay) controls.clamp(); },
    prompt(e) { tickets.order(e.text); if (!e.replay) pad.tear(); }, queue() { pad.tear(); }, "turn.end"(e) { if (e.ok) tickets.done(); }, "quest.end"(e) { if (e.ok) { tickets.done(); if (!e.replay) work.cheer(); } },
    tool(e) { work.start(e); }, scry(e) { work.start(e); }, "tool.end"(e) { work.done(e, !e.stopped); }, "tool.error"(e) { work.done(e, false); }, denied(e) { work.done(e, false); }, "tool.progress"(e) { work.progress(e); }, diff(e) { if (!e.id && !e.replay) { const id = `edit ${now}`; work.start({ ...e, id, kind: "edit" }); work.done({ ...e, id }, true); } else work.done(e, true); },
    "spell.start"(e) { if (!e.replay) work.bake(e); }, "spell.end"(e) { work.baked(e, e.ok && !/failed/.test(e.detail ?? "")); }, "minion.start"(e) { if (!e.replay) work.join(e); }, "minion.end"(e) { work.part(e); }, "minion.update"(e) { work.tell(e); },
    "gate.answer"(e) { answered(e.choice !== "deny"); }, "plan.end"(e) { answered(e.ok); }, "form.end"(e) { answered(e.ok); }, withdraw() { keyed = null; again = false; }, "plan.show"() { glass.bring("question"); },
    "rest.start"(e) { if (!e.replay) rest = 0.001; }, "rest.end"() { rest = 0; }, interrupt(e, s) { rest = 0; keyed = null; work.halt(); work.sync(s.minions); },
  };
  const toggleText = () => { size = size === "normal" ? "small" : "normal"; try { localStorage.setItem(TEXT_KEY, size); } catch { /* same */ } fresh(); }, nothing = () => {};
  const harness = createHarness({ game, input, glass, live, sound, effects, local: { "/menu": () => menu.toggle(), "/text": toggleText },
    offers: [
      { what: "Text size", how: "Normal or small", command: "/text", keys: "skin:text", says: "normal or small text" }, { what: "Menu", how: "At the foot of the board, or a right click", command: "/menu", says: "everything else in one place" }, { what: "Effort", how: "Turn the knob of the stove", command: "/effort", keys: ["chat:increaseEffort", "chat:decreaseEffort"], run: () => harness.act("effort") },
      { what: "Permission mode", how: "Click the small sign over the window", keys: "chat:cycleMode", run: "chat:cycleMode" }, { what: "Model", how: "Click the sign beside it", command: "/model", keys: "chat:modelPicker", run: "chat:modelPicker" }, { what: "Fast mode", how: "The switch beside the knob", command: "/fast", keys: "chat:fastMode", run: "chat:fastMode" },
      { what: "Allow or deny", how: "The bell allows, the red lid denies", keys: "=Right, Left" }, { what: "Compact", how: "Click the green pot. It fills with the context", command: "/compact", run: () => harness.act("rest") }, { what: "Usage limits", how: "The gauge and the weights on the right: click them", command: "/usage", run: () => harness.act("usage") }, { what: "Tasks", how: "The tickets on the rail over the board" }, { what: "The lit window over the road", how: "Leads to a random theme. Right click: choose one" },
    ],
    words: { gate: "The bell or Enter allows, the lid denies. The arrow keys work too.", plan: "The bell or Enter starts the work, the lid keeps planning. The arrow keys work too.", pick: "Press a number, or click an answer.", link: "The bell or Enter opens the page in a new tab, the lid refuses.", start: (name) => `New task: ${name}.` },
    view: { focus: nothing, hold: nothing, release: nothing, look: toggleText, text: toggleText } });
  controls.offer(game.state.choices, game.state.loadout); const offDepth = game.on((e, s) => { depth.on(e, s); fresh(); });

  // ---- a subagent's own conversation: see src/engine/visit.js
  const visit = createVisit({ game, glass, input, harness: () => harness }), offVisit = game.on((e) => { visit.hear(e); glass.hear(null); });
  const home = () => { if (!visit.back()) return false; say("swipe"); glass.note(""); passing = false; fresh(); return true; }, stopOne = () => { const t = visit.story; if (!t || t.over) return false; game.act("stopAgent", { id: t.id }); glass.note(`Stopping ${t.name}`); return true; };
  const passOn = (add) => { if (visit.typed(add)) { harness.typed(); if (input.value) { passing = true; glass.note("This goes to Claude, who can pass it on"); } } if (passing && !input.value) { passing = false; glass.note(""); } };

  // ---- the menu
  const write = (text) => { input.value = text; input.setSelectionRange(text.length, text.length); glass.write(text); harness.typed(); input.focus(); }, press = (key, code, more = {}) => harness.key(new KeyboardEvent("keydown", { key, code, ...more })), typedAway = () => { if (!input.value) return true; glass.note("Send or clear what you are writing first"); return false; };
  const items = () => {
    const s = game.state, back = { label: "‹ Back", name: "menu.page", payload: { page: "" } };
    if (menu.page === "sessions") return [back, { label: "New session", name: "fresh" }, ...s.sessions.slice(0, 12).map((x) => ({ label: x.title || "Untitled", detail: x.current ? "open now" : x.at ? ago(x.at) : "", name: x.current ? null : "resume", payload: { id: x.id } }))];
    if (menu.page === "agents") return [back, ...(visit.id ? [{ label: "Claude", detail: "the main conversation", name: "home" }] : []), ...[...s.stories.values()].reverse().slice(0, 14).map((t) => ({ label: titled(t), detail: `${t.over ? (t.over.ok ? "finished" : "stopped") : "at work"}: ${t.task ?? ""}`, name: "visit", payload: { id: t.id } }))];
    const loose = s.mcp.filter((m) => m.status === "needs-auth" || m.status === "failed").length;
    return [{ label: "Model", detail: short(s.loadout.modelId ?? s.loadout.model ?? ""), name: "models" }, { label: "Changes in files", name: "diff" }, { label: "Tasks", detail: s.tasks.length ? `${s.tasks.filter((t) => t.done).length} of ${s.tasks.length} done` : "none", name: "tasks" }, { label: "Usage and limits", name: "usage" }, { label: "Compact the context", name: "rest" }, { label: "Rewind", name: "rewind" },
      { label: "Sessions", detail: s.sessions.length ? `${s.sessions.length}` : "", name: "menu.page", payload: { page: "sessions" } }, { label: "Subagents", detail: s.stories.size ? `${s.minions.size} at work, ${s.stories.size} in all` : "none yet", name: s.stories.size ? "menu.page" : null, payload: { page: "agents" } }, { label: "Tool servers (MCP)", detail: loose ? `${loose} not connected` : s.mcp.length ? `${s.mcp.length}` : "none", name: s.mcp.length ? "servers" : null }, { label: "Everything in full", detail: "Ctrl+O", name: "whole" },
      { label: "Text size", detail: size, name: "size" }, { label: "Copy the conversation", name: "copy" }, { label: "Shortcuts", detail: "?", name: "help" }, { label: "Change the theme", name: "themes" }, { label: "Random theme", name: "theme" }, ...(s.working || s.resting ? [{ label: "Stop", detail: "Esc", name: "interrupt" }] : [])];
  };
  const own = {
    menu() { say("swipe"); menu.toggle(); }, "menu.stay": nothing, "menu.page"({ page }) { menu.page = page; }, crew() { menu.toggle(true, "agents"); }, visit({ id }) { menu.toggle(false); if (visit.id === id) return home(); if (visit.go(id)) { say("swipe"); passing = false; glass.note(""); } }, home() { menu.toggle(false); home(); }, stopOne() { stopOne(); },
    models() { menu.toggle(false); if (game.state.choices?.models?.length) press("p", "KeyP", { altKey: true }); else harness.act("model"); }, servers() { menu.toggle(false); if (typedAway()) { write("/mcp"); press("Enter", "Enter"); } }, help() { menu.toggle(false); if (typedAway()) press("?", "Slash", { shiftKey: true }); }, whole() { menu.toggle(false); press("o", "KeyO", { ctrlKey: true }); }, size: toggleText, down() { glass.scroll(-1e9); },
    copy() { menu.toggle(false); navigator.clipboard?.writeText(glass.plain()).then(() => harness.say("dim", "The whole conversation is copied as text."), () => harness.say("warn", "The browser did not allow copying.")); }, interrupt() { menu.toggle(false); game.act("interrupt"); },
  };

  // ---- the pointer
  let askAt = [0, 0]; // from where to where "? for help" stands on the foot line
  const pick = (e) => {
    const x = e.clientX, y = e.clientY, s = game.state, m = menu.pick(x, y); if (m) return m; const i = options.pick(x, y); if (i >= 0) return { name: "pick", payload: { index: i }, over: `bar ${i}`, hint: "" };
    if (strip.hit(x, y) && visit.id && !harness.waiting) return { name: "home", over: "strip", hint: "" }; if (foot.hit(x, y)) return x > askAt[0] && x < askAt[1] ? { name: "help", over: "ask", hint: "" } : glass.scrolled > 0 && x < foot.box[0] + (foot.box[2] - foot.box[0]) * 0.75 ? { name: "down", over: "foot", hint: "" } : { name: "menu", over: "foot", hint: "" };
    const t = tickets.pick(x, y); if (!t && inside(L.board, x, y)) return glass.pick(x, y); if (t) return { name: { task: "tasks", shell: null, queue: null, you: null, skill: null, goal: null }[t.kind] ?? null, over: `ticket ${t.id}`, hint: "", cursor: t.kind === "task" ? undefined : "look" }; return controls.pick(x, y, s) ?? (pad.sheet.hit(x, y) ? { name: "pad", over: "pad", hint: "", cursor: "point" } : null);
  };
  const use = (c) => { if (!c?.name || c.name === "pad") return; if (own[c.name]) { say("click"); return own[c.name](c.payload ?? {}); } if (menu.open) menu.toggle(false); harness.act(c.name, c.payload); again = !!game.state.gate?.careful && c.payload?.choice === "allow"; };
  const sameAs = (c) => (c ? `${c.name} ${c.over} ${JSON.stringify(c.payload ?? "")}` : ""), pressed = { on: "", at: -1 }, cursor = createCursor(root);
  const see = () => {
    stale = 0; if (drag.held) { hover = null; return cursor.show(grabbed, true); } const c = started !== null && at ? pick(at) : null; if (c) c.since = sameAs(c) === sameAs(hover) ? hover.since : now; if (c?.over === "always") c.lying = movedAt <= seenAt; /* it came up under a pointer that lay there: nobody chose it */ hover = c; const card = { lid: "deny", bell: "allow", always: "always" }[c?.over], bar = /^bar (\d+)$/.exec(c?.over ?? "")?.[1];
    if (nudged && harness.waiting && (card || bar)) harness.point(bar !== undefined ? +bar : card); nudged = false; cursor.show(started !== null ? c : { name: "begin" }); // one is lit at a time, and it is the one that Enter takes: a pointer that lies still changes nothing
  };
  const other = (e) => e.button === 2 || (e.ctrlKey && /Mac/.test(navigator.platform)); let sideways = false; const onOther = (e) => { if (e.type === "pointerdown") sideways = other(e); if (!sideways) return; if (e.type === "click") sideways = false; e.stopImmediatePropagation(); };
  const onMenu = (e) => { if (e.shiftKey) return; e.preventDefault(); if (started === null) return; own.menu(); fresh(); input.focus(); }, onDown = (e) => { if (started !== null) { pressed.on = sameAs(pick(e)); pressed.at = now; } }, onMove = (e) => { nudged = true; movedAt = now; idleFor = 0; at = { clientX: e.clientX, clientY: e.clientY }; see(); }, onLeave = () => { at = null; see(); };
  const onClick = (e) => { if (started === null) return begin(); const c = pick(e); if (sameAs(c) === pressed.on && !tooSoon(pressed.at)) use(c); input.focus(); fresh(); }, onWheel = (e) => { if (!menu.open) glass.scroll(-e.deltaY / (e.deltaMode ? 1.3 : 40)); fresh(); }, onInput = () => { harness.typed(); passOn(true); }, onWord = () => passOn(true);
  // ---- the keys: all of Claude's own, from src/engine/keys.js. Here is only what belongs to the menu, to a visit and to the first moment of a request
  const down = new Map(), onKey = (e) => {
    if (e.isComposing || e.keyCode === 229) return; if (started === null) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); begin(); } return; } idleFor = 0;
    if (!/^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) {
      if (menu.open) { menu.toggle(false); if (e.key === "Escape") { e.preventDefault(); return; } } const bare = !e.ctrlKey && !e.metaKey && !e.altKey;
      if (visit.id && !harness.waiting && !harness.listed && !e.repeat && !e.altKey && !e.metaKey && !e.shiftKey) { // these two keys stop the main one, who is not on the board now
        if (e.key === "Escape" && !e.ctrlKey) { e.preventDefault(); return void home(); } if (e.ctrlKey && e.key.toLowerCase() === "c" && input.selectionStart === input.selectionEnd && (stopOne() || game.state.working || game.state.resting)) { e.preventDefault(); if (visit.story?.over) glass.note("It is done. To stop Claude, go back first (Esc)"); return; }
      }
      if (!e.repeat) down.set(e.code, now); if (e.key !== "Escape" && bare && (e.key === "Enter" || !input.value) && tooSoon(e.repeat ? down.get(e.code) ?? now : now)) { e.preventDefault(); return; }
    }
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !e.repeat && !input.value && !harness.listed && game.state.gate && hover?.over === "always" && !hover.lying) { e.preventDefault(); fresh(); return use(hover); } // the card is lit, so Enter takes it. Deny, Allow and nothing lit: src/engine/keys.js
    fresh(); if (harness.key(e)) e.preventDefault(); passOn(false);
  };
  for (const n of ["pointerdown", "pointerup", "click"]) root.addEventListener(n, onOther, true); const pairs = [[root, "contextmenu", onMenu], [root, "pointerdown", onDown, true], [window, "keydown", onKey], [input, "input", onInput], [input, "compositionend", onWord], [root, "pointermove", onMove], [root, "pointerleave", onLeave], [root, "wheel", onWheel, { passive: true }]]; for (const [o, n, f, x] of pairs) o.addEventListener(n, f, x);
  drag = createDrag({ root, pick: (e) => (grabbed = started !== null ? pick(e) : null), tap: (e) => { onClick(e); stale = 0.01; }, act: (name, payload) => { say("set"); harness.act(name, payload); }, notch: (name, index) => say("notch", { index }), move: (h) => { controls.hold(h); if (!drag.held) { stale = 0.01; return; } cursor.show(grabbed, true); }, scroll: (y) => glass.scroll(y / 26) });
  const begin = () => { if (started !== null) return; started = 0; sound.start(story(game)); glass.clear(); glass.note(""); if (!window.skin?.paused) document.documentElement.requestFullscreen?.().catch(() => {}); clearTimeout(timer); timer = setTimeout(() => game.act("fight"), 900); input.focus(); };

  // ---- the line above the words, only when they are not the main conversation or somebody else asks; and the small line under them
  const drawStrip = (R, s) => {
    const asker = s.gate?.by && (titled(s.stories.get(s.gate.by)) || s.minions.get(s.gate.by)?.name), f = !asker && visit.id ? visit.facts : null; if (!asker && !f) { strip.show(false); return 0; } const px = Math.max(12.5, 18 * L.unit), h = px * 2, lit = hover?.over === "strip";
    const left = asker ? `${asker} asks` : f.name, mid = asker ? "a subagent needs this" : [f.model, f.tools && `${f.tools} tool ${f.tools === 1 ? "call" : "calls"}`, f.state].filter(Boolean).join("  ·  "), right = asker ? "" : `‹ Back to Claude (Esc)${visit.news ? `, ${visit.news} new` : ""}`;
    strip.at([R[0], R[1], R[2], R[1] + h]).draw(`${left}|${mid}|${right}|${lit}`, (g, w, hh) => { leaf(g, 2, 1, w - 4, hh - 7, { fill: lit ? "#ffe39a" : "#fff1c4" }); const y = (hh - 6) / 2 + px * 0.36; g.font = `800 ${px * 0.95}px ${FACE}`; const back = right ? g.measureText(right).width + px : 0; g.fillStyle = "#a3271c"; if (right) g.fillText(right, w - back, y); g.font = `800 ${px}px ${FACE}`; g.fillStyle = DARK; const name = fit(g, left, w * 0.5), x = px + g.measureText(`${name}  `).width; g.fillText(name, px, y); g.font = `600 ${px * 0.95}px ${FACE}`; g.fillStyle = QUIET; if (w - back - x > px * 3) g.fillText(fit(g, mid, w - back - x - px), x, y); }).alpha = shown; return h + 4;
  };
  const drawFoot = (R, s) => {
    const px = Math.max(12, 16.5 * L.unit), h = px * 1.7, cut = s.connection === "lost" || s.connection === "ended", loose = s.mcp.filter((m) => m.status === "needs-auth" || m.status === "failed").length, back = glass.scrolled > 0;
    const parts = back ? ["Newer text below: click, or Ctrl+End"] : [cut ? (s.connection === "lost" ? "Connection lost, trying again" : "The session has ended") : s.retry ? "The API does not answer, trying again" : s.resting ? "Compacting" : s.thinking ? "Thinking" : s.working ? "Working" : "", rate && `${rate} tokens/s`, s.session.cost !== undefined && `$${s.session.cost.toFixed(2)}`, [s.session.folder?.split("/").pop(), s.session.worktree || s.session.branch].filter(Boolean).join(" · "), s.session.pr && `PR #${s.session.pr.number} ${s.session.pr.state}`, loose && `${loose} tool server${loose > 1 ? "s" : ""} not connected`].filter(Boolean), lit = hover?.over === "foot", asks = hover?.over === "ask";
    foot.at([R[0], R[3] - h, R[2], R[3]]).draw(`${parts.join("|")}|${cut}|${lit}|${asks}`, (g, w, hh) => { g.font = `800 ${px}px ${FACE}`; const m = g.measureText("Menu").width, y = hh * 0.72; g.fillStyle = lit && !back ? "#ffffff" : "#ffd766"; g.fillText("Menu", w - m - px * 0.6, y); g.strokeStyle = g.fillStyle; g.lineWidth = px * 0.12; for (const k of [0.62, 0.38, 0.14]) { g.beginPath(); g.moveTo(w - m - px * 1.9, y - px * k); g.lineTo(w - m - px * 1.1, y - px * k); g.stroke(); } g.font = `600 ${px}px ${FACE}`; const q = g.measureText("? for help").width, qx = w - m - px * 3.4 - q; g.fillStyle = asks ? "#ffffff" : "#e6efe9"; g.fillText("? for help", qx, y); if (asks) g.fillRect(qx, y + px * 0.2, q, Math.max(1, px * 0.08)); askAt = [foot.box[0] + qx - px * 0.5, foot.box[0] + qx + q + px * 0.5]; let x = px * 0.9; const end = qx - px * 0.9; parts.forEach((t, i) => { const wide = g.measureText(t).width; if (x + wide > end && i) return void (x = 1e9); g.fillStyle = back ? "#ffe486" : i === 0 && (cut || s.retry) ? "#ffc4b8" : "#d6e5dc"; g.fillText(fit(g, t, end - x), x, y); x += wide + px * 1.4; }); }).alpha = shown; return h;
  };

  // The lamps are on when the loading scene goes, because it ends with them on. The chef comes when the work begins and the scene has gone.
  const veiled = () => { const v = document.getElementById("loading"); return !!v && !v.classList.contains("leave"); };
  const door = createDoor((name) => harness.act(name)); // the way out: a lit window over the road
  let lay = {}; const update = (dt) => {
    now += dt; step += dt; const s = game.state, on = started !== null, waiting = !!harness.waiting, busy = s.working || s.spells.size || s.minions.size; if (on) started += dt; idleFor = busy || waiting || input.value ? 0 : idleFor + dt; harness.update(dt); drag.update(dt); depth.update(dt); visit.update(); if (stale && (stale -= dt) <= 0) see(); if (step > 0.25) { step = 0; rate = Math.round(s.rate / 5) * 5; }
    shown = still ? (on && ready ? 1 : 0) : clamp(shown + (on && ready ? dt / 0.5 : -dt / 0.3)); wait = damp(wait, waiting ? 1 : 0, still ? 99 : 6, dt); calm = damp(calm, !busy && glass.typing === false && idleFor < 40 ? 1 : 0, 2, dt); if (rest) rest += dt; const order = work.order(s.minions), n = Math.min(6, order.length); L = layout(W, H, Math.max(1, n));
    // ---- the board: what waits for an answer stands there alone and whole; everything else is the conversation
    const B = L.board, u = L.unit, only = s.gate || s.plan || s.link, ask = !only && !s.form ? s.ask : null, base = Math.max(14.5, 0), top = drawStrip(B, s), low = drawFoot(B, s); let R = [B[0], B[1] + top, B[2], B[3] - low], exact = 0;
    glass.lay(R, SIZES[size], base); if (s.gate) { const g = s.gate, high = R[3] - R[1]; for (let px = glass.size; px >= Math.max(12.5, 17 * u); px -= 0.5) { exact = px; const lines = (t, mono) => glass.rows(t, mono ? px * 0.86 : px, mono), body = lines(g.detail, true) * 1.18 + (g.lines?.length ?? 0) + (g.more ? 1 : 0); if ((lines(g.title ?? "Allow") + lines(g.reason) + lines("x".repeat(110 + String(g.always ?? "").length)) + body + 2.5) * px * 1.42 + 30 < high && high / (px * 1.42) - 11 > body) break; } }
    const cards = options.lay(ask?.options.length ? ask : null, [R[0], R[1], Math.min(R[2], R[0] + 1180 * Math.max(u, 0.8)), R[3]], Math.min(glass.size, 26)); if (cards) R = [R[0], R[1], R[2], R[3] - cards - 6 * u]; glass.foot = onPad && !cards; glass.low = !!cards; glass.lay(R, SIZES[size], base, exact); glass.only = only ? "all" : ask ? (cards ? "question" : "all") : "";
    // ---- the prompt: on the pad, or on the board when it is longer than three lines
    const text = glass.prompt; onPad = pad.fits(text); glass.away = onPad; glass.fold = onPad ? pad.cols : undefined;
    const idle = !on ? "Press Enter to start" : s.gate ? "Waiting for your answer: allow or deny" : s.plan ? "Start the work, or keep planning?" : s.link ? "Open the page, or not?" : s.form ? "Type your answer" : ask ? (ask.options.length ? "Choose above, or type your own answer" : "Type your answer") : visit.id ? `Message Claude, to pass on to ${visit.name}` : busy ? "Message Claude: it is read at the next step" : harness.idle("Message Claude");
    const told = glass.hint === "thinking" ? "" : glass.hint; // the last line of the board says it already
    glass.update(dt, { idle, shown, still }); pad.update(dt, { text: onPad ? text : "", caret: onPad ? glass.caret : [0, 0], compose: glass.composed, hint: onPad ? told || idle : "The whole prompt is on the board", note: told, on: on && document.hasFocus(), rect: L.pad, shown: Math.max(shown, on ? 0 : 1), still }); tickets.lay(L.rail, u); tickets.over = hover?.over?.startsWith("ticket ") ? hover.over.slice(7) : null; tickets.update(dt, s, shown); options.update(dt, { on: !!cards, hot: keyed?.bar ?? null, chosen: harness.chosen, still, shown });
    door.update(dt); door.place(on && shown > 0.5 && !menu.open ? L.door : null, "under"); // over it hangs the weekly limit
    // ---- the picture, and the plates on it
    const share = rest ? 1 - Math.exp(-rest / 14) : null, used = depth.known ? depth.used : null; controls.lay(L); controls.update(dt, s, { used, rest: share, over: menu.open ? null : hover, keyed: keyed?.card, again, shown, leaving: work.leaving, visiting: visit.id, order, now, warn: WARN });
    const session = s.session, facts = menu.open ? [[session.folder?.split("/").pop(), session.branch, session.cost !== undefined && `$${session.cost.toFixed(2)}`, short(s.loadout.modelId ?? s.loadout.model ?? "")].filter(Boolean).join("  ·  "), [used !== null && `Context ${pct(used)} used`, s.tokens && s.window && `${kilo(s.tokens)} of ${kilo(s.window)} tokens`, s.known.mana && `5 h: ${pct(s.mana)} left`, s.known.week && `7 d: ${pct(s.week)} left`].filter(Boolean).join("  ·  ")].filter(Boolean) : []; menu.update(L, { title: { sessions: "Sessions", agents: "Subagents" }[menu.page] ?? "Menu", facts: menu.page ? [] : facts, items: menu.open ? items() : [], over: hover?.over ?? null, shown });
    work.update(dt, s, { waiting, calm, rest: share, typing: !!input.value }); stage.update(dt, { lit: +ready, here: on && shown > 0 && !veiled(), waiting: wait, calm, rest: share, working: !!busy }); sound.update?.({ pan: s.tools.size ? 1 : 0, sim: s.thinking ? 0.7 : clamp(s.rate / 170), calm: 1 }); lay = { R, exact, cards };
  };
  let compiled = false; const render = () => { if (!compiled) { compiled = true; renderer.compile(paper.scene, paper.camera); } renderer.clear(); stage.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(paper.scene, paper.camera); };
  resize(); glass.write(""); update(0); update(0.02);
  return {
    parts: { renderer, drag, depth }, update, render, begin, pace, sound, glass, tickets, pad, options, controls, menu, visit, stage, work, harness, canAlways, inside: [paper.scene, paper.camera], camera: paper.camera, get places() { return L; }, get lay() { return lay; }, get hover() { return hover; }, get keyed() { return keyed; }, get shown() { return shown; },
    dispose() { door.dispose(); clearTimeout(timer); offHear(); offDepth(); offVisit(); for (const n of ["pointerdown", "pointerup", "click"]) root.removeEventListener(n, onOther, true); for (const [o, n, f, x] of pairs) o.removeEventListener(n, f, x === true); removeEventListener("resize", onResize); drag.dispose(); harness.dispose(); sound.dispose(); work.dispose?.(); stage.dispose(); paper.dispose(); renderer.dispose(); root.replaceChildren(); },
  };
}
