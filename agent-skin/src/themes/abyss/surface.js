// Compacting: up for air. The boat rises, breaks the surface and rocks there for as long as it takes, while the conversation folds into
// one line of light and opens again. Then it dives. The words are never gone for more than WORDS_BACK seconds, and come back at once
// when somebody touches a key, scrolls, or has to answer something.
//   surface.start()  surface.done()  surface.away() (interrupt, reset, lost connection)  surface.words() (bring the words back now)
//   surface.update(dt, { waiting, target })  leads the ocean; read surface.fold and surface.rock afterwards
import * as THREE from "three";
import { GLASS } from "./front.js";

const LEAST = 5.6, WORDS_BACK = 5.8, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createSurface({ stage, front, water, pane, say, still = false }) {
  let t = 0, state = "down", open = true, breached = false, folded = 0, over = false; // open: the words are wanted back
  // The line the conversation folds into; a grain of light runs along it while there is work to do.
  const u = { uF: { value: 0 }, uTime: { value: 0 }, uLong: { value: 1 } }, line = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.16), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec2 v; uniform float uF,uTime,uLong; void main(){ float x=abs(v.x)/uLong,end=smoothstep(1.,.55,x),run=exp(-pow((v.x/uLong-sin(uTime*1.35)*.86)*9.,2.)),k=exp(-v.y*v.y*2600.)*2.4+exp(-v.y*v.y*70.)*.26*(1.+run*2.); gl_FragColor=vec4((vec3(.62,.92,1.05)*k*end+vec3(1.5,1.15,.7)*run*(exp(-v.y*v.y*900.)*2.2)*end)*uF,1.); }` })); line.position.set(0, 1.29, -1.795); line.renderOrder = 7; line.visible = false; stage.add(line);
  const leave = () => { if (state === "up" || state === "rise") { state = "dive"; t = 0; open = true; say("submerge"); } };
  const api = {
    fold: 0, rock: 0, get active() { return state !== "down"; }, get state() { return state; },
    start() { if (state === "rise" || state === "up") return; state = "rise"; t = 0; open = over = breached = false; say("ascend"); },
    done() { over = true; }, away() { over = true; t = Math.max(t, LEAST); open = true; }, words() { open = true; },
    update(dt, { waiting, target }) {
      t += dt; u.uTime.value += dt; const up = water.up; if (waiting) open = true;
      if (state === "rise" || state === "up") {
        if (t > WORDS_BACK) open = true; water.rush(1); water.depth(0); water.dawn(water.at < 0.10 ? 1 : 0);
        if (state === "rise") { // bubbles stream down past the window as we go up
          const v = smooth(0.1, 0.9, t) * (1 - smooth(0.55, 0.95, up)); front.emit({ n: 190 * dt * v, at: V(0, 4.6, GLASS - 2.4), spread: { x: 5.4, y: 1.2, z: 2 }, vel: V(0, -8.5 * v, 0), speed: 0.9, color: [0.75, 1.05, 1.15], power: 1.1, size: 0.062, life: 1.4, kind: "bubble", drag: 0.05 });
          if (!breached && up > 0.62) { breached = true; pane.wet.value = 1; say("surface"); front.emit({ n: 150, at: V(0, 2.2, GLASS - 0.7), spread: { x: 3.4, y: 1.0, z: 0.5 }, vel: V(0, 1.6, 0), speed: 2.6, color: [0.8, 1.0, 1.1], power: 0.9, size: 0.035, life: 1.3, kind: "bubble", rise: -7, drag: 0.9 }); }
          if (up > 0.98) state = "up";
        }
        if (over && t > LEAST) leave();
      } else if (state === "dive") {
        water.rush(0.75); water.depth(target); water.dawn(0); const v = (1 - smooth(1.4, 3.2, t)) * smooth(0, 0.5, t);
        front.emit({ n: 210 * dt * v, at: V(0, -0.6, GLASS - 2), spread: { x: 5, y: 1.2, z: 1.8 }, vel: V(0, 4.4, 0), speed: 1.1, color: [0.7, 1.05, 1.15], power: 1.15, size: 0.066, life: 1.7, kind: "bubble", rise: 1.6, drag: 0.4 }); if (t > 3.4) { state = "down"; water.rush(0); }
      }
      const hold = state !== "down" && !open; folded = clamp(folded + (hold && t > 0.25 ? dt / 0.75 : -dt / 0.5)); const f = (api.fold = folded * folded * (3 - 2 * folded)); line.visible = f > 0.01; u.uF.value = smooth(0.35, 1, f) * (1 + 1.4 * Math.exp(-(((folded - 0.8) / 0.12) ** 2)) * (still ? 0 : 1)); u.uLong.value = 1 - 0.55 * smooth(1, 5.5, t) * (state === "dive" ? 0 : 1);
      api.rock = still ? 0 : smooth(0.6, 1, up); front.air.value = smooth(0.6, 0.95, up); pane.wet.value = Math.max(0, pane.wet.value - dt * (pane.wet.value > 0.42 ? 0.19 : 0.028) - (up < 0.5 ? dt * 0.5 : 0));
    },
  };
  return api;
}
