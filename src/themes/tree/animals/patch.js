// Loose pieces of moss and bark that lie before the toes, and flat pieces an animal carries.
import mossPicture from "./pictures/moss.webp"; import { GRADE, lights, picture } from "./common.js";
const PIECES = { cushion: [14, 102, 366, 302], tuft: [382, 140, 625, 292], ridge: [638, 114, 988, 288], lichen: [18, 382, 362, 574], strip: [382, 444, 982, 550] };
export function createPatch(THREE, name, width, light, { order = 22, map: given, rect = PIECES[name], sheet = [1000, 667], tone = [1, 1, 1] } = {}) {
  const map = given ?? picture(THREE, mossPicture), L = lights(THREE, light), [a, b, c, d] = rect, u = { map: { value: map }, uTint: L.tint, uSky: L.sky, uHaze: L.haze, uRect: { value: new THREE.Vector4(a / sheet[0], 1 - d / sheet[1], (c - a) / sheet[0], (d - b) / sheet[1]) }, uAlpha: { value: 1 }, uShade: { value: 0.1 }, uTone: { value: new THREE.Vector3(...tone) } };
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: `uniform vec4 uRect; varying vec2 vUv; void main(){ vUv = uRect.xy + uv * uRect.zw; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `uniform sampler2D map; uniform float uAlpha, uShade; uniform vec3 uTone; varying vec2 vUv; ${GRADE} void main(){ vec4 t = texture2D(map, vUv); if (t.a < 0.004) discard; gl_FragColor = vec4(grade(t.rgb * uTone, 0.0, uShade), t.a * uAlpha);
    #include <colorspace_fragment>
  }` }), geometry = new THREE.PlaneGeometry(width, (width * (d - b)) / (c - a)), mesh = new THREE.Mesh(geometry, material); mesh.renderOrder = order;
  return { mesh, u, ready: map.ready, height: (width * (d - b)) / (c - a), dispose() { geometry.dispose(); material.dispose(); if (!given) map.dispose(); } };
}
