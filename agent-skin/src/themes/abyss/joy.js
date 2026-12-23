// A task is done, and the boat stays where it is: the sea answers instead. Small for a short task, larger for a long one, never the same twice
// in a row, beside and below the words.   joy.play({ seconds, files })   then every frame joy.update(dt, depth); joy.warm is for the lamps.
//   wave    a ring of living light runs out from the boat; what it touches glows and fades
//   shoal   silver fish come round the boat, turn all at once, and are gone
//   light   from above in the upper water, from everything that grows there in the lower
//   bells   air rises in slow rings, lit from below
import * as THREE from "three";
import { weave } from "../../engine/weave.js";
import { GLASS } from "./front.js";
import { fishShape } from "./world/plants.js";
import { W, wet } from "./world/water.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, MANY = 150, LEAST = 8;
const FISH = `float w=uGo*(1.05+.22*aWay.w)-aWay.x*.22+.16,D=12.5+2.5*aWay.w; vec3 c=vec3(uSide*D*(1.02-1.15*w*w),1.27+D*(-.15+.30*w+.30*w*w),-D)+vec3(aWay.y*1.5,aWay.z*1.35+sin(w*9.+aWay.y*3.)*.2,aWay.y*aWay.z*2.),f=normalize(vec3(-uSide*2.3*w,.30+.60*w,.12*sin(w*9.+aWay.z*4.))); float turn=smoothstep(.13,0.,abs(w-.60-.07*aWay.w))*1.5; vec3 side=normalize(cross(vec3(0.,1.,0.),f)),upv=cross(f,side),s2=side*cos(turn)+upv*sin(turn),u2=upv*cos(turn)-side*sin(turn); // up beside the window, over the words, away
  vec3 b=p; b.z+=sin(uTime*(11.+4.*aWay.w)+aWay.w*40.-b.x*5.)*.06*smoothstep(-.35,.5,b.x); q=vec4(c+(-f*b.x+u2*b.y+s2*b.z)*(.60+.32*aWay.w)*smoothstep(.10,.2,w)*step(w,1.3),1.); n=-f*n.x+u2*n.y+s2*n.z; R=mat3(1.); s=vec3(1.); vB=p; vF=turn;`;

export function createJoy({ sea, front, say, still = false }) {
  const u = { uGo: { value: 0 }, uSide: { value: 1 } }, g = fishShape(), way = new Float32Array(MANY * 4); for (let i = 0; i < MANY; i++) way.set([Math.random(), (Math.random() + Math.random()) - 1, (Math.random() + Math.random()) - 1, Math.random()], i * 4); g.setAttribute("aWay", new THREE.InstancedBufferAttribute(way, 4));
  const fish = new THREE.InstancedMesh(g, wet({ uv: true, side: THREE.DoubleSide, uniforms: u, head: "attribute vec4 aWay; varying vec3 vB; varying float vF; uniform float uGo,uSide;", place: FISH, fhead: "varying vec3 vB; varying float vF;", frag: "float y=vB.y/.09; alb=mix(vec3(.52,.58,.60),vec3(.07,.12,.15),smoothstep(-.1,.8,y)); alb=mix(alb,vec3(.02),smoothstep(.016,.010,distance(vB.xy,vec2(-.40,.018)))); sky=.7; occ=.9; gloss=12.; spec=.7; wrap=.35; emi=(uHaze*1.6+uAbove*1.2)*alb*(1.+2.2*vF)+(vec3(.10,.34,.42)*.35+vec3(.42,.78,.85)*vF)*(.35+.65*smoothstep(.5,-.6,y))*.7;" }), MANY); fish.visible = false; fish.frustumCulled = false; { const m = new THREE.Matrix4(); for (let i = 0; i < MANY; i++) fish.setMatrixAt(i, m); } sea.add(fish);
  let t = 99, size = 0, kind = null, side = 1, n = 0, last = -99, now = 0; const next = weave.bag(2);
  return {
    warm: 0, get kind() { return t < 7 ? kind : null; }, stop() { t = 99; },
    play({ seconds = 0, files = 0, whole = false } = {}) { // whole: the task as the agent sees it, not only this answer
      if (now - last < 4) return; size = whole ? 1 : clamp(Math.log2(Math.max(1, seconds / LEAST)) / 6 + Math.min(0.2, files * 0.05)); last = now; t = 0; side = weave.dice("joy", ++n).odds(0.5) ? 1 : -1; const d = W.uDeep.value;
      kind = size < 0.12 ? "lamps" : next(weave.dice("joy kind", n), [["wave", 0.4 + d], ["shoal", 1.2 - 0.6 * d], ["light", 0.9], ["bells", 0.8]]); if (size >= 0.12) say("well", { size, of: ["wave", "shoal", "light", "bells"].indexOf(kind), pan: side * 0.4 });
    },
    update(dt) {
      t += dt; now += dt; const live = t < 9, k = live ? 0.45 + 0.55 * size : 0, calm = still ? 0.5 : 1; this.warm = live ? (0.25 + 0.75 * size) * smooth(0, 0.7, t) * (1 - smooth(1.6, 4.5, t)) : 0;
      const wave = live && kind === "wave"; W.uCheer.value.set(wave ? t * 7.5 : 0, wave ? k * calm * smooth(0, 0.4, t) * (1 - smooth(4.2, 7, t)) : 0); fish.visible = live && kind === "shoal" && t < 5.6; u.uGo.value = t / 4.6; u.uSide.value = side;
      if (live && kind === "light") { const l = k * smooth(0, 1.3, t) * (1 - smooth(2.4, 6.5, t)); W.uShafts.value *= 1 + 0.55 * l * calm; W.uSun.value.multiplyScalar(1 + 0.22 * l * calm); W.uBio.value *= 1 + 1.6 * l; }
      if (live && kind === "bells") for (const [i, at] of [0.1, 0.75, 1.4, 2.05].entries()) { const q = t - at; if (q < 0 || q > dt || i > 1 + 2.4 * size) continue; const x = side * (2.75 + 0.35 * i), p = V(x, -0.7, GLASS - 1.1); for (let j = 0; j < 26; j++) { const a = (j / 26) * 6.283; front.emit({ n: 1, at: V(p.x + Math.cos(a) * 0.2, p.y, p.z + Math.sin(a) * 0.2), spread: 0.012, vel: V(Math.cos(a) * 0.15, 1.05, Math.sin(a) * 0.15), speed: 0.02, color: [0.8, 1.1, 1.15], power: 1.05, size: 0.030, life: 3, kind: "bubble", rise: 0, drag: 0.1 }); } }
      if (live && kind === "bells") front.light(V(side * 3, -0.2, GLASS - 0.9), [0.35, 1.0, 1.05], 0.35 * k * smooth(0, 0.6, t) * (1 - smooth(2.4, 4.4, t)));
    },
    dispose() { g.dispose(); },
  };
}
