// Everything between the kerb and the buildings: lamp posts, barriers, noise walls, bridges, trees, other traffic, and light in wet air.
import * as THREE from "three";
import { weave } from "../../../engine/weave.js";
import { canvasTexture } from "../textures.js";
import { createKit } from "./kit.js";
import { partsMaterial, surface } from "./light.js";

const L = 420, WET = { color: 0x4a453e, rough: 0.55 }, STEEL = { color: 0x6d6f70, rough: 0.42, metal: 0.8 }, DARK = { color: 0x1a1b1d, rough: 0.6, metal: 0.4 }, CONCRETE = { color: 0x6e6a62, rough: 0.8 }, AMBER = { color: 0xff8a20, rough: 0.3, retro: 1 }, WHITE = { color: 0xd8d6cc, rough: 0.3, retro: 0.8 };

const instances = (geometry, material, list) => { const o = new THREE.InstancedMesh(geometry, material, list.length), t = new THREE.Object3D(); list.forEach(([p, r = 0, s = 1], i) => { t.position.set(...p); t.rotation.set(0, r, 0); t.scale.setScalar(s); t.updateMatrix(); o.setMatrixAt(i, t.matrix); }); o.frustumCulled = false; return o; };
const READY = 40; // draws, in all the views
/** Things that come and go: `put(slot, list)` says what stands on one piece of the road. Only what stands is drawn. */
const crowd = (geometry, material, most) => {
  const mesh = new THREE.InstancedMesh(geometry, material, most), t = new THREE.Object3D(), slots = new Map(); let seen = 0; mesh.onBeforeRender = () => { if (++seen > READY && !mesh.count) mesh.visible = false; }; const pick = geometry.attributes.aPick; mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return { mesh, put(slot, list) {
    if (!list.length && !slots.get(slot)?.length) return; slots.set(slot, list); let i = 0;
    for (const l of slots.values()) for (const { p, r = 0, s = 1, pick: q } of l) { if (i === most) break; t.position.set(...p); t.rotation.set(0, r, 0); t.scale.setScalar(s); t.updateMatrix(); mesh.setMatrixAt(i, t.matrix); if (pick) pick.setXY(i, ...q); i++; }
    mesh.count = i; mesh.visible = i > 0 || seen <= READY; /* at first it is drawn even when empty, so that its shader is ready before the first one comes */ mesh.instanceMatrix.needsUpdate = true; if (pick) pick.needsUpdate = true;
  } };
};
const TREES = 100, FAR = 840, clampTo = (x, a, b) => Math.min(b, Math.max(a, x)); // FAR: the loop of whatever crosses the road, a whole number of lamps and of the road's own start-over
const along = (loop, step, z0 = 0) => Array.from({ length: Math.round(loop / step) }, (_, i) => [[0, 0, z0 - i * step]]);

