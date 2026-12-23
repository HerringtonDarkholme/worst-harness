import * as THREE from "three";
import { createDoor } from "../../engine/door.js";
import { createFilm, createPace, target } from "../../engine/film.js";
import cabinModel from "../../../assets/cabin/cabin.glb";
import { clip } from "../../engine/tale.js";
import { createHarness } from "../../engine/harness.js";
import { createSound } from "../../engine/sound.js";
import { createGaze } from "../../engine/gaze.js";
import { createText } from "../../engine/text.js";
import { loadCabin } from "./cabin.js";
import { createCasts } from "./casts.js";
import { createCrew } from "./crew.js";
import { buildExterior, cabinEnvironment } from "./exterior.js";
import { createHands } from "./hands.js";
import { buildInterior } from "./interior.js";
import { createRace } from "./race.js";
import { score } from "./score.js";
import { FINISH } from "./shaders.js";
import { createSignals } from "./signals.js";
import { swap } from "./swap.js";
import { createTraffic } from "./traffic.js";
import { createTruck } from "./truck.js";
import { createTunnel } from "./tunnel.js";

let cabin = null; export const prepare = async () => { cabin = await loadCabin(cabinModel); }; // read before the first frame, and again for another visit: the car moves its parts
const V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp, lerp } = THREE.MathUtils, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const DRIVE = { eye: V(0.08, 1.19, 0.36), look: V(0.08, 1.305, -1), fov: 50 }, READ = { eye: V(0.08, 1.195, 0.34), look: V(0.08, 1.308, -1), fov: 49.5 };

