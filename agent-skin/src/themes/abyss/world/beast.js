// The animal: 46 metres, old, scarred, unnamed. It stands for a bug. Mostly it is a shadow behind the wreck.
import * as THREE from "three";
import file from "../../../../assets/abyss/ocean-beast.glb";
import colors from "../../../../assets/abyss/ocean-beast-c.webp";
import relief from "../../../../assets/abyss/ocean-beast-n.webp";
import skinTile from "../../../../assets/abyss/ocean-skin.webp";
import { BENT, DRAW_EYE, EYE, eye, HIDE, shapeOf, smooth, SPINE, spineUniforms, Swimmer, V } from "./life.js";
import { parts } from "./rock.js";
import { picture, W, wet } from "./water.js";

const model = (await parts(file)).beast, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const skin = { value: picture(skinTile) };
export function buildBeast(scene) {
  const u = { ...spineUniforms(-23, 46, 1), ...eye(1.2, 0.62, -18.75, 0.355, [0.40, 0.44, 0.30], 0.34), tC: { value: picture(colors, { color: true, tile: false }) }, tN: { value: picture(relief, { tile: false }) }, tSkin: skin, uShow: { value: 0 }, uGape: { value: 0 } };
  const m = wet({ light: true, uv: true, head: `varying vec3 vB; uniform float uGape; ${HIDE.vert} ${SPINE}`, shape: "vB=p; float jaw=smoothstep(-16.6,-22.,p.z)*smoothstep(.05,-.25,p.y+.12); p.y-=jaw*uGape; p.y+=.05*sin(uTime*.9)*smoothstep(-14.,-11.,p.z)*smoothstep(-8.,-11.,p.z)*sign(p.y); p.x*=1.+.045*sin(uTime*.7)*smoothstep(-16.,-12.,p.z)*smoothstep(-2.,-9.,p.z);", place: BENT, fhead: `varying vec3 vB; uniform sampler2D tC,tN,tSkin; uniform float uShow; float tri(sampler2D t,vec3 p,inout vec3 n,float k); ${HIDE.frag} ${EYE}`, uniforms: u,
    frag: `vec2 uv=vec2(vUv.x,1.-vUv.y); vec3 c=texture2D(tC,uv).rgb; n=bump(tN,uv,n,1.25); float t; n=hide(tSkin,vB*.55,n,.45,t); alb=c*(.5+t*1.1); sky=.10+.55*max(n.y,0.)+.10*n.y; occ=.55; gloss=26.; spec=.22; wrap=.15; ${DRAW_EYE}`, post: "gl_FragColor.rgb=mix(haze(normalize(vP-cameraPosition)),gl_FragColor.rgb,uShow);" });
  const o = new THREE.Mesh(shapeOf(model), m); o.frustumCulled = false; o.visible = false; scene.add(o);
  const body = new Swimmer(46), goal = V(); body.level = 0.26; let state = "off", mood = 0, want = 0, phase = 0, wave = 0, speed = 4, hit = null, since = 0, hurt = 0;
  const show = () => { if (state === "off" || state === "leave") { if (!o.visible) { body.start(V(-16, 12, -98), V(1, 0, 0.12)); phase = -2.2; u.uShow.value = 0; } state = "roam"; since = 0; } o.visible = true; };
  return {
    mesh: o, head: body.head, show, mood(v) { want = Math.min(1, Math.max(0, v)); }, leave() { if (o.visible) { state = "leave"; since = 0; } },
    /** Rams the submarine. Returns the seconds until contact, about; `done` is called on contact. */
    strike(done) { show(); state = "charge"; since = 0; hit = done ?? null; return body.head.distanceTo(V(4, 0, -5)) / 15 + 0.9; },
    get hurt() { return hurt; },
    update(dt, time) {
      hurt = Math.max(0, hurt - dt * 1.4); W.uHit.value = hurt; if (!o.visible) return; since += dt; mood = damp(mood, want, 0.35, dt); const h = body.head; let top, turn = 0.42;
      if (state === "charge") { goal.set(4.8, 1.7, -5); top = 15; body.floor = 2.3; turn = 1.5; if (h.distanceTo(goal) < 2.6 || since > 9) { state = "past"; since = 0; hurt = 1; hit?.(); hit = null; } }
      else if (state === "past") { goal.set(34, 2, 9); top = 13; turn = 1.3; if (since > 5.5) { state = "roam"; o.visible = true; body.start(V(-16, 9, -98), V(1, 0, 0.12)); phase = -2.2; u.uShow.value = 0; since = 0; } }
      else if (state === "leave") { goal.set(-6, 14, -190); top = 8; if (h.z < -125 || since > 26) { state = "off"; o.visible = false; return; } }
      else { phase += dt * (0.13 + 0.09 * mood); const a = phase, far = 1 - smooth(0.25, 0.75, mood); goal.set(11 + 27 * Math.sin(a), 7 + 2.2 * Math.sin(a * 1.7) + far * 4, THREE.MathUtils.lerp(-45 + 11 * Math.cos(a), -80 + 12 * Math.cos(a), far)); body.floor = 5.5; if (h.z < -44 && h.z > -68) goal.y += 5; top = 3.6 + 3.6 * mood; turn = 0.40 + 0.25 * mood; if (h.distanceTo(goal) > 20) top *= 1.7; }
      speed = damp(speed, top, state === "charge" ? 1.6 : 0.9, dt); body.step(dt, goal, speed, turn); wave += dt * (0.55 + speed * 0.24); const side = V(), up = V(0, 1, 0);
      body.spine(u.uSpine.value, (t, p) => { side.copy(body.way).cross(up).normalize(); const k = Math.sin(wave - t * 5.2) * (0.18 + 2.3 * t ** 1.7); p.addScaledVector(side, k); });
      u.uShow.value = damp(u.uShow.value, state === "leave" ? Math.max(0, 1 - since / 22) * 0.6 : state === "roam" ? 0.42 + 0.30 * mood : 1, 0.5, dt); u.uGape.value = damp(u.uGape.value, state === "charge" ? 0.85 : 0.10 + 0.06 * Math.sin(time * 0.6), 2.2, dt); u.uShine.value = 0.05 + 0.16 * mood + (state === "charge" ? 0.25 : 0); u.uPupil.value.x = 0.42 - 0.22 * mood;
    },
  };
}