// 30 m of verge, the unit that repeats.
const bay = () => {
  const k = createKit(), profile = new THREE.Shape(); [[-0.3, 0], [-0.3, 0.08], [-0.14, 0.34], [-0.09, 0.86], [0.09, 0.86], [0.14, 0.34], [0.3, 0.08], [0.3, 0]].forEach(([x, y], i) => (i ? profile.lineTo(x, y) : profile.moveTo(x, y)));
  const wall = new THREE.ExtrudeGeometry(profile, { depth: 5.96, bevelEnabled: false });
  for (const [x, arm] of [[-6.5, 1], [10.1, -1]]) {
    k.add(new THREE.CylinderGeometry(0.075, 0.13, 8.4, 12), STEEL, [x, 4.2, 0]); k.slab(0.42, 0.5, 0.42, 0.04, CONCRETE, [x, 0.25, 0]); k.box(0.2, 0.42, 0.03, DARK, [x, 1.3, 0.12]);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 8.3, 0), new THREE.Vector3(x, 9.05, 0), new THREE.Vector3(x + arm * 1.55, 9.0, 0)); k.add(new THREE.TubeGeometry(curve, 10, 0.05, 8), STEEL); k.slab(0.95, 0.15, 0.34, 0.05, DARK, [x + arm * 1.95, 8.98, 0], [0, 0, 0]);
  }
  for (let i = 0; i < 5; i++) for (const x of [-6.1, 9.75]) k.add(wall, WET, [x, 0, -15 + i * 6]);
  for (let i = 0; i < 3; i++) for (const [x, s] of [[-5.98, 1], [9.63, -1]]) { k.box(0.02, 0.09, 0.11, s > 0 ? WHITE : AMBER, [x, 0.7, -10 + i * 10]); k.box(0.04, 0.11, 0.02, s > 0 ? WHITE : AMBER, [x + s * 0.03, 0.93, -10 + i * 10]); }
  // steel rail behind the right wall, and the median fence on the left
  for (const x of [11.2]) { for (let i = 0; i < 8; i++) k.box(0.1, 0.9, 0.14, STEEL, [x, 0.4, -13 + i * 3.75]); for (let i = 0; i < 5; i++) for (const [y, d] of [[0.62, 0.03], [0.72, 0.075], [0.82, 0.03]]) k.box(d, 0.08, 6, STEEL, [x - 0.08, y, -12 + i * 6]); }
  for (let i = 0; i < 16; i++) k.box(0.02, 0.62, 0.22, { color: 0x1d2a20, rough: 0.7 }, [-6.1, 1.16, -14 + i * 1.9], [0, 0.6, 0]);
  k.slab(0.5, 1.15, 0.8, 0.03, { color: 0x4a4f4c, rough: 0.6 }, [12.2, 0.5, 6.4]); k.box(0.35, 0.35, 0.01, { color: 0xc9b24a, rough: 0.4, retro: 0.4 }, [12.2, 0.7, 6.81]);
  return k.build();
};
const noiseWall = () => { const k = createKit(); for (let i = 0; i < 5; i++) { const z = -14 + i * 6; k.box(0.18, 4.2, 0.2, STEEL, [12.8, 1.9, z]); k.box(0.12, 1.5, 5.8, { color: 0x55524c, rough: 0.9 }, [12.8, 0.6, z + 3]); for (let j = 0; j < 9; j++) k.box(0.04, 0.09, 5.8, { color: 0x3a3e3c, rough: 0.8 }, [12.7, 1.5 + j * 0.13, z + 3]); k.box(0.05, 1.05, 5.8, { color: 0x10181a, rough: 0.08 }, [12.8, 3.25, z + 3]); k.box(0.14, 0.08, 5.8, STEEL, [12.8, 3.82, z + 3]); k.box(0.14, 0.08, 5.8, STEEL, [12.8, 2.7, z + 3]); } return k.build(); };
const bridge = () => { const k = createKit(), C = { color: 0x5f5a52, rough: 0.85 }; for (let i = 0; i < 9; i++) { const x = -52 + i * 13; k.box(13, 0.9, 9, C, [x, 10.9, 0]); k.box(13, 1.0, 0.25, C, [x, 11.8, 4.4]); k.box(13, 1.0, 0.25, C, [x, 11.8, -4.4]); for (const z of [-3.4, -1.2, 1.2, 3.4]) k.box(13, 0.7, 0.55, C, [x, 10.15, z]); k.box(13, 0.05, 0.05, STEEL, [x, 12.6, 4.4]); for (let j = 0; j < 4; j++) k.box(0.05, 0.4, 0.05, STEEL, [x - 5 + j * 3.3, 12.4, 4.4]); } for (const x of [-26.5, -7.3, 12.6, 27]) { for (const z of [-2.4, 2.4]) k.rod(0.62, 11, C, [x, 4.6, z], [0, 0, 0], 20); k.slab(1.8, 0.9, 7.6, 0.08, C, [x, 9.5, 0]); } k.box(3.2, 0.5, 0.02, { color: 0xcaa61c, rough: 0.4, retro: 0.6 }, [1.8, 11.2, 4.55]); for (let i = 0; i < 7; i++) k.box(0.22, 0.5, 0.01, { color: 0x0a0a0a, rough: 0.6 }, [0.5 + i * 0.44, 11.2, 4.57], [0, 0, 0.5]); return k.build(); };

