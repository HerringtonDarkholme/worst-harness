import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { createBoss, createMage, createMinion } from "./actors.js";
import { createHud } from "./hud.js";
import { createParticles } from "../../engine/particles.js";
import { COLUMN_FRAG, MIST_FRAG, ORB_FRAG, RUNE_FRAG, SCREEN, UV_VERT } from "./shaders.js";
import { buildWorld } from "./world.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => t * t * (3 - 2 * t);
const outBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const damp = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

const WITCH = ["#6ff0c8", "#b8ffe9", "#2fae9a"], EMBER = ["#ff6a2b", "#ffb052", "#ff3410"], GOLD = ["#ffd27a", "#fff1c4", "#c9a25e"], BLOOD = ["#ff2a2a", "#ff7a5a"];
const GEMS = { Opus: "#6ff0c8", Sonnet: "#7fb4ff", Haiku: "#ffc25e" };
const EFFORT = { low: 0.45, medium: 0.7, high: 1, xhigh: 1.4, max: 1.9 };
const WARDS = { Manual: "#6ff0c8", "Accept edits": "#ffd27a", Plan: "#7fb4ff", Auto: "#ff7a9c" };
const MAGE_AT = V(-3.7, 0, 1.5), BOSS_AT = V(3.7, 0, -1.3);
const SLOTS = [V(-1.5, 0, 2.9), V(-5.7, 0, 2.6), V(-1.7, 0, -0.9), V(-3.5, 0, 3.9), V(-5.6, 0, -0.6), V(-3.4, 0, -2)];
const SHOTS = {
  intro: [V(-7.5, 2.1, 10), V(1, 3.2, -4)],
  battle: [V(0.3, 3.5, 12.6), V(0, 1.75, 0)],
  plan: [V(0, 14.5, 8.2), V(0, 0, 0.4)],
  rest: [V(-1.2, 1.9, 7.6), V(-3.5, 1.35, 0.6)],
  think: [V(-0.4, 2.5, 8.2), V(-3, 2.3, 0.8)],
  chant: [V(-0.6, 2.3, 11), V(0.3, 2.3, 0)],
  doom: [V(-3.2, 1.1, 10.2), V(1.7, 3, -1)],
  victory: [V(-1.6, 1.7, 8.8), V(-2.6, 1.9, 0)],
};

