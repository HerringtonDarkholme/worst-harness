import * as THREE from "three";
import { LABEL } from "../../engine/fonts.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import fastback from "../../../assets/vehicles/fastback.glb";
import gt from "../../../assets/vehicles/gt.glb";
import mid from "../../../assets/vehicles/mid.glb";
import truckFile from "../../../assets/vehicles/truck.glb";
import { breath } from "../../engine/breath.js";
import { createParticles } from "../../engine/particles.js";
import { castUniforms } from "./casts.js";
import { createBadge } from "./plates.js";
import { canvasTexture } from "./textures.js";
import { OURS } from "./way.js";
import { weave } from "../../engine/weave.js";
import { buildCity } from "./world/city.js";
import { flare } from "./world/flare.js";
import { createRig, dress, HULLS, partsMaterial, surface } from "./world/light.js";
import { createFleet, PAINTS, parseVehicles } from "./world/vehicles.js";
import { createToys, REAL, TOY } from "./world/toy.js";
import { GROUND, RAIN, ROAD, SKY, TUNNEL } from "./world/road.js";
import { buildRoadside, gantryFrame, portal, sprayGeometry, sprayMaterial } from "./world/roadside.js";

const models = await parseVehicles({ gt, mid, fastback, truck: truckFile }); // decoded once, before the first frame
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SIGN = `600 px ${LABEL}`;

// The hazard lights are in the lamps that the car has: the outer ends of the red bar turn amber, and each corner gets the soft star that a lamp has in the rain. No light of its own; the wet road mirrors it.
const CORNERS = { gt: [[0.84, 0.72, 1.95], [0.74, 0.56, -2.02]], mid: [[0.86, 0.73, 1.95], [0.76, 0.6, -1.86]], fastback: [[0.84, 0.79, 2.2], [0.76, 0.6, -2.04]] };
function amberLamps(kind, v, rig, toy) {
  const at = { value: new THREE.Vector2(0, 0) }, [rear, nose] = CORNERS[kind], both = ([x, y, z]) => [[-x, y, z], [x, y, z]], look = { color: [1, 0.44, 0.05], size: 0.36, gleam: 0.009 }, flares = [flare(rig, both(rear), look), flare(rig, both(nose), { ...look, face: -1 })];
  for (const m of v.all("lamp_glow")) { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.uAmber = at; s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform vec2 uAmber;\nvoid main() {").replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, vec3(9., 3.7, .30), smoothstep(.50, .56, abs(vRoad.x - uAmber.x)) * uAmber.y);\n#include <opaque_fragment>"); }; m.customProgramCacheKey = () => `${key} amber`; }
  return { flares, set(k) { at.value.set(v.g.position.x + Math.sin(v.g.rotation.y) * v.tailZ, k); toy.uniforms.uAmber.value = k; flares[0].power(k * 1.5); flares[1].power(k * 1.7); } };
}

// The cars and the truck. Every standard or physical material goes through `bend`: it follows the road's curve and receives the street
// lamps, their moving reflections and the other vehicles' tail light. No PointLights: adding one at run time recompiles every lit material.
async function buildVehicles(bend, rig) {
  const fleet = createFleet(models, { patch: bend }); await breath(); const toys = createToys(models, rig), kinds = ["gt", "mid", "fastback"], garage = [];
  const makeCar = (name, slot, paint) => { // a car that has left the scene is used again, with a new plate and its paint
    const kind = kinds[slot % kinds.length]; let c = garage.find((x) => x.kind === kind && !x.g.parent);
    if (!c) { const v = fleet.car(kind); c = { ...v, kind, tail: v.tailZ, badge: createBadge(kind, rig, bend), skins: v.all("paint"), house: v.all("lamp_housing"), toy: toys.car(kind) }; c.amber = amberLamps(kind, v, rig, c.toy); c.g.traverse((o) => { if (o.isMesh) o.layers.set(REAL); }); c.body.add(c.badge.g, c.toy.mesh, ...c.amber.flares); c.badge.body.layers.set(REAL); c.distance = (d) => { v.distance(d); c.badge.body.visible = d < 15; }; c.brake = (k) => { v.brake(k); c.toy.brake(k); }; garage.push(c); } c.amber.set(0); c.badge.off(); c.real = paint ?? PAINTS[kind]; c.plate(name); c.paint(paint ?? PAINTS[kind]); return c;
  };
  // The car that is ours, seen from outside: the paint of the bonnet in front of us.
  const own = () => { const g = new THREE.Group(), toy = toys.car("gt"); toy.paint(new THREE.Color(0x39404c).multiplyScalar(0.6), new THREE.Color(0x0b0d11)); toy.brake(0.15); toy.mesh.layers.set(OURS); g.add(toy.mesh); return { g, tailZ: new THREE.Box3().setFromObject(models.gt).max.z }; };
  toys.shape("gt"); await breath(); return { makeCar, own: own(), truck: fleet.truck(), /** the first car of a kind, a piece at a time */ async ready(slot) { const kind = kinds[slot % kinds.length]; for (const f of [fleet.roll, toys.shape]) { await breath(); f(kind); } await breath(); } };
}