// Three more ways over the road, on the same pillars: a lit footbridge, a railway on steel girders, and pipes on a lattice.
const PILLARS = [-26.5, -7.3, 12.6, 27];
const footbridge = () => { const k = createKit(), W = { color: 0xffc98a, rough: 0.4, glow: 0.35 }; for (let i = 0; i < 9; i++) { const x = -26.6 + i * 6.7; k.box(6.7, 0.35, 3, CONCRETE, [x, 9.7, 0]); k.box(6.7, 0.25, 3.2, DARK, [x, 12.7, 0]); for (const z of [-1.45, 1.45]) { k.box(6.5, 1.5, 0.04, W, [x, 11.7, z]); k.box(6.7, 1.0, 0.08, DARK, [x, 10.4, z]); for (let j = 0; j < 4; j++) k.box(0.09, 2.7, 0.14, STEEL, [x - 3.3 + j * 1.67, 11.2, z]); } } for (const x of PILLARS) { k.rod(0.38, 10.4, CONCRETE, [x, 4.3, 0], [0, 0, 0], 16); k.slab(1.2, 0.5, 3, 0.06, CONCRETE, [x, 9.35, 0]); } for (const x of [-30.4, 30.4]) k.box(2.4, 13, 3.6, CONCRETE, [x, 5.6, 0]); return k.build(); };
const railway = () => { const k = createKit(), G = { color: 0x3c4a44, rough: 0.6, metal: 0.4 }; for (let i = 0; i < 9; i++) { const x = -52 + i * 13; k.box(13, 0.3, 6.4, DARK, [x, 10.1, 0]); for (const z of [-3.3, 3.3]) { k.box(13, 2.2, 0.12, G, [x, 10.9, z]); for (const y of [9.85, 12.0]) k.box(13, 0.14, 0.6, G, [x, y, z]); for (let j = 0; j < 6; j++) k.box(0.1, 2.1, 0.5, G, [x - 5.4 + j * 2.17, 10.9, z]); } for (const z of [-0.75, 0.75]) k.box(13, 0.16, 0.08, STEEL, [x, 10.4, z]); } for (const x of [-46, -20, 6, 32]) { k.rod(0.11, 6, STEEL, [x, 14.6, -3.5], [0, 0, 0], 8); k.box(0.1, 0.1, 3.8, STEEL, [x, 17.0, -1.8]); } k.box(104, 0.03, 0.03, DARK, [0, 16.4, 0]); for (const x of PILLARS) for (const z of [-2.5, 2.5]) { k.box(0.9, 11, 0.9, G, [x, 4.4, z]); k.box(1.5, 0.35, 1.5, CONCRETE, [x, 0.4, z]); } return k.build(); };
const pipes = () => { const k = createKit(), P = [{ color: 0x6b5a48, rough: 0.6, metal: 0.3 }, { color: 0x50585a, rough: 0.5, metal: 0.5 }, { color: 0x6a3426, rough: 0.7 }]; for (let i = 0; i < 27; i++) { const x = -39 + i * 3; for (const z of [-1.5, 1.5]) { k.box(3, 0.12, 0.12, STEEL, [x, 10, z]); k.box(3, 0.12, 0.12, STEEL, [x, 12.2, z]); k.box(0.1, 2.2, 0.1, STEEL, [x - 1.5, 11.1, z]); k.box(3.7, 0.09, 0.09, STEEL, [x, 11.1, z], [0, 0, i % 2 ? 0.633 : -0.633]); } k.box(0.12, 0.12, 3, STEEL, [x - 1.5, 10, 0]); } [[0.42, 10.5, -0.8, 0], [0.28, 10.4, 0.2, 1], [0.2, 10.3, 0.9, 2], [0.2, 11.2, -0.9, 1]].forEach(([r, y, z, m]) => k.rod(r, 80, P[m], [0, y, z], [0, 0, Math.PI / 2], 14)); for (const x of PILLARS) for (const z of [-1.4, 1.4]) k.box(0.34, 11, 0.34, STEEL, [x, 4.5, z]); return k.build(); };

// A dark saloon for other traffic. It faces -z, so the side toward us shows tail lamps.
const saloon = () => { const k = createKit(), P = { color: 0x202327, rough: 0.3, metal: 0.4 }, G = { color: 0x050607, rough: 0.06 }, T = { color: 0x0a0a0a, rough: 0.9 }; k.slab(1.8, 0.55, 4.4, 0.16, P, [0, 0.62, 0]); k.slab(1.45, 0.55, 2.2, 0.2, G, [0, 1.12, 0.25]); k.slab(1.3, 0.08, 1.4, 0.04, P, [0, 1.4, 0.25]); for (const x of [-0.8, 0.8]) for (const z of [-1.35, 1.35]) k.rod(0.32, 0.2, T, [x, 0.32, z], [0, 0, Math.PI / 2], 14); for (const s of [-1, 1]) { k.slab(0.4, 0.11, 0.05, 0.02, { color: 0xff1408, glow: 3.5 }, [s * 0.62, 0.74, 2.2]); k.slab(0.36, 0.12, 0.05, 0.02, { color: 0xfff0d8, glow: 9 }, [s * 0.6, 0.66, -2.2]); } return k.build(); };

