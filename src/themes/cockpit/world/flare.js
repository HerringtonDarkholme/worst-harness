// Lamps that look at you: a hot core with a soft halo at each point, brightest from straight ahead. Used for headlamps seen in the mirror,
// flash bulbs, signals and warning lights. Hang the mesh on whatever carries the lamps; `power` sets how bright they are.
//   const f = flare(rig, [[-0.7, 0.6, -2.1], [0.7, 0.6, -2.1]], { color: [1, 0.93, 0.8], size: 0.5, face: -1 }); car.add(f); f.power(2);
import * as THREE from "three";
import { surface } from "./light.js";

let program = null; // one shader for all of them
export function flare(rig, points, { color = [1, 0.93, 0.8], size = 0.5, face = 1, gleam = 0.012 } = {}) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = points.length; g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(points.flat()), 3));
  program ??= { vert: `attribute vec3 aAt; uniform float uPower,uSize,uFace,uGleam; varying vec2 vQ; varying float vK; void main(){ vec4 w=modelMatrix*vec4(aAt,1.); vP=w.xyz; w.x+=uBend*w.z*w.z; vB=w.xyz; vN=vec3(0.); vO=aAt; vec3 f=normalize(mat3(modelMatrix)*vec3(0.,0.,uFace)),d=cameraPosition-w.xyz; float dist=length(d); vK=uPower*smoothstep(-.02,.45,dot(d/dist,f))*exp(-dist*.004); vQ=position.xy; vec4 mv=viewMatrix*w; mv.xy+=position.xy*(uSize+dist*uGleam); mv.z+=.25; gl_Position=vK<.002?vec4(2.,2.,2.,1.):projectionMatrix*mv; }`,
    frag: `varying vec2 vQ; varying float vK; uniform vec3 uTint; void main(){ float r=length(vQ); if(r>=1.) discard; float a=.022/(r*r+.022)-.0215; a*=sq(1.-r*r); float ray=exp(-abs(vQ.y)*26.)*pow(1.-abs(vQ.x),2.)*.22; gl_FragColor=vec4((uTint*(a+ray)+vec3(1.)*smoothstep(.13,.05,r))*vK,1.); }` };
  const uniforms = { uPower: { value: 0 }, uSize: { value: size }, uFace: { value: face }, uGleam: { value: gleam }, uTint: { value: new THREE.Color(...color) } }, m = new THREE.Mesh(g, surface(rig, { ...program, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 4;
  m.power = (v) => { uniforms.uPower.value = v; m.visible = v > 0.002; }; m.tint = (r, g, b) => uniforms.uTint.value.setRGB(r, g, b); m.power(0); return m;
}
