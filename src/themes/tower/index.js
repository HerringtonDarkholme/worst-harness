// The Tower: a night watch at the desk of a mage. The conversation stands in the air of the window, what you type is written in the book, and
// the great candle is the context: it burns down and is only replaced by a compaction. This file directs; the room, the desk and the score live next door.
import * as THREE from "three";
import { createCursor } from "../../engine/cursor.js";
import { createDoor, around } from "../../engine/door.js";
import { createDrag } from "../../engine/drag.js";
import { createHarness } from "../../engine/harness.js";
import { createHeading } from "../../engine/heading.js";
import { createPair } from "../../engine/pair.js";
import { createVisiting } from "../../engine/visiting.js";
import { createSize } from "../../engine/size.js";
import { createSound, loudness } from "../../engine/sound.js";
import { createText } from "../../engine/text.js";
import { weave } from "../../engine/weave.js";
import { createDepth, WARN } from "../abyss/depth.js";
import { createCasts } from "./casts.js";
import { createCompany } from "./company.js";
import { createDesk, HAND } from "./desk.js";
import { createTouch } from "./touch.js";
import { createKnights } from "./knights.js";
import { answer } from "./mark.js";
import { createMagic } from "./magic.js";
import { omen, score } from "./music.js";
import { createPower } from "./power.js";
import { story } from "./score.js";
import { createStudy } from "./study.js";
import { swap } from "./swap.js";