const treeCard = () => canvasTexture(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; g.lineCap = "round"; for (let t = 0; t < 2; t++) { const cx = w * (0.25 + 0.5 * t), limb = (x, y, a, len, wide, n) => { const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len, k = 120 + r() * 70; g.strokeStyle = `rgb(${k},${k * 0.92},${k * 0.8})`; g.lineWidth = wide; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + X) / 2 + (r() - 0.5) * len * 0.2, (y + Y) / 2, X, Y); g.stroke(); if (n <= 0) return; const m = 2 + (r() > 0.55 ? 1 : 0); for (let i = 0; i < m; i++) { const lead = i === 0; limb(X, Y, a + (lead ? (r() - 0.5) * 0.5 : (r() > 0.5 ? 1 : -1) * (0.45 + r() * 0.5)) - Math.cos(a) * 0.12, len * (lead ? 0.84 : 0.55 + r() * 0.2), Math.max(0.7, wide * (lead ? 0.74 : 0.5)), n - (lead ? 1 : 1.6)); } }; g.save(); g.beginPath(); g.rect(t * w * 0.5, 0, w * 0.5, h); g.clip(); limb(cx, h, -Math.PI / 2 + (r() - 0.5) * 0.1, h * 0.2, 10, 10); g.restore(); } });

// Light scattered by wet air: one additive quad per source, turned to the camera.
const HALO = { vert: `attribute vec3 aAt,aCol; attribute vec4 aFall,aMove; varying vec2 vQ; varying vec3 vC; varying vec4 vF; void main(){ // aFall: radius, core, downward bias, gleam; aMove: loop, speed, loop anchor, blink
      float gone=0.; vec3 p=aAt; float z=mod(aMove.z+uScroll+uTime*aMove.y,aMove.x)-(aMove.x-90.); if(aMove.x==640.) z=mod(aMove.z+uScroll,640.)-580.; if(aMove.x<1.) z=aMove.z+aMove.y*sin(uTime*.05+aMove.w); p.z+=z-aMove.z; gone=tube(p.z); if(aMove.x==420.&&p.x>8.&&p.y>8.) gone=max(gone,gore(p.x,p.z)); vP=p; p.x+=uBend*p.z*p.z; vB=p; vN=vec3(0.); vO=p; vQ=position.xy; vF=aFall; vec4 mv=viewMatrix*vec4(p,1.); float dist=length(mv.xyz); vC=aCol*exp(-dist*.0045)*smoothstep(1.,5.,dist); if(aMove.w>0.&&aMove.x==640.) vC*=.12+smoothstep(.55,.9,sin(uTime*1.9+aMove.w)); mv.xy+=position.xy*(aFall.x+dist*aFall.w); mv.z+=.35; gl_Position=gone>.5?vec4(2.,2.,2.,1.):projectionMatrix*mv; }`,
  frag: `varying vec2 vQ; varying vec3 vC; varying vec4 vF; void main(){ float r=length(vQ); if(r>=1.) discard; float a=vF.y/(r*r+vF.y)-vF.y/(1.+vF.y); a*=sq(1.-r*r); if(vF.z>0.){ float down=smoothstep(.25,-.5,vQ.y/(r+.05)); a*=mix(1.,.45+1.1*down,vF.z*smoothstep(.02,.25,r)); a*=.72+.56*noise(vec2(vQ.x*60.,vQ.y*5.+uTime*7.))*(.5+.5*uWet); } gl_FragColor=vec4(vC*a,1.); }` };
