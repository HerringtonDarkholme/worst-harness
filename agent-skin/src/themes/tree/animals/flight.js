// A sheet of photographs of one animal, shown one at a time around its body. `beat` is a bird on the wing from four photographs: wings high, level, low, gliding. Neighbouring pictures melt into each other while it moves fast.
import { GRADE, lights, picture } from "./common.js";
export function createFlight(THREE, spec, light) {
  const L = lights(THREE, light), map = picture(THREE, spec.picture), [W, H] = spec.sheet, u = { map: { value: map }, uTint: L.tint, uSky: L.sky, uHaze: L.haze, uFade: { value: 0 }, uAlpha: { value: 1 }, uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uAt: { value: new THREE.Vector4() }, uMix: { value: 0 }, uFlip: { value: 1 }, uTail: { value: 0 }, uAspect: { value: W / H } };
  // q: place around the body in heights of the sheet. Each frame knows its rectangle and where the body is.
  const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: `varying vec2 q; uniform float uFlip; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * uFlip, position.yz, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform vec4 uA, uB, uAt; uniform float uMix, uAspect, uAlpha, uFade, uTail; varying vec2 q; ${GRADE}
      vec4 look(vec4 r, vec2 at) { vec2 e = q; float back = smoothstep(0.02, 0.30, -q.x); e.y -= uTail * back * back; e.x += uTail * 0.35 * back * smoothstep(0.12, 0.34, q.y); vec2 p = at + vec2(e.x / uAspect, -e.y); vec4 c = texture2D(map, vec2(p.x, 1.0 - p.y)); c *= step(r.x, p.x) * step(r.y, p.y) * step(p.x, r.z) * step(p.y, r.w); c.rgb *= c.a; return c; }
      void main() { vec4 c = mix(look(uA, uAt.xy), look(uB, uAt.zw), uMix); if (c.a < 0.004) discard; c.rgb /= c.a; gl_FragColor = vec4(grade(c.rgb, uFade, 0.4), c.a * uAlpha);
        #include <colorspace_fragment>
      }` }), geometry = new THREE.PlaneGeometry(1.7, 1.4), mesh = new THREE.Mesh(geometry, material); mesh.renderOrder = 21; mesh.visible = false; mesh.frustumCulled = false;
  const frames = spec.frames.map(({ rect, body }) => ({ rect: [rect[0] / W, rect[1] / H, rect[2] / W, rect[3] / H], at: [body[0] / W, body[1] / H] })), ORDER = [0, 1, 2, 1];
  const pose = (i, j = i, k = 0) => { const a = frames[i], b = frames[j]; u.uA.value.set(...a.rect); u.uB.value.set(...b.rect); u.uAt.value.set(...a.at, ...b.at); u.uMix.value = k; };
  return { mesh, u, ready: map.ready, pose, beat(phase, glide = 0) { const f = (((phase % 1) + 1) % 1) * 4, i = Math.floor(f), a = frames[ORDER[i]], b = glide > 0.5 ? frames[3] : frames[ORDER[(i + 1) % 4]], k = f - i; u.uA.value.set(...a.rect); u.uB.value.set(...b.rect); u.uAt.value.set(...a.at, ...b.at); u.uMix.value = glide > 0.5 ? 1 : spec.blur ? 0.35 + 0.3 * k : k < 0.44 ? 0 : k > 0.56 ? 1 : (k - 0.44) / 0.12; }, dispose() { geometry.dispose(); material.dispose(); map.dispose(); } };
}
