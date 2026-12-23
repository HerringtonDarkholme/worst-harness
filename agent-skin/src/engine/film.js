// From the scene to the screen in as few full-size steps as possible.
//   const film = createFilm(renderer, { glow: { strength, radius, threshold }, finish, uniforms })
//   film.setSize(w, h)            in real pixels
//   film.render(scene, camera)    draws to the screen
//   target(samples, more)         a buffer for a picture inside the picture
//   createPace(apply, options)    keeps the frame rate by changing the sharpness: pace.update(dt)
// `finish` is GLSL that may change `vec3 c`; it has `uv`, `raw(uv)` for the smoothed picture, and your uniforms.
// Edges are smoothed once, when the scene is drawn. The glow starts at a quarter of the size, which looks the same and costs a fraction.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

export const target = (samples = 0, more = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, resolveDepthBuffer: false, ...more });
const VERT = "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }";
const pass = (uniforms, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, ...more });

// Half of a bell curve; neighbours are read together, between two pixels.
const bell = (radius) => { const s = radius / 3, w = Array.from({ length: radius }, (_, i) => (0.39894 * Math.exp((-0.5 * i * i) / (s * s))) / s), at = [], by = []; for (let i = 1; i < radius; i += 2) { const a = w[i], b = w[i + 1] ?? 0; at.push((i * a + (i + 1) * b) / (a + b)); by.push(a + b); } return { mid: w[0], at, by }; };
const blur = (radius) => { const { mid, at, by } = bell(radius); return pass({ t: { value: null }, d: { value: new THREE.Vector2() } }, `varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,v).rgb*${mid.toFixed(6)}; ${at.map((o, i) => `c+=(texture2D(t,v+d*${o.toFixed(5)}).rgb+texture2D(t,v-d*${o.toFixed(5)}).rgb)*${by[i].toFixed(6)};`).join(" ")} gl_FragColor=vec4(c,1.); }`); };

export function createFilm(renderer, { glow: { strength, radius, threshold }, finish = "", uniforms = {}, samples = 4 }) {
  const picture = target(samples), flat = { depthBuffer: false }, quad = new FullScreenQuad(null), LEVELS = [10, 14, 18, 22];
  const levels = LEVELS.map((r) => ({ a: target(0, flat), b: target(0, flat), blur: blur(r) }));
  const bright = pass({ t: { value: picture.texture }, d: { value: new THREE.Vector2() } }, `varying vec2 v; uniform sampler2D t; uniform vec2 d; vec3 g(vec2 o){ vec3 c=clamp(texture2D(t,v+d*o).rgb,0.,400.); return c*smoothstep(${threshold.toFixed(3)},${(threshold + 0.01).toFixed(3)},dot(c,vec3(.2126,.7152,.0722))); } void main(){ gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.); }`);
  const f = (x) => THREE.MathUtils.lerp(x, 1.2 - x, radius) * 3 * strength, share = [f(1) + f(0.8), f(0.6), f(0.4), f(0.2)]; // the two finest layers are one here
  const last = pass({ t: { value: picture.texture }, ...Object.fromEntries(levels.map((l, i) => [`g${i}`, { value: l.b.texture }])), ...uniforms }, `varying vec2 v; uniform sampler2D t,g0,g1,g2,g3; ${finish.head ?? ""}
    vec3 raw(vec2 p){ return texture2D(t,p).rgb; }
    void main(){ vec2 uv=v; vec3 halo=${share.map((s, i) => `texture2D(g${i},v).rgb*${s.toFixed(5)}`).join("+")}; vec3 c; ${finish.body ?? "c=raw(uv)+halo;"} gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`);
  const draw = (material, into) => { renderer.setRenderTarget(into); quad.material = material; quad.render(renderer); };
  return {
    uniforms: last.uniforms, picture,
    setSize(w, h) { picture.setSize(w, h); bright.uniforms.d.value.set(1 / w, 1 / h); levels.forEach((l, i) => { const k = 4 << i, x = Math.max(1, Math.round(w / k)), y = Math.max(1, Math.round(h / k)); l.a.setSize(x, y); l.b.setSize(x, y); l.size = [x, y]; }); },
    render(scene, camera) {
      renderer.setRenderTarget(picture); renderer.render(scene, camera); const was = renderer.autoClear; renderer.autoClear = false;
      draw(bright, levels[0].b); let from = levels[0].b;
      for (const l of levels) { const u = l.blur.uniforms; u.t.value = from.texture; u.d.value.set(1 / l.size[0], 0); draw(l.blur, l.a); u.t.value = l.a.texture; u.d.value.set(0, 1 / l.size[1]); draw(l.blur, l.b); from = l.b; }
      draw(last, null); renderer.autoClear = was;
    },
    dispose() { picture.dispose(); for (const l of levels) { l.a.dispose(); l.b.dispose(); l.blur.dispose(); } bright.dispose(); last.dispose(); quad.dispose(); },
  };
}

// Sharpness follows what this computer can do right now. `most` is the largest picture worth drawing, in pixels.
// src/main.js calls `drawn(seconds)` with the time since the last picture that really was drawn; pictures made for a recorder do not count.
export function createPace(apply, { most = 4.4e6, least = 0.55, slow = 0.0205 } = {}) {
  let share = 1, times = [], calm = 0, wait = 20, tried = false;
  return {
    ratio(width, height) { return Math.min(devicePixelRatio, 1.75, Math.sqrt(most / (width * height))) * share; },
    get share() { return share; },
    drawn(seconds) {
      if (seconds > 0.5) { times = []; return; } // the page was asleep
      times.push(seconds); if (times.length < 40) return; const mid = times.sort((a, b) => a - b)[20]; times = [];
      if (mid > slow) { calm = 0; if (tried) { wait = Math.min(600, wait * 2); tried = false; } const next = Math.max(least, share * (mid > 0.03 ? 0.8 : 0.9)); if (next < share) { share = next; apply(); } return; }
      calm += mid * 40; if (tried && calm > 5) tried = false; if (share < 1 && calm > wait) { calm = 0; tried = true; share = Math.min(1, share * 1.12); apply(); }
    },
  };
}