export function mount({ root, game, audio }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.15 : 1;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.domElement.setAttribute("aria-hidden", "true");
  root.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  const world = buildWorld(scene), sparks = createParticles(scene);
  const hud = createHud({ root, game, audio, project: (p) => project(p) });

  // ---------------------------------------------------------------- time
  let now = 0, slow = 1;
  const jobs = new Set();
  const run = (length, step, done) => { const job = { t: 0, length, step, done }; jobs.add(job); return job; };
  const after = (delay, fn) => run(delay, null, fn);

  // ---------------------------------------------------------------- materials for magic
  const plane = new THREE.PlaneGeometry(1, 1);
  const magic = (fragmentShader, color, uniforms = {}) => new THREE.ShaderMaterial({
    vertexShader: UV_VERT, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uSeed: { value: Math.random() * 90 }, uColor: { value: new THREE.Color(color) }, ...uniforms },
  });
  const live = new Set();
  const circle = (color, size, at, upright = false) => {
    const m = new THREE.Mesh(plane, magic(RUNE_FRAG, color)); m.scale.setScalar(size); m.position.copy(at);
    if (!upright) { m.rotation.x = -Math.PI / 2; m.position.y = 0.04; }
    m.renderOrder = 3; scene.add(m); live.add(m); return m;
  };
  const tube = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0);
  const column = (color, radius, height, at) => {
    const m = new THREE.Mesh(tube, magic(COLUMN_FRAG, color)); m.scale.set(radius, height, radius); m.position.copy(at); scene.add(m); live.add(m); return m;
  };
  const drop = (m) => { live.delete(m); scene.remove(m); m.material.map?.dispose(); m.material.dispose(); };
  const flashColumn = (color, radius, height, at, length = 1.2) => {
    const c = column(color, radius, height, at);
    run(length, (t) => { c.material.uniforms.uPower.value = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 1.4; }, () => drop(c));
  };

  // ---------------------------------------------------------------- cast
  const mage = createMage(); mage.group.position.copy(MAGE_AT); mage.group.rotation.y = 1.15; scene.add(mage.group);
  mage.group.scale.setScalar(1.15);
  const ward = circle(WARDS.Manual, 3.3, MAGE_AT); ward.material.uniforms.uPower.value = 0.28;
  const chantRing = circle("#6ff0c8", 7, MAGE_AT), halo = circle("#b8ffe9", 1.9, V(0, 0, 0), true);
  const boss = createBoss(); boss.group.position.copy(BOSS_AT); boss.group.rotation.y = -1.15; boss.group.visible = false; scene.add(boss.group);
  const minions = new Map();
  const gemAt = V(0, 0, 0), bossAt = V(3.1, 2, -0.9), chest = V(-3.6, 1.8, 1.6);
  const bossState = { up: 0, flash: 0, heat: 0, rear: 0, dying: 0 };
  const mageState = { arm: 0, lean: 0, gem: new THREE.Color(GEMS.Opus) };

  // ---------------------------------------------------------------- screen
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.62, 0.62, 0.72); composer.addPass(bloom);
  const screen = new ShaderPass(SCREEN); composer.addPass(screen); composer.addPass(new OutputPass());
  const fx = screen.uniforms;

  const hudScene = new THREE.Scene(), hudCamera = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  const orb = (deep, bright) => {
    const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({
      vertexShader: UV_VERT, fragmentShader: ORB_FRAG, transparent: true, depthTest: false,
      uniforms: { uTime: { value: 0 }, uLevel: { value: 1 }, uHit: { value: 0 }, uLow: { value: 0 }, uDeep: { value: new THREE.Color(...deep) }, uBright: { value: new THREE.Color(...bright) } },
    }));
    hudScene.add(m); return m;
  };
  const healthOrb = orb([0.27, 0.01, 0.03], [1, 0.16, 0.13]), manaOrb = orb([0.01, 0.05, 0.3], [0.16, 0.5, 1]);

  let width = 1, height = 1, ratio = Math.min(devicePixelRatio, 1.75);
  const resize = () => {
    width = root.clientWidth; height = root.clientHeight;
    renderer.setPixelRatio(ratio); renderer.setSize(width, height); composer.setPixelRatio(ratio); composer.setSize(width, height);
    camera.aspect = width / height; camera.setViewOffset(width, height, 0, height * 0.045, width, height);
    hudCamera.right = width; hudCamera.top = height; hudCamera.updateProjectionMatrix();
    sparks.material.uniforms.uScale.value = height * ratio * 1.5; fx.uAspect.value = width / height;
    for (const [m, el] of [[healthOrb, hud.healthOrb], [manaOrb, hud.manaOrb]]) {
      const r = el.getBoundingClientRect(), d = r.width * 1.35;
      m.position.set(r.left + r.width / 2, height - r.top - r.height / 2, 0); m.scale.set(d, d, 1);
    }
  };
  addEventListener("resize", resize); document.addEventListener("fullscreenchange", resize);
  const projected = V(0, 0, 0);
  const project = (p) => { projected.copy(p).project(camera); return { x: (projected.x * 0.5 + 0.5) * width, y: (0.5 - projected.y * 0.5) * height, seen: projected.z < 1 }; };

  // ---------------------------------------------------------------- impact
  let shake = 0, hurt = 0, split = 0;
  const kick = (n) => { shake = Math.max(shake, n * calm); };
  const shock = (at, power) => {
    const p = project(at); if (calm < 1) return;
    run(0.9, (t) => { fx.uShock.value = [p.x / width, 1 - p.y / height, t * 0.95, power * (1 - t)]; }, () => { fx.uShock.value = [0, 0, 0, 0]; });
  };
  const burst = (at, colors, n, speed, size = 0.15) => {
    sparks.emit({ n, pos: at, spread: 0.12, speed, colors, life: 1.3, size, gravity: 5, drag: 1.6 });
    sparks.emit({ n: n >> 2, pos: at, spread: 0.3, speed: speed * 0.3, colors, life: 0.8, size: size * 3.4, drag: 2 });
  };
  const ringDust = (at, colors, n, speed) => sparks.emit({ n, pos: at, speed, flat: true, colors, life: 1.3, size: 0.2, drag: 1.5 });

  const boltMat = new THREE.SphereGeometry(1, 10, 8);
  const bolt = ({ from, to, colors, size = 0.13, length = 0.42, arc = 0.9, onHit }) => {
    const start = from.clone(), end = to.clone(), side = (Math.random() - 0.5) * 2.2 * arc;
    const m = new THREE.Mesh(boltMat, new THREE.MeshBasicMaterial({ color: new THREE.Color(colors[0]).multiplyScalar(3.5) })); m.scale.setScalar(size); scene.add(m);
    run(length, (t, dt) => {
      m.position.lerpVectors(start, end, t * t * 0.6 + t * 0.4); m.position.y += Math.sin(t * Math.PI) * arc; m.position.z += Math.sin(t * Math.PI) * side;
      sparks.emit({ n: Math.ceil(dt * 420), pos: m.position, spread: size * 0.5, speed: 0.5, colors, life: 0.5, size: size * 1.5 });
    }, () => { scene.remove(m); m.material.dispose(); onHit?.(end); });
  };
  const damage = (at, label, power, colors) => {
    burst(at, colors, 90 + power * 260, 3.5 + power * 4); bossState.flash = 1; kick(0.12 + power * 0.5); audio.play("hit");
    if (label) hud.float(at, label, "damage");
  };
  const meteor = (power, label) => {
    const from = V(-6, 15, -9), to = BOSS_AT.clone().setY(1.4), rock = new THREE.Group();
    const big = 0.55 + power * 0.75;
    rock.add(new THREE.Mesh(new THREE.IcosahedronGeometry(big, 1), new THREE.MeshStandardMaterial({ color: 0x24140f, emissive: 0xff4a12, emissiveIntensity: 2.6, flatShading: true })));
    const light = new THREE.PointLight(0xff7a30, 260 * power + 60, 40, 1.6); rock.add(light); scene.add(rock); audio.play("meteor");
    const mark = circle("#ff6a2b", 6.5, BOSS_AT);
    run(1.05, (t, dt) => {
      rock.position.lerpVectors(from, to, t ** 2.1); rock.rotation.set(t * 5, t * 3, 0); mark.material.uniforms.uPower.value = Math.min(1, t * 2);
      sparks.emit({ n: Math.ceil(dt * 2600), pos: rock.position, spread: big * 0.8, speed: 1.4, vel: V(-1, 2.5, -1), colors: EMBER, life: 0.9, size: 0.55 });
    }, () => {
      scene.remove(rock);
      kick(0.55 + power); split = Math.max(split, power * calm); shock(to, 0.8 + power); bossState.flash = 1.6; world.flash(power * 1.4);
      burst(to, [...EMBER, ...GOLD], 1100 * power + 400, 13, 0.2); ringDust(BOSS_AT.clone().setY(0.2), EMBER, 700, 15);
      flashColumn("#ff7a30", 2.4, 13, BOSS_AT, 1.4);
      if (label) hud.float(to, label, "critical");
      if (power > 0.9) { slow = 0.22; after(0.28, () => { slow = 1; }); }
      run(1.3, (t) => { mark.material.uniforms.uPower.value = 1 - t; }, () => drop(mark));
    });
  };

  // ---------------------------------------------------------------- chant: the command itself orbits the mage
  const verses = new Map();
  const verse = (id, text) => {
    const c = document.createElement("canvas"); c.width = 2048; c.height = 128; const g = c.getContext("2d");
    g.font = "600 84px 'Grenze Gotisch'"; g.fillStyle = "#fff"; g.textBaseline = "middle";
    const unit = `${text}   \u2726   `, times = Math.max(1, Math.round(2048 / g.measureText(unit).width));
    g.save(); g.scale(2048 / (g.measureText(unit).width * times), 1); g.fillText(unit.repeat(times), 0, 66); g.restore();
    const map = new THREE.CanvasTexture(c); map.anisotropy = 8;
    const i = verses.size, r = 1.75 + i * 0.45;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.62, 72, 1, true), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, color: new THREE.Color(0.75, 2.1, 1.7), blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    m.position.copy(MAGE_AT).setY(1.25 + i * 0.85); m.rotation.z = 0.13 * (i % 2 ? -1 : 1); m.userData.spin = i % 2 ? -1 : 1; m.renderOrder = 4;
    scene.add(m); verses.set(id, m); run(0.6, (t) => { m.material.opacity = t; });
  };

  // ---------------------------------------------------------------- plan: a route drawn on the ground
  let route = null;
  const drawRoute = (steps) => {
    const curve = new THREE.CatmullRomCurve3([MAGE_AT.clone(), V(-2.6, 0, 3.4), V(-0.4, 0, 1.2), V(0.4, 0, -2), V(2.2, 0, -2.9), V(4.4, 0, 0.6)].map((p) => p.setY(0.07)));
    const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.055, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#7fb4ff").multiplyScalar(2.2) })); scene.add(line);
    const marks = steps.map((text, i) => {
      const at = curve.getPointAt((i + 1) / steps.length), ring = circle("#7fb4ff", 1.9, at);
      return { at, ring, tag: hud.waypoint(at, i + 1, text) };
    });
    route = { line, marks };
    run(1.9, (t) => {
      line.geometry.setDrawRange(0, Math.floor(ease(t) * 160) * 36);
      marks.forEach((m, i) => { const on = THREE.MathUtils.clamp(t * (steps.length + 0.6) - i - 0.4, 0, 1); m.ring.material.uniforms.uPower.value = on; m.tag.classList.toggle("on", on > 0.4); });
    });
  };
  const eraseRoute = () => {
    if (!route) return;
    for (const m of route.marks) { drop(m.ring); m.tag.remove(); ringDust(m.at, ["#7fb4ff", "#cfe2ff"], 70, 3); }
    scene.remove(route.line); route.line.geometry.dispose(); route.line.material.dispose(); route = null;
  };

  // ---------------------------------------------------------------- minions
  const summon = (e) => {
    const used = new Set([...minions.values()].map((m) => m.slot)), slot = SLOTS.findIndex((_, i) => !used.has(i));
    if (slot < 0) return;
    const m = createMinion(slot), at = SLOTS[slot], hue = `#${new THREE.Color(m.hue).getHexString()}`;
    m.slot = slot; m.at = at; m.group.position.copy(at).setY(-1.7); m.group.rotation.y = 1.4; m.group.scale.setScalar(1.05); m.next = 1.6 + slot * 0.33; m.age = 0; scene.add(m.group);
    const portal = circle(hue, 2.6, at); flashColumn(hue, 0.95, 4.4, at, 1.3); ringDust(at.clone().setY(0.15), [hue, "#ffffff"], 130, 4.5);
    sparks.emit({ n: 160, pos: at, spread: 0.7, vel: V(0, 2.6, 0), speed: 0.7, colors: [hue, "#ffffff"], life: 1.5, size: 0.14 });
    m.colors = [hue, "#ffffff"]; m.tag = hud.nameplate(e.name, e.task, hue); m.ready = false; audio.play("summon"); kick(0.08);
    run(1, (t) => { portal.material.uniforms.uPower.value = Math.min(1, t * 3); m.group.position.y = -1.7 * (1 - outBack(Math.min(1, t * 1.15))); }, () => { m.group.position.y = 0; m.ready = true; run(0.7, (t) => { portal.material.uniforms.uPower.value = 1 - t; }, () => drop(portal)); });
    minions.set(e.id, m);
  };
  const dismiss = (id, result) => {
    const m = minions.get(id); if (!m) return; minions.delete(id);
    const mid = m.at.clone().setY(0.8);
    if (result) hud.float(m.at.clone().setY(1.9), result, "loot");
    run(0.7, (t) => { m.group.position.y = ease(t) * 0.9; m.group.rotation.y += 0.3; m.group.scale.setScalar(1.05 * (1 - ease(t))); }, () => { scene.remove(m.group); });
    m.tag.remove(); flashColumn("#ffd27a", 0.7, 3.4, m.at, 1);
    sparks.emit({ n: 300, pos: mid, spread: 0.4, speed: 2.2, colors: [...m.colors, ...GOLD], life: 1.5, size: 0.17, target: chest, delay: 0.35 });
    after(1.1, () => ringDust(chest, GOLD, 60, 2));
  };

  // ---------------------------------------------------------------- events
  let shot = "intro", hold = 0;
  const cut = (name, seconds) => { shot = name; hold = seconds; };
  let clearing = false;
  const clear = () => {
    clearing = true; for (const id of [...minions.keys()]) dismiss(id); clearing = false;
    for (const m of verses.values()) { scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } verses.clear();
    eraseRoute(); boss.group.visible = false; Object.assign(bossState, { up: 0, dying: 0, flash: 0 }); hurt = 0; cut("intro", 1.6);
  };
  const handlers = {
    reset: clear,
    prompt: () => { flashColumn("#b8ffe9", 0.7, 6, MAGE_AT, 1); ringDust(MAGE_AT.clone().setY(0.2), WITCH, 90, 3); },
    thinking: (e) => { if (e.on) cut("think", 2.2); },
    "plan.show": (e) => { cut("plan", 60); drawRoute(e.steps); audio.play("summon"); },
    "plan.end": () => { eraseRoute(); cut("battle", 0); },
    tool: (e) => {
      hud.float(gemAt.clone().add(V(0, 0.5, 0)), `${e.name} ${e.detail}`, "cast"); mageState.arm = 1; audio.play("cast");
      const target = bossAt.clone().add(V((Math.random() - 0.5) * 1.2, Math.random() * 0.7, 0));
      after(0.12, () => bolt({ from: gemAt, to: target, colors: [`#${mageState.gem.getHexString()}`, "#ffffff"], onHit: (p) => boss.group.visible && damage(p, "", 0.12, WITCH) }));
    },
    "tool.error": (e) => {
      bossState.rear = 1;
      after(0.3, () => bolt({
        from: bossAt.clone().add(V(-1, 0.6, 0.6)), to: chest, colors: EMBER, size: 0.22, length: 0.38, arc: 0.4, onHit: (p) => {
          hurt = 1; kick(0.55); split = Math.max(split, 0.5 * calm); mageState.lean = -1; healthOrb.material.uniforms.uHit.value = 1; burst(p, [...BLOOD, ...EMBER], 260, 6); shock(p, 0.6); audio.play("hurt");
          hud.float(p.clone().setY(3.3), `${e.name} failed: ${e.detail}`, "wound");
        },
      }));
    },
    diff: (e) => {
      hud.scroll(e.file, e.lines); mageState.arm = 1; audio.play("cast");
      after(0.9, () => { for (let i = 0; i < 5; i++) after(i * 0.09, () => bolt({ from: V(-0.4 + i * 0.2, 4.4, 1), to: bossAt.clone().add(V((i - 2) * 0.35, 0, 0)), colors: i % 2 ? GOLD : WITCH, size: 0.1, length: 0.3, arc: 0.2, onHit: (p) => boss.group.visible && damage(p, "", 0.1, GOLD) })); });
    },
    scry: (e) => {
      const at = V(-1.7, 3.5, 0.4), eye = circle("#7fb4ff", 2.8, at, true), pupil = circle("#cfe2ff", 1.1, at.clone().setZ(0.45), true);
      hud.float(at.clone().add(V(0, 1.45, 0)), `Scrying: ${e.query}`, "scry"); audio.play("chant");
      run(2.8, (t, dt) => {
        const p = Math.min(1, t * 4, (1 - t) * 4); eye.material.uniforms.uPower.value = p * 1.2; pupil.material.uniforms.uPower.value = p;
        eye.scale.set(2.8, 2.8 * Math.max(0.05, Math.min(1, t * 6) * (Math.abs(t - 0.55) < 0.025 ? 0.1 : 1)), 1);
        sparks.emit({ n: Math.ceil(dt * 90), pos: at, spread: 1.5, colors: ["#7fb4ff", "#ffffff"], life: 0.8, size: 0.09, target: at });
      }, () => { drop(eye); drop(pupil); });
    },
    "minion.start": summon,
    "minion.end": (e, s) => { dismiss(e.id, clearing ? "" : e.result); },
    "spell.start": (e) => { verse(e.id, e.name); audio.play("chant"); cut("chant", 1.8); },
    "spell.end": (e, s) => {
      const m = verses.get(e.id); verses.delete(e.id);
      if (m) run(0.5, (t) => { m.scale.set(1 + t * 1.6, 1, 1 + t * 1.6); m.material.opacity = 1 - t; }, () => { scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); });
      mageState.arm = 1.6;
      if (!e.ok) { hud.float(chest, `Fizzled: ${e.detail}`, "wound"); return; }
      sparks.emit({ n: 420, pos: gemAt, spread: 0.3, vel: V(0, 9, 0), speed: 1.6, colors: WITCH, life: 0.9, size: 0.2 });
      if (s.quest) { cut("doom", 2.6); after(0.35, () => meteor(e.quest === 0 ? 1.15 : 0.7, e.detail)); }
    },
    "gate.ask": () => { hud.gate(true); audio.play("chant"); }, "gate.answer": (e) => { hud.gate(false, e.choice); audio.play(e.choice === "deny" ? "hurt" : "summon"); },
    "rest.start": () => { cut("rest", 60); audio.play("rest"); }, "rest.end": () => { cut("battle", 0); flashColumn("#ffd27a", 1.5, 7, MAGE_AT, 1.3); ringDust(MAGE_AT.clone().setY(0.2), GOLD, 200, 6); },
    rewind: (e) => {
      audio.play("rest"); hud.float(V(0, 4, 0), `Time turns back: ${e.to}`, "scry");
      const c = circle("#ffd27a", 13, V(0, 0, 0)); split = calm;
      run(1.7, (t, dt) => { c.material.uniforms.uPower.value = Math.sin(t * Math.PI); c.rotation.z = -t * 9; const a = Math.random() * 6.28; for (let i = 0; i < 5; i++) sparks.emit({ n: Math.ceil(dt * 160), pos: V(Math.cos(a + i) * 8, 0.3 + i * 0.5, Math.sin(a + i) * 8), spread: 0.4, colors: GOLD, life: 1, size: 0.16, target: chest }); }, () => drop(c));
    },
    loadout: (e) => {
      if (e.model) mageState.gem.set(GEMS[e.model] ?? "#ffffff");
      if (e.mode) ward.material.uniforms.uColor.value.set(WARDS[e.mode] ?? "#ffffff");
      const c = e.model ? GEMS[e.model] : e.mode ? WARDS[e.mode] : "#ff9a52";
      if (c) { ringDust(MAGE_AT.clone().setY(0.2), [c, "#ffffff"], 150, 5); burst(gemAt, [c, "#ffffff"], 90, 3); audio.play("cast"); }
    },
    "quest.start": () => {
      boss.group.visible = true; Object.assign(bossState, { up: 0, dying: 0, rear: 1.6 }); const mark = circle("#ff5a1e", 7.5, BOSS_AT); audio.play("meteor");
      run(1.5, (t, dt) => { bossState.up = outBack(Math.min(1, t * 1.05)); mark.material.uniforms.uPower.value = Math.min(1, t * 2.5); kick(0.2); sparks.emit({ n: Math.ceil(dt * 700), pos: BOSS_AT, spread: 1.7, vel: V(0, 4, 0), speed: 2, colors: EMBER, life: 1.3, size: 0.2, gravity: 4 }); },
        () => { kick(0.6); shock(BOSS_AT.clone().setY(1), 0.8); ringDust(BOSS_AT.clone().setY(0.2), EMBER, 420, 11); run(1, (t) => { mark.material.uniforms.uPower.value = 1 - t; }, () => drop(mark)); });
    },
    "quest.end": (e) => {
      run(1.9, (t, dt) => { bossState.dying = t; kick(0.16 * t); sparks.emit({ n: Math.ceil(dt * 1500 * t), pos: bossAt, spread: 1.3, speed: 2.6, vel: V(0, 2, 0), colors: [...EMBER, ...GOLD], life: 1.5, size: 0.2 }); }, () => {
        boss.group.visible = false; bossState.dying = 0; kick(1); split = calm; shock(bossAt, 1.8); world.flash(1.4); audio.play("win");
        burst(bossAt, [...GOLD, ...EMBER, ...WITCH], 2600, 15, 0.22); ringDust(BOSS_AT.clone().setY(0.3), GOLD, 900, 17);
        sparks.emit({ n: 700, pos: bossAt, spread: 1.4, speed: 4, colors: GOLD, life: 2.6, size: 0.18, target: chest, delay: 0.8 });
        flashColumn("#ffd27a", 2.8, 16, BOSS_AT, 1.8); hud.victory(); cut("victory", 4.2);
      });
    },
  };
  const unsubscribe = game.on((e, s) => { handlers[e.type]?.(e, s); hud.event(e, s); });

  // ---------------------------------------------------------------- frame
  const camPos = SHOTS.intro[0].clone(), camLook = SHOTS.intro[1].clone(), want = V(0, 0, 0), wantLook = V(0, 0, 0), shown = { health: 1, mana: 1, rate: 0 };
  let frames = 0, spent = 0;
  const update = (real) => {
    // Lower the resolution if this machine cannot keep up.
    spent += real; if (++frames === 90) { if (spent / 90 > 0.03 && ratio > 0.8) { ratio *= 0.8; resize(); } frames = 0; spent = 0; }
    const dt = real * slow, s = game.state; now += dt;
    for (const job of [...jobs]) { job.t += dt; const t = Math.min(1, job.t / job.length); job.step?.(t, dt); if (t >= 1) { jobs.delete(job); job.done?.(); } }
    sparks.material.uniforms.uTime.value = now; fx.uTime.value = now; for (const m of live) m.material.uniforms.uTime.value = now;
    const rage = boss.group.visible ? 1 - (s.quest?.left ?? 0) * 0.7 : 0; world.update(now, dt, rage, sparks);

    // mage
    const chanting = s.spells.size > 0, effort = EFFORT[s.loadout.effort] ?? 1, busy = s.loadout.haste ? 1.8 : 1;
    mageState.arm = damp(mageState.arm, chanting ? 0.75 : 0, 4, dt); mageState.lean = damp(mageState.lean, 0, 3.5, dt);
    mage.body.position.y = (chanting ? 0.32 + Math.sin(now * 2.2) * 0.08 : 0) * 1; mage.group.position.y = damp(mage.group.position.y, chanting || s.thinking ? 0.2 : 0, 3, dt);
    mage.body.rotation.x = mageState.lean * 0.4 + (s.resting ? 0.16 : 0) + Math.sin(now * 1.3) * 0.015; mage.body.rotation.z = Math.sin(now * 0.9 * busy) * 0.022;
    mage.arm.rotation.x = -mageState.arm * 0.65; mage.arm.position.y = 1.8 + mageState.arm * 0.22; mage.head.rotation.y = Math.sin(now * 0.7) * 0.12;
    mage.gem.rotation.y += dt * (1.5 + effort * 2) * busy; mage.gem.material.color.copy(mageState.gem).multiplyScalar(1.3 + effort * 0.9 + mageState.arm * 1.4); mage.light.color.copy(mageState.gem);
    mage.light.intensity = 9 + effort * 8 + mageState.arm * 26 + Math.sin(now * 9) * 1.2; mage.gem.getWorldPosition(gemAt);
    if (Math.random() < dt * (12 + effort * 26) * busy) sparks.emit({ pos: gemAt, spread: 0.14, vel: V(0, 0.9, 0), speed: 0.3, colors: [`#${mageState.gem.getHexString()}`], life: 1.2, size: 0.1 });
    if (s.loadout.haste) sparks.emit({ n: 2, pos: MAGE_AT, spread: 0.7, vel: V(0, 3.5, 0), colors: GOLD, life: 0.6, size: 0.07 });
    const ringPower = chantRing.material.uniforms.uPower; ringPower.value = damp(ringPower.value, chanting ? 1 : 0, 2.6, dt);
    for (const m of verses.values()) m.rotation.y -= dt * 0.75 * m.userData.spin;
    if (chanting) for (let i = 0; i < 3; i++) { const a = now * 1.7 + i * 2.09, r = 3.1; sparks.emit({ n: 2, pos: V(MAGE_AT.x + Math.cos(a) * r, 0.15, MAGE_AT.z + Math.sin(a) * r), spread: 0.05, vel: V(0, 0.7, 0), colors: WITCH, life: 1.5, size: 0.17, target: gemAt }); }
    halo.position.set(MAGE_AT.x, 4.15 + Math.sin(now * 2) * 0.06, MAGE_AT.z); halo.rotation.set(-1.15, 0, 0); halo.material.uniforms.uPower.value = damp(halo.material.uniforms.uPower.value, s.thinking ? 1.3 : 0, 4, dt);
    if (s.thinking) sparks.emit({ n: 3, pos: halo.position, spread: 1.5, colors: ["#b8ffe9", "#cfe2ff"], life: 0.9, size: 0.09, target: halo.position });
    if (s.resting) { sparks.emit({ n: 4, pos: MAGE_AT, spread: 1.4, vel: V(0, 1.5, 0), colors: GOLD, life: 2, size: 0.12 }); sparks.emit({ n: 2, pos: V(-2.4, 0.15, 2.6), spread: 0.16, vel: V(0, 2.1, 0), colors: EMBER, life: 0.8, size: 0.4 }); }

    // minions
    for (const m of minions.values()) {
      m.age += dt; const hop = Math.abs(Math.sin(m.age * 4.4 + m.slot)); if (m.ready) m.group.position.y = s.resting ? 0 : hop * 0.13;
      m.body.scale.y = 1 + (s.resting ? Math.sin(m.age * 2) * 0.03 : (hop - 0.5) * 0.09); m.body.rotation.x = s.resting ? 0.25 : 0; m.next -= dt; m.swing = damp(m.swing ?? 0, 0, 6, dt); m.arm.rotation.x = -m.swing * 1.5;
      if (m.next < 0 && m.ready && boss.group.visible && !s.resting && !s.gate && !s.plan) {
        m.next = 1.5 + Math.random() * 0.9; m.swing = 1;
        bolt({ from: m.at.clone().add(V(0.35, 1.1, 0.2)), to: bossAt.clone().add(V((Math.random() - 0.5) * 1.6, (Math.random() - 0.4) * 1.1, 0.3)), colors: m.colors, size: 0.075, length: 0.5, arc: 1.2, onHit: (p) => { sparks.emit({ n: 45, pos: p, speed: 3, colors: m.colors, life: 0.7, size: 0.12, gravity: 4 }); bossState.flash = Math.max(bossState.flash, 0.3); } });
      }
      m.tag.place(m.at.x, m.group.position.y + 1.75, m.at.z);
    }

    // boss
    if (boss.group.visible) {
      const b = bossState; b.flash = damp(b.flash, 0, 7, dt); b.rear = damp(b.rear, 0, 2.6, dt); b.heat = damp(b.heat, rage * 0.55 + b.dying * 2.5, 3, dt);
      const breath = Math.sin(now * 1.7); boss.group.position.set(BOSS_AT.x + b.flash * 0.16, (b.up - 1) * 4.2 + b.dying * 1.2, BOSS_AT.z); boss.group.scale.setScalar(1.42 * (1 + b.dying * 0.12));
      boss.body.position.y = 1.45 + breath * 0.055 + b.rear * 0.35; boss.body.rotation.x = -b.rear * 0.42 + breath * 0.018; boss.body.rotation.z = Math.sin(now * 23) * 0.05 * (b.dying + b.flash * 0.5);
      boss.head.rotation.set(Math.sin(now * 1.1) * 0.09, Math.sin(now * 0.8) * 0.16, 0); boss.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (b.rear * 0.55 + b.dying * 0.8 + 0.03 + Math.max(0, breath) * 0.03); });
      boss.legs.forEach((l, i) => { l.rotation.x = Math.sin(now * 2.4 + i * 1.7) * 0.05; l.rotation.z = Math.sin(now * 1.9 + i * 2.1) * 0.04; });
      boss.crack.uTime.value = now; boss.crack.uHeat.value = b.heat; boss.crack.uFlash.value = Math.min(1.2, b.flash); boss.core.intensity = 14 + b.heat * 40 + b.flash * 30;
      sparks.emit({ n: Math.random() < 0.3 + rage * 0.5 ? 1 : 0, pos: bossAt, spread: 1.6, vel: V(0, 1.4, 0), speed: 0.4, colors: EMBER, life: 1.8, size: 0.13 });
    }

    // camera
    if ((hold -= real) < 0) shot = "battle";
    const [p, l] = SHOTS[shot], back = Math.max(1, 1.72 / camera.aspect); want.copy(p).sub(l).multiplyScalar(back).add(l); wantLook.copy(l);
    want.x += Math.sin(now * 0.23) * 0.55 * calm; want.y += Math.sin(now * 0.31) * 0.16 * calm;
    const speed = shot === "doom" ? 3.4 : shot === "battle" ? 1.9 : 2.3; for (const k of ["x", "y", "z"]) { camPos[k] = damp(camPos[k], want[k], speed, real); camLook[k] = damp(camLook[k], wantLook[k], speed, real); }
    shake = damp(shake, 0, 5.5, real); const q = shake * 0.34;
    camera.position.set(camPos.x + (Math.random() - 0.5) * q, camPos.y + (Math.random() - 0.5) * q, camPos.z); camera.lookAt(camLook); camera.rotation.z += (Math.random() - 0.5) * q * 0.05; camera.updateMatrixWorld();

    // screen and orbs
    hurt = damp(hurt, 0, 2.4, real); split = damp(split, 0, 3, real); fx.uHurt.value = hurt + (s.health < 0.15 ? 0.22 + Math.sin(now * 5) * 0.08 : 0); fx.uSplit.value = split; fx.uRest.value = damp(fx.uRest.value, s.resting ? 0.8 : 0, 2.5, real);
    for (const [m, key] of [[healthOrb, "health"], [manaOrb, "mana"]]) { const u = m.material.uniforms; shown[key] = damp(shown[key], s[key], 3, real); u.uTime.value = now; u.uLevel.value = shown[key]; u.uHit.value = damp(u.uHit.value, 0, 3, real); u.uLow.value = s[key] < 0.2 ? 1 : 0; }
    shown.rate = damp(shown.rate, s.rate, 2, real); hud.update(real, s, shown);
  };
  const render = () => { renderer.autoClear = true; composer.render(); renderer.autoClear = false; renderer.setRenderTarget(null); renderer.clearDepth(); renderer.render(hudScene, hudCamera); };
  resize(); camera.position.copy(camPos); camera.lookAt(camLook); camera.updateMatrixWorld();
  return { update, render, dispose() { unsubscribe(); removeEventListener("resize", resize); renderer.dispose(); root.replaceChildren(); } };
}
