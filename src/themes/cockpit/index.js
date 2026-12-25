import * as THREE from "three";
import { breath } from "../../engine/breath.js";
import { createDoor } from "../../engine/door.js";
import { createFilm, createPace, target } from "../../engine/film.js";
import cabinModel from "../../../assets/cabin/cabin.glb";
import { clip } from "../../engine/tale.js";
import { doingOf, stateOf } from "../../engine/agents.js";
import { createGaze } from "../../engine/gaze.js";
import { createHarness } from "../../engine/harness.js";
import { titled } from "../../engine/names.js";
import { createPair } from "../../engine/pair.js";
import { createSize } from "../../engine/size.js";
import { createSound } from "../../engine/sound.js";
import { createText } from "../../engine/text.js";
import { AT, hiddenTop } from "./top.js";
import { createVisit } from "../../engine/visit.js";
import { createBoot } from "./boot.js";
import { loadCabin } from "./cabin.js";
import { createCasts } from "./casts.js";
import { createCrew } from "./crew.js";
import { buildExterior, cabinEnvironment } from "./exterior.js";
import { REAL } from "./world/toy.js";
import { createHands } from "./hands.js";
import { createHeading } from "../../engine/heading.js";
import { createLift } from "./lift.js";
import { buildInterior } from "./interior.js";
import { createRace } from "./race.js";
import { score } from "./score.js";
import { createScreen } from "./screen.js";
import { FINISH } from "./shaders.js";
import { createSignals } from "./signals.js";
import { swap } from "./swap.js";
import { createTraffic } from "./traffic.js";
import { createTruck } from "./truck.js";
import { createTunnel } from "./tunnel.js";
import { answer } from "./mark.js";

let cabin = null; export const prepare = async () => { cabin = await loadCabin(cabinModel); }; // read before the first frame, and again for another visit: the car moves its parts
const V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const SMALL = 0.74, LINE = 90 * 0.6; // small letters as a share of the normal ones; the longest line of small prose, in sizes of the letter
const PAGE = 1400; // the height of the words, for a width of 2600
const DRIVE = { eye: V(0.08, 1.19, 0.36), look: V(0.08, 1.256, -1), fov: 50 }, READ = { eye: V(0.08, 1.195, 0.34), look: V(0.08, 1.2325, -1), fov: 49.5 };