export const halos = (rig, list) => {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = list.length; const set = (k, n, f) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), n));
  set("aAt", 3, (h) => h.p); set("aCol", 3, (h) => h.c); set("aFall", 4, (h) => [h.r, h.k, h.down ?? 0, h.gleam ?? 0]); set("aMove", 4, (h) => [h.loop ?? 640, h.vel ?? 0, h.base ?? h.p[2], h.blink ?? 0]);
  const o = new THREE.Mesh(g, surface(rig, { ...HALO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; o.renderOrder = 4; return o;
};

export function buildRoadside(rig, scene, rnd, glows) {
  const parts = partsMaterial(rig, { loop: L }), posts = along(L, 30); scene.add(instances(bay(), parts, posts)); const wall = crowd(noiseWall(), parts, L / 30); scene.add(wall.mesh);
  const far = partsMaterial(rig, { loop: FAR }), over = { road: crowd(bridge(), far, 4), foot: crowd(footbridge(), far, 4), rail: crowd(railway(), far, 4), pipes: crowd(pipes(), far, 4) }; for (const k in over) scene.add(over[k].mesh);
  const heads = createKit(); for (const x of [-4.55, 8.15]) heads.slab(0.62, 0.05, 0.24, 0.02, { color: 0xffb673, glow: 24 }, [x, 8.89, 0]); // Far away a lamp is thinner than a pixel and would come and go as we drive: there it stays about a pixel high, and shines less by the same measure.
  const pixel = { value: 0 }, thin = partsMaterial(rig, { loop: L, uniforms: { uPixel: pixel }, vert: `attribute vec3 aTint; attribute vec4 aMat; varying vec3 vTint; varying vec4 vMat; uniform float uPixel; void main(){ vTint=aTint; vMat=aMat; place(position,normal); float k=uPixel*length(cameraPosition-vB)/.06; if(k>1.){ vMat.z/=k; place(vec3(position.x,8.89+(position.y-8.89)*k,position.z),normal); } }` });
  const lamps = instances(heads.build(), thin, posts); scene.add(lamps);
  const beams = halos(rig, posts.flatMap(([[, , z]]) => [-4.55, 8.15].map((x) => ({ p: [x, 8.8, z], c: x < 0 ? [0.34, 0.19, 0.085] : [0.44, 0.245, 0.11], r: 9, k: 0.012, down: 1, loop: L })))); scene.add(beams);

  // bare trees on the verge, drawn once and lit by the same lamps
  const card = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); card.setAttribute("aPick", new THREE.InstancedBufferAttribute(new Float32Array(TREES * 2), 2));
  const trees = crowd(card, surface(rig, { defines: { LOOP: L.toFixed(1) }, uniforms: { tTree: { value: treeCard() } }, side: THREE.DoubleSide, alphaToCoverage: true, vert: `attribute vec2 aPick; varying vec2 vUv; void main(){ vUv=vec2((aPick.y>.5?1.-uv.x:uv.x)*.5+aPick.x,uv.y); place(position,normal); }`, frag: `varying vec2 vUv; uniform sampler2D tTree; void main(){ vec4 t=texture2D(tTree,vUv); float a=smoothstep(.10,.55,t.a*1.5); if(a<.05) discard; vec3 d=cameraPosition-vB; float dist=length(d); vec3 l=lampLight(vP,vec3(0.,1.,0.))*.45+lampLight(vP,normalize(vec3(-vP.x,.3,.4)))*.8; vec3 c=t.rgb/max(t.a,.2)*vec3(.060,.052,.044)*(l+ambient(vec3(0.,1.,0.),0.)+ownLight(vP,vec3(0.,0.,1.))*.5+blastLight(vP,vec3(0.,0.,1.))); gl_FragColor=vec4(air(c,dist),a); }` }), TREES), woods = trees.mesh; scene.add(woods);

  // traffic: oncoming on the far side, a few slow movers far ahead, and parked cars on the frontage road
  const car = saloon(), H = [1, 0.93, 0.8], R = [1, 0.05, 0.02], mul = (c, k) => c.map((x) => x * k), oncoming = []; for (let i = 0; i < 13; i++) { const x = [-10.2, -13.8, -17.4][i % 3], z = -i * (L / 13) - rnd() * 14; oncoming.push([[x, -0.05, z], Math.PI]); for (const s of [-0.6, 0.6]) glows.push({ p: [x + s, 0.62, z + 2.3], base: z, loop: L, vel: 24, c: mul(H, 0.55), r: 0.5, k: 0.02, gleam: 0.008 }); }
  scene.add(instances(car, partsMaterial(rig, { loop: L, vel: 24 }), oncoming)); const hidden = [woods]; const quiet = car.clone(), glow = quiet.attributes.aMat; for (let i = 0; i < glow.count; i++) if (glow.getZ(i)) glow.setZ(i, 0.015); const parked = crowd(quiet, parts, 60); scene.add(parked.mesh);
  for (let i = 0; i < 7; i++) { const x = [0, 3.6, 7.2][i % 3], z = -112 - i * 21, slow = 12 + rnd() * 14, ph = rnd() * 6; for (const s of [-0.62, 0.62]) glows.push({ p: [x + s, 0.8, z], base: z, loop: 0, vel: slow, blink: ph, c: mul(R, 0.9), r: 0.35, k: 0.05, gleam: 0.0035 }); }
  scene.add(halos(rig, glows));

  // The verge, 30 m at a time, from lamp to lamp. It follows the city: thick trees in quiet quarters, walls by the works, cars where people live.
  const verge = weave.chain("verge", {
    avenue: { least: 2, most: 6, weight: (m) => 1.4 + m.hush }, groves: { least: 2, most: 5, weight: () => 1.2 }, wall: { least: 1, most: 5, weight: (m) => 0.8 + 1.2 * m.run }, bare: { least: 1, most: 4, weight: (m) => 0.7 + m.pace }, cars: { least: 2, most: 5, weight: (m) => 0.9 + m.crew },
  });
  const composeVerge = (n, d) => {
    const kind = verge(n), out = { wall: kind === "wall" ? [{ p: [0, 0, 0] }] : [], trees: [], cars: [] }, tree = (x, z, s) => out.trees.push({ p: [x, -0.9, z], r: d.of(-0.35, 0.35), s, pick: [d.odds(0.5) ? 0.5 : 0, d.odds(0.5) ? 1 : 0] });
    const right = { avenue: 4, groves: d.odds(0.55) ? 6 : 0, wall: d.int(0, 1), bare: d.odds(0.3) ? 1 : 0, cars: d.int(0, 2) }[kind], middle = d.of(8, 22), size = d.of(6, 9); for (let i = 0; i < right; i++) tree(d.of(14.6, 16.4), kind === "avenue" ? -3.5 - i * 7.5 + d.of(-0.7, 0.7) : -clampTo(middle + d.of(-7, 7), 1, 29), kind === "avenue" ? size * d.of(0.94, 1.06) : d.of(5, 10.5));
    for (let i = d.pick([0, 0, 1, 1, 2, 3]); i--;) tree(-27 - d.of(0, 3), -d.of(1, 29), d.of(6, 10));
    let z = d.of(1, 8); const full = kind === "cars" ? 0.85 : 0.35; while (z < 27 && out.cars.length < 4) { if (d.odds(full)) out.cars.push({ p: [24 + d.of(0, 0.4), -0.3, -z], r: d.odds(0.5) ? 0 : Math.PI }); z += d.of(5.4, 8); } return out;
  };
  let nextOver = 4; const lately = weave.bag(2);
  const composeOver = (n, d) => { if (n < nextOver) return null; nextOver = n + d.int(9, 34); const m = weave.mood; return lately(d, [["road", 2], ["foot", 1.6 + m.crew], ["rail", 1.6], ["pipes", 0.4 + 2.5 * m.run]]); }; // 270 m to a kilometre apart
  const verges = weave.belt({ name: "verge", loop: L, size: 30, behind: 90, clear: 34, compose: composeVerge, place: (k, r) => { const at = (l) => l.map((e) => ({ ...e, p: [e.p[0], e.p[1], e.p[2] - k * 30] })); wall.put(k, at(r.wall)); trees.put(k, at(r.trees)); parked.put(k, at(r.cars)); } });
  const bridges = weave.belt({ name: "over", loop: FAR, size: 30, behind: 90, clear: 34, compose: composeOver, place: (k, r) => { for (const q in over) over[q].put(k, r === q ? [{ p: [0, 0, -k * 30 - 15] }] : []); } });
  const follow = (s, period) => { verges(s, period); bridges(s, period); }; follow(rig.uScroll.value); lamps.onBeforeRender = (renderer, _, camera) => { follow(rig.uScroll.value, 13440); pixel.value = 2 / (camera.projectionMatrix.elements[5] * (renderer.getRenderTarget()?.height ?? renderer.domElement.height)); thin.uniformsNeedUpdate = true; };
  return { lamps, beams, hidden };
}

// The gantry that carries the branch sign and a question's exits.
export const gantryFrame = () => { const k = createKit(); for (const x of [-7, 10.65]) { k.box(0.32, 8.6, 0.32, STEEL, [x, 4.3, -0.5]); k.slab(0.9, 0.7, 0.9, 0.05, CONCRETE, [x, 0.3, -0.5]); k.box(0.02, 1.2, 0.33, { color: 0xc9a81e, rough: 0.4, retro: 0.6 }, [x + Math.sign(-x) * 0.17, 1.6, -0.5]); } for (const y of [6.35, 7.95]) for (const z of [-0.85, -0.25]) k.box(17.7, 0.11, 0.11, STEEL, [1.83, y, z]); for (let i = 0; i < 14; i++) { const a = -6.9 + i * 1.25, up = i % 2; for (const z of [-0.85, -0.25]) k.strut([a, up ? 7.95 : 6.35, z], [a + 1.25, up ? 6.35 : 7.95, z], 0.035, STEEL); k.strut([a, 7.95, -0.85], [a, 7.95, -0.25], 0.03, STEEL); } k.box(17.4, 0.04, 0.6, DARK, [1.83, 5.72, 0.15]); return k.build(); };

// The mouth of the tunnel: a concrete headwall with a bright collar.
export const portal = () => { const s = new THREE.Shape(); s.moveTo(-46, -2); s.lineTo(48, -2); s.lineTo(48, 15); s.lineTo(16, 15); s.lineTo(12, 13); s.lineTo(-10, 13); s.lineTo(-14, 15); s.lineTo(-46, 15); s.closePath(); const hole = new THREE.Path(); hole.moveTo(10.5, -1); hole.lineTo(10.5, 0); hole.absarc(1.8, 0, 8.7, 0, Math.PI, false); hole.lineTo(-6.9, -1); hole.closePath(); s.holes.push(hole); const k = createKit(), C = { color: 0x67625a, rough: 0.82 }; k.add(new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false, curveSegments: 40 }), C, [-1.8, 0, -1.4]); k.add(new THREE.TorusGeometry(8.95, 0.28, 10, 60, Math.PI), { color: 0x8d877b, rough: 0.7 }, [0, 0, 0.05]); for (let i = 0; i < 19; i++) { const a = (i + 0.5) / 19 * Math.PI; k.box(0.34, 0.16, 0.02, i % 2 ? AMBER : WHITE, [Math.cos(a) * 8.95, Math.sin(a) * 8.95, 0.35], [0, 0, a]); } return k.build(); };

