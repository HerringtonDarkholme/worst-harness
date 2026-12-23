// Letters of the conversation, cut into pale wood. The shapes stay exactly as the text engine drew them, so they are as sharp as before;
// only their upper edge lies a little in shadow, and the lower rim of the cut catches the light.
// slide(rows): the lines have just moved by so many rows; the picture follows them quickly instead of jumping. ends(bottom): there is more below, so the last line fades.
import * as THREE from "three";
import { damp } from "./print.js";
export function createEngraving(map, { deep = 1, rim = 0.5, reach = 1.2 } = {}) {
  const U = { map: { value: map }, uStep: { value: new THREE.Vector2() }, uDeep: { value: deep }, uRim: { value: rim }, uShift: { value: 0 }, uRow: { value: 0.05 }, uFoot: { value: 0 }, uHead: { value: 0 }, uAlpha: { value: 1 } }; let foot = 0, head = 0;
  const size = (t) => U.uStep.value.set((reach * 0.4) / t.image.width, reach / t.image.height); size(map);
  const dress = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `uniform sampler2D map; uniform vec2 uStep; uniform float uDeep, uRim, uShift, uRow, uFoot, uHead, uAlpha; varying vec2 vUv;
void main() { vec2 q = vUv + vec2(0.0, uShift); vec4 t = q.y < 0.0 || q.y > 1.0 ? vec4(0.0) : texture2D(map, q); float before = texture2D(map, q - uStep).a, lit = clamp(before - t.a, 0.0, 1.0) * uRim, wall = clamp(t.a - before, 0.0, 1.0);
  float dark = smoothstep(0.55, 0.05, dot(t.rgb, vec3(0.33))); vec3 ink = t.rgb * mix(1.0, 1.0 - 0.45 * uDeep * wall, dark); float a = t.a + (1.0 - t.a) * lit; vec3 c = mix(vec3(1.0, 0.97, 0.88), ink, t.a / max(a, 0.001));
  a *= uAlpha * smoothstep(0.0, 0.004, vUv.y) * smoothstep(0.0, 0.004, 1.0 - vUv.y) * mix(1.0, smoothstep(0.0, uRow * 1.6, 1.0 - vUv.y - uRow * 0.45), uFoot) * mix(1.0, smoothstep(0.0, uRow * 1.6, vUv.y), uHead); if (a < 0.003) discard; gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}` });
  return { dress, map(t) { U.map.value = t; size(t); }, row(h) { U.uRow.value = h; }, slide(rows) { U.uShift.value += rows * U.uRow.value; }, ends(top, bottom) { head = top ? 1 : 0; foot = bottom ? 1 : 0; }, alpha(a) { U.uAlpha.value = a; },
    update(dt) { U.uShift.value = Math.abs(U.uShift.value) < 0.0004 ? 0 : damp(U.uShift.value, 0, 20, dt); U.uFoot.value = damp(U.uFoot.value, foot, 10, dt); U.uHead.value = damp(U.uHead.value, head, 10, dt); } };
}