// The words are laid over the finished picture, so these are the colours that reach the eye. Replies are warm white, notes a step quieter but never grey.
const INK = { you: "#ffc56b", say: "#fff8ea", tool: "#f3e7d0", dim: "#e8d9b8", ask: "#ffd27a", option: "#fff8ea", code: "#c3e2f7", warn: "#ffbe78", ok: "#a9ee9f", add: "#a9ee9f", bad: "#ffa08c", cut: "#ffa08c" };
const PLATE = { fill: "rgba(12,8,6,.40)", tag: "#5a2f0f", name: "#ffe3a8", text: "#fdf1da", note: "#e3d2ac", run: "#ffb75e", ok: "#a9ee9f", bad: "#ffa08c", ask: "#ffd48a", off: "#c9bca4", skill: ["#1c5a50", "#e6fff4"] };
const SMALL = 0.72, LONG = 90 * 0.5; // small letters as a share of the normal ones; the longest line of small prose, in sizes of the letter
const PAGE = 1160, LINE = 130; // the height of the sheet, and what the line over a visited conversation takes of it
const BLOCK = { x: -0.02, y: 1.475, z: -3, w: 2.98, h: 1.33 }, DESK = 0.69, /* below this part of the window the desk begins */ WAKING = { candle: 0.15, sconce_1: 0.5, lamp: 0.8, sconce_2: 1.1, hearth: 0.9, brazier: 1.3 }; // the words in the window, and when each flame is lit, in seconds
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x) => Math.min(1, Math.max(0, x)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

let timer = 0;
export function mount({ root, game }) {
  root.innerHTML = `<div class="live" aria-live="polite"></div><textarea class="prompt" aria-label="Message to the agent" spellcheck="false" autocomplete="off"></textarea>`;
  const live = root.querySelector(".live"), input = root.querySelector("textarea"); live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"; input.style.cssText = "position:absolute;left:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;resize:none";
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" }); root.prepend(renderer.domElement); renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, study = createStudy({ renderer, weave, still }), { scene, camera, set, world, flames } = study, sound = createSound(score), speak = (type, more) => sound.event({ type, ...more });
  const letters = (down) => { const t = createText({ swap, colors: INK, panel: PLATE, marks: { answer }, size: [71, 65], page: [2600, down], halo: "rgba(3,4,9,.98)", glow: 1, fade: [0.95, 1], words: { face: HAND, weight: 600, scale: 1.20 } }); t.mesh.children[0].visible = false; t.mesh.material.map.colorSpace = THREE.NoColorSpace; return t; }, over = new THREE.Scene(), glass = createPair({ own: letters(PAGE), guest: () => dressed(letters(PAGE - LINE)), add: (m) => over.add(m) }), heading = createHeading({ back: "#ffcf8a", over: "#ffffff", name: "#fff3dc", soft: "#d8c4a4", rest: "#eadcc4", ground: "8,6,10", face: HAND, color: 1 }); heading.mesh.material.map.colorSpace = THREE.NoColorSpace; over.add(heading.mesh); glass.mesh.position.set(BLOCK.x, BLOCK.y, BLOCK.z); glass.mesh.scale.set(BLOCK.w, BLOCK.h, 1);
  const magic = createMagic({ scene, gleam: study.gleam }), knights = createKnights({ study, say: speak, still }), desk = createDesk({ study, root, knights, say: speak }), touch = createTouch(study.set), casts = createCasts({ study, magic, desk, knights, world, say: speak, still }), wax = createDepth(), joys = weave.bag(2), power = createPower({ magic, gem: desk.at("gem"), still, strike: () => { dawn = 1; casts.triumph(); } }); const cue = power.cue; omen.on = cue; /* kept by itself: guard.js puts its own function in place of this one */
  let width = 1, height = 1; const resize = () => { width = root.clientWidth; height = root.clientHeight; study.resize(width, height); desk.resize(width, height); measure(); }, measure = () => { magic.u.uPx.value = (height * renderer.getPixelRatio()) / 2 / Math.tan((camera.fov * Math.PI) / 360); renderer.getDrawingBufferSize(magic.u.uSize.value); }, onResize = () => { resize(); render(); }; addEventListener("resize", onResize);

  let now = 0, started = null, drag = null, at = null, grabbed = null, hover = null, stale = 0, manual = null, want = 0, hold = 0, read = 0, shown = 0, since = null, again = false, low = false, quietFor = 0, calm = 0, room = 0, fire = 0.15, dawn = 0, rest = 0, sand = 0, haste = false, count = 0, sent = null, hunt = 0; const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), seen = new Map();
  // ---- the logbook: what has been met up here
  const met = (what) => { if (!seen.has(what)) seen.set(what, new Date()); }, clock = (d) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), showLog = () => { const W = { still: "a quiet night", broken: "torn cloud and moonlight", flurry: "light snow", gale: "a gale", clear: "a clear sky", fog: "fog in the valley", lights: "lights in the north" }; harness.say("dim", `Logbook. Outside: ${W[world.spell] ?? world.spell}.`); if (!seen.size) harness.say("dim", "Nothing else to report yet."); for (const [w, t] of seen) harness.say("dim", `${clock(t)}  ${w}`); glassFocus(8); };
  const company = createCompany({ study, speak, met, say: (t) => { harness.say("dim", t); glassFocus(5); }, still });
  // ---- the prompt: short ones stand on the page, in large ink; long ones, and what does not fit there, in the window
  let mark = [0, 0], note = ""; const tip = V(); function dressed(t) { const noted = t.note, composed = t.compose, spot = t.spot; t.note = (x) => { note = x; noted(x); }; t.compose = (a, b) => { mark = [a, b]; composed(a, b); };
  t.spot = () => { if (!t.fold || !desk.pen) return spot(); const [u, v] = desk.pen, on = (k) => study.onPage(u, v + k, tip).project(camera).clone(), a = on(-0.04), b = on(0.14); return { x: a.x, y: a.y, high: Math.abs(b.y - a.y) }; }; return t; } dressed(glass.own);

  const glassFocus = (s) => { want = 1; hold = s; }, live_ = (e) => !e.replay, nearer = (e) => { hunt = Math.min(1, (e.checks ?? 1) / 3); };
  const effects = {
    reset() { power.cue(null); casts.clear(); knights.home(); since = null; hunt = 0; }, choices(e, s) { desk.offer(s.choices, s.loadout); }, loadout(e, s) { desk.offer(s.choices, s.loadout); for (const n of ["mode", "model", "effort", "haste"]) if (e[n] !== undefined) drag?.settled(n); if (e.haste !== undefined && e.haste !== haste) { haste = e.haste; sand = 0; set.hourglass(); speak("sand"); } },
    prompt(e) { if (live_(e)) { sent = { text: e.text, t: 0 }; since = now; } },
    tool(e) { if (e.kind === "skill") { if (live_(e) && !e.by && e.detail) casts.take(e.detail.split(" ")[0]); return; } casts.start(e); }, scry(e) { casts.start(e); }, "tool.end"(e) { casts.done(e); }, diff(e) { casts.done(e, "edit"); }, "tool.progress"(e) { casts.pulse(e); }, "tool.error"(e) { casts.fail(e); if (live_(e) && !e.by) casts.breach(0.7); }, denied(e) { casts.fail(e); if (live_(e)) casts.denied(); },
    "spell.start"(e) { if (live_(e)) casts.chant(e); }, "spell.end"(e) { if (live_(e)) { const ok = e.ok && !/failed/.test(e.detail ?? ""); casts.chantEnd(e.id, ok); if (!ok) casts.breach(1); } }, "minion.start"(e, s) { if (!live_(e)) return; knights.sync(s.minions); study.knights.forEach((_, i) => { if (knights.at(i) === e.id) desk.tell(i, 5); }); }, "minion.end"(e) { knights.end(e.id, e.ok !== false); }, "minion.update"(e) { if (!live_(e)) return; knights.nod(e.id); study.knights.forEach((_, i) => { if (knights.at(i) === e.id) desk.tell(i, 2.5); }); },
    "gate.ask"() { again = false; }, "gate.answer"(e) { desk.flick("answer", { choice: e.choice }); set.heat(e.choice === "deny" ? "seal_deny" : "seal_allow", e.choice === "deny" ? [0.9, 0.1, 0.03] : [0.1, 0.9, 0.2], 1.4); }, "plan.end"(e) { desk.flick("answer", { choice: e.ok ? "allow" : "deny" }); }, "ask.answer"(e) { if (e.index !== undefined) desk.take(e.index); },
    ship(e) { if (live_(e)) casts.ship(e.kind); }, memory(e) { if (live_(e)) casts.memory(); }, retry(e) { if (live_(e)) casts.retry(); }, swap(e) { if (live_(e)) casts.swap(); }, interrupt(e, s) { casts.stop(); for (const id of [...casts.chants.keys()]) if (!e.keep?.includes(id)) casts.chantEnd(id, true); knights.sync(s.minions); },
    "rest.start"(e) { if (live_(e)) { rest = 0.001; casts.turnLeaf(-1); } }, "rest.end"(e) { if (!rest) return; rest = -4; casts.turnLeaf(); const p = V(-0.75, 1.05, -1.16); magic.dust({ n: 60, at: p, spread: { x: 0.05, y: 0.1, z: 0.05 }, vel: V(0, 0.22, 0), speed: 0.08, color: [1, 0.6, 0.2], power: 1.5, size: 0.0032, life: 1.8, rise: 0.04, swirl: 0.05, late: 0.7 }); },
    "goal.set"() { hunt = 0.12; }, "goal.check"(e) { nearer(e); if (live_(e)) { world.beast.scare = 1; study.jolt(0.15); } }, "goal.end"(e) { hunt = 0; if (e.met && live_(e)) { power.goal(sound.on && loudness.on && score.music ? 1 : 0); /* the music answers within a beat, and then the light follows it */ met("The beast went back under the mountain."); } },
    "quest.end"(e) { if (e.ok && live_(e)) delight(1); }, "turn.end"(e) { if (live_(e)) company.turn(); const long = since === null ? 0 : now - since; since = null; if (!live_(e)) return; if (e.reason === "error") casts.breach(1); else if (e.reason !== "interrupted" && long && !dawn) delight(clamp(Math.log2(Math.max(1, (e.seconds ?? long) / 8)) / 6 + Math.min(0.2, (e.files ?? 0) * 0.05))); }, "turn.start"() { since = now; },
  };
  const burns = { sconce_1: 0, sconce_2: 0, lamp: 0 }; let joyed = -99; const delight = (size) => { if (now - joyed < 5 || power.on) return; joyed = now; casts.joy(joys(weave.dice("tower joy", ++count), [["gold", 1], ["bells", 0.9], ["candles", 1], ["star", world.now.cloud < 0.5 ? 0.8 : 0]]), size); };
  const visiting = createVisiting({ game, glass, input, harness: () => harness, focus: glassFocus, turned: () => fresh() });
  const size = createSize("tower: text", () => { glass.hold(); fresh(); });
  const harness = createHarness({ game, input, glass, live, sound, effects, visit: visiting.door, local: { "/log": showLog, "/text": size.toggle },
    offers: [
      { what: "Text size", how: "Normal or small", command: "/text", keys: "skin:text", says: "normal or small text" },
      { what: "A subagent", how: "The knights on the desk: point at one for its name, click for its conversation" }, { what: "Read closer", how: "The words come nearer, or go back", keys: "skin:look", run: "skin:look" }, { what: "Logbook", how: "What was seen this night. Also the last button of the box", command: "/log", says: "what was seen this night" }, { what: "Effort", how: "Pull the bellows at the fire up or down", command: "/effort", keys: ["chat:increaseEffort", "chat:decreaseEffort"], run: () => harness.act("effort") },
      { what: "Permission mode", how: "Turn the brass ring", keys: "chat:cycleMode", run: "chat:cycleMode" }, { what: "Model", how: "Slide the stone in the staff, or click it", command: "/model", keys: "chat:modelPicker", run: "chat:modelPicker" }, { what: "Fast mode", how: "The hourglass", command: "/fast", keys: "chat:fastMode", run: "chat:fastMode" },
      { what: "Compact, undo, diff, plan, tasks, usage", how: "The buttons of the wooden box" }, { what: "Allow or deny", how: "The lines under the request, or the green and the red seal", keys: "=Right, Left" }, { what: "Stop", how: "The bell", keys: "=Esc" }, { what: "Earlier sessions", how: "The three far towers outside: click one" },
      { what: "Context left", how: "The candle: it burns down as the context fills" }, { what: "Usage limits", how: "The blue flasks: large for 5 hours, small for the week", command: "/usage", run: () => harness.act("usage") }, { what: "Tool servers", how: "The keys on the right" }, { what: "Sound", how: "The hanging lamp: on or off. /sound 40 is quieter", command: "/sound", run: () => harness.act("sound"), says: "sound on or off, or how loud: 0 to 100" }, { what: "Folder, branch, pull request", how: "The left page of the book" }, { what: "The scrying bowl", how: "On the left: leads to a random theme. Right click: choose one" },
    ],
    words: { pick: "Press a number, or take a card.", start: (name) => `The watch begins: ${name}.` },
    view: { focus: glassFocus, hold: (s) => { hold = s; }, release: () => { want = 0; }, look: () => { manual = (manual ?? (read > 0.5 ? 1 : 0)) ? 0 : 1; }, text: size.toggle }, flick: (name, payload) => { desk.flick(name, payload); if (name === "haste") set.swing("hourglass", 0.2); } });
  visiting.ready(); const fresh = () => { stale ||= 0.2; }, offFresh = game.on((e, s) => { wax.on(e, s); fresh(); });
  const begin = () => { if (started !== null) return; started = 0; sound.start(story(game)); speak("light"); glass.clear(); glass.note(""); timer = setTimeout(() => game.act("fight"), 1800); input.focus(); };

  // ---- the hand: what it is on, what it does, what it holds
  const pick = (e) => { mouse.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2); ray.setFromCamera(mouse, camera); if (heading.pick(ray)) return { name: "visit", payload: { id: null }, over: "back", cursor: "press", hint: "" }; return glass.pick(ray) ?? desk.pick(e.clientX, e.clientY, game.state); };
  const use = (c) => { if (!c?.name) return; const own = { log: showLog, cat: company.stroke, duck: company.listen, page() {}, help() { harness.act("help"); } }[c.name]; if (own) { desk.flick(c.name); if (c.name === "log") speak("hand.press"); return own(); } harness.act(c.name, c.payload); again = !!game.state.gate?.careful && c.payload?.choice === "allow"; };
  const cursor = createCursor(root), look = () => { stale = 0; if (drag.held) { hover = null; return cursor.show(grabbed, true); } hover = started !== null && at ? pick(at) : null; cursor.show(started !== null ? hover : { name: "begin" }); };
  const onMove = (e) => { at = { clientX: e.clientX, clientY: e.clientY }; look(); study.look((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2, !!hover || e.clientY > height * DESK); }, onLeave = () => { at = null; look(); }, onClick = (e, on) => { if (started === null) return begin(); use(on === undefined ? pick(e) : on); input.focus(); }, onWheel = (e) => { speak("hand.roll"); glass.scroll(-e.deltaY / 40); manual = 1; fresh(); }, onInput = () => { quietFor = 0; harness.typed(); visiting.typed(true); };
  const onKey = (e) => { if (started === null) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); begin(); } return; } quietFor = 0; fresh(); if (visiting.key(e)) return e.preventDefault(); if (harness.key(e)) e.preventDefault(); visiting.typed(false); };
  addEventListener("keydown", onKey); input.addEventListener("input", onInput); root.addEventListener("pointermove", onMove); root.addEventListener("pointerleave", onLeave); root.addEventListener("wheel", onWheel, { passive: true });
  drag = createDrag({ root, pick: (e) => { study.press(); return (grabbed = started !== null ? pick(e) : null); }, tap: (e, on) => { onClick(e, on); stale = 0.01; }, act: (name, payload) => { speak("set"); harness.act(name, payload); }, notch: (name, index) => speak("hand.step", { index, name }), move: (h) => { desk.hold(h); if (!drag.held) { stale = 0.01; return; } cursor.show(grabbed, true); }, scroll: (y) => { speak("hand.roll"); glass.scroll(y / 26); manual = 1; } });

  let compiled = false; const render = () => { if (!compiled) { compiled = true; renderer.setRenderTarget(study.finish.film.picture); renderer.compile(scene, camera); renderer.setRenderTarget(null); renderer.compile(over, camera); for (const c of desk.cards) renderer.initTexture(c.map); } measure(); study.render(); const was = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(over, camera); renderer.autoClear = was; };
  const door = createDoor((name) => harness.act(name)), BOWL = desk.at("bowl").clone(); // the way out: the scrying bowl shows other places
  const update = (dt) => {
    now += dt; const s = game.state, on = started !== null, cut = s.connection === "lost" || s.connection === "ended", waiting = harness.waiting, busy = s.working || s.spells.size || s.minions.size; if (on) started += dt; harness.update(dt); visiting.update(); { const of = visiting.id ? 1 - LINE / PAGE : 1, line = on ? visiting.line : null; glass.mesh.scale.set(BLOCK.w, BLOCK.h * of, 1); glass.mesh.position.set(BLOCK.x, BLOCK.y - (BLOCK.h * (1 - of)) / 2, BLOCK.z); heading.set(line && { ...line, color: "#8fd0ff" }, hover?.over === "back"); if (line) { const h = (BLOCK.h * LINE * 0.94) / PAGE, w = Math.min(BLOCK.w, h * heading.shape); heading.mesh.scale.set(w, w / heading.shape, 1); heading.mesh.position.set(BLOCK.x - BLOCK.w / 2 + w / 2, BLOCK.y + BLOCK.h / 2 - h / 2, BLOCK.z); } } drag.update(dt); wax.update(dt); if (stale && (stale -= dt) <= 0) look();
    if ((hold -= dt) < 0 && !waiting) want = 0; read = damp(read, manual ?? (on ? want : 0), 2.2, dt); if (manual === 0 && !want) manual = null; shown = damp(shown, s.rate, 3.2, dt); quietFor = busy || waiting || !on ? 0 : quietFor + dt;

    // ---- light: every flame is lit by itself, and goes out when the line is lost. A compaction lets the fire burn low, then feeds it
    const lit = (n) => (on && !cut && started > WAKING[n] ? 1 : 0), resting = rest > 0; if (resting) rest += dt; else if (rest < 0) rest = Math.min(0, rest + dt); const deep = resting ? smooth(0, 2.5, rest) : 0, fed = rest < 0 ? smooth(0, 1, -rest / 2) : 0; magic.begin(dt); const gather = power.update(dt), low_ = (1 - 0.75 * gather.sink) * (1 - 0.8 * gather.dark);
    casts.update(dt, { skills: s.skills, thinking: s.thinking }); const boost = study.boost * (still ? 0.6 : 1), glow = casts.light * (1 + boost); for (const n of ["sconce_1", "sconce_2", "lamp"]) flames[n].power *= (burns[n] = damp(burns[n], lit(n), lit(n) ? 3.2 : 9, dt)) * (1 - 0.55 * deep) * low_;
    flames.candle.power = damp(flames.candle.power, lit("candle") * Math.max(0.2, low_) * (resting ? 0.12 + 0.88 * (1 - deep) : 1), lit("candle") && gather.dark < 0.1 ? 3.2 : 9, dt); room = damp(room, lit("hearth") * (1 - 0.72 * deep), 1.4, dt); fire = damp(fire, lit("brazier") ? (1 - 0.8 * deep) * (1 + 0.9 * fed + 0.6 * boost) : 0.12, 1.6, dt); dawn = dawn > 0 ? Math.max(0, dawn - dt / 11) : 0; const sun = dawn ? smooth(0, 0.12, 1 - dawn) * smooth(0, 0.45, dawn) : 0;
    const L = study.light; L.candle = glow * (deep ? 1 - 0.4 * deep : 1) * low_; L.flames = glow * (1 - 0.5 * gather.dark); L.hearth = Math.max(0.05, room) * (1 + boost * 0.6) * (1 - 0.5 * gather.sink) * (1 - 0.75 * gather.dark); L.cold = (1 + sun * 0.9 + (on ? 0 : 0.12)) * (1 - 0.35 * gather.dark); L.mana = (0.3 + 0.7 * clamp((started ?? 0) - 1)) * (1 + 0.9 * gather.glow) * (1 - 0.7 * gather.dark); L.quill = on && !cut && started > 1.4 ? undefined : 0;

    // ---- context: the candle. It only grows again after a compaction
    if (wax.jump()) set.candle(1 - wax.target, true); else if (!resting) set.candle(wax.known ? 1 - wax.target : 1); if (wax.known && wax.used > WARN && !low) { low = true; casts.retry(); } else if (!wax.known || wax.used < WARN - 0.05) low = false; if (resting) magic.circle({ at: V(-0.75, 0.905, -1.16), normal: V(0, 1, 0.12), size: 0.115, color: [1, 0.5, 0.14], power: 0.8 * deep, spin: rest * 0.5, fill: 1 - Math.exp(-rest / 6), seed: 9, sides: 5, runes: 24 });
    if (haste && (sand += dt) > 88) { sand = 0; set.hourglass(); }

    // ---- the page and the quill. Your own words first; when there are none, the agent's hand runs on
    if (sent) { sent.t += dt; if (sent.t < 0.03) desk.burn(1); if (sent.t > 0.5 || glass.prompt) { if (!sent.turned) { sent.turned = true; casts.turnLeaf(); } if (sent.t > 0.75 || glass.prompt) sent = null; } }
    const idle = !on ? "press Enter to light the candles" : waiting ? (s.gate ? "a reason, if you deny" : s.ask ? "your answer" : "waiting for you") : busy ? "" : harness.idle("write a command"), mine = glass.prompt || sent?.text || "", onPage = on && !cut && (glass.prompt ? desk.fits(glass.prompt) : !note && idle.length < 36); glass.away = onPage; glass.fold = onPage && glass.prompt ? desk.page.cols : undefined;
    if (casts.fire && !mine) desk.burn(0.10 + 0.05 * Math.sin(now * 17)); { const at = mine ? desk.pen : null; set.quill(...(at ?? [0.72, 0.44]), casts.fire ? 1.4 : at ? 0.35 : clamp(shown / 150), at && desk.lines > 1 ? 1 : 0); }
    touch.update(hover, still); desk.update(dt, s, { text: mine, caret: glass.prompt ? glass.caret : [mine.length, mine.length], compose: mark, typing: !!glass.prompt, hint: onPage ? idle : "", foot: on && !cut && !waiting, over: hover, marked: harness.marked ?? null, waiting: !!waiting, chosen: harness.chosen, again, lit: on ? 0.25 + 0.75 * clamp(started - 0.8) : 0.25, surge: boost, fire, lamp: magic.lamp }); magic.flush();

    camera.updateMatrixWorld(); door.update(dt); casts.gaze = door.heat; casts.asks = door.hint; door.place(on ? around(camera, BOWL, 0.078, root.clientWidth, root.clientHeight, 0.5) : null);

    // ---- company
    knights.sync(s.minions); knights.leisure(quietFor > 150 && !still); if (quietFor > 150) met("Two knights went for a walk."); if (quietFor > 60 && new Date().getHours() === 3 && !seen.has("Somebody put the books back in order.")) { met("Somebody put the books back in order."); casts.memory(); } knights.update(dt);
    // ---- outside: the beast grows uneasy with the work, comes nearer to a goal, and hides from the dawn
    const b = world.beast, stir = { battle: 0.35, peril: 0.75, finale: 0.6, council: 0.1 }[s.act] ?? 0; b.scare = Math.max(0, (b.scare ?? 0) - dt / 5); b.uneasy = damp(b.uneasy, Math.max(stir, b.scare, hunt), 0.8, dt); b.eyes = damp(b.eyes, dawn ? 0 : 0.4 + 0.5 * hunt + 0.6 * b.scare, 1.2, dt); b.rise = damp(b.rise, dawn ? 0 : hunt, 0.5, dt);
    const past = s.sessions.filter((x) => !x.current); for (let i = 0; i < 3; i++) world.session[i] = damp(world.session[i], on && past[i] ? (hover?.tower === i ? 1 : 0.5) : 0, 4, dt);
    calm = damp(calm, glass.area.top > 0.12 || !on ? 1 : 0.55, 2, dt); world.calm = calm * (1 - 0.35 * sun); world.words.set(damp(world.words.x, (BLOCK.x + BLOCK.w * (glass.area.right - 0.5)) / 3, 3, dt), damp(world.words.y, (BLOCK.y - 1.22 + BLOCK.h * (glass.area.top - 0.5)) / 3, 3, dt));

    const wide = Math.tan((camera.fov * Math.PI) / 360), zoom = THREE.MathUtils.clamp((1080 * (wide / 0.525)) / height, 0.86, 1.6), px = THREE.MathUtils.lerp(71, 65, read) * zoom, little = size.of((px * BLOCK.h * height) / (PAGE * 6 * wide), SMALL); glass.column = size.small ? Math.round((LONG * px * little) / 8) * 8 : 0; glass.update(dt, read, idle, zoom, little); study.finish.words(glass.mesh, camera, dt, (glass.row * 1.42) / 1160);
    { const { area } = glass, corner = (x, y) => tip.set(x, y, 0).applyMatrix4(glass.mesh.matrixWorld).project(camera), w = magic.u.uWords.value; corner(-0.5, -0.5); w.x = tip.x * 0.5 + 0.5; w.y = tip.y * 0.5 + 0.5; corner(area.right - 0.5, area.top - 0.5); w.z = tip.x * 0.5 + 0.5; w.w = tip.y * 0.5 + 0.5; const [x0, y0, x1, y1] = desk.rect("parchment"); magic.u.uPaper.value.set(x0 / width, 1 - y1 / height, x1 / width, 1 - y0 / height); }
    company.update(dt, { quiet: on && !visiting.id && !cut && !waiting && !resting && !drag.held && !harness.listed, over: hover?.thing ?? null });
    study.update(dt); sound.update?.({ fire, wind: world.wind, chants: s.spells.size, focus: !!waiting, uneasy: b.uneasy });
  };
  resize(); desk.offer(game.state.choices, game.state.loadout); for (const f of Object.values(flames)) f.power = 0; set.candle(1, true); glass.write(""); update(0);
  return { parts: { power, visiting, heading, renderer, harness, glass, drag, casts, wax, desk, company, knights, study, sound }, rehearse() { study.world.again(); }, update, render, begin, pace: study.pace, film: study.finish.film, inside: [scene, camera], study, desk, casts, knights, glass, sound, camera, dispose() { if (omen.on === cue) omen.on = null; door.dispose(); visiting.dispose(); heading.dispose(); glass.dispose(); offFresh(); clearTimeout(timer); root.removeEventListener("pointermove", onMove); root.removeEventListener("pointerleave", onLeave); root.removeEventListener("wheel", onWheel); drag.dispose(); harness.dispose(); sound.dispose(); removeEventListener("keydown", onKey); removeEventListener("resize", onResize); desk.dispose(); study.dispose(); renderer.dispose(); root.replaceChildren(); } };
}