export async function mount({ root, game }) { // in pieces: see engine/breath.js
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.1 : 1, sound = createSound(score);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.domElement.setAttribute("aria-hidden", "true"); root.append(renderer.domElement);
  const input = document.createElement("textarea"); input.id = "prompt"; input.setAttribute("aria-label", "Message the agent"); input.spellcheck = false; const live = document.createElement("div"); live.className = "transcript"; live.setAttribute("aria-live", "polite"); root.append(input, live);
  await breath(); const env = cabinEnvironment(renderer), outRT = target(2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), rearRT = target(2); rearRT.setSize(852, 190);
  await breath(); const out = await buildExterior(env); await breath(); const car = buildInterior(env, outRT.texture, rearRT.texture, cabin), lines = (down) => createText({ swap, page: [2600, down], marks: { strong: "#e8dcc6", answer } }), /* heavy letters shine more: a step darker they are as bright as the others */ glass = createPair({ own: lines(PAGE), guest: () => lines(PAGE - 130), add: (m) => car.scene.add(m) }), heading = createHeading(); car.scene.add(heading.mesh);
  Object.defineProperty(glass, "update", { configurable: true, writable: true, enumerable: true, value: (...a) => (glass.visiting ? glass.guest : glass.own).update(...a) }); // of its own, not passed on: so the guard finds it, and the words get their turn also when a frame breaks off before them
   car.offer(game.state.choices, game.state.loadout); out.addBonnet(cabin.bonnet);
  await breath(); const traffic = createTraffic(out), { me } = traffic, tell = (type, more) => sound.event({ type, ...more }); await breath(); const signals = createSignals({ out, sound: tell, calm }), { ramp } = signals, casts = createCasts({ rig: out.rig, traffic });
  const hit = (k, slow = 0) => { shake = Math.max(shake, k); if (calm === 1) slowFor = Math.max(slowFor, slow); }, crew = createCrew({ out, traffic, ramp, calm, tick: () => tell("relay") }), truck = createTruck({ out, traffic, ramp, hit, sound: tell, calm }), race = createRace({ out, traffic, crew, ramp, hit, sound: tell, calm }), tunnel = createTunnel({ out, casts, sound: tell, calm });
  // `camera` sits in the cabin. `view` is the same eye out on the road, and moves across it with our car, as the mirror does.
  await breath(); const boot = createBoot({ calm, on: (first) => tell("screen.wake", { first }) }), screen = createScreen({ renderer, out, me, crew, calm, boot }); car.screen(screen.map); car.lift(0, 0);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.02, 1500), view = camera.clone(), rear = new THREE.PerspectiveCamera(17, 852 / 190, 0.5, 700); rear.userData.back = true; rear.position.set(0.4, 1.35, 2.4); rear.lookAt(0.9, 0.95, 40); view.layers.enable(2); view.layers.enable(REAL); rear.layers.enable(REAL); out.nose.add(view, rear);
  const film = createFilm(renderer, { glow: { strength: 0.26, radius: 0.55, threshold: 1.15 }, ...FINISH });
  let ratio = 1, width = 1, height = 1; const pacer = createPace(() => resize()); const resize = () => { width = root.clientWidth; height = root.clientHeight; ratio = pacer.ratio(width, height); renderer.setPixelRatio(ratio); renderer.setSize(width, height); film.setSize(Math.round(width * ratio), Math.round(height * ratio)); outRT.setSize(Math.round(width * ratio * 0.7), Math.round(height * ratio * 0.7)); /* it is seen through a wet windscreen, see `mist` there */ camera.aspect = width / height; camera.updateProjectionMatrix(); out.sparks.material.uniforms.uScale.value = outRT.height * 1.2; }; const onResize = () => { resize(); render(); }; addEventListener("resize", onResize);

  // ---------------------------------------------------------------- state of the drive
  const spotA = new THREE.Vector3(), spotB = new THREE.Vector3(), spotC = new THREE.Vector3(); let people = [], now = 0, scroll = 0, speed = 0, power = 0, started = false, read = 0, wantRead = 0, holdRead = 0, manualRead = null, shake = 0, splash = 0, warn = 0, surge = 0, reverse = 0, shown = 0, gantryZ = -260, signsFor = null, hover = null, pace = 1, slowFor = 0, frames = 0, spent = 0, cough = 0, gear = 0, refill = 0, hurt = -99, mode = null, modeFor = 0;
  const jobs = new Set(), after = (t, fn) => jobs.add({ t, fn }), gaze = createGaze(), looking = gaze.head;
  const focus = (seconds) => { wantRead = 1; holdRead = seconds; };
  const boardFor = (ask) => { signsFor = ask; const list = ask ? ask.options.slice(0, 4) : game.state.session.branch ? [game.state.session.branch] : []; out.signs.forEach((s, i) => { s.visible = i < list.length; }); if (ask) { const x = list.length === 2 ? [-1.2, 5] : list.length < 4 ? [-3.6, 1.8, 7.2] : [-5.6, -0.8, 4, 8.8]; list.forEach((o, i) => { out.signs[i].position.x = x[i]; out.paintSign(i, o, `Exit ${i + 1}`); }); } else if (list.length) { out.signs[0].position.x = 6.4; out.paintSign(0, list[0], "branch"); } };

  // ---------------------------------------------------------------- what each agent event does to the drive
  const cast = (e) => {
    race.tool(); const own = !e.by, kind = e.kind === "skill" && !own ? "tool" : e.kind, name = clip((e.detail || "skill").split(" ")[0], 40); casts.start(e.id, kind, { car: crew.cars.get(e.by) ?? null, small: !own, name }); if (!own) return;
    if (kind === "run") surge = Math.max(surge, 0.55); if (kind === "web") out.rig.uBuzz.value = 1;
    if (kind === "skill") { mode = name; modeFor = 2.6; shake = Math.max(shake, 0.16); after(0.75, () => { surge = 1.5; hit(0.22); }); } // launch control: held on the brakes, then let go
  };
  // Things that happen now. A retold event does none of them.
  const moments = {
    prompt() { surge = 0.5; unseen.clear(); }, tool: cast, scry: cast, "tool.progress"(e) { casts.push(e.id); }, "tool.end"(e) { casts.end(e.id); }, diff(e) { if (!casts.end(e.id)) casts.start(undefined, "edit"); },
    "tool.error"(e) { boot.cut(); const hard = (e.by ? 0.35 : 1) * Math.min(1, 0.35 + (now - hurt) / 60); hurt = now; casts.end(e.id, false); splash = hard; hit(hard); warn = 5; }, // the first failure hits hard, one of many is a bump
    denied(e) { casts.end(e.id, false); casts.start(undefined, "denied"); signals.denied(); hit(0.25); },
    "spell.start"(e) { casts.start(e.id, "run", { small: true }); }, "spell.end"(e) { casts.end(e.id, e.ok && !/failed/.test(e.detail ?? "")); surge = Math.max(surge, 1.1); hit(0.2); },
    notice(e) { if (e.level !== "info") { warn = 4; boot.cut(); } }, connection(e) { if (e.state === "lost" || e.state === "ended") { tunnel.abort(); boot.cut(); } },
    "turn.end"(e, s) { if (e.reason === "error") { splash = 0.6; warn = 6; boot.cut(); } casts.drop((c) => s.spells.has(c.id)); }, interrupt(e, s) { warn = 2; hit(0.4); boardFor(null); casts.drop((c) => s.spells.has(c.id)); race.lose(); tunnel.abort(); },
    "gate.answer"(e) { car.flick("answer", e.choice === "deny" ? "deny" : "allow"); }, "ask.answer"() { after(1.4, () => boardFor(null)); }, rewind() { reverse = 1.3; },
    "minion.update"(e) { acted.set(e.id, now); crew.blink(e.id); screen.stir(0.5); }, memory(e) { car.mirror.recall(e.list[0]); }, ship(e) { if (e.kind === "push") signals.push(); else if (e.kind === "pr") signals.fireworks(); else signals.commit(); },
    retry() { cough = 1.3; }, swap() { gear = 1; hit(0.35); after(0.25, () => { surge = 1; }); }, "rest.start"() { tunnel.start(); }, "rest.end"() { tunnel.end(); },
  };
  // Things that are so, told now or retold.
  const facts = {
    reset() { telling = true; crew.reset(); screen.reset(); acted.clear(); ended.clear(); unseen.clear(); race.reset(); truck.reset(); tunnel.reset(); signals.reset(); casts.drop(); warn = splash = shake = 0; manualRead = null; boardFor(null); }, session(e) { if (e.branch !== undefined && !signsFor) boardFor(null); }, choices(e, s) { car.offer(s.choices, s.loadout); }, loadout(e, s) { car.offer(s.choices, s.loadout); for (const k of ["mode", "model", "effort"]) if (e[k] !== undefined) hands.settled(k); }, withdraw() { if (!harness.waiting) boardFor(null); },
    ask(e) { boardFor(e); gantryZ = -60; }, "minion.start"(e, s) { if (!lift.out) retold = telling || !!e.replay; acted.set(e.id, now); crew.join(e, titled(s.stories.get(e.id)) || e.name); screen.stir(); }, "minion.end"(e) { if (!e.replay) { ended.set(e.id, now); if (e.ok === false && !/^stopped\b/i.test(e.result ?? "")) unseen.add(e.id); } acted.delete(e.id); const own = crew.cars.get(e.id); if (own) casts.drop((c) => c.car !== own); /* its calls end with it */ crew.leave(e.id, e.ok !== false, e.replay); screen.stir(); },
    "quest.start"(e) { race.start(e); }, "quest.end"(e) { if (e.replay) return race.reset(); e.heat = race.end(e.ok); if (e.ok) surge = Math.max(surge, 0.5); },
    "goal.set"(e) { truck.set(e.text, 0, e.replay); }, "goal.check"(e, s) { truck.check(s.goal?.checks ?? e.checks ?? 1, e.replay); }, "goal.end"(e) { if (e.replay) return truck.reset(); truck.end(e.met); if (e.met) crew.clear([7.2], 40, -30); },
  };
  const effects = { ...facts, ...Object.fromEntries(Object.entries(moments).map(([k, fn]) => [k, (e, s) => { if (!e.replay) fn(e, s); }])) };
  let telling = false, retold = false; // a story is being told that began before: the screen is only there again, nobody switches it on
  const unseen = new Set(), lift = createLift({ calm, on: (what) => { if (what === "in") retold = false; if (what === "out") screen.warm(); tell(`screen.${what}`); } }); let onScreen = false; // who failed and has not been looked at; the screen in the dash, in or out
  /** The screen by hand: out, also when nobody works, or in. */ const showScreen = () => { retold = false; const out = lift.toggle(); tell(out ? "hand.open" : "hand.close"); if (!out) { unseen.clear(); rove.leave(); } hands.stir(); };
  let tall = 0; const high = (h) => (Math.abs(h - tall) > 2.5 ? (tall = Math.round(h)) : tall); // the head sways: these two are drawn again only when they are really seen larger or smaller
  const acted = new Map(), ended = new Map(); // when each subagent was last heard of, and when it was over
  // ---- the conversation of a subagent takes the place of the main one on the windscreen, see visit.js
  let passing = false; const offFirst = game.on((e) => glass.hear(e)), visit = createVisit({ game, glass, input, harness: () => harness });
  const go = (id) => { if (!id || id === visit.id) return void home(); if (!visit.go(id)) return; unseen.delete(id); passing = false; glass.note(""); focus(4); tell("hand.choose"); }, home = () => { if (!visit.back()) return false; passing = false; glass.note(""); focus(4); tell("hand.back"); return true; };
  const stopOne = () => { const t = visit.story; if (!t || t.over) return false; game.act("stopAgent", { id: t.id }); glass.note(`Stopping ${visit.name}`); return true; };
  const passOn = (add) => { if (harness.searching) return; if (visit.typed(add)) { harness.typed(); if (input.value) { passing = true; glass.note("This goes to the agent, which can pass it on"); } } if (passing && !input.value) { passing = false; glass.note(""); } };
  const unhook = game.on((e, s) => { hands.stir(); if (e.by) acted.set(e.by, now); if (e.quest !== undefined && s.quest) race.progress(s.quest.left); });
  const size = createSize("cockpit: text", () => glass.hold());
  const harness = createHarness({ game, input, glass, live, sound, effects, visit: { get id() { return visit.id; }, go, out: showScreen }, local: { "/text": size.toggle, "/tests": () => lastTests() },
    offers: [
      { what: "Text size", how: "Normal or small", command: "/text", keys: "skin:text", says: "normal or small text" },
      { what: "Read closer", how: "The words come nearer, or go back", keys: "skin:look", run: "skin:look" }, { what: "Effort", how: "Turn the knob in the dash", command: "/effort", keys: ["chat:increaseEffort", "chat:decreaseEffort"], run: () => harness.act("effort") },
      { what: "Permission mode", how: "Slide the display on the left of the knob, or click it", keys: "chat:cycleMode", run: "chat:cycleMode" }, { what: "Model", how: "Slide the display on the right of the knob, or click it", command: "/model", keys: "chat:modelPicker", run: "chat:modelPicker" },
      { what: "Usage, and what changed", how: "Click the stop-watch, or the dial of the changed files" }, { what: "Last test run", how: "Opens its output, as the Tests lamp does", command: "/tests", says: "opens the last test run" }, { what: "Subagents", how: "Brings their screen out of the dash. Click a car to open one, Tab goes through them", command: "/subagents", keys: "skin:agents", says: "brings their screen out of the dash, or puts it away" }, { what: "Compact, undo, diff, plan, tasks and the rest", how: "The words along the dash" }, { what: "Stop", how: "The red key in the strip", keys: "=Esc" }, { what: "Allow or deny", how: "The first two words in the strip while a request waits", keys: "=Right, Left" }, { what: "Earlier sessions", how: "Point at the rear mirror, then click one" }, { what: "The button under the mirror", how: "Leads to a random theme. Right click: choose one" },
    ],
    words: { pick: "Press the exit number, or click its sign.", start: (name) => `Chasing ${name}.` },
    view: { focus, hold: (seconds) => { holdRead = seconds; }, release: () => { wantRead = 0; }, look: () => { manualRead = (manualRead ?? (read > 0.5 ? 1 : 0)) ? 0 : 1; }, text: size.toggle },
    flick(name, payload) { if (name === "resume") car.mirror.overtake(payload?.id); else if (name === "answer") car.flick("answer", payload.choice === "deny" ? "deny" : "allow"); else { car.flick(name); car.panel.press(name); } } });
  /** The run of the tests that the lamp speaks of, open in the conversation. */ const lastTests = () => { const id = game.state.trip.tests?.id; car.panel.press("tests"); if (!id) { tell("hand.refuse"); return glass.note("No tests have run in this session yet"); } if (!glass.settle(id, {})) { tell("hand.refuse"); return glass.note("That run is further back than this page can show"); } focus(6); harness.act("unfold", { id }); };

  const offHear = game.on((e) => { visit.hear(e); glass.hear(null); });

  // ---------------------------------------------------------------- hands on the controls
  const begin = () => { if (started) return; started = true; hands.start(); sound.start(() => game.state); sound.event({ type: "ignite" }); glass.clear(); glass.note(""); after(2.2, () => game.act("fight")); input.focus(); };
  const onKey = (e) => {
    if (!started) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); begin(); } return; } if (e.isComposing || e.keyCode === 229) return; hands.stir(); tunnel.unfold(); if (rove.key(e)) return e.preventDefault();
    if (visit.id && !harness.waiting && !harness.listed && !e.repeat && !e.altKey && !e.metaKey && !e.shiftKey) { // these two stop the main one, who is not on the glass now
      if (e.key === "Escape" && !e.ctrlKey) { e.preventDefault(); return void home(); } if (e.ctrlKey && e.key.toLowerCase() === "c" && input.selectionStart === input.selectionEnd && (stopOne() || game.state.working || game.state.resting)) { e.preventDefault(); tell(visit.story?.over ? "hand.refuse" : "hand.press"); if (visit.story?.over) glass.note("It is over. To stop the agent, go back first (Esc)"); return; }
    }
    if (harness.key(e)) e.preventDefault(); passOn(false);
  };
  // Tab and the arrow keys go through the cars on the screen while the prompt is empty: Enter opens one, Escape or any letter leaves them. What is chosen is said through the prompt, which keeps the keys.
  const rove = (() => {
    const box = document.createElement("div"); box.id = "screen-cars"; box.setAttribute("role", "listbox"); box.setAttribute("aria-label", "Subagents at work"); box.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"; root.append(box); let list = [], at = -1, said = "";
    const fill = () => { const now = [...screen.shown.map((id) => people.find((p) => p.id === id)).filter(Boolean).map((p) => ({ id: p.id, text: `${p.name}, ${p.doing}` })), ...(people.length ? [{ id: "all", text: `Subagents: ${game.state.minions.size} working${screen.more ? `, ${screen.more} not shown here` : ""}. Opens the list` }] : [])], key = JSON.stringify(now), was = list[at]?.id; list = now; if (at >= 0) { at = list.findIndex((x) => x.id === was); if (at < 0) leave(); } if (key === said) return; said = key; box.replaceChildren(...now.map((x, i) => Object.assign(document.createElement("div"), { id: `screen-car-${i}`, textContent: x.text }))); for (const c of box.children) c.setAttribute("role", "option"); };
    const show = () => { const x = list[at]; screen.choose(x?.id ?? null); [...box.children].forEach((c, i) => c.setAttribute("aria-selected", String(i === at))); if (x) { input.setAttribute("aria-controls", box.id); input.setAttribute("aria-activedescendant", `screen-car-${at}`); glass.note(`${x.text}. Enter opens`); } }, leave = () => { if (at < 0) return; at = -1; show(); input.removeAttribute("aria-activedescendant"); input.removeAttribute("aria-controls"); glass.note(""); };
    return { fill, leave, get on() { return at >= 0; }, key(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || !list.length) return false; const free = harness.free && !input.value; if (at < 0) { if (!free || lift.power < 0.5 || !(e.key === "Tab" ? !e.shiftKey && !(game.state.suggest && !game.state.working) : e.key === "ArrowDown")) return false; at = 0; show(); tell("hand.step"); return true; } if (!free) { leave(); return false; }
      const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Tab: e.shiftKey ? -1 : 1 }[e.key]; if (by) { at = (at + by + list.length) % list.length; show(); tell("hand.step"); return true; } if (e.key === "Enter") { const { id } = list[at]; leave(); harness.act(...(id === "all" ? ["agents"] : ["visit", { id }])); return true; } if (e.key === "Shift") return false; leave(); if (e.key !== "Escape") return false; tell("hand.back"); return true; }, dispose() { box.remove(); } };
  })();
  const onInput = () => { rove.leave(); harness.typed(); passOn(true); }, onWord = () => passOn(true), ray = new THREE.Raycaster(); const mouse = new THREE.Vector2();
  const brake = () => { gaze.press(); boot.cut(); }; root.addEventListener("pointerdown", brake, true);
  const beneath = (e) => { mouse.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2); ray.setFromCamera(mouse, camera); const near = car.pick(ray, camera, [width, height]); onScreen = near?.name === "screen"; if (onScreen) { const p = screen.pick(near.uv); return p.id ? agent(p.id) : { name: "agents", hint: "All subagents", over: "screen" }; } if (near) return near; if (heading.pick(ray)) return { name: "visit", hint: "Back to the main conversation (Esc)", over: "back", payload: { id: null } }; const line = glass.pick(ray); /* a sign that waits for an answer goes before the words in front of it */ if (game.state.ask) { ray.setFromCamera(mouse, view); const i = out.signs.findIndex((s) => s.visible && ray.intersectObject(s).length); if (i >= 0) return { name: "pick", hint: `Exit ${i + 1}`, payload: { index: i } }; } if (line) return line; const id = onRoad(e); return id ? agent(id) : null; };
  const pick = (e) => { const it = beneath(e); gaze.look(mouse.x, mouse.y, !!it?.name); return it; }; // the head follows the pointer, but what can be pressed stands still under it: controls, the screen, a car on the road
  const agent = (id) => { const p = people.find((x) => x.id === id); return p ? { name: "visit", hint: `${p.name}, ${p.doing}`, over: `agent ${id}`, agent: id, payload: { id }, moving: true, cursor: "press" } : null; };
  // The subagent whose car is under the pointer out on the road: the nearest one whose shape on the glass is there.
  const spot = new THREE.Vector3(), onRoad = (e) => { if (read > 0.7 && !visit.id) return null; let best = null; const bend = out.shared.uBend.value; for (const [id, c] of crew.cars) { if (c.way || c.z > -3) continue; const at = (dx, y) => { spot.set(c.g.position.x + dx + bend * c.z * c.z, y, c.z + 2).project(view); return [((spot.x + 1) / 2) * width, ((1 - spot.y) / 2) * height]; }, [x0, y1] = at(-1.05, 0), [x1, y0] = at(1.05, 1.35), px = Math.max(0, 22 - (x1 - x0) / 2), py = Math.max(0, 22 - (y1 - y0) / 2); if (e.clientX > x0 - px && e.clientX < x1 + px && e.clientY > y0 - py && e.clientY < y1 + py && (!best || c.z > best.z)) best = { id, z: c.z }; } return best?.id ?? null; };
  let under = null; // the subagent that the pointer is on, on the display or on the road
  const hands = createHands({ root, begin, find: pick, hold: car.hold, detent: () => tell("hand.step"), swipe: car.mirror.scroll, act(name, payload) { if (name === "lift") showScreen(); else if (name === "tests") lastTests(); else { if (name === "agents") unseen.clear(); harness.act(name, payload); } input.focus(); },
    words(px) { tunnel.unfold(); tell("hand.roll"); glass.scroll(px / 20); manualRead = 1; }, note(c) { const id = c?.agent ?? null; under = id; screen.point(id ?? (c?.name === "agents" ? "all" : null)); if (rove.on && !c) return; glass.note(c ? c.hint : game.state.thinking ? "thinking" : ""); } });
  addEventListener("keydown", onKey); input.addEventListener("input", onInput); input.addEventListener("compositionend", onWord);

  // ---------------------------------------------------------------- every frame
  const eye = DRIVE.eye.clone(), look = DRIVE.look.clone(), white = new THREE.Color(1, 0.96, 0.9), orange = new THREE.Color(1, 0.53, 0.25);
  const door = createDoor((name) => harness.act(name)); // the way out: the button under the mirror
  const update = (real) => {
    
    slowFor -= real; pace = damp(pace, slowFor > 0 ? 0.38 : 1, 9, real); const dt = real * pace, s = game.state; now += dt; for (const j of [...jobs]) if ((j.t -= dt) <= 0) { jobs.delete(j); j.fn(); }
    const cut = s.connection === "lost" || s.connection === "ended", busy = s.working || s.spells.size || s.minions.size, waiting = harness.waiting, cruise = !started || cut ? 0 : waiting ? 14 : 27 + s.rate * 0.24 + (s.loadout.haste ? 14 : 0) + tunnel.rush * 26; power = damp(power, started && !cut ? 1 : 0, 1.4, dt); cough = Math.max(0, cough - dt); gear = Math.max(0, gear - dt * 1.6);
    surge = damp(surge, 0, 1.5, dt); reverse = Math.max(0, reverse - dt); speed = damp(speed, reverse ? -30 : cruise * (cough ? 0.72 : 1) + (surge + race.surge) * 16, 1.1, dt); scroll += speed * dt; harness.update(dt); hands.update(real);
    if ((holdRead -= dt) < 0 && !waiting) wantRead = visit.id ? 1 : 0; read = damp(read, manualRead ?? (started ? wantRead : 0.35), 2.1, real); if (manualRead === 0 && wantRead === 0) manualRead = null;

    // world
    const u = out.rig, bend = (Math.sin(scroll * 0.0021) * 0.6 + Math.sin(scroll * 0.0009 + 2) * 0.5) * 0.00052, lamps = power * (cough ? 0.3 + 0.7 * Math.abs(Math.sin(cough * 9)) * calm + 0.7 * (1 - calm) : 1) * (1 - gear * 0.4 * calm); u.uScroll.value = scroll; u.uTime.value = now; u.uSpeed.value = speed + 4; u.uBend.value = bend; u.uLights.value = lamps; u.uCar.value = me.x; u.uBuzz.value = Math.max(0, u.uBuzz.value - dt * 1.4) * (calm < 1 ? 0 : 1);
    if (s.resting === false) tunnel.end(); tunnel.update(dt, { speed, waiting }); const dark = tunnel.inside, road = { speed, now, bend, tunnel: dark > 0.5, read, waiting, scroll, quest: s.quest };
    traffic.update(dt, road); crew.point(under ?? harness.marked ?? (rove.on ? screen.chosen : null)); crew.update(dt, { ...road, asks: s.gate?.by ?? null, power: Math.min(1, power * 1.2) }); race.update(dt, road); truck.update(dt, road); casts.update(dt, { skills: s.skills.length, dim: read, power: lamps });
    out.blast.intensity = 0; const boom = truck.light(), bulb = signals.update(dt, road); car.lights.flash.intensity = boom * 9 + (bulb ? out.blast.intensity * 0.006 : 0); car.lights.flash.color.copy(bulb ? white : orange); out.headlight.intensity = 620 * lamps; out.sparks.material.uniforms.uTime.value = now;
    gantryZ += speed * dt * (signsFor ? 0 : 1); if (signsFor) gantryZ = damp(gantryZ, -34, 1.2, dt); else if (gantryZ > 30) gantryZ = -520 - Math.random() * 900; if (dark > 0.1 && !signsFor) gantryZ = -520; out.gantry.position.z = gantryZ;

    // cabin
    const P = clamp(power * 1.1, 0, 1) * (1 - gear * 0.75) * (cough ? 0.55 + 0.45 * Math.abs(Math.sin(cough * 9)) : 1), sweep = started && power < 0.86 ? Math.sin(clamp(power / 0.86, 0, 1) * Math.PI) : 0, aura = u.uAura.value; car.power(P); cabin.material.ambient.color.multiplyScalar(1 + aura * 1.1); shown = damp(shown, Math.max(sweep * 200, s.rate, modeFor > 1.8 ? 190 : 0), 3.2, dt);
    warn = Math.max(0, warn - dt); modeFor = Math.max(0, modeFor - dt); refill = tunnel.flare > 0.9 ? 1 : Math.max(0, refill - dt * 0.6); car.mirror.update(dt, s, hands.over, P);
    car.update(dt, s, { rate: shown, refill, hover: hands.on, warn: warn > 0 && Math.sin(now * 9) > -0.4, tall: high(car.seen("mode", camera, [width, height]).h), working: s.minions.size, asks: people.some((p) => p.asks), failed: unseen.size, out: lift.out, stop: !!busy, decide: { gate: ["Allow", "Deny"], plan: ["Start", "Keep planning"], offer: ["Accept", "Decline"], link: ["Open", "Refuse"] }[harness.decide] ?? null, still: calm < 1, busy: (!!busy || modeFor > 0) && !waiting, status: cut ? "Connection lost" : !started ? "Off" : waiting ? "Waiting for you" : modeFor > 0 ? mode : tunnel.active && s.resting ? "Compacting" : s.retry ? "Trying again" : s.thinking ? "Thinking" : busy ? "Working" : "Ready" });
    people = [...s.minions.keys(), ...[...ended].filter(([id, at]) => (now - at < 7 && !s.minions.has(id) && s.stories.has(id)) || (ended.delete(id), false)).map(([id]) => id)].map((id) => { const t = s.stories.get(id), state = t ? stateOf(t, s) : "works", c = crew.cars.get(id); return { id, name: titled(t) || s.minions.get(id)?.name || "Subagent", state, over: state !== "works" && state !== "asks", doing: state === "asks" ? "waiting for you" : t ? doingOf(t, state) || state : "starting", asks: state === "asks", color: crew.color(id), car: c ?? null, at: acted.get(id) ?? 0 }; }); if (!s.minions.size && lift.at > 0) for (const t of [...s.stories.values()].filter((t) => t.over).slice(-8)) if (!people.some((p) => p.id === t.id)) { const state = stateOf(t, s); people.push({ id: t.id, name: titled(t), state, over: true, parked: true, doing: state, asks: false, color: crew.color(t.id), car: null, at: 0 }); } rove.fill(); visit.update(); if (rove.on) crew.point(screen.chosen);
    { { const b = car.seen("touch", camera, [width, height]); car.strip.size(b.w, b.h, ratio, Math.round(Math.max(0, -Math.min(b.corners[0][0], b.corners[2][0]))), Math.round(Math.max(0, Math.max(b.corners[1][0], b.corners[3][0]) - width))); }
      const before = lift.at; lift.update(real, { working: s.minions.size, asks: people.some((p) => p.asks), open: !!visit.id, over: onScreen && !!hands.over && hands.alive, failed: unseen.size > 0 }); telling = false; boot.update(real, { lit: lift.out && lift.power > 0, skip: retold || !!waiting || cut || rove.on }); car.lift(lift.at, lift.power * P, (lift.power + (1 - lift.power) * boot.awake) * P); /* while it wakes the cover brings the light up */ if (lift.at !== before) hands.stir(0.3); if (lift.power < 0.5) rove.leave();
      if (lift.at > 0.5) { const place = car.seat(camera, [width, height]); screen.size(place.w, place.h, ratio, lift.power > 0.01); } else screen.rest(); screen.update(dt, { state: s, agents: people, working: s.minions.size, total: s.stories.size, failed: people.filter((p) => unseen.has(p.id)).map((p) => p.name), busy: !!busy, waiting: !!waiting }); }
    splash = damp(splash, 0, 1.15, dt); const gl = car.glass; gl.uTime.value = now; gl.uWet.value = 1 - Math.max(dark * 0.85, u.uClear.value * 0.55); gl.uSplash.value = splash; gl.uFlow.value = 0.35 + speed * 0.02; const stroke = car.wipe(started ? dt : 0, splash > 0.15); if (stroke) tell("wiper", { fast: splash > 0.15, back: stroke === "back" });
    const L = car.lights, z = ((scroll + 15) % 30 + 30) % 30 - 15, near = Math.floor((scroll + 15) / 30) % 2; L.lamp.position.set((near ? -4.5 : 8.1) - me.x, 8.8, z - 4); L.lamp.color.setRGB(1, lerp(0.62, 0.9, dark), lerp(0.33, 0.76, dark)); L.lamp.intensity = (Math.exp(-((z + 4) ** 2) / 46) * 120 + dark * 55 * (0.6 + 0.4 * Math.sin(scroll * 0.7))) * (0.55 + 0.45 * P); L.words.intensity = 0.075 * P * (0.5 + read * 0.8); L.cabin.intensity = 0.05 + aura * 0.05; car.scene.environmentIntensity = 0.24 + 0.16 * P + Math.exp(-((z + 4) ** 2) / 60) * 0.2 + dark * 0.5; renderer.toneMappingExposure = 1.25 * (1 + tunnel.flare ** 2 * 1.9);

    // head: it shakes, leans into the turn, and looks a little toward whoever is beside us
    shake = damp(shake, 0, 3.2, real); gaze.update(real); const q = shake * 0.013 * calm, rough = Math.sin(now * 17) * 0.00045 * calm * clamp(speed / 40, 0, 1), r = read * read * (3 - 2 * read), turn = race.view.turn, jolt = () => (Math.random() - 0.5) * q; eye.lerpVectors(DRIVE.eye, READ.eye, r); look.lerpVectors(DRIVE.look, READ.look, r);
    camera.fov = lerp(DRIVE.fov, READ.fov, r) * (1 + surge * 0.018 * calm + race.view.wide + tunnel.rush * dark * 0.05 * calm) * Math.max(1, 1.5 / camera.aspect) ** 0.7; camera.updateProjectionMatrix(); camera.position.set(eye.x + looking.x * 0.02 - me.yaw * 0.16 + jolt(), eye.y + rough + Math.sin(now * 0.6) * 0.0012 + jolt(), eye.z - surge * 0.008 + gear * 0.01 * calm); camera.lookAt(look.x + looking.x * 0.07 * (1 - r) + turn * 1.36 + jolt(), look.y + looking.y * 0.04 * (1 - r), look.z); camera.updateMatrixWorld();
    out.nose.position.x = me.x; out.nose.rotation.set(0, me.yaw, me.lean); for (const k of ["position", "quaternion", "projectionMatrix", "projectionMatrixInverse"]) view[k].copy(camera[k]);

    camera.updateMatrixWorld(); door.update(real); { const at = car.mirror.pod(camera, root.clientWidth, root.clientHeight, door.heat, power, door.hint); door.place(started ? at : null); }
    // words
    const T = glass.mesh, tw = lerp(3.1, 3.45, r) * Math.min(1, camera.aspect / 1.6); const tall = tw * ((visit.id ? PAGE - 130 : PAGE) / 2600), foot = lerp(0.935, 0.925, r); T.scale.set(tw, tall, 1); T.position.set(lerp(-0.36, 0.08, r) * Math.min(1, camera.aspect / 1.6) + turn * 2.86, foot + tall / 2, AT); T.quaternion.copy(camera.quaternion); glass.above = hiddenTop(eye, look, camera.fov, foot + tall / 2, tall) * (visit.id ? PAGE - 130 : PAGE) + 20; { const a = spotA.set(-0.485, -0.47, 0), b = spotB.set(0.56, 0.5, 0); T.updateMatrixWorld(); T.localToWorld(a).project(camera); T.localToWorld(b).project(camera); car.wordy.set(a.x, a.y, b.x, b.y); } { // A plate that comes to stand behind the last lines or the prompt goes down there: the words win.
      const { right, top } = glass.area, a = spotA.set(-0.5, -0.5, 0), b = spotB.set(right - 0.5, Math.min(top, 0.45) - 0.5, 0); T.localToWorld(a).project(camera); T.localToWorld(b).project(camera); for (const c of crew.cars.values()) { spotC.set(0, 0, 0); c.badge.g.localToWorld(spotC); spotC.x += out.bendAt(spotC.z) - out.bendAt(c.z); spotC.project(view); const w = 0.7 / Math.max(4, -c.z); c.behind = T.visible && spotC.x + w > a.x && spotC.x - w < b.x && spotC.y > a.y - 0.03 && spotC.y < b.y + 0.03; } }
    // How large the letters are on the sheet and in the window, without the sway of the head and the pull of the speed
    const zoom = Math.min(1.9, Math.max(1, 1.6 / camera.aspect)), px = lerp(66, 52, r) * zoom, little = size.of(px * (height / 900) * Math.min(1, camera.aspect / 1.6) * lerp(0.399, 0.449, r), SMALL); glass.column = size.small ? Math.round((LINE * px * little) / 8) * 8 : 0;
    { const t = visit.story, f = visit.facts; heading.set(t && { name: visit.name, state: t.over ? f.state.toLowerCase() : "", doing: doingOf(t, stateOf(t, s)), color: crew.color(t.id), news: visit.news }, hands.on === "back"); if (t) { const m = heading.mesh, d = 2.4, hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d, hw = hh * camera.aspect , w = Math.min(hw * 1.36, hh * 2.3) , h = w / heading.shape; m.scale.set(w, h, 1); m.position.set(-hw * 0.94 + w / 2, hh * 0.93 - h / 2, -d).applyMatrix4(camera.matrixWorld); m.quaternion.copy(camera.quaternion); } } T.material.color.setScalar(1.22 * tunnel.words(T)); /* just under what begins to glow (1.15 for a white letter): at 1.3 some lines did and others did not, by how they met the pixels */ glass.shade.value = Math.min(0.94, lerp(0.66, 0.86, r) + dark * 0.22) * T.material.opacity * (1 - tunnel.flare * 0.3); glass.update(real, r, !started ? "press Enter to turn the key" : waiting ? "waiting for you" : busy ? "" : harness.idle("type an order, or ? for help"), zoom, little); film.uniforms.uTime.value = now % 60; film.uniforms.uHit.value = splash * 0.6;
    sound.update({ rpm: cough ? 0.25 + 0.35 * Math.abs(Math.sin(cough * 9)) : modeFor > 1.85 ? 1 : s.thinking ? 0.55 + 0.2 * Math.sin(now * 6) : clamp(0.18 + speed / 85 + (surge + race.surge) * 0.2, 0.1, 1.15), speed: Math.abs(speed), wet: 1 - dark, focus: waiting });
  };
  /* The road is seen through the windscreen only: what lies lower than its edge stays as it is. A drop bends the view by up to 0.17 of the height, a splash blurs it. */
  const low = () => { const cut = Math.max(0, Math.floor((car.sill(camera) - 0.2) * outRT.height)); outRT.scissorTest = cut > 0; outRT.scissor.set(0, cut, outRT.width, outRT.height - cut); };
  let turn = 0; const render = () => { low(); renderer.setRenderTarget(outRT); if (!turn) { renderer.compile(out.scene, view); renderer.compile(car.scene, camera); } /* also what is still hidden, so that nothing has to compile while driving */ renderer.render(out.scene, view); if (turn++ % 2 === 0) { renderer.setRenderTarget(rearRT); renderer.render(out.scene, rear); } screen.draw(turn); film.render(car.scene, camera); };

  resize(); boardFor(null); glass.add("say", "Night Shift"); glass.add("dim", "The agent drives. You give the orders."); input.focus();
  return { parts: { renderer, screen, lift, view, visit, heading, harness, glass, hands, tunnel, traffic, crew, race, truck, casts, signals, mirror: car.mirror, car, sound }, rehearse() { turn = 2; screen.again(); }, update, render, begin, pace: pacer, film, inside: [car.scene, camera], outside: [out.scene, outRT], sound, camera, dispose() { cabin = null; /* its parts hang in this scene and would hold it until the next visit, which reads them anew */ door.dispose(); unhook(); offFirst(); offHear(); rove.dispose(); screen.dispose(); heading.dispose(); hands.dispose(); root.removeEventListener("pointerdown", brake, true); harness.dispose(); sound.dispose(); removeEventListener("resize", onResize); removeEventListener("keydown", onKey); renderer.dispose(); root.replaceChildren(); } };
}