export function mount({ root, game }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.1 : 1, sound = createSound(score);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.domElement.setAttribute("aria-hidden", "true"); root.append(renderer.domElement);
  const input = document.createElement("textarea"); input.id = "prompt"; input.setAttribute("aria-label", "Message the agent"); input.spellcheck = false; const live = document.createElement("div"); live.className = "transcript"; live.setAttribute("aria-live", "polite"); root.append(input, live);
  const env = cabinEnvironment(renderer), outRT = target(4, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), rearRT = target(2); rearRT.setSize(852, 190);
  const out = buildExterior(env), car = buildInterior(env, outRT.texture, rearRT.texture, cabin), glass = createText({ swap, marks: { strong: "#e8dcc6" } }); /* heavy letters shine more: a step darker they are as bright as the others */ car.scene.add(glass.mesh); car.offer(game.state.choices, game.state.loadout); out.addBonnet(cabin.bonnet);
  const traffic = createTraffic(out), { me } = traffic, tell = (type, more) => sound.event({ type, ...more }), signals = createSignals({ out, sound: tell, calm }), { ramp } = signals, casts = createCasts({ rig: out.rig, traffic });
  const hit = (k, slow = 0) => { shake = Math.max(shake, k); if (calm === 1) slowFor = Math.max(slowFor, slow); }, crew = createCrew({ out, traffic, ramp }), truck = createTruck({ out, traffic, ramp, hit, sound: tell, calm }), race = createRace({ out, traffic, crew, ramp, hit, sound: tell, calm }), tunnel = createTunnel({ out, casts, sound: tell, calm });
  // `camera` sits in the cabin. `view` is the same eye out on the road, and moves across it with our car, as the mirror does.
  const camera = new THREE.PerspectiveCamera(50, 1, 0.02, 1500), view = camera.clone(), rear = new THREE.PerspectiveCamera(17, 852 / 190, 0.5, 700); rear.position.set(0.4, 1.35, 2.4); rear.lookAt(0.9, 0.95, 40); out.nose.add(view, rear);
  const film = createFilm(renderer, { glow: { strength: 0.26, radius: 0.55, threshold: 1.15 }, ...FINISH });
  let ratio = 1, width = 1, height = 1; const pacer = createPace(() => resize()); const resize = () => { width = root.clientWidth; height = root.clientHeight; ratio = pacer.ratio(width, height); renderer.setPixelRatio(ratio); renderer.setSize(width, height); film.setSize(Math.round(width * ratio), Math.round(height * ratio)); outRT.setSize(Math.round(width * ratio * 0.7), Math.round(height * ratio * 0.7)); /* it is seen through a wet windscreen, see `mist` there */ camera.aspect = width / height; camera.updateProjectionMatrix(); out.sparks.material.uniforms.uScale.value = outRT.height * 1.2; }; const onResize = () => { resize(); render(); }; addEventListener("resize", onResize);

  // ---------------------------------------------------------------- state of the drive
  let now = 0, scroll = 0, speed = 0, power = 0, started = false, read = 0, wantRead = 0, holdRead = 0, manualRead = null, shake = 0, splash = 0, warn = 0, surge = 0, reverse = 0, shown = 0, gantryZ = -260, signsFor = null, hover = null, pace = 1, slowFor = 0, frames = 0, spent = 0, cough = 0, gear = 0, refill = 0, hurt = -99, mode = null, modeFor = 0;
  const jobs = new Set(), after = (t, fn) => jobs.add({ t, fn }), gaze = createGaze(), looking = gaze.head;
  const focus = (seconds) => { wantRead = 1; holdRead = seconds; };
  const boardFor = (ask) => { signsFor = ask; const list = ask ? ask.options.slice(0, 3) : game.state.session.branch ? [game.state.session.branch] : []; out.signs.forEach((s, i) => { s.visible = i < list.length; }); if (ask) { const x = list.length === 2 ? [-1.2, 5] : [-3.6, 1.8, 7.2]; list.forEach((o, i) => { out.signs[i].position.x = x[i]; out.paintSign(i, o, `Exit ${i + 1}`); }); } else if (list.length) { out.signs[0].position.x = 6.4; out.paintSign(0, list[0], "branch"); } };

  // ---------------------------------------------------------------- what each agent event does to the drive
  const cast = (e) => {
    race.tool(); const own = !e.by, kind = e.kind === "skill" && !own ? "tool" : e.kind, name = clip((e.detail || "skill").split(" ")[0], 40); casts.start(e.id, kind, { car: crew.cars.get(e.by) ?? null, small: !own, name }); if (!own) return;
    if (kind === "run") surge = Math.max(surge, 0.55); if (kind === "web") out.rig.uBuzz.value = 1;
    if (kind === "skill") { mode = name; modeFor = 2.6; shake = Math.max(shake, 0.16); after(0.75, () => { surge = 1.5; hit(0.22); }); } // launch control: held on the brakes, then let go
  };
  // Things that happen now. A retold event does none of them.
  const moments = {
    prompt() { surge = 0.5; }, tool: cast, scry: cast, "tool.progress"(e) { casts.push(e.id); }, "tool.end"(e) { casts.end(e.id); }, diff(e) { if (!casts.end(e.id)) casts.start(undefined, "edit"); },
    "tool.error"(e) { const hard = (e.by ? 0.35 : 1) * Math.min(1, 0.35 + (now - hurt) / 60); hurt = now; casts.end(e.id, false); splash = hard; hit(hard); warn = 5; }, // the first failure hits hard, one of many is a bump
    denied(e) { casts.end(e.id, false); casts.start(undefined, "denied"); signals.denied(); hit(0.25); },
    "spell.start"(e) { casts.start(e.id, "run", { small: true }); }, "spell.end"(e) { casts.end(e.id, e.ok && !/failed/.test(e.detail ?? "")); surge = Math.max(surge, 1.1); hit(0.2); },
    notice(e) { if (e.level !== "info") warn = 4; }, connection(e) { if (e.state === "lost" || e.state === "ended") tunnel.abort(); },
    "turn.end"(e, s) { if (e.reason === "error") { splash = 0.6; warn = 6; } casts.drop((c) => s.spells.has(c.id)); }, interrupt(e, s) { warn = 2; hit(0.4); boardFor(null); casts.drop((c) => s.spells.has(c.id)); race.lose(); tunnel.abort(); },
    "gate.answer"(e) { car.paddles[e.choice === "deny" ? 0 : 1].press = 1; }, "ask.answer"() { after(1.4, () => boardFor(null)); }, rewind() { reverse = 1.3; },
    "minion.update"(e) { crew.blink(e.id); }, memory(e) { car.mirror.recall(e.list[0]); }, ship(e) { if (e.kind === "push") signals.push(); else if (e.kind === "pr") signals.fireworks(); else signals.commit(); },
    retry() { cough = 1.3; }, swap() { gear = 1; hit(0.35); after(0.25, () => { surge = 1; }); }, "rest.start"() { tunnel.start(); }, "rest.end"() { tunnel.end(); },
  };
  // Things that are so, told now or retold.
  const facts = {
    reset() { crew.reset(); race.reset(); truck.reset(); tunnel.reset(); signals.reset(); casts.drop(); warn = splash = shake = 0; manualRead = null; boardFor(null); }, session(e) { if (e.branch !== undefined && !signsFor) boardFor(null); }, choices(e, s) { car.offer(s.choices, s.loadout); }, loadout(e, s) { car.offer(s.choices, s.loadout); for (const k of ["mode", "model", "effort"]) if (e[k] !== undefined) hands.settled(k); }, withdraw() { if (!harness.waiting) boardFor(null); },
    ask(e) { boardFor(e); gantryZ = -60; }, "minion.start"(e) { crew.join(e); }, "minion.end"(e) { crew.leave(e.id, e.ok !== false, e.replay); },
    "quest.start"(e) { race.start(e); }, "quest.end"(e) { if (e.replay) return race.reset(); e.heat = race.end(e.ok); if (e.ok) surge = Math.max(surge, 0.5); },
    "goal.set"(e) { truck.set(e.text, 0, e.replay); }, "goal.check"(e, s) { truck.check(s.goal?.checks ?? e.checks ?? 1, e.replay); }, "goal.end"(e) { if (e.replay) return truck.reset(); truck.end(e.met); if (e.met) crew.clear([7.2], 40, -30); },
  };
  const effects = { ...facts, ...Object.fromEntries(Object.entries(moments).map(([k, fn]) => [k, (e, s) => { if (!e.replay) fn(e, s); }])) };
  const unhook = game.on((e, s) => { hands.stir(); if (e.quest !== undefined && s.quest) race.progress(s.quest.left); });
  const harness = createHarness({ game, input, glass, live, sound, effects,
    offers: [
      { what: "Read closer", how: "The words come nearer, or go back", keys: "skin:look", run: "skin:look" }, { what: "Effort", how: "Turn the knob in the dash", command: "/effort", keys: ["chat:increaseEffort", "chat:decreaseEffort"], run: () => harness.act("effort") },
      { what: "Permission mode", how: "Slide the display on the left of the knob, or click it", keys: "chat:cycleMode", run: "chat:cycleMode" }, { what: "Model", how: "Slide the display on the right of the knob, or click it", command: "/model", keys: "chat:modelPicker", run: "chat:modelPicker" },
      { what: "Compact, rewind, diff, plan, tasks, usage, fast", how: "The switches under the display in the middle" }, { what: "Allow or deny", how: "The paddles at the wheel: right allows, left denies", keys: "=Right, Left" }, { what: "Earlier sessions", how: "Point at the rear mirror, then click one" }, { what: "The button under the mirror", how: "Leads to a random theme. Right click: choose one" },
    ],
    words: { gate: "Right paddle allows. Left paddle denies.", plan: "Right paddle sets off. Left paddle keeps planning.", pick: "Press the exit number, or click its sign.", link: "Right paddle opens it in a new tab. Left paddle refuses.", start: (name) => `Chasing ${name}.` },
    view: { focus, hold: (seconds) => { holdRead = seconds; }, release: () => { wantRead = 0; }, look: () => { manualRead = (manualRead ?? (read > 0.5 ? 1 : 0)) ? 0 : 1; } },
    flick(name, payload) { if (name === "resume") car.mirror.overtake(payload?.id); else if (name === "answer") car.paddles[payload.choice === "deny" ? 0 : 1].press = 1; else car.flick(name); } });

  // ---------------------------------------------------------------- hands on the controls
  const begin = () => { if (started) return; started = true; hands.start(); sound.start(() => game.state); sound.event({ type: "ignite" }); glass.clear(); glass.note(""); if (!window.skin?.paused) document.documentElement.requestFullscreen?.().catch(() => {}); after(2.2, () => game.act("fight")); input.focus(); };
  const onKey = (e) => {
    if (!started) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); begin(); } return; } hands.stir(); tunnel.unfold(); if (harness.key(e)) e.preventDefault();
  };
  const onInput = () => harness.typed(), ray = new THREE.Raycaster(); const mouse = new THREE.Vector2();
  const brake = () => gaze.press(); root.addEventListener("pointerdown", brake, true);
  const pick = (e) => { mouse.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2); ray.setFromCamera(mouse, camera); const near = car.pick(ray, camera, [width, height]); if (near) { gaze.look(mouse.x, mouse.y, true); return near; } const line = glass.pick(ray); gaze.look(mouse.x, mouse.y, !!line?.name); /* the head follows the pointer, but what can be pressed stands still under it */ /* a sign that waits for an answer goes before the words in front of it */ if (game.state.ask) { ray.setFromCamera(mouse, view); const i = out.signs.findIndex((s) => s.visible && ray.intersectObject(s).length); if (i >= 0) return { name: "pick", hint: `Exit ${i + 1}`, payload: { index: i } }; } return line; };
  const hands = createHands({ root, begin, find: pick, hold: car.hold, detent: () => tell("detent"), swipe: car.mirror.scroll, act(name, payload) { harness.act(name, payload); input.focus(); },
    words(px) { tunnel.unfold(); glass.scroll(px / 20); manualRead = 1; }, note(c) { glass.note(c ? c.hint : game.state.thinking ? "thinking" : ""); } });
  addEventListener("keydown", onKey); input.addEventListener("input", onInput);

  // ---------------------------------------------------------------- every frame
  const eye = DRIVE.eye.clone(), look = DRIVE.look.clone(), white = new THREE.Color(1, 0.96, 0.9), orange = new THREE.Color(1, 0.53, 0.25);
  const door = createDoor((name) => harness.act(name)); // the way out: the button under the mirror
  const update = (real) => {
    
    slowFor -= real; pace = damp(pace, slowFor > 0 ? 0.38 : 1, 9, real); const dt = real * pace, s = game.state; now += dt; for (const j of [...jobs]) if ((j.t -= dt) <= 0) { jobs.delete(j); j.fn(); }
    const cut = s.connection === "lost" || s.connection === "ended", busy = s.working || s.spells.size || s.minions.size, waiting = harness.waiting, cruise = !started || cut ? 0 : waiting ? 14 : 27 + s.rate * 0.24 + (s.loadout.haste ? 14 : 0) + tunnel.rush * 26; power = damp(power, started && !cut ? 1 : 0, 1.4, dt); cough = Math.max(0, cough - dt); gear = Math.max(0, gear - dt * 1.6);
    surge = damp(surge, 0, 1.5, dt); reverse = Math.max(0, reverse - dt); speed = damp(speed, reverse ? -30 : cruise * (cough ? 0.72 : 1) + (surge + race.surge) * 16, 1.1, dt); scroll += speed * dt; harness.update(dt); hands.update(real);
    if ((holdRead -= dt) < 0 && !waiting) wantRead = 0; read = damp(read, manualRead ?? (started ? wantRead : 0.35), 2.1, real); if (manualRead === 0 && wantRead === 0) manualRead = null;

    // world
    const u = out.rig, bend = (Math.sin(scroll * 0.0021) * 0.6 + Math.sin(scroll * 0.0009 + 2) * 0.5) * 0.00052, lamps = power * (cough ? 0.3 + 0.7 * Math.abs(Math.sin(cough * 9)) * calm + 0.7 * (1 - calm) : 1) * (1 - gear * 0.4 * calm); u.uScroll.value = scroll; u.uTime.value = now; u.uSpeed.value = speed + 4; u.uBend.value = bend; u.uLights.value = lamps; u.uCar.value = me.x; u.uBuzz.value = Math.max(0, u.uBuzz.value - dt * 1.4) * (calm < 1 ? 0 : 1);
    if (s.resting === false) tunnel.end(); tunnel.update(dt, { speed, waiting }); const dark = tunnel.inside, road = { speed, now, bend, tunnel: dark > 0.5, read, waiting, scroll, quest: s.quest };
    traffic.update(dt, road); crew.update(dt, road); race.update(dt, road); truck.update(dt, road); casts.update(dt, { skills: s.skills.length, dim: read, power: lamps });
    out.blast.intensity = 0; const boom = truck.light(), bulb = signals.update(dt, road); car.lights.flash.intensity = boom * 9 + (bulb ? out.blast.intensity * 0.006 : 0); car.lights.flash.color.copy(bulb ? white : orange); out.headlight.intensity = 620 * lamps; out.sparks.material.uniforms.uTime.value = now;
    gantryZ += speed * dt * (signsFor ? 0 : 1); if (signsFor) gantryZ = damp(gantryZ, -34, 1.2, dt); else if (gantryZ > 30) gantryZ = -520 - Math.random() * 900; if (dark > 0.1 && !signsFor) gantryZ = -520; out.gantry.position.z = gantryZ;

    // cabin
    const P = clamp(power * 1.1, 0, 1) * (1 - gear * 0.75) * (cough ? 0.55 + 0.45 * Math.abs(Math.sin(cough * 9)) : 1), sweep = started && power < 0.86 ? Math.sin(clamp(power / 0.86, 0, 1) * Math.PI) : 0, aura = u.uAura.value; car.power(P); cabin.material.ambient.color.multiplyScalar(1 + aura * 1.1); shown = damp(shown, Math.max(sweep * 200, s.rate, modeFor > 1.8 ? 190 : 0), 3.2, dt);
    warn = Math.max(0, warn - dt); modeFor = Math.max(0, modeFor - dt); refill = tunnel.flare > 0.9 ? 1 : Math.max(0, refill - dt * 0.6); car.mirror.update(dt, s, hands.over, P);
    car.update(dt, s, { rate: shown, refill, hover: hands.on, warn: warn > 0 && Math.sin(now * 9) > -0.4, busy: (!!busy || modeFor > 0) && !waiting, status: cut ? "Connection lost" : !started ? "Off" : waiting ? "Waiting for you" : modeFor > 0 ? mode : tunnel.active && s.resting ? "Compacting" : s.retry ? "Trying again" : s.thinking ? "Thinking" : busy ? "Working" : "Ready" });
    const decide = harness.decide; car.paddles.forEach((p, i) => { p.press = damp(p.press, 0, 6, dt); p.p.position.y = damp(p.p.position.y, decide ? 0.945 : 0.7, decide ? 5 : 3, dt); p.p.visible = p.p.position.y > 0.72; p.p.rotation.y = (i ? -1 : 1) * p.press * 0.22; const g = decide ? 0.65 + 0.35 * Math.sin(now * 5) : 0; p.mat.color.setRGB(...p.col).multiplyScalar(0.1 + g * 2 + p.press * 2); p.light(g * 0.006 + p.press * 0.012); });
    splash = damp(splash, 0, 1.15, dt); const gl = car.glass; gl.uTime.value = now; gl.uWet.value = 1 - Math.max(dark * 0.85, u.uClear.value * 0.55); gl.uSplash.value = splash; gl.uFlow.value = 0.35 + speed * 0.02; const stroke = car.wipe(started ? dt : 0, splash > 0.15); if (stroke) tell("wiper", { fast: splash > 0.15, back: stroke === "back" });
    const L = car.lights, z = ((scroll + 15) % 30 + 30) % 30 - 15, near = Math.floor((scroll + 15) / 30) % 2; L.lamp.position.set((near ? -4.5 : 8.1) - me.x, 8.8, z - 4); L.lamp.color.setRGB(1, lerp(0.62, 0.9, dark), lerp(0.33, 0.76, dark)); L.lamp.intensity = (Math.exp(-((z + 4) ** 2) / 46) * 120 + dark * 55 * (0.6 + 0.4 * Math.sin(scroll * 0.7))) * (0.55 + 0.45 * P); L.words.intensity = 0.075 * P * (0.5 + read * 0.8); L.cabin.intensity = 0.05 + aura * 0.05; car.scene.environmentIntensity = 0.24 + 0.16 * P + Math.exp(-((z + 4) ** 2) / 60) * 0.2 + dark * 0.5; renderer.toneMappingExposure = 1.25 * (1 + tunnel.flare ** 2 * 1.9);

    // head: it shakes, leans into the turn, and looks a little toward whoever is beside us
    shake = damp(shake, 0, 3.2, real); gaze.update(real); const q = shake * 0.013 * calm, rough = Math.sin(now * 17) * 0.00045 * calm * clamp(speed / 40, 0, 1), r = read * read * (3 - 2 * read), turn = race.view.turn, jolt = () => (Math.random() - 0.5) * q; eye.lerpVectors(DRIVE.eye, READ.eye, r); look.lerpVectors(DRIVE.look, READ.look, r);
    camera.fov = lerp(DRIVE.fov, READ.fov, r) * (1 + surge * 0.018 * calm + race.view.wide + tunnel.rush * dark * 0.05 * calm) * Math.max(1, 1.5 / camera.aspect) ** 0.7; camera.updateProjectionMatrix(); camera.position.set(eye.x + looking.x * 0.02 - me.yaw * 0.16 + jolt(), eye.y + rough + Math.sin(now * 0.6) * 0.0012 + jolt(), eye.z - surge * 0.008 + gear * 0.01 * calm); camera.lookAt(look.x + looking.x * 0.07 * (1 - r) + turn * 1.36 + jolt(), look.y + looking.y * 0.04 * (1 - r), look.z); camera.updateMatrixWorld();
    out.nose.position.x = me.x; out.nose.rotation.set(0, me.yaw, me.lean); for (const k of ["position", "quaternion", "projectionMatrix", "projectionMatrixInverse"]) view[k].copy(camera[k]);

    camera.updateMatrixWorld(); door.update(real); { const at = car.mirror.pod(camera, root.clientWidth, root.clientHeight, door.heat, power); door.place(started ? at : null); }
    // words
    const T = glass.mesh, tw = lerp(3.1, 3.55, r) * Math.min(1, camera.aspect / 1.6); T.scale.set(tw, tw * (1500 / 2600), 1); T.position.set(lerp(-0.36, 0.08, r) * Math.min(1, camera.aspect / 1.6) + turn * 2.86, lerp(1.8, 1.87, r), -2.5); T.quaternion.copy(camera.quaternion); T.material.color.setScalar(1.22 * tunnel.words(T)); /* just under what begins to glow (1.15 for a white letter): at 1.3 some lines did and others did not, by how they met the pixels */ glass.shade.value = Math.min(0.94, lerp(0.66, 0.86, r) + dark * 0.22) * T.material.opacity * (1 - tunnel.flare * 0.3); glass.update(real, r, !started ? "press Enter to turn the key" : waiting ? "waiting for you" : busy ? "" : harness.idle("type an order, or ? for help"), Math.min(1.9, Math.max(1, 1.6 / camera.aspect))); film.uniforms.uTime.value = now % 60; film.uniforms.uHit.value = splash * 0.6;
    sound.update({ rpm: cough ? 0.25 + 0.35 * Math.abs(Math.sin(cough * 9)) : modeFor > 1.85 ? 1 : s.thinking ? 0.55 + 0.2 * Math.sin(now * 6) : clamp(0.18 + speed / 85 + (surge + race.surge) * 0.2, 0.1, 1.15), speed: Math.abs(speed), wet: 1 - dark, focus: waiting });
  };
  let turn = 0; const render = () => { renderer.setRenderTarget(outRT); if (!turn) { renderer.compile(out.scene, view); renderer.compile(car.scene, camera); } /* also what is still hidden, so that nothing has to compile while driving */ renderer.render(out.scene, view); if (turn++ % 2 === 0) { renderer.setRenderTarget(rearRT); renderer.render(out.scene, rear); } film.render(car.scene, camera); };

  resize(); boardFor(null); glass.add("say", "Night Shift"); glass.add("dim", "The agent drives. You give the orders."); input.focus();
  return { parts: { renderer, harness, glass, hands, tunnel, traffic, crew, race, truck, casts, signals, mirror: car.mirror, car, sound }, update, render, begin, pace: pacer, film, inside: [car.scene, camera], outside: [out.scene, outRT], sound, camera, dispose() { door.dispose(); unhook(); hands.dispose(); root.removeEventListener("pointerdown", brake, true); harness.dispose(); sound.dispose(); removeEventListener("resize", onResize); removeEventListener("keydown", onKey); renderer.dispose(); root.replaceChildren(); } };
}