// Spray thrown up behind a vehicle, tinted by its own tail lamps and by ours.
export const sprayMaterial = (rig) => surface(rig, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vert: `varying vec2 vQ; varying float vD; attribute float aLayer; void main(){ vQ=uv; vD=aLayer; place(position,vec3(0.,0.,1.)); }`,
  frag: `varying vec2 vQ; varying float vD; void main(){ float x=(vQ.x-.5)*2., y=vQ.y, t=uTime*(2.2+vD); vec2 q=vec2(vP.x*1.5+vD*9.,vP.y*1.2-t*.9); float n=fbm(q*vec2(1.3,1.)+vec2(fbm(q*2.1+t*.4)*.9,-t)); float plume=exp(-sq((abs(x)-.55)/(.16+.3*y)))+.30*exp(-sq(x/.5)); float a=plume*pow(max(1.-y,0.),1.7)*smoothstep(.0,.12,y)*smoothstep(.22,.80,n+.12*(1.-y))*smoothstep(1.,.8,abs(x))*smoothstep(6.,30.,abs(uSpeed))*(1.-tube(vP.z)*.75); vec3 l=lampLight(vP,vec3(0.,1.,0.))*.022+tailLight(vP,vec3(0.,0.,-1.))*.07+blastLight(vP,vec3(0.,0.,1.))*.02+ownLight(vP,vec3(0.,0.,1.))*.028+vec3(.010,.008,.008); gl_FragColor=vec4(l*a*(1.1-.22*vD),1.); }` });
export const sprayGeometry = (w, h) => { const g = new THREE.BufferGeometry(), pos = [], uv = [], layer = [], index = []; for (let i = 0; i < 4; i++) { const s = 1 + i * 0.16, z = 0.25 + i * 0.75, H = h * (0.7 + i * 0.16), o = i * 4; pos.push(-w * s, 0, z, w * s, 0, z, w * s, H, z, -w * s, H, z); uv.push(0, 0, 1, 0, 1, 1, 0, 1); layer.push(i, i, i, i); index.push(o, o + 1, o + 2, o, o + 2, o + 3); } g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aLayer", new THREE.Float32BufferAttribute(layer, 1)); g.setIndex(index); return g; };
