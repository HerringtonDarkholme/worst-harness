// A photographed animal as a living thing: one picture on a relief that follows its body. Head, chest, throat and legs are bent in the vertex shader,
// closed eyes and the open beak come from a second photograph that matches the first one exactly. Coordinates: x to the right and y up from the feet, in heights of the picture.
import { GRADE, lights, picture } from "./common.js";
export function createPuppet(THREE, spec, light) {
  const { pictures, aspect, origin, neck, head, chest, throat, legs, eyes, beak, depth = 0.22, bump = 0.05 } = spec, P = ([u, v]) => new THREE.Vector2((u - origin[0]) * aspect, origin[1] - v), L = lights(THREE, light);
  const map = picture(THREE, pictures.open), other = picture(THREE, pictures.closed), relief = picture(THREE, pictures.relief, { color: false, mips: false });
  const u = { map: { value: map }, other: { value: other }, relief: { value: relief }, uTint: L.tint, uSky: L.sky, uHaze: L.haze, uFade: { value: 0 }, uAlpha: { value: 1 }, uDepth: { value: depth }, uBump: { value: bump }, uNeck: { value: new THREE.Vector3(P([0, neck[0]]).y, P([0, neck[1]]).y, neck[2] ?? 0) }, uHeadAt: { value: P(head) }, uHeadR: { value: head[2] }, uHead: { value: new THREE.Vector3() }, uHeadMove: { value: new THREE.Vector3() }, uChest: { value: new THREE.Vector3(...P(chest).toArray(), chest[2]) }, uThroat: { value: new THREE.Vector3(...P(throat).toArray(), throat[2]) }, uBreath: { value: 0 }, uPuff: { value: 0 }, uFluff: { value: 0 }, uLegs: { value: new THREE.Vector3(P([0, legs[1]]).y, P([0, legs[0]]).y, 1) }, uLean: { value: new THREE.Vector2() }, uStep: { value: 0 },
    uEyes: { value: eyes.map((e) => new THREE.Vector4(e[0], 1 - e[1], e[2], e[2] * aspect)) }, uBlink: { value: 0 }, uBeak: { value: new THREE.Vector4(beak[0], 1 - beak[1], beak[2], beak[3]) }, uOpen: { value: 0 }, uJut: { value: spec.jut ?? 0 }, uWind: { value: 0 }, uTime: { value: 0 } };
  const vertexShader = /* glsl */ `uniform sampler2D relief; uniform float uDepth, uBump, uBreath, uPuff, uFluff, uHeadR, uWind, uTime; uniform vec3 uNeck, uHead, uHeadMove, uChest, uThroat, uLegs; uniform vec2 uHeadAt, uLean; uniform vec4 uBeak; uniform float uJut, uStep; varying vec2 vUv; varying float vY, vSide, vChin;
    mat3 turn(vec3 a) { float cx = cos(a.x), sx = sin(a.x), cy = cos(a.y), sy = sin(a.y), cz = cos(a.z), sz = sin(a.z); return mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx) * mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy); }
    void main() { vUv = uv; vec3 p = position; float h = textureLod(relief, uv, 0.0).r; vec2 e = p.xy - uHeadAt; float hb = exp(-dot(e, e) / (uHeadR * uHeadR)); p.z = h * uDepth + hb * uBump * smoothstep(0.1, 0.5, h); vec2 bk = (uv - uBeak.xy) / (uBeak.zw * 1.1); p.z += uJut * exp(-dot(bk, bk));
      float w = smoothstep(uNeck.x, uNeck.y, p.y + uNeck.z * e.x);
      vec2 c = p.xy - uChest.xy; float cw = exp(-dot(c, c) / (uChest.z * uChest.z)); p.xy += c * cw * (uBreath + uFluff); p.z += cw * uBreath * 0.5;
      vec2 t = p.xy - uThroat.xy; float tw = exp(-dot(t, t) / (uThroat.z * uThroat.z)); p.xy += t * tw * uPuff; p.z += tw * uPuff * 0.12;
      vec3 N = vec3(uHeadAt.x, uNeck.y - 0.02, 0.0); p = mix(p, N + turn(uHead) * (p - N) + uHeadMove, w);
      float one = uStep * (1.0 - smoothstep(0.0, uLegs.y * 1.25, p.y)) * (1.0 - smoothstep(-0.035, 0.005, p.x)); p.x -= 0.045 * one; p.y -= 0.030 * one; float y = p.y, top = uLegs.y, low = uLegs.x; p.y = y < low ? y : y < top ? low + (y - low) * uLegs.z : y - (top - low) * (1.0 - uLegs.z);
      float up = smoothstep(low, top + 0.12, y); p.x += uLean.x * p.y * up; p.z += uLean.y * p.y * up; p.y -= abs(uLean.x) * 0.10 * p.y * up;
      p.x += uWind * 0.004 * (1.0 - smoothstep(0.0, 0.35, h)) * sin(uTime * 7.0 + p.y * 38.0) * up; vY = p.y; vSide = smoothstep(-0.05, 0.28, position.x - uHeadAt.x * 0.4); vChin = exp(-pow((position.y - uNeck.x) / 0.05, 2.0)) * clamp(uHead.x * 1.6, 0.0, 0.5);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
  const fragmentShader = /* glsl */ `uniform sampler2D map, other; uniform vec4 uEyes[2], uBeak; uniform float uBlink, uOpen, uAlpha, uFade; varying vec2 vUv; varying float vY, vSide, vChin; ${GRADE}
    void main() { vec4 a = texture2D(map, vUv); float k = 0.0;
      for (int i = 0; i < 2; i++) { vec2 d = (vUv - uEyes[i].xy) / vec2(uEyes[i].z, uEyes[i].w); float r = length(d); if (r < 2.0) { float line = mix(1.25, -1.25, uBlink); k = max(k, (1.0 - smoothstep(1.35, 1.95, r)) * smoothstep(line - 0.10, line + 0.10, d.y)); } } k *= step(0.01, uBlink);
      vec2 b = (vUv - uBeak.xy) / uBeak.zw; k = max(k, uOpen * (1.0 - smoothstep(0.72, 1.0, length(b))));
      if (k > 0.002) a = mix(a, texture2D(other, vUv), k);
      vec3 c = a.rgb * (1.0 - vChin) * mix(vec3(0.30, 0.31, 0.27), vec3(1.0), smoothstep(-0.05, 0.20, vY)); gl_FragColor = vec4(grade(c, uFade, vSide), a.a * uAlpha); if (gl_FragColor.a < 0.004) discard;
      #include <colorspace_fragment>
    }`;
  const geometry = new THREE.PlaneGeometry(aspect, 1, 64, 110); geometry.setIndex([...geometry.index.array].reduce((rows, v, i) => { if (i % 384 === 0) rows.push([]); rows.at(-1).push(v); return rows; }, []).reverse().flat()); geometry.translate((0.5 - origin[0]) * aspect, origin[1] - 0.5, 0);
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader, fragmentShader }), mesh = new THREE.Mesh(geometry, material); mesh.renderOrder = 20; mesh.frustumCulled = false;
  return { mesh, u, ready: Promise.all([map.ready, other.ready, relief.ready]), headAt: u.uHeadAt.value, dispose() { geometry.dispose(); material.dispose(); map.dispose(); other.dispose(); relief.dispose(); } };
}