export async function buildExterior(env) { // in pieces: see engine/breath.js
  const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.22; scene.fog = new THREE.FogExp2(0x0d0908, 0.0085);
  const shared = { uScroll: { value: 0 }, uBend: { value: 0 }, uTime: { value: 0 }, uSpeed: { value: 0 }, uWet: { value: 1 } }, rig = Object.assign(createRig(shared), castUniforms()), bend = (m) => dress(m, rig);
  let seed = 1 + (weave.seed % 2147483000); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, add = (o, parent = scene) => { o.frustumCulled = false; parent.add(o); return o; };

  const sky = add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ vertexShader: SKY.vert, fragmentShader: SKY.frag, side: THREE.BackSide, depthWrite: false, uniforms: rig }))); sky.renderOrder = 2; // near things first, so the depth test spares the dear shaders behind them
  const road = add(new Reflector(new THREE.PlaneGeometry(17, 700, 1, 175), { textureWidth: 800, textureHeight: 450, multisample: 0, clipBias: 0.002, shader: ROAD })); road.rotation.x = -Math.PI / 2; road.position.set(1.8, 0, -260); Object.assign(road.material.uniforms, rig); const wet = road.getRenderTarget().texture; wet.generateMipmaps = true; wet.minFilter = THREE.LinearMipmapLinearFilter; // blurred lookups, so small lamps smear and do not sparkle
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(130, 700, 1, 100).rotateX(-Math.PI / 2), surface(rig, GROUND))); ground.position.set(0, -0.12, -260);

  await breath(); const { city, boards, glows } = buildCity(rig, rnd); city.renderOrder = 1; scene.add(city, boards); await breath(); const { lamps, beams, hidden } = await buildRoadside(rig, scene, rnd, glows); await breath();

  // overhead signs: the git branch, or the options of a question
  const parts = partsMaterial(rig), signs = [0, 1, 2, 3].map((i) => { const map = canvasTexture(1024, 512, () => {}), m = add(new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.25), surface(rig, { uniforms: { tMap: { value: map } }, vert: `varying vec2 vUv; void main(){ vUv=uv; place(position,normal); }`, frag: `varying vec2 vUv; uniform sampler2D tMap; void main(){ vec3 d=cameraPosition-vB,v=normalize(d); vec3 alb=texture2D(tMap,vUv).rgb; vec2 q=vUv*vec2(4.,2.); float seam=smoothstep(.0,.012,min(fract(q.x),1.-fract(q.x))); float dirt=.82+.28*fbm(vUv*vec2(7.,3.))-.22*noise(vec2(vUv.x*60.,vUv.y*2.)); float wash=.55+.45*exp(-vUv.y*1.3); vec3 c=alb*dirt*mix(.8,1.,seam)*(vec3(1.,.95,.86)*1.35*wash+ownLight(vP,v)*1.6)+alb*lampLight(vP,normalize(vN))*.4; gl_FragColor=vec4(air(c,length(d)),1.); }` })), scene); m.position.set([1.8, -3.2, 6.8, 8.8][i], 7, 0); m.userData.map = map; const back = add(new THREE.Mesh(new RoundedBoxGeometry(4.6, 2.35, 0.1, 2, 0.04), bend(new THREE.MeshStandardMaterial({ color: 0x3a3c3e, metalness: 0.6, roughness: 0.5 }))), m); back.position.z = -0.06; return m; });
  await breath(); const gantry = new THREE.Group(); add(new THREE.Mesh(gantryFrame(), parts), gantry); gantry.add(...signs); scene.add(gantry);
  const paintSign = (i, big, small) => signs[i].userData.map.redraw((g, w, h) => { g.fillStyle = "#0b5b3b"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e9efe9"; g.lineWidth = 12; g.beginPath(); g.roundRect(20, 20, w - 40, h - 40, 34); g.stroke(); g.fillStyle = "#f1f4ef"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = SIGN.replace(" px", " 84px"); g.fillText(small, w / 2, h * 0.27); let size = 190; do { g.font = SIGN.replace(" px", ` ${size}px`); size -= 8; } while (g.measureText(big).width > w - 110 && size > 40); g.fillText(big, w / 2, h * 0.64); });

  // vehicles, and the light, shadow and spray around them
  await breath(); const vehicles = await buildVehicles(bend, rig); await breath(); const sprayM = sprayMaterial(rig), carSpray = sprayGeometry(1.15, 1.0), truckSpray = sprayGeometry(1.75, 1.9), spray = (g, geometry, z) => { const s = add(new THREE.Mesh(geometry, sprayM), g); s.position.z = z; s.renderOrder = 3; };
  const { truck } = vehicles; truck.g.visible = false; scene.add(truck.g); spray(truck.g, truckSpray, 3.3); const convoy = new Set();
  // Our own car as the world sees it: the seat, the bonnet and the headlamps move across the road together.
  const nose = new THREE.Group(); scene.add(nose);
  nose.add(vehicles.own.g);
  // Lights stay in the scene for good: adding or removing one would recompile every lit material.
  const headlight = new THREE.SpotLight(0xfff1dc, 900, 70, 0.42, 0.7, 1.7); headlight.position.set(0, 0.8, -2); headlight.target.position.set(2, 0.9, -20); nose.add(headlight, headlight.target);
  const blast = new THREE.PointLight(0xff8a3a, 0, 60, 1.6); blast.tint = (r, g, b) => { blast.color.setRGB(r, g, b); rig.uBlastTint.value.setRGB(r, g, b); }; scene.add(blast); scene.add(new THREE.HemisphereLight(0x5a4a44, 0x100c0b, 0.8));

  await breath(); const tunnel = add(new THREE.Mesh(new THREE.CylinderGeometry(8.7, 8.7, 330, 64, 90, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), surface(rig, { ...TUNNEL, side: THREE.DoubleSide }))); tunnel.position.set(1.8, 0, -900); add(new THREE.Mesh(portal(), parts), tunnel).position.z = 165;
  const drops = 2200, pos = new Float32Array(drops * 6), end = new Float32Array(drops * 2); for (let i = 0; i < drops; i++) { const p = [(rnd() - 0.5) * 26, rnd() * 9, rnd() * 44]; pos.set([...p, ...p], i * 6); end[i * 2 + 1] = 1; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); rg.setAttribute("aEnd", new THREE.BufferAttribute(end, 1)); const rain = add(new THREE.LineSegments(rg, new THREE.ShaderMaterial({ vertexShader: RAIN.vert, fragmentShader: RAIN.frag, uniforms: rig, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  const sparks = createParticles(scene); sparks.material.uniforms.uCore.value = 0;

  // Compile every vehicle shader on the first frames, behind the loading moment, so the chase starts without a hitch.
  const warm = new THREE.Group(), seen = new Set(), speck = (o, m) => { const s = new THREE.Mesh(o.geometry, m); s.scale.setScalar(1e-4); s.castShadow = o.castShadow; s.receiveShadow = o.receiveShadow; return s; }; /* with its own geometry: a shader also depends on what the geometry brings */ warm.position.y = -60; scene.add(warm); let views = 0;
  const all = [truck.g, flare(rig, [[0, 0, 0]])]; for (const i of [0, 1, 2]) { await vehicles.ready(i); all.push(vehicles.makeCar("x", i).g); } await breath();
  for (const g of all) g.traverse((o) => { for (const m of [o.material ?? []].flat()) { const key = `${m.uuid} ${Object.keys(o.geometry.attributes)}`; if (!seen.has(key)) { seen.add(key); add(speck(o, m), warm); } } });

  // Hands the shaders where the tunnel, the blast and every vehicle are, just before each view is drawn.
  // On the screen in the dash the subagents' cars are plain bright things in their own colour, and everyone else is grey. In the wet road they keep their paint.
  const show = new THREE.Color(), glow = new THREE.Color(), GREY = new THREE.Color(0x4a4d52), DARK = new THREE.Color(0x000000), paintAll = (over) => { for (const c of convoy) { const mine = c.crew && c.badge.color && c.badge.g.visible; if (!over) { c.toy.paint(show.set(c.real).multiplyScalar(0.5), DARK); continue; } show.set(mine ? c.badge.color : 0x33363a); if (mine) { show.setRGB(show.r ** 1.35, show.g ** 1.35, show.b ** 1.35); c.toy.paint(show, glow.copy(show).multiplyScalar(0.16), 1); } else c.toy.paint(glow.copy(show).multiplyScalar(0.45), show.copy(GREY).multiplyScalar(0.012)); } };
  const ahead = []; scene.onAfterRender = () => { for (const g of ahead) g.visible = true; ahead.length = 0; };
  scene.onBeforeRender = (renderer, scene_, eye) => {
    if (eye?.userData.back) for (const { g } of convoy) if (g.visible && g.position.z < -6) { g.visible = false; ahead.push(g); } // the mirror looks back: nothing in front of us is in it
    const over = !!eye?.userData.over; rig.uDull.value = 0; paintAll(over);
    if (++views === 12) scene.remove(warm); shared.uScroll.value %= 13440; // a whole number of every loop out there, and small enough for float noise
    const deep = 165 * tunnel.scale.z; rig.uTube.value.set(tunnel.position.z - deep, tunnel.position.z + deep); rig.uBlast.value.set(blast.position.x, blast.position.y, blast.position.z, blast.intensity * 0.12); let n = 0;
    const ours = vehicles.own;
    const mark = (p, tail, y, k, w, l) => { if (n === HULLS) return; const x = p.x - shared.uBend.value * p.z * p.z; rig.uTails.value[n].set(x, y, p.z + tail + 0.12, k); rig.uHulls.value[n++].set(x, p.z, w, l); }; if (over) mark(nose.position, ours.tailZ, 0.78, 0.8, 0.95, 2.25); if (truck.g.visible) mark(truck.g.position, 3.3, 3.09, truck.glow.intensity * 0.17, 1.45, 3.4); for (const c of [...convoy].sort((p, q) => q.g.position.z - p.g.position.z)) { c.distance(Math.abs(c.g.position.z)); mark(c.g.position, c.tail, 0.78, 0.75, 0.95, 2.25); }
    for (; n < HULLS; n++) { rig.uTails.value[n].w = 0; rig.uHulls.value[n].y = 999; }
  };

  // The road's reflection pass skips what its blur would erase, and the rear-view mirror goes without one.
  const reflectScene = road.onBeforeRender.bind(road), skipped = [ground, rain, ...hidden].filter(Boolean);
  road.onBeforeRender = (renderer, s, camera) => { const back = camera.matrixWorld.elements[10] < 0 || !!camera.userData.plain; road.material.uniforms.uMirror.value = back ? 1 : 0; if (back) return; const sees = road.getReflectionCamera(camera).layers; sees.enable(TOY); sees.disable(REAL); const was = skipped.map((o) => o.visible); for (const o of skipped) o.visible = false; reflectScene(renderer, s, camera); skipped.forEach((o, i) => { o.visible = was[i]; }); };

  let looks = 0; const lampsAt = { gt: [0.74, 0.56, -2.02], mid: [0.76, 0.6, -1.86], fastback: [0.76, 0.6, -2.04] };
  return {
    scene, rig, shared, road: road.material.uniforms, truck, own: vehicles.own, sparks, blast, signs, gantry, paintSign, tunnel, headlight, beams, lamps, city, nose, parts,
    addBonnet(mesh) { mesh.traverse((o) => { if (o.isMesh) o.material = bend(o.material); o.layers.set(2); }); nose.add(mesh); /* only for the eye in our seat */ },
    bendAt: (z) => shared.uBend.value * z * z, flare: (...a) => flare(rig, ...a),
    // A car for the traffic: paint and look are optional. `lamps.power(v)` lights its headlamps, which only the mirror sees.
    car(name, { paint, look } = {}) {
      const inUse = [...convoy].map((c) => c.look), slot = look ?? [0, 1, 2].find((i) => !inUse.includes(i)) ?? looks++ % 3, v = vehicles.makeCar(name, slot, paint);
      if (!v.lamps) { const [x, y, z] = lampsAt[v.kind]; v.lamps = flare(rig, [[-x, y, z], [x, y, z]], { face: -1, size: 0.42 }); v.g.add(v.lamps); spray(v.g, carSpray, v.tail); } v.g.rotation.set(0, 0, 0); v.lamps.power(0.9);
      const c = { ...v, look: slot }; scene.add(c.g); convoy.add(c); c.remove = () => { convoy.delete(c); scene.remove(c.g); }; return c;
    },
  };
}

// What the cabin's metal and leather reflect: rows of lamps, dark sky, a few city lights.
export function cabinEnvironment(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x05050a); const box = (color, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  for (let i = 0; i < 6; i++) { box(0xffa860, 16, -5, 6, -14 + i * 5, 1.1, 0.15, 0.4); box(0xffa860, 12, 7, 6, -12 + i * 5, 1.1, 0.15, 0.4); }
  box(0x7a4a38, 0.6, 0, 0.2, -18, 40, 3.2, 0.2); box(0x5b86ff, 2.4, -13, 3, -9, 0.3, 4, 2); box(0xff3c78, 2, 14, 3, -11, 0.3, 3, 2); box(0xffe2c0, 1.2, 2, 2.4, -16, 7, 1.2, 0.2); box(0x201612, 1, 0, -4, 0, 40, 0.2, 40); box(0xfff0dd, 1.6, -1, 5, 9, 5, 0.6, 0.3);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.015).texture; p.dispose(); return t;
}
